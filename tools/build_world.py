#!/usr/bin/env python3
"""
Build compact "real world" assets for the B738 Lab 3D scene.

Inputs (raw, not stored in the repository):
  <raw>/ETOPO5.DAT                       - NOAA ETOPO5 5' global relief (18.6 MB)
  <raw>/zones/{eur,noa,soa,sas}/*.shp    - VMAP0 shapefiles by continental zone
                                           (GIS-Lab conversion of NGA VMAP0)

Project inputs:
  Airports.txt  - airports (A records) and runway ends (R records)
  rwy.dat       - X-Plane apt.dat style runway rows (37 906 runways)

Outputs (default: web/world/):
  meta.json          - grid parameters, start position (UUEE RWY 24C), layer map
  dem.bin.gz         - uint8 global DEM, 5 arcmin grid, elevation = value * 30 m
  airports.json.gz   - [icao, name, lat, lon, elev_m]
  runways.json.gz    - [lat1, lon1, lat2, lon2, width_m, surface, shoulder, smooth,
                        cl_lights, edge_lights, auto_dist, num1, num2,
                        mark1, appr1, tdz1, reil1, disp1, blast1,
                        mark2, appr2, tdz2, reil2, disp2, blast2]
  vmap0/v_XX_YY.bin.gz - 10x10 degree VMAP0 vector tiles (varint + gzip)

Run:
  python tools/build_world.py --raw <raw_dir> --out web/world

Dependencies: numpy, pyshp, shapely (see tools/requirements.txt).
"""
import argparse
import gzip
import json
import math
import os
import sys
import time
import warnings
from collections import defaultdict

import numpy as np
import shapefile
from shapely.geometry import (LineString, MultiLineString, MultiPolygon,
                              Polygon, box)
from shapely.validation import make_valid

warnings.filterwarnings("ignore")

# ----------------------------------------------------------------------------
# Common helpers
# ----------------------------------------------------------------------------

EARTH_R = 6371000.0
TILE_DEG = 10
SCALE = 1000                 # vector tile quantization: 0.001 degree (~100 m)
MARGIN = 0.05                # overlap between neighbouring tiles, degrees
LON0, LAT0 = -180.0, -90.0
COLS, ROWS = 36, 18

# Layer ids are part of the runtime binary format. Order here is processing order.
# Columns: name, id, kind, source layer, min_dim, min_len, simplify_tol, quant_step
# quant_step=2 stores 0.002 degree steps (coarser data, smaller tiles).
LAYERS = [
    ("ocean",      1, "poly", "bnd-ocean-a",                0.000, None, 0.0040, 1),
    ("cropland",   2, "poly", "veg-cropland-a",             0.040, None, 0.0100, 2),
    ("grassland",  3, "poly", "veg-grassland-a",            0.040, None, 0.0100, 2),
    ("tree",       4, "poly", "veg-tree-a",                 0.040, None, 0.0100, 2),
    ("tundra",     5, "poly", "veg-tundra-a",               0.040, None, 0.0100, 2),
    ("swamp",      6, "poly", "veg-swamp-a",                0.020, None, 0.0060, 2),
    ("ice",        7, "poly", "phys-land-ice-a",            0.020, None, 0.0060, 2),
    ("water",      8, "poly", "hydro-inland-water-a",       0.030, None, 0.0060, 1),
    ("urban",      9, "poly", "pop-built-up-a",             0.008, None, 0.0025, 1),
    ("river",     10, "line", "hydro-water-course-l",       0.000, 0.10, 0.0060, 2),
    ("border",    11, "line", "bnd-political-boundary-l",  0.000, None, 0.0050, 1),
    ("road",      12, "line", "trans-road-l",               0.000, 0.12, 0.0060, 2),
]
ZONES = ("eur", "noa", "soa", "sas")


def log(*a):
    print(*a, flush=True)


def gzip_save(data: bytes, path: str):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(gzip.compress(data, compresslevel=9, mtime=0))


def put_uvarint(buf: bytearray, n: int):
    if n < 0:
        raise ValueError("uvarint negative")
    while n >= 0x80:
        buf.append((n & 0x7F) | 0x80)
        n >>= 7
    buf.append(n)


def zigzag(n: int) -> int:
    return (n << 1) if n >= 0 else ((-n << 1) - 1)


def bearing_deg(lat1, lon1, lat2, lon2):
    """Initial great-circle bearing from point 1 to point 2, degrees true."""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dl = math.radians(lon2 - lon1)
    y = math.sin(dl) * math.cos(p2)
    x = math.cos(p1) * math.sin(p2) - math.sin(p1) * math.cos(p2) * math.cos(dl)
    return (math.degrees(math.atan2(y, x)) + 360.0) % 360.0


def haversine_m(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = p2 - p1
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * EARTH_R * math.asin(min(1.0, math.sqrt(a)))


# ----------------------------------------------------------------------------
# Airports / runways / start position
# ----------------------------------------------------------------------------

def parse_airports(path):
    airports = []
    with open(path, "r", encoding="utf-8", errors="replace") as f:
        for line in f:
            if not line.startswith("A,"):
                continue
            p = line.rstrip("\r\n").split(",")
            if len(p) < 6:
                continue
            try:
                lat, lon, elev_ft = float(p[3]), float(p[4]), float(p[5])
            except ValueError:
                continue
            airports.append((p[1].strip(), p[2].strip(), lat, lon, elev_ft * 0.3048))
    return airports


def airport_runway_heading(path, icao, rwy_ident):
    """Magnetic heading of a runway end from the R records of Airports.txt."""
    cur = None
    with open(path, "r", encoding="utf-8", errors="replace") as f:
        for line in f:
            if line.startswith("A,"):
                p = line.rstrip("\r\n").split(",")
                cur = p[1].strip() if len(p) > 1 else None
                continue
            if cur != icao or not line.startswith("R,"):
                continue
            p = line.rstrip("\r\n").split(",")
            if len(p) > 7 and p[1].strip().upper() == rwy_ident.upper():
                try:
                    return float(p[2])
                except ValueError:
                    return None
    return None


def parse_runways(path):
    runways = []
    with open(path, "r", encoding="latin-1") as f:
        for ln, line in enumerate(f, 1):
            t = line.split()
            if not t:
                continue
            if len(t) != 26 or t[0] != "100":
                log(f"  runways: skipping malformed line {ln}")
                continue
            try:
                r = {
                    "width": float(t[1]),
                    "surface": int(t[2]),
                    "shoulder": int(t[3]),
                    "smooth": float(t[4]),
                    "cl": int(t[5]),
                    "edge": int(t[6]),
                    "auto": int(t[7]),
                    "num1": t[8],
                    "lat1": float(t[9]),
                    "lon1": float(t[10]),
                    "disp1": int(t[11]),
                    "blast1": int(t[12]),
                    "mark1": int(t[13]),
                    "appr1": int(t[14]),
                    "tdz1": int(t[15]),
                    "reil1": int(t[16]),
                    "num2": t[17],
                    "lat2": float(t[18]),
                    "lon2": float(t[19]),
                    "disp2": int(t[20]),
                    "blast2": int(t[21]),
                    "mark2": int(t[22]),
                    "appr2": int(t[23]),
                    "tdz2": int(t[24]),
                    "reil2": int(t[25]),
                }
                if not (-90 <= r["lat1"] <= 90 and -90 <= r["lat2"] <= 90):
                    continue
                if not (-180 <= r["lon1"] <= 180 and -180 <= r["lon2"] <= 180):
                    continue
                runways.append(r)
            except ValueError:
                log(f"  runways: skipping malformed line {ln}")
    return runways


def build_airports_runways(root, out, zones=None):
    airports = parse_airports(os.path.join(root, "Airports.txt"))
    runways = parse_runways(os.path.join(root, "rwy.dat"))
    log(f"Airports.txt: {len(airports)} airports; rwy.dat: {len(runways)} runways")

    # compact JSON rows
    ap_rows = [[a[0], a[1], round(a[2], 6), round(a[3], 6), round(a[4], 1)] for a in airports]
    gzip_save(json.dumps(ap_rows, ensure_ascii=False, separators=(",", ":")).encode("utf-8"),
              os.path.join(out, "airports.json.gz"))

    rw_rows = []
    for r in runways:
        rw_rows.append([
            round(r["lat1"], 7), round(r["lon1"], 7), round(r["lat2"], 7), round(r["lon2"], 7),
            round(r["width"], 1), r["surface"], r["shoulder"], round(r["smooth"], 3),
            r["cl"], r["edge"], r["auto"], r["num1"], r["num2"],
            r["mark1"], r["appr1"], r["tdz1"], r["reil1"], r["disp1"], r["blast1"],
            r["mark2"], r["appr2"], r["tdz2"], r["reil2"], r["disp2"], r["blast2"],
        ])
    gzip_save(json.dumps(rw_rows, ensure_ascii=False, separators=(",", ":")).encode("utf-8"),
              os.path.join(out, "runways.json.gz"))

    # Start position: UUEE (Sheremetyevo), runway 24C threshold from rwy.dat.
    uuee = next((a for a in airports if a[0] == "UUEE"), None)
    if uuee is None:
        raise RuntimeError("UUEE not found in Airports.txt")
    r24 = None
    best = 1e18
    for r in runways:
        if r["num2"] == "24C" or r["num1"] == "24C":
            # the 24C end is the threshold where aircraft starts
            lat = r["lat2"] if r["num2"] == "24C" else r["lat1"]
            lon = r["lon2"] if r["num2"] == "24C" else r["lon1"]
            d = haversine_m(lat, lon, uuee[2], uuee[3])
            if d < best:
                best = d
                r24 = r
    if r24 is None:
        raise RuntimeError("runway 24C not found in rwy.dat")
    if r24["num2"] == "24C":
        s_lat, s_lon = r24["lat2"], r24["lon2"]
        # aircraft at 24C threshold faces along the runway towards the opposite end
        hdg = bearing_deg(r24["lat2"], r24["lon2"], r24["lat1"], r24["lon1"])
        opp_lat, opp_lon = r24["lat1"], r24["lon1"]
        opp_num = r24["num1"]
    else:
        s_lat, s_lon = r24["lat1"], r24["lon1"]
        hdg = bearing_deg(r24["lat1"], r24["lon1"], r24["lat2"], r24["lon2"])
        opp_lat, opp_lon = r24["lat2"], r24["lon2"]
        opp_num = r24["num2"]
    rwy_len = haversine_m(s_lat, s_lon, opp_lat, opp_lon)
    mag_hdg = airport_runway_heading(os.path.join(root, "Airports.txt"), "UUEE", "24C")
    if mag_hdg is None:
        mag_hdg = 243.0
    mag_var = round(((hdg - mag_hdg + 180.0) % 360.0) - 180.0, 4)   # восточное склонение +

    start = {
        "icao": "UUEE",
        "name": uuee[1],
        "runway": "24C",
        "lat": s_lat,
        "lon": s_lon,
        "elevation_m": round(uuee[4], 1),
        "heading_true_deg": round(hdg, 4),
        "magnetic_heading_deg": mag_hdg,
        "mag_var_deg": mag_var,
        "runway_width_m": r24["width"],
        "runway_length_m": round(rwy_len, 1),
        "runway_ident_opposite": opp_num,
    }
    log(f"Start: UUEE RWY 24C lat={s_lat:.7f} lon={s_lon:.7f} true_hdg={hdg:.2f} mag_hdg={mag_hdg:.1f} var={mag_var:+.2f} elev={uuee[4]:.1f} m len={rwy_len:.0f} m")
    return start


# ----------------------------------------------------------------------------
# DEM
# ----------------------------------------------------------------------------

def build_dem(raw, out):
    src = os.path.join(raw, "ETOPO5.DAT")
    a = np.fromfile(src, dtype=">i2").reshape(2160, 4320)   # row 90N.., col lon 0..360
    a = np.roll(a, 2160, axis=1)                            # lon -180..180
    # ETOPO5 native 5 arcmin grid, 2160 rows (N->S) x 4320 cols (W->E).
    # sea / below-sea-level -> 0; quantize land heights to 30 m steps (0..255).
    q = np.clip(np.round(a / 30.0), 0, 255).astype(np.uint8)
    gzip_save(q.tobytes(), os.path.join(out, "dem.bin.gz"))
    log(f"DEM: {q.shape[1]}x{q.shape[0]} (5'), max {int(q.max()) * 30} m, gz {os.path.getsize(os.path.join(out, 'dem.bin.gz')) // 1024} KB")


# ----------------------------------------------------------------------------
# VMAP0 vector tiles
# ----------------------------------------------------------------------------

def signed_area(ring):
    s = 0.0
    for i in range(len(ring) - 1):
        x1, y1 = ring[i]
        x2, y2 = ring[i + 1]
        s += x1 * y2 - x2 * y1
    return s * 0.5


def shape_to_polygons(sh):
    """Build shapely polygons from an ESRI polygon shape (outer rings CW, holes CCW)."""
    pts = sh.points
    parts = list(sh.parts) + [len(pts)]
    outers, holes = [], []
    for a, b in zip(parts, parts[1:]):
        if b - a < 4:
            continue
        ring = pts[a:b]
        if signed_area(ring) < 0:
            outers.append(ring)
        else:
            holes.append(ring)
    if not outers:                      # defensive: reversed orientation data
        outers, holes = holes, []
    if not outers:
        return []
    hole_objs = []
    for h in holes:
        try:
            hp = Polygon(h)
            if hp.is_empty:
                continue
            hole_objs.append((h, hp.bounds, hp))
        except Exception:
            pass
    polys = []
    for o in outers:
        try:
            op = Polygon(o)
        except Exception:
            continue
        ob = op.bounds
        my_holes = []
        for h, hb, hp in hole_objs:
            if hb[0] >= ob[0] and hb[2] <= ob[2] and hb[1] >= ob[1] and hb[3] <= ob[3]:
                try:
                    if op.contains(hp.representative_point()):
                        my_holes.append(h)
                except Exception:
                    pass
        try:
            p = Polygon(o, my_holes)
            if not p.is_valid:
                p = make_valid(p)
            for pp in poly_parts(p):
                if not pp.is_empty:
                    polys.append(pp)
        except Exception:
            pass
    return polys


def shape_to_lines(sh):
    pts = sh.points
    parts = list(sh.parts) + [len(pts)]
    lines = []
    for a, b in zip(parts, parts[1:]):
        if b - a >= 2:
            lines.append(pts[a:b])
    return lines


def poly_parts(g):
    if g is None or g.is_empty:
        return
    t = g.geom_type
    if t == "Polygon":
        yield g
    elif t in ("MultiPolygon", "GeometryCollection"):
        for s in g.geoms:
            yield from poly_parts(s)


def line_parts(g):
    if g is None or g.is_empty:
        return
    t = g.geom_type
    if t == "LineString":
        yield g
    elif t in ("MultiLineString", "GeometryCollection"):
        for s in g.geoms:
            yield from line_parts(s)


def encode_geometry(geom, kind, ox, oy, step=1):
    """Encode one clipped geometry as a list of rings/polylines (quantized, delta varint)."""
    parts = []
    if step < 1:
        step = 1
    qscale = SCALE / step
    if kind == "poly":
        for p in poly_parts(geom):
            rings = [p.exterior] + list(p.interiors)
            for ring in rings:
                parts.append(ring.coords)
    else:
        for ln in line_parts(geom):
            parts.append(ln.coords)
    if not parts:
        return None

    qparts = []
    for coords in parts:
        q = []
        last = None
        for c in coords:
            qx = int(round((c[0] - ox) * qscale)) * step
            qy = int(round((c[1] - oy) * qscale)) * step
            if qx < 0:
                qx = 0
            elif qx > 65000:
                qx = 65000
            if qy < 0:
                qy = 0
            elif qy > 65000:
                qy = 65000
            cur = (qx, qy)
            if cur != last:
                q.append(cur)
                last = cur
        if kind == "poly":
            if len(q) > 1 and q[0] == q[-1]:
                q.pop()
            if len(q) < 3:
                continue
        else:
            if len(q) < 2:
                continue
        qparts.append(q)
    if not qparts:
        return None

    buf = bytearray()
    put_uvarint(buf, len(qparts))
    for q in qparts:
        put_uvarint(buf, len(q))
        x, y = q[0]
        put_uvarint(buf, x)
        put_uvarint(buf, y)
        for nx, ny in q[1:]:
            put_uvarint(buf, zigzag(nx - x))
            put_uvarint(buf, zigzag(ny - y))
            x, y = nx, ny
    return bytes(buf)


class TileBuilder:
    def __init__(self):
        # (ix, iy) -> layer_id -> list[bytes]
        self.data = defaultdict(lambda: defaultdict(list))
        self.points = 0
        self.features = 0

    def add(self, layer_id, ix, iy, encoded):
        self.data[(ix, iy)][layer_id].append(encoded)
        self.features += 1

    def write(self, out_dir, stats=True):
        meta_layers = []
        vdir = os.path.join(out_dir, "vmap0")
        os.makedirs(vdir, exist_ok=True)
        total_bytes = 0
        nfiles = 0
        for (ix, iy), layers in sorted(self.data.items()):
            body = bytearray()
            body += b"V0"
            body.append(1)                      # format version
            lids = sorted(layers.keys())
            body.append(len(lids))
            for lid in lids:
                feats = layers[lid]
                body.append(lid)
                put_uvarint(body, len(feats))
                for fb in feats:
                    body += fb
            gz = gzip.compress(bytes(body), compresslevel=9, mtime=0)
            path = os.path.join(vdir, f"v_{ix:02d}_{iy:02d}.bin.gz")
            with open(path, "wb") as f:
                f.write(gz)
            total_bytes += len(gz)
            nfiles += 1
        if stats:
            log(f"VMAP0: {nfiles} tiles, {self.features} features, {self.points} points, {total_bytes / 1048576:.2f} MB gz")
        return {"files": nfiles, "bytes": total_bytes}


def process_layer(layer, raw, zones, tiles, allowed_tiles=None):
    name, lid, kind, src_name, min_dim, min_len, tol, qstep = layer
    t0 = time.time()
    n_in = n_kept = n_feat = n_pts = n_bad = n_wrap = 0

    for zp in zones:
        shp_path = os.path.join(raw, "zones", zp, src_name + ".shp")
        if not os.path.exists(shp_path):
            log(f"  [{name}] missing {shp_path}")
            continue
        r = shapefile.Reader(shp_path)
        for sh in r.iterShapes():
            n_in += 1
            if len(sh.points) == 0:
                continue
            b = sh.bbox
            minx, miny, maxx, maxy = b[0], b[1], b[2], b[3]
            if maxx < -180.5 or minx > 180.5 or maxy < -90 or miny > 90:
                continue
            if kind == "poly" and min_dim > 0 and max(maxx - minx, maxy - miny) < min_dim:
                continue
            if kind == "line" and min_len is not None:
                pts = sh.points
                parts = list(sh.parts) + [len(pts)]
                L = 0.0
                for a, bb in zip(parts, parts[1:]):
                    for i in range(a, bb - 1):
                        L += math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])
                if L < min_len:
                    continue

            # fast tile-range prefilter
            ix_lo = max(0, int(math.floor((minx - MARGIN + 180.0) / TILE_DEG)))
            ix_hi = min(COLS - 1, int(math.floor((maxx + MARGIN + 180.0) / TILE_DEG)))
            iy_lo = max(0, int(math.floor((miny - MARGIN + 90.0) / TILE_DEG)))
            iy_hi = min(ROWS - 1, int(math.floor((maxy + MARGIN + 90.0) / TILE_DEG)))
            tile_list = []
            for ix in range(ix_lo, ix_hi + 1):
                for iy in range(iy_lo, iy_hi + 1):
                    if allowed_tiles is not None and (ix, iy) not in allowed_tiles:
                        continue
                    tile_list.append((ix, iy))
            if not tile_list:
                continue
            if ix_hi - ix_lo > 18:
                n_wrap += 1

            try:
                if kind == "poly":
                    polys = shape_to_polygons(sh)
                    if not polys:
                        continue
                    geom = polys[0] if len(polys) == 1 else MultiPolygon(polys)
                    if not geom.is_valid:
                        geom = make_valid(geom)
                    geom = geom.simplify(tol, preserve_topology=False)
                    if geom.is_empty:
                        continue
                    if not geom.is_valid:
                        geom = make_valid(geom)
                else:
                    lines = shape_to_lines(sh)
                    if not lines:
                        continue
                    geom = MultiLineString(lines) if len(lines) > 1 else LineString(lines[0])
                    geom = geom.simplify(tol, preserve_topology=False)
                    if geom.is_empty:
                        continue
            except Exception:
                n_bad += 1
                continue

            n_kept += 1
            gb = geom.bounds
            # clamp data that crosses the antimeridian (rare); keeps bbox tile range sane
            gminx = max(-180.0, gb[0])
            gmaxx = min(180.0, gb[2])
            gminy = max(-90.0, gb[1])
            gmaxy = min(90.0, gb[3])
            tix_lo = max(0, int(math.floor((gminx - MARGIN + 180.0) / TILE_DEG)))
            tix_hi = min(COLS - 1, int(math.floor((gmaxx + MARGIN + 180.0) / TILE_DEG)))
            tiy_lo = max(0, int(math.floor((gminy - MARGIN + 90.0) / TILE_DEG)))
            tiy_hi = min(ROWS - 1, int(math.floor((gmaxy + MARGIN + 90.0) / TILE_DEG)))

            for ix in range(tix_lo, tix_hi + 1):
                lon0 = LON0 + ix * TILE_DEG
                for iy in range(tiy_lo, tiy_hi + 1):
                    if allowed_tiles is not None and (ix, iy) not in allowed_tiles:
                        continue
                    lat0 = LAT0 + iy * TILE_DEG
                    clip = box(lon0 - MARGIN, lat0 - MARGIN,
                               lon0 + TILE_DEG + MARGIN, lat0 + TILE_DEG + MARGIN)
                    try:
                        if geom.within(clip):
                            out = geom
                        else:
                            out = geom.intersection(clip)
                    except Exception:
                        n_bad += 1
                        continue
                    if out is None or out.is_empty:
                        continue
                    enc = encode_geometry(out, kind, lon0 - MARGIN, lat0 - MARGIN, qstep)
                    if enc is None:
                        continue
                    tiles.add(lid, ix, iy, enc)
                    n_feat += 1
                    n_pts += len(sh.points)  # source points (only for statistics)
        r.close()

    log(f"  [{name}] id={lid} in={n_in} kept={n_kept} tile-features={n_feat} bad={n_bad} wrap={n_wrap} ({time.time() - t0:.1f}s)")
    return n_feat


def build_vmap0(raw, out, zones, allowed_tiles=None):
    tiles = TileBuilder()
    for layer in LAYERS:
        process_layer(layer, raw, zones, tiles, allowed_tiles)
    stats = tiles.write(out)
    return stats


# ----------------------------------------------------------------------------
# meta.json
# ----------------------------------------------------------------------------

def write_meta(out, start, vmap_stats):
    meta = {
        "format": 1,
        "attribution": "Terrain: NOAA ETOPO5 (public domain); map: NGA VMAP0 via GIS-Lab; runways: rwy.dat; airports: Airports.txt",
        "dem": {
            "file": "dem.bin.gz",
            "encoding": "gzip uint8 row-major north->south, lon -180..180",
            "width": 4320,
            "height": 2160,
            "lon0": -180.0,
            "lat0": -90.0,
            "cell_deg": 1.0 / 12.0,
            "step_m": 30,
        },
        "airports": "airports.json.gz",
        "runways": "runways.json.gz",
        "start": start,
        "vmap0": {
            "dir": "vmap0/",
            "tile_deg": TILE_DEG,
            "lon0": LON0,
            "lat0": LAT0,
            "cols": COLS,
            "rows": ROWS,
            "scale": SCALE,
            "margin": MARGIN,
            "files": vmap_stats["files"],
            "layers": {l[0]: {"id": l[1], "kind": l[2]} for l in LAYERS},
        },
    }
    with open(os.path.join(out, "meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    log(f"meta.json written; start={start['icao']} RWY {start['runway']} hdg {start['heading_true_deg']}")


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    root_default = os.path.dirname(here)
    ap = argparse.ArgumentParser(description="Build compact world assets for B738 Lab")
    ap.add_argument("--root", default=root_default, help="project root (Airports.txt, rwy.dat)")
    ap.add_argument("--raw", default=os.environ.get("B738_WORLD_RAW", os.path.join(here, "raw")),
                    help="directory with ETOPO5.DAT and zones/")
    ap.add_argument("--out", default=os.path.join(root_default, "web", "world"))
    ap.add_argument("--zones", default=",".join(ZONES), help="comma-separated zones to process")
    ap.add_argument("--tiles", default="", help="debug: comma-separated ix_iy tiles to keep (e.g. 21_14)")
    ap.add_argument("--skip-dem", action="store_true")
    ap.add_argument("--skip-vmap", action="store_true")
    ap.add_argument("--skip-ap", action="store_true")
    args = ap.parse_args()

    os.makedirs(args.out, exist_ok=True)
    zones = [z.strip() for z in args.zones.split(",") if z.strip()]
    allowed = None
    if args.tiles:
        allowed = set()
        for t in args.tiles.split(","):
            a, b = t.split("_")
            allowed.add((int(a), int(b)))

    t0 = time.time()
    if not args.skip_dem:
        build_dem(args.raw, args.out)
    if args.skip_ap:
        start = {"icao": "UUEE", "name": "SHEREMETYEVO", "runway": "24C",
                 "lat": 55.9780222, "lon": 37.4418861, "elevation_m": 192.0,
                 "heading_true_deg": 255.0744, "magnetic_heading_deg": 243.0,
                 "mag_var_deg": 12.0744}
    else:
        start = build_airports_runways(args.root, args.out)
    if args.skip_vmap:
        vdir = os.path.join(args.out, "vmap0")
        files = [f for f in os.listdir(vdir) if f.endswith(".bin.gz")] if os.path.isdir(vdir) else []
        vstats = {"files": len(files), "bytes": sum(os.path.getsize(os.path.join(vdir, f)) for f in files)}
    else:
        vstats = build_vmap0(args.raw, args.out, zones, allowed)
    write_meta(args.out, start, vstats)
    log(f"Done in {time.time() - t0:.1f}s -> {args.out}")


if __name__ == "__main__":
    main()
