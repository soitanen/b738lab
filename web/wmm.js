// World Magnetic Model 2025 (WMM2025) — расчёт магнитного склонения и элементов
// геомагнитного поля по положению и дате.
//
// Коэффициенты: WMM2025.COF (epoch 2025.0, действует 2025.0–2030.0),
// NOAA NCEI / NGA / BGS / DGC, public domain:
//   https://www.ncei.noaa.gov/products/world-magnetic-model
// Алгоритм: сферические гармоники степени/порядка 12 (WMM2025 Technical Report).
//
// Соглашения:
//   declinationDeg > 0 — восточное склонение (магнитный север восточнее истинного);
//   истинный курс = магнитный курс + склонение;
//   магнитный курс = истинный курс − склонение.
// Высота задаётся над эллипсоидом WGS84 в километрах. Дата — десятичные годы
// (например, 2026.5). Вне интервала 2025–2030 модель экстраполируется по
// вековому ходу (secular variation), результат помечается outOfRange=true.

export const WMM2025_EPOCH = 2025.0;
export const WMM2025_VALID_FROM = 2025.0;
export const WMM2025_VALID_TO = 2030.0;

// Гауссовы коэффициенты (нТл) и их вековой ход (нТл/год), треугольные массивы [n][m].
const G = [
  [0],
  [-29351.8, -1410.8],
  [-2556.6, 2951.1, 1649.3],
  [1361, -2404.1, 1243.8, 453.6],
  [895, 799.5, 55.7, -281.1, 12.1],
  [-233.2, 368.9, 187.2, -138.7, -142, 20.9],
  [64.4, 63.8, 76.9, -115.7, -40.9, 14.9, -60.7],
  [79.5, -77, -8.8, 59.3, 15.8, 2.5, -11.1, 14.2],
  [23.2, 10.8, -17.5, 2, -21.7, 16.9, 15, -16.8, 0.9],
  [4.6, 7.8, 3, -0.2, -2.5, -13.1, 2.4, 8.6, -8.7, -12.9],
  [-1.3, -6.4, 0.2, 2, -1, -0.6, -0.9, 1.5, 0.9, -2.7, -3.9],
  [2.9, -1.5, -2.5, 2.4, -0.6, -0.1, -0.6, -0.1, 1.1, -1, -0.2, 2.6],
  [-2, -0.2, 0.3, 1.2, -1.3, 0.6, 0.6, 0.5, -0.1, -0.4, -0.2, -1.3, -0.7],
];

const H = [
  [0],
  [0, 4545.4],
  [0, -3133.6, -815.1],
  [0, -56.6, 237.5, -549.5],
  [0, 278.6, -133.9, 212, -375.6],
  [0, 45.4, 220.2, -122.9, 43, 106.1],
  [0, -18.4, 16.8, 48.8, -59.8, 10.9, 72.7],
  [0, -48.9, -14.4, -1, 23.4, -7.4, -25.1, -2.3],
  [0, 7.1, -12.6, 11.4, -9.7, 12.7, 0.7, -5.2, 3.9],
  [0, -24.8, 12.2, 8.3, -3.3, -5.2, 7.2, -0.6, 0.8, 10],
  [0, 3.3, 0, 2.4, 5.3, -9.1, 0.4, -4.2, -3.8, 0.9, -9.1],
  [0, 0, 2.9, -0.6, 0.2, 0.5, -0.3, -1.2, -1.7, -2.9, -1.8, -2.3],
  [0, -1.3, 0.7, 1, -1.4, 0, 0.6, -0.1, 0.8, 0.1, -1, 0.1, 0.2],
];

const GD = [
  [0],
  [12, 9.7],
  [-11.6, -5.2, -8],
  [-1.3, -4.2, 0.4, -15.6],
  [-1.6, -2.4, -6, 5.6, -7],
  [0.6, 1.4, 0, 0.6, 2.2, 0.9],
  [-0.2, -0.4, 0.9, 1.2, -0.9, 0.3, 0.9],
  [0, -0.1, -0.1, 0.5, -0.1, -0.8, -0.8, 0.8],
  [-0.1, 0.2, 0, 0.5, -0.1, 0.3, 0.2, 0, 0.2],
  [0, -0.1, 0.1, 0.3, -0.3, 0, 0.3, -0.1, 0.1, -0.1],
  [0.1, 0, 0.1, 0.1, 0, -0.3, 0, -0.1, -0.1, 0, 0],
  [0, 0, 0, 0, 0, -0.1, 0, 0, -0.1, -0.1, -0.1, -0.1],
  [0, 0, 0, 0, 0, 0, 0.1, 0, 0, 0, -0.1, 0, -0.1],
];

const HD = [
  [0],
  [0, -21.5],
  [0, -27.7, -12.1],
  [0, 4, -0.3, -4.1],
  [0, -1.1, 4.1, 1.6, -4.4],
  [0, -0.5, 2.2, 0.4, 1.7, 1.9],
  [0, 0.3, -1.6, -0.4, 0.9, 0.7, 0.9],
  [0, 0.6, 0.5, -0.8, 0, -1, 0.6, -0.2],
  [0, -0.2, 0.5, -0.4, 0.4, -0.5, -0.6, 0.3, 0.2],
  [0, -0.3, 0.3, -0.3, 0.3, 0.2, -0.1, -0.2, 0.4, 0.1],
  [0, 0, 0, -0.2, 0.1, -0.1, 0.1, 0, -0.1, 0.2, 0],
  [0, 0, 0.1, 0, 0.1, 0, 0, 0.1, 0, 0, 0, 0],
  [0, 0, 0, -0.1, 0.1, 0, 0, 0, 0, 0, 0, 0, -0.1],
];

const NMAX = 12;
// WGS84 (км) и опорный радиус сферической гармоники WMM
const A_ELL = 6378.137;
const B_ELL = 6356.7523142;
const R0 = 6371.2;
const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

const P = Array.from({ length: NMAX + 1 }, () => new Float64Array(NMAX + 1));
const DP = Array.from({ length: NMAX + 1 }, () => new Float64Array(NMAX + 1));
const SM = new Float64Array(NMAX + 1);
const CM = new Float64Array(NMAX + 1);
const ROOT = new Float64Array(NMAX + 1);
const ROOTS = Array.from({ length: NMAX + 1 }, () =>
  Array.from({ length: NMAX + 1 }, () => new Float64Array(2)));

for (let n = 2; n <= NMAX; n++) ROOT[n] = Math.sqrt((2 * n - 1) / (2 * n));
for (let m = 0; m <= NMAX; m++) {
  const mm = m * m;
  for (let n = Math.max(m + 1, 2); n <= NMAX; n++) {
    ROOTS[m][n][0] = Math.sqrt((n - 1) * (n - 1) - mm);
    ROOTS[m][n][1] = 1 / Math.sqrt(n * n - mm);
  }
}

// Десятичный год из Date (UTC): 2026-07-02 ≈ 2026.5
export function decimalYearFromDate(date = new Date()) {
  const y = date.getUTCFullYear();
  const t0 = Date.UTC(y, 0, 1);
  const t1 = Date.UTC(y + 1, 0, 1);
  return y + (date.getTime() - t0) / (t1 - t0);
}

// Расчёт поля WMM2025.
// latDeg, lonDeg — геодезические широта/долгота (градусы);
// altKm — высота над эллипсоидом WGS84 (км);
// decimalYear — дата в десятичных годах (по умолчанию — текущая дата).
export function wmm2025(latDeg, lonDeg, altKm = 0, decimalYear = decimalYearFromDate()) {
  const lat = latDeg * DEG, lon = lonDeg * DEG;
  const sinLat = Math.sin(lat), cosLat = Math.cos(lat);

  // геодезические координаты -> геоцентрические сферические (theta — коширота)
  const sr = Math.sqrt(A_ELL * A_ELL * cosLat * cosLat + B_ELL * B_ELL * sinLat * sinLat);
  const theta = Math.atan2(
    cosLat * (altKm * sr + A_ELL * A_ELL),
    sinLat * (altKm * sr + B_ELL * B_ELL));
  const r = Math.sqrt(
    altKm * altKm + 2 * altKm * sr +
    (A_ELL ** 4 - (A_ELL ** 4 - B_ELL ** 4) * sinLat * sinLat) /
    (A_ELL * A_ELL - (A_ELL * A_ELL - B_ELL * B_ELL) * sinLat * sinLat));
  const c = Math.cos(theta), s = Math.sin(theta);
  const invS = 1 / (s !== 0 ? s : 1e-8);

  // присоединённые функции Лежандра и их производные (Schmidt)
  P[0][0] = 1;
  P[1][1] = s;
  DP[1][1] = c;
  P[1][0] = c;
  DP[1][0] = -s;
  for (let n = 2; n <= NMAX; n++) {
    P[n][n] = P[n - 1][n - 1] * s * ROOT[n];
    DP[n][n] = (DP[n - 1][n - 1] * s + P[n - 1][n - 1] * c) * ROOT[n];
  }
  for (let m = 0; m <= NMAX; m++) {
    for (let n = Math.max(m + 1, 2); n <= NMAX; n++) {
      const r0 = ROOTS[m][n][0], r1 = ROOTS[m][n][1];
      P[n][m] = (P[n - 1][m] * c * (2 * n - 1) - P[n - 2][m] * r0) * r1;
      DP[n][m] = ((DP[n - 1][m] * c - P[n - 1][m] * s) * (2 * n - 1) - DP[n - 2][m] * r0) * r1;
    }
  }

  // коэффициенты на дату (вековой ход)
  const dt = decimalYear - WMM2025_EPOCH;
  const gnm = [], hnm = [];
  for (let n = 0; n <= NMAX; n++) {
    const gr = new Float64Array(n + 1), hr = new Float64Array(n + 1);
    for (let m = 0; m <= n; m++) {
      gr[m] = G[n][m] + dt * GD[n][m];
      hr[m] = H[n][m] + dt * HD[n][m];
    }
    gnm.push(gr); hnm.push(hr);
  }
  for (let m = 0; m <= NMAX; m++) {
    SM[m] = Math.sin(m * lon);
    CM[m] = Math.cos(m * lon);
  }

  // синтез сферических гармоник
  let BR = 0, BTheta = 0, BPhi = 0;
  const fn0 = R0 / r;
  let fn = fn0 * fn0;
  for (let n = 1; n <= NMAX; n++) {
    let c1 = 0, c2 = 0, c3 = 0;
    for (let m = 0; m <= n; m++) {
      const tmp = gnm[n][m] * CM[m] + hnm[n][m] * SM[m];
      c1 += tmp * P[n][m];
      c2 += tmp * DP[n][m];
      c3 += m * (gnm[n][m] * SM[m] - hnm[n][m] * CM[m]) * P[n][m];
    }
    fn *= fn0;
    BR += (n + 1) * c1 * fn;
    BTheta -= c2 * fn;
    BPhi += c3 * fn * invS;
  }

  // поворот геоцентрических компонент в геодезическую систему (север/восток/вниз)
  const psi = theta - (Math.PI / 2 - lat);
  const sinPsi = Math.sin(psi), cosPsi = Math.cos(psi);
  const X = -BTheta * cosPsi - BR * sinPsi;   // север, нТл
  const Y = BPhi;                              // восток, нТл
  const Z = BTheta * sinPsi - BR * cosPsi;     // вниз, нТл
  const Hh = Math.hypot(X, Y);                 // горизонтальная составляющая
  const F = Math.hypot(Hh, Z);                 // полная напряжённость
  const D = (X !== 0 || Y !== 0) ? Math.atan2(Y, X) * RAD : 0;   // склонение, град.
  const I = Math.atan2(Z, Hh) * RAD;                             // наклонение, град.

  return {
    decimalYear,
    declinationDeg: D,
    inclinationDeg: I,
    H: Hh, X, Y, Z, F,
    outOfRange: decimalYear < WMM2025_VALID_FROM || decimalYear > WMM2025_VALID_TO,
  };
}

// Нормализация угла в [0, 360)
export function norm360(deg) {
  return ((deg % 360) + 360) % 360;
}

// Истинный курс -> магнитный (склонение восточное положительное)
export function trueToMagneticDeg(trueDeg, declinationDeg) {
  return norm360(trueDeg - declinationDeg);
}

// Магнитный курс -> истинный
export function magneticToTrueDeg(magneticDeg, declinationDeg) {
  return norm360(magneticDeg + declinationDeg);
}
