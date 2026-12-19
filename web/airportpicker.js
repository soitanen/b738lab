// Выбор аэропорта (поиск по ICAO/названию) и торца ВПП для старта.
// Аэропорты берутся из Airports.txt (web/world/airports.json.gz),
// полосы — из rwy.dat (web/world/runways.json.gz).
import { haversineM, bearingDeg } from "./world.js";

const MAX_SUGGEST = 30;
const RUNWAY_SEARCH_R = 6000;   // м: полосы, чья середина дальше, аэропорту не приписываем

function upper(s) { return String(s == null ? "" : s).toUpperCase(); }

// Все торцы ВПП выбранного аэропорта. Возвращает [] если в rwy.dat рядом с
// точкой аэропорта полос нет.
export function findRunwayEnds(world, airport) {
  const lat = airport[2], lon = airport[3];
  const near = world.runwaysNear(lat, lon, RUNWAY_SEARCH_R);
  const ends = [];
  for (const it of near) {
    const r = it.r;
    const lengthM = haversineM(r[0], r[1], r[2], r[3]);
    ends.push({
      ident: String(r[11]), opp: String(r[12]),
      lat: r[0], lon: r[1], oppLat: r[2], oppLon: r[3],
      headingTrue: bearingDeg(r[0], r[1], r[2], r[3]),
      lengthM, widthM: r[4], surface: r[5],
      key: it.i + ":1",
    });
    ends.push({
      ident: String(r[12]), opp: String(r[11]),
      lat: r[2], lon: r[3], oppLat: r[0], oppLon: r[1],
      headingTrue: bearingDeg(r[2], r[3], r[0], r[1]),
      lengthM, widthM: r[4], surface: r[5],
      key: it.i + ":2",
    });
  }
  ends.sort((a, b) => (b.lengthM - a.lengthM) || a.ident.localeCompare(b.ident));
  return ends;
}

// Объект старта для сцены/JSBSim. end == null — запасной вариант: точка аэропорта.
export function makeStart(airport, end) {
  if (!end) {
    return {
      icao: airport[0], name: airport[1], runway: "—", runway_ident_opposite: "",
      lat: airport[2], lon: airport[3], elevation_m: airport[4],
      heading_true_deg: 0, magnetic_heading_deg: null,
      runway_length_m: 0, runway_width_m: 0, noRunway: true,
    };
  }
  return {
    icao: airport[0], name: airport[1],
    runway: end.ident, runway_ident_opposite: end.opp,
    lat: end.lat, lon: end.lon, elevation_m: airport[4],
    heading_true_deg: Number(end.headingTrue.toFixed(4)),
    magnetic_heading_deg: null,
    runway_length_m: Math.round(end.lengthM * 10) / 10,
    runway_width_m: end.widthM,
    noRunway: false,
  };
}

// Торец по умолчанию: предпочтительный (для стартового аэропорта из meta) или
// самый длинный ВПП с большим номером курса (24C, 27R, ...).
export function defaultEnd(ends, airport, preferred) {
  if (!ends.length) return null;
  if (preferred && preferred.icao === airport[0] && preferred.runway) {
    const e = ends.find((x) => upper(x.ident) === upper(preferred.runway));
    if (e) return e;
  }
  const longest = ends[0].lengthM;
  const cands = ends.filter((e) => e.lengthM >= longest - 0.5);
  const num = (id) => parseInt(String(id).replace(/[^0-9]/g, ""), 10) || 0;
  cands.sort((a, b) => (num(b.ident) - num(a.ident)) || a.ident.localeCompare(b.ident));
  return cands[0];
}

export class AirportPicker {
  constructor(world, opts) {
    this.world = world;
    this.input = opts.input;
    this.suggest = opts.suggest;
    this.runway = opts.runway;
    this.info = opts.info;
    this.onSelect = opts.onSelect || (() => {});
    this.getNear = opts.getNear || (() => ({ lat: 0, lon: 0 }));
    this.preferred = opts.preferred || null;   // { icao, runway } из meta.json
    this.index = [];
    this.items = [];
    this.sel = -1;
    this.airportIndex = -1;
    this.currentAirport = null;
    this.currentEnds = [];
    this.bound = false;
  }

  init(start) {
    const aps = this.world.airports;
    this.index = new Array(aps.length);
    for (let i = 0; i < aps.length; i++) {
      const a = aps[i];
      this.index[i] = { i, icao: a[0], name: a[1], key: upper(a[0] + " " + a[1]) };
    }
    if (!this.preferred) this.preferred = { icao: start.icao, runway: start.runway };
    const idx = this._findAirportIndex(start);
    this.setAirport(idx, start, true);
    if (!this.bound) { this._bind(); this.bound = true; }
  }

  _findAirportIndex(start) {
    const aps = this.world.airports;
    if (start && start.icao) {
      for (let i = 0; i < aps.length; i++) if (aps[i][0] === start.icao) return i;
    }
    let best = 0, bd = Infinity;
    if (start) {
      for (let i = 0; i < aps.length; i++) {
        const d = haversineM(start.lat, start.lon, aps[i][2], aps[i][3]);
        if (d < bd) { bd = d; best = i; }
      }
    }
    return best;
  }

  _label(a) { return a[0] + " — " + a[1]; }

  _fillRunways(ends) {
    const sel = this.runway;
    sel.innerHTML = "";
    if (!ends.length) {
      const o = document.createElement("option");
      o.value = "-1";
      o.textContent = "нет ВПП в rwy.dat — старт с точки аэропорта";
      sel.appendChild(o);
      return;
    }
    for (let i = 0; i < ends.length; i++) {
      const e = ends[i];
      const o = document.createElement("option");
      o.value = String(i);
      const hdg = String(Math.round(e.headingTrue) % 360).padStart(3, "0");
      o.textContent = e.ident + " → " + e.opp + " · " + Math.round(e.lengthM) + " м · " + hdg + "°";
      sel.appendChild(o);
    }
  }

  _updateInfo(start) {
    const a = this.currentAirport;
    if (!a) { this.info.textContent = ""; return; }
    const lat = start.lat, lon = start.lon;
    const ns = lat >= 0 ? "N" : "S", ew = lon >= 0 ? "E" : "W";
    let txt = a[0] + " " + a[1] + " · " +
      Math.abs(lat).toFixed(4) + "°" + ns + " " + Math.abs(lon).toFixed(4) + "°" + ew +
      " · " + Math.round(a[4]) + " м";
    if (start.noRunway) {
      txt += " · ВПП в rwy.dat не найдены: старт с точки аэропорта, курс 0°";
    } else {
      txt += " · ВПП " + start.runway + " → " + start.runway_ident_opposite +
        ", " + Math.round(start.runway_length_m) + " м, истинный курс " +
        start.heading_true_deg.toFixed(1) + "°";
    }
    this.info.textContent = txt;
  }

  // Выбрать аэропорт по индексу. start != null — использовать готовый старт
  // (инициализация); silent=true — не вызывать onSelect.
  setAirport(index, start, silent) {
    const a = this.world.airports[index];
    this.airportIndex = index;
    this.currentAirport = a;
    this.input.value = this._label(a);
    const ends = findRunwayEnds(this.world, a);
    this.currentEnds = ends;
    this._fillRunways(ends);
    if (ends.length) {
      if (start && !start.noRunway) {
        let best = 0, bd = Infinity;
        for (let i = 0; i < ends.length; i++) {
          const d = haversineM(start.lat, start.lon, ends[i].lat, ends[i].lon);
          if (d < bd) { bd = d; best = i; }
        }
        this.runway.value = String(best);
        if (bd > 2) start = makeStart(a, ends[best]);
      } else {
        const e = defaultEnd(ends, a, this.preferred);
        const idx = ends.indexOf(e);
        this.runway.value = String(idx >= 0 ? idx : 0);
        start = makeStart(a, e);
      }
    } else {
      this.runway.value = "-1";
      if (!start || !start.noRunway) start = makeStart(a, null);
    }
    this._updateInfo(start);
    if (!silent) this.onSelect(start);
  }

  _bind() {
    const inp = this.input;
    inp.addEventListener("focus", () => { inp.select(); this._show(""); });
    inp.addEventListener("input", () => { this._show(inp.value); });
    inp.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); this._move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); this._move(-1); }
      else if (e.key === "Enter") {
        e.preventDefault();
        if (this.items.length) this._choose(this.items[this.sel >= 0 ? this.sel : 0].i);
      } else if (e.key === "Escape") {
        e.preventDefault(); this._close(true); inp.blur();
      }
      e.stopPropagation();
    });
    inp.addEventListener("blur", () => { setTimeout(() => this._close(true), 120); });
    // клик по подсказке (mousedown, чтобы сработать до blur)
    this.suggest.addEventListener("mousedown", (e) => e.preventDefault());
    this.runway.addEventListener("change", () => {
      const a = this.currentAirport;
      if (!a) return;
      const v = parseInt(this.runway.value, 10);
      const start = (!this.currentEnds.length || !(v >= 0))
        ? makeStart(a, null)
        : makeStart(a, this.currentEnds[v]);
      this._updateInfo(start);
      this.onSelect(start);
    });
  }

  _search(query) {
    const q = query.trim().toUpperCase();
    if (!q) {
      const near = this.getNear();
      return this.world.airportsNear(near.lat, near.lon, 350000, 12)
        .map((it) => ({ i: it.i, a: it.a }));
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    const out = [];
    for (let k = 0; k < this.index.length; k++) {
      const rec = this.index[k];
      if (!tokens.every((t) => rec.key.includes(t))) continue;
      const name = upper(rec.name);
      let score = 4;
      if (rec.icao === q) score = 0;
      else if (upper(rec.icao).startsWith(q)) score = 1;
      else if (name.startsWith(q)) score = 2;
      else if (tokens.every((t) => upper(rec.icao).startsWith(t) ||
          name.split(/[\s()\/.,-]+/).some((w) => w.startsWith(t)))) score = 3;
      out.push({ i: rec.i, a: this.world.airports[rec.i], score });
    }
    out.sort((p, r) => (p.score - r.score) || p.a[0].localeCompare(r.a[0]));
    return out.slice(0, MAX_SUGGEST);
  }

  _show(query) {
    const cur = this.currentAirport ? this._label(this.currentAirport) : "";
    const q = (query.trim() === cur) ? "" : query;
    this.items = this._search(q);
    this.sel = this.items.length ? 0 : -1;
    this._render();
  }

  _render() {
    const sug = this.suggest;
    sug.innerHTML = "";
    if (!this.items.length) {
      const d = document.createElement("div");
      d.className = "ac-empty";
      d.textContent = "Ничего не найдено";
      sug.appendChild(d);
    } else {
      const frag = document.createDocumentFragment();
      for (let k = 0; k < this.items.length; k++) {
        const it = this.items[k], a = it.a;
        const d = document.createElement("div");
        d.className = "ac-item" + (k === this.sel ? " sel" : "");
        const b = document.createElement("b"); b.textContent = a[0];
        const n = document.createElement("span"); n.textContent = a[1];
        const c = document.createElement("span"); c.className = "ac-coord";
        c.textContent = Math.abs(a[2]).toFixed(2) + (a[2] >= 0 ? "N" : "S") + " " +
          Math.abs(a[3]).toFixed(2) + (a[3] >= 0 ? "E" : "W");
        d.append(b, n, c);
        d.addEventListener("mousedown", (e) => { e.preventDefault(); this._choose(it.i); });
        frag.appendChild(d);
      }
      sug.appendChild(frag);
    }
    sug.classList.remove("hidden");
    const selEl = sug.querySelector(".ac-item.sel");
    if (selEl && selEl.scrollIntoView) selEl.scrollIntoView({ block: "nearest" });
  }

  _move(dir) {
    if (!this.items.length) return;
    this.sel = (this.sel + dir + this.items.length) % this.items.length;
    const nodes = this.suggest.querySelectorAll(".ac-item");
    nodes.forEach((n, k) => n.classList.toggle("sel", k === this.sel));
    const el = nodes[this.sel];
    if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
  }

  _choose(index) {
    this._close(true);
    this.setAirport(index, null, false);
    if (this.input.blur) this.input.blur();
  }

  _close(restoreInput) {
    this.suggest.classList.add("hidden");
    if (restoreInput && this.currentAirport) this.input.value = this._label(this.currentAirport);
  }
}
