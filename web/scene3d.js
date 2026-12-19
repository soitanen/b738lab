// 3D-вид на three.js (r160, локальная копия в vendor/): самолёт 737-800
// из примитивов, ВПП с разметкой, аэродром, земля. Камера от третьего лица
// следует за самолётом; мышью — обзор, колесо — приближение.
import * as THREE from "./vendor/three.module.min.js";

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
  // носовая стойка
  gear.add(leg(0, -13.0, cy - 2.0));
  gear.add(wheel(-0.35, -13.0, 0.5));
  gear.add(wheel(0.35, -13.0, 0.5));
  // основные стойки
  for (const sx of [-1, 1]) {
    gear.add(leg(sx * 3.4, 3.0, cy - 2.0));
    gear.add(wheel(sx * 3.4 - 0.4, 3.0, 0.55));
    gear.add(wheel(sx * 3.4 + 0.4, 3.0, 0.55));
  }
  g.add(gear);

  return { group: g, gear };
}

function buildRunway() {
  const grp = new THREE.Group();
  const L = 3000, W = 45, y = 0.05;

  const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(L, W),
    new THREE.MeshLambertMaterial({ color: 0x2f3338 }));
  asphalt.rotation.x = -Math.PI / 2;
  asphalt.position.y = y;
  grp.add(asphalt);

  const white = new THREE.MeshBasicMaterial({ color: 0xdfe3e8 });

  // осевая прерывистая
  for (let x = -L / 2 + 30; x <= L / 2 - 30; x += 60) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(30, 0.9), white);
    d.rotation.x = -Math.PI / 2;
    d.position.set(x, y + 0.02, 0);
    grp.add(d);
  }
  // «пороги» (полосы у торцов)
  for (const end of [-1, 1]) {
    for (const z of [-18, -14, -10, -6, 6, 10, 14, 18]) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(30, 1.8), white);
      s.rotation.x = -Math.PI / 2;
      s.position.set(end * (L / 2 - 25), y + 0.02, z);
      grp.add(s);
    }
  }
  // боковые огни-«точки» вдоль ВПП (для ощущения скорости)
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xffe08a });
  for (let x = -L / 2; x <= L / 2; x += 100) {
    for (const z of [-W / 2 - 1.5, W / 2 + 1.5]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 1.2), lightMat);
      m.position.set(x, y + 0.2, z);
      grp.add(m);
    }
  }
  return grp;
}

function buildAirport() {
  const grp = new THREE.Group();
  const wall = new THREE.MeshLambertMaterial({ color: 0x8d99a6 });
  const roof = new THREE.MeshLambertMaterial({ color: 0x5a6673 });
  const glass = new THREE.MeshLambertMaterial({ color: 0x2b3f55 });

  // терминал
  const term = new THREE.Mesh(new THREE.BoxGeometry(180, 14, 26), wall);
  term.position.set(0, 7, 80);
  grp.add(term);
  const termRoof = new THREE.Mesh(new THREE.BoxGeometry(184, 1.2, 30), roof);
  termRoof.position.set(0, 14.6, 80);
  grp.add(termRoof);
  const termGlass = new THREE.Mesh(new THREE.BoxGeometry(170, 4, 0.3), glass);
  termGlass.position.set(0, 8, 66.8);
  grp.add(termGlass);

  // диспетчерская вышка
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.0, 34, 12), wall);
  tower.position.set(-160, 17, 95);
  grp.add(tower);
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 5.0, 6, 12), glass);
  cab.position.set(-160, 37, 95);
  grp.add(cab);
  const cabRoof = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 0.8, 12), roof);
  cabRoof.position.set(-160, 40.4, 95);
  grp.add(cabRoof);

  // ангары
  for (let i = 0; i < 5; i++) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(46, 11, 24), wall);
    h.position.set(-360 + i * 70, 5.5, -95);
    grp.add(h);
    const hr = new THREE.Mesh(new THREE.BoxGeometry(48, 1, 26), roof);
    hr.position.set(-360 + i * 70, 11.5, -95);
    grp.add(hr);
  }
  return grp;
}

export class Scene3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x86b6e6);
    this.scene.fog = new THREE.Fog(0x9dc3ea, 900, 9000);

    this.camera = new THREE.PerspectiveCamera(50, 1, 0.5, 30000);

    this.scene.add(new THREE.HemisphereLight(0xd6e8ff, 0x4a6b3a, 1.25));
    const sun = new THREE.DirectionalLight(0xffffff, 1.7);
    sun.position.set(300, 500, 200);
    this.scene.add(sun);

    // земля
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000),
      new THREE.MeshLambertMaterial({ color: 0x4d6b3f }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    this.scene.add(ground);

    this.runway = buildRunway();
    this.scene.add(this.runway);
    this.scene.add(buildAirport());

    const ac = buildAircraft();
    this.aircraft = ac.group;
    this.aircraft.rotation.order = "YXZ";
    this.gear = ac.gear;
    this.scene.add(this.aircraft);

    // состояние
    this.pos = new THREE.Vector3(-1400, 0, 0);
    this.heading = 90;
    this.orbitYaw = 0;
    this.orbitPitch = 0.24;
    this.dist = 62;
    this.camPos = new THREE.Vector3(-1400, 20, 60);
    this.camLook = new THREE.Vector3(-1400, 4, 0);
    this.lastT = performance.now();
    this.lastRenderT = performance.now();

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
      this.orbitPitch = Math.max(-0.15, Math.min(1.25, this.orbitPitch + dy * 0.005));
    });
    canvas.addEventListener("pointerup", (e) => {
      dragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) { /* ok */ }
    });
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.dist = Math.max(18, Math.min(600, this.dist * Math.exp(e.deltaY * 0.001)));
    }, { passive: false });

    this.resize();
  }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  update(tel) {
    const now = performance.now();
    let dt = (now - this.lastT) / 1000;
    this.lastT = now;
    if (dt > 0.5) dt = 0.5;

    const h = (tel.hdg || 0) * Math.PI / 180;
    const v = (tel.gs || 0) * 0.514444;                 // kt -> m/s
    this.pos.x += Math.sin(h) * v * dt;
    this.pos.z += -Math.cos(h) * v * dt;
    this.pos.y = Math.max(0, (tel.agl || 0) * 0.3048);

    this.heading = tel.hdg || 0;
    this.aircraft.position.copy(this.pos);
    this.aircraft.rotation.set(
      (tel.pitch || 0) * Math.PI / 180,
      -h,
      -(tel.roll || 0) * Math.PI / 180);

    const gearPos = Number(tel.gear || 0);
    this.gear.visible = gearPos > 0.02;
  }

  render() {
    // сглаживание камеры не зависит от частоты кадров
    const now = performance.now();
    let dt = (now - this.lastRenderT) / 1000;
    this.lastRenderT = now;
    if (!(dt > 0) || dt > 0.25) dt = 1 / 60;
    const k = 1 - Math.exp(-dt * 14);
    const kLook = 1 - Math.exp(-dt * 20);

    const h = this.heading * Math.PI / 180;
    const fwd = new THREE.Vector3(Math.sin(h), 0, -Math.cos(h));
    const right = new THREE.Vector3(Math.cos(h), 0, Math.sin(h));
    const cp = Math.cos(this.orbitPitch), sp = Math.sin(this.orbitPitch);
    const wantPos = this.pos.clone()
      .addScaledVector(fwd, -this.dist * cp * Math.cos(this.orbitYaw))
      .addScaledVector(right, this.dist * cp * Math.sin(this.orbitYaw))
      .add(new THREE.Vector3(0, this.dist * sp + 2, 0));
    const wantLook = this.pos.clone().add(new THREE.Vector3(0, 4, 0));

    this.camPos.lerp(wantPos, k);
    this.camLook.lerp(wantLook, kLook);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.renderer.render(this.scene, this.camera);
  }
}
