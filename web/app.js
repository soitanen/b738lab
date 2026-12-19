// B738 Lab web — связка веб-интерфейса с локальным сервером b738lab-web.
import { Scene3D } from "./scene3d.js";
import { Chart } from "./chart.js";
import { Instruments } from "./instruments.js";
import { AirportPicker } from "./airportpicker.js";
import { Autopilot } from "./autopilot.js";
import { McpPanel } from "./mcp.js";

const $ = (id) => document.getElementById(id);

const st = {
  tel: {},
  controls: { throttle: 0, pitch: 0, roll: 0, yaw: 0, flap: 0.375, gear: true, brakes: false, trim: 0 },
  paused: false,
  scenario: "runway",
  status: "",
  timeScale: 1,
  tab: "flight",
  dragging: { throttle: false, pitch: false, roll: false, yaw: false, ts: false },
  magVarDeg: 0,          // магнитное склонение WMM2025, град. (восточное +), по позиции/дате
  displayHdgTrue: null,  // стартовый истинный курс, пока курс в JSBSim не синхронизирован
};

const FLAP_DEG = [0, 1, 2, 5, 10, 15, 25, 30, 40];
const flapIndex = (c) => Math.max(0, Math.min(8, Math.round((c || 0) * 8)));
const flapDeg = (c) => FLAP_DEG[flapIndex(c)];
// Углы шкалы прибора положения закрылок (стандартные математические, против часовой
// стрелки, 0° — вправо): UP слева (180°) → по часовой стрелке через верх к 40 (внизу).
const FLAP_SCALE = [
  { deg: 0, ang: 180 }, { deg: 1, ang: 146.25 }, { deg: 2, ang: 112.5 }, { deg: 5, ang: 78.75 },
  { deg: 10, ang: 45 }, { deg: 15, ang: 11.25 }, { deg: 25, ang: -22.5 }, { deg: 30, ang: -56.25 },
  { deg: 40, ang: -90 },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v) => Number(v || 0);

async function api(path, body) {
  const opt = body === undefined ? {} : {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
  const r = await fetch(path, opt);
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
}

const post = (obj) => api("/api/control", obj).catch(() => null);

// ---------------------------------------------------------------- элементы
const instr = new Instruments();
instr.init();
const scene = new Scene3D($("view3d"));
const chart = new Chart($("qtg-chart"));
// Автопилот/автотяга и панель MCP (логика портирована из extrinofms, см. autopilot.js)
const ap = new Autopilot();
const mcp = new McpPanel(ap);

// Коэффициенты автопилота/автотяги читаются из web/autopilot.txt при каждой
// загрузке страницы (правится вручную без пересборки; достаточно обновить
// страницу). Если файла нет — используются встроенные значения по умолчанию.
async function loadAutopilotConfig() {
  try {
    const r = await fetch("autopilot.txt?v=" + Date.now(), { cache: "no-store" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const text = await r.text();
    const info = ap.applyConfigText(text, "web/autopilot.txt");
    console.info(`[MCP] Конфиг автопилота: web/autopilot.txt — применено ${info.applied}/${info.total} параметров` +
      (info.unknown.length ? `; неизвестные ключи: ${info.unknown.join(", ")}` : "") +
      (info.errors.length ? `; ошибки: ${info.errors.join("; ")}` : ""));
    if (info.errors.length) console.warn("[MCP] Ошибки в web/autopilot.txt:", info.errors);
  } catch (e) {
    ap.configInfo = { ...ap.configInfo, loaded: false, source: "web/autopilot.txt", error: String((e && e.message) || e) };
    console.warn("[MCP] web/autopilot.txt не загружен — используются встроенные коэффициенты:", e);
  }
  mcp.sync();
}

// ------------------------------------------------ реальный курс самолёта в JSBSim
// Сервер b738lab-web при старте/сбросе любого сценария зашивает в начальные
// условия курс 90° (ic/psi-true-deg=90, attitude/psi-rad=1.57). Для старта на
// выбранной ВПП это неверно. Свойства ic/psi-true-deg/rad доступны для записи,
// а действие runIC применяет их к состоянию симуляции. После этого
// attitude/psi-rad — истинный курс ВПП, приборы показывают магнитный курс по
// склонению WMM2025.
const simFix = { done: false, busy: false, awaiting: false, scenario: null, lastTime: null };

let airportPicker = null;      // выбор аэропорта/ВПП (инициализируется после загрузки мира)
let activeStart = null;        // текущая точка старта
let selectingStart = false;    // идёт переключение аэропорта (не трогаем syncSimStart)

const angDiff = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);

async function setSimProp(name, value) {
  const r = await api("/api/props/set", { name, value: String(value) });
  if (!r || !r.ok) throw new Error("props/set failed: " + name);
}

function currentStart() { return scene.start || scene.world.start; }

async function applySimStart() {
  if (simFix.busy || !scene.worldReady) return;
  simFix.busy = true;
  simFix.done = false;
  scene.headingReady = false;
  const stt = currentStart();
  const scenario = simFix.scenario || "runway";
  // Высота аэродрома над уровнем моря (футы) — из Airports.txt (meta/airport)
  const fieldFt = Number(stt.elevation_m || 0) / 0.3048;
  try {
    const rad = stt.heading_true_deg * Math.PI / 180;
    await setSimProp("ic/psi-true-deg", stt.heading_true_deg);
    await setSimProp("ic/psi-true-rad", rad);
    // На земле (сценарий runway) синхронизируем и координаты JSBSim с выбранным
    // аэропортом. В полёте (cruise/climb) lat/lon IC не трогаем: exe уже настроил
    // триммер и скорость, а смена IC lat/lon сбивает балансировку крейсерского режима.
    if (scenario === "runway") {
      const lat = Number(stt.lat), lon = Number(stt.lon);
      const latRad = lat * Math.PI / 180;
      const e2 = 0.00669437999014;
      const gcRad = Math.atan((1 - e2) * Math.tan(latRad));
      await setSimProp("ic/lat-geod-deg", lat);
      await setSimProp("ic/lat-geod-rad", latRad);
      await setSimProp("ic/lat-gc-deg", gcRad * 180 / Math.PI);
      await setSimProp("ic/lat-gc-rad", gcRad);
      await setSimProp("ic/long-gc-deg", lon);
      await setSimProp("ic/long-gc-rad", lon * Math.PI / 180);
      // Реальная высота аэродрома: рельеф JSBSim и высота самолёта над уровнем моря
      await setSimProp("ic/terrain-elevation-ft", fieldFt);
      await setSimProp("ic/h-sl-ft", fieldFt);
    } else {
      // Горизонт/набор: номинальная высота сценария над уровнем моря (10 000 / 5 000 ft),
      // но рельеф под самолётом — высота выбранного аэродрома (для расчёта AGL).
      // Если аэродром выше номинала (высокогорный), отсчитываем высоту от него.
      const nominalFt = scenario === "climb" ? 5000 : 10000;
      let altFt = nominalFt;
      if (altFt <= fieldFt + 500) altFt = fieldFt + nominalFt;
      await setSimProp("ic/terrain-elevation-ft", fieldFt);
      await setSimProp("ic/h-sl-ft", altFt);
    }
    await api("/api/control", { action: "runIC" });
    simFix.awaiting = true;
  } catch (e) {
    // сервер недоступен/ошибка — повторим на следующем опросе (done остался false)
  } finally {
    simFix.busy = false;
  }
}

// Вызывается на каждом опросе /api/state до добавления снимка в буфер сглаживания.
function syncSimStart(s) {
  if (!scene.worldReady) return;
  const t = s.tel || {};
  const time = Number(t.time || 0);
  const scenario = s.scenario || "";
  const changed = simFix.scenario !== null && simFix.scenario !== scenario;
  const rewound = simFix.lastTime != null && time + 0.05 < simFix.lastTime;
  simFix.scenario = scenario;
  simFix.lastTime = time;
  if (selectingStart) return;                    // идёт переключение аэропорта (selectStart)
  const startHdg = currentStart().heading_true_deg;
  if (simFix.awaiting) {
    if (changed || rewound) {
      simFix.awaiting = false;          // сценарий сменился, пока ждали — применим заново
    } else if (angDiff(Number(t.hdg || 0), startHdg) < 1.0) {
      simFix.awaiting = false;
      simFix.done = true;
      scene.headingReady = true;
      resetSmoothing();                 // без плавного доворота 90°→255° в буфере
      return;
    } else {
      return;                           // ждём, пока runIC отразится в телеметрии
    }
  }
  if (simFix.busy) return;
  if (!simFix.done || changed || rewound) {
    scene.headingReady = false;
    applySimStart();
  }
}

// ------------------------------------------------ динамический рельеф в JSBSim
// JSBSim сам по себе не знает DEM: его ground reactions и AGL используют
// position/terrain-elevation-asl-ft. Свойство доступно для записи и на лету
// меняет ic/terrain-elevation-ft и metrics/terrain-radius. Поэтому при полёте
// подставляем сюда реальную высоту рельефа под самолётом (effectiveElevation:
// DEM + выравнивание аэродромов) — можно снижаться ниже высоты аэродрома
// взлёта (например, в Гранд-Каньон из KGCN), а земля остаётся там, где она
// есть на самом деле. Обновляем при смещении/изменении высоты, не чаще 4 Гц.
const simTerrain = { lastAt: 0, lastAltM: null, busy: false };

function syncSimTerrain() {
  if (!scene.worldReady || !scene.headingReady || selectingStart) return;
  if (simFix.busy || simFix.awaiting) return;      // не мешаем runIC
  const altM = scene.airElev;
  if (!Number.isFinite(altM)) return;
  const now = performance.now();
  if (simTerrain.busy || now - simTerrain.lastAt < 250) return;
  const changed = simTerrain.lastAltM == null || Math.abs(altM - simTerrain.lastAltM) > 1;
  if (!changed && now - simTerrain.lastAt < 2000) return;   // без изменений — редко
  simTerrain.busy = true;
  simTerrain.lastAt = now;
  simTerrain.lastAltM = altM;
  setSimProp("position/terrain-elevation-asl-ft", altM / 0.3048).catch(() => {
    simTerrain.lastAltM = null;                    // повторим на следующем кадре
  }).finally(() => { simTerrain.busy = false; });
}

function ensureAirportPicker() {
  if (airportPicker || !scene.worldReady || !scene.start) return;
  activeStart = Object.assign({}, scene.start);
  airportPicker = new AirportPicker(scene.world, {
    input: $("airport-search"),
    suggest: $("airport-suggest"),
    runway: $("runway-select"),
    info: $("airport-info"),
    preferred: { icao: scene.start.icao, runway: scene.start.runway },
    getNear: () => ({ lat: scene.airLat, lon: scene.airLon }),
    onSelect: (start) => selectStart(start),
  });
  airportPicker.init(activeStart);
}

// Пользователь выбрал аэропорт/торец ВПП: переставляем 3D-мир и перезапускаем
// текущий сценарий на сервере, затем применяем курс и координаты выбранной точки.
async function selectStart(start) {
  activeStart = Object.assign({}, start);
  while (simFix.busy) await new Promise((r) => setTimeout(r, 10));
  selectingStart = true;
  // Сначала догружаем DEM-тайл выбранной точки (1', 10° тайлы), потом переставляем мир.
  try { await scene.world.ensureDemForPoint(start.lat, start.lon); } catch (e) { /* ok */ }
  scene.setStart(start);
  simFix.awaiting = false;
  simFix.done = false;
  simTerrain.lastAltM = null;
  simTerrain.lastAt = 0;
  st.displayHdgTrue = start.heading_true_deg;
  try {
    await api("/api/control", { scenario: st.scenario || "runway" });
  } catch (e) { /* всё равно пробуем применить старт */ }
  selectingStart = false;
  await applySimStart();
}

// ---------------------------------------------------------------- телеметрия

// ---------------------------------------------------------------- сглаживание
// Сервер отдаёт телеметрию ~20 раз/с, а кадров 60: без интерполяции самолёт и
// приборы «дёргаются». Держим буфер последних снимков (с временем симуляции) и
// ведём «часы отрисовки»: они идут по реальному времени со скоростью timeScale
// и мягко подтягиваются к точке на lag позади последнего снимка. В отличие от
// привязки к моментам прихода опросов, это не дрожит при задержках сети/таймеров.
const snaps = [];         // { tel, tSim, at } — последние снимки телеметрии
let renderT = null;       // время симуляции, которое рисуем в текущем кадре
let lastFrameAt = null;   // момент предыдущего кадра (performance.now)
let snapTs = 1;           // timeScale из последнего опроса
let snapPaused = false;

function resetSmoothing() {
  snaps.length = 0;
  renderT = null;
  lastFrameAt = null;
}

function pushSnapshot(tel, ts, paused, at) {
  snapTs = ts || 1;
  snapPaused = !!paused;
  const t = tel && typeof tel.time === "number" ? tel.time : 0;
  if (snapPaused) {
    resetSmoothing();
    snaps.push({ tel: tel || {}, tSim: t, at });
    return;
  }
  const last = snaps[snaps.length - 1];
  // перезагрузка сцены / скачок времени — буфер недействителен
  if (last && (t < last.tSim - 1e-6 || t > last.tSim + 5)) resetSmoothing();
  snaps.push({ tel: tel || {}, tSim: t, at });
  while (snaps.length > 48) snaps.shift();     // ~2.4 с истории при 20 Гц
  if (renderT == null) renderT = t;
}

function lerpTel(a, b, al) {
  const out = {};
  for (const k in b) {
    const va = a[k], vb = b[k];
    if (typeof vb === "number" && typeof va === "number") {
      if (k === "hdg") {
        const d = ((vb - va) % 360 + 540) % 360 - 180;
        out[k] = ((va + d * al) % 360 + 360) % 360;
      } else {
        out[k] = va + (vb - va) * al;
      }
    } else {
      out[k] = vb;
    }
  }
  return out;
}

function sampleAt(t) {
  const n = snaps.length;
  if (!n) return null;
  if (t <= snaps[0].tSim) return snaps[0].tel;
  if (t >= snaps[n - 1].tSim) return snaps[n - 1].tel;
  for (let i = n - 1; i > 0; --i) {
    const a = snaps[i - 1], b = snaps[i];
    if (t >= a.tSim && t <= b.tSim) {
      const span = b.tSim - a.tSim;
      return lerpTel(a.tel, b.tel, span > 1e-9 ? (t - a.tSim) / span : 1);
    }
  }
  return snaps[n - 1].tel;
}

function renderTel() {
  const now = performance.now();
  if (!snaps.length) return st.tel;
  const last = snaps[snaps.length - 1];
  if (snapPaused) return last.tel;
  const dt = lastFrameAt == null ? 1 / 60 : Math.min(0.1, Math.max(0, (now - lastFrameAt) / 1000));
  lastFrameAt = now;
  if (renderT == null) renderT = last.tSim;
  renderT += dt * snapTs;                             // часы идут по реальному времени
  const lag = Math.min(0.20, Math.max(0.05, 0.15 * snapTs));
  const target = last.tSim - lag;                     // цель — на ~0.15 с позади последнего снимка
  const err = target - renderT;
  if (Math.abs(err) > 0.5) renderT = target;          // большой скачок (пауза/перезагрузка) — сразу
  else renderT += err * (1 - Math.exp(-dt * 1.5));    // иначе мягко подтягиваемся (без рывков скорости)
  renderT = Math.max(snaps[0].tSim, Math.min(last.tSim, renderT));
  return sampleAt(renderT);
}

function applyState(s) {
  ensureAirportPicker();
  syncSimStart(s);
  st.magVarDeg = scene.magVarDeg || 0;
  st.displayHdgTrue = (scene.worldReady && !scene.headingReady) ? currentStart().heading_true_deg : null;
  pushSnapshot(s.tel || {}, s.timeScale || 1, s.paused, performance.now());
  st.tel = s.tel || {};
  st.controls = s.controls || st.controls;
  st.paused = !!s.paused;
  st.scenario = s.scenario || "runway";
  st.status = s.status || "";
  st.timeScale = s.timeScale || 1;

  // runIC (синхронизация курса) ставит на сервере статус «RunIC выполнен» —
  // показываем привычное описание сценария.
  const scnStatus = {
    runway: "ВПП — готов к взлёту",
    cruise: "Горизонт 10 000 ft / 250 kt — триммер",
    climb: "Набор 5 000 ft / 250 kt — триммер",
  };
  const shownStatus = (/^RunIC/.test(st.status) && scnStatus[st.scenario]) ? scnStatus[st.scenario] : st.status;
  $("status").textContent = shownStatus + (s.error ? " — " + s.error : "");
  const ver = $("ver");
  if (ver) {
    if (s.version) {
      ver.textContent = "v" + s.version + " · " + Math.round(s.simHz || 0) + " Гц";
      ver.classList.remove("warn");
    } else {
      ver.textContent = "старый сервер — перезапустите b738lab-web";
      ver.classList.add("warn");
    }
  }
  $("pauseBadge").classList.toggle("hidden", !st.paused);
  $("btn-pause").textContent = st.paused ? "Пуск (P)" : "Пауза (P)";
  if ($("scenario").value !== st.scenario) $("scenario").value = st.scenario;

  updateSide(st.tel);
  updateControlsUi();
  updateFlapIndicator();
  stepAutopilot(s);
}

// ---------------------------------------------------------------- закрылки: выпуск/уборка и прибор
// Клик/клавиша двигает задатчик ровно на одну позицию (UP,1,2,5,10,15,25,30,40)
// без перескока с 40 на 0. Сервер получает абсолютное значение flap (0..1).
function flapStep(dir) {
  const cur = flapIndex(st.controls.flap);
  const next = clamp(cur + dir, 0, 8);
  if (next === cur) return;
  st.controls.flap = next / 8;      // оптимистично, чтобы частые клики не терялись до опроса
  updateControlsUi();
  updateFlapIndicator();
  post({ flap: next / 8 });
}

// Прибор положения закрылок (круговая шкала + L.E. FLAPS TRANSIT/EXT):
// стрелка плавно следует за фактическим flapDeg из телеметрии, TRANSIT горит,
// пока фактические закрылки не дошли до заданной позиции, EXT — когда
// предкрылки полностью выпущены (закрылки ≥ 5° и движение завершено).
function updateFlapIndicator() {
  const t = st.tel || {}, c = st.controls || {};
  const actual = clamp(num(t.flapDeg), 0, 40);
  const idx = flapIndex(c.flap);
  const targetDeg = FLAP_DEG[idx];
  let i = 0;
  while (i < FLAP_SCALE.length - 2 && actual > FLAP_SCALE[i + 1].deg) i++;
  const p0 = FLAP_SCALE[i], p1 = FLAP_SCALE[i + 1];
  const frac = clamp((actual - p0.deg) / Math.max(0.001, p1.deg - p0.deg), 0, 1);
  const ang = p0.ang + (p1.ang - p0.ang) * frac;
  const ptr = $("flap-pointer");
  if (ptr) ptr.setAttribute("transform", `rotate(${(180 - ang).toFixed(1)} 100 100)`);
  const transit = Math.abs(actual - targetDeg) > 0.35;
  const ext = !transit && targetDeg >= 5 && actual >= 4.5;
  $("le-transit").classList.toggle("on", transit);
  $("le-ext").classList.toggle("on", ext);
  const cur = $("flap-cur");
  if (cur) cur.textContent = Math.round(actual) + "°";
  const ind = $("flap-indicator");
  if (ind) {
    ind.title = `Закрылки: факт ${actual.toFixed(1)}° · задано ${targetDeg}°` +
      (transit ? " · TRANSIT (перекладка)" : "") + (ext ? " · L.E. FLAPS EXT" : "");
  }
}

// ---------------------------------------------------------------- автопилот MCP
// Такт логики автопилота/автотяги выполняется на каждом опросе телеметрии
// (модельное время — по tel.time), команды выдаются в /api/control.
const manualHeld = { pitch: false, roll: false };
const apTrack = { configured: false, key: "", scenario: null, firstLoad: true };

function apStart() { return activeStart || scene.start || (scene.world && scene.world.start) || null; }
function apStartKey(st) {
  return st ? [st.icao || "", st.runway || "", st.lat, st.lon, st.heading_true_deg, st.elevation_m].join("|") : "";
}

function stepAutopilot(s) {
  const t = s.tel || {};
  const time = Number(t.time || 0);
  const scenario = s.scenario || "runway";
  const start = apStart();
  const key = apStartKey(start) + "|" + scenario;
  const magVar = st.magVarDeg || scene.magVarDeg || 0;
  const rewound = ap.lastTelTime != null && time + 0.05 < ap.lastTelTime;

  // загрузка мира / смена сценария или ВПП / перезапуск симуляции — АП сбрасывается
  if (!apTrack.configured || apTrack.key !== key || rewound) {
    if (!start) { st.ap = ap.out; mcp.sync(); return; }
    ap.resetFlight();
    ap.configureScenario(scenario, start, magVar, t);
    apTrack.configured = true;
    apTrack.key = key;
    apTrack.scenario = scenario;
    if (apTrack.firstLoad) {
      // после перезагрузки страницы сервер мог сохранить тягу/рули прошлой сессии;
      // на земле обнуляем органы управления (как при свежем старте сценария)
      apTrack.firstLoad = false;
      if (scenario === "runway") apTrack.pendingGroundReset = true;
      if (t.wow && !s.paused) { apTrack.pendingGroundReset = false; post({ throttle: 0, pitch: 0, roll: 0, yaw: 0, trim: 0 }); }
    }
    st.magVarDeg = magVar;
    st.ap = null;
    mcp.sync();
    return;
  }

  const lastT = ap.lastTelTime;
  let dtMs = lastT == null ? 0 : (time - lastT) * 1000;
  if (!(dtMs > 0) || dtMs > 500) dtMs = 0;      // пауза/дубль/скачок времени
  const env = {
    magVarDeg: magVar,
    start,
    paused: !!s.paused,
    trueHdg: st.displayHdgTrue != null ? Number(st.displayHdgTrue) : Number(t.hdg || 0),
  };
  const out = ap.tick(t, dtMs, env);
  ap.lastTelTime = time;
  st.ap = ap.out;
  // отложенный сброс органов после перезагрузки страницы (когда runIC уже поставил самолёт на ВПП)
  if (apTrack.pendingGroundReset && scenario === "runway" && t.wow && !s.paused && simFix.done && !simFix.busy) {
    apTrack.pendingGroundReset = false;
    post({ throttle: 0, pitch: 0, roll: 0, yaw: 0, trim: 0 });
    mcp.sync();
    return;
  }
  if (!s.paused && dtMs > 0) {
    const cmd = {};
    if (out.roll != null) cmd.roll = out.roll;
    if (out.pitch != null) cmd.pitch = out.pitch;
    if (out.throttle != null) cmd.throttle = out.throttle;
    if (out.trim != null) cmd.trim = out.trim;
    // если пилот удерживает штурвал вручную — не затираем его команду нулём при снятии АП
    if (manualHeld.roll && cmd.roll === 0 && st.ap && st.ap.rollActState === "Off") delete cmd.roll;
    if (manualHeld.pitch && cmd.pitch === 0 && st.ap && st.ap.pitchActState === "Off") delete cmd.pitch;
    if (Object.keys(cmd).length) post(cmd);
  }
  mcp.sync();
}

function updateSide(t) {
  const n10 = num(t.n1_0), n11 = num(t.n1_1);
  $("n1-0").textContent = "N1 " + n10.toFixed(1) + "%";
  $("n1-1").textContent = "N1 " + n11.toFixed(1) + "%";
  $("thr-0").textContent = "Тяга " + Math.round(num(t.thrust_0)) + " lb";
  $("thr-1").textContent = "Тяга " + Math.round(num(t.thrust_1)) + " lb";
  for (const [id, n1] of [["n1bar-0", n10], ["n1bar-1", n11]]) {
    const el = $(id);
    el.style.width = Math.min(100, n1 / 104 * 100).toFixed(1) + "%";
    el.style.background = n1 > 95 ? "#f25555" : (n1 > 20 ? "#4ad06f" : "#55677a");
  }

  const gear = num(t.gear);
  $("v-flap").textContent = Math.round(num(t.flapDeg)) + "°";
  $("v-gear").textContent = gear > 0.99 ? "выпущены" : (gear < 0.01 ? "убраны" : "в движении");
  $("v-stab").textContent = num(t.stab).toFixed(1) + " ед.";
  $("s-trim-v").textContent = num(t.stab).toFixed(1) + " ед.";
  $("v-elev").textContent = num(t.elev).toFixed(3);
  $("v-ail").textContent = num(t.ail).toFixed(3);
  $("v-rud").textContent = num(t.rud).toFixed(3);
  $("v-ab").textContent = (num(t.ias) < 20 ? "—" : num(t.alpha).toFixed(1) + "°") + " / " + num(t.beta).toFixed(1) + "°";
  $("v-weight").textContent = Math.round(num(t.weight) * 0.45359237).toLocaleString("ru-RU") + " кг";
  $("v-fuel").textContent = Math.round(num(t.fuel) * 0.45359237).toLocaleString("ru-RU") + " кг";
  $("v-mach").textContent = num(t.mach).toFixed(3);
  $("v-qbar").textContent = Math.round(num(t.qbar)) + " psf";
  $("v-clcd").textContent = num(t.cl).toFixed(3) + " / " + num(t.cd).toFixed(4);
  $("v-g").textContent = num(t.g).toFixed(3);
  $("v-time").textContent = num(t.time).toFixed(1);
}

function updateControlsUi() {
  const c = st.controls;
  const setRange = (id, v, key) => {
    const el = $(id);
    if (!st.dragging[key] && Math.abs(parseFloat(el.value) - v) > 1e-6) el.value = v;
  };
  setRange("s-throttle", c.throttle, "throttle");
  setRange("s-pitch", c.pitch, "pitch");
  setRange("s-roll", c.roll, "roll");
  setRange("s-yaw", c.yaw, "yaw");
  setRange("timescale", st.timeScale, "ts");

  $("s-throttle-v").textContent = Math.round(c.throttle * 100) + "%";
  $("s-pitch-v").textContent = c.pitch.toFixed(2);
  $("s-roll-v").textContent = c.roll.toFixed(2);
  $("s-yaw-v").textContent = c.yaw.toFixed(2);
  $("v-ts").textContent = String(st.timeScale);

  const idx = flapIndex(c.flap);
  const extBtn = $("btn-flaps-ext"), retrBtn = $("btn-flaps-retr");
  const hasExt = idx < 8, hasRetr = idx > 0;
  extBtn.disabled = !hasExt;
  extBtn.textContent = hasExt ? `Закрылки ▲ ${FLAP_DEG[idx + 1]}° (F)` : "Закрылки ▲ — (F)";
  extBtn.title = hasExt ? `Выпустить закрылки: ${FLAP_DEG[idx]}° → ${FLAP_DEG[idx + 1]}° (клавиша F)` : "Закрылки уже полностью выпущены (40°)";
  retrBtn.disabled = !hasRetr;
  retrBtn.textContent = hasRetr ? `Закрылки ▼ ${FLAP_DEG[idx - 1]}° (Shift+F)` : "Закрылки ▼ — (Shift+F)";
  retrBtn.title = hasRetr ? `Убрать закрылки: ${FLAP_DEG[idx]}° → ${FLAP_DEG[idx - 1]}° (клавиши Shift+F)` : "Закрылки уже полностью убраны (UP)";
  $("btn-gear").textContent = (c.gear ? "Шасси выпущены" : "Шасси убраны") + " (G)";
  $("btn-brakes").textContent = "Тормоза: " + (c.brakes ? "ВКЛ" : "выкл") + " (B)";
}

let polling = false;
async function poll() {
  if (!polling) return;
  try {
    const s = await api("/api/state");
    applyState(s);
  } catch (e) {
    $("status").textContent = "нет связи с сервером";
  }
  setTimeout(poll, 50);
}

// ---------------------------------------------------------------- органы управления

function bindSlider(id, key, zeroOnRelease) {
  const el = $(id);
  el.addEventListener("input", () => {
    st.dragging[key] = true;
    if (key === "pitch" || key === "roll") {
      manualHeld[key] = true;
      ap.manualControl(key, true);
    } else if (key === "throttle") {
      ap.manualControl("throttle", true);
    }
    post({ [key]: parseFloat(el.value) });
  });
  el.addEventListener("change", () => {
    if (zeroOnRelease) {
      el.value = 0;
      post({ [key]: 0 });
    }
    st.dragging[key] = false;
    if (key === "pitch" || key === "roll") {
      manualHeld[key] = false;
      ap.manualControl(key, false);
    }
  });
}

bindSlider("s-throttle", "throttle", false);
bindSlider("s-pitch", "pitch", true);
bindSlider("s-roll", "roll", true);
bindSlider("s-yaw", "yaw", true);
bindSlider("timescale", "timeScale", false);

// Триммер руля высоты (стабилизатор). Короткий щелчок — шаг 0.25 ед. (trimStep),
// удержание дольше TAP_MS — плавное движение, пока кнопка нажата (trim: ±1, отпустили — trim: 0).
const TRIM_TAP_MS = 180;
const trimBtn = { dir: 0, timer: null, apOverride: false };
function trimButton(dir) { return $(dir > 0 ? "btn-trim-up" : "btn-trim-down"); }
function startTrim(dir) {
  if (trimBtn.dir === dir) return;
  if (trimBtn.dir) stopTrim(false);
  if (ap.activeAp) { ap.manualControl("pitch", true); trimBtn.apOverride = true; }   // ручной триммер снимает АП
  else trimBtn.apOverride = false;
  trimBtn.dir = dir;
  trimButton(dir).classList.add("held");
  trimBtn.timer = setTimeout(() => { trimBtn.timer = null; post({ trim: dir }); }, TRIM_TAP_MS);
}
function stopTrim(send = true) {
  if (!trimBtn.dir) return;
  const dir = trimBtn.dir;
  trimBtn.dir = 0;
  if (trimBtn.apOverride) { ap.manualControl("pitch", false); trimBtn.apOverride = false; }
  $("btn-trim-up").classList.remove("held");
  $("btn-trim-down").classList.remove("held");
  if (trimBtn.timer) {
    clearTimeout(trimBtn.timer);
    trimBtn.timer = null;
    if (send) post({ trimStep: dir });     // короткий щелчок — дискретный шаг
  } else if (send) {
    post({ trim: 0 });                     // отпустили удержание — стоп
  }
}
for (const [id, dir] of [["btn-trim-up", 1], ["btn-trim-down", -1]]) {
  const el = $(id);
  el.addEventListener("pointerdown", (e) => { e.preventDefault(); startTrim(dir); });
  el.addEventListener("pointerup", () => stopTrim());
  el.addEventListener("pointercancel", () => stopTrim());
  el.addEventListener("contextmenu", (e) => e.preventDefault());
}
// отпускание мыши/пальца вне кнопки и потеря фокуса окна тоже останавливают триммер
window.addEventListener("pointerup", () => stopTrim());
window.addEventListener("blur", () => stopTrim());

$("btn-flaps-ext").addEventListener("click", () => flapStep(1));
$("btn-flaps-retr").addEventListener("click", () => flapStep(-1));
$("btn-gear").addEventListener("click", () => post({ gear: !st.controls.gear }));
$("btn-brakes").addEventListener("click", () => post({ brakes: !st.controls.brakes }));
$("btn-pause").addEventListener("click", () => post({ action: "togglePause" }));
$("btn-reset").addEventListener("click", () => post({ action: "reload" }));
$("scenario").addEventListener("change", (e) => post({ scenario: e.target.value }));

// ---------------------------------------------------------------- клавиатура

const KEY_ACTION = {
  KeyW: "pitch+", ArrowUp: "pitch+",
  KeyS: "pitch-", ArrowDown: "pitch-",
  KeyA: "roll-", ArrowLeft: "roll-",
  KeyD: "roll+", ArrowRight: "roll+",
  KeyQ: "yaw-", KeyE: "yaw+",
  PageUp: "thr+", PageDown: "thr-",
  BracketLeft: "trimDown", BracketRight: "trimUp",
  KeyF: "flaps", KeyG: "gear", KeyB: "brakes", KeyP: "pause", KeyR: "reset",
};

window.addEventListener("keydown", (e) => {
  if (st.tab !== "flight") return;
  const tag = (e.target && e.target.tagName) || "";
  if (tag === "SELECT" || tag === "TEXTAREA") return;
  if (tag === "INPUT" && (e.target.type || "").toLowerCase() !== "range") return;
  const act = KEY_ACTION[e.code];
  if (!act) return;
  e.preventDefault();
  if (e.repeat) return;
  const c = st.controls;
  switch (act) {
  case "pitch+": case "pitch-":
    manualHeld.pitch = true; ap.manualControl("pitch", true); break;
  case "roll-": case "roll+":
    manualHeld.roll = true; ap.manualControl("roll", true); break;
  case "thr+": case "thr-":
    ap.manualControl("throttle", true); break;
  }
  switch (act) {
  case "pitch+": post({ pitch: clamp(num(c.pitch) + 0.1, -1, 1) }); break;
  case "pitch-": post({ pitch: clamp(num(c.pitch) - 0.1, -1, 1) }); break;
  case "roll-":  post({ roll: clamp(num(c.roll) - 0.1, -1, 1) }); break;
  case "roll+":  post({ roll: clamp(num(c.roll) + 0.1, -1, 1) }); break;
  case "yaw-":   post({ yaw: clamp(num(c.yaw) - 0.1, -1, 1) }); break;
  case "yaw+":   post({ yaw: clamp(num(c.yaw) + 0.1, -1, 1) }); break;
  case "thr+":   post({ throttle: clamp(num(c.throttle) + 0.05, 0, 1) }); break;
  case "thr-":   post({ throttle: clamp(num(c.throttle) - 0.05, 0, 1) }); break;
  case "trimUp":   startTrim(1); break;
  case "trimDown": startTrim(-1); break;
  case "flaps":  flapStep(e.shiftKey ? -1 : 1); break;
  case "gear":   post({ gear: !c.gear }); break;
  case "brakes": post({ brakes: !c.brakes }); break;
  case "pause":  post({ action: "togglePause" }); break;
  case "reset":  post({ action: "reload" }); break;
  }
});

window.addEventListener("keyup", (e) => {
  if (st.tab !== "flight") return;
  const tag = (e.target && e.target.tagName) || "";
  if (tag === "SELECT" || tag === "TEXTAREA") return;
  if (tag === "INPUT" && (e.target.type || "").toLowerCase() !== "range") return;
  const act = KEY_ACTION[e.code];
  if (act === "pitch+" || act === "pitch-") {
    manualHeld.pitch = false; ap.manualControl("pitch", false); post({ pitch: 0 });
  } else if (act === "roll-" || act === "roll+") {
    manualHeld.roll = false; ap.manualControl("roll", false); post({ roll: 0 });
  } else if (act === "yaw-") post({ yaw: 0 });
  else if (act === "yaw+") post({ yaw: 0 });
  else if (act === "trimUp" || act === "trimDown") stopTrim();
});

// ---------------------------------------------------------------- вкладки

function setTab(name) {
  st.tab = name;
  document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  document.querySelectorAll(".page").forEach((p) => p.classList.toggle("active", p.id === "page-" + name));
  if (name === "flight") { scene.resize(); lastFrameAt = null; lastInstrAt = 0; instr.renderPfd(renderTel(), st); }
  if (name === "instr") { lastInstrAt = 0; renderInstr(); }
  if (name === "qtg") { chart.resize(); renderQtgDetail(); }
  if (name === "props") { loadProps(); initPropPrefixes(); }
}
document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));

// ---------------------------------------------------------------- приборы 737 (SVG пользователя)

let lastInstrAt = 0;   // последняя отрисовка SVG-приборов (не чаще ~30 раз/с)
let lastInstrScn = "";

function renderInstr() {
  const t = renderTel();
  st.rendered = t;
  instr.render(t, st);
  if (lastInstrScn !== st.scenario) {
    lastInstrScn = st.scenario;
    const el = $("instr-scn");
    if (el) el.textContent = st.scenario === "cruise" ? "Горизонт" : (st.scenario === "climb" ? "Набор" : "ВПП");
  }
}

// ---------------------------------------------------------------- QTG

const qtg = { list: [], results: {}, current: null, col: 0 };

async function loadQtg() {
  try {
    qtg.list = await api("/api/qtg");
    if (qtg.list.length && !qtg.current) qtg.current = qtg.list[0].id;
    renderQtgList();
    renderQtgDetail();
  } catch (e) { /* сервер недоступен */ }
}

function qtgMeta(id) { return qtg.list.find((t) => t.id === id) || null; }

function renderQtgList() {
  const box = $("qtg-list");
  box.innerHTML = "";
  for (const t of qtg.list) {
    const res = qtg.results[t.id];
    const item = document.createElement("div");
    item.className = "qtg-item" + (t.id === qtg.current ? " sel" : "");
    const stCls = !res ? "" : (res.passed ? " pass" : " fail");
    const stTxt = !res ? "—" : (res.passed ? "PASS" : "FAIL");
    item.innerHTML =
      `<div class="tt"><div class="t"></div><div class="i"></div></div>` +
      `<div class="st${stCls}">${stTxt}</div>`;
    item.querySelector(".t").textContent = t.title;
    item.querySelector(".i").textContent = t.id;
    item.addEventListener("click", () => { qtg.current = t.id; qtg.col = 0; renderQtgList(); renderQtgDetail(); });
    box.appendChild(item);
  }
}

function renderQtgDetail() {
  const meta = qtgMeta(qtg.current);
  const res = qtg.current ? qtg.results[qtg.current] : null;

  $("qtg-title").textContent = meta ? meta.title : "Выберите тест слева";
  $("qtg-desc").textContent = meta ? (meta.description || "") : "";

  const verdict = $("qtg-verdict");
  verdict.textContent = res ? (res.passed ? "PASS" : "FAIL") : "";
  verdict.className = "verdict" + (res ? (res.passed ? " pass" : " fail") : "");
  $("qtg-error").textContent = res && res.error ? res.error : "";

  const checks = $("qtg-checks");
  checks.innerHTML = "";
  if (res && res.checks) {
    for (const c of res.checks) {
      const d = document.createElement("div");
      d.className = "ck " + (c.ok ? "ok" : "bad");
      d.textContent = (c.ok ? "✔ " : "✘ ") + c.name + " — " + c.detail;
      checks.appendChild(d);
    }
  }

  const sel = $("qtg-output");
  sel.innerHTML = "";
  if (res && res.outputs) {
    res.outputs.forEach((o, i) => {
      const opt = document.createElement("option");
      opt.value = String(i);
      opt.textContent = o;
      sel.appendChild(opt);
    });
    qtg.col = Math.min(qtg.col, res.outputs.length - 1);
    sel.value = String(qtg.col);
  }
  updateChart();
}

function updateChart() {
  const res = qtg.current ? qtg.results[qtg.current] : null;
  if (!res || !res.columns || !res.columns[qtg.col]) {
    chart.setData([], [], "");
    return;
  }
  chart.setData(res.time, res.columns[qtg.col], res.outputs[qtg.col]);
}

$("qtg-output").addEventListener("change", (e) => { qtg.col = parseInt(e.target.value, 10) || 0; updateChart(); });

async function runOne(id) {
  const meta = qtgMeta(id);
  $("qtg-verdict").textContent = "…";
  $("qtg-verdict").className = "verdict";
  try {
    const res = await api("/api/qtg/run", { id });
    qtg.results[id] = res;
  } catch (e) { /* ignore */ }
  renderQtgList();
  renderQtgDetail();
}

async function runAll() {
  $("btn-runall").disabled = true;
  try {
    const all = await api("/api/qtg/runAll", {});
    Object.assign(qtg.results, all);
  } catch (e) { /* ignore */ }
  $("btn-runall").disabled = false;
  renderQtgList();
  renderQtgDetail();
}

$("btn-runone").addEventListener("click", () => { if (qtg.current) runOne(qtg.current); });
$("btn-runall").addEventListener("click", runAll);

// ---------------------------------------------------------------- свойства JSBSim

const props = { filter: "", prefix: "", items: [], total: 0, rows: new Map(), byName: new Map(),
                editing: null, live: true, msgTimer: null, prefixesReady: false };

function propUrl() {
  const q = new URLSearchParams();
  if (props.filter) q.set("filter", props.filter);
  if (props.prefix) q.set("prefix", props.prefix);
  q.set("limit", "400");
  return "/api/props?" + q.toString();
}

function showPropMsg(text, cls) {
  const el = $("prop-msg");
  el.textContent = text;
  el.className = "prop-msg " + (cls || "");
  clearTimeout(props.msgTimer);
  props.msgTimer = setTimeout(() => { el.textContent = ""; }, 3500);
}

async function loadProps() {
  try {
    const d = await api(propUrl());
    props.items = d.items || [];
    props.total = d.total != null ? d.total : props.items.length;
    renderPropsTable();
  } catch (e) { /* сервер недоступен */ }
}

function renderPropsTable() {
  const body = $("props-body");
  body.innerHTML = "";
  props.rows.clear();
  props.byName.clear();
  $("prop-count").textContent = "показано " + props.items.length + " из " + props.total;
  if (!props.items.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = '<td colspan="3" class="empty">Ничего не найдено</td>';
    body.appendChild(tr);
    return;
  }
  const frag = document.createDocumentFragment();
  for (const it of props.items) {
    props.byName.set(it.name, it);
    const tr = document.createElement("tr");
    tr.dataset.name = it.name;
    const tdN = document.createElement("td"); tdN.className = "nm"; tdN.textContent = it.name;
    const tdT = document.createElement("td"); tdT.className = "tp"; tdT.textContent = it.type;
    const tdV = document.createElement("td"); tdV.className = "vl";
    const span = document.createElement("span"); span.className = "val"; span.textContent = it.value;
    span.title = "клик — изменить";
    span.addEventListener("click", () => startPropEdit(tdV, span, it));
    tdV.appendChild(span);
    props.rows.set(it.name, span);
    tr.append(tdN, tdT, tdV);
    frag.appendChild(tr);
  }
  body.appendChild(frag);
}

function startPropEdit(tdV, span, it) {
  if (props.editing) return;
  const input = document.createElement("input");
  input.value = it.value;
  input.spellcheck = false;
  props.editing = { name: it.name, input };
  tdV.replaceChild(input, span);
  input.focus();
  input.select();

  let done = false;
  const finish = (apply) => {
    if (done) return;
    done = true;
    props.editing = null;
    tdV.replaceChild(span, input);
    if (apply) setProp(it.name, input.value, span);
  };
  input.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") { e.preventDefault(); finish(true); }
    else if (e.key === "Escape") { e.preventDefault(); finish(false); }
  });
  input.addEventListener("blur", () => finish(false));
}

async function setProp(name, value, span) {
  try {
    const r = await api("/api/props/set", { name, value });
    if (r.ok) {
      if (r.value != null) span.textContent = r.value;
      const it = props.byName.get(name);
      if (it && r.value != null) it.value = r.value;
      span.classList.add("flash-ok");
      showPropMsg("Записано: " + name + " = " + (r.value != null ? r.value : value), "ok");
    } else {
      span.classList.add("flash-err");
      showPropMsg(r.error || "ошибка записи", "err");
    }
    setTimeout(() => span.classList.remove("flash-ok", "flash-err"), 900);
  } catch (e) {
    showPropMsg("сервер недоступен", "err");
  }
}

async function refreshPropsValues() {
  if (st.tab !== "props" || !props.live || props.editing || !props.items.length) return;
  try {
    const d = await api(propUrl());
    const items = d.items || [];
    if (items.length !== props.items.length) {          // список изменился — перестроить таблицу
      props.items = items;
      props.total = d.total != null ? d.total : items.length;
      renderPropsTable();
      return;
    }
    for (const it of items) {
      const span = props.rows.get(it.name);
      const prev = props.byName.get(it.name);
      if (span && prev && prev.value !== it.value) {
        span.textContent = it.value;
        prev.value = it.value;
      }
    }
  } catch (e) { /* ignore */ }
}

async function initPropPrefixes() {
  if (props.prefixesReady) return;
  props.prefixesReady = true;
  try {
    const d = await api("/api/props");
    const set = new Set();
    for (const it of (d.items || [])) {
      const i = it.name.indexOf("/");
      set.add(i > 0 ? it.name.slice(0, i) : it.name);
    }
    const sel = $("prop-prefix");
    for (const p of [...set].sort()) {
      const o = document.createElement("option");
      o.value = p + "/";
      o.textContent = p;
      sel.appendChild(o);
    }
  } catch (e) { /* ignore */ }
}

let filterTimer = null;
$("prop-filter").addEventListener("input", (e) => {
  clearTimeout(filterTimer);
  filterTimer = setTimeout(() => { props.filter = e.target.value.trim(); loadProps(); }, 180);
});
$("prop-prefix").addEventListener("change", (e) => { props.prefix = e.target.value; loadProps(); });
$("prop-live").addEventListener("change", (e) => { props.live = e.target.checked; });
$("btn-runic").addEventListener("click", async () => {
  try {
    const r = await post({ action: "runIC" });
    showPropMsg(r && r.status ? r.status : "RunIC выполнен", "ok");
  } catch (e) { showPropMsg("сервер недоступен", "err"); }
});
setInterval(refreshPropsValues, 300);

// ---------------------------------------------------------------- размеры и запуск

function resizeAll() {
  scene.resize();
  chart.resize();
}
window.addEventListener("resize", resizeAll);
if (window.ResizeObserver) {
  const ro = new ResizeObserver(() => { scene.resize(); chart.resize(); });
  ro.observe($("page-flight"));
  ro.observe($("page-qtg"));
}

// Строка в 3D-виде: истинный курс (JSBSim psi), магнитный курс (приборы) и
// склонение по WMM2025 для текущих координат/высоты/даты.
let lastHdgInfoText = "";
function updateHeadingInfo() {
  const el = $("hdg-info");
  if (!el) return;
  if (!scene.worldReady) {
    if (lastHdgInfoText) { el.textContent = ""; lastHdgInfoText = ""; }
    return;
  }
  const trueHdg = scene.airHdg;
  const decl = scene.magVarDeg || 0;
  const magHdg = ((trueHdg - decl) % 360 + 360) % 360;
  const sign = decl >= 0 ? "+" : "−";
  const txt = "ИСТ " + trueHdg.toFixed(1) + "° · МАГ " + magHdg.toFixed(1) + "° · WMM2025 " +
    sign + Math.abs(decl).toFixed(2) + "°" + (scene.wmmOutOfRange ? " (вне 2025–2030)" : "");
  if (txt !== lastHdgInfoText) { el.textContent = txt; lastHdgInfoText = txt; }
  st.headingTrueDeg = trueHdg;
  st.headingMagDeg = magHdg;
  st.declinationDeg = decl;
}

function frame() {
  if (st.tab === "flight") {
    const tel = renderTel();
    st.rendered = tel;                 // последний отрисованный кадр (для диагностики/тестов)
    scene.update(tel);
    syncSimTerrain();                  // рельеф JSBSim = реальный DEM под самолётом
    st.magVarDeg = scene.magVarDeg || 0;
    st.displayHdgTrue = (scene.worldReady && !scene.headingReady) ? currentStart().heading_true_deg : null;
    const tnow = performance.now();    // PFD — ваш SVG Boeing 737-800, ~30 раз/с
    if (tnow - lastInstrAt >= 32) { lastInstrAt = tnow; instr.renderPfd(tel, st); }
    scene.render();
    updateHeadingInfo();
  } else if (st.tab === "instr") {
    const now = performance.now();
    if (now - lastInstrAt >= 32) { lastInstrAt = now; renderInstr(); }
  }
  requestAnimationFrame(frame);
}

// стартовое состояние (если открыли с ?page=qtg&run=all)
const qs = new URLSearchParams(location.search);
if (qs.get("page") === "instr") setTab("instr");
else if (qs.get("page") === "qtg") setTab("qtg");
else if (qs.get("page") === "props") setTab("props");
else { scene.resize(); }

await loadAutopilotConfig();
loadQtg().then(() => { if (qs.get("run") === "all") runAll(); });
polling = true;
poll();
requestAnimationFrame(frame);

// для отладки из консоли браузера
window.__b738 = { st, qtg, props, api, instr, scene, chart, ap, mcp };
