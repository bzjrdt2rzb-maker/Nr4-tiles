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
export const detailUniforms = {
  uTime: { value: 0 }, uNoise: { value: null },
  // Wasser: Höhe der Wasserfläche, Farbe (Niedrig/Mittel), Spiegelbild (Hoch/Ultra, siehe render.js)
  uWaterLevel: { value: 0.1 }, uWaterCol: { value: new THREE.Color('#3d79b0') },
  uRefl: { value: null }, uReflMat: { value: new THREE.Matrix4() }, uReflOn: { value: 0 },
  // weiche Übergänge beim Neubau eines Feldes (Sekunden in echter Zeit, siehe main.js)
  uMorphT: { value: 0 }, uMorphDur: { value: 0.75 },
};

// ---------- Weiche Übergänge (alle Stufen) ----------
// aMorph = (dy, Startzeit, Art): Art 1 = Höhe wandert von alt nach neu, 2 = neue Deko erscheint, 3 = alte Deko verschwindet.
// Erscheinen/Verschwinden ergänzen sich genau (gleiches Rauschmuster), dazwischen gibt es weder Lücke noch Doppelbild.
export const MORPH_VERT_PARS = `
#ifdef MORPH
attribute vec3 aMorph;
uniform float uMorphT;
uniform float uMorphDur;
varying float vMorphK;
varying float vMorphMode;
varying vec3 vMorphP;
float morphK() { float k = clamp((uMorphT - aMorph.y) / uMorphDur, 0.0, 1.0); return k * k * (3.0 - 2.0 * k); }
#endif`;
export const MORPH_VERT_MAIN = `
#ifdef MORPH
  vMorphK = morphK();
  vMorphMode = aMorph.z;
  vMorphP = position;
  transformed.y += aMorph.z > 2.5 ? aMorph.x * vMorphK : aMorph.x * (1.0 - vMorphK);
#endif`;
export const MORPH_FRAG_PARS = `
#ifdef MORPH
uniform sampler2D uMorphNoise;
varying float vMorphK;
varying float vMorphMode;
varying vec3 vMorphP;
#endif`;
export const MORPH_FRAG_MAIN = `
#ifdef MORPH
  if (vMorphMode > 1.5) {
    // nur nach Lage am Boden: ein Baum oder Haus wechselt als Ganzes, die Felder nacheinander wie eine Welle
    float mN = texture2D(uMorphNoise, vMorphP.xz * 0.55 + 0.31).r;
    float mT = vMorphK * 1.1 - 0.05;
    if (vMorphMode < 2.5 ? mN > mT : mN <= mT) discard;
  }
#endif`;
export function morphUniforms(sh) {
  Object.assign(sh.uniforms, { uMorphT: detailUniforms.uMorphT, uMorphDur: detailUniforms.uMorphDur, uMorphNoise: detailUniforms.uNoise });
}
// Schatten verwandelnder Felder: dieselbe Höhenverschiebung im Tiefenbild der Sonne
export function morphDepthMaterial() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.defines = { MORPH: '' };
  m.onBeforeCompile = (sh) => {
    morphUniforms(sh);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>${MORPH_VERT_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${MORPH_VERT_MAIN}`);
  };
  m.customProgramCacheKey = () => 'depth-morph';
  return m;
}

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
  Object.assign(sh.uniforms, { uTime: detailUniforms.uTime, uWaterLevel: detailUniforms.uWaterLevel, uWaterCol: detailUniforms.uWaterCol });
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>${VERT_PARS}
attribute float aWet;
varying float vWet;
#ifndef DETAIL
varying vec2 vWP;
#endif
#ifdef MORPH
attribute vec3 aMorphN;
attribute vec3 aMorphC;
#endif
#ifdef DETAIL
attribute vec4 aDet;
varying vec4 vDet;
#ifdef MORPH
attribute vec4 aMorphD;
#endif
#endif`)
    // weiche Übergänge: Grundfarbe (und Oberfläche) wandern mit, wenn ein Nachbar sie ändert
    .replace('#include <color_vertex>', `#include <color_vertex>
#ifdef MORPH
  vColor.rgb = mix(aMorphC, vColor.rgb, morphK());
#endif`)
    .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
#ifdef MORPH
  objectNormal = normalize(mix(aMorphN, objectNormal, morphK()));
#endif`)
    .replace('#include <project_vertex>', `#include <project_vertex>${VERT_MAIN}
  vWet = aWet;
#ifndef DETAIL
  vWP = (modelMatrix * vec4(transformed, 1.0)).xz;
#endif
#ifdef DETAIL
  vDet = aDet;
#ifdef MORPH
  vDet = mix(aMorphD, aDet, morphK());
#endif
#endif`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>${FRAG_PARS}
uniform vec3 uWaterCol;
uniform float uTime;
varying float vWet;
#ifdef DETAIL
uniform float uWaterLevel;
varying vec4 vDet;
#else
uniform sampler2D uNoise;
varying vec2 vWP;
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
  // Ufer: nasser, dunkler Sand knapp über dem Wasser; Seegrund feucht und mit wanderndem Lichtnetz (Kaustik)
  float dtUnder = smoothstep(uWaterLevel + 0.001, uWaterLevel - 0.004, vWPos.y);
  float dtWet = smoothstep(uWaterLevel + 0.032, uWaterLevel + 0.003, vWPos.y) * (1.0 - dtUnder);
  diffuseColor.rgb *= mix(1.0, 0.6, dtWet) * mix(1.0, 0.8, dtUnder);
  if (dtUnder > 0.0) {
    vec2 cp = vWPos.xz * 0.95;
    float ca1 = 1.0 - abs(texture2D(uNoise, cp + vec2(uTime * 0.026, uTime * 0.017)).r * 2.0 - 1.0);
    float ca2 = 1.0 - abs(texture2D(uNoise, cp * 1.37 + vec2(0.41 - uTime * 0.021, 0.13 + uTime * 0.029)).r * 2.0 - 1.0);
    float caus = pow(ca1, 9.0) * 0.55 + pow(ca2, 9.0) * 0.55 + pow(ca1 * ca2, 5.0) * 1.1;
    float cDep = uWaterLevel - vWPos.y;
    caus *= dtUnder * smoothstep(0.0, 0.012, cDep) * (1.0 - smoothstep(0.05, 0.16, cDep) * 0.6) * max(vWNrm.y, 0.0);
    diffuseColor.rgb *= 1.0 + caus * 1.1;
  }
#else
  // Niedrig/Mittel: Uferlinie pro Pixel (statt Treppen aus Dreiecken), hell und sandig im Flachen, dunkel in der Tiefe
  float wtK = smoothstep(0.54, 0.6, vWet);
  float wtDeep = smoothstep(0.6, 0.97, vWet);
  vec3 wtCol = mix(mix(uWaterCol * 1.12, diffuseColor.rgb, 0.3), uWaterCol * 0.62, wtDeep);
  diffuseColor.rgb = mix(diffuseColor.rgb, wtCol, wtK);
#endif`)
    // (ersetzt die Zeile, die surfaceMaterial in geo.js einfügt)
    .replace('roughnessFactor = vSurf.x;', `roughnessFactor = vSurf.x;
#ifdef DETAIL
  roughnessFactor = clamp(vSurf.x + (dtB.r - 0.5) * 0.12 - dtW * 0.15 * step(0.9, dtC.b), 0.04, 1.0);
  roughnessFactor = mix(roughnessFactor, 0.32, dtWet);
#else
  roughnessFactor = mix(roughnessFactor, 0.07, wtK);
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
#else
  // Wasser liegt am Ufer leicht schräg: als ebene Fläche beleuchten (sonst Sonnenblitze auf einzelnen Dreiecken),
  // dazu bewegte Wellen aus der Rausch-Textur (Neigung aus Nachbarwerten, ohne Ableitungen)
  if (wtK > 0.0) {
    vec2 wq = vWP * 0.55 + vec2(uTime * 0.02, uTime * 0.013);
    vec2 wr = vWP * 1.6 + vec2(-uTime * 0.035, uTime * 0.028);
    float e = 1.0 / 256.0;
    float h0 = texture2D(uNoise, wq).r + texture2D(uNoise, wr).r * 0.5;
    float hx = texture2D(uNoise, wq + vec2(e, 0.0)).r + texture2D(uNoise, wr + vec2(e, 0.0)).r * 0.5;
    float hz = texture2D(uNoise, wq + vec2(0.0, e)).r + texture2D(uNoise, wr + vec2(0.0, e)).r * 0.5;
    vec3 wn = normalize(vec3((h0 - hx) * 2.2, 1.0, (h0 - hz) * 2.2) * vec3(wtDeep * 0.7 + 0.3, 1.0, wtDeep * 0.7 + 0.3));
    normal = normalize(mix(normal, normalize((viewMatrix * vec4(wn, 0.0)).xyz), wtK));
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
// ---------- Wasser (Hoch/Ultra) ----------
// Zwei Durchgänge über dieselbe Fläche:
//  1. Durchlicht: der Seegrund dahinter wird je Farbkanal gedämpft (Rot verschwindet zuerst, tief wird es blaugrün)
//  2. Oberfläche: Streulicht im Wasser, Spiegelung (echtes Spiegelbild der Landschaft), Sonnenglitzern, Schaum
// Beide rechnen Wellen und Schaum gleich, damit Schaum den Grund verdeckt.
const WATER_COMMON = `
uniform sampler2D uNoise;
uniform float uTime;
uniform vec3 uAbsorb;
varying float vDepth;
varying vec3 vWPos;
// Schaum: Kontaktlinie am Ufer und Wellenlinien, die zum Ufer laufen
float waterFoam(vec2 P, float dep, float side) {
  float t = uTime;
  float m1 = texture2D(uNoise, P * 1.7 + vec2(t * 0.031, t * 0.017)).r;
  float m2 = texture2D(uNoise, P * 4.3 - vec2(t * 0.045, -t * 0.038)).g;
  float edge = 1.0 - smoothstep(0.0, 0.0045 + 0.004 * m1, dep);
  float ph = dep * 420.0 + t * 1.6 + m1 * 5.0;
  float lines = smoothstep(0.72, 0.98, sin(ph) * 0.5 + 0.5) * smoothstep(0.034, 0.008, dep) * smoothstep(0.35, 0.7, m1 + m2 * 0.5);
  float f = max(edge * smoothstep(0.15, 0.55, m2 + 0.3), lines * 0.75);
  return clamp(f, 0.0, 1.0) * (1.0 - side);
}
// Weglänge im Wasser (hin zum Grund und zurück) -> Dämpfung je Farbkanal
vec3 waterTrans(float dep, float side, vec3 V) {
  float cosV = clamp(abs(V.y), 0.05, 1.0);
  float cosT = sqrt(1.0 - (1.0 - cosV * cosV) / 1.77);
  float d = mix(dep, 0.16, side);
  float path = d / cosT + d;
  return exp(-uAbsorb * path);
}`;
const WATER_VERT = `
attribute float aDepth;
varying float vDepth;
varying vec3 vWPos;`;

// look (optional, je Land): absorb = Dämpfung je Farbkanal (R, G, B), deep = Farbe des Streulichts,
// mix = wie stark sie die Landesfarbe ersetzt, gain = Helligkeit des Streulichts.
// Ohne Angabe: kühles nordisches Seewasser (Rot verschwindet schnell, tief wird es blaugrün).
export function waterMaterials(color, look = {}) {
  const { absorb: k = [30, 15, 10], deep = '#2a5560', mix = 0.55, gain = 0.3 } = look;
  // Streulicht: Farbe des Landes (z. B. Seenblau), zur Tiefenfarbe gezogen
  const scatter = new THREE.Color(color).lerp(new THREE.Color(deep), mix).multiplyScalar(gain);
  const uAbsorb = { value: new THREE.Vector3(...k) };
  // 1. Durchlicht (multipliziert das Bild dahinter, Alphakanal bleibt)
  const absorb = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
    vertexShader: `${WATER_VERT}
#include <common>
#include <fog_pars_vertex>
void main() {
  vDepth = aDepth;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWPos = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`,
    fragmentShader: `#include <common>
#include <fog_pars_fragment>
${WATER_COMMON}
void main() {
  float side = step(5.0, vDepth);
  vec3 V = normalize(cameraPosition - vWPos);
  vec3 T = waterTrans(vDepth, side, V);
  float cosV = clamp(abs(V.y), 0.0, 1.0);
  float F = 0.02 + 0.98 * pow(1.0 - cosV, 5.0);
  float foam = waterFoam(vWPos.xz, vDepth, side);
  vec3 M = T * (1.0 - F) * (1.0 - foam * 0.9);
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #else
      float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    M = mix(M, vec3(1.0), fogFactor);
  #endif
  gl_FragColor = vec4(M, 1.0);
}`,
    fog: true, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  absorb.uniforms.uNoise = detailUniforms.uNoise;
  absorb.uniforms.uTime = detailUniforms.uTime;
  absorb.uniforms.uAbsorb = uAbsorb;

  // 2. Oberfläche: wird auf das gedämpfte Bild addiert
  const surface = new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.05, metalness: 0, envMapIntensity: 1,
    transparent: true, depthWrite: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
  });
  surface.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      uNoise: detailUniforms.uNoise, uTime: detailUniforms.uTime, uScatter: { value: scatter }, uAbsorb,
      uRefl: detailUniforms.uRefl, uReflMat: detailUniforms.uReflMat, uReflOn: detailUniforms.uReflOn,
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>${WATER_VERT}
uniform mat4 uReflMat;
varying vec4 vRefl;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
  vDepth = aDepth;
  vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vRefl = uReflMat * vec4(vWPos, 1.0);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
${WATER_COMMON}
uniform vec3 uScatter;
uniform sampler2D uRefl;
uniform float uReflOn;
varying vec4 vRefl;
${PERTURB}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec2 wP = vWPos.xz;
  float wT = uTime;
  float wSide = step(5.0, vDepth);
  // Wellen: große Dünung, Wind-Kräusel (gestreckt), feine Riffel – die feinen blenden mit der Entfernung aus
  float wFar = smoothstep(6.0, 26.0, length(vViewPosition));
  vec2 wWind = vec2(0.86, 0.5);
  float wave1 = texture2D(uNoise, wP * 0.42 + wWind * wT * 0.02).r;
  float wave2 = texture2D(uNoise, vec2(dot(wP, wWind) * 1.1, dot(wP, vec2(-wWind.y, wWind.x)) * 2.4) + vec2(wT * 0.05, 0.0)).r;
  float wave3 = texture2D(uNoise, wP * 2.9 + vec2(-wT * 0.041, wT * 0.033)).r;
  float wave4 = texture2D(uNoise, wP * 6.1 + vec2(wT * 0.07, wT * 0.052)).b;
  vec3 wV = normalize(cameraPosition - vWPos);
  vec3 wTr = waterTrans(vDepth, wSide, wV);
  float wFoam = waterFoam(wP, vDepth, wSide);
  // Streulicht wächst mit der Tiefe (flach: klar, tief: blaugrün)
  vec3 wBody = uScatter * (vec3(1.0) - wTr);
  diffuseColor.rgb = mix(wBody, vec3(0.86, 0.9, 0.92), wFoam);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(0.045 + 0.04 * wFar, 0.75, wFoam);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  {
    float wH = wave1 * 0.011 + wave2 * 0.0045 + wave3 * 0.0022 * (1.0 - wFar) + wave4 * 0.0008 * (1.0 - wFar);
    // am Ufer glatter (flaches Wasser), Schaum kaum Wellen
    wH *= (0.35 + 0.65 * smoothstep(0.0, 0.04, vDepth)) * (1.0 - wSide) * (1.0 - wFoam * 0.7);
    normal = dtPerturb(-vViewPosition, normal, wH);
  }`)
      // Spiegelbild statt Umgebungskarte: Bäume, Berge und Häuser erscheinen im Wasser, von den Wellen verzerrt
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
  {
    vec3 wN = inverseTransformDirection(normal, viewMatrix);
    vec2 wUv = vRefl.xy / vRefl.w + wN.xz * 0.045;
    vec3 wRefl = texture2D(uRefl, wUv).rgb;
    radiance = mix(radiance, wRefl, uReflOn * (1.0 - wSide) * (1.0 - wFoam));
  }`)
      // Nebel: das Bild dahinter ist schon vernebelt -> Oberfläche nur ausblenden
      .replace('#include <fog_fragment>', `#ifdef USE_FOG
    #ifdef FOG_EXP2
      float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #else
      float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    gl_FragColor.rgb *= 1.0 - fogFactor;
  #endif`)
      // Alpha: nur Sonnenglitzern über 1 -> Bloom (der Grund darunter hat schon Alpha 1)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
  gl_FragColor.a = clamp(max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)) - 1.6, 0.0, 1.5) * 0.6;`);
  };
  surface.customProgramCacheKey = () => 'water-surface';
  return { absorb, surface, dispose() { absorb.dispose(); surface.dispose(); } };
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
