// Панель Mode Control Panel (MCP) Boeing 737-800: привязка DOM к Autopilot.
// Разметка панели — в index.html (#mcp), логика — в autopilot.js.

const $ = (id) => document.getElementById(id);

function fmtVs(v) {
  const n = Math.round(Number(v) || 0);
  return (n >= 0 ? '+' : '-') + String(Math.abs(n)).padStart(4, '0');
}

export class McpPanel {
  constructor(ap) {
    this.ap = ap;
    this.els = {
      fma: $("mcp-fma"), summary: $("mcp-summary"), nav: $("mcp-nav"), cfg: $("mcp-cfg"),
      apWarn: $("mcp-ap-warn"), atWarn: $("mcp-at-warn"),
      courseA: $("mcp-course-a"), courseB: $("mcp-course-b"),
      heading: $("mcp-heading"), altitude: $("mcp-altitude"),
      speed: $("mcp-speed"), vs: $("mcp-vs"),
      fdA: $("mcp-fd-a"), fdB: $("mcp-fd-b"), atArm: $("mcp-at-arm"),
      bank: $("mcp-bank"), disengage: $("mcp-disengage"),
      maA: $("mcp-ma-a"), maB: $("mcp-ma-b"),
    };
    this.leds = {};
    document.querySelectorAll("#mcp [data-led]").forEach((el) => { this.leds[el.dataset.led] = el; });
    this.btns = {};
    document.querySelectorAll("#mcp [data-mcp]").forEach((el) => { this.btns[el.dataset.mcp] = el; });
    this.editing = null;
    this.drag = null;
    this._lastOut = null;
    this._bind();
    this.sync();
  }

  _bind() {
    const ap = this.ap;

    // ---- кнопки режимов
    for (const [name, btn] of Object.entries(this.btns)) {
      if (btn.dataset.press) {
        // TO/GA срабатывает по нажатию (McpBtnR в extrinofms)
        let downAt = 0;
        btn.addEventListener("pointerdown", (e) => {
          if (e.button != null && e.button !== 0) return;
          downAt = performance.now();
          ap.press(btn.dataset.press);
          btn.classList.add("pressed");
        });
        btn.addEventListener("pointerup", () => btn.classList.remove("pressed"));
        btn.addEventListener("pointerleave", () => btn.classList.remove("pressed"));
        btn.addEventListener("click", (e) => {
          if (e.detail === 0) ap.press(btn.dataset.press);          // клавиатура
          else if (performance.now() - downAt > 500) ap.press(btn.dataset.press);
        });
      } else {
        btn.addEventListener("click", () => { btn.blur(); ap.press(name); });
      }
    }

    // ---- переключатели
    const toggleSwitch = (el, getter, setter) => {
      el.addEventListener("click", () => { el.blur(); setter(!getter()); this.sync(); });
    };
    toggleSwitch(this.els.fdA, () => ap.fdA, (v) => ap.setSwitch("fdA", v));
    toggleSwitch(this.els.fdB, () => ap.fdB, (v) => ap.setSwitch("fdB", v));
    toggleSwitch(this.els.atArm, () => ap.atArmSwitch, (v) => ap.setSwitch("atArm", v));
    this.els.disengage.addEventListener("click", () => {
      this.els.disengage.blur();
      const down = !ap.disengageBarDown;
      ap.setSwitch("disengage", down);
      if (down) ap.requestDisengage();
      this.sync();
    });

    // ---- предел крена 10/15/20/25/30
    const banks = [10, 15, 20, 25, 30];
    this.els.bank.addEventListener("click", () => {
      this.els.bank.blur();
      const i = banks.indexOf(ap.mcp.bankLimit);
      ap.mcp.bankLimit = banks[(i + 1) % banks.length];
      this.sync();
    });
    this.els.bank.addEventListener("wheel", (e) => {
      e.preventDefault();
      ap.adjustKnob("bank", e.deltaY < 0 ? 1 : -1, false);
      this.sync();
    }, { passive: false });

    // ---- сброс предупреждений
    this.els.apWarn.addEventListener("click", () => { ap.press("apReset"); this.sync(); });
    this.els.atWarn.addEventListener("click", () => { ap.press("atReset"); this.sync(); });

    // ---- редактируемые окна
    const winMap = { courseA: this.els.courseA, courseB: this.els.courseB, heading: this.els.heading,
      altitude: this.els.altitude, speed: this.els.speed, vs: this.els.vs };
    for (const [name, el] of Object.entries(winMap)) {
      el.addEventListener("focus", () => { this.editing = { name, el, before: el.value }; el.select(); });
      el.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") { e.preventDefault(); el.blur(); }
        else if (e.key === "Escape") { e.preventDefault(); el.value = this.editing ? this.editing.before : el.value; this._cancelEdit = true; el.blur(); }
      });
      el.addEventListener("blur", () => {
        const ed = this.editing && this.editing.name === name ? this.editing : null;
        this.editing = null;
        if (ed && !this._cancelEdit) this._commitWindow(name, el.value);
        this._cancelEdit = false;
        this.sync(true);      // принудительно вернуть в окно актуальное значение АП
      });
    }

    // ---- ручки-крутилки и колёсико V/S
    document.querySelectorAll("#mcp [data-knob]").forEach((el) => this._bindKnob(el));

    // ---- колесо мыши над окнами / кнопками не должно прокручивать страницу
    for (const el of Object.values(winMap)) el.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });
  }

  _bindKnob(el) {
    const ap = this.ap;
    const name = el.dataset.knob;
    const pxPerStep = { courseA: 6, courseB: 6, heading: 6, altitude: 14, speed: 8, vs: 6, bank: 10 }[name] || 8;
    el.addEventListener("pointerdown", (e) => {
      if (e.button != null && e.button !== 0) return;
      e.preventDefault();
      el.classList.add("active");
      el.setPointerCapture && el.setPointerCapture(e.pointerId);
      this.drag = { name, el, x: e.clientX, y: e.clientY, last: 0, px: pxPerStep };
    });
    el.addEventListener("pointermove", (e) => {
      const d = this.drag;
      if (!d || d.el !== el) return;
      const dy = (d.y - e.clientY) + (e.clientX - d.x) * 0.35;
      const steps = Math.trunc(dy / d.px);
      while (d.last < steps) { ap.adjustKnob(name, 1, e.shiftKey); d.last++; }
      while (d.last > steps) { ap.adjustKnob(name, -1, e.shiftKey); d.last--; }
      this.sync();
    });
    const end = (e) => {
      const d = this.drag;
      if (!d || d.el !== el) return;
      el.classList.remove("active");
      try { el.releasePointerCapture && el.releasePointerCapture(e.pointerId); } catch (_) {}
      this.drag = null;
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("lostpointercapture", () => { el.classList.remove("active"); if (this.drag && this.drag.el === el) this.drag = null; });
    el.addEventListener("wheel", (e) => {
      e.preventDefault();
      ap.adjustKnob(name, e.deltaY < 0 ? 1 : -1, e.shiftKey);
      this.sync();
    }, { passive: false });
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener("dblclick", (e) => {
      // двойной клик по колёсику V/S возвращает +0000 (удобно)
      if (name === "vs") { ap.setVsSelector(0); this.sync(); }
    });
  }

  _commitWindow(name, raw) {
    const ap = this.ap, m = ap.mcp;
    const txt = String(raw == null ? "" : raw).replace(",", ".").replace(/\s+/g, "");
    if (txt === "") return;
    if (name === "speed") {
      if (m.coActive) {
        // MACH: ".78" или "0.78" или "78"
        const v = parseFloat(txt);
        if (!Number.isFinite(v)) return;
        const pct = txt.includes(".") ? Math.round(v * 100) : Math.round(v);
        ap.setKnobValue("speed", pct);
      } else {
        const v = parseFloat(txt);
        if (Number.isFinite(v)) ap.setKnobValue("speed", Math.round(v));
      }
      return;
    }
    const v = parseFloat(txt);
    if (!Number.isFinite(v)) return;
    if (name === "vs") {
      if (ap.pitchState === "VS" || ap.vsArmState) ap.setVsSelector(v);
      return;
    }
    ap.setKnobValue(name, v);
  }

  // Обновить панель по текущему состоянию Autopilot (вызывается после каждого такта).
  sync(forceWin) {
    const ap = this.ap, m = ap.mcp, out = ap.out;
    const E = this.els;

    // ---- окна
    const setWin = (el, value) => { if (forceWin || document.activeElement !== el) el.value = value; };
    setWin(E.courseA, String(m.courseA).padStart(3, "0"));
    setWin(E.courseB, String(m.courseB).padStart(3, "0"));
    setWin(E.heading, String(m.heading).padStart(3, "0"));
    setWin(E.altitude, String(Math.round(m.altitude)).padStart(5, "0"));
    let speedText;
    if (ap.pitchState === "GA") speedText = "";
    else if (m.coActive) speedText = "." + String(m.cmdMachPct).padStart(2, "0");
    else speedText = String(Math.round(m.cmdIas));
    setWin(E.speed, speedText);
    const vsActive = ap.pitchState === "VS";
    setWin(E.vs, vsActive ? fmtVs(m.selVs) : "");
    E.vs.classList.toggle("dim", !vsActive);

    // ---- поворот крутилок
    const rot = (name, deg) => {
      const k = document.querySelector(`#mcp [data-knob="${name}"]`);
      if (k) k.style.setProperty("--rot", deg.toFixed(1) + "deg");
    };
    rot("courseA", m.courseA); rot("courseB", m.courseB); rot("heading", m.heading);
    rot("altitude", ((m.altitude / 1000) % 10) * 36);
    rot("speed", m.coActive ? ((m.cmdMachPct - 60) / 22) * 270 - 135 : ((m.cmdIas - 100) / 240) * 270 - 135);
    rot("vs", (Math.max(-6000, Math.min(6000, m.selVs)) / 6000) * 240);
    const wheel = document.querySelector('#mcp [data-knob="vs"]');
    if (wheel) wheel.classList.toggle("off", !(vsActive || ap.vsArmState));

    // ---- переключатели
    const sw = (el, on, txtOn, txtOff) => {
      el.classList.toggle("on", !!on);
      const t = el.querySelector(".sw-txt");
      if (t) t.textContent = on ? (txtOn || "ON") : (txtOff || "OFF");
    };
    sw(E.fdA, ap.fdA); sw(E.fdB, ap.fdB); sw(E.atArm, ap.atArmSwitch);
    (out ? out.led : null) && Object.keys(this.leds).forEach((k) => {
      const el = this.leds[k];
      const btn = el.closest(".mcp-btn");
      if (btn) btn.classList.toggle("on", !!(out.led && out.led[k]));
    });
    E.bank.textContent = "КРЕН " + m.bankLimit + "°";
    E.disengage.classList.toggle("down", ap.disengageBarDown);
    E.disengage.textContent = ap.disengageBarDown ? "DISENGAGE ▼" : "DISENGAGE";
    E.maA.classList.toggle("on", !!(out && out.led.lMa));
    E.maB.classList.toggle("on", !!(out && out.led.rMa));

    // ---- FMA в шапке панели
    const fmaHtml = [];
    if (out) {
      const atCls = (out.atMode === "ARM") ? "fma-at-arm" : (out.atMode ? "fma-at-active" : "");
      if (out.atMode) fmaHtml.push(`<span class="${atCls}">${out.atMode}</span>`);
      if (out.rollMode) fmaHtml.push(`<span class="fma-active">${out.rollMode}</span>`);
      if (out.rollArmMode) fmaHtml.push(`<span class="fma-armed">${out.rollArmMode}</span>`);
      if (out.pitchMode) fmaHtml.push(`<span class="fma-active">${out.pitchMode}</span>`);
      if (out.pitchArmMode) fmaHtml.push(`<span class="fma-armed">${out.pitchArmMode}</span>`);
      if (out.afdsModeCapt && out.afdsModeCapt !== "FD") fmaHtml.push(`<span class="fma-active">${out.afdsModeCapt}</span>`);
      else if (out.cwsRActive || out.cwsPActive) fmaHtml.push(`<span class="fma-active">${out.cwsRActive && out.cwsPActive ? "CWS R P" : (out.cwsRActive ? "CWS R" : "CWS P")}</span>`);
    }
    if (E.fma.innerHTML !== fmaHtml.join('<span class="fma-sep">·</span>')) {
      E.fma.innerHTML = fmaHtml.join('<span class="fma-sep">·</span>');
    }
    E.summary.textContent = out ? out.summary : "";

    // ---- навигационный источник
    if (out && out.navAvailable) {
      E.nav.textContent = "ILS " + out.navRwy + " · DME " + Number(out.navDme || 0).toFixed(1) + " NM";
    } else {
      E.nav.textContent = "NAV: выберите ВПП";
    }

    // ---- источник коэффициентов (web/autopilot.txt)
    if (E.cfg) {
      const ci = ap.configInfo || {};
      if (ci.loaded) {
        const nWarn = (ci.errors ? ci.errors.length : 0) + (ci.unknown ? ci.unknown.length : 0);
        const src = ci.source || "web/autopilot.txt";
        E.cfg.textContent = "Конфиг: " + src + (nWarn ? ` (${ci.applied}/${ci.total}, предупреждений: ${nWarn})` : ` (${ci.applied}/${ci.total})`);
        E.cfg.classList.toggle("warn", nWarn > 0);
        const details = ["Загружено параметров: " + ci.applied + " из " + ci.total];
        if (ci.unknown && ci.unknown.length) details.push("Неизвестные ключи: " + ci.unknown.join(", "));
        if (ci.errors && ci.errors.length) details.push("Ошибки: " + ci.errors.join("; "));
        details.push("Файл правится вручную; изменения подхватываются после обновления страницы.");
        E.cfg.title = details.join("\n");
      } else if (ci.error) {
        E.cfg.textContent = "Конфиг: web/autopilot.txt не загружен — встроенные значения";
        E.cfg.classList.add("warn");
        E.cfg.title = "Не удалось загрузить web/autopilot.txt: " + ci.error + "\nИспользуются встроенные коэффициенты.";
      } else {
        E.cfg.textContent = "Конфиг: встроенные значения";
        E.cfg.classList.remove("warn");
        E.cfg.title = "web/autopilot.txt ещё не загружен";
      }
    }

    // ---- предупреждения
    E.apWarn.classList.toggle("hidden", !ap.apPRstRedBlinking);
    E.atWarn.classList.toggle("hidden", !ap.atPRstRedBlinking);
  }
}
