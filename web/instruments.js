// Приборы Boeing 737-800 на данных телеметрии b738lab-web.
//
// Отрисовка — SVG + логика пользователя из web/instruments/ (исходники cptinbd.zip:
// pfd.svg, nd.svg, eng-primary.svg, eng-secondary.svg, sys.svg и модули src/*.js,
// собранные tools/build_instruments.py в window.B738Logic). Здесь только адаптер:
// телеметрия сервера (/api/state → tel) превращается в «пакет свойств» p.*, который
// ждут модули пользователя (имена как в их OID-протоколе: dataPitchDeg, gcPfdCaptIndAlt…).
//
// Чего нет в нашей модели — задаём нейтральные/оценочные значения:
//  * EGT — оценка по N1 (CFM56 в JSBSim EGT не считает), см. core/src/sim.cpp;
//  * масло/вибрация двигателей, гидравлика, электрика — константы/пусто (приборы показывают
//    правдоподобный «нормальный» фон, а не реальные расчёты);
//  * FMS/маршрут/VNAV — нет; автопилот и автотяга — собственные (web/autopilot.js,
//    логика портирована из extrinofms), панель MCP — web/mcp.js + index.html;
//    для выбранной ВПП синтезируются ILS (LOC + глиссада 3°) и прямая LNAV.

const num = (v, d = 0) => { const x = Number(v); return Number.isFinite(x) ? x : d; };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const OBJ_IDS = ["pfd", "nd", "prieng", "seceng", "sys"];

/// Положение стабилизатора (ед. 0..17) → «dataElevatorTrim» для схемы органов управления:
/// в логике пользователя оно переводится обратно как trim*8.55 + 8.35.
const stabToTrim = (units) => clamp((units - 8.35) / 8.55, -1, 1);

export class Instruments {
  constructor() {
    this.logic = window.B738Logic || null;
    this.fontChecked = false;
  }

  /// Если в web/instruments/fonts/ лежит DreamAero737.ttf (его не было в архиве пользователя),
  /// подключаем @font-face внутрь каждого SVG-документа — шрифт подхватится автоматически.
  async applyFont() {
    if (this.fontChecked) return;
    this.fontChecked = true;
    let ok = false;
    try { const r = await fetch("instruments/fonts/DreamAero737.ttf"); ok = r.ok; } catch (e) { ok = false; }
    if (!ok) return;
    for (const id of OBJ_IDS) {
      const el = document.getElementById(id);
      const doc = el && el.contentDocument;
      if (!doc || !doc.documentElement || doc.getElementById("b738-font")) continue;
      const st = doc.createElementNS("http://www.w3.org/2000/svg", "style");
      st.setAttribute("id", "b738-font");
      st.textContent = "@font-face{font-family:'DreamAero737';src:url('fonts/DreamAero737.ttf') format('truetype');}";
      doc.documentElement.insertBefore(st, doc.documentElement.firstChild);
    }
  }

  /// Догрузка: модули пользователя цепляют свои обработчики к событию load у <object>.
  /// Если SVG успел загрузиться раньше, чем выполнился logic.js, событие уже прошло —
  /// повторяем его вручную (обработчик переустанавливает ссылки на элементы SVG).
  init() {
    if (!this.logic) return;
    const kick = () => {
      for (const id of OBJ_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const doc = el.contentDocument;
        if (doc && doc.documentElement && doc.documentElement.localName === "svg") {
          el.dispatchEvent(new Event("load"));
        }
      }
    };
    if (document.readyState === "complete") kick();
    else window.addEventListener("load", kick, { once: true });
  }

  /// Собрать «пакет свойств» для приборов из телеметрии и состояния интерфейса.
  packet(t, st = {}) {
    const ias = num(t.ias), tas = num(t.tas), gs = num(t.gs);
    const alt = num(t.alt), agl = Math.max(0, num(t.agl));
    // В телеметрии hdg — истинный курс (JSBSim attitude/psi). Приборы показывают
    // магнитный курс: вычитаем магнитное склонение WMM2025 для текущей позиции,
    // высоты и даты (восточное положительное; для UUEE сейчас ≈ +12.24°,
    // поэтому ВПП 24C: истинный 255.07° → магнитный ≈ 242.84°). Пока app.js не
    // синхронизировал курс в JSBSim, показываем стартовый курс ВПП.
    const trueHdg = st.displayHdgTrue != null ? num(st.displayHdgTrue) : num(t.hdg);
    const magVar = num(st.magVarDeg);
    const hdg = ((trueHdg - magVar) % 360 + 360) % 360;
    const pitch = num(t.pitch), roll = num(t.roll);
    const vsFpm = num(t.vs) * 60;
    const wow = t.wow ? 1 : 0;
    const mach = num(t.mach);
    const stab = num(t.stab);
    const elev = num(t.elev), ail = num(t.ail), rud = num(t.rud);
    const spoiler = clamp(num(t.spoiler), 0, 1);
    const scenario = st.scenario || "runway";
    const c = st.controls || {};
    const brakes = c.brakes ? 1 : 0;
    const paused = st.paused ? 1 : 0;
    const ap = st.ap || null;

    // MCP: значения из реального автопилота (autopilot.js), пока он не инициализирован —
    // правдоподобные величины по сценарию.
    const selAlt = ap ? ap.altitude : (scenario === "cruise" ? 10000 : 5000);
    const selSpd = ap ? ap.cmdIas : (scenario === "runway" ? 150 : 250);
    const selHdg = ap ? ap.heading : Math.round(hdg) % 360;
    const takeoff = scenario === "runway" ? 1 : 0;
    const mode = ap && ap.engsMode && ap.engsMode !== "---" ? ap.engsMode
      : (scenario === "runway" ? "GND" : (scenario === "climb" ? "CLB" : "CRZ"));
    const cmdSpeedText = ap
      ? (ap.coActive ? "." + String(ap.cmdMachPct).padStart(2, "0") : String(Math.round(ap.cmdIas)))
      : String(selSpd);
    // Угол траектории (градусы) для FPV (сам FPV в модели не включён, но поле заполняем).
    const fpa = tas > 20 ? Math.atan2(num(t.vs), tas * 1.68781) * 180 / Math.PI : 0;

    // Топливо: расход в галлонах/ч → тонны/ч (приборы пользователя показывают т/ч: 2.15 и т.п.).
    const ffToTons = (gph) => clamp(num(gph) * 3.028 / 1000, 0, 9.99);

    const p = {
      // ------------------------------ общие для PFD/ND
      dataPitchDeg: pitch,
      dataRollDeg: roll,
      dataMagHeading: hdg,
      dataMagTrack: hdg,
      dataVIndKias: ias,
      dataVIndMias: mach,         // в логике PFD это число показывает MACH ('.' + mias*1000) при mias ≥ 0.40
      dataVTrueKtgs: gs,          // по логике пользователя это ПУТЕВАЯ скорость (GS), kt
      dataVTas: tas,
      dataRadioAltitude: agl,
      gcPfdCaptIndAlt: alt,
      gcPfdFoIndAlt: alt,
      dataVerticalSpeedIndicated: vsFpm,
      dataAlphaDeg: num(t.alpha),
      dataGloadNormal: num(t.g),
      dataGloadSideCockpit: 0,
      dataVPathDeg: fpa,
      dataOnGround: wow,
      dataWindSpeed: 0,
      dataWindMagDir: 0,
      dataInnerMarker: 0, dataMiddleMarker: 0, dataOuterMarker: 0,

      // ------------------------------ PFD (капитан)
      gcPfdCaptFd: ap ? ap.captFd : 0, gcPfdFoFd: ap ? ap.foFd : 0,
      gcPfdFdRoll: ap ? ap.fdRoll : 0, gcPfdFdPitch: ap ? ap.fdPitch : 0,
      mainpanelLEfisBaroSel: 1, mainpanelREfisBaroSel: 1,   // 1 = гПа (HPA)
      gcPfdCaptMtrsActive: 0, gcPfdFoMtrsActive: 0,
      gcPfdCaptStdBaro: 0, gcPfdFoStdBaro: 0,               // 0 = QNH (не STD)
      gcPfdCaptCustBaroIn: 29.92, gcPfdFoCustBaroIn: 29.92, // 29.92 inHg → на экране 1013 HPA
      dataNav1Type: ap ? ap.navType : 0, dataNav1Loc: ap ? ap.navLoc : 0, dataNav1Gs: ap ? ap.navGs : 0, dataNav1ToFromFlag: 0,
      dataNav2Type: ap ? ap.navType : 0, dataNav2Loc: ap ? ap.navLoc : 0, dataNav2Gs: ap ? ap.navGs : 0, dataNav2ToFromFlag: 0,
      dataAdf1Type: 0, dataAdf2Type: 0,
      gcPfdCaptAfdsMode: ap ? ap.afdsModeCapt : "", gcPfdFoAfdsMode: ap ? ap.afdsModeFo : "",
      mainpanelLCourseOled: ap ? ap.courseA : selHdg, mainpanelRCourseOled: ap ? ap.courseB : selHdg,
      gcNdCaptNavId: ap && ap.navAvailable ? ap.navId : "", gcNdCaptNavDme: ap && ap.navAvailable ? ap.navDme : 0,
      gcNdFoNavId: ap && ap.navAvailable ? ap.navId : "", gcNdFoNavDme: ap && ap.navAvailable ? ap.navDme : 0,
      pedestalNav1ActiveOled: ap && ap.navAvailable ? 11030 : 0, pedestalNav2ActiveOled: ap && ap.navAvailable ? 11030 : 0,
      gcPfdCaptFpvActive: 0, gcPfdFoFpvActive: 0,
      gcPfdCaptMinsBaro: 0, gcPfdCaptMinsRadio: 0, mainpanelLEfisMinsSel: 0, gcPfdCaptMinsState: 0,
      gcPfdFoMinsBaro: 0, gcPfdFoMinsRadio: 0, mainpanelREfisMinsSel: 0, gcPfdFoMinsState: 0,
      gcPfdAltDevAlertSysMode: ap ? ap.altDevAlertMode : 0, gcPfdSpeedAlertSysMode: 0, gcPfdIasSpeedTrendVector: 0,
      gcPfdPitchLimit: 0, gcPfdTouchdownAlt: 0,
      mainpanelCmdIasK: ap ? ap.cmdIas : selSpd, mainpanelAltitudeOled: ap ? ap.altitude : selAlt,
      mainpanelVertSpeedOled: ap && ap.pitchState === "VS" ? ap.selVs : 0,
      mainpanelHeadingOled: ap ? ap.heading : selHdg,
      gcPfdCmdIas: cmdSpeedText,
      gcTakeoffV1: takeoff ? 140 : 0, gcTakeoffVR: takeoff ? 145 : 0, gcTakeoffV2: takeoff ? 150 : 0,
      gcSpdRef: 0, gcSpdRef20: 0, gcSpdFlapsUP: 0, gcSpdFlaps1: 0, gcSpdFlaps2: 0,
      gcSpdFlaps5: 0, gcSpdFlaps10: 0, gcSpdFlaps15: 0, gcSpdFlaps25: 0,
      gcPfdAtMode: ap ? ap.atMode : "", gcPfdRollMode: ap ? ap.rollMode : "",
      gcPfdRollArmMode: ap ? ap.rollArmMode : "", gcPfdPitchMode: ap ? ap.pitchMode : "",
      gcPfdPitchArmMode: ap ? ap.pitchArmMode : "",
      gcPfdCwsRActive: ap && ap.cwsRActive ? 1 : 0, gcPfdCwsPActive: ap && ap.cwsPActive ? 1 : 0,
      gcPfdAlphaAngleMax: 14,
      gcPfdPullUp: 0, gcPfdPlatformNotUp: 0,

      // ------------------------------ ND (капитан): режим MAP, полный компас (360°), диапазон 10 NM
      mainpanelLEfisModeSel: 2, mainpanelREfisModeSel: 2,
      mainpanelLEfisZoomSel: 10, mainpanelREfisZoomSel: 10,
      mainpanelLEfisVor1Adf1Sel: 0, mainpanelLEfisVor2Adf2Sel: 0,
      mainpanelREfisVor1Adf1Sel: 0, mainpanelREfisVor2Adf2Sel: 0,
      gcNdCaptCtrActive: 1, gcNdCaptVsdActive: 0, gcNdCaptWxrActive: 0, gcNdCaptStaActive: 0,
      gcNdCaptWptActive: 0, gcNdCaptArptActive: 0, gcNdCaptDataActive: 0, gcNdCaptPosActive: 0,
      gcNdCaptTerrActive: 0,
      gcNdFoCtrActive: 1, gcNdFoVsdActive: 0, gcNdFoWxrActive: 0, gcNdFoStaActive: 0,
      gcNdFoWptActive: 0, gcNdFoArptActive: 0, gcNdFoDataActive: 0, gcNdFoPosActive: 0,
      gcNdFoTerrActive: 0,
      gcNdCaptWpId: "", gcNdCaptWpEta: "", gcNdCaptWpDist: 0, gcNdCaptModeFreqDisagree: 0,
      gcNdCaptVor1MapSta: "", gcNdCaptVor2MapSta: "", gcNdCaptAltRangeArcDist: 0,
      gcNdFoWpId: "", gcNdFoWpEta: "", gcNdFoWpDist: 0, gcNdFoModeFreqDisagree: 0,
      gcNdFoVor1MapSta: "", gcNdFoVor2MapSta: "", gcNdFoAltRangeArcDist: 0,
      gcNdAdf1Dir: 0, gcNdAdf1Dme: 0, gcNdAdf1Id: "", gcNdAdf2Dir: 0, gcNdAdf2Dme: 0, gcNdAdf2Id: "",
      gcNdVor1Dir: 0, gcNdVor2Dir: 0, pedestalWxRadarSel: 0, pedestalWxRadarTiltRes: 0,
      gcNdLegPoints: "", gcNdWptPoints: "", gcNdArptPoints: "", gcNdFixPoints: "", gcNdStaPoints: "",
      gcNdLegPaths: "", gcNdArptDep: "", gcNdArptArr: "",

      // ------------------------------ ВЕРХНИЙ ДИСПЛЕЙ ДВИГАТЕЛЕЙ (eng-primary)
      dataEng1N1Percent: num(t.n1_0), dataEng2N1Percent: num(t.n1_1),
      dataEng1N2Percent: num(t.n2_0), dataEng2N2Percent: num(t.n2_1),
      dataEng1Egt: Math.round(num(t.egt_0)), dataEng2Egt: Math.round(num(t.egt_1)),
      gcEng1FuelFlow: ffToTons(t.ff_0), gcEng2FuelFlow: ffToTons(t.ff_1),
      dataFuelWeightL: num(t.fuelL), dataFuelWeightC: num(t.fuelC), dataFuelWeightR: num(t.fuelR),
      dataTatC: num(t.tatC), cduN1SelTemp: "",
      dataPaused: paused,
      dataLIdleCutoff: 0, dataRIdleCutoff: 0, pedestalEng1DischSel: 0, pedestalEng2DischSel: 0,
      gcEngsMode: mode,
      overheadEngAIceLSw: 0, overheadEngAIceRSw: 0,
      gcEng1N1Trend: undefined, gcEng2N1Trend: undefined,   // командного N1 (автотяги) нет
      gcEng1Rev: 0, gcEng2Rev: 0,
      gcEng1StartValOpen: 0, gcEng2StartValOpen: 0,
      gcEng1OilFilterByps: 0, gcEng2OilFilterByps: 0,
      gcEng1LowOilPress: 0, gcEng2LowOilPress: 0,
      gcEngsN1Calculated: ap ? ap.cduN1Calculated : 0,
      gcFuelLLow: 0, gcFuelLImbal: 0, gcFuelRLow: 0, gcFuelRImbal: 0, gcFuelConfig: 0,

      // ------------------------------ НИЖНИЙ ДИСПЛЕЙ ДВИГАТЕЛЕЙ (eng-secondary):
      // масло/вибрация в модели не считаются — пустые поля, шкалы показывают фон.
      dataEng1OilPress: "", dataEng2OilPress: "",
      dataEng1OilTemp: "", dataEng2OilTemp: "",
      gcEng1OilPressOrng: 0, gcEng2OilPressOrng: 0,
      gcEng1Vib: 0, gcEng2Vib: 0,

      // ------------------------------ ОРГАНЫ УПРАВЛЕНИЯ (sys)
      dataHydQuantityA: 1, dataHydQuantityB: 1, dataHydPressA: 3000, dataHydPressB: 3000,
      gcSysFlightControlElevator: elev,
      dataFlightControlElevator: elev, dataFlightControlfAileron: ail, dataFlightControlRudder: rud,
      dataDefsSplrL: spoiler * 33, dataDefsSplrR: spoiler * 33,
      dataBrakesLeft: brakes, dataBrakesRight: brakes,
      mainpanelDisengageBtn: 0,
      yokesRudderHwPos: num(c.yaw), yokesElevatorHwPos: num(c.pitch), yokesAileronHwPos: num(c.roll),
      brakesCaptLeftHwPress: brakes, brakesCaptRightHwPress: brakes,
      brakesFOLeftHwPress: 0, brakesFORightHwPress: 0,
      yokesTillerCapitanHwPos: 0, yokesTillerFOHwPos: 0,
      dataElevatorTrim: stabToTrim(stab),
      datarefNoseWheelSteering: 0,
    };
    return p;
  }

  /// Только PFD (страница «Полёт»): SVG капитана pfd.svg.
  renderPfd(t, st) {
    const L = this.logic;
    if (!L || !t) return;
    if (!this.fontChecked) this.applyFont();
    try { L.pfd(this.packet(t, st), true); } catch (e) { /* SVG ещё не готов */ }
  }

  /// Отрисовать приборы вкладки «Приборы 737» по телеметрии tel и состоянию st.
  render(t, st) {
    const L = this.logic;
    if (!L || !t) return;
    if (!this.fontChecked) this.applyFont();
    const p = this.packet(t, st);
    // Каждый прибор — независимо: если один SVG ещё не догрузился, остальные рисуются.
    // PFD сюда не входит: он живёт на странице «Полёт» (см. renderPfd).
    try { L.nd(p, true); } catch (e) {}
    try { L.eng(p, false); } catch (e) {}
    try { L.seceng(p); } catch (e) {}
    try { L.sys(p); } catch (e) {}
  }
}
