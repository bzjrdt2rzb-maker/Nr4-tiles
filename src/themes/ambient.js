// Luftstimmung für ein Land: schwebende Teilchen (Blütenblätter, Staub, Glühwürmchen, Sand, Laub ...).
// layers: [{ n, W, H, size, speed: [min, max] (steigen +, fallen -), sway, opacity, color, flutter, glow }]
import * as THREE from 'three';

function moteTexture(soft = 0.3) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const ctx = cv.getContext('2d');
  const grd = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(soft, 'rgba(255,255,255,.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeAmbient(layerDefs) {
  return function ambient(scene, opts = {}) {
    const amount = opts.amount ?? 1;
    const tex = moteTexture();
    const layers = layerDefs.map((l) => ({ ...l, n: Math.round(l.n * amount) })).filter((l) => l.n > 0);
    const objs = layers.map((L) => {
      const pos = new Float32Array(L.n * 3), speed = new Float32Array(L.n);
      const lo = L.y0 ?? 0.35;
      for (let i = 0; i < L.n; i++) {
        pos[i * 3] = (Math.random() - 0.5) * L.W;
        pos[i * 3 + 1] = lo + Math.random() * L.H;
        pos[i * 3 + 2] = (Math.random() - 0.5) * L.W;
        speed[i] = L.speed[0] + Math.random() * (L.speed[1] - L.speed[0]);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({ size: L.size, map: tex, transparent: true, depthWrite: false, opacity: L.opacity, color: L.color, blending: L.glow ? THREE.AdditiveBlending : THREE.NormalBlending });
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false;
      scene.add(pts);
      return { L, pos, speed, geo, mat, pts, lo };
    });
    let t = 0;
    return {
      update(dt, center, spread = 1) {
        t += dt;
        for (const o of objs) {
          const { L, pos, speed, lo } = o;
          for (let i = 0; i < L.n; i++) {
            pos[i * 3 + 1] += dt * speed[i] + (L.flutter ? Math.sin(t * 9 + i * 2.3) * dt * 0.35 * L.flutter : 0);
            pos[i * 3] += (Math.sin(t * 0.5 + i) * 0.5 + (L.drift ?? 0.3)) * dt * L.sway;
            pos[i * 3 + 2] += Math.cos(t * 0.4 + i * 1.3) * dt * L.sway * 0.6;
            if (pos[i * 3 + 1] > lo + L.H + 0.2) pos[i * 3 + 1] = lo;
            if (pos[i * 3 + 1] < lo - 0.05) pos[i * 3 + 1] = lo + L.H;
            if (pos[i * 3] > L.W / 2) pos[i * 3] -= L.W; else if (pos[i * 3] < -L.W / 2) pos[i * 3] += L.W;
            if (pos[i * 3 + 2] > L.W / 2) pos[i * 3 + 2] -= L.W; else if (pos[i * 3 + 2] < -L.W / 2) pos[i * 3 + 2] += L.W;
          }
          if (L.glow) o.mat.opacity = L.opacity * (0.75 + 0.25 * Math.sin(t * 2.1));
          o.geo.attributes.position.needsUpdate = true;
          o.pts.position.set(center.x, 0, center.z);
          o.pts.scale.set(spread, 1, spread);
        }
      },
      dispose() { for (const o of objs) { scene.remove(o.pts); o.geo.dispose(); o.mat.dispose(); } tex.dispose(); },
    };
  };
}
