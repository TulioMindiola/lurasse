// Héroe 3D: los tres frascos de Lurasse brotan de sus raíces, girando, y siguen al mouse.
// Geometría y etiquetas salen de tools/bottles3d.py (fotos de su carrusel de rutina). Sin WebGL queda la foto del kit.
import * as THREE from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

const root = document.documentElement;
const stage = document.querySelector('.hero__stage');
const canvas = stage && stage.querySelector('.hero__gl');
const svg = stage && stage.querySelector('.hero__roots');
const hint = stage && stage.querySelector('.hero__hint');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;
const fail = () => root.classList.remove('gl');

// orden de izquierda a derecha y cómo se paran
const LAYOUT = [
  { key: 'shampoo', x: -0.31, z: -0.16, rot: 0.5, order: 1 },
  { key: 'tratamiento', x: 0.0, z: 0.16, rot: 0.06, order: 0 },
  { key: 'termoprotector', x: 0.33, z: -0.04, rot: -0.42, order: 2 },
];
const GROUP_W = 0.96;

const easeOutCubic = (p) => 1 - Math.pow(1 - p, 3);
const easeOutQuart = (p) => 1 - Math.pow(1 - p, 4);
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const clamp01 = (v) => Math.min(1, Math.max(0, v));

function latheGeometry(rings, seg) {
  // rings: [y, r, v] de abajo hacia arriba; la textura tiene el frente en u = 0.5
  const n = rings.length, cols = seg + 1;
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i < n; i++) {
    const [y, r, v] = rings[i];
    const a = rings[Math.max(0, i - 3)], b = rings[Math.min(n - 1, i + 3)];   // pendiente suave: sin bandas
    const dy = b[0] - a[0] || 1e-4, dr = b[1] - a[1];
    let nr = 1, ny = -dr / dy; const l = Math.hypot(nr, ny); nr /= l; ny /= l;
    for (let j = 0; j <= seg; j++) {
      const phi = Math.PI + (j / seg) * TAU, s = Math.sin(phi), c = Math.cos(phi);
      pos.push(r * s, y, r * c); nor.push(nr * s, ny, nr * c); uv.push(j / seg, v);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1;
    idx.push(a, b, d, a, d, c);
  }
  // tapas: arriba (negra) y abajo
  for (const [ri, up] of [[n - 1, 1], [0, -1]]) {
    const [y, r, v] = rings[ri];
    const centre = pos.length / 3;
    pos.push(0, y, 0); nor.push(0, up, 0); uv.push(0.5, up > 0 ? Math.max(0, v - 0.004) : Math.min(1, v + 0.004));
    const start = pos.length / 3;
    for (let j = 0; j <= seg; j++) {
      const phi = Math.PI + (j / seg) * TAU;
      pos.push(r * Math.sin(phi), y, r * Math.cos(phi)); nor.push(0, up, 0); uv.push(j / seg, up > 0 ? Math.max(0, v - 0.004) : Math.min(1, v + 0.004));
    }
    for (let j = 0; j < seg; j++) up > 0 ? idx.push(centre, start + j, start + j + 1) : idx.push(centre, start + j + 1, start + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(52,20,27,0.55)'); g.addColorStop(0.55, 'rgba(52,20,27,0.18)'); g.addColorStop(1, 'rgba(52,20,27,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- raíces (SVG): trazos de un solo grosor, como la «L» de su logo ----------
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
function smooth(pts) {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const e = pts[pts.length - 1];
  return d + ` L${e[0].toFixed(1)} ${e[1].toFixed(1)}`;
}
function buildRoots(bases, depth, scalePx) {
  const NS = 'http://www.w3.org/2000/svg';
  svg.textContent = '';
  const groups = [];
  bases.forEach((b, k) => {
    const rnd = rng(97 + k * 131);
    const g = document.createElementNS(NS, 'g');
    const list = [];
    const w = b.r, n = 13;
    for (let m = 0; m < n; m++) {
      const f = m / (n - 1) - 0.5;                       // -0.5 .. 0.5 a lo ancho de la base
      let x = f * w * 1.5 + (rnd() - 0.5) * w * 0.1, y = 3;
      let a = f * 1.5 + (rnd() - 0.5) * 0.3;              // abanico: los de los lados se abren más
      const len = depth * (0.5 + rnd() * 0.5) * (1 - Math.abs(f) * 0.45);
      const segs = 6, pts = [[x, y]];
      const forks = [];
      for (let q = 0; q < segs; q++) {
        a += (rnd() - 0.5) * 0.5; a *= 0.86;              // ondula y la gravedad lo endereza
        const l = len / segs;
        x += Math.sin(a) * l; y += Math.cos(a) * l;
        pts.push([x, y]);
        if (q > 0 && q < segs - 2 && rnd() < 0.45) forks.push([x, y, a, q / segs]);
      }
      const startT = Math.abs(f) * 0.5 + rnd() * 0.12;
      list.push({ d: smooth(pts), w: (1.9 - Math.abs(f) * 1.1) * Math.min(1.15, scalePx), start: startT, dur: 1.05 + rnd() * 0.35 });
      forks.forEach(([fx, fy, fa, ft]) => {
        const side = rnd() < 0.5 ? -1 : 1, l = (10 + rnd() * 22) * scalePx;
        const a2 = fa + side * (0.7 + rnd() * 0.5);
        const p2 = [[fx, fy], [fx + Math.sin(a2) * l * 0.5, fy + Math.cos(a2) * l * 0.5], [fx + Math.sin(a2 * 0.8) * l, fy + Math.cos(a2 * 0.8) * l]];
        list.push({ d: smooth(p2), w: 0.9 * Math.min(1.15, scalePx), start: startT + ft * 1.1, dur: 0.45 });
      });
    }
    list.forEach((p) => {
      const el = document.createElementNS(NS, 'path');
      el.setAttribute('d', p.d); el.setAttribute('pathLength', '1'); el.setAttribute('stroke-width', p.w.toFixed(2));
      p.el = el; g.appendChild(el);
    });
    svg.appendChild(g);
    groups.push({ g, list });
  });
  return groups;
}
function drawRoots(groups, t0) {
  groups.forEach((grp, k) => grp.list.forEach((p) => {
    p.el.style.strokeDasharray = '1';
    if (t0 == null) { p.el.style.strokeDashoffset = '0'; return; }
    p.el.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
      duration: p.dur * 1000, delay: (t0 + k * 0.14 + p.start) * 1000, easing: 'cubic-bezier(.3,.6,.2,1)', fill: 'both',
    });
  }));
}

async function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.72;
  const key = new THREE.DirectionalLight(0xffffff, 1.9); key.position.set(-3, 3.2, 3.6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffe8ef, 1.7); rim.position.set(3.2, 1.6, -2.6); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 50);

  const data = await (await fetch('assets/3d/bottles.json')).json();
  const loader = new THREE.TextureLoader();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const group = new THREE.Group(); scene.add(group);
  const shadowMap = shadowTexture();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const bottles = await Promise.all(LAYOUT.map(async (L) => {
    const d = data[L.key];
    const map = await loader.loadAsync(d.tex);
    map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.anisotropy = Math.min(8, maxAniso);
    const mat = new THREE.MeshPhysicalMaterial({ map, roughness: 0.4, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.16, clippingPlanes: [ground] });
    const holder = new THREE.Group();          // posición en el piso
    const spinner = new THREE.Group();         // giro y salto
    holder.add(spinner);
    const body = new THREE.Mesh(latheGeometry(d.rings, 112), mat);
    spinner.add(body);
    if (d.head) {
      const shape = new THREE.Shape(d.head.map(([x, y]) => new THREE.Vector2(x, y)));
      const hg = new THREE.ExtrudeGeometry(shape, { depth: d.headDepth, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 3, curveSegments: 1 });
      hg.translate(0, 0, -d.headDepth / 2);
      const hm = new THREE.MeshPhysicalMaterial({ color: 0x151214, roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.2, clippingPlanes: [ground] });
      spinner.add(new THREE.Mesh(hg, hm));
    }
    const rMax = Math.max(...d.rings.map((r) => r[1]));
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(rMax * 3.4, rMax * 0.62), new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }));
    sh.position.set(0, 0.004, rMax * 0.2); sh.renderOrder = -1; holder.add(sh);
    // cilindro invisible para saber qué frasco se toca
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(rMax * 1.05, rMax * 1.05, d.height, 12), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = d.height / 2; holder.add(hit);
    holder.position.set(L.x, 0, L.z);
    group.add(holder);
    return { L, d, holder, spinner, shadow: sh, hit, rMax, spins: [], hover: 0, hoverTo: 0 };
  }));

  // ---------- encuadre ----------
  let W = 1, H = 1, frame = { yc: 0.4, Hv: 1.6, s: 1, g: 0.76 }, rootGroups = [], rootsDrawn = false;
  const phone = () => matchMedia('(max-width: 767px), (max-width: 1100px) and (orientation: portrait)').matches;   // escenario apilado
  function layout() {
    const r = stage.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone() ? 1.75 : 2));
    renderer.setSize(W, H, false);
    const g = phone() ? 0.84 : 0.77, t = phone() ? 0.1 : 0.085;
    const Hv = 1 / (g - t), yc = (g - 0.5) * Hv;
    const Wv = Hv * (W / H);
    const s = Math.min(1, (0.92 * Wv) / GROUP_W);
    frame = { yc, Hv, s, g };
    camera.aspect = W / H; camera.fov = 22; camera.updateProjectionMatrix();
    group.scale.setScalar(s);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const bases = bottles.map((b) => ({ r: b.rMax * s * (H / Hv) * 0.95 }));
    rootGroups = buildRoots(bases, H * (1 - g) + 16, Math.max(0.6, Math.min(1.2, H / 900)));
    drawRoots(rootGroups, rootsDrawn ? null : (reduce ? null : 0.05));
    rootsDrawn = true;
  }
  const dist = () => frame.Hv / (2 * Math.tan(THREE.MathUtils.degToRad(11)));

  // ---------- interacción ----------
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  let hovered = -1, touched = false;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.tx = (e.clientX / innerWidth) * 2 - 1; pointer.ty = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(bottles.map((b) => b.hit), false);
    return hits.length ? bottles.findIndex((b) => b.hit === hits[0].object) : -1;
  }
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    hovered = pick(e); canvas.style.cursor = hovered >= 0 ? 'pointer' : '';
    bottles.forEach((b, i) => { b.hoverTo = i === hovered ? 1 : 0; });
  });
  canvas.addEventListener('pointerleave', () => { hovered = -1; canvas.style.cursor = ''; bottles.forEach((b) => { b.hoverTo = 0; }); });
  canvas.addEventListener('click', (e) => {
    const i = pick(e); if (i < 0) return;
    const b = bottles[i];
    b.spins.push({ t0: clock, dir: i === 2 ? -1 : 1 });
    if (!touched) { touched = true; hint && hint.classList.add('is-gone'); }
    kick();
  });

  // ---------- animación ----------
  let clock = 0, last = performance.now(), running = false, visible = true, start = null;
  const INTRO = 2.9;
  function update(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
    if (start == null) start = clock;
    const t = reduce ? 99 : clock - start;
    // cámara: mira al centro del grupo y orbita un poco con el mouse
    pointer.x += (pointer.tx - pointer.x) * 0.05; pointer.y += (pointer.ty - pointer.y) * 0.05;
    const yaw = reduce ? 0 : pointer.x * 0.24, pitch = reduce ? 0 : pointer.y * 0.05;
    const d = dist();
    camera.position.set(Math.sin(yaw) * d, frame.yc + pitch * d, Math.cos(yaw) * d);
    camera.lookAt(0, frame.yc, 0);
    // scroll: los frascos suben y giran al salir del héroe
    const hero = stage.closest('.hero');
    const p = reduce ? 0 : clamp01(scrollY / Math.max(1, hero.offsetHeight * 0.9));
    group.position.y = p * 0.32 * frame.s;
    ground.constant = -group.position.y;
    const idle = reduce ? 0 : clamp01((t - INTRO) / 1.4);
    bottles.forEach((b, i) => {
      const k = b.L.order;
      const rp = reduce ? 1 : clamp01((t - 0.45 - k * 0.16) / 1.75);
      const rise = easeOutCubic(rp);
      let rot = b.L.rot + (1 - easeOutQuart(rp)) * TAU * (i === 2 ? -1 : 1);
      rot += idle * 0.3 * Math.sin(clock * 0.55 + i * 2.1);
      rot += p * 1.5 * (i % 2 ? -1 : 1);
      let y = (rise - 1) * 1.12;
      b.spins = b.spins.filter((s) => clock - s.t0 < 1.35);
      b.spins.forEach((s) => { const q = clamp01((clock - s.t0) / 1.3); rot += easeInOut(q) * TAU * s.dir; y += Math.sin(Math.PI * q) * 0.07; });
      b.hover += (b.hoverTo - b.hover) * 0.12;
      y += b.hover * 0.018;
      b.spinner.rotation.y = rot;
      b.spinner.position.y = y;
      b.shadow.material.opacity = clamp01(rise * 1.2) * (1 - Math.min(0.5, Math.max(0, y) * 6));
    });
    // las raíces siguen la base de cada frasco en pantalla
    const v = new THREE.Vector3();
    bottles.forEach((b, i) => {
      v.set(0, 0, 0); b.holder.localToWorld(v); v.y = group.position.y; v.project(camera);
      const sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H;
      if (rootGroups[i]) rootGroups[i].g.setAttribute('transform', `translate(${sx.toFixed(1)} ${sy.toFixed(1)})`);
    });
    renderer.render(scene, camera);
  }
  function loop(now) {
    if (!running) return;
    update(now);
    requestAnimationFrame(loop);
  }
  function kick() {
    if (running || !visible) return;
    running = true; last = performance.now(); requestAnimationFrame(loop);
  }
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting && !document.hidden; visible ? kick() : (running = false); });
  io.observe(stage);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; visible ? kick() : (running = false); });
  let lastSize = '';
  const relayout = () => {
    const r = stage.getBoundingClientRect(), key = Math.round(r.width) + 'x' + Math.round(r.height);
    if (key === lastSize) return false;
    lastSize = key; layout(); return true;
  };
  new ResizeObserver(() => { if (relayout() && !running) update(performance.now()); }).observe(stage);
  relayout();
  stage.classList.add('is-ready');
  if (hint && !reduce) setTimeout(() => hint.classList.add('is-in'), INTRO * 1000);
  if (reduce) { update(performance.now()); running = false; } else kick();
}

if (stage && canvas && svg) {
  const timer = setTimeout(() => { if (!stage.classList.contains('is-ready')) fail(); }, 9000);
  init().then(() => clearTimeout(timer)).catch((e) => { console.warn('hero3d', e); clearTimeout(timer); fail(); });
}
