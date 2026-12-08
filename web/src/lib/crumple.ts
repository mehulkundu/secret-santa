// The crumpled paper from almostujaan.com (dj/site/src/scripts/world.ts, "the story on
// crumpled paper"), cut down to one sheet: it waits as a ball, then opens out flat with
// its creases still in it. Flat-shaded facets, and the words ride every fold.
import * as THREE from 'three';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hash = (x: number, y: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const noise = (x: number, y: number) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(ix, iy), hash(ix + 1, iy), sx), lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), sx), sy);
};
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** Draws into `canvas`. Returns open(), toss() and dispose(). Throws if there is no WebGL. */
export function crumple(canvas: HTMLCanvasElement, name: string) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const dpr = Math.min(devicePixelRatio, 2);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, -2000, 2000);
  scene.add(new THREE.AmbientLight('#ffffff', 2));
  const sun = new THREE.DirectionalLight('#ffffff', 1.6);
  sun.position.set(-0.5, 0.6, 1);
  scene.add(sun);

  const pw = Math.min(w - 24, 340), ph = Math.min(h - 40, 230);
  const art = document.createElement('canvas');
  art.width = Math.round(pw * dpr);
  art.height = Math.round(ph * dpr);
  const texture = new THREE.CanvasTexture(art);
  texture.colorSpace = THREE.SRGBColorSpace;
  let inked = false; // the folded ball is blank: nobody gets to peek
  const draw = () => {
    const c = art.getContext('2d')!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, pw, ph);
    // a page torn along its top and bottom
    c.beginPath();
    c.moveTo(0, 6);
    for (let x = 0; x < pw; x += 6 + hash(x, 1) * 8) c.lineTo(x, 2 + hash(1, x) * 5);
    c.lineTo(pw, 6);
    c.lineTo(pw, ph - 6);
    for (let x = pw; x > 0; x -= 6 + hash(2, x) * 8) c.lineTo(x, ph - 2 - hash(x, 2) * 5);
    c.lineTo(0, ph - 6);
    c.closePath();
    c.fillStyle = '#f7f1e3';
    c.fill();
    c.strokeStyle = '#e2d5bd';
    c.lineWidth = 1.2;
    for (let k = 0; k < 7; k++) {
      c.beginPath();
      c.moveTo(hash(k, 3) * pw, hash(3, k) * ph);
      c.lineTo(hash(k + 9, 3) * pw, hash(3, k + 9) * ph);
      c.stroke();
    }
    if (!inked) return void (texture.needsUpdate = true);
    const family = "'Lora Variable', Georgia, serif";
    c.textAlign = 'center';
    c.fillStyle = '#5b6482';
    c.font = `400 18px ${family}`;
    c.fillText('You are Secret Santa for', pw / 2, ph * 0.36);
    c.fillStyle = '#a81f2d';
    let size = 48;
    do c.font = `600 ${size}px ${family}`; while (c.measureText(name).width > pw - 32 && (size -= 2) > 16);
    c.fillText(name, pw / 2, ph * 0.66, pw - 32);
    texture.needsUpdate = true;
  };
  draw();

  const geo = new THREE.PlaneGeometry(pw, ph, 28, 18);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const flat = Float32Array.from(pos.array), ball = new Float32Array(pos.count * 3), crease = new Float32Array(pos.count);
  const R = Math.max(pw, ph) * 0.2;
  for (let i = 0; i < pos.count; i++) {
    const qx = flat[i * 3] / (pw / 2), qy = flat[i * 3 + 1] / (ph / 2);
    const th = qx * 2.6, phi = qy * 1.25, k = R * (0.68 + 0.45 * noise(qx * 3 + 1, qy * 3));
    ball.set([Math.sin(th) * Math.cos(phi) * k, Math.sin(phi) * k, Math.cos(th) * Math.cos(phi) * k], i * 3);
    crease[i] = noise(qx * 6 + 1, qy * 6 + 3) - 0.5;
  }
  const material = new THREE.MeshLambertMaterial({ map: texture, flatShading: true, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 });
  const sheet = new THREE.Mesh(geo, material);
  scene.add(sheet);

  let t = 0, opening = false, tossing = false, last = 0, done: () => void = () => {};
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (opening) t = Math.min(1, t + dt / 1.4);
    if (tossing) t = Math.max(0, t - dt / 0.75);
    const e = ease(t), open = 1 - e;
    const fold = Math.sin(Math.PI * e) * R * 0.9 + 3.2;
    for (let i = 0; i < pos.count; i++) {
      const j = i * 3;
      pos.setXYZ(i, lerp(ball[j], flat[j], e), lerp(ball[j + 1], flat[j + 1], e), lerp(ball[j + 2], flat[j + 2], e) + crease[i] * fold);
    }
    pos.needsUpdate = true;
    // the waiting ball rocks and bobs, asking to be picked up
    sheet.rotation.set(0.5 * open + Math.sin(now / 900) * 0.15 * open, Math.sin(now / 1300) * 0.5 * open, -0.5 * open - 0.02);
    // a ball bobs where it waits; a crumpled one is tossed down and away
    if (tossing) sheet.position.set(-w * 0.7 * open * open, -h * 1.6 * open * open, 0);
    else sheet.position.y = Math.sin(now / 600) * 5 * open;
    renderer.render(scene, camera);
    if (tossing ? t <= 0 : t >= 1) {
      renderer.setAnimationLoop(null);
      done();
    }
  };
  renderer.setAnimationLoop(frame);
  document.fonts.ready.then(() => { draw(); if (t >= 1) renderer.render(scene, camera); });

  return {
    open: () => new Promise<void>((resolve) => { inked = true; draw(); opening = true; done = resolve; }),
    toss: () => new Promise<void>((resolve) => {
      opening = false; tossing = true; last = 0; done = resolve;
      renderer.setAnimationLoop(frame);
    }),
    dispose: () => { renderer.setAnimationLoop(null); geo.dispose(); material.dispose(); texture.dispose(); renderer.dispose(); },
  };
}
