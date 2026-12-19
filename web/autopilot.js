// Автопилот и автотяга Boeing 737-800 для b738lab.
//
// Логика портирована из C#-исходников extrinofms (Fms.State/Autopilot/Ap.cs, At.cs,
// Fms.State/Systems/AutopilotSystem.cs, Fms.Core/Performance.cs, Filter.cs,
// Interpolator.cs) с сохранением структуры режимов, коэффициентов из
// Fms/autopilot.default.txt и условий переключения. Отличия:
//  * вместо OID-протокола FMS состояние хранится в JS-объектах;
//  * нет FMS/CDU и радионавигации: для выбранной ВПП строится синтетический
//    ILS (LOC + глиссада 3°) и LNAV (прямая на торец ВПП) — см. _computeNav();
//  * нет аппаратных усилий на штурвале — CWS-перехват штурвала моделируется
//    флагом manualOverride из интерфейса;
//  * VNAV/FMS-скорость не реализованы (нет маршрута/CDU); N1-лимиты считаются
//    по таблицам Performance.cs (двигатель 26k, OAT/TAT из телеметрии).
//
// Команды на самолёт выдаются методом tick() в виде объекта для POST /api/control:
// { roll, pitch, throttle, trim } (нормированные величины; trim — скорость
// перестановки стабилизатора -1..1, 1 = +0.5 ед/с, как у ручного триммера).

const RAD = Math.PI / 180;
const clamp = (v, a, b) => (v > b ? b : (v < a ? a : v));
const range = clamp;
const _180 = (v) => { v = v % 360; if (v > 180) v -= 360; if (v <= -180) v += 360; return v; };
const eq = (a, b) => Math.abs(a - b) < 1e-7;

// ---------------------------------------------------------------- интерполяция (Fms.Core/Interpolator.cs)
function interp1(tbl, x) {
  const n = tbl.length;
  if (x <= tbl[0][0]) return tbl[0][1];
  if (x >= tbl[n - 1][0]) return tbl[n - 1][1];
  for (let i = 0; i < n - 1; i++) {
    if (x >= tbl[i][0] && x < tbl[i + 1][0]) {
      const t = (x - tbl[i][0]) / (tbl[i + 1][0] - tbl[i][0]);
      return (1 - t) * tbl[i][1] + t * tbl[i + 1][1];
    }
  }
  return 0;
}

// tbl: первая строка — заголовок [0, x1, x2...], первый столбец — ключи y.
function interp2(tbl, x, y) {
  const rows = tbl.length;
  const cols = tbl[0].length;
  const lkp = [];
  for (let i = 1; i < cols; i++) {
    const col = [];
    for (let j = 1; j < rows; j++) col.push([tbl[j][0], tbl[j][i]]);
    lkp.push([tbl[0][i], interp1(col, y)]);
  }
  return interp1(lkp, x);
}

function parseTable(s) {
  return s.trim().split(/\r?\n/).map((l) => l.trim().split(/\s+/).map(Number));
}

// ---------------------------------------------------------------- коэффициенты (autopilot.default.txt)
// Значения по умолчанию (используются, если файл web/autopilot.txt недоступен).
const DEFAULT_CFG = {
  ApRollModeSns: 0.5,
  ApRollModeI: 0.1,
  ApRollModeP: 0.04,
  ApRollCmdFlapsUp: 0.35,
  ApRollCmdFlapsDn: 0.5,
  ApPitchModeSns: 0.1,
  ApPitchModeCsw: 0.5,
  ApTrimThreshold: 0.015,
  ApGsModeI: 0.08,
  ApGsModeP: -500,
  ApGsModeD: 1000,
  ApMcpSpdModeP: 400,
  ApVorModeP: 3,
  ApVorModeD: 600,
  ApLocModeP: 12,
  ApLocModeD: 60,
  ApLocModeI: 0.2,
  AtIasModeSns: 0.1,
  AtIasModeI: 1.5,
  AtIasModeP: 18,
  AtN1ModeFrw: 0.025,
  AtN1ModeSns: 0.05,
  AtN1ModeI: 0.2,
  AtN1ModeP: 0.2,
  RollDeltaK: [[140, 0.75], [170, 0.87], [220, 1.5], [250, 1.85], [320, 2.3]],
  PitchModeI: [[140, 1.5], [150, 1.3], [210, 1.0], [250, 0.6], [280, 0.4], [340, 0.3]],
  PitchModeP: [[140, 2.8], [150, 2.5], [210, 1.5], [250, 0.7], [280, 0.5], [340, 0.4]],
  LnavModeP: [[156, -90], [176, -60], [201, -50], [245, -35], [301, -25], [406, -15], [450, -10]],
  LnavModeD: [[156, -600], [176, -400], [201, -400], [245, -200], [301, -180], [406, -120], [450, -90]],
};

// Соответствие ключей из autopilot.txt (формат extrinofms/autopilot.default.txt)
// внутренним полям конфигурации. type: 'num' — число, 'table' — число или
// таблица вида "140: 0.75, 170: 0.87" (линейная интерполяция по x).
const CFG_KEYS = {
  'system.config.ApRollModeSns': ['ApRollModeSns', 'num'],
  'system.config.ApRollModeI': ['ApRollModeI', 'num'],
  'system.config.ApRollModeP': ['ApRollModeP', 'num'],
  'system.config.ApRollDeltaK': ['RollDeltaK', 'table'],
  'system.ApRollCmdFlapsUp': ['ApRollCmdFlapsUp', 'num'],
  'system.ApRollCmdFlapsDn': ['ApRollCmdFlapsDn', 'num'],
  'system.config.ApPitchModeSns': ['ApPitchModeSns', 'num'],
  'system.config.ApPitchModeCsw': ['ApPitchModeCsw', 'num'],
  'system.config.ApPitchModeI': ['PitchModeI', 'table'],
  'system.config.ApPitchModeP': ['PitchModeP', 'table'],
  'system.config.ApTrimThreshold': ['ApTrimThreshold', 'num'],
  'system.config.ApGsModeI': ['ApGsModeI', 'num'],
  'system.config.ApGsModeP': ['ApGsModeP', 'num'],
  'system.config.ApGsModeD': ['ApGsModeD', 'num'],
  'system.config.ApMcpSpdModeP': ['ApMcpSpdModeP', 'num'],
  'system.config.ApVorModeP': ['ApVorModeP', 'num'],
  'system.config.ApVorModeD': ['ApVorModeD', 'num'],
  'system.config.ApLocModeP': ['ApLocModeP', 'num'],
  'system.config.ApLocModeD': ['ApLocModeD', 'num'],
  'system.config.ApLocModeI': ['ApLocModeI', 'num'],
  'system.config.ApLnavModeP': ['LnavModeP', 'table'],
  'system.config.ApLnavModeD': ['LnavModeD', 'table'],
  'system.config.AtIasModeSns': ['AtIasModeSns', 'num'],
  'system.config.AtIasModeI': ['AtIasModeI', 'num'],
  'system.config.AtIasModeP': ['AtIasModeP', 'num'],
  'system.config.AtN1ModeFrw': ['AtN1ModeFrw', 'num'],
  'system.config.AtN1ModeSns': ['AtN1ModeSns', 'num'],
  'system.config.AtN1ModeI': ['AtN1ModeI', 'num'],
  'system.config.AtN1ModeP': ['AtN1ModeP', 'num'],
};
const CFG_KEYS_LOWER = Object.fromEntries(Object.entries(CFG_KEYS).map(([k, v]) => [k.toLowerCase(), v]));

function cloneCfg(src) {
  const out = {};
  for (const k of Object.keys(src)) {
    const v = src[k];
    out[k] = Array.isArray(v) ? v.map((p) => [p[0], p[1]]) : v;
  }
  return out;
}

// Значение коэффициента: число или таблица (интерполяция по x).
function cfgValue(v, x) {
  if (typeof v === 'number') return v;
  if (Array.isArray(v) && v.length) return interp1(v, x);
  return 0;
}

function parseCfgValue(raw, type) {
  const s = String(raw).trim();
  if (s === '') return null;
  const numStr = s.includes(':') ? s : s.replace(',', '.');
  if (type === 'table' && s.includes(':')) {
    const pairs = [];
    for (const part of s.split(',')) {
      const p = part.trim();
      if (!p) continue;
      const kv = p.split(':');
      if (kv.length !== 2) return null;
      const x = parseFloat(kv[0]), y = parseFloat(kv[1].trim().replace(',', '.'));
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
      pairs.push([x, y]);
    }
    if (!pairs.length) return null;
    pairs.sort((a, b) => a[0] - b[0]);
    return pairs;
  }
  const num = parseFloat(numStr);
  return Number.isFinite(num) ? num : null;
}

const FLAPS_TO_GA_SPEED = [[0, 220], [0.125, 200], [0.25, 190], [0.375, 180], [0.5, 180],
  [0.625, 170], [0.75, 160], [0.875, 150], [1, 150]];

const N1_TO_POS = [[30, 0], [40, 0.100], [50, 0.230], [60, 0.362], [70, 0.496],
  [80, 0.648], [90, 0.802], [100, 0.952]];

// Ap.cs: таблица ApVorModePTbl (первая строка — bankLimit 0..30, первый столбец — TAS)
const AP_VOR_MODE_P = parseTable(`
0    10    15    20    25    30
100  0.11  0.07  0.05  0.04  0.03
120  0.16  0.1   0.08  0.06  0.05
140  0.22  0.14  0.11  0.08  0.07
160  0.28  0.19  0.14  0.11  0.09
180  0.36  0.24  0.17  0.14  0.11
200  0.44  0.29  0.21  0.17  0.14
220  0.54  0.35  0.26  0.2   0.16
240  0.64  0.42  0.31  0.24  0.19
260  0.75  0.49  0.36  0.28  0.23
280  0.87  0.57  0.42  0.33  0.27
300  1     0.66  0.48  0.38  0.3
320  1.13  0.75  0.55  0.43  0.35
340  1.28  0.84  0.62  0.48  0.39
360  1.43  0.94  0.69  0.54  0.44
380  1.6   1.05  0.77  0.6   0.49
400  1.77  1.17  0.86  0.67  0.54
420  1.95  1.28  0.95  0.74  0.6
440  2.14  1.41  1.04  0.81  0.65
460  2.34  1.54  1.13  0.89  0.72
480  2.55  1.68  1.24  0.96  0.78
500  2.77  1.82  1.34  1.05  0.85
520  2.99  1.97  1.45  1.13  0.91
540  3.23  2.12  1.56  1.22  0.99
560  3.47  2.28  1.68  1.31  1.06
`);

// ---------------------------------------------------------------- Performance.cs (N1 limits, CFM56-7B 26k)
const TBL_OAT_N1P26 = parseTable(`
0 -2000 -1000 0 1000 2000 3000 4000 5000 6000 7000 8000 9000 10000
60 94.8 95.4 95.8 95.9 96.0 96.1 96.2 96.3 96.2 95.9 95.8 95.7 95.7
55 95.4 96.0 96.5 96.6 96.7 96.8 96.9 97.1 96.9 96.6 96.3 95.7 95.0
50 96.0 96.6 97.1 97.3 97.4 97.6 97.7 97.8 97.7 97.4 97.1 96.6 96.1
45 96.8 97.4 97.8 98.0 98.1 98.3 98.4 98.5 98.4 98.1 97.8 97.5 97.1
40 97.4 98.1 98.6 98.7 98.8 98.9 99.0 99.2 99.1 98.8 98.5 98.4 98.1
35 98.0 98.7 99.4 99.5 99.6 99.7 99.8 99.9 99.8 99.5 99.2 99.1 99.0
30 97.6 98.8 100.3 100.3 100.4 100.4 100.5 100.5 100.4 100.3 100.0 99.9 99.9
25 96.8 98.1 99.5 100.1 100.7 100.8 100.7 100.7 100.7 100.7 100.6 100.6 100.7
20 96.0 97.3 98.8 99.3 99.9 100.2 100.5 100.8 100.8 100.9 100.8 100.8 100.8
15 95.2 96.5 98.0 98.6 99.2 99.5 99.8 100.1 100.5 100.9 101.1 101.1 101.1
10 94.5 95.8 97.2 97.8 98.4 98.7 99.0 99.4 99.7 100.1 100.5 101.0 101.5
5 93.7 95.0 96.4 97.0 97.6 98.0 98.3 98.6 99.0 99.4 99.8 100.3 100.7
0 92.9 94.2 95.6 96.3 96.9 97.2 97.5 97.9 98.2 98.6 99.0 99.5 100.0
-5 92.0 93.4 94.8 95.5 96.1 96.4 96.7 97.1 97.5 97.9 98.3 98.7 99.2
-10 91.2 92.6 94.0 94.7 95.3 95.6 96.0 96.3 96.7 97.1 97.5 98.0 98.4
-15 90.4 91.7 93.2 93.9 94.5 94.8 95.2 95.6 95.9 96.3 96.7 97.2 97.6
-20 89.6 90.9 92.4 93.0 93.7 94.0 94.4 94.8 95.2 95.6 95.9 96.4 96.8
-25 88.7 90.1 91.6 92.2 92.9 93.2 93.6 94.0 94.4 94.8 95.2 95.6 96.0
-30 87.9 89.2 90.7 91.4 92.0 92.4 92.8 93.2 93.6 94.0 94.3 94.8 95.2
-35 87.0 88.4 89.9 90.5 91.2 91.6 91.9 92.4 92.8 93.1 93.5 94.0 94.4
-40 86.1 87.5 89.0 89.7 90.3 90.7 91.1 91.5 91.9 92.3 92.7 93.1 93.6
-45 85.3 86.6 88.2 88.8 89.5 89.9 90.3 90.7 91.1 91.5 91.9 92.3 92.7
-50 84.4 85.7 87.3 87.9 88.6 89.0 89.4 89.9 90.3 90.6 91.0 91.5 91.9
`);

const TBL_N1_CLIBM = parseTable(`
0 0 5000 10000 15000 20000 25000 30000 35000 37000 41000
-40 81.8 84.3 86.8 89.6 92.3 93.9 95.4 97.4 97.9 97.6
-35 82.7 85.1 87.7 90.5 93.1 94.8 96.3 98.3 98.8 98.4
-30 83.5 86 88.5 91.3 93.9 95.6 97.1 99.1 99.6 99.3
-25 84.3 86.8 89.4 92.2 94.7 96.4 97.9 100 100.5 100.1
-20 85.2 87.6 90.2 93 95.5 97.2 98.7 100.8 101.3 101
-15 86 88.5 91 93.8 96.3 98 99.6 101.1 100.8 100.4
-10 86.8 89.3 91.9 94.6 97.1 98.8 100.3 100.2 99.8 99.4
-5 87.6 90.1 92.7 95.4 97.8 99.6 100 99.2 99 98.4
0 88.3 90.9 93.5 96.2 98.6 99.6 99.1 98.5 98.2 97.5
5 89.1 91.7 94.3 97 99.2 98.6 98.1 97.7 97.3 96.5
10 89.9 92.5 95.1 97.8 98.3 97.7 97.4 96.9 96.5 95.6
15 90.6 93.2 95.9 97.5 97.4 96.9 96.7 96.2 95.7 94.6
20 91.4 94 96.5 96.7 96.6 96.2 96.1 95.4 94.9 93.7
25 92.2 94.8 95.7 95.9 95.9 95.5 95.4 94.7 94.1 92.8
30 92.9 94.8 95 95.2 95.1 94.8 94.7 93.9 93.3 91.8
35 93.6 94 94.3 94.5 94.3 94 94 93 92.4 90.8
40 93.1 93.3 93.6 93.8 93.4 93.2 93.2 92.3 92.4 90.7
45 92.4 92.6 92.8 93 92.6 92.4 92.4 93 93.1 91.4
50 91.7 92 92.1 92.2 91.7 91.5 92.4 93.7 93.8 92.1
55 91 91.2 91.3 91.4 90.8 91.5 93.1 94.4 94.5 92.8
60 90.2 90.5 90.4 90.6 90.4 92.1 93.8 95.1 95.2 93.5
`);

const TBL_N1_GA = parseTable(`
0 -2000 0 1000 2000 3000 4000 5000 6000 7000 8000 9000 10000
-50 84.1 86.8 87.5 88.2 88.6 89 89.5 90 90.3 90.7 91 91.4
-45 85 87.7 88.4 89 89.4 89.9 90.3 90.8 91.2 91.5 91.9 92.2
-40 85.9 88.6 89.2 89.9 90.3 90.7 91.2 91.6 92 92.4 92.7 93
-35 86.8 89.4 90.1 90.7 91.1 91.6 92 92.4 92.8 93.2 93.5 93.9
-30 87.6 90.3 90.9 91.6 92 92.4 92.8 93.3 93.6 94 94.3 94.7
-25 88.5 91.1 91.8 92.4 92.8 93.2 93.6 94 94.4 94.8 95.1 95.5
-20 89.3 92 92.6 93.2 93.6 94 94.4 94.8 95.2 95.6 95.9 96.3
-15 90.2 92.8 93.4 94 94.4 94.8 95.2 95.6 96 96.4 96.7 97.1
-10 91 93.6 94.2 94.8 95.2 95.6 96 96.4 96.8 97.1 97.5 97.9
-5 91.8 94.4 95 95.6 96 96.4 96.8 97.2 97.5 97.9 98.3 98.6
0 92.6 95.2 95.8 96.4 96.8 97.2 97.5 97.9 98.3 98.7 99 99.4
5 93.4 96 96.6 97.2 97.6 97.9 98.3 98.7 99 99.4 99.8 100.2
10 94.2 96.8 97.4 98 98.3 98.7 99 99.4 99.8 100.2 100.5 100.9
15 95 97.5 98.1 98.7 99.1 99.4 99.8 100.1 100.5 100.9 101.3 101.2
20 95.8 98.3 98.9 99.5 99.8 100.2 100.5 100.9 101 101.1 101 101
25 96.6 99.1 99.7 100.2 100.6 100.9 100.9 100.9 100.9 100.9 100.9 100.8
30 97.3 99.8 100.4 100.4 100.7 100.7 100.7 100.7 100.6 100.4 100.4 100.3
35 98.1 99.9 100 100.1 100.1 100.3 100.3 100.2 99.9 99.6 99.6 99.5
40 98 99.1 99.2 99.3 99.4 99.5 99.6 99.5 99.1 98.9 98.8 99.1
45 97.4 98.4 98.5 98.6 98.7 98.8 98.7 98.5 98.5 99 90 90
50 96.6 97.6 97.8 97.8 97.7 97.5 98.2 98.8 98.5 99 90 90
55 95.9 96.7 96.6 96.8 97.5 97.5 98.2 98.8 98.5 99 90 90
60 95 96.2 96.8 96.8 97.5 97.5 98.2 98.8 98.5 99 90 90
`);

function takeOffN1Limit(alt, oat) { return interp2(TBL_OAT_N1P26, alt, oat); }
function climbN1Limit(alt, tatC) { return interp2(TBL_N1_CLIBM, alt, tatC); }
function goAroundN1Limit(altMsl, radioAlt, tatC) { return interp2(TBL_N1_GA, altMsl - radioAlt, tatC); }

// ---------------------------------------------------------------- Filter.cs
class Filter {
  constructor(k = 0.1) { this.k = k; this.first = true; this.prev = 0; }
  value(v) {
    if (this.first) { this.first = false; this.prev = v; }
    else this.prev = this.k * v + (1 - this.k) * this.prev;
    return this.prev;
  }
}

const normHdg = (v) => ((v % 360) + 360) % 360;

// ================================================================ Autopilot
export class Autopilot {
  constructor() {
    this.cfg = cloneCfg(DEFAULT_CFG);
    this.configInfo = { loaded: false, source: '', applied: 0, total: Object.keys(CFG_KEYS).length, unknown: [], errors: [], keys: [] };
    this.mcp = {
      courseA: 255, courseB: 255, heading: 255, bankLimit: 20,
      altitude: 10000, selVs: 0, cmdIas: 150, cmdMachPct: 78, coActive: false,
    };
    this.start = null;
    this.pos = { lat: 0, lon: 0 };
    this.scenario = 'runway';
    this.lastScenario = null;
    this.resetFlight(true);
    this.configured = false;
    this.out = {};              // snapshot для интерфейса/приборов
    this._resetIo();
  }

  _resetIo() {
    this.out = null;
    this.done = false;
    this.fdRoll = 0;
    this.fdPitch = 0;
  }

  // Загрузить коэффициенты из текста autopilot.txt (формат extrinofms).
  // Неизвестные ключи и ошибки разбора не ломают автопилот: используются
  // значения по умолчанию / ранее разобранные строки; подробности — в configInfo.
  applyConfigText(text, sourceName) {
    const cfg = cloneCfg(DEFAULT_CFG);
    const applied = [], unknown = [], errors = [];
    const lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i].trim();
      if (!line || line.startsWith('#')) continue;
      const hash = line.indexOf('#');
      if (hash >= 0) line = line.slice(0, hash).trim();
      if (!line) continue;
      const eq = line.indexOf('=');
      if (eq < 0) { errors.push(`строка ${i + 1}: нет «=»`); continue; }
      const key = line.slice(0, eq).trim();
      const raw = line.slice(eq + 1).trim();
      const def = CFG_KEYS[key] || CFG_KEYS_LOWER[key.toLowerCase()];
      if (!def) { unknown.push(key); continue; }
      const val = parseCfgValue(raw, def[1]);
      if (val == null) { errors.push(`${key}: не удалось разобрать «${raw}»`); continue; }
      cfg[def[0]] = val;
      applied.push(key);
    }
    this.cfg = cfg;
    this.configInfo = {
      loaded: true, source: sourceName || 'autopilot.txt', applied: applied.length,
      total: Object.keys(CFG_KEYS).length, unknown, errors, keys: applied,
    };
    return this.configInfo;
  }

  // Полный сброс состояния автопилота/автотяги (перезагрузка сценария, ВПП).
  resetFlight(keepWindows) {
    this.activeAp = false;
    this.dualAp = false;
    this.isA = true;
    this.rollActState = 'Off';
    this.pitchActState = 'Off';
    this.rollState = 'Off';
    this.rollArmState = 'Off';
    this.pitchState = 'Off';
    this.atState = 'Off';
    this.gsArmState = false;
    this.vsArmState = false;
    this.flareArmState = false;
    this.altHoldLed = false;
    this.disengageBarDown = false;
    this.atArmSwitch = false;
    this.fdA = false;
    this.fdB = false;
    this.engsMode = '---';
    this.cduN1Calculated = 0;
    this.cduN1Selected = 'CLB';
    this.apPRstRedBlinking = false;
    this.atPRstRedBlinking = false;
    this.altDevAlertMode = 0;
    this._altDevPrevAlt = null;
    this.ap = new ApState();
    this.at1 = new AtEngine(1);
    this.at2 = new AtEngine(2);
    this.pending = Object.create(null);
    this.prevFdA = null;
    this.prevFdB = null;
    this.prevAtState = 'Off';
    this.wasInAir = false;
    this.prevAltCo = null;
    this.prevSelVs = null;
    this.prevAltOledAp = null;
    this.prevVsOledAp = null;
    this.prevNav1ActiveAp = null;
    this.lastTelTime = null;
    this.ias = { first: true, avg: 0, rate: 0, prevIas: 0, rateInit: false };
    this.flightTimeAir = 0;
    this._wasAloftForTime = false;
    this.manualOverride = { pitch: false, roll: false };
    this._disengageRequested = false;
    this._lastTrimPosted = 0;
    this._prevApStabCmd = null;
    this._owned = { roll: false, pitch: false, trim: false };
    this.captFd = 0; this.foFd = 0;
    this.fdRoll = 0; this.fdPitch = 0;
    this.out = null;
    this.done = false;
    this._out = { roll: null, pitch: null, throttle: null, trim: null };
    this._nav = { navType: 0, navLoc: 0, navGs: 0, navDme: 0, navId: '', lnavCourse: null, lnavDev: null, available: false };
    if (!keepWindows) {
      this.mcp.selVs = 0;
      this.mcp.coActive = false;
    }
  }

  // Точка старта (аэропорт/ВПП). Используется для синтетической навигации.
  setStart(start) {
    this.start = start ? Object.assign({}, start) : null;
    if (this.start && Number.isFinite(Number(this.start.lat)) && Number.isFinite(Number(this.start.lon))) {
      this.pos.lat = Number(this.start.lat);
      this.pos.lon = Number(this.start.lon);
    }
  }

  // Установить начальные значения задатчиков для сценария/ВПП.
  configureScenario(scenario, start, magVarDeg, tel) {
    const scn = scenario || 'runway';
    const magVar = Number(magVarDeg || 0);
    const t = tel || {};
    if (start) this.setStart(start);
    const st = this.start;
    const fieldFt = st && st.elevation_m != null ? Number(st.elevation_m) / 0.3048 : 0;
    let magHdg = null;
    if (st && !st.noRunway && Number.isFinite(Number(st.heading_true_deg))) {
      magHdg = normHdg(Number(st.heading_true_deg) - magVar);
    } else if (t.hdg != null) {
      magHdg = normHdg(Number(t.hdg) - magVar);
    }
    if (magHdg != null) {
      const h = Math.round(magHdg) % 360;
      this.mcp.courseA = h; this.mcp.courseB = h; this.mcp.heading = h;
    }
    // Высота сценария (как в app.js applySimStart)
    let baseAlt;
    if (scn === 'cruise') baseAlt = 10000 <= fieldFt + 500 ? fieldFt + 10000 : 10000;
    else if (scn === 'climb') baseAlt = 5000 <= fieldFt + 500 ? fieldFt + 5000 : 5000;
    else baseAlt = fieldFt;
    let targetAlt;
    if (scn === 'cruise') targetAlt = Math.round(baseAlt / 100) * 100;   // совпадает с текущей высотой
    else targetAlt = Math.max(10000, Math.ceil((baseAlt + 3000) / 1000) * 1000);
    this.mcp.altitude = clamp(targetAlt, 0, 50000);
    this.mcp.cmdIas = (scn === 'runway') ? 150 : 250;
    this.mcp.cmdMachPct = clamp(Math.round(this.mcp.cmdIas * this._machRatio(t) * 100), 60, 82);
    this.mcp.coActive = false;
    this.mcp.selVs = 0;
    this.mcp.bankLimit = 20;
    this.scenario = scn;
    this.configured = true;
    // позиция для синтетической навигации
    if (this.start) {
      this.pos.lat = Number(this.start.lat);
      this.pos.lon = Number(this.start.lon);
    }
  }

  _machRatio(t) {
    const ias = Number(t.ias || 0), mach = Number(t.mach || 0), tas = Number(t.tas || 0);
    if (ias > 30 && mach > 0.05) return mach / ias;
    const a = Number(t.alt || 0);
    // приблизительная скорость звука в узлах по высоте (на случай стоянки)
    const ktas = 661.5 * Math.sqrt(Math.max(0.2, 1 - 2.25577e-5 * 0.3048 * a * 3.28084));
    return 1 / Math.max(300, ktas * 1.15);
  }

  // ------------------------------------------------------------ интерфейсные команды
  press(btn) { this.pending[btn] = (this.pending[btn] || 0) + 1; }

  _take(btn) {
    if (this.pending[btn] > 0) { this.pending[btn]--; return true; }
    return false;
  }

  // Переключатели (F/D, A/T ARM)
  setSwitch(name, value) {
    if (name === 'fdA') this.fdA = !!value;
    else if (name === 'fdB') this.fdB = !!value;
    else if (name === 'atArm') {
      this.atArmSwitch = !!value;
      if (value && this.atState === 'Off') this.atState = 'Armed';
      if (!value) this.atState = 'Off';
    } else if (name === 'disengage') {
      this.disengageBarDown = !!value;
    }
  }

  // Ручное управление штурвалом/тягой (из app.js): возвращает true, если оно
  // должно отключить соответствующий канал АП/автотягу.
  manualControl(axis, active) {
    if (axis === 'pitch' || axis === 'roll') {
      const act = axis === 'pitch' ? this.pitchActState : this.rollActState;
      const busy = this.activeAp && (act === 'Cws' || act === 'Cmd');
      if (active) {
        if (busy) {
          this.manualOverride[axis] = true;
          if (act === 'Cmd') this._disengageRequested = true;
        } else {
          this.manualOverride[axis] = false;
        }
      } else {
        this.manualOverride[axis] = false;
      }
      return false;
    }
    if (axis === 'throttle' && active) {
      if (this.atState !== 'Off' && this.atState !== 'Armed') {
        // пилот взял тягу на себя — автотяга сразу отключается, чтобы её команда
        // в этом же такте не перезаписала ручную тягу
        this.atArmSwitch = false;
        this.atState = 'Off';
      }
    }
    return false;
  }

  requestDisengage() { this._disengageRequested = true; }

  // ------------------------------------------------------------ задатчики MCP
  adjustKnob(name, dir, coarse) {
    const m = this.mcp;
    switch (name) {
      case 'courseA': m.courseA = normHdg((m.courseA + dir * (coarse ? 10 : 1)) | 0); break;
      case 'courseB': m.courseB = normHdg((m.courseB + dir * (coarse ? 10 : 1)) | 0); break;
      case 'heading': m.heading = normHdg((m.heading + dir * (coarse ? 10 : 1)) | 0); break;
      case 'altitude': m.altitude = clamp((m.altitude + dir * (coarse ? 1000 : 100)) | 0, 0, 50000); break;
      case 'bank': {
        const steps = [10, 15, 20, 25, 30];
        let i = steps.indexOf(m.bankLimit); if (i < 0) i = 2;
        i = clamp(i + dir, 0, steps.length - 1);
        m.bankLimit = steps[i];
        break;
      }
      case 'speed': {
        if (m.coActive) m.cmdMachPct = clamp((m.cmdMachPct + dir) | 0, 60, 82);
        else m.cmdIas = clamp((m.cmdIas + dir * (coarse ? 10 : 1)) | 0, 100, 340);
        break;
      }
      case 'vs': {
        // шаг 50 до ±950, далее 100 (как в AutopilotSystem.ProcessState)
        if (!(this.pitchState === 'VS' || this.vsArmState)) break;
        const v = m.selVs;
        const step = (Math.abs(v) >= 950 || Math.abs(v + dir * 50) >= 1000) ? 100 : 50;
        this.setVsSelector(v + dir * step);
        break;
      }
    }
  }

  setKnobValue(name, value) {
    const m = this.mcp;
    const v = Number(value);
    if (!Number.isFinite(v)) return;
    switch (name) {
      case 'courseA': m.courseA = Math.round(normHdg(v)) % 360; break;
      case 'courseB': m.courseB = Math.round(normHdg(v)) % 360; break;
      case 'heading': m.heading = Math.round(normHdg(v)) % 360; break;
      case 'altitude': m.altitude = clamp(Math.round(v / 100) * 100, 0, 50000); break;
      case 'speed':
        if (m.coActive) m.cmdMachPct = clamp(Math.round(v), 60, 82);
        else m.cmdIas = clamp(Math.round(v), 100, 340);
        break;
      case 'vs': if (this.pitchState === 'VS' || this.vsArmState) this.setVsSelector(v); break;
    }
  }

  setVsSelector(v) {
    let x = clamp(Number(v) || 0, -7900, 6000);
    if (Math.abs(x) >= 1000) {
      x = Math.round(x / 100) * 100;
      if (x === 900) x = 950; else if (x === -900) x = -950;
    } else {
      x = Math.round(x / 50) * 50;
    }
    this.mcp.selVs = clamp(x, -7900, 6000);
  }

  // ------------------------------------------------------------ синтетическая навигация
  // Возвращает LOC/GS для выбранной ВПП и параметры LNAV (прямая на торец).
  _computeNav(D, magVar) {
    const nav = { navType: 0, navLoc: 0, navGs: 0, navDme: 0, navId: '', lnavCourse: null, lnavDev: null, rwy: '', available: false };
    const st = this.start;
    if (!st || !Number.isFinite(this.pos.lat) || !Number.isFinite(this.pos.lon)) return nav;
    const lat0 = Number(st.lat), lon0 = Number(st.lon);
    if (!Number.isFinite(lat0) || !Number.isFinite(lon0)) return nav;
    const lat = this.pos.lat, lon = this.pos.lon;
    const cosLat = Math.cos(((lat + lat0) * 0.5) * RAD);
    const dN = (lat - lat0) * 60;                       // морские мили
    const dE = (lon - lon0) * 60 * cosLat;
    const distNm = Math.hypot(dN, dE);
    const hasRwy = !st.noRunway && st.heading_true_deg != null && Number.isFinite(Number(st.heading_true_deg));
    const fieldFt = st.elevation_m != null ? Number(st.elevation_m) / 0.3048 : 0;
    const rwyName = (st.icao || '') + ' ' + (st.runway || '');
    if (hasRwy) {
      const crsTrue = Number(st.heading_true_deg) * RAD;
      const along = dN * Math.cos(crsTrue) + dE * Math.sin(crsTrue);   // + вглубь ВПП от торца
      const cross = -dN * Math.sin(crsTrue) + dE * Math.cos(crsTrue);  // + справа от оси ВПП
      const crsMag = normHdg(Number(st.heading_true_deg) - magVar);
      // Локлайзер: полная шкала ±2.4 ед. = ±2.5°; положительное значение = самолёт левее оси
      const ref = along < 0 ? -along : Math.max(along, 0.05);
      const angDeg = Math.atan2(cross, Math.max(ref, 0.05)) / RAD;
      let loc = -(angDeg / 2.5) * 2.4;
      if (along > 0) { // уже над/за торцом: не разворачиваем знак слишком резко
        loc = -(Math.atan2(cross, Math.max(along, 0.05)) / RAD / 2.5) * 2.4;
      }
      loc = clamp(loc, -4, 4);
      // Глиссада 3°: полная шкала ±2.4 ед. = ±0.7°, положительное = выше глиссады
      const horizFt = Math.max(300, Math.hypot(dN, dE) * 6076.115);
      const aglFt = D.alt - fieldFt;
      const elevAng = Math.atan2(aglFt, horizFt) / RAD;
      const gs = clamp(((elevAng - 3.0) / 0.7) * 2.4, -4, 4);
      nav.navType = 10; // ILS
      nav.navLoc = loc;
      nav.navGs = gs;
      nav.navDme = distNm;
      nav.navId = ('I' + (st.runway || '')).slice(0, 5);
      nav.rwy = rwyName;
      nav.available = true;
      // LNAV: прямая на торец ВПП по продолжению оси (track inbound = курс ВПП)
      nav.lnavCourse = crsMag;
      nav.lnavDev = clamp(cross / 2.0, -2.5, 2.5); // + справа от оси (в милях / 2 NM)
      nav.lnavDme = distNm;
    } else {
      // без ВПП — прямая на координаты аэропорта
      const brgTrue = Math.atan2(dE, dN) / RAD;
      nav.lnavCourse = normHdg(brgTrue - magVar);
      nav.lnavDev = 0;
      nav.lnavDme = distNm;
    }
    return nav;
  }

  // ------------------------------------------------------------ основной такт
  // tel — телеметрия /api/state; dtMs — шаг модельного времени с прошлого такта;
  // env = { magVarDeg, start, paused, trueHdg, headingReady }
  // Возвращает объект команд для /api/control (или пустой объект).
  tick(tel, dtMs, env) {
    env = env || {};
    const st = this.start || env.start || null;
    if (st) this.start = st;
    const paused = !!env.paused;
    const dtRaw = Number(dtMs);
    const dt = (Number.isFinite(dtRaw) && dtRaw > 0) ? Math.min(dtRaw, 250) : 0.001;
    const dtLogic = dt;
    const dtSec = dt / 1000;
    const magVar = Number(env.magVarDeg || 0);
    const trueHdg = env.trueHdg != null && Number.isFinite(Number(env.trueHdg)) ? Number(env.trueHdg) : Number(tel.hdg || 0);

    // --- позиция для синтетической навигации (интегрируем по модельному времени)
    if (dtRaw > 0 && Number.isFinite(dtRaw)) {
      const gsNmPerSec = Number(tel.gs || 0) / 3600;
      if (gsNmPerSec > 0 && Math.abs(gsNmPerSec * dtSec) < 50) {
        const d = gsNmPerSec * dtSec;
        const h = trueHdg * RAD;
        const dLat = (d * Math.cos(h)) / 60;
        const cosM = Math.max(0.12, Math.cos((this.pos.lat + dLat * 0.5) * RAD));
        const dLon = (d * Math.sin(h)) / (60 * cosM);
        this.pos.lat = clamp(this.pos.lat + dLat, -89.5, 89.5);
        this.pos.lon = ((this.pos.lon + dLon + 540) % 360) - 180;
      }
    }

    const D = this._buildInput(tel, { magVar, trueHdg, dt, dtSec });
    this.D = D;
    const nav = this._computeNav(D, magVar);
    this._nav = nav;
    D.navType = nav.navType;
    D.navLoc = nav.navLoc;
    D.navGs = nav.navGs;
    D.navDme = nav.navDme;
    D.lnavCourse = nav.lnavCourse;
    D.lnavDev = nav.lnavDev;
    D.nav1Active = nav.available ? 11030 : 0;
    D.nav2Active = D.nav1Active;

    // --- MCP speed window (AutopilotSystem.ProcessState, начало)
    this._updateSpeedWindow(D);

    // --- FD / A/T ARM switch initial state (первый такт)
    if (this.prevFdA === null) {
      if (!this.activeAp) { if (this.fdA) this._activateA(); else if (this.fdB) this._activateB(); }
    }

    // --- 1. Autopilot core (Ap.ProcessState)
    const out = { roll: null, pitch: null, throttle: null, trim: null };
    if (this.activeAp) {
      this._apProcess(D, dtLogic);
      const fdRollRate = this.rollState === 'Loc' ? 0.007 : 0.004;
      this.fdRoll = this._rate(this.fdRoll, dtLogic, fdRollRate, this.ap.targetRoll);
      this.fdPitch = this.ap.targetPitch;
      // Extrinofms выдаёт ±0.5 как полный ход штурвала (Yokes*HwTargetPos); в JSBSim
      // fcs/*-cmd-norm ±1 — полное отклонение, поэтому нормируем масштаб ×2.
      const SURF_GAIN = 2;
      if (this.rollActState !== 'Off') {
        if (!this.manualOverride.roll) out.roll = clamp(this.ap.rollCmd * SURF_GAIN, -1, 1);
      }
      if (this.pitchActState !== 'Off') {
        if (!this.manualOverride.pitch) out.pitch = clamp(this.ap.pitchCmd * SURF_GAIN, -1, 1);
      }
      if (this.pitchActState !== 'Off') {
        if (this._prevApStabCmd == null) this._prevApStabCmd = this.ap.stabTrimCmd;
        const delta = this.ap.stabTrimCmd - this._prevApStabCmd;
        this._prevApStabCmd = this.ap.stabTrimCmd;
        if (dtSec > 0) {
          let tr = clamp(delta / (0.5 * dtSec), -1, 1);
          if (Math.abs(tr) > 0.001) out.trim = tr;
          else if (this._lastTrimPosted) out.trim = 0;
        }
      } else if (this._prevApStabCmd != null) {
        this._prevApStabCmd = null;
        if (this._lastTrimPosted) out.trim = 0;
      }
    } else {
      this.fdPitch = 0;
      if (this._prevApStabCmd != null) { this._prevApStabCmd = null; if (this._lastTrimPosted) out.trim = 0; }
    }

    // --- 2. Autothrottle (At.ProcessState)
    const wasDrivingThrottle = this.atState !== 'Off' && this.atState !== 'Armed';
    if (this.atState === 'Off' || this.atState === 'Armed') {
      this.at1.hwTargetPos = D.throttlePos;
      this.at2.hwTargetPos = D.throttlePos;
    }
    if (this.atState === 'Off' || this.atState === 'Armed') this._syncN1Preflight(D);
    if (this.atState !== 'Off') {
      this.at1.process(this, D, dtLogic);
      this.at2.process(this, D, dtLogic);
      if (this.at1.landedMotor || this.at2.landedMotor) {
        this.atArmSwitch = false;
        this.at1.landedMotor = false; this.at2.landedMotor = false;
      }
    }
    const drivingThrottle = this.atState !== 'Off' && this.atState !== 'Armed';
    if (drivingThrottle) {
      this.at1.hwTargetPos = this.at1.throttleCmd;
      this.at2.hwTargetPos = this.at2.throttleCmd;
      out.throttle = clamp((this.at1.throttleCmd + this.at2.throttleCmd) * 0.5, 0, 1);
    } else if (drivingThrottle !== wasDrivingThrottle) {
      // автотяга снята — тяга остаётся там, где была (не трогаем throttle)
    }

    // --- 3. Кнопки MCP и логика режимов (AutopilotSystem.ProcessState)
    this._processButtons(D, dtLogic);

    // --- 4. Индикация (FMA/LED/приборы)
    this._processIndications(D);

    // --- 5. формирование выхода
    const prevTrim = this._lastTrimPosted || 0;
    if (out.trim != null) this._lastTrimPosted = Math.abs(out.trim) > 0.001 ? out.trim : 0;
    else if (prevTrim) { out.trim = 0; this._lastTrimPosted = 0; }
    // отпущенная ось один раз получает 0 (чтобы сервер не держал последнюю команду АП)
    const active = !paused && (dtRaw > 0);
    if (active) {
      for (const ax of ['roll', 'pitch', 'trim']) {
        if (out[ax] == null && this._owned[ax]) out[ax] = 0;
        this._owned[ax] = out[ax] != null;
      }
    }
    // при паузе команды не отправляем (состояние логики/индикация обновляются)
    if (!active) {
      if (out.roll != null) out.roll = null;
      if (out.pitch != null) out.pitch = null;
      if (out.throttle != null) out.throttle = null;
      if (out.trim != null) out.trim = null;
    }
    this._out = out;
    this.lastTelTime = D.time;
    return out;
  }

  _buildInput(tel, o) {
    const num = (v, d = 0) => { const x = Number(v); return Number.isFinite(x) ? x : d; };
    const dt = o.dt, dtSec = o.dtSec;
    const ias = num(tel.ias), tas = num(tel.tas), gs = num(tel.gs), mach = num(tel.mach);
    const alt = num(tel.alt), agl = Math.max(0, num(tel.agl));
    // IAS avg/rate (DummySystem.cs: avg = 0.1*ias + 0.9*prev; rate filtered 0.1)
    if (this.ias.first) {
      this.ias.first = false; this.ias.avg = ias; this.ias.rate = 0; this.ias.prevIas = ias;
    } else {
      this.ias.avg = 0.1 * ias + 0.9 * this.ias.avg;
      if (dtSec > 0) {
        const raw = (ias - this.ias.prevIas) / dtSec;
        if (!this.ias.rateInit) { this.ias.rateInit = true; this.ias.rate = raw; }
        else this.ias.rate = 0.1 * raw + 0.9 * this.ias.rate;
      }
      this.ias.prevIas = ias;
    }
    const onGround = !!tel.wow;
    if (onGround) { this.flightTimeAir = 0; }
    else { this.flightTimeAir += dtSec; }
    const flapsDeg = num(tel.flapDeg);
    return {
      time: num(tel.time),
      rollDeg: num(tel.roll), pitchDeg: num(tel.pitch),
      magHdg: normHdg(o.trueHdg - o.magVar),
      magTrack: normHdg(o.trueHdg - o.magVar),
      trueHdg: o.trueHdg,
      ias, tas, gs, mach,
      iasAvg: this.ias.avg, iasRate: this.ias.rate,
      vsFpm: num(tel.vs) * 60,
      alt, pressAlt: alt, radioAlt: agl,
      alphaDeg: num(tel.alpha), gLoad: num(tel.g) || 1,
      flapsActual: clamp(flapsDeg / 40, 0, 1),
      onGround, tatC: num(tel.tatC, 15),
      n1_0: num(tel.n1_0), n1_1: num(tel.n1_1),
      throttlePos: num(tel.throttle),
      stab: num(tel.stab),
      elev: -num(tel.elev),
      lastFlightTimeSec: this.flightTimeAir,
    };
  }

  _updateSpeedWindow(D) {
    const m = this.mcp;
    // C/O: возможно переключение только при Mach >= 0.6; авто-переключение на 26500 ft
    if (D.mach <= 0.58) m.coActive = false;
    else {
      if (this.prevAltCo != null) {
        if (this.prevAltCo < 26500 && D.alt >= 26500) m.coActive = true;
        else if (this.prevAltCo > 26500 && D.alt <= 26500) m.coActive = false;
      }
    }
    if (m.coActive) {
      // окно в махах; командная скорость в узлах пересчитывается под текущее соотношение IAS/Mach
      if (D.ias > 30 && D.mach > 0.05) {
        m.cmdIas = clamp(m.cmdMachPct / 100 * D.ias / D.mach, 80, 400);
      }
    } else {
      m.cmdIas = clamp(m.cmdIas, 100, 340);
    }
    // квантование выбранной высоты/курса/скорости (как Encode в оригинале)
    m.altitude = clamp(Math.round(m.altitude / 100) * 100, 0, 50000);
    m.heading = normHdg(Math.round(m.heading)) % 360;
    m.courseA = normHdg(Math.round(m.courseA)) % 360;
    m.courseB = normHdg(Math.round(m.courseB)) % 360;
    this.prevAltCo = D.alt;
  }

  _syncN1Preflight(D) {
    // Аналог CDU preflight: на земле рассчитываем взлётный N1 (26k, OAT)
    if (D.onGround && !(this.cduN1Calculated > 0)) {
      this.cduN1Calculated = takeOffN1Limit(D.alt + 0, D.tatC);
    }
  }

  // ================================================================ Ap.cs
  _setRollState(v) {
    this.rollState = v;
    if (!((this.rollState === 'HdgSel' || this.rollState === 'Lnav') && this.rollArmState === 'VorLoc')) {
      if (!(this.rollState === 'WingLevel' && this.rollArmState === 'Lnav')) this.rollArmState = 'Off';
    }
  }

  _setAtState(v) {
    if (!(this.atState === 'Off' && v !== 'Armed')) this.atState = v;
  }

  _activateA() {
    this.ap.isA = true;
    if (!this.activeAp) this.ap.resetFilters();
    this.activeAp = true;
  }

  _activateB() {
    this.ap.isA = false;
    if (!this.activeAp) this.ap.resetFilters();
    this.activeAp = true;
  }

  _apProcess(D, dt) {
    const ap = this.ap, S = this, m = this.mcp;
    const course = ap.isA ? m.courseA : m.courseB;
    const fieldFt = S.start && S.start.elevation_m != null ? Number(S.start.elevation_m) / 0.3048 : 0;

    // common
    const currRoll = D.rollDeg, currPitch = D.pitchDeg;
    ap.vorOnCourse = Math.abs(D.navLoc) < 0.5 && Math.abs(_180(course - D.magTrack)) < 5;
    const bankLimit = D.radioAlt > 400 ? 30 : 8;
    const apRollDeltaK = cfgValue(this.cfg.RollDeltaK, D.ias);

    // ---------------- roll modes
    if (S.rollState === 'HdgSel') {
      S._hdgSelDirCalc(D.magHdg, m.heading);
      ap.targetRoll = S._hdgSelMode(m.heading, Math.min(bankLimit, m.bankLimit), D.magHdg, apRollDeltaK, ap.hdgSelDir);
    } else if (S.rollState === 'Loc') {
      const targetHeading = course + S._locMode(D.navLoc, D.magHdg, D.magTrack, course, dt);
      ap.targetRoll = S._hdgSelMode(targetHeading, 30, D.magHdg, apRollDeltaK);
    } else if (S.rollState === 'Vor') {
      let bl = Math.min(bankLimit, m.bankLimit);
      if (ap.vorOnCourse) bl = 8;
      const targetHeading = course + S._vorMode(D.navLoc, D.magHdg, D.magTrack, D.navDme, bl, D.tas, dt);
      ap.targetRoll = S._hdgSelMode(targetHeading, bl, D.magHdg, apRollDeltaK);
    } else if (S.rollState === 'Lnav') {
      const apLnavModeP = cfgValue(this.cfg.LnavModeP, D.tas);
      const apLnavModeD = cfgValue(this.cfg.LnavModeD, D.tas);
      const dev = D.lnavDev != null ? D.lnavDev : 0;
      const targetHeading = (D.lnavCourse != null ? D.lnavCourse : D.magHdg) +
        S._lnavMode(dev, D.magHdg, D.magTrack, dt, apLnavModeP, apLnavModeD);
      ap.targetRoll = S._hdgSelMode(targetHeading, 23, D.magHdg, apRollDeltaK);
    } else if (S.rollState === 'WingLevel') {
      ap.targetRoll = 0;
    } else if (S.rollState === 'GaTrack') {
      ap.targetRoll = S._hdgSelMode(ap.gaTrackDir, bankLimit, D.magTrack, apRollDeltaK);
    }

    // ---------------- pitch modes
    if (S.pitchState === 'VS') {
      ap.targetPitch = S._vsMode(m.selVs, D.alphaDeg, D.tas, currRoll);
    } else if (S.pitchState === 'AltAcq') {
      const targetVs = S._altAcqMode(m.altitude, D.alt);
      ap.targetPitch = S._vsMode(targetVs, D.alphaDeg, D.tas, currRoll);
      const delta = m.altitude - D.alt;
      if (Math.abs(delta) < 35) {
        ap.holdAltitude = D.pressAlt + delta;
        S.pitchState = 'AltHold';
        S._setAtState('McpSpeed');
      }
    } else if (S.pitchState === 'AltHold') {
      const targetVs = S._altHoldMode(ap.holdAltitude, D.pressAlt);
      ap.targetPitch = S._vsMode(targetVs, D.alphaDeg, D.tas, currRoll);
    } else if (S.pitchState === 'GS') {
      const targetVs = S._gsMode(D.navGs, D.alphaDeg, D.gs, D.magTrack, course, D.radioAlt, dt, currPitch, ap.targetPitch);
      ap.targetPitch = S._vsMode(targetVs, D.alphaDeg, D.tas, currRoll);
    } else if (S.pitchState === 'McpSpeed') {
      const targetAlt = m.altitude, currentAlt = D.alt;
      if (ap.pitchMcpSpeedDetectAt) {
        if (targetAlt > currentAlt) { S._setAtState('N1'); ap.pitchMcpSpeedDir = 1; }
        else { S._setAtState('Retard'); ap.pitchMcpSpeedDir = -1; }
      }
      ap.pitchMcpSpeedDetectAt = false;
      const targetVs = S._mcpSpeedMode(m.cmdIas, D.iasAvg, D.iasRate, D.vsFpm, dt);
      ap.targetPitch = S._vsMode(targetVs, D.alphaDeg, D.tas, currRoll);
    } else if (S.pitchState === 'Flare') {
      const targetVs = range(D.radioAlt * -17.5 + 375, -500, -80);
      ap.targetPitch = S._vsMode(targetVs, D.alphaDeg, D.tas, currRoll);
    } else if (S.pitchState === 'TO') {
      const spd = D.ias, vs = D.vsFpm;
      if (spd < 60) {
        ap.pitchFilter = new Filter();
        ap.targetPitch = -10;
      } else if (vs < 300) {
        ap.pitchFilter = new Filter();
        ap.targetPitch = 15;
      } else {
        const targetSpeed = Math.max(m.cmdIas, ap.takeOffMcpV2 + 20);
        const targetVs = S._togaMode(targetSpeed, D.iasAvg, D.iasRate, vs, dt);
        ap.targetPitch = S._vsMode(targetVs, D.alphaDeg, D.tas, currRoll);
        if (vs < 1200) {
          const k = (1200 - vs) / (1200 - 300);
          ap.targetPitch = 15 * k + (1 - k) * ap.targetPitch;
        }
      }
    } else if (S.pitchState === 'GA') {
      const targetSpeed = Math.round(interp1(FLAPS_TO_GA_SPEED, D.flapsActual));
      S._setCmdIas(targetSpeed);
      const targetVs = S._togaMode(targetSpeed, D.iasAvg, D.iasRate, D.vsFpm, dt);
      const targetPitch = S._vsMode(targetVs, D.alphaDeg, D.tas, currRoll);
      ap.targetPitch = range(targetPitch, currPitch - 4, currPitch + 4);
    }

    // ---------------- conditions
    // altitude acquire
    if (S.pitchState === 'AltAcq') {
      if (S.prevAltOledAp != null && S.prevAltOledAp !== m.altitude) {
        let vs = D.vsFpm;
        if (Math.abs(vs) < 1000) vs = Math.round(vs / 50) * 50;
        else vs = Math.round(vs / 100) * 100;
        m.selVs = range(vs, -7900, 6000);
        S._setAtState('McpSpeed');
        S.pitchState = 'VS';
        S.vsArmState = false;
      }
    }
    if (['VS', 'McpSpeed', 'TO', 'GA'].includes(S.pitchState)) {
      const targetVs = S._altAcqMode(m.altitude, D.alt);
      if (Math.abs(D.vsFpm) > Math.abs(targetVs) && Math.abs(targetVs - D.vsFpm) < 900) {
        S.pitchState = 'AltAcq';
        S._setAtState('McpSpeed');
      }
    }

    // altitude hold
    if (S.pitchState === 'AltHold' && !S.altHoldLed) {
      if (S.prevAltOledAp != null && S.prevAltOledAp !== m.altitude) {
        if (!S.vsArmState) { ap.holdAltitudeOled = S.prevAltOledAp; S.vsArmState = true; }
      }
    } else if (S.pitchState === 'AltHold') {
      if (S.prevAltOledAp != null && S.prevAltOledAp !== m.altitude) {
        if (S.vsArmState && ap.holdAltitudeOled === m.altitude) {
          ap.holdAltitudeOled = 0; S.vsArmState = false;
        }
      }
    }
    if (S.vsArmState) {
      if (S.prevVsOledAp != null && S.prevVsOledAp !== m.selVs) {
        let vs = D.vsFpm;
        if (Math.abs(vs) < 1000) vs = Math.round(vs / 50) * 50;
        else vs = Math.round(vs / 100) * 100;
        m.selVs = range(vs, -7900, 6000);
        S._setAtState('McpSpeed');
        S.pitchState = 'VS';
        S.vsArmState = false;
      }
    }
    S.altHoldLed = S.pitchState === 'AltHold' && Math.abs(m.altitude - D.alt) > 50;

    // lnav enables if armed
    if (S.rollArmState === 'Lnav') {
      const prevRA = S.prevRadioAltAp == null ? 0 : S.prevRadioAltAp;
      if (prevRA < 50 && D.radioAlt >= 50) S._setRollState('Lnav');
    }

    // vor/loc cases
    const navType = D.navType;
    if (S.rollArmState === 'VorLoc') {
      if (navType === 4 || navType === 5 || navType === 10) {
        const deltaTargetHeading = S._locMode(D.navLoc, D.magHdg, D.magTrack, course, dt);
        const deltaCurrentHeading = _180(D.magHdg - course);
        if (Math.abs(D.navLoc) < 0.5 || (Math.abs(D.navLoc) < 2.45 && Math.abs(deltaTargetHeading) < Math.abs(deltaCurrentHeading))) {
          S._setRollState('Loc');
        }
      } else if (navType === 3) {
        const deltaTargetHeading = S._vorMode(D.navLoc, D.magHdg, D.magTrack, D.navDme, bankLimit, D.tas, dt);
        const deltaCurrentHeading = _180(D.magHdg - course);
        if (Math.abs(D.navLoc) < 0.5 || (Math.abs(D.navLoc) < 2.45 && Math.abs(deltaTargetHeading) < Math.abs(deltaCurrentHeading))) {
          S._setRollState('Vor');
        }
      }
    }

    // loc and g/s retune navs (dual AP)
    if (S.rollState === 'Loc' && S.pitchState === 'GS' && S.prevNav1ActiveAp != null && S.dualAp) {
      if (S.prevNav1ActiveAp !== D.nav1Active || D.nav1Active !== D.nav2Active) {
        S._setRollState('Off');
        S.pitchState = 'Off';
        S.flareArmState = false;
      }
    }

    // vor/loc disables if no signal
    if ((S.rollState === 'Vor' && navType !== 3) ||
        (S.rollState === 'Loc' && navType !== 4 && navType !== 5 && navType !== 10)) {
      S._setRollState('Off');
    }

    // g/s cases
    if (S.gsArmState) {
      let turnOn = false;
      if (Math.abs(D.navGs) < 0.5 && S.rollState === 'Loc' && navType === 10) turnOn = true;
      if (turnOn) {
        S._setAtState('McpSpeed');
        S.pitchState = 'GS';
        S.gsArmState = false;
        S.engsMode = 'G/A';
      }
    }

    // g/s disables if no signal
    if (S.pitchState === 'GS' && navType !== 6 && navType !== 10) {
      if (!(S.rollState === 'Loc' && D.radioAlt < 50)) {
        S.pitchState = 'Off';
        S.flareArmState = false;
      }
    }

    // retard activation / mcp speed
    if (S.atState === 'McpSpeed' && S.pitchState !== 'Flare') {
      if (D.radioAlt <= 27 && D.flapsActual > 0.562) {
        if (Math.abs(D.navGs) < 2.45 && (navType === 6 || navType === 10)) S._setAtState('Retard');
      }
    }
    // retard activation / flare mode (2 a/p approach)
    if (S.atState === 'McpSpeed' && S.pitchState === 'Flare') {
      if (D.radioAlt <= (S.dualAp ? 27 : 24)) S._setAtState('Retard');
    }
    // flare mode
    if (S.pitchState === 'GS') {
      if (D.radioAlt <= 50) {
        S.pitchState = 'Flare';
        S.flareArmState = false;
      }
    }
    // takeoff mode
    if (ap.prevPitchState !== 'TO' && S.pitchState === 'TO') {
      ap.takeOffArptAlt = fieldFt > 0 ? fieldFt : D.alt;
    }
    // takeoff ThrHld mode
    if (S.atState === 'ThrHld') {
      if (D.alt - ap.takeOffArptAlt > 800 && D.lastFlightTimeSec > 10) S._setAtState('Armed');
    }
    // exit from toga mode
    if (ap.prevPitchState === 'TO' && S.pitchState !== 'TO') {
      if (m.cmdIas < ap.takeOffMcpV2 + 20) S._setCmdIas(ap.takeOffMcpV2 + 20);
      if (S.rollState === 'WingLevel') S._setRollState('Off');
    }
    if (ap.prevPitchState === 'GA' && S.pitchState !== 'GA') S.dualAp = false;

    // exit from LOC disarms GS
    if (ap.prevRollState === 'Loc' && S.rollState !== 'Loc' && S.gsArmState) S.gsArmState = false;
    // exit from HdgSel
    if (ap.prevRollState === 'HdgSel' && S.rollState !== 'HdgSel') ap.hdgSelDir = 0;

    // single ch and flare arming
    const singleCh = S._isSingleCh(S.rollState, S.pitchState, S.gsArmState, S.dualAp,
      D.navLoc, D.navType, D.radioAlt, currRoll, dt);
    if (ap.singleCh && !singleCh && S.rollState === 'Loc' && S.pitchState === 'GS') {
      S.gsArmState = false; S.vsArmState = false; S.flareArmState = true;
    }
    ap.singleCh = singleCh;

    // change engs mode when pitch mode changed
    if (ap.prevPitchState !== S.pitchState) {
      if (['VS', 'AltAcq', 'AltHold', 'McpSpeed'].includes(S.pitchState)) {
        if (S.pitchState === 'McpSpeed' && S.atState === 'N1') S.engsMode = 'CLB';
        else S.engsMode = 'CRZ';
      }
    }

    S.prevNav1ActiveAp = D.nav1Active;
    S.prevAltOledAp = m.altitude;
    S.prevVsOledAp = m.selVs;
    S.prevRadioAltAp = D.radioAlt;
    ap.prevPitchState = S.pitchState;
    ap.prevRollState = S.rollState;

    // filter target roll and target pitch
    ap.targetRoll = ap.rollFilter.value(ap.targetRoll);
    ap.targetPitch = ap.pitchFilter.value(ap.targetPitch);

    // ---------------- cmd values: roll
    let tRoll = ap.targetRoll;
    let dontSetCmdRoll = false;
    if (S.rollActState === 'Cws' || (S.rollState === 'Off' && S.rollActState === 'Cmd')) {
      if (ap.cwsTargetRoll == null) ap.cwsTargetRoll = Math.abs(currRoll) > 6 ? currRoll : 0;
      if (S.manualOverride.roll && S.rollActState === 'Cws') ap.cwsTargetRoll = Math.abs(currRoll) > 6 ? currRoll : 0;
      tRoll = range(ap.cwsTargetRoll, -30, 30);
    } else {
      ap.cwsTargetRoll = null;
    }
    if (!dontSetCmdRoll) {
      ap.rollCmd = S._apRoll(currRoll, D.flapsActual === 0, ap.vorOnCourse, tRoll, dt,
        S.rollActState !== 'Off', this.cfg.ApRollModeSns, this.cfg.ApRollModeI, this.cfg.ApRollModeP,
        this.cfg.ApRollCmdFlapsUp, this.cfg.ApRollCmdFlapsDn);
    }

    // ---------------- cmd values: pitch
    let tPitch = ap.targetPitch;
    let dontSetCmdPitch = false;
    if (S.pitchActState === 'Cws' || (S.pitchState === 'Off' && S.pitchActState === 'Cmd')) {
      if (ap.cwsTargetPitch == null) ap.cwsTargetPitch = currPitch;
      if (S.manualOverride.pitch && S.pitchActState === 'Cws') ap.cwsTargetPitch = currPitch;
      tPitch = range(ap.cwsTargetPitch, -60, 60);
    } else {
      ap.cwsTargetPitch = null;
    }
    if (!dontSetCmdPitch) {
      const apPitchModeI = cfgValue(this.cfg.PitchModeI, D.ias);
      const apPitchModeP = cfgValue(this.cfg.PitchModeP, D.ias);
      ap.pitchCmd = S._apPitch(currRoll, D.gLoad, currPitch, tPitch, dt,
        S.pitchActState !== 'Off', this.cfg.ApPitchModeSns, this.cfg.ApPitchModeCsw, apPitchModeI, apPitchModeP);
    }

    // ---------------- stabilizer trim
    if (D.radioAlt > 400) {
      // В Ap.cs это YokesElevatorHwTargetPos - YokesElevatorNeutralPos: положение
      // штурвала, заданное АП (положительное = на себя). В нашей модели базовый
      // elevator-cmd-norm сценария уже включает триммер, поэтому берём команду РВ АП.
      ap.stabTrimCmd = S._apStabtrim(ap.stabTrimCmd, ap.pitchCmd, D.flapsActual === 0, currRoll,
        D.alphaDeg, this.cfg.ApTrimThreshold, dt);
      ap.stabTrimCmd = clamp(ap.stabTrimCmd, 0, 17);
    }
    if (S.prevRadioAltAp != null && S.dualAp && ap.landingStabTrim === 0 &&
        S.prevRadioAltAp > 350 && D.radioAlt <= 350) {
      ap.landingStabTrim = range(ap.stabTrimCmd + 1.5, -0.2, 16.9);
    }
    if (ap.landingStabTrim > 0) {
      ap.stabTrimCmd = S._rate(ap.stabTrimCmd, dt, 0.0002725, ap.landingStabTrim);
      if (ap.stabTrimCmd === ap.landingStabTrim) ap.landingStabTrim = 0;
    }
  }

  _setCmdIas(v) {
    this.mcp.cmdIas = clamp(Number(v) || 0, 0, 400);
  }

  // ---- roll laws
  _hdgSelDirCalc(currentHeading, targetHeading) {
    const delta = _180(targetHeading - currentHeading);
    if (Math.abs(delta) < 10) this.ap.hdgSelDir = 0;
    else if (this.ap.hdgSelDir === 0) this.ap.hdgSelDir = delta > 0 ? 1 : -1;
  }

  _hdgSelMode(targetHeading, bankLimit, currentHeading, apRollDeltaK, direction = 0) {
    const delta = _180(targetHeading - currentHeading);
    if (direction !== 0) {
      if (direction > 0) { if (delta < 0) return bankLimit; }
      else { if (delta > 0) return -bankLimit; }
    }
    return range(delta * apRollDeltaK, -bankLimit, bankLimit);
  }

  _locMode(dataNavLoc, magHdg, magTrack, course, dt) {
    const ap = this.ap;
    ap.prevLocElapsed += dt;
    if (!eq(dataNavLoc, ap.prevLoc)) {
      ap.locRate = (dataNavLoc - ap.prevLoc) * 1000 / Math.max(1e-6, ap.prevLocElapsed);
      ap.prevLocElapsed = 0;
    }
    ap.prevLoc = dataNavLoc;
    if (Math.abs(dataNavLoc) <= 0.5 && Math.abs(course - magTrack) < 5) {
      ap.locIntegral += dataNavLoc * this.cfg.ApLocModeI * dt / 1000;
      ap.locIntegral = range(ap.locIntegral, -1, 1);
    } else if (Math.abs(ap.locIntegral) > 0.01) {
      ap.locIntegral /= 2;
    } else {
      ap.locIntegral = 0;
    }
    const driftAng = _180(magHdg - magTrack);
    return range(driftAng + dataNavLoc * this.cfg.ApLocModeP + ap.locRate * this.cfg.ApLocModeD + ap.locIntegral, -30, 30);
  }

  _vorMode(dataNavLoc, magHdg, magTrack, dme, bankLimit, tas, dt) {
    const ap = this.ap;
    ap.prevVorElapsed += dt;
    if (!eq(dataNavLoc, ap.prevVor)) {
      ap.vorRate = (dataNavLoc - ap.prevVor) * 1000 / Math.max(1e-6, ap.prevVorElapsed);
      ap.prevVorElapsed = 0;
    }
    ap.prevVor = dataNavLoc;
    let apVorModeP = 90;
    if (dme > 0) {
      apVorModeP = (dme * 2.116) / (interp2(AP_VOR_MODE_P, bankLimit, tas) * this.cfg.ApVorModeP);
    }
    const driftAng = _180(magHdg - magTrack);
    return range(driftAng + dataNavLoc * apVorModeP + ap.vorRate * this.cfg.ApVorModeD, -30, 30);
  }

  _lnavMode(dev, magHdg, magTrack, dt, p, d) {
    const ap = this.ap;
    ap.prevLnavElapsed += dt;
    if (!eq(dev, ap.prevLnav)) {
      ap.lnavRate = (dev - ap.prevLnav) * 1000 / Math.max(1e-6, ap.prevLnavElapsed);
      ap.prevLnavElapsed = 0;
    }
    ap.prevLnav = dev;
    const driftAng = _180(magHdg - magTrack);
    return range(driftAng + dev * p + ap.lnavRate * d, -75, 75);
  }

  // ---- pitch laws
  _vsMode(targetVS, alphaDeg, tas, currentRoll) {
    if (Math.abs(tas) < 0.1) return 0;
    return Math.asin(range(targetVS / (tas * 101.0696354508), -1, 1)) * 180 / Math.PI + alphaDeg * Math.cos(currentRoll * RAD);
  }

  _altAcqMode(targetAlt, currentAlt) {
    let targetVs = 0;
    const altDiff = targetAlt - currentAlt;
    if (Math.abs(altDiff) < 100) targetVs = altDiff * 10;
    else if (altDiff > 0) targetVs = 1000 + (altDiff - 100) * 5;
    else targetVs = -1000 + (altDiff + 100) * 5;
    return targetVs;
  }

  _altHoldMode(targetAlt, currentAlt) {
    return range((targetAlt - currentAlt) * 10, -1000, 1000);
  }

  _mcpSpeedMode(targetIas, currentAvgIas, iasRate, currentVs, dt) {
    const targetIasRate = range((targetIas - currentAvgIas - iasRate * 2) / 3, -3, 3);
    const iasRateErr = targetIasRate - iasRate;
    let targetVs = currentVs - iasRateErr * this.cfg.ApMcpSpdModeP;
    if (this.ap.pitchMcpSpeedDir > 0 && targetVs < 300) targetVs = 300;
    if (this.ap.pitchMcpSpeedDir < 0 && targetVs > -300) targetVs = -300;
    return targetVs;
  }

  _togaMode(targetIas, currentAvgIas, iasRate, currentVs, dt) {
    const targetIasRate = range((targetIas - currentAvgIas - iasRate * 2) / 3, -3, 3);
    const iasRateErr = targetIasRate - iasRate;
    let targetVs = currentVs - iasRateErr * this.cfg.ApMcpSpdModeP;
    if (targetVs < 0) targetVs = 0;
    return targetVs;
  }

  _gsMode(glideslope, alphaDeg, groundSpeed, magTrack, course, radioAtl, dt, currentPitch, targetPitch) {
    const ap = this.ap;
    ap.prevGsElapsed += dt;
    if (!eq(glideslope, ap.prevGs)) {
      ap.gsRate = (glideslope - ap.prevGs) * 1000 / Math.max(1e-6, ap.prevGsElapsed);
      ap.prevGsElapsed = 0;
    }
    ap.prevGs = glideslope;
    const baseVs = (groundSpeed * Math.cos(_180(course - magTrack) * RAD)) * Math.tan(ap.stdGs * RAD) * 101.0696354508;
    const diff = range(Math.abs(currentPitch - targetPitch) * 0.5, 0, 1) * -1 + 1;
    if (radioAtl > 500) {
      ap.stdGs -= glideslope * this.cfg.ApGsModeI * diff * dt / 1000;
      ap.stdGs = range(ap.stdGs, -5.5, -2.5);
    }
    const sens = radioAtl > 800 ? 1 : radioAtl * 0.000875 + 0.3;
    const groundRed = radioAtl > 200 ? 300 : radioAtl * 1.5;
    return baseVs + range(glideslope * this.cfg.ApGsModeP * sens, -300, 300) -
      range(ap.gsRate * this.cfg.ApGsModeD * sens, -300, groundRed);
  }

  _isSingleCh(roll, pitch, gsArmed, dualAp, dataNavLoc, dataNavType, radioAtl, currentRoll, dt) {
    const ap = this.ap;
    if (roll === 'Loc') ap.locPeriodMs += dt; else ap.locPeriodMs = 0;
    let singleCh = roll === 'Loc' && (gsArmed || pitch === 'GS');
    if (singleCh) {
      const locrate = true;
      const locOnCourse = Math.abs(dataNavLoc) < 0.5 && (dataNavType === 6 || dataNavType === 10) &&
        ((Math.abs(currentRoll) < 6 && locrate) || ap.locPeriodMs > 135);
      const approachOnCourse = locOnCourse && pitch === 'GS' && radioAtl < 1500;
      if (approachOnCourse) {
        if (ap.approachOnCourseMs > 10000) {
          if (dualAp) singleCh = false;
        } else {
          ap.approachOnCourseMs += dt;
        }
      } else {
        ap.approachOnCourseMs = 0;
      }
    } else {
      ap.approachOnCourseMs = 0;
    }
    return singleCh;
  }

  // ---- ApRoll / ApPitch (Ap.cs)
  _apRoll(currentRoll, flapsUp, vorOnCourse, targetRoll, dt, aileronApMode,
    sns, integ, prop, apRollCmdUp, apRollCmdDn) {
    const ap = this.ap;
    ap.prevRollElapsed += dt;
    if (!eq(currentRoll, ap.prevRoll)) {
      ap.rollRate = (currentRoll - ap.prevRoll) * 1000 / Math.max(1e-6, ap.prevRollElapsed);
      ap.prevRollElapsed = 0;
    }
    ap.prevRoll = currentRoll;
    let apRollCmd = 0;
    if (aileronApMode) {
      let targetRollRate = (targetRoll - currentRoll) * sns;
      if (this.rollState === 'Loc' && vorOnCourse) targetRollRate = range(targetRollRate, -5.5, 5.5);
      else if (this.rollState === 'Loc') targetRollRate = range(targetRollRate, -7, 7);
      else if (this.rollState === 'Vor' && vorOnCourse) targetRollRate = range(targetRollRate, -1.3, 1.3);
      else targetRollRate = range(targetRollRate, -4, 4);
      const rollRateErr = targetRollRate - ap.rollRate;
      ap.rollIntegral += rollRateErr * integ * dt / 1000;
      const rng = flapsUp ? apRollCmdUp : apRollCmdDn;
      ap.rollIntegral = range(ap.rollIntegral, -rng, rng);
      apRollCmd = range(rollRateErr * prop + ap.rollIntegral, -rng, rng);
    } else {
      ap.rollIntegral = 0;
    }
    return apRollCmd;
  }

  _apPitch(currentRoll, gLoadNormal, currentPitch, targetPitch, dt, elevatorApMode,
    sns, csw, apPitchModeI, apPitchModeP) {
    const ap = this.ap;
    ap.prevPitchElapsed += dt;
    if (!eq(currentPitch, ap.prevPitch)) {
      ap.pitchRate = (currentPitch - ap.prevPitch) * 1000 / Math.max(1e-6, ap.prevPitchElapsed);
      ap.prevPitchElapsed = 0;
    }
    ap.prevPitch = currentPitch;
    let apPitchCmd = 0;
    if (elevatorApMode) {
      const gRollCompensation = 1 / Math.cos(range(currentRoll, -35, 35) * RAD);
      const cStar = gLoadNormal - gRollCompensation + ap.pitchRate * 0.192;
      const targetCStar = (targetPitch - currentPitch) * sns;
      const pitchRateErr = targetCStar - cStar * csw;
      ap.pitchIntegral += pitchRateErr * apPitchModeI * dt / 1000;
      ap.pitchIntegral = range(ap.pitchIntegral, -0.5, 0.5);
      apPitchCmd = range(pitchRateErr * apPitchModeP + ap.pitchIntegral, -0.5, 0.5);
    } else {
      ap.pitchIntegral = 0;
    }
    return apPitchCmd;
  }

  _apStabtrim(currenStabTrim, elevPos, flapsUp, rollDeg, alpha, threshold, dt) {
    const ap = this.ap;
    const trimSpeed = flapsUp ? 0.09 : 0.2725;
    let stab = currenStabTrim;
    if (elevPos > threshold) ap.trimPosMed += 1 * dt / 4000;
    else ap.trimPosMed -= 1 * dt / 4000;
    if (elevPos >= -threshold) ap.trimNegMed -= 1 * dt / 4000;
    else ap.trimNegMed += 1 * dt / 4000;
    ap.trimPosMed = clamp(ap.trimPosMed, 0, 1);
    ap.trimNegMed = clamp(ap.trimNegMed, 0, 1);
    if (ap.trimPosMed > 0.75 && elevPos > 0) ap.trimFeelPos = true;
    if (ap.trimNegMed > 0.75 && elevPos < 0) ap.trimFeelNeg = true;
    if (ap.trimFeelPos && rollDeg > -45 && rollDeg < 45 && alpha < 12) {
      stab = currenStabTrim + trimSpeed * dt / 1000;
      if (elevPos < 0.005) { ap.trimFeelPos = false; ap.trimPosMed = 0; }
    } else if (ap.trimFeelNeg && rollDeg > -45 && rollDeg < 45 && alpha < 12) {
      stab = currenStabTrim - trimSpeed * dt / 1000;
      if (elevPos > -0.005) { ap.trimFeelNeg = false; ap.trimNegMed = 0; }
    }
    return range(stab, -0.2, 16.9);
  }

  _rate(prevValue, dtMs, ratePerMs, newValue) {
    const max = ratePerMs * dtMs;
    if (newValue - prevValue > max) newValue = prevValue + max;
    if (prevValue - newValue > max) newValue = prevValue - max;
    return newValue;
  }

  // ================================================================ AutopilotSystem: кнопки и режимы
  _checkCmdLimits(D) {
    const rollLimit = (this.rollState === 'Loc' || this.ap.vorOnCourse || this.mcp.bankLimit === 10) ? 7 : 14;
    if (Math.abs(this.ap.targetRoll - D.rollDeg) > rollLimit) this._setRollState('Off');
    const pitchLimit = (this.pitchState === 'GS' || this.pitchState === 'AltAcq') ? 3 : 6;
    if (Math.abs(this.ap.targetPitch - D.pitchDeg) > pitchLimit) {
      this.pitchState = 'Off';
      this.gsArmState = false;
      this.vsArmState = false;
      this.flareArmState = false;
    }
  }

  _processButtons(D, dt) {
    const S = this, m = this.mcp;
    const onGround = D.onGround;
    let disengageAp = false;

    // ---- C/O
    if (S._take('co')) {
      if (D.mach >= 0.6) {
        m.coActive = !m.coActive;
        if (m.coActive) {
          m.cmdMachPct = clamp(Math.round(m.cmdIas * D.mach / Math.max(1, D.ias) * 100), 60, 82);
        }
      }
    }

    // ---- N1
    if (S._take('n1')) {
      if (S.atState === 'Armed') S._setAtState('N1');
      else if (S.atState === 'N1') S._setAtState('Armed');
    }

    // ---- SPEED
    if (S._take('speed')) {
      if (S.atState === 'Armed') {
        // на земле до разбега MCP SPD не включаем (иначе АТ раскрутит двигатели к 150 kt)
        if (!(onGround && D.ias < 80)) {
          if (!['McpSpeed', 'TO', 'GA'].includes(S.pitchState)) {
            if (S.atState !== 'Off' && D.ias >= 60) S._setCmdIas(D.ias);
          }
          if (S.pitchState !== 'McpSpeed' && S.pitchState !== 'TO' && S.pitchState !== 'GA') S._setAtState('McpSpeed');
        }
      } else if (S.atState === 'McpSpeed') {
        S._setAtState('Armed');
      }
    }

    // ---- HDG SEL
    if (S._take('hdgSel') && !(S.rollState === 'Loc' && S.pitchState === 'GS')) {
      if (S.rollState === 'HdgSel') S._setRollState('Off');
      else if (!(S.rollState === 'Loc' && S.pitchState === 'GS')) S._setRollState('HdgSel');
    }

    // ---- VOR/LOC
    if (S._take('vorLoc') && !(S.rollState === 'Loc' && S.pitchState === 'GS')) {
      if (S.rollState === 'Vor' || S.rollState === 'Loc') {
        if (S.pitchState !== 'GS') S._setRollState('Off');
      } else if (S.rollArmState === 'VorLoc') {
        if (S.gsArmState) S.gsArmState = false;
        else S.rollArmState = 'Off';
      } else {
        S.rollArmState = 'VorLoc';
      }
    }

    // ---- LNAV
    if (S._take('lnav') && !(S.rollState === 'Loc' && S.pitchState === 'GS')) {
      if (S.rollState === 'Lnav') S._setRollState('Off');
      else if (onGround) {
        if (S.rollArmState === 'Lnav') S.rollArmState = 'Off';
        else S.rollArmState = 'Lnav';
      } else {
        S._setRollState('Lnav');
      }
    }

    // ---- VNAV (нет FMS) — кнопка игнорируется

    // ---- APP
    if (S._take('app')) {
      const vorLocArmed = S.rollArmState === 'VorLoc';
      const vorLocActive = S.rollState === 'Vor' || S.rollState === 'Loc';
      if (!vorLocArmed && !vorLocActive) {
        S.rollArmState = 'VorLoc';
        S.gsArmState = true;
      } else if (vorLocArmed && S.gsArmState) {
        S.rollArmState = 'Off';
        S.gsArmState = false;
      } else if ((vorLocArmed || vorLocActive) && !S.gsArmState) {
        S.gsArmState = true;
      } else if (vorLocActive && S.gsArmState) {
        S.gsArmState = false;
        S._setRollState('Off');
      } else if (vorLocActive && S.pitchState !== 'GS') {
        S._setRollState('Off');
      }
    }

    // ---- ALT HLD
    if (S._take('altHld') && S.activeAp && !(S.rollState === 'Loc' && S.pitchState === 'GS')) {
      if (S.pitchState !== 'AltHold') {
        S.ap.holdAltitude = D.pressAlt;
        S.pitchState = 'AltHold';
        S._setAtState('McpSpeed');
      } else if (S.altHoldLed) {
        S.pitchState = 'Off';
      }
    }

    // ---- V/S
    if (S._take('vs') && !(S.rollState === 'Loc' && S.pitchState === 'GS')) {
      if (S.pitchState === 'VS') {
        S.pitchState = 'Off';
        S.vsArmState = false;
      } else {
        let vs = D.vsFpm;
        if (Math.abs(vs) < 1000) vs = Math.round(vs / 50) * 50;
        else vs = Math.round(vs / 100) * 100;
        m.selVs = range(vs, -7900, 6000);
        S._setAtState('McpSpeed');
        S.pitchState = 'VS';
        S.vsArmState = false;
      }
    }

    // ---- LVL CHG
    if (S._take('lvlChg') && S.activeAp && !(S.rollState === 'Loc' && S.pitchState === 'GS')) {
      if (S.pitchState === 'McpSpeed') {
        S._setAtState('McpSpeed');
        S.pitchState = 'Off';
      } else if (S.pitchState !== 'McpSpeed' && S.pitchState !== 'GS') {
        if (S.atState !== 'McpSpeed' && !['TO', 'GA', 'McpSpeed', 'VnavSpeed', 'VnavPath'].includes(S.pitchState)) {
          if (S.atState !== 'Off' && D.ias >= 60) S._setCmdIas(D.ias);
        }
        S.ap.pitchMcpSpeedDetectAt = true;
        S.pitchState = 'McpSpeed';
        S.vsArmState = false;
        S.flareArmState = false;
      }
    }

    // ---- SPD INTV: синхронизировать окно скорости с текущей (нет VNAV)
    if (S._take('spdIntv')) {
      if (m.coActive) {
        if (D.mach > 0.1) m.cmdMachPct = clamp(Math.round(D.mach * 100), 60, 82);
        m.cmdIas = D.ias;
      } else {
        S._setCmdIas(Math.round(D.ias));
      }
    }

    // ---- ALT INTV: подставить текущую высоту в окно задатчика
    if (S._take('altIntv')) {
      m.altitude = clamp(Math.round(D.alt / 100) * 100, 0, 50000);
      if (S.pitchState === 'AltHold') S.ap.holdAltitude = D.pressAlt;
      S.altHoldLed = false;
    }

    // ---- TO/GA (нажатие; McpBtnR)
    if (S._take('toga')) {
      if (D.radioAlt < 2000) {
        if (S.wasInAir) {
          if (!S.activeAp) S._activateA();
          S.at1.calcGoAroundN1 = true;
          S.at2.calcGoAroundN1 = true;
          S.at1.goAroundMaxThr = S.atState === 'GA';
          S.at2.goAroundMaxThr = S.atState === 'GA';
          S._setAtState('GA');
          S.ap.gaTrackDir = D.magTrack;
          S._setRollState('GaTrack');
          S.pitchState = 'GA';
          S.flareArmState = false;
          if (!S.dualAp) disengageAp = true;
        } else {
          S.at1.calcTakeOffN1 = true;
          S.at2.calcTakeOffN1 = true;
          S._setAtState('TO');
          if (S.activeAp) {
            S._setRollState('WingLevel');
            S.ap.takeOffMcpV2 = Math.round(m.cmdIas);
            S.pitchState = 'TO';
          }
          S.flareArmState = false;
        }
      }
    }
    if (!onGround) S.wasInAir = true;
    if (onGround && D.gs < 60) S.wasInAir = false;

    // ---- CMD A
    if (S._take('cmdA')) {
      if (!S.dualAp && S.activeAp && !S.isA &&
          S.rollActState === 'Cmd' && S.pitchActState === 'Cmd' &&
          D.radioAlt > 800 && (S.gsArmState || (S.rollState === 'Loc' && S.pitchState === 'GS')) &&
          D.nav1Active === D.nav2Active) {
        S.dualAp = true;
      } else if (S.dualAp) {
        if (S.activeAp && S.isA) {
          S._activateB();
          S.rollActState = 'Cmd'; S.pitchActState = 'Cmd';
          S._checkCmdLimits(D);
        }
        S.dualAp = false;
      } else {
        if (S.activeAp && S.isA && S.rollActState === 'Cmd' && S.pitchActState === 'Cmd') {
          S.rollActState = 'Off'; S.pitchActState = 'Off';
          if (!S.fdA) {
            if (S.fdB) S._activateB(); else S.activeAp = false;
          }
        } else {
          S._activateA();
          S.rollActState = 'Cmd'; S.pitchActState = 'Cmd';
          S._checkCmdLimits(D);
        }
        if (S.activeAp && S.rollActState === 'Cmd' && S.pitchActState === 'Cmd') {
          if (S.pitchState === 'TO') {
            S._setAtState('N1');
            if (S.rollState === 'WingLevel') S._setRollState('Off');
            S.ap.pitchMcpSpeedDetectAt = true;
            S.pitchState = 'McpSpeed';
            S.vsArmState = false;
            S.gsArmState = false;
            S.flareArmState = false;
          }
        }
      }
    }

    // ---- CMD B
    if (S._take('cmdB')) {
      if (!S.dualAp && S.activeAp && S.isA &&
          S.rollActState === 'Cmd' && S.pitchActState === 'Cmd' &&
          D.radioAlt > 800 && (S.gsArmState || (S.rollState === 'Loc' && S.pitchState === 'GS')) &&
          D.nav1Active === D.nav2Active) {
        S.dualAp = true;
      } else if (S.dualAp) {
        if (S.activeAp && !S.isA) {
          S._activateA();
          S.rollActState = 'Cmd'; S.pitchActState = 'Cmd';
          S._checkCmdLimits(D);
        }
        S.dualAp = false;
      } else {
        if (S.activeAp && !S.isA && S.rollActState === 'Cmd' && S.pitchActState === 'Cmd') {
          S.rollActState = 'Off'; S.pitchActState = 'Off';
          if (!S.fdB) {
            if (S.fdA) S._activateA(); else S.activeAp = false;
          }
        } else {
          S._activateB();
          S.rollActState = 'Cmd'; S.pitchActState = 'Cmd';
          S._checkCmdLimits(D);
        }
        if (S.activeAp && S.rollActState === 'Cmd' && S.pitchActState === 'Cmd') {
          if (S.pitchState === 'TO') {
            S._setAtState('N1');
            if (S.rollState === 'WingLevel') S._setRollState('Off');
            S.ap.pitchMcpSpeedDetectAt = true;
            S.pitchState = 'McpSpeed';
            S.vsArmState = false;
            S.gsArmState = false;
            S.flareArmState = false;
          }
        }
      }
    }

    // ---- CWS A
    if (S._take('cwsA')) {
      if (S.activeAp && S.isA && S.rollActState === 'Cws' && S.pitchActState === 'Cws') {
        S.rollActState = 'Off'; S.pitchActState = 'Off';
        if (!S.fdA) {
          if (S.fdB) S._activateB(); else S.activeAp = false;
        }
      } else {
        S._activateA();
        S.rollActState = 'Cws'; S.pitchActState = 'Cws';
      }
      S.dualAp = false;
    }

    // ---- CWS B
    if (S._take('cwsB')) {
      if (S.activeAp && !S.isA && S.rollActState === 'Cws' && S.pitchActState === 'Cws') {
        S.rollActState = 'Off'; S.pitchActState = 'Off';
        if (!S.fdB) {
          if (S.fdA) S._activateA(); else S.activeAp = false;
        }
      } else {
        S._activateB();
        S.rollActState = 'Cws'; S.pitchActState = 'Cws';
      }
      S.dualAp = false;
    }

    // ---- CWS R/P via force: в JS моделируется manualOverride (см. manualControl)

    // ---- Yokes AP disengage + MCP DISENGAGE bar + автоматика снятия
    if (S._take('apDisengage')) {
      if (S.activeAp && (S.rollActState !== 'Off' || S.pitchActState !== 'Off')) disengageAp = true;
      else S.apPRstRedBlinking = false;
    }
    if (S._disengageRequested) { disengageAp = true; S._disengageRequested = false; }
    if (disengageAp || S.disengageBarDown || D.rollDeg > 45 || D.rollDeg < -45 || D.alphaDeg > 16) {
      S.rollActState = 'Off';
      S.pitchActState = 'Off';
      S.dualAp = false;
      if (!S.fdA && !S.fdB) S.activeAp = false;
      else if (S.activeAp && S.isA && !S.fdA) S._activateB();
      else if (S.activeAp && !S.isA && !S.fdB) S._activateA();
    }
    // Roll AP disengage if LNAV and no nav data
    if (S.rollState === 'Lnav' && (D.lnavCourse == null || D.lnavDev == null)) S._setRollState('Off');

    // TQs A/T disengage
    if (S._take('atDisengage')) {
      if (S.atState !== 'Off') { S.atArmSwitch = false; }
      else S.atPRstRedBlinking = false;
    }

    // ---- flight directors (реакция на переключатели F/D A/B)
    if (S.rollActState === 'Off' && S.pitchActState === 'Off') {
      if (S.prevFdA !== null && S.prevFdA !== S.fdA) {
        if (S.fdA) { if (!S.fdB) S._activateA(); }
        else {
          if (S.fdB) S._activateB();
          else { S.activeAp = false; S.dualAp = false; }
        }
      }
      if (S.prevFdB !== null && S.prevFdB !== S.fdB) {
        if (S.fdB) { if (!S.fdA) S._activateB(); }
        else {
          if (S.fdA) S._activateA();
          else { S.activeAp = false; S.dualAp = false; }
        }
      }
    }
    if (!S.activeAp && S.prevFdA === null && S.prevFdB === null) {
      if (S.fdA) S._activateA(); else if (S.fdB) S._activateB();
    }
    S.prevFdA = S.fdA; S.prevFdB = S.fdB;

    // flight director bars (GcPfdCaptFd/GcPfdFoFd: 0 off, 1 both, 2 pitch only, 3 roll only)
    if (D.radioAlt < 50 && S.pitchState !== 'TO' && S.pitchState !== 'GA') {
      S.captFd = 0; S.foFd = 0;
    } else {
      const fdMode = () => {
        if (S.rollState === 'Off' && S.pitchState === 'Off') return 0;
        if (S.rollState !== 'Off' && S.pitchState !== 'Off') return 1;
        if (S.rollState === 'Off') return 2;
        if (S.pitchState === 'Off') return 3;
        return 0;
      };
      S.captFd = S.fdA ? fdMode() : 0;
      S.foFd = S.fdB ? fdMode() : 0;
    }

    if (!S.activeAp) {
      S._setRollState('Off');
      S.pitchState = 'Off';
      S.vsArmState = false;
      S.gsArmState = false;
      S.flareArmState = false;
    }

    // any a/p disable causes red light and sound alert
    const inAp = S.activeAp && (S.rollActState !== 'Off' || S.pitchActState !== 'Off');
    if (S.wasInAp && !inAp) S.apPRstRedBlinking = true;
    else if (inAp) S.apPRstRedBlinking = false;
    S.wasInAp = inAp;
    if (S._take('apReset')) S.apPRstRedBlinking = false;

    // a/t arm switcher
    if (S.atArmSwitch) {
      if (S.atState === 'Off') S._setAtState('Armed');
    } else {
      S.atState = 'Off';
    }

    // any a/t disable except after landing
    if (S.prevAtState !== 'Off' && S.atState === 'Off' && !S.at1.dontBlinkRedAtPRst && !S.at2.dontBlinkRedAtPRst) {
      S.atPRstRedBlinking = true;
    } else if (S.prevAtState !== S.atState) {
      S.at1.dontBlinkRedAtPRst = false;
      S.at2.dontBlinkRedAtPRst = false;
      if (S.atState !== 'Off') S.atPRstRedBlinking = false;
    }
    S.prevAtState = S.atState;
    if (S._take('atReset')) S.atPRstRedBlinking = false;

    // altitude deviation alert system (GcPfdAltDevAlertSysMode)
    if (!D.onGround && D.flapsActual < 0.75 && S.activeAp && S.pitchState !== 'GS') {
      const cmdAlt = m.altitude;
      if (S._altDevPrevAlt != null) {
        const indAlt = D.alt;
        if (Math.abs(indAlt - cmdAlt) > 900 || S._altDevPrevAlt !== cmdAlt) S.altDevAlertMode = 0;
        if (Math.abs(S._altDevPrevAlt - cmdAlt) > 900 && Math.abs(indAlt - cmdAlt) < 900) S.altDevAlertMode = 1;
        if (Math.abs(indAlt - cmdAlt) < 200) S.altDevAlertMode = 2;
        if (Math.abs(S._altDevPrevAlt - cmdAlt) < 200 && Math.abs(indAlt - cmdAlt) > 200) S.altDevAlertMode = 3;
      }
      S._altDevPrevAlt = cmdAlt;
    } else {
      S.altDevAlertMode = 0;
    }
  }

  // ================================================================ Индикация
  _processIndications(D) {
    const S = this;
    const at = S.atState, roll = S.rollState, pitch = S.pitchState;
    const apOn = S.activeAp;

    // FMA: autothrottle
    let atMode = '';
    if (at === 'Armed') atMode = 'ARM';
    else if (at === 'N1' || at === 'TO') atMode = 'N1';
    else if (at === 'GA') atMode = 'GA';
    else if (at === 'McpSpeed') atMode = 'MCP SPD';
    else if (at === 'FmcSpeed') atMode = 'FMC SPD';
    else if (at === 'ThrHld') atMode = 'THR HLD';
    else if (at === 'Retard') atMode = 'RETARD';

    // FMA: roll
    let rollMode = '';
    if (roll === 'HdgSel') rollMode = 'HDG SEL';
    else if (roll === 'Loc' || roll === 'Vor') rollMode = 'VOR/LOC';
    else if (roll === 'Lnav') rollMode = 'LNAV';
    let rollArmMode = '';
    if (S.rollArmState === 'VorLoc') rollArmMode = 'VOR/LOC';
    else if (S.rollArmState === 'Lnav') rollArmMode = 'LNAV';

    // FMA: pitch
    let pitchMode = '';
    if (pitch === 'VS') pitchMode = 'V/S';
    else if (pitch === 'AltAcq') pitchMode = 'ALT ACQ';
    else if (pitch === 'AltHold') pitchMode = 'ALT HOLD';
    else if (pitch === 'McpSpeed') pitchMode = 'MCP SPD';
    else if (pitch === 'GS' || (pitch === 'Flare' && !S.dualAp)) pitchMode = 'G/S';
    else if (pitch === 'TO' || pitch === 'GA') pitchMode = 'TO/GA';
    else if (pitch === 'VnavPath') pitchMode = 'VNAV PTH';
    else if (pitch === 'VnavSpeed') pitchMode = 'VNAV SPD';
    else if (pitch === 'Flare') pitchMode = 'FLARE';
    let pitchArmMode = '';
    if (S.gsArmState && S.vsArmState) pitchArmMode = 'G/S V/S';
    else if (S.gsArmState) pitchArmMode = 'G/S';
    else if (S.vsArmState) pitchArmMode = 'V/S';
    else if (S.flareArmState && S.dualAp) pitchArmMode = 'FLARE';

    // AFDS mode (AfdsIndication)
    const isActiveA = apOn && S.isA, isActiveB = apOn && !S.isA;
    let afdsModeCapt = '', afdsModeFo = '';
    if (apOn && S.rollActState === 'Cmd' && S.pitchActState === 'Cmd') {
      const t = S.ap.singleCh ? 'SINGLE CH' : 'CMD';
      afdsModeCapt = t; afdsModeFo = t;
    } else {
      if (S.fdA || S.captFd !== 0) afdsModeCapt = 'FD';
      if (S.fdB || S.foFd !== 0) afdsModeFo = 'FD';
    }

    const cwsRActive = apOn && (S.rollActState === 'Cws' || (roll === 'Off' && S.rollActState === 'Cmd'));
    const cwsPActive = apOn && (S.pitchActState === 'Cws' || (pitch === 'Off' && S.pitchActState === 'Cmd'));

    // LEDs (AutopilotSystem.cs, конец ProcessState)
    const led = {};
    led.hdgSel = roll === 'HdgSel';
    led.vs = pitch === 'VS';
    led.n1 = at === 'N1';
    led.speed = at === 'McpSpeed';
    led.vorLoc = (roll === 'Loc' || roll === 'Vor' || S.rollArmState === 'VorLoc') &&
      !S.gsArmState && pitch !== 'GS' && pitch !== 'Flare';
    led.lnav = roll === 'Lnav' || S.rollArmState === 'Lnav';
    led.altHld = S.altHoldLed;
    led.app = S.gsArmState;
    led.lvlChg = pitch === 'McpSpeed';
    led.aCmd = (isActiveA && S.rollActState === 'Cmd' && S.pitchActState === 'Cmd') || S.dualAp;
    led.bCmd = (isActiveB && S.rollActState === 'Cmd' && S.pitchActState === 'Cmd') || S.dualAp;
    led.aCws = isActiveA && S.rollActState === 'Cws' && S.pitchActState === 'Cws';
    led.bCws = isActiveB && S.rollActState === 'Cws' && S.pitchActState === 'Cws';
    led.lMa = isActiveA || S.dualAp || (pitch === 'TO' && S.fdA);
    led.rMa = isActiveB || S.dualAp || (pitch === 'TO' && S.fdB);
    led.atArm = S.atArmSwitch;

    // значения окон MCP
    const speedBlank = pitch === 'GA';
    let speedText;
    if (speedBlank) speedText = '';
    else if (S.mcp.coActive) speedText = '.' + String(S.mcp.cmdMachPct).padStart(2, '0');
    else speedText = String(Math.round(S.mcp.cmdIas));
    const vsText = pitch === 'VS' ? formatVs(S.mcp.selVs) : '';

    S.out = {
      rollState: roll, rollArmState: S.rollArmState, pitchState: pitch, atState: at,
      rollActState: S.rollActState, pitchActState: S.pitchActState,
      activeAp: apOn, isA: S.isA, dualAp: S.dualAp,
      gsArmState: S.gsArmState, vsArmState: S.vsArmState, flareArmState: S.flareArmState,
      altHoldLed: S.altHoldLed, singleCh: apOn && S.ap.singleCh,
      // FMA
      atMode, rollMode, rollArmMode, pitchMode, pitchArmMode,
      afdsModeCapt, afdsModeFo, cwsRActive, cwsPActive,
      // FD
      fdRoll: apOn ? S.fdRoll : 0, fdPitch: apOn ? S.fdPitch : 0,
      fdA: S.fdA, fdB: S.fdB, captFd: S.captFd, foFd: S.foFd,
      // LED
      led, atArmSwitch: S.atArmSwitch, disengageBarDown: S.disengageBarDown,
      apPRstRedBlinking: S.apPRstRedBlinking, atPRstRedBlinking: S.atPRstRedBlinking,
      altDevAlertMode: S.altDevAlertMode,
      // окна MCP
      courseA: S.mcp.courseA, courseB: S.mcp.courseB, heading: S.mcp.heading,
      bankLimit: S.mcp.bankLimit, altitude: S.mcp.altitude,
      speedText, speedMode: S.mcp.coActive ? 'MACH' : 'IAS',
      coActive: S.mcp.coActive, cmdIas: S.mcp.cmdIas, cmdMachPct: S.mcp.cmdMachPct,
      selVs: S.mcp.selVs, vsText,
      // навигация / двигатели
      navType: D.navType, navLoc: D.navLoc, navGs: D.navGs, navDme: D.navDme,
      navId: S._nav.navId, navAvailable: S._nav.available, navRwy: S._nav.rwy,
      lnavAvailable: D.lnavCourse != null,
      engsMode: S.engsMode, cduN1Calculated: S.cduN1Calculated,
      n1Target: at !== 'Off' && at !== 'Armed' ? (S.at1.targetN1 + S.at2.targetN1) * 0.5 : 0,
    };
    S.out.summary = S._summary();
  }

  _summary() {
    const S = this;
    const parts = [];
    const at = S.atState;
    if (at !== 'Off') parts.push('A/T: ' + ({ Armed: 'ARM', N1: 'N1', TO: 'TO/GA', GA: 'GA', McpSpeed: 'MCP SPD', ThrHld: 'THR HLD', Retard: 'RETARD' }[at] || at));
    if (S.activeAp) {
      const who = S.dualAp ? 'CMD A+B' : ((S.rollActState === 'Cmd' || S.pitchActState === 'Cmd') ? ('CMD ' + (S.isA ? 'A' : 'B')) : ((S.rollActState === 'Cws' || S.pitchActState === 'Cws') ? ('CWS ' + (S.isA ? 'A' : 'B')) : 'FD'));
      parts.push('A/P: ' + who);
    } else if (S.fdA || S.fdB) parts.push('FD');
    const fma = [];
    if (S.out) {
      if (S.out.atMode) fma.push(S.out.atMode);
      if (S.out.rollMode) fma.push(S.out.rollMode);
      if (S.out.pitchMode) fma.push(S.out.pitchMode);
    }
    if (fma.length) parts.push(fma.join(' · '));
    return parts.join(' — ') || 'АП/АТ выключены';
  }
}

function formatVs(v) {
  const n = Math.round(Number(v) || 0);
  return (n >= 0 ? '+' : '-') + String(Math.abs(n)).padStart(4, '0');
}

// ================================================================ состояния Ap (Ap.cs поля)
class ApState {
  constructor() { this.reset(); }
  reset() {
    this.isA = true;
    this.targetRoll = 0; this.targetPitch = 0; this.rollCmd = 0; this.pitchCmd = 0; this.stabTrimCmd = 5;
    this.singleCh = false; this.vorOnCourse = false;
    this.hdgSelDir = 0; this.holdAltitude = 0; this.holdAltitudeOled = 0;
    this.pitchMcpSpeedDetectAt = false; this.pitchMcpSpeedDir = 0;
    this.gaTrackDir = 0; this.takeOffMcpV2 = 0; this.takeOffArptAlt = 0;
    this.landingStabTrim = 0;
    this.rollFilter = new Filter(); this.pitchFilter = new Filter();
    this.cwsTargetRoll = null; this.cwsTargetPitch = null;
    this.prevPitchState = 'Off'; this.prevRollState = 'Off';
    // LocMode
    this.prevLoc = 0; this.prevLocElapsed = 0; this.locRate = 0; this.locIntegral = 0;
    // VorMode
    this.prevVor = 0; this.prevVorElapsed = 0; this.vorRate = 0;
    // LnavMode
    this.prevLnav = 0; this.prevLnavElapsed = 0; this.lnavRate = 0;
    // ApRoll
    this.prevRoll = 0; this.prevRollElapsed = 0; this.rollRate = 0; this.rollIntegral = 0;
    // ApPitch
    this.prevPitch = 0; this.prevPitchElapsed = 0; this.pitchRate = 0; this.pitchIntegral = 0;
    // GsMode
    this.stdGs = -3; this.prevGs = 0; this.prevGsElapsed = 0; this.gsRate = 0;
    // SingleCh
    this.approachOnCourseMs = 0; this.locPeriodMs = 0;
    // ApStabtrim
    this.trimPosMed = 0; this.trimNegMed = 0; this.trimFeelPos = false; this.trimFeelNeg = false;
  }
  resetFilters() { this.rollFilter = new Filter(); this.pitchFilter = new Filter(); }
}

// ================================================================ At.cs (по экземпляру на двигатель)
class AtEngine {
  constructor(num) {
    this.num = num;
    this.reset();
  }
  reset() {
    this.calcTakeOffN1 = false; this.calcGoAroundN1 = false; this.goAroundMaxThr = false;
    this.togaLeverPos = -1; this.wasInAir = false; this.onGroundMs = 0;
    this.prevAtState = 'Off'; this.prevPitchState = 'Off';
    this.prevRadioAlt = -100; this.prevPressAlt = 0;
    this.dontBlinkRedAtPRst = false; this.landedMotor = false;
    this.targetN1 = 0; this.throttleCmd = 0;
    this.iasIntegral = 0; this.n1Integral = 0; this.hwTargetPos = 0;
  }

  process(S, D, dt) {
    const num = this.num === 1 ? D.n1_0 : D.n1_1;
    // _iasIntegral инициализируется средним N1 при переходе в активный режим
    if (this.prevAtState !== S.atState) {
      if (S.atState !== 'Off' && S.atState !== 'Armed') {
        this.iasIntegral = (D.n1_0 + D.n1_1) * 0.5;
      }
    }

    // n1 limit (At.cs 66-101)
    const mode = S.engsMode;
    if (mode.startsWith('TO') || mode.startsWith('D-TO')) {
      // не трогаем CduN1Calculated — уже рассчитан
    } else if (mode.startsWith('CLB')) {
      S.cduN1Calculated = climbN1Limit(D.pressAlt, D.tatC);
    } else if (mode === 'CRZ') {
      S.cduN1Calculated = climbN1Limit(D.pressAlt, D.tatC);
    } else if (mode === 'G/A') {
      S.cduN1Calculated = goAroundN1Limit(D.alt, D.radioAlt, D.tatC);
    } else if (mode === 'CON') {
      S.cduN1Calculated = climbN1Limit(D.pressAlt, D.tatC);
    } else if (mode === '---' && S.cduN1Calculated === 0 && !D.onGround) {
      S.cduN1Calculated = 92;
    }

    // at modes (At.cs 103-182)
    const st = S.atState;
    if (st === 'Off') {
      // idle
    } else if (st === 'GA') {
      if (this.calcGoAroundN1) {
        if (S.engsMode !== 'G/A') {
          S.engsMode = 'G/A';
          S.cduN1Calculated = goAroundN1Limit(D.alt, D.radioAlt, D.tatC);
        }
        this.targetN1 = S.cduN1Calculated * (this.goAroundMaxThr ? 1.0 : 0.9);
        this.togaLeverPos = interp1(N1_TO_POS, this.targetN1);
      }
      this.calcGoAroundN1 = false;
    } else if (st === 'TO' && D.onGround) {
      if (this.calcTakeOffN1) {
        if (S.cduN1Calculated === 0 || S.engsMode === '---') {
          S.engsMode = 'TO';
          S.cduN1Calculated = takeOffN1Limit(D.alt, D.tatC);
        }
        this.targetN1 = S.cduN1Calculated;
        this.togaLeverPos = interp1(N1_TO_POS, this.targetN1);
      }
      this.calcTakeOffN1 = false;
    } else if (st === 'N1') {
      if (S.engsMode.startsWith('TO') || S.engsMode.startsWith('D-TO')) {
        S.engsMode = String(S.cduN1Selected).replace('-', ' ');
        S.cduN1Calculated = climbN1Limit(D.pressAlt, D.tatC);
      }
      this.targetN1 = S.cduN1Calculated;
      if (S.engsMode === 'CLB 1') this.targetN1 -= 3 * (1 - ((range(D.pressAlt, 10000, 30000) - 10000) / 20000));
      else if (S.engsMode === 'CLB 2') this.targetN1 -= 6 * (1 - ((range(D.pressAlt, 10000, 30000) - 10000) / 20000));
    } else if (st === 'McpSpeed') {
      if (this.prevAtState !== 'McpSpeed' && !['TO', 'GA', 'McpSpeed', 'VnavSpeed', 'VnavPath'].includes(this.prevPitchState)) {
        if (D.ias >= 60) S._setCmdIas(D.ias);
      }
      if (D.onGround && D.ias < 60) {
        // на земле MCP SPD держит малый газ, пока самолёт не разбежался
        this.targetN1 = 30;
      } else {
        this.targetN1 = this._atIas(S.mcp.cmdIas, D.iasAvg, D.iasRate, S.cduN1Calculated, dt, S.cfg);
      }
    } else if (st === 'Retard') {
      this.throttleCmd = this._retardMode(D.radioAlt, D.onGround, this.hwTargetPos, dt);
      if (S.at1.hwTargetPos === 0 && S.at2.hwTargetPos === 0) S._setAtState('Armed');
    }
    // ThrHld обрабатывается в Ap.cs (AutopilotSystem), здесь ничего

    // conditions (At.cs 185-242)
    if (S.atState === 'TO') {
      if (D.ias >= 84 && D.onGround) S._setAtState('ThrHld');
    }
    if (this.prevRadioAlt > -100) {
      // CduTakeoffReduction в модели отсутствует (=0)
      const redAlt = 0;
      if (redAlt > 0 && this.prevRadioAlt < redAlt && D.radioAlt >= redAlt) {
        if (S.atState === 'ThrHld' || S.atState === 'Armed') S._setAtState('N1');
      }
    }
    this.prevRadioAlt = D.radioAlt;
    this.prevPressAlt = D.pressAlt;

    if (this.wasInAir && D.onGround) {
      this.onGroundMs += dt;
      if (this.onGroundMs > 2000) {
        this.wasInAir = false;
        this.landedMotor = true;
        this.dontBlinkRedAtPRst = true;
      }
    }
    if (!D.onGround) {
      this.wasInAir = true;
      this.onGroundMs = 0;
    }

    if (S.atState !== 'GA' && S.atState !== 'TO') this.togaLeverPos = -1;

    this.prevAtState = S.atState;
    this.prevPitchState = S.pitchState;

    if (S.atState === 'Retard' || S.atState === 'ThrHld') return;

    // rateDeg (At.cs 251-253)
    let rateDeg = 3;
    if (this.throttleCmd < this.togaLeverPos - 0.077) rateDeg = 13.5;
    else if (this.throttleCmd < this.togaLeverPos) rateDeg = 5;

    // cmd values (At.cs 255-265)
    this.throttleCmd = this._atN1(this.targetN1, num, this.hwTargetPos, dt, rateDeg, S.cfg);
  }

  _atIas(targetIas, currentAvgIas, iasRate, maxN1, dt, cfg) {
    let targetIasRate = targetIas - currentAvgIas;
    targetIasRate *= targetIasRate > 0 ? cfg.AtIasModeSns : (cfg.AtIasModeSns / 2.0);
    const iasRateErr = targetIasRate - iasRate;
    this.iasIntegral += iasRateErr * cfg.AtIasModeI * dt / 1000;
    this.iasIntegral = range(this.iasIntegral, 19, maxN1);
    return range(iasRateErr * cfg.AtIasModeP + this.iasIntegral, 19, maxN1);
  }

  _atN1(targetN1, currentN1, throttleThrustHwTargetPos, dt, rateDeg, cfg) {
    const width = cfg.AtN1ModeFrw;
    const n1Err = (targetN1 - currentN1) * cfg.AtN1ModeSns;
    this.n1Integral += n1Err * cfg.AtN1ModeI * dt / 1000;
    this.n1Integral = range(this.n1Integral, -width, width);
    const leverPos = interp1(N1_TO_POS, targetN1);
    const throttleCmd = leverPos + range(n1Err * cfg.AtN1ModeP + this.n1Integral, -width, width);
    const rate = rateDeg / (65.0 * 1000.0);
    let out = throttleCmd;
    const max = rate * dt;
    if (out - throttleThrustHwTargetPos > max) out = throttleThrustHwTargetPos + max;
    if (throttleThrustHwTargetPos - out > max) out = throttleThrustHwTargetPos - max;
    return clamp(out, 0, 1);
  }

  _retardMode(radioAltitude, onGround, throttleThrustHwTargetPos, dt) {
    let leverSpd = -1;
    if (onGround) leverSpd = -8;
    else if (radioAltitude < 100) leverSpd = -3;
    const delta = ((leverSpd / 65.0) * dt) / 1000.0;
    let throttleCmd = throttleThrustHwTargetPos + delta;
    if (throttleCmd < 0) throttleCmd = 0;
    return throttleCmd;
  }
}

export { formatVs };
