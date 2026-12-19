// 3D-вид на three.js (r160, локальная копия в vendor/): самолёт 737-800
// из примитивов и реальный мир вокруг:
//   - рельеф по DEM (ETOPO5, 5'), сетка участков 1x1 градус;
//   - карта VMAP0 (тайлы 10x10 градусов) как текстура рельефа;
//   - ВПП из rwy.dat, подписи аэропортов из Airports.txt;
//   - старт на ВПП 24C аэропорта Шереметьево (UUEE);
//   - магнитное склонение — по WMM2025 (NOAA/NCEI) для текущих координат,
//     высоты и даты: истинный курс (JSBSim psi) и магнитный (приборы) различаются.
// Начало координат сцены — самолёт (колёса на уровне y=0 на земле).
// Мир пересчитывается в локальную ENU-систему относительно самолёта каждый кадр.
import * as THREE from "./vendor/three.module.min.js";
import { World, DEG, RAD, EARTH_R, ecefFromGeo, enuBasis, haversineM, clamp } from "./world.js";
import { wmm2025, decimalYearFromDate } from "./wmm.js";

// Высота точки отсчёта JSBSim (ЦМ/стойки) над ВПП на старте, м (7.8 ft из телеметрии).
const GEAR_REF_M = 2.377;

// ---------------------------------------------------------------------------
// Самолёт (как в исходной сцене)
// ---------------------------------------------------------------------------

function buildAircraft() {
  const g = new THREE.Group();
  const white = new THREE.MeshLambertMaterial({ color: 0xf2f4f7 });
  const blue  = new THREE.MeshLambertMaterial({ color: 0x1d4f9c });
  const grey  = new THREE.MeshLambertMaterial({ color: 0x8a95a3 });
  const dark  = new THREE.MeshLambertMaterial({ color: 0x22272e });

  // Начало координат модели — под фюзеляжем на земле (шасси касаются y=0).
  const cy = 4.2;                      // ось фюзеляжа над землёй

  const fus = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 33, 20), white);
  fus.rotation.x = Math.PI / 2;
  fus.position.set(0, cy, 1.5);
  g.add(fus);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(2.0, 5.0, 20), white);
  nose.rotation.x = -Math.PI / 2;
  nose.position.set(0, cy, 1.5 - 16.5 - 2.5);
  g.add(nose);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(2.0, 6.0, 20), white);
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.set(0, cy, 1.5 + 16.5 + 3.0);
  g.add(tailCone);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(35.8, 0.4, 6.0), white);
  wing.position.set(0, cy - 0.9, 2.0);
  g.add(wing);

  for (const sx of [-1, 1]) {
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 4.5, 16), grey);
    eng.rotation.x = Math.PI / 2;
    eng.position.set(sx * 5.6, cy - 2.3, -1.2);
    g.add(eng);
    const inlet = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.1, 16), dark);
    inlet.rotation.x = Math.PI / 2;
    inlet.position.set(sx * 5.6, cy - 2.3, -3.5);
    g.add(inlet);
  }

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7.0, 4.5), blue);
  fin.position.set(0, cy + 4.4, 17.0);
  g.add(fin);

  const hstab = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.3, 3.5), white);
  hstab.position.set(0, cy + 1.2, 18.0);
  g.add(hstab);

  // шасси
  const gear = new THREE.Group();
  const legMat = grey;
  function wheel(x, z, r) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.35, 14), dark);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, r, z);
    return w;
  }
  function leg(x, z, topY) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, topY - 0.5, 8), legMat);
    l.position.set(x, (topY + 0.5) / 2, z);
    return l;
  }
  gear.add(leg(0, -13.0, cy - 2.0));
  gear.add(wheel(-0.35, -13.0, 0.5));
  gear.add(wheel(0.35, -13.0, 0.5));
  for (const sx of [-1, 1]) {
    gear.add(leg(sx * 3.4, 3.0, cy - 2.0));
    gear.add(wheel(sx * 3.4 - 0.4, 3.0, 0.55));
    gear.add(wheel(sx * 3.4 + 0.4, 3.0, 0.55));
  }
  g.add(gear);

  return { group: g, gear };
}

// ---------------------------------------------------------------------------
// ВПП: текстура с разметкой + геометрия полосы
// ---------------------------------------------------------------------------

// Индексы полей строки runways.json.gz (см. tools/build_world.py)
const RW = {
  LAT1: 0, LON1: 1, LAT2: 2, LON2: 3, WIDTH: 4, SURFACE: 5, SHOULDER: 6, SMOOTH: 7,
  CL: 8, EDGE: 9, AUTO: 10, NUM1: 11, NUM2: 12,
  MARK1: 13, APPR1: 14, TDZ1: 15, REIL1: 16, DISP1: 17, BLAST1: 18,
  MARK2: 19, APPR2: 20, TDZ2: 21, REIL2: 22, DISP2: 23, BLAST2: 24,
};

function runwaySurfaceStyle(code) {
  switch (code) {
    case 1: return { base: "#3a3d41", edge: "#2d3033", paved: true, concrete: false };
    case 2: return { base: "#6c6f72", edge: "#595c5f", paved: true, concrete: true };
    case 3: return { base: "#5d7848", edge: "#4b6239", paved: false };
    case 4: return { base: "#83684a", edge: "#6b543b", paved: false };
    case 5: return { base: "#89877d", edge: "#737168", paved: false };
    case 6: return { base: "#b2a78d", edge: "#9a9078", paved: false };
    case 7: return { base: "#34576d", edge: "#294558", paved: false };
    case 8: return { base: "#dde6ea", edge: "#bcc7cc", paved: false };
    default: return { base: "#55595c", edge: "#45494b", paved: code >= 12 };
  }
}

function makeRunwayTexture(r) {
  const widthM = Math.max(8, Number(r[RW.WIDTH]) || 30);
  const lengthM = Math.max(300, Number(r.widthLenM) || 2500);
  const style = runwaySurfaceStyle(Number(r[RW.SURFACE]));
  const CW = 128, CH = 1024;
  const cv = document.createElement("canvas");
  cv.width = CW; cv.height = CH;
  const ctx = cv.getContext("2d");

  // фон/покрытие
  ctx.fillStyle = style.base;
  ctx.fillRect(0, 0, CW, CH);
  // боковые кромки чуть темнее
  ctx.fillStyle = style.edge;
  const edgePx = Math.max(1, CW * 0.015);
  ctx.fillRect(0, 0, edgePx, CH);
  ctx.fillRect(CW - edgePx, 0, edgePx, CH);

  const pxPerM = CW / widthM;
  const xOf = (m) => CW / 2 + m * pxPerM;          // m — смещение от оси, +вправо
  const yOf = (m) => CH * (1 - m / lengthM);        // m — расстояние от торца end1

  function rectM(x1, x2, m1, m2, color) {
    const px1 = xOf(Math.min(x1, x2)), px2 = xOf(Math.max(x1, x2));
    const py1 = yOf(Math.max(m1, m2)), py2 = yOf(Math.min(m1, m2));
    // yOf: m растёт от end1 (низ canvas) к end2 (верх)
    ctx.fillStyle = color;
    ctx.fillRect(px1, py1, Math.max(0.8, px2 - px1), Math.max(0.8, py2 - py1));
  }
  const white = "#eef0ee";

  if (style.paved) {
    // осевая прерывистая
    for (let m = 60; m < lengthM - 60; m += 52) {
      rectM(-0.45, 0.45, m, Math.min(m + 30, lengthM - 30), white);
    }
    // пороговые «клавиши» и осевой промежуток
    const stripes = widthM >= 45 ? 4 : 3;           // на каждую сторону
    const sw = 1.8, gap = 1.8, centerGap = 3.6;
    for (const end of [0, 1]) {
      const mark = Number(end === 0 ? r[RW.MARK1] : r[RW.MARK2]);
      if (mark <= 0) continue;
      const m0 = end === 0 ? 18 : lengthM - 48;
      const m1 = m0 + 30;
      for (let k = 0; k < stripes; k++) {
        const inner = centerGap / 2 + k * (sw + gap);
        rectM(inner, inner + sw, m0, m1, white);
        rectM(-inner - sw, -inner, m0, m1, white);
      }
      // «прицеливание» (aiming point) примерно в 400 м от торца
      const ap = Math.min(400, lengthM * 0.22);
      const am = end === 0 ? ap : lengthM - ap - 45;
      for (const sgn of [-1, 1]) {
        const c = sgn * (widthM >= 45 ? 9.0 : 6.0);
        rectM(c - 4.0, c + 4.0, am, am + 45, white);
      }
      // зоны приземления (пары блоков) для точной разметки
      if (Number(end === 0 ? r[RW.MARK1] : r[RW.MARK2]) >= 3) {
        for (const dist of [150, 300]) {
          const tm = end === 0 ? dist : lengthM - dist - 22;
          for (const sgn of [-1, 1]) {
            const c = sgn * 6.5;
            rectM(c - 1.5, c + 1.5, tm, tm + 22, white);
            rectM(c - 4.5, c - 1.5, tm, tm + 22, white);
          }
        }
      }
    }
    // номера ВПП у порогов
    const nums = [[String(r[RW.NUM1] || ""), true], [String(r[RW.NUM2] || ""), false]];
    for (const [txt, atEnd1] of nums) {
      if (!txt) continue;
      const m = atEnd1 ? 78 : lengthM - 78;
      ctx.save();
      ctx.translate(CW / 2, yOf(m));
      ctx.rotate(atEnd1 ? Math.PI / 2 : -Math.PI / 2);
      ctx.fillStyle = white;
      ctx.font = "bold " + Math.round(CW * (widthM < 30 ? 0.34 : 0.28)) + "px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(txt, 0, 0);
      ctx.restore();
    }
  } else {
    // грунтовые/прочие: слабый светлый пунктир по оси
    ctx.globalAlpha = 0.35;
    for (let m = 80; m < lengthM - 80; m += 120) {
      rectM(-0.4, 0.4, m, m + 40, "#e9e6d8");
    }
    ctx.globalAlpha = 1;
  }
  return cv;
}

function makeRunwayGeometry(widthM, lengthM) {
  // Локальные координаты: x — поперёк, z — вдоль; end2 на -z (v=1), end1 на +z (v=0)
  const w = widthM / 2, l = lengthM / 2;
  const pos = new Float32Array([
    -w, 0, l,   w, 0, l,   -w, 0, -l,   w, 0, -l,
  ]);
  const uv = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);
  const idx = [0, 1, 3, 0, 3, 2];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------
// Подписи аэропортов
// ---------------------------------------------------------------------------

function makeAirportLabelTexture(icao, name) {
  const cv = document.createElement("canvas");
  cv.width = 512; cv.height = 128;
  const ctx = cv.getContext("2d");
  const rr = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  rr(6, 18, 500, 92, 20);
  ctx.fillStyle = "rgba(13, 21, 30, 0.72)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = "bold 48px Arial, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(icao, 26, 66);
  const startX = 26 + ctx.measureText(icao).width + 18;
  ctx.font = "30px Arial, sans-serif";
  ctx.fillStyle = "#dbe6ef";
  let txt = name || "";
  const maxW = 486 - startX;
  while (txt.length > 1 && ctx.measureText(txt).width > maxW) txt = txt.slice(0, -2).trimEnd();
  if (txt !== name) txt += "…";
  ctx.fillText(txt, startX, 68);
  return cv;
}

// ---------------------------------------------------------------------------
// Scene3D
// ---------------------------------------------------------------------------

const DEFAULT_N = 12;  // ячеек DEM на градус (5' = 12)

export class Scene3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    const skyColor = 0xaac8e4;
    this.scene.background = new THREE.Color(skyColor);
    this.scene.fog = new THREE.Fog(skyColor, 13000, 58000);

    this.camera = new THREE.PerspectiveCamera(50, 1, 0.5, 3000000);

    this.scene.add(new THREE.HemisphereLight(0xdcecff, 0x46503a, 0.65));
    // солнце с юго-запада, невысоко (32°), чтобы рельеф читался тенями
    const sun = new THREE.DirectionalLight(0xfff4e2, 1.85);
    sun.position.set(-3200, 2600, 2300);
    this.scene.add(sun);

    // Временная ровная земля до загрузки мировых данных
    this.placeholder = new THREE.Mesh(
      new THREE.PlaneGeometry(80000, 80000),
      new THREE.MeshLambertMaterial({ color: 0x566d47 }));
    this.placeholder.rotation.x = -Math.PI / 2;
    this.placeholder.position.y = 0;
    this.scene.add(this.placeholder);

    const ac = buildAircraft();
    this.aircraft = ac.group;
    this.aircraft.rotation.order = "YXZ";
    this.gear = ac.gear;
    this.scene.add(this.aircraft);

    // ---- мир
    this.world = new World("world/");
    this.worldReady = false;
    this.worldError = null;
    this.start = null;              // активная точка старта (аэропорт/торец ВПП)
    this.origin = { x: 0, y: 0, z: 0 };
    this.basis = { ex: 1, ey: 0, ez: 0, nx: 0, ny: 0, nz: -1, ux: 0, uy: 1, uz: 0 };
    this.airLat = 55.9780222;
    this.airLon = 37.4418861;
    this.airElev = 192;
    this.airHeight = 0;
    this.airHdg = 255.07;
    this.lastSimTime = null;
    // app.js выставляет true, когда курс/psi в JSBSim синхронизирован с реальным стартом
    // (ic/psi-true-deg + runIC); до этого показываем стартовый курс ВПП 24C.
    this.headingReady = false;
    // Магнитное склонение (WMM2025): градусы, восточное положительное.
    // Магнитный курс = истинный курс − склонение.
    this.magVarDeg = 0;
    this.declinationDeg = 0;
    this.wmmOutOfRange = false;
    this.wmmDate = new Date();
    this.wmmDecimalYear = decimalYearFromDate(this.wmmDate);
    this._wmmAt = 0;
    this._wmmLat = NaN; this._wmmLon = NaN; this._wmmAltM = 0;

    this.chunks = new Map();
    this.runwayMeshes = new Map();
    this.labelSprites = new Map();
    this.lastDynRefresh = 0;
    this.lastDynLat = 1e9; this.lastDynLon = 1e9;
    this.viewRadius = 60000;

    this._tmpA = { x: 0, y: 0, z: 0 };
    this._tmpB = { x: 0, y: 0, z: 0 };
    this._tmpC = { x: 0, y: 0, z: 0 };
    this._tmpEcef = { x: 0, y: 0, z: 0 };

    // ---- камера
    this.orbitYaw = 0;
    this.orbitPitch = 0.24;
    this.dist = 72;
    this.camPos = new THREE.Vector3(-60, 18, 0);
    this.camLook = new THREE.Vector3(0, 4, 0);
    this.lastT = performance.now();
    this.lastRenderT = performance.now();
    this._placeCameraImmediate();

    // мышь: обзор и приближение
    let dragging = false, lx = 0, ly = 0;
    canvas.addEventListener("pointerdown", (e) => {
      dragging = true; lx = e.clientX; ly = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      this.orbitYaw -= dx * 0.005;
      this.orbitPitch = Math.max(-0.12, Math.min(1.45, this.orbitPitch + dy * 0.005));
    });
    canvas.addEventListener("pointerup", (e) => {
      dragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) { /* ok */ }
    });
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.dist = Math.max(12, Math.min(45000, this.dist * Math.exp(e.deltaY * 0.001)));
    }, { passive: false });

    this.resize();
    this._initWorld();
  }

  async _initWorld() {
    try {
      await this.world.load((step) => { this.loadingStep = step; });
      this.N = Math.max(1, Math.round(this.world.cellsPerDeg || DEFAULT_N));
      this.wmmDate = new Date();                                   // дата для WMM2025
      this.wmmDecimalYear = decimalYearFromDate(this.wmmDate);
      this._wmmAt = 0;
      this.start = Object.assign({}, this.world.start);            // старт по умолчанию из meta.json
      this.worldReady = true;
      this.placeholder.visible = false;
      this.placeholder.geometry.dispose();
      this.placeholder.material.dispose();
      this.resetPosition();
      this.lastSimTime = null; // первый update() применит стартовую телеметрию
    } catch (e) {
      console.error("Не удалось загрузить мировые данные:", e);
      this.worldError = e;
    }
  }

  resetPosition() {
    const st = this.start || this.world.start;
    this.airLat = st.lat;
    this.airLon = st.lon;
    this.airHdg = st.heading_true_deg;
    this.airElev = this.world.effectiveElevation(st.lat, st.lon);
    this.airHeight = 0;
    ecefFromGeo(this.airLat, this.airLon, this.airElev, this.origin);
    enuBasis(this.airLat, this.airLon, this.basis);
    this._updateDeclination();
  }

  // Переход на другую точку старта (выбранный аэропорт и торец ВПП).
  setStart(s) {
    this.start = Object.assign({}, this.start || this.world.start, s);
    this.headingReady = false;
    this.lastSimTime = null;
    this.lastDynRefresh = 0;
    this.lastDynLat = 1e9; this.lastDynLon = 1e9;
    this.resetPosition();
    this._placeCameraImmediate();
    // старые ВПП и подписи убираем сразу; чанки рельефа обновятся в ближайшем render()
    for (const obj of this.runwayMeshes.values()) this._disposeRunway(obj);
    this.runwayMeshes.clear();
    for (const sp of this.labelSprites.values()) this._disposeLabelSprite(sp);
    this.labelSprites.clear();
  }

  // Магнитное склонение по WMM2025 для текущей позиции, высоты и даты.
  _updateDeclination() {
    const altM = Math.max(0, this.airElev + this.airHeight);
    const r = wmm2025(this.airLat, this.airLon, altM / 1000, this.wmmDecimalYear);
    this.declinationDeg = r.declinationDeg;
    this.magVarDeg = r.declinationDeg;
    this.wmmOutOfRange = r.outOfRange;
    this._wmmLat = this.airLat;
    this._wmmLon = this.airLon;
    this._wmmAltM = altM;
    this._wmmAt = performance.now();
  }

  // геодезическая точка (lat, lon, elev MSL) -> локальные координаты сцены (x восток, y вверх, z юг)
  geoToLocal(lat, lon, elevM, out) {
    const e = ecefFromGeo(lat, lon, elevM, this._tmpEcef);
    const dx = e.x - this.origin.x, dy = e.y - this.origin.y, dz = e.z - this.origin.z;
    const b = this.basis;
    out.x = dx * b.ex + dy * b.ey + dz * b.ez;
    const north = dx * b.nx + dy * b.ny + dz * b.nz;
    out.y = dx * b.ux + dy * b.uy + dz * b.uz;
    out.z = -north;
    return out;
  }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------------------------ телеметрия

  update(tel) {
    const now = performance.now();
    let dt = (now - this.lastT) / 1000;
    this.lastT = now;
    if (!(dt > 0)) dt = 1 / 60;
    if (dt > 0.5) dt = 0.5;
    tel = tel || {};
    this.lastTel = tel;

    const hdgSim = Number(tel.hdg || 0);
    const simT = Number(tel.time || 0);
    const gsKt = Number(tel.gs || 0);
    const aglFt = Number(tel.agl || 0);

    if (!this.worldReady) {
      // до загрузки мира — просто самолёт на временной земле
      this.airHdg = hdgSim;
      this.aircraft.position.set(0, 0, 0);
      this.aircraft.rotation.set(Number(tel.pitch || 0) * DEG, -hdgSim * DEG, -Number(tel.roll || 0) * DEG);
      this.gear.visible = Number(tel.gear || 0) > 0.02;
      return;
    }

    // перезапуск/смена сценария: время симуляции пошло назад -> на старт, ВПП 24C UUEE
    if (this.lastSimTime != null && simT + 0.05 < this.lastSimTime) this.resetPosition();
    if (this.lastSimTime == null) this.resetPosition();
    this.lastSimTime = simT;

    // JSBSim attitude/psi — истинный курс; после синхронизации (app.js) берём его напрямую.
    // Пока синхронизация не завершена (старт страницы / сброс сценария), держим курс ВПП 24C.
    const rawHdg = ((hdgSim % 360) + 360) % 360;
    const fallbackHdg = (this.start || this.world.start).heading_true_deg;
    const trueHdg = this.headingReady ? rawHdg : fallbackHdg;
    this.airHdg = trueHdg;

    const v = gsKt * 0.514444;
    if (v > 0) {
      const h = trueHdg * DEG;
      const d = v * dt;
      const latRad = this.airLat * DEG;
      const dLat = (d * Math.cos(h)) / EARTH_R;
      const cosMid = Math.max(0.12, Math.cos(latRad + dLat * 0.5));
      const dLon = (d * Math.sin(h)) / (EARTH_R * cosMid);
      this.airLat += dLat * RAD;
      this.airLon += dLon * RAD;
      if (this.airLon > 180) this.airLon -= 360;
      else if (this.airLon < -180) this.airLon += 360;
      this.airLat = clamp(this.airLat, -89.5, 89.5);
    }

    this.airElev = this.world.effectiveElevation(this.airLat, this.airLon);
    this.airHeight = Math.max(0, aglFt * 0.3048 - GEAR_REF_M);

    // WMM2025: пересчитываем склонение при перемещении > 5 км, изменении высоты > 300 м
    // или раз в секунду (дата фиксируется на момент загрузки страницы).
    const altM = this.airElev + this.airHeight;
    if (!this._wmmAt || now - this._wmmAt > 1000 ||
        haversineM(this.airLat, this.airLon, this._wmmLat, this._wmmLon) > 5000 ||
        Math.abs(altM - this._wmmAltM) > 300) {
      this._updateDeclination();
    }

    ecefFromGeo(this.airLat, this.airLon, altM, this.origin);
    enuBasis(this.airLat, this.airLon, this.basis);

    this.aircraft.position.set(0, 0, 0);
    this.aircraft.rotation.set(
      Number(tel.pitch || 0) * DEG,
      -trueHdg * DEG,
      -Number(tel.roll || 0) * DEG);
    this.gear.visible = Number(tel.gear || 0) > 0.02;
  }

  // ------------------------------------------------------------------ рельеф

  _createChunk(ix, iy) {
    const N = this.N || DEFAULT_N;
    const side = N + 1;
    const count = side * side;
    const world = this.world;
    const vertsEcef = new Float64Array(count * 3);
    const heights = new Float64Array(count);
    const normals = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    const lats = new Float64Array(count), lons = new Float64Array(count);
    const e = { x: 0, y: 0, z: 0 };
    for (let r = 0; r < side; r++) {
      const lat = iy + r / N;
      for (let c = 0; c < side; c++) {
        const lon = ix + c / N;
        const k = r * side + c;
        const h = world.effectiveElevation(lat, lon);
        heights[k] = h; lats[k] = lat; lons[k] = lon;
        ecefFromGeo(lat, lon, h, e);
        vertsEcef[k * 3] = e.x; vertsEcef[k * 3 + 1] = e.y; vertsEcef[k * 3 + 2] = e.z;
        uvs[k * 2] = c / N; uvs[k * 2 + 1] = r / N;
      }
    }
    // нормали по градиенту высот (локально: x восток, y вверх, z юг)
    for (let r = 0; r < side; r++) {
      const rS = Math.max(0, r - 1), rN = Math.min(N, r + 1);
      for (let c = 0; c < side; c++) {
        const cW = Math.max(0, c - 1), cE = Math.min(N, c + 1);
        const k = r * side + c;
        const lat = lats[k], lon = lons[k];
        const kw = r * side + cW, ke = r * side + cE;
        const ks = rS * side + c, kn = rN * side + c;
        const dE = haversineM(lat, lons[kw], lat, lons[ke]);
        const dN = haversineM(lats[ks], lon, lats[kn], lon);
        const dhde = dE > 1 ? (heights[ke] - heights[kw]) / dE : 0;
        const dhdn = dN > 1 ? (heights[kn] - heights[ks]) / dN : 0;
        let nx = -dhde, ny = 1, nz = dhdn;
        const il = 1 / Math.hypot(nx, ny, nz);
        normals[k * 3] = nx * il; normals[k * 3 + 1] = ny * il; normals[k * 3 + 2] = nz * il;
      }
    }
    const indices = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const v00 = r * side + c, v10 = v00 + 1, v01 = v00 + side, v11 = v01 + 1;
        indices.push(v00, v10, v11, v00, v11, v01);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const mat = new THREE.MeshLambertMaterial({ color: 0x7f8b62 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    this.scene.add(mesh);

    const ch = {
      key: ix + "_" + iy, ix, iy, geo, mat, mesh, vertsEcef, count,
      texture: null, texSize: 0, reqSize: 0, texGen: 0, disposed: false,
    };
    this.chunks.set(ch.key, ch);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e12);
    // первичная текстура карты (VMAP0)
    this._requestChunkTexture(ch, 512);
    return ch;
  }

  // Текстура карты для участка: 512 / 1024 / 2048 px в зависимости от близости.
  _requestChunkTexture(ch, size) {
    if (ch.disposed || ch.reqSize === size) return;
    ch.reqSize = size;
    const gen = ++ch.texGen;
    this.world.renderMapChunk(ch.ix, ch.iy, size).then((canvas) => {
      if (ch.disposed || gen !== ch.texGen) return;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = this.maxAniso;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
      if (ch.texture) ch.texture.dispose();
      ch.texture = tex;
      ch.texSize = size;
      ch.mat.map = tex;
      ch.mat.color.setHex(0xffffff);
      ch.mat.needsUpdate = true;
    }).catch((err) => console.warn("map chunk texture failed", err));
  }

  _updateChunkLod(ch) {
    // расстояние от самолёта до прямоугольника участка (км)
    const lat = this.airLat, lon = this.airLon;
    const latS = ch.iy, latN = ch.iy + 1, lonW = ch.ix, lonE = ch.ix + 1;
    let dy = 0;
    if (lat < latS) dy = (latS - lat) * 111.32;
    else if (lat > latN) dy = (lat - latN) * 111.32;
    let dx = 0;
    // разница по долготе с учётом перехода через антимеридиан
    const wrap180 = (d) => ((d + 540) % 360) - 180;
    if (wrap180(lon - lonW) < 0) dx = (lonW - lon) * 111.32 * Math.max(0.2, Math.cos(lat * DEG));
    else if (wrap180(lon - lonE) > 0) dx = (lon - lonE) * 111.32 * Math.max(0.2, Math.cos(lat * DEG));
    dx = Math.abs(dx);
    const dist = Math.hypot(dx, dy);

    // dist в километрах
    let want = 512;
    if (dist < 36) want = 1024;
    if (dist < 9) want = 2048;
    // гистерезис, чтобы не дёргать текстуру на границе порога
    if (ch.texSize === 2048 && dist < 12.5) want = 2048;
    if (ch.texSize === 1024 && dist < 43) want = Math.max(want, 1024);
    if (ch.texSize !== want && ch.reqSize !== want) {
      this._requestChunkTexture(ch, want);
    }
  }

  _updateChunkPositions(ch) {
    const pos = ch.geo.attributes.position.array;
    const ve = ch.vertsEcef;
    const o = this.origin, b = this.basis;
    const n = ch.count;
    for (let k = 0; k < n; k++) {
      const dx = ve[k * 3] - o.x, dy = ve[k * 3 + 1] - o.y, dz = ve[k * 3 + 2] - o.z;
      pos[k * 3] = dx * b.ex + dy * b.ey + dz * b.ez;
      pos[k * 3 + 1] = dx * b.ux + dy * b.uy + dz * b.uz;
      pos[k * 3 + 2] = -(dx * b.nx + dy * b.ny + dz * b.nz);
    }
    ch.geo.attributes.position.needsUpdate = true;
  }

  _removeChunk(ch) {
    ch.disposed = true;
    this.scene.remove(ch.mesh);
    ch.geo.dispose();
    if (ch.texture) ch.texture.dispose();
    ch.mat.dispose();
    this.chunks.delete(ch.key);
  }

  _updateTerrain() {
    const R = this.viewRadius;
    const lat = this.airLat, lon = this.airLon;
    const dLat = R / 111320 + 1.0;
    const cosLat = Math.max(0.15, Math.cos(lat * DEG));
    const dLon = Math.min(180, R / (111320 * cosLat) + 1.0);
    const iy0 = Math.max(-90, Math.floor(lat - dLat)), iy1 = Math.min(89, Math.floor(lat + dLat));
    const ix0 = Math.floor(lon - dLon), ix1 = Math.floor(lon + dLon);
    const desired = new Set();
    for (let iy = iy0; iy <= iy1; iy++) {
      for (let ix = ix0; ix <= ix1; ix++) {
        const wx = ((ix + 180) % 360 + 360) % 360 - 180;
        const key = wx + "_" + iy;
        if (desired.has(key)) continue;
        const d = haversineM(lat, lon, iy + 0.5, wx + 0.5);
        if (d > R + 90000) continue;
        desired.add(key);
        let ch = this.chunks.get(key);
        if (!ch) ch = this._createChunk(wx, iy);
        this._updateChunkPositions(ch);
        this._updateChunkLod(ch);
      }
    }
    for (const [key, ch] of this.chunks) {
      if (!desired.has(key)) this._removeChunk(ch);
    }
  }

  // ------------------------------------------------------------------ ВПП и подписи аэропортов

  _createRunwayMesh(item) {
    const r = item.r;
    const lengthM = haversineM(r[RW.LAT1], r[RW.LON1], r[RW.LAT2], r[RW.LON2]);
    const widthM = clamp(Number(r[RW.WIDTH]) || 30, 8, 120);
    // длина нужна текстуре — передаём копией
    const rr = r.slice();
    rr.widthLenM = lengthM;
    const texCanvas = makeRunwayTexture(rr);
    const tex = new THREE.CanvasTexture(texCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAniso;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    const geo = makeRunwayGeometry(widthM, lengthM);
    const mat = new THREE.MeshLambertMaterial({
      map: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = true;
    this.scene.add(mesh);
    const midLat = item.midLat, midLon = item.midLon;
    const elev = this.world.effectiveElevation(midLat, midLon) + 0.08;
    const obj = {
      i: item.i, r, mesh, geo, mat, tex, midLat, midLon, elev, widthM, lengthM,
      tLat: r[RW.LAT1], tLon: r[RW.LON1], oLat: r[RW.LAT2], oLon: r[RW.LON2],
    };
    mesh.matrixAutoUpdate = false;
    return obj;
  }

  _disposeRunway(obj) {
    this.scene.remove(obj.mesh);
    obj.geo.dispose();
    obj.tex.dispose();
    obj.mat.dispose();
  }

  _createLabelSprite(a, idx) {
    const canvas = makeAirportLabelTexture(a[0], a[1]);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, this.maxAniso);
    tex.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({
      map: tex, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: true,
    });
    const sp = new THREE.Sprite(mat);
    sp.renderOrder = 20;
    sp.frustumCulled = false;
    const elev = this.world.effectiveElevation(a[2], a[3]) + 240;
    sp.userData = { i: idx, lat: a[2], lon: a[3], elev, aspect: 4 };
    sp.position.set(0, 0, 0);
    this.scene.add(sp);
    return sp;
  }

  _disposeLabelSprite(sp) {
    this.scene.remove(sp);
    if (sp.material.map) sp.material.map.dispose();
    sp.material.dispose();
  }

  _refreshDynamic(now) {
    const lat = this.airLat, lon = this.airLon;
    this.lastDynRefresh = now;
    this.lastDynLat = lat; this.lastDynLon = lon;

    // ВПП
    const rwyRadius = clamp(30000 + this.airHeight * 6, 30000, 90000);
    const near = this.world.runwaysNear(lat, lon, rwyRadius).slice(0, 140);
    const wanted = new Set();
    for (const item of near) {
      wanted.add(item.i);
      if (!this.runwayMeshes.has(item.i)) {
        this.runwayMeshes.set(item.i, this._createRunwayMesh(item));
      }
    }
    for (const [i, obj] of this.runwayMeshes) {
      if (!wanted.has(i)) {
        this._disposeRunway(obj);
        this.runwayMeshes.delete(i);
      }
    }

    // подписи аэропортов
    const labelRadius = Math.min(Math.max(this.viewRadius * 0.85, 50000), 260000);
    const aps = this.world.airportsNear(lat, lon, labelRadius, 26);
    const wantedLabels = new Set();
    for (const it of aps) {
      wantedLabels.add(it.i);
      if (!this.labelSprites.has(it.i)) {
        this.labelSprites.set(it.i, this._createLabelSprite(it.a, it.i));
      }
    }
    for (const [i, sp] of this.labelSprites) {
      if (!wantedLabels.has(i)) {
        this._disposeLabelSprite(sp);
        this.labelSprites.delete(i);
      }
    }
  }

  _updateDynamicPositions() {
    const A = this._tmpA, B = this._tmpB;
    for (const obj of this.runwayMeshes.values()) {
      // концы полосы в локальных координатах
      this.geoToLocal(obj.tLat, obj.tLon, obj.elev, A);
      this.geoToLocal(obj.oLat, obj.oLon, obj.elev, B);
      const dx = B.x - A.x, dz = B.z - A.z;
      const m = obj.mesh;
      m.position.set((A.x + B.x) * 0.5, (A.y + B.y) * 0.5, (A.z + B.z) * 0.5);
      const rotY = Math.atan2(-dx, -dz);
      m.rotation.set(0, rotY, 0);
      m.updateMatrix();
    }
    for (const sp of this.labelSprites.values()) {
      const u = sp.userData;
      this.geoToLocal(u.lat, u.lon, u.elev, A);
      sp.position.set(A.x, A.y, A.z);
    }
  }

  // ------------------------------------------------------------------ кадр

  _updateCameraTargets(dt) {
    const k = 1 - Math.exp(-dt * 14);
    const kLook = 1 - Math.exp(-dt * 20);
    const h = (this.worldReady ? this.airHdg : 90) * DEG;
    const fwd = new THREE.Vector3(Math.sin(h), 0, -Math.cos(h));
    const right = new THREE.Vector3(Math.cos(h), 0, Math.sin(h));
    const cp = Math.cos(this.orbitPitch), sp = Math.sin(this.orbitPitch);
    const wantPos = new THREE.Vector3()
      .addScaledVector(fwd, -this.dist * cp * Math.cos(this.orbitYaw))
      .addScaledVector(right, this.dist * cp * Math.sin(this.orbitYaw))
      .add(new THREE.Vector3(0, this.dist * sp + 2.4, 0));
    const wantLook = new THREE.Vector3(0, 4.0, 0);
    this.camPos.lerp(wantPos, k);
    this.camLook.lerp(wantLook, kLook);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  _placeCameraImmediate() {
    const h = (this.worldReady ? this.airHdg : 90) * DEG;
    const fwd = new THREE.Vector3(Math.sin(h), 0, -Math.cos(h));
    const right = new THREE.Vector3(Math.cos(h), 0, Math.sin(h));
    const cp = Math.cos(this.orbitPitch), sp = Math.sin(this.orbitPitch);
    this.camPos.set(0, 2.4, 0)
      .addScaledVector(fwd, -this.dist * cp)
      .addScaledVector(right, this.dist * cp * Math.sin(this.orbitYaw));
    this.camPos.y += this.dist * sp;
    this.camLook.set(0, 4.0, 0);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  render() {
    const now = performance.now();
    let dt = (now - this.lastRenderT) / 1000;
    this.lastRenderT = now;
    if (!(dt > 0) || dt > 0.25) dt = 1 / 60;

    if (this.worldReady && this.lastSimTime != null) {
      // радиус обзора зависит от высоты и отдаления камеры
      const base = 50000 + this.airHeight * 35;
      const R = clamp(Math.max(base, this.dist * 3), 60000, 420000);
      this.viewRadius = R;
      this.scene.fog.near = R * 0.22;
      this.scene.fog.far = R * 0.96;

      this._updateTerrain();

      const moved = haversineM(this.lastDynLat, this.lastDynLon, this.airLat, this.airLon);
      if (!this.lastDynRefresh || now - this.lastDynRefresh > 350 || moved > 800) {
        this._refreshDynamic(now);
      }
      this._updateDynamicPositions();
    }

    this._updateCameraTargets(dt);

    // размер подписей аэропортов подбираем по расстоянию до камеры
    for (const sp of this.labelSprites.values()) {
      const d = this.camera.position.distanceTo(sp.position);
      const hgt = clamp(d * 0.022, 24, 3200);
      sp.scale.set(hgt * sp.userData.aspect, hgt, 1);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
