// Realistische Oberflächen für die Grafikstufen Hoch und Ultra:
// eine kachelbare Rausch-Textur (statt Bilddateien) und Shader-Bausteine für Gelände, Modelle, Wasser und Gras.
// Alle Muster hängen von der Weltposition ab – Felder schließen nahtlos aneinander an.
import * as THREE from 'three';

// ---------- Rausch-Textur (256², vier Kanäle) ----------
// R: weiches fbm · G: Zellen (Abstand zum nächsten Punkt: Kiesel, Risse) · B: feines Korn · A: großflächige Flecken
let noiseTex = null;
export function noiseTexture(renderer) {
  if (noiseTex) return noiseTex;
  const S = 256;
  const hash = (i, j, s) => {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const value = (x, y, P, s) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const w = (a) => ((a % P) + P) % P;
    const a = hash(w(i), w(j), s), b = hash(w(i + 1), w(j), s), c = hash(w(i), w(j + 1), s), d = hash(w(i + 1), w(j + 1), s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (px, py, P, oct, s) => {
    let sum = 0, amp = 0.5, norm = 0, p = P;
    for (let o = 0; o < oct; o++) { sum += value((px / S) * p, (py / S) * p, p, s + o) * amp; norm += amp; amp *= 0.5; p *= 2; }
    return sum / norm;
  };
  const C = 12, pts = [];
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) pts.push([(i + hash(i, j, 77)) / C, (j + hash(i, j, 91)) / C]);
  const cell = (px, py) => {
    const x = px / S, y = py / S, ci = Math.floor(x * C), cj = Math.floor(y * C);
    let best = 9;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const i = ci + di, j = cj + dj, wi = ((i % C) + C) % C, wj = ((j % C) + C) % C;
      const p = pts[wj * C + wi];
      const ox = Math.floor(i / C), oy = Math.floor(j / C);
      best = Math.min(best, Math.hypot(p[0] + ox - x, p[1] + oy - y));
    }
    return Math.min(1, best * C * 0.85);
  };
  const ch = [new Float32Array(S * S), new Float32Array(S * S), new Float32Array(S * S), new Float32Array(S * S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const k = y * S + x;
    ch[0][k] = fbm(x, y, 8, 5, 1);
    ch[1][k] = cell(x, y);
    ch[2][k] = fbm(x, y, 64, 2, 20) * 0.7 + value((x / S) * 128, (y / S) * 128, 128, 40) * 0.3;
    ch[3][k] = fbm(x, y, 4, 4, 60);
  }
  // Kontrast strecken: jeder Kanal nutzt 0..1 voll aus
  const data = new Uint8Array(S * S * 4);
  ch.forEach((a, c) => {
    let lo = 1, hi = 0;
    for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; }
    for (let k = 0; k < a.length; k++) data[k * 4 + c] = Math.round(((a[k] - lo) / (hi - lo || 1)) * 255);
  });
  noiseTex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.magFilter = THREE.LinearFilter;
  noiseTex.minFilter = THREE.LinearMipmapLinearFilter;
  noiseTex.generateMipmaps = true;
  noiseTex.anisotropy = Math.min(8, renderer?.capabilities.getMaxAnisotropy?.() || 1);
  noiseTex.needsUpdate = true;
  return noiseTex;
}

// Gemeinsame Uniforms: Zeit (Wind, Wellen) und die Rausch-Textur
export const detailUniforms = { uTime: { value: 0 }, uNoise: { value: null } };

// Bump-Mapping ohne Texturkoordinaten (Mikkelsen 2010): Höhe h in Welteinheiten, Normale im Kameraraum
const PERTURB = `
vec3 dtPerturb(vec3 pos, vec3 N, float h) {
  vec3 dpdx = dFdx(pos), dpdy = dFdy(pos);
  float dhdx = dFdx(h), dhdy = dFdy(h);
  vec3 r1 = cross(dpdy, N), r2 = cross(N, dpdx);
  float det = dot(dpdx, r1);
  vec3 grad = sign(det) * (dhdx * r1 + dhdy * r2);
  return normalize(abs(det) * N - grad);
}`;

const VERT_PARS = `
#ifdef DETAIL
varying vec3 vWPos;
varying vec3 vWNrm;
#endif`;
const VERT_MAIN = `
#ifdef DETAIL
  vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vWNrm = normalize(mat3(modelMatrix) * objectNormal);
#endif`;
const FRAG_PARS = `
#ifdef DETAIL
uniform sampler2D uNoise;
varying vec3 vWPos;
varying vec3 vWNrm;
${PERTURB}
#endif`;

// ---------- Gelände ----------
// aDet = Anteile (Gras, Fels, Sand, Schnee); der Rest ist Erde (Wege, Dorfplätze, Waldboden)
export function patchTerrain(sh) {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>${VERT_PARS}
#ifdef DETAIL
attribute vec4 aDet;
varying vec4 vDet;
#endif`)
    .replace('#include <project_vertex>', `#include <project_vertex>${VERT_MAIN}
#ifdef DETAIL
  vDet = aDet;
#endif`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>${FRAG_PARS}
#ifdef DETAIL
varying vec4 vDet;
#endif`)
    .replace('#include <color_fragment>', `#include <color_fragment>
#ifdef DETAIL
  vec2 dtP = vWPos.xz;
  vec4 dtM = texture2D(uNoise, dtP * 0.045);
  vec4 dtA = texture2D(uNoise, dtP * 0.23);
  vec4 dtB = texture2D(uNoise, dtP * 0.9);
  vec4 dtC = texture2D(uNoise, dtP * 3.1);
  // Fels: dreiachsige Projektion (keine Schlieren an steilen Hängen), scharfe Grate aus gefaltetem Rauschen
  vec3 dtBw = pow(abs(vWNrm), vec3(4.0));
  dtBw /= (dtBw.x + dtBw.y + dtBw.z);
  vec4 dtS = texture2D(uNoise, vWPos.zy * 0.62) * dtBw.x + texture2D(uNoise, vWPos.xz * 0.62) * dtBw.y + texture2D(uNoise, vWPos.xy * 0.62) * dtBw.z;
  vec4 dtS2 = texture2D(uNoise, vWPos.zy * 2.2 + 0.37) * dtBw.x + texture2D(uNoise, vWPos.xz * 2.2 + 0.37) * dtBw.y + texture2D(uNoise, vWPos.xy * 2.2 + 0.37) * dtBw.z;
  float dtRg1 = 1.0 - abs(dtS.r * 2.0 - 1.0), dtRg2 = 1.0 - abs(dtS2.r * 2.0 - 1.0);
  float dtG = vDet.x, dtR = vDet.y, dtSa = vDet.z, dtW = vDet.w;
  float dtD = max(0.0, 1.0 - dtG - dtR - dtSa - dtW);
  vec3 dtBase = diffuseColor.rgb;
  // Gras: Flecken, trockene und satte Stellen, feines Korn
  vec3 cG = dtBase * (0.8 + 0.36 * dtA.r) * (0.88 + 0.24 * dtC.b);
  cG = mix(cG, cG * vec3(1.2, 1.07, 0.68), smoothstep(0.5, 0.8, dtM.a) * 0.55);
  cG = mix(cG, cG * vec3(0.76, 0.9, 0.78), smoothstep(0.45, 0.15, dtB.r) * 0.4);
  // Fels: Schichten entlang der Höhe, Risse, Flechten
  vec3 cR = dtBase * (0.78 + 0.34 * dtS.a) * (0.84 + 0.3 * dtS2.g) * (0.9 + 0.18 * dtA.a);
  cR *= mix(0.72, 1.06, smoothstep(0.35, 0.95, dtRg1 * 0.6 + dtRg2 * 0.4));
  cR = mix(cR, cR * vec3(0.86, 0.96, 0.74), smoothstep(0.6, 0.85, dtA.a) * 0.45);
  // Sand und Kies am Ufer
  vec3 cS = dtBase * (0.88 + 0.16 * dtC.b) * (0.94 + 0.12 * dtA.r);
  cS *= mix(0.88, 1.0, smoothstep(0.05, 0.2, dtC.g));
  // Schnee: fast eben, leicht wellig
  vec3 cW = dtBase * (0.94 + 0.08 * dtB.r) * mix(vec3(0.93, 0.96, 1.02), vec3(1.0), smoothstep(0.3, 0.7, dtA.r));
  // Erde, Wege, Waldboden: Kiesel und Flecken
  vec3 cD = dtBase * (0.8 + 0.34 * dtA.r) * (0.9 + 0.2 * dtC.b);
  cD *= mix(0.8, 1.0, smoothstep(0.06, 0.24, dtC.g));
  diffuseColor.rgb = cG * dtG + cR * dtR + cS * dtSa + cW * dtW + cD * dtD;
#endif`)
    // (ersetzt die Zeile, die surfaceMaterial in geo.js einfügt)
    .replace('roughnessFactor = vSurf.x;', `roughnessFactor = vSurf.x;
#ifdef DETAIL
  roughnessFactor = clamp(vSurf.x + (dtB.r - 0.5) * 0.12 - dtW * 0.15 * step(0.9, dtC.b), 0.04, 1.0);
#endif`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifdef DETAIL
  {
    float hG = dtB.r * 0.55 + dtC.b * 0.45;
    float hR = dtRg1 * dtRg1 * 0.6 + dtRg2 * dtRg2 * 0.3 + dtS2.b * 0.1;
    float hD = dtC.g * 0.6 + dtA.r * 0.4;
    float dtH = hG * 0.014 * dtG + hR * 0.045 * dtR + dtC.b * 0.004 * dtSa + (dtB.r * 0.7 + dtA.r * 0.3) * 0.02 * dtW + hD * 0.016 * dtD;
    normal = dtPerturb(-vViewPosition, normal, dtH);
  }
#endif`);
}

// ---------- Modelle (Häuser, Bäume, Felsen) ----------
// Feine Farb- und Höhenunterschiede je nach Rauheit; Metall, Glas und Leuchtendes bleiben glatt
export function patchDeco(sh) {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>${VERT_PARS}`)
    .replace('#include <project_vertex>', `#include <project_vertex>${VERT_MAIN}`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>${FRAG_PARS}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
#ifdef DETAIL
  vec3 dtN = abs(vWNrm);
  vec2 dtT = dtN.y > max(dtN.x, dtN.z) ? vWPos.xz : (dtN.x > dtN.z ? vWPos.zy : vWPos.xy);
  vec4 dtA = texture2D(uNoise, dtT * 2.1);
  vec4 dtF = texture2D(uNoise, dtT * 8.5);
  float dtK = smoothstep(0.35, 0.9, vSurf.x) * (1.0 - vSurf.y) * step(vSurf.z, 0.01);
  diffuseColor.rgb *= 1.0 + dtK * ((dtA.r - 0.5) * 0.24 + (dtF.b - 0.5) * 0.14);
  // Holzverschalung an senkrechten Wänden (Häuser, Scheunen): feine waagrechte Fugen
  float dtWall = dtK * smoothstep(0.08, 0.02, dtN.y);
  float dtPl = fract(vWPos.y * 46.0 + dtA.r * 0.3);
  float dtGroove = smoothstep(0.0, 0.14, dtPl) * smoothstep(1.0, 0.86, dtPl);
  diffuseColor.rgb *= 1.0 - dtWall * (1.0 - dtGroove) * 0.22;
#endif`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifdef DETAIL
  normal = dtPerturb(-vViewPosition, normal, (dtA.r * 0.005 + dtF.b * 0.0018) * dtK + dtWall * dtGroove * 0.0012);
#endif`);
}

// ---------- Wasser ----------
// Eigene Fläche über dem Seegrund: Farbe nach Tiefe, Wellen (bewegte Normalen), Spiegelung, Schaum am Ufer
export function waterMaterial(color) {
  const deep = new THREE.Color(color).multiplyScalar(0.42);
  const shallow = new THREE.Color(color).lerp(new THREE.Color('#5fae9f'), 0.5);
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.1, metalness: 0, transparent: true, envMapIntensity: 1.1 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, detailUniforms, { uDeep: { value: deep }, uShallow: { value: shallow } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aDepth;
varying float vDepth;
varying vec3 vWPos;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
  vDepth = aDepth;
  vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uNoise;
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uShallow;
varying float vDepth;
varying vec3 vWPos;
${PERTURB}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec2 wP = vWPos.xz;
  float wT = uTime;
  float wave1 = texture2D(uNoise, wP * 0.5 + vec2(wT * 0.021, wT * 0.013)).r;
  float wave2 = texture2D(uNoise, wP * 1.25 + vec2(-wT * 0.018, wT * 0.027)).r;
  float wave3 = texture2D(uNoise, wP * 2.6 + vec2(wT * 0.045, -wT * 0.034)).r;
  float wDep = vDepth;
  float wSide = step(5.0, wDep);
  float wK = smoothstep(0.0, 0.11, wDep);
  vec3 wCol = mix(uShallow, uDeep, wK);
  float wFoamN = texture2D(uNoise, wP * 2.6 + vec2(wT * 0.05, wT * 0.03)).g;
  float wFoam = (1.0 - wSide) * (1.0 - smoothstep(0.0, 0.026, wDep)) * smoothstep(0.3, 0.75, wFoamN + 0.35 * (1.0 - smoothstep(0.0, 0.012, wDep)) + 0.1 * sin(wT * 1.4 + wP.x * 9.0));
  diffuseColor.rgb = mix(wCol, vec3(0.93, 0.96, 0.97), wFoam * 0.85);
  diffuseColor.a = max(mix(0.42, 0.9, wK), wFoam);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(0.1, 0.7, wFoam);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  normal = dtPerturb(-vViewPosition, normal, (wave1 * 0.012 + wave2 * 0.005 + wave3 * 0.0018) * (1.0 - wSide));`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
  float wFr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 5.0);
  float wSpec = clamp(max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)) - 1.0, 0.0, 1.0);
  gl_FragColor.a = clamp(diffuseColor.a + wFr * 0.65 + wSpec, 0.0, 1.0);`);
  };
  m.customProgramCacheKey = () => 'water';
  return m;
}

// ---------- Gras ----------
// Halme wiegen sich im Wind (nur die Spitzen); Normalen zeigen nach oben wie der Boden darunter
export function grassMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.7 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, detailUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aTip;
uniform float uTime;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  {
    vec3 gw = (modelMatrix * vec4(position, 1.0)).xyz;
    float gs = sin(uTime * 1.55 + gw.x * 1.7 + gw.z * 1.1) * 0.65 + sin(uTime * 2.6 + gw.x * 3.3 - gw.z * 2.4) * 0.35;
    float gk = aTip * aTip;
    transformed.x += (gs * 0.011 + 0.004) * gk;
    transformed.z += (gs * 0.006 + 0.002) * gk;
  }`);
    // beide Seiten wie der Boden beleuchten (sonst wären Rückseiten dunkel)
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);');
  };
  m.customProgramCacheKey = () => 'grass';
  return m;
}
