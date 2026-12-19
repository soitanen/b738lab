// Линейный график QTG: xs (время, с) → ys (значение свойства).
// Порт qml/TracePlot.qml.

export class Chart {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.w = 0; this.h = 0;
    this.xs = []; this.ys = []; this.label = "";
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w; this.h = h;
    this.draw();
  }

  setData(xs, ys, label) {
    this.xs = xs || [];
    this.ys = ys || [];
    this.label = label || "";
    this.draw();
  }

  draw() {
    const ctx = this.ctx, W = this.w, H = this.h;
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);
    if (W < 80 || H < 80) return;

    const xs = this.xs, ys = this.ys;
    if (xs.length < 2 || ys.length < 2) {
      ctx.fillStyle = "#55677a";
      ctx.font = "13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Выберите тест и нажмите «Прогнать»", W / 2, H / 2);
      return;
    }

    const L = 64, R = 14, T = 24, B = 28;
    const x0 = L, x1 = W - R, y0 = T, y1 = H - B;

    const xmin = xs[0], xmax = xs[xs.length - 1];
    let ymin = Infinity, ymax = -Infinity;
    for (let i = 0; i < ys.length; ++i) {
      const v = Number(ys[i]);
      if (v < ymin) ymin = v;
      if (v > ymax) ymax = v;
    }
    if (ymax - ymin < 1e-9) ymax = ymin + 1;
    const pad = (ymax - ymin) * 0.06;
    ymin -= pad; ymax += pad;
    const xspan = (xmax - xmin) < 1e-9 ? 1 : (xmax - xmin);

    ctx.strokeStyle = "#1b2836";
    ctx.lineWidth = 1;
    ctx.font = "11px sans-serif";
    ctx.fillStyle = "#6f8598";
    ctx.textBaseline = "middle";
    ctx.textAlign = "right";
    for (let g = 0; g <= 4; ++g) {
      const gy = y0 + (y1 - y0) * g / 4;
      const gv = ymax - (ymax - ymin) * g / 4;
      ctx.beginPath();
      ctx.moveTo(x0, gy);
      ctx.lineTo(x1, gy);
      ctx.stroke();
      ctx.fillText(gv.toFixed(2), x0 - 6, gy);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(Number(xmin).toFixed(1) + " с", x0 + 22, y1 + 6);
    ctx.fillText(Number(xmax).toFixed(1) + " с", x1 - 22, y1 + 6);

    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = "#8ea3b8";
    ctx.fillText(this.label, x0, y0 - 4);

    ctx.strokeStyle = "#f0b400";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k < ys.length; ++k) {
      const px = x0 + (Number(xs[k]) - xmin) / xspan * (x1 - x0);
      const py = y1 - (Number(ys[k]) - ymin) / (ymax - ymin) * (y1 - y0);
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.strokeStyle = "#2b3c4f";
    ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  }
}
