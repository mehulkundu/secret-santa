'use client';
// Site component (written for this repo, kept beside the vendored ones because it is three.js):
// a moonlit treeline of snow-laden pines on drifted snow. Built once per size; only the snow glints twinkle.
// Trees keep their pixel size: a wider canvas gets more trees, never bigger ones.

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface TreelineProps {
  /** [far needles, near needles] */
  pine: [string, string];
  snow: string;
  bark: string;
  /** Sky colour: far trees fade into it. */
  sky: string;
  moon: string;
  onFail?: () => void;
  className?: string;
}

const hash = (n: number) => {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const TILT = 0.22; // camera looks slightly down, so the snow on each bough shows

function pine(h: number, seed: number, needles: THREE.Color, snow: THREE.Color, bark: THREE.Color) {
  const parts: THREE.BufferGeometry[] = [];
  const paint = (g: THREE.BufferGeometry, colour: (i: number, y: number, ny: number) => THREE.Color) => {
    const pos = g.attributes.position, nrm = g.attributes.normal;
    const c = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) colour(i, pos.getY(i), nrm.getY(i)).toArray(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.deleteAttribute('uv');
    return g;
  };

  const trunkH = h * 0.14;
  const trunk = new THREE.CylinderGeometry(h * 0.025, h * 0.04, trunkH + 6, 7, 1, true).translate(0, trunkH / 2, 0);
  parts.push(paint(trunk, () => bark));

  const tiers = 5 + Math.floor(hash(seed) * 3);
  const lean = (hash(seed + 9) - 0.5) * 0.06;
  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1);
    const tierH = (h - trunkH) * (0.36 - 0.16 * f);
    const r = h * (0.31 - 0.24 * f) * (0.9 + hash(seed + t) * 0.2);
    const base = trunkH + (h - trunkH - tierH) * f * 0.98;
    const cone = new THREE.ConeGeometry(r, tierH, 22, 5, true);
    const pos = cone.attributes.position;
    const branches = 6 + Math.floor(hash(seed + t * 3) * 4);
    const phase = hash(seed + t * 7) * 6.28;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const rim = 1 - (y + tierH / 2) / tierH; // 1 at the bough tips, 0 at the top
      // Boughs: the rim pokes out in clumps and droops under the snow.
      const clump = Math.sin(a * branches + phase) * 0.5 + 0.5;
      const ragged = hash(Math.round(a * 40) + seed * 13 + t * 101) - 0.5;
      const s = 1 + rim * (0.22 * clump + 0.16 * ragged);
      const droop = rim * rim * r * (0.18 + 0.14 * clump);
      pos.setXYZ(i, x * s, y - droop, z * s);
    }
    cone.computeVertexNormals();
    cone.translate(0, base + tierH / 2, 0);
    const shade = new THREE.Color();
    const tierTop = base + tierH;
    paint(cone, (i, y, ny) => {
      const up = (y - base) / tierH;
      const n = hash(i * 1.7 + seed + t * 31);
      shade.copy(needles).multiplyScalar(0.55 + 0.6 * up + 0.25 * n);
      // Snow settles on the upward faces of each bough, thickest near the tips' upper side.
      const lie = smooth(0.25, 0.6, ny) * smooth(0.05, 0.35, up) * (n > 0.18 ? 1 : 0.3);
      return shade.lerp(snow, Math.min(1, lie * 1.1 + (tierTop - y < 2 ? 0.3 : 0)));
    });
    parts.push(cone);
  }
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  g.rotateZ(lean);
  return g;
}

export default function Treeline({ pine: [far, near], snow, bark, sky, moon, onFail, className }: TreelineProps) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      onFail?.();
      return;
    }
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0, 0);
    renderer.domElement.style.display = 'block';
    el.appendChild(renderer.domElement);

    const C = (s: string) => new THREE.Color(s);
    const [cFar, cNear, cSnow, cBark, cSky, cMoon] = [far, near, snow, bark, sky, moon].map(C);
    let disposables: { dispose(): void }[] = [];
    const time = { value: 0 };
    let view: [THREE.Scene, THREE.Camera] | undefined, loop = 0;

    const draw = () => {
      const W = el.clientWidth, H = el.clientHeight;
      if (!W || !H) return;
      disposables.forEach((d) => d.dispose());
      disposables = [];
      renderer.setSize(W, H);

      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(cSky, 520, 900);
      // 1 world unit = 1 CSS pixel.
      const cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 2000);
      cam.position.set(W / 2, H * 0.5 + 600 * Math.tan(TILT), 600);
      cam.lookAt(W / 2, H * 0.5, 0);

      scene.add(new THREE.HemisphereLight(cSky.clone().lerp(cMoon, 0.5), cSnow, 1.1));
      const moonLight = new THREE.DirectionalLight(cMoon, 2.2);
      moonLight.position.set(W / 2 - 300, 420, 260);
      moonLight.target.position.set(W / 2, 0, 0);
      moonLight.castShadow = true;
      const sc = moonLight.shadow.camera;
      Object.assign(sc, { left: -W / 2 - 200, right: W / 2 + 200, top: 400, bottom: -400, near: 1, far: 1600 });
      sc.updateProjectionMatrix();
      moonLight.shadow.mapSize.set(Math.min(4096, 2 ** Math.ceil(Math.log2(W * 1.5))), 1024);
      moonLight.shadow.radius = 3;
      moonLight.shadow.bias = -0.002;
      scene.add(moonLight, moonLight.target);
      disposables.push(moonLight.shadow.map ?? { dispose() {} });

      // Trees: a far row and a near row, placed from the left edge so a resize only adds or drops trees.
      const trees: THREE.BufferGeometry[] = [];
      const mounds: [number, number, number][] = [];
      const row = (gap: number, z: number, hMin: number, hMax: number, colour: THREE.Color, salt: number) => {
        for (let i = 0; -gap + i * gap < W + gap; i++) {
          const k = i + salt;
          if (hash(k * 5.3) < 0.12) continue; // a gap now and then
          const x = -gap / 2 + i * gap + (hash(k) - 0.5) * gap * 0.7;
          const zz = z + (hash(k * 2.1) - 0.5) * 40;
          const h = hMin + (hMax - hMin) * hash(k * 3.7);
          const g = pine(h, k * 17.3, colour, cSnow, cBark);
          g.rotateY(hash(k * 4.1) * 6.28);
          g.translate(x, groundAt(x, zz) - 3, zz);
          trees.push(g);
          mounds.push([x, zz, h * 0.22]);
        }
      };
      const groundAt = (x: number, z: number) =>
        12 + 6 * Math.sin(x / 150 + 1) + 4 * Math.sin(x / 61 + z / 45) + 2 * Math.sin(x / 23 - z / 17) - z * 0.04;
      row(34, -150, 50, 78, cFar, 1000);
      row(46, -70, 62, 92, cFar.clone().lerp(cNear, 0.5), 2000);
      row(88, 10, 82, 112, cNear, 3000);

      const forest = new THREE.Mesh(
        mergeGeometries(trees)!,
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }),
      );
      trees.forEach((t) => t.dispose());
      forest.castShadow = forest.receiveShadow = true;
      scene.add(forest);

      // Snow: drifts, with a soft mound at each trunk.
      const ground = new THREE.PlaneGeometry(W + 600, 900, Math.ceil((W + 600) / 8), 90).rotateX(-Math.PI / 2);
      ground.translate(W / 2, 0, 0);
      const gp = ground.attributes.position;
      const snowY = (x: number, z: number) => {
        let y = groundAt(x, z);
        for (const [mx, mz, mr] of mounds) {
          const d2 = ((x - mx) ** 2 + (z - mz) ** 2) / (mr * mr);
          if (d2 < 9) y += 4 * Math.exp(-d2);
        }
        return y;
      };
      for (let i = 0; i < gp.count; i++) gp.setY(i, snowY(gp.getX(i), gp.getZ(i)) + (hash(i) - 0.5) * 0.6);
      ground.computeVertexNormals();
      const snowMesh = new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ color: cSnow, roughness: 0.75 }));
      snowMesh.receiveShadow = true;

      // Glints: specks of light on the snow that slowly catch the moon. Trees hide the ones behind them.
      const glints = (n: number, size: number, opacity: number) => {
        const p = new Float32Array(n * 3), ph = new Float32Array(n);
        for (let i = 0; i < n; i++) {
          const x = Math.random() * W, z = -160 + Math.random() * 420; // sin-hash clumps on sequential i
          p.set([x, snowY(x, z) + 0.8, z], i * 3);
          ph[i] = Math.random();
        }
        const g = new THREE.BufferGeometry()
          .setAttribute('position', new THREE.BufferAttribute(p, 3))
          .setAttribute('phase', new THREE.BufferAttribute(ph, 1));
        const m = new THREE.ShaderMaterial({
          transparent: true, depthWrite: false,
          uniforms: { uTime: time, uSize: { value: size * renderer.getPixelRatio() }, uOpacity: { value: opacity },
            uColor: { value: cMoon.clone().lerp(new THREE.Color(1, 1, 1), 0.6) } },
          vertexShader: `attribute float phase; uniform float uTime, uSize; varying float vA;
            void main() {
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              vA = pow(0.5 + 0.5 * sin(uTime * (0.7 + phase * 0.8) + phase * 40.0), 8.0); // mostly dim, a brief flash
              gl_PointSize = uSize * (1.0 + 1.2 * vA);
            }`,
          fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vA;
            void main() {
              float r = length(gl_PointCoord - 0.5);
              if (r > 0.5) discard;
              gl_FragColor = vec4(uColor, uOpacity * (0.7 + 0.3 * vA) * smoothstep(0.5, 0.3, r));
              #include <colorspace_fragment>
            }`,
        });
        scene.add(new THREE.Points(g, m));
        disposables.push(g, m);
      };
      glints(Math.round(W * 0.4), 1.6, 0.85);
      glints(Math.round(W * 0.05), 3, 1);
      scene.add(snowMesh);

      disposables.push(forest.geometry, forest.material as THREE.Material, ground, snowMesh.material as THREE.Material);
      renderer.shadowMap.needsUpdate = true;
      view = [scene, cam];
      renderer.render(scene, cam);
    };

    // The glints twinkle: re-render about 20 times a second while the treeline is on screen.
    // Reduced motion: drawn once, still. Shadows are baked per draw, so a frame is cheap.
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let visible = false, last = 0;
    const tick = (now: number) => {
      loop = visible ? requestAnimationFrame(tick) : 0;
      if (!view || now - last < 50) return;
      last = now;
      time.value = now / 1000;
      renderer.render(...view);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !reduce && !loop) loop = requestAnimationFrame(tick);
    });
    io.observe(el);

    let frame = 0;
    const ro = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); });
    ro.observe(el);
    const onLost = (e: Event) => { e.preventDefault(); onFail?.(); };
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    return () => {
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(loop);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [far, near, snow, bark, sky, moon, onFail]);

  return <div ref={host} aria-hidden className={className} />;
}
