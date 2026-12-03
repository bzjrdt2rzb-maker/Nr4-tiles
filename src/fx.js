// Partikel und Effekte: Schneestaub, Funken mit Leuchten, Druckwellen-Ringe, Konfetti
import * as THREE from 'three';

const VERT = `
attribute vec4 aColor; attribute float aSize; uniform float uScale; varying vec4 vColor;
void main(){ vColor = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uScale / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }`;
const FRAG_SOFT = `
varying vec4 vColor;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, r); gl_FragColor = vec4(vColor.rgb, vColor.a * a * a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const FRAG_GLOW = `
varying vec4 vColor;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float core = smoothstep(0.35, 0.0, r); float halo = pow(max(0.0, 1.0 - r), 2.5);
gl_FragColor = vec4(vColor.rgb * (halo + core * 1.5), vColor.a * (halo + core));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export function createFx(scene, camera, renderer) {
  const MAX = 1400;
  const uScale = { value: 400 };
  const updateScale = () => {
    const h = renderer.getDrawingBufferSize(new THREE.Vector2()).y;
    uScale.value = h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  };
  updateScale();
  window.addEventListener('resize', () => setTimeout(updateScale, 0));

  function makeSys(frag, blending) {
    const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 4), size = new Float32Array(MAX);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setDrawRange(0, 0);
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: { uScale }, transparent: true, depthWrite: false, blending });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 5;
    scene.add(pts);
    return { geo, pos, col, size, P: [] };
  }
  const soft = makeSys(FRAG_SOFT, THREE.NormalBlending);
  const glow = makeSys(FRAG_GLOW, THREE.AdditiveBlending);
  let amount = 1;

  const c = new THREE.Color();
  function emit(sys, o) {
    if (sys.P.length >= MAX) return;
    c.set(o.color || '#ffffff');
    sys.P.push({
      x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0,
      t: 0, life: o.life || 1, s0: o.s0 ?? 0.2, s1: o.s1 ?? 0.4, a0: o.a0 ?? 1, a1: o.a1 ?? 0,
      r: c.r, g: c.g, b: c.b, grav: o.grav ?? 0, drag: o.drag ?? 1.5, tw: o.twinkle || 0, ph: Math.random() * 6,
    });
  }
  const n = (k) => Math.max(1, Math.round(k * amount));

  // Schneestaub beim Aufsetzen
  function puff(x, y, z, color = '#ffffff', k = 18) {
    for (let i = 0; i < n(k); i++) {
      const a = Math.random() * Math.PI * 2, s = 1.2 + Math.random() * 1.6;
      emit(soft, { x: x + Math.cos(a) * 0.7, y: y + 0.05, z: z + Math.sin(a) * 0.7, vx: Math.cos(a) * s, vy: 0.4 + Math.random() * 0.9, vz: Math.sin(a) * s, life: 0.7 + Math.random() * 0.5, s0: 0.25, s1: 0.75, a0: 0.75, color, grav: 0.6, drag: 3.2 });
    }
  }
  // funkelnde Lichter (Perfekt, Punkte)
  function sparkle(x, y, z, color = '#bdf4ff', k = 16, spread = 0.8) {
    for (let i = 0; i < n(k); i++) {
      const a = Math.random() * Math.PI * 2, d = Math.random() * spread;
      emit(glow, { x: x + Math.cos(a) * d, y: y + Math.random() * 0.4, z: z + Math.sin(a) * d, vx: Math.cos(a) * 0.4, vy: 1.2 + Math.random() * 1.8, vz: Math.sin(a) * 0.4, life: 0.8 + Math.random() * 0.7, s0: 0.22, s1: 0.05, a0: 1, a1: 0, color, grav: -0.4, drag: 1.2, twinkle: 18 });
    }
  }
  // Funkenregen (Speziallandschaft)
  function burst(x, y, z, colors = ['#ffe28a', '#ffffff', '#a5f3fc'], k = 60) {
    for (let i = 0; i < n(k); i++) {
      const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 4.5, up = 4 + Math.random() * 5;
      emit(glow, { x, y, z, vx: Math.cos(a) * s, vy: up, vz: Math.sin(a) * s, life: 1.1 + Math.random() * 0.9, s0: 0.3, s1: 0.06, color: colors[i % colors.length], grav: 7, drag: 1.1, twinkle: 12 });
    }
    puff(x, y - 0.6, z, '#ffffff', 26);
  }

  // Druckwellen-Ring
  const ringGeo = new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2);
  const rings = [];
  function ring(x, y, z, color = '#ffffff', size = 3, dur = 0.7) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    m.position.set(x, y, z);
    m.scale.setScalar(0.2);
    scene.add(m);
    rings.push({ m, t: 0, dur, size });
  }

  // Konfetti (beleuchtete Plättchen)
  const confGeo = new THREE.PlaneGeometry(0.13, 0.08);
  const confMats = ['#fb7185', '#fbbf24', '#38bdf8', '#34d399', '#a78bfa', '#ffffff'].map((col) => new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.3 }));
  const conf = [];
  function confetti(x, z, k = 70) {
    for (let i = 0; i < n(k); i++) {
      const m = new THREE.Mesh(confGeo, confMats[i % confMats.length]);
      m.position.set(x + (Math.random() - 0.5), 1 + Math.random(), z + (Math.random() - 0.5));
      const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 2.5;
      m.userData.v = new THREE.Vector3(Math.cos(a) * s, 3 + Math.random() * 4, Math.sin(a) * s);
      m.userData.spin = new THREE.Vector3(Math.random() * 10, Math.random() * 10, 0);
      scene.add(m);
      conf.push({ m, t: 0, dur: 1.8 + Math.random() * 0.4 });
    }
  }

  function writeSys(sys, dt) {
    let w = 0;
    sys.P = sys.P.filter((p) => {
      p.t += dt;
      if (p.t >= p.life) return false;
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const u = p.t / p.life;
      let a = p.a0 + (p.a1 - p.a0) * u;
      if (u < 0.1) a *= u / 0.1;
      if (p.tw) a *= 0.65 + 0.35 * Math.sin(p.t * p.tw + p.ph);
      sys.pos[w * 3] = p.x; sys.pos[w * 3 + 1] = p.y; sys.pos[w * 3 + 2] = p.z;
      sys.col[w * 4] = p.r; sys.col[w * 4 + 1] = p.g; sys.col[w * 4 + 2] = p.b; sys.col[w * 4 + 3] = Math.max(0, a);
      sys.size[w] = p.s0 + (p.s1 - p.s0) * u;
      w++;
      return true;
    });
    sys.geo.setDrawRange(0, w);
    if (w) { sys.geo.attributes.position.needsUpdate = true; sys.geo.attributes.aColor.needsUpdate = true; sys.geo.attributes.aSize.needsUpdate = true; }
  }

  function update(dt) {
    writeSys(soft, dt);
    writeSys(glow, dt);
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.t += dt;
      const u = Math.min(1, r.t / r.dur);
      const e = 1 - Math.pow(1 - u, 3);
      r.m.scale.setScalar(0.2 + e * r.size);
      r.m.material.opacity = 0.9 * (1 - u);
      if (u >= 1) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); }
    }
    for (let i = conf.length - 1; i >= 0; i--) {
      const f = conf[i];
      f.t += dt;
      const v = f.m.userData.v;
      v.y -= 9 * dt;
      v.multiplyScalar(Math.exp(-dt * 1.2));
      f.m.position.addScaledVector(v, dt);
      f.m.rotation.x += f.m.userData.spin.x * dt;
      f.m.rotation.y += f.m.userData.spin.y * dt;
      if (f.t >= f.dur) { scene.remove(f.m); conf.splice(i, 1); }
    }
  }

  return { puff, sparkle, burst, ring, confetti, update, setAmount(a) { amount = a; } };
}
