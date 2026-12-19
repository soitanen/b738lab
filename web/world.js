// Загрузка и декодирование реальных мировых данных для 3D-сцены:
//   - DEM (ETOPO5, 5', uint8 * 30 м, gzip)
//   - аэропорты (Airports.txt -> airports.json.gz)
//   - ВПП (rwy.dat -> runways.json.gz)
//   - VMAP0 (векторные тайлы 10x10 градусов, gzip)
// Плюс геоматематика, пространственные индексы и растеризация карты
// в canvas-текстуры для участков 1x1 градус.

export const DEG = Math.PI / 180;
export const RAD = 180 / Math.PI;
export const EARTH_R = 6371000;

// ---------------------------------------------------------------------------
// Геоматематика (WGS84 упрощённо до сферы радиуса EARTH_R)
// ---------------------------------------------------------------------------

export function ecefFromGeo(latDeg, lonDeg, h = 0, out) {
  const lat = latDeg * DEG, lon = lonDeg * DEG;
  const cl = Math.cos(lat), sl = Math.sin(lat);
  const r = EARTH_R + h;
  const x = r * cl * Math.cos(lon);
  const y = r * cl * Math.sin(lon);
  const z = r * sl;
  if (out) { out.x = x; out.y = y; out.z = z; return out; }
  return { x, y, z };
}

// Базис локальной ENU-системы в точке (lat, lon)
export function enuBasis(latDeg, lonDeg, out) {
  const lat = latDeg * DEG, lon = lonDeg * DEG;
  const sl = Math.sin(lat), cl = Math.cos(lat);
  const so = Math.sin(lon), co = Math.cos(lon);
  const b = out || {};
  b.ex = -so;        b.ey = co;         b.ez = 0;
  b.nx = -sl * co;   b.ny = -sl * so;   b.nz = cl;
  b.ux = cl * co;    b.uy = cl * so;    b.uz = sl;
  return b;
}

export function enuFromDelta(dx, dy, dz, basis) {
  return {
    east:  dx * basis.ex + dy * basis.ey + dz * basis.ez,
    north: dx * basis.nx + dy * basis.ny + dz * basis.nz,
    up:    dx * basis.ux + dy * basis.uy + dz * basis.uz,
  };
}

export function haversineM(lat1, lon1, lat2, lon2) {
  const p1 = lat1 * DEG, p2 = lat2 * DEG;
  const dp = p2 - p1;
  let dl = (lon2 - lon1) * DEG;
  if (dl > Math.PI) dl -= 2 * Math.PI;
  else if (dl < -Math.PI) dl += 2 * Math.PI;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * EARTH_R * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function bearingDeg(lat1, lon1, lat2, lon2) {
  const p1 = lat1 * DEG, p2 = lat2 * DEG;
  const dl = (lon2 - lon1) * DEG;
  const y = Math.sin(dl) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return (Math.atan2(y, x) * RAD + 360) % 360;
}

export function wrapLon(lon) {
  return ((lon + 180) % 360 + 360) % 360 - 180;
}

export function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

// ---------------------------------------------------------------------------
// Сетевые помощники
// ---------------------------------------------------------------------------

async function fetchGz(url, optional = false) {
  let r;
  try {
    r = await fetch(url);
  } catch (e) {
    if (optional) return null;
    throw e;
  }
  if (!r.ok) {
    if (optional) return null;
    throw new Error("HTTP " + r.status + ": " + url);
  }
  if (r.headers.get("content-encoding") === "gzip") return r.arrayBuffer();
  if (typeof DecompressionStream === "undefined") {
    throw new Error("Браузер не поддерживает DecompressionStream (нужен Chrome/Edge/Firefox поновее)");
  }
  const ds = new DecompressionStream("gzip");
  return new Response(r.body.pipeThrough(ds)).arrayBuffer();
}

const textDecoder = new TextDecoder("utf-8");

// ---------------------------------------------------------------------------
// Чтение varint из векторного тайла
// ---------------------------------------------------------------------------

function readVarint(u8, state) {
  let result = 0, shift = 0, b;
  do {
    b = u8[state.i++];
    result += (b & 0x7f) * 2 ** shift;
    shift += 7;
    if (shift > 42) throw new Error("bad varint");
  } while (b & 0x80);
  return result;
}

function unzig(v) { return (v % 2 === 0) ? v / 2 : -(v + 1) / 2; }

// ---------------------------------------------------------------------------
// Стили слоёв VMAP0
// ---------------------------------------------------------------------------

const LAND_BASE = "#7f8b62";
const OCEAN_FILL = "#2e648f";

// Порядок отрисовки и стиль. Слой: id из meta.json.
const DRAW_LAYERS = [
  { id: 2,  color: "#b4aa6d" },                    // cropland
  { id: 3,  color: "#979e6b" },                    // grassland
  { id: 4,  color: "#5b7d52" },                    // tree
  { id: 5,  color: "#9a9783" },                    // tundra
  { id: 6,  color: "#66857a" },                    // swamp
  { id: 7,  color: "#e3ebef" },                    // ice
  { id: 1,  color: OCEAN_FILL },                   // ocean
  { id: 9,  color: "#989a97" },                    // urban
  { id: 8,  color: "#3e7ba9" },                    // inland water
  { id: 12, color: "#d2bd8c", stroke: 0.85, alpha: 0.85 }, // roads
  { id: 10, color: "#3f80b2", stroke: 1.5 },       // rivers
  { id: 11, color: "rgba(55,55,55,0.55)", stroke: 1.0, dash: [5, 4] }, // borders
];

// ---------------------------------------------------------------------------
// World
// ---------------------------------------------------------------------------

export class World {
  constructor(baseUrl = "world/") {
    this.baseUrl = baseUrl;
    this.meta = null;
    this.dem = null;         // Uint8Array 1080x2160, north->south, lon -180..180
    this.demW = 0; this.demH = 0;
    this.airports = [];      // [icao, name, lat, lon, elev_m]
    this.runways = [];       // см. build_world.py
    this.airportGrid = new Map();
    this.runwayGrid = new Map();
    this.tileCache = new Map();       // key -> {tile} | null
    this.tilePending = new Map();     // key -> Promise
    this.mapCanvasCache = new Map();
    this.start = null;
    this.simHeadingOffset = 0;
    this.stats = {};
  }

  async load(onStep) {
    const step = (s) => { if (onStep) onStep(s); };
    step("meta");
    const metaRes = await fetch(this.baseUrl + "meta.json");
    if (!metaRes.ok) throw new Error("HTTP " + metaRes.status + ": world/meta.json");
    this.meta = await metaRes.json();
    step("dem");
    const [demAb, apAb, rwAb] = await Promise.all([
      fetchGz(this.baseUrl + this.meta.dem.file),
      fetchGz(this.baseUrl + this.meta.airports),
      fetchGz(this.baseUrl + this.meta.runways),
    ]);
    this.dem = new Uint8Array(demAb);
    this.demW = this.meta.dem.width;
    this.demH = this.meta.dem.height;
    this.cellsPerDeg = 1 / this.meta.dem.cell_deg;
    this.demLon0 = this.meta.dem.lon0;
    this.demLat0 = this.meta.dem.lat0;

    step("airports");
    this.airports = JSON.parse(textDecoder.decode(apAb));
    for (let i = 0; i < this.airports.length; i++) {
      const a = this.airports[i];
      this._gridAdd(this.airportGrid, a[2], a[3], i);
    }
    step("runways");
    this.runways = JSON.parse(textDecoder.decode(rwAb));
    for (let i = 0; i < this.runways.length; i++) {
      const r = this.runways[i];
      const lat = (r[0] + r[2]) * 0.5, lon = (r[1] + r[3]) * 0.5;
      this._gridAdd(this.runwayGrid, lat, lon, i);
    }

    this.start = this.meta.start;
    this.simHeadingOffset = this.start.heading_true_deg - 90;
    this.stats = { airports: this.airports.length, runways: this.runways.length };
  }

  _gridAdd(grid, lat, lon, idx) {
    const k = Math.floor(lat) + ":" + Math.floor(lon);
    let arr = grid.get(k);
    if (!arr) { arr = []; grid.set(k, arr); }
    arr.push(idx);
  }

  // ------------------------------------------------------------------ DEM

  // Сырой DEM (метры над уровнем моря), билинейно, без учёта аэродромов.
  rawElevation(lat, lon) {
    const W = this.demW, H = this.demH;
    const S = this.cellsPerDeg || 6;
    if (lon < -180 || lon >= 180) lon = wrapLon(lon);
    // ETOPO5: строка i соответствует широте 90 - i/12, столбец c (после сдвига на 180°) — долготе -180 + c/12
    let gx = (lon - this.demLon0) * S;
    let gy = (90 - lat) * S;
    if (gx < 0) gx = 0; else if (gx > W - 1.0001) gx = W - 1.0001;
    if (gy < 0) gy = 0; else if (gy > H - 1.0001) gy = H - 1.0001;
    const x0 = Math.floor(gx), y0 = Math.floor(gy);
    const fx = gx - x0, fy = gy - y0;
    const d = this.dem, i = y0 * W + x0;
    const v00 = d[i], v10 = d[i + 1], v01 = d[i + W], v11 = d[i + W + 1];
    const v = (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
    return v * this.meta.dem.step_m;
  }

  // Эффективная высота: DEM + сглаженное «выравнивание» площадки вокруг аэропортов
  // (используем высоту аэропорта из Airports.txt, чтобы ВПП не проваливались в рельеф).
  effectiveElevation(lat, lon) {
    const demH = this.rawElevation(lat, lon);
    const CORE = 8000, FADE = 22000;    // метры
    const cosLat = Math.max(0.15, Math.cos(lat * DEG));
    const dLat = FADE / 111320 + 0.02;
    const dLon = FADE / (111320 * cosLat) + 0.02;
    const y0 = Math.floor(lat - dLat), y1 = Math.floor(lat + dLat);
    let bestW = 0, target = 0;
    for (let gy = y0; gy <= y1; gy++) {
      const x0 = Math.floor(lon - dLon), x1 = Math.floor(lon + dLon);
      for (let gx = x0; gx <= x1; gx++) {
        const arr = this.airportGrid.get(gy + ":" + gx);
        if (!arr) continue;
        for (let k = 0; k < arr.length; k++) {
          const a = this.airports[arr[k]];
          const dy = (a[2] - lat) * 111320;
          const dx = (a[3] - lon) * 111320 * cosLat;
          const d2 = dx * dx + dy * dy;
          if (d2 >= FADE * FADE) continue;
          const dist = Math.sqrt(d2);
          let w;
          if (dist <= CORE) w = 1;
          else {
            const t = 1 - (dist - CORE) / (FADE - CORE);
            w = t * t * (3 - 2 * t);
          }
          if (w > bestW) { bestW = w; target = a[4]; }
        }
      }
    }
    if (bestW <= 0) return demH;
    return demH + (target - demH) * bestW;
  }

  // ------------------------------------------------------------------ spatial queries

  airportsNear(lat, lon, radiusM, limit = 100000) {
    const cosLat = Math.max(0.15, Math.cos(lat * DEG));
    const dLat = radiusM / 111320 + 0.01;
    const dLon = Math.min(180, radiusM / (111320 * cosLat) + 0.01);
    const y0 = Math.floor(lat - dLat), y1 = Math.floor(lat + dLat);
    const x0 = Math.floor(lon - dLon), x1 = Math.floor(lon + dLon);
    const out = [];
    const seen = new Set();
    for (let gy = y0; gy <= y1; gy++) {
      for (let gx = x0; gx <= x1; gx++) {
        // нормализуем ячейку по долготе (не обязательно, сетка индекса построена по исходным lon)
        const arr = this.airportGrid.get(gy + ":" + gx);
        if (!arr) continue;
        for (let k = 0; k < arr.length; k++) {
          const i = arr[k];
          if (seen.has(i)) continue;
          seen.add(i);
          const a = this.airports[i];
          const d = haversineM(lat, lon, a[2], a[3]);
          if (d <= radiusM) out.push({ i, a, d });
        }
      }
    }
    out.sort((p, q) => p.d - q.d);
    return limit < out.length ? out.slice(0, limit) : out;
  }

  // ВПП, чей серединый участок в радиусе radiusM; возвращает [{i, r, d, midLat, midLon}]
  runwaysNear(lat, lon, radiusM) {
    const cosLat = Math.max(0.15, Math.cos(lat * DEG));
    const r = radiusM + 6000; // запас на длину ВПП
    const dLat = r / 111320 + 0.02;
    const dLon = Math.min(180, r / (111320 * cosLat) + 0.02);
    const y0 = Math.floor(lat - dLat), y1 = Math.floor(lat + dLat);
    const x0 = Math.floor(lon - dLon), x1 = Math.floor(lon + dLon);
    const out = [];
    const seen = new Set();
    for (let gy = y0; gy <= y1; gy++) {
      for (let gx = x0; gx <= x1; gx++) {
        const arr = this.runwayGrid.get(gy + ":" + gx);
        if (!arr) continue;
        for (let k = 0; k < arr.length; k++) {
          const i = arr[k];
          if (seen.has(i)) continue;
          seen.add(i);
          const rw = this.runways[i];
          const mLat = (rw[0] + rw[2]) * 0.5, mLon = (rw[1] + rw[3]) * 0.5;
          const d = haversineM(lat, lon, mLat, mLon);
          if (d <= radiusM) out.push({ i, r: rw, d, midLat: mLat, midLon: mLon });
        }
      }
    }
    out.sort((p, q) => p.d - q.d);
    return out;
  }

  // ------------------------------------------------------------------ VMAP0 tiles

  _tileKey(ix, iy) { return ix + "_" + iy; }

  getTile(ix, iy) {
    const vm = this.meta.vmap0;
    if (ix < 0 || iy < 0 || ix >= vm.cols || iy >= vm.rows) return Promise.resolve(null);
    const key = this._tileKey(ix, iy);
    if (this.tileCache.has(key)) return Promise.resolve(this.tileCache.get(key));
    let p = this.tilePending.get(key);
    if (p) return p;
    const file = vm.dir + "v_" + String(ix).padStart(2, "0") + "_" + String(iy).padStart(2, "0") + ".bin.gz";
    p = (async () => {
      const ab = await fetchGz(this.baseUrl + file, true);
      let tile = null;
      if (ab) {
        try {
          tile = this._decodeTile(new Uint8Array(ab), ix, iy);
        } catch (e) {
          console.warn("VMAP0 tile decode failed", file, e);
          tile = null;
        }
      }
      this.tilePending.delete(key);
      this.tileCache.set(key, tile);
      // простая LRU-очистка декодированных тайлов
      while (this.tileCache.size > 32) {
        const oldest = this.tileCache.keys().next().value;
        if (oldest === key || this.tilePending.has(oldest)) break;
        this.tileCache.delete(oldest);
      }
      return tile;
    })();
    this.tilePending.set(key, p);
    return p;
  }

  _decodeTile(u8, ix, iy) {
    const vm = this.meta.vmap0;
    if (u8[0] !== 86 || u8[1] !== 48) throw new Error("bad tile magic");
    const nLayers = u8[3];
    let pos = 4;
    const ox = vm.lon0 + ix * vm.tile_deg - vm.margin;
    const oy = vm.lat0 + iy * vm.tile_deg - vm.margin;
    const k = 1 / vm.scale;
    const st = { i: pos };
    const layers = {};
    const kinds = {};
    for (const name in vm.layers) {
      layers[vm.layers[name].id] = [];
      kinds[vm.layers[name].id] = vm.layers[name].kind;
    }
    for (let li = 0; li < nLayers; li++) {
      const lid = u8[st.i++];
      const fc = readVarint(u8, st);
      const list = layers[lid] || (layers[lid] = []);
      for (let fi = 0; fi < fc; fi++) {
        const nParts = readVarint(u8, st);
        const parts = new Array(nParts);
        let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
        for (let pi = 0; pi < nParts; pi++) {
          const n = readVarint(u8, st);
          const arr = new Float32Array(n * 2);
          let qx = readVarint(u8, st), qy = readVarint(u8, st);
          let lon = ox + qx * k, lat = oy + qy * k;
          arr[0] = lon; arr[1] = lat;
          if (lon < minx) minx = lon; if (lon > maxx) maxx = lon;
          if (lat < miny) miny = lat; if (lat > maxy) maxy = lat;
          for (let j = 1; j < n; j++) {
            qx += unzig(readVarint(u8, st));
            qy += unzig(readVarint(u8, st));
            lon = ox + qx * k; lat = oy + qy * k;
            arr[j * 2] = lon; arr[j * 2 + 1] = lat;
            if (lon < minx) minx = lon; if (lon > maxx) maxx = lon;
            if (lat < miny) miny = lat; if (lat > maxy) maxy = lat;
          }
          parts[pi] = arr;
        }
        list.push({ b: [minx, miny, maxx, maxy], p: parts });
      }
    }
    return { ix, iy, layers, kinds };
  }

  // ------------------------------------------------------------------ map textures

  // Нарисовать карту VMAP0 для квадрата [lon0, lon0+1] x [lat0, lat0+1] в canvas size x size.
  // Возвращает Promise<HTMLCanvasElement>. Если тайла нет — океан.
  async renderMapChunk(lon0, lat0, size = 512) {
    const ck = lon0 + ":" + lat0 + ":" + size;
    const cached = this.mapCanvasCache.get(ck);
    if (cached) return cached;

    const vm = this.meta.vmap0;
    const lonIdx = Math.floor(lon0 + 180);
    let ix = Math.floor(lonIdx / vm.tile_deg);
    let iy = Math.floor((Math.floor(lat0) + 90) / vm.tile_deg);
    // chunk [lon0,lon0+1] x [lat0,lat0+1] всегда лежит внутри одного 10-градусного тайла
    const tile = await this.getTile(ix, iy);

    const cv = document.createElement("canvas");
    cv.width = cv.height = size;
    const ctx = cv.getContext("2d");
    if (!tile) {
      ctx.fillStyle = OCEAN_FILL;
      ctx.fillRect(0, 0, size, size);
      if (size <= 512) this._cacheCanvas(ck, cv);
      return cv;
    }

    ctx.fillStyle = LAND_BASE;
    ctx.fillRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, size, size);
    ctx.clip();
    // мировые координаты (lon, lat) -> пиксели canvas
    ctx.setTransform(size, 0, 0, -size, -lon0 * size, (lat0 + 1) * size);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    const maxLon = lon0 + 1, minLat = lat0, maxLat = lat0 + 1, minLon = lon0;
    const eps = 0.0005;
    for (const style of DRAW_LAYERS) {
      const list = tile.layers[style.id];
      if (!list || !list.length) continue;
      const isLine = !!style.stroke;
      ctx.fillStyle = style.color;
      ctx.strokeStyle = style.color;
      if (isLine) {
        ctx.lineWidth = style.stroke / size;
        if (style.dash) ctx.setLineDash(style.dash.map((v) => v / size));
        else ctx.setLineDash([]);
        ctx.globalAlpha = style.alpha == null ? 1 : style.alpha;
      } else {
        ctx.globalAlpha = 1;
      }
      for (let fi = 0; fi < list.length; fi++) {
        const f = list[fi];
        const b = f.b;
        if (b[2] < minLon - eps || b[0] > maxLon + eps || b[3] < minLat - eps || b[1] > maxLat + eps) continue;
        ctx.beginPath();
        const parts = f.p;
        for (let pi = 0; pi < parts.length; pi++) {
          const arr = parts[pi];
          ctx.moveTo(arr[0], arr[1]);
          for (let j = 2; j < arr.length; j += 2) ctx.lineTo(arr[j], arr[j + 1]);
          if (!isLine) ctx.closePath();
        }
        if (isLine) ctx.stroke();
        else ctx.fill("evenodd");
      }
    }
    ctx.restore();
    if (size <= 512) this._cacheCanvas(ck, cv);
    return cv;
  }

  _cacheCanvas(key, cv) {
    this.mapCanvasCache.set(key, cv);
    while (this.mapCanvasCache.size > 48) {
      const k = this.mapCanvasCache.keys().next().value;
      if (k === key) break;
      this.mapCanvasCache.delete(k);
    }
  }
}
