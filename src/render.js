// Renderer, Licht, Himmel, Wolkenmeer und Qualitätsstufen (Niedrig bis Ultra)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

// detail: realistische Oberflächen und feinere Modelle · n: Gelände-Unterteilung · water: echter Seegrund mit Wasserfläche
// grass: Grasbüschel je Flächeneinheit (0 = keins) · ao: Umgebungsverdeckung (Anteil der Auflösung, 0 = aus)
export const TIERS = {
  low: { pr: 1, shadow: 1024, soft: false, post: false, ao: false, fx: 0.45, snow: 0.35, clouds: 1, detail: 0, n: 8, water: false, grass: 0 },
  medium: { pr: 1.5, shadow: 1024, soft: true, post: false, ao: false, fx: 0.75, snow: 0.7, clouds: 2, detail: 0, n: 8, water: false, grass: 0 },
  high: { pr: 2, shadow: 2048, soft: true, post: true, ao: 0.5, fx: 1, snow: 1, clouds: 3, detail: 1, n: 12, water: true, grass: 240, refl: 0.35 },
  ultra: { pr: 2, shadow: 4096, soft: true, post: true, ao: 1, fx: 1.3, snow: 1.3, clouds: 3, detail: 1, n: 16, water: true, grass: 480, refl: 0.5 },
};
export const TIER_ORDER = ['low', 'medium', 'high', 'ultra'];
const IS_TOUCH = window.matchMedia?.('(pointer: coarse)').matches ?? false;
export const autoTier = () => (IS_TOUCH ? 'medium' : 'high');

function gradientTexture(stops, w = 4, h = 256) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// weiche, kachelbare Wolken
function cloudTexture(seed = 1) {
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  let a = seed * 9301 + 49297;
  const rnd = () => { a = (a * 9301 + 49297) % 233280; return a / 233280; };
  for (let i = 0; i < 70; i++) {
    const x = rnd() * S, y = rnd() * S, r = 30 + rnd() * 90, al = 0.08 + rnd() * 0.22;
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      g.addColorStop(0, `rgba(255,255,255,${al})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Umgebungslicht aus einem kleinen Himmel (Verlauf + Sonne) – auch für Vorschaubilder
export function skyEnvironment(pmrem, sky = {}) {
  const es = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(sky.top || '#4a64c0') }, mid: { value: new THREE.Color(sky.horizon || '#b9ccf3') }, bot: { value: new THREE.Color('#8d9cc0') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, pow(h, 0.6)) : mix(mid, bot, pow(-h, 0.5)); gl_FragColor = vec4(c, 1.0); }',
  });
  es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), mat));
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(sky.sun || '#ffe7c7').multiplyScalar(12) }));
  sunBall.position.set(4.5, 7.5, 3.5);
  es.add(sunBall);
  const tex = pmrem.fromScene(es, 0.03).texture;
  es.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return tex;
}

// Wolkendecke unter der Welt: groß genug, auch weit herausgezoomt
const CLOUD_W = 900;

export function createGfx(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.97;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // Schattenkarte nur neu zeichnen, wenn sich etwas geändert hat (sie kostet einen ganzen Durchgang durch die Welt;
  // three.js zeichnet sie sonst bei JEDEM Durchgang neu – Spiegelbild, Bild, Verschattung)
  renderer.shadowMap.autoUpdate = false;
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 220);

  // Licht: Hauptlicht (warm, Schatten), Fülllicht (kühl), Randlicht (Kontur), Himmel
  const hemi = new THREE.HemisphereLight('#e3ecff', '#7f8fb5', 0.55);
  const sun = new THREE.DirectionalLight('#ffe7c7', 2.7);
  sun.castShadow = true;
  // Ebene 1 (nicht im Spiegelbild) wirft trotzdem Schatten
  sun.shadow.camera.layers.enable(1);
  let shadowDirty = true, shadowKey = '';
  const shadowsDirty = () => { shadowDirty = true; };
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 80 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  const fill = new THREE.DirectionalLight('#9fb8ff', 0.55);
  const rim = new THREE.DirectionalLight('#e6efff', 1.0);
  scene.add(hemi, sun, sun.target, fill, fill.target, rim, rim.target);
  // Lichtblitz für große Momente (immer vorhanden, damit keine Shader neu gebaut werden)
  const flash = new THREE.PointLight('#ffe9b0', 0, 9, 1.6);
  scene.add(flash);

  const pmrem = new THREE.PMREMGenerator(renderer);
  let envTex = null, clouds = [], cloudTex = [];

  // Himmel in Weltrichtung (Hoch/Ultra): Horizont wandert mit der Kameraneigung, Dunst unter dem Horizont,
  // heller Schein um die Sonne. Niedrig/Mittel behalten den einfachen Bildschirm-Verlauf.
  const skyUniforms = {
    uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() },
    uBelow: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(10, 22, 8).normalize() },
  };
  const skyMesh = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: skyUniforms,
    vertexShader: 'varying vec3 vPos; void main(){ vPos = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uBelow; uniform vec3 uSun; uniform vec3 uSunDir; varying vec3 vPos;
      void main(){
        vec3 d = normalize(vPos);
        float h = d.y;
        vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.22, h));
        c = mix(c, uTop, smoothstep(0.18, 0.85, h));
        // unter dem Horizont: Dunst, darunter die Tiefe unter den Wolken (wie in den einfachen Stufen)
        c = mix(c, uBelow, smoothstep(0.0, -0.1, h));
        c = mix(c, uMid, smoothstep(-0.05, -0.35, h));
        c = mix(c, uTop, smoothstep(-0.3, -0.9, h));
        float s = max(dot(d, uSunDir), 0.0);
        c += uSun * (pow(s, 300.0) * 2.0 + pow(s, 24.0) * 0.18 + pow(s, 4.0) * 0.05);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  skyMesh.frustumCulled = false;
  skyMesh.renderOrder = -100;
  skyMesh.userData.noAO = true;
  skyMesh.visible = false;
  scene.add(skyMesh);

  function applySky(sky) {
    scene.background?.dispose?.();
    scene.background = gradientTexture([[0, sky.horizon], [0.45, sky.mid], [1, sky.top]]);
    scene.fog = new THREE.Fog(sky.fog, 34, 90);
    skyUniforms.uTop.value.set(sky.top); skyUniforms.uMid.value.set(sky.mid); skyUniforms.uHor.value.set(sky.horizon);
    skyUniforms.uBelow.value.set(sky.fog); skyUniforms.uSun.value.set(sky.sun);
    viewDist = -1;
    sun.color.set(sky.sun); fill.color.set(sky.fill); rim.color.set(sky.rim);
    envTex?.dispose();
    envTex = skyEnvironment(pmrem, sky);
    scene.environment = envTex;
    buildClouds(sky.clouds);
  }

  let cloudColor = '#f4f8ff';
  function buildClouds(color = cloudColor) {
    cloudColor = color;
    for (const c of clouds) { scene.remove(c); c.geometry.dispose(); c.material.dispose(); }
    cloudTex.forEach((t) => t.dispose());
    clouds = []; cloudTex = [];
    const layers = [{ y: -1.8, o: 0.32, rep: 7, sp: 0.004 }, { y: -4.5, o: 0.3, rep: 5, sp: 0.0025 }, { y: -9, o: 0.42, rep: 3.5, sp: 0.0012 }].slice(0, tier.clouds);
    layers.forEach((L, i) => {
      const tex = cloudTexture(i + 3);
      tex.repeat.set(L.rep * CLOUD_W / 260, L.rep * CLOUD_W / 260);
      cloudTex.push(tex);
      // Hoch/Ultra mischen im linearen Farbraum (Nachbearbeitung): dort wirken Wolken viel heller -> dünner
      const m = new THREE.Mesh(new THREE.PlaneGeometry(CLOUD_W, CLOUD_W).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity: L.o * (tier.detail ? 0.4 : 1), depthWrite: false }));
      m.position.y = L.y;
      m.renderOrder = -10 + i;
      m.userData.sp = L.sp;
      scene.add(m);
      clouds.push(m);
    });
  }

  // ---------- Qualitätsstufen ----------
  let tier = TIERS.medium, tierName = 'medium';
  let composer = null, bloom = null;
  let pixelRatio = 1;
  // dynamische Auflösung: Anteil der vollen Pixeldichte der Stufe (main.js senkt ihn, wenn die Bildrate nicht reicht)
  let renderScale = 1;
  const basePR = () => Math.min(window.devicePixelRatio || 1, tier.pr);
  const minScale = () => Math.min(1, 1 / basePR());          // nie unter 1 Pixel je CSS-Pixel
  // ---------- Spiegelbild für das Wasser (Hoch/Ultra) ----------
  // Die Szene wird an der Wasserfläche gespiegelt in eine kleinere Textur gerendert (ohne Wasser und Gras,
  // alles unter der Wasserfläche weggeschnitten). Das Wasser liest sie mit Wellen-Verzerrung (detail.js).
  // Wasser und Gras liegen auf Ebene 1: die Hauptkamera sieht sie, die Spiegelkamera nicht.
  camera.layers.enable(1);
  const reflRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: true });
  const reflCam = new THREE.PerspectiveCamera();
  const reflClip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
  const RN = new THREE.Vector3(0, 1, 0), rP = new THREE.Vector3(), cP = new THREE.Vector3(), rV = new THREE.Vector3();
  const rL = new THREE.Vector3(), rT = new THREE.Vector3(), rRot = new THREE.Matrix4();
  let reflLevel = null, reflU = null, waterFrame = -9, frameNo = 0;
  function setReflection(level, uniforms) {
    reflLevel = level; reflU = uniforms;
    if (reflU) reflU.uRefl.value = reflRT.texture;
  }
  // vom Wasser aufgerufen, wenn es tatsächlich gezeichnet wurde (sonst sparen wir uns das Spiegelbild)
  const markWater = () => { waterFrame = frameNo; };
  function renderReflection() {
    camera.updateMatrixWorld();
    rP.set(0, reflLevel, 0);
    cP.setFromMatrixPosition(camera.matrixWorld);
    rV.subVectors(rP, cP);
    if (rV.dot(RN) > 0) return false;           // Kamera unter Wasser
    rV.reflect(RN).negate().add(rP);
    rRot.extractRotation(camera.matrixWorld);
    rL.set(0, 0, -1).applyMatrix4(rRot).add(cP);
    rT.subVectors(rP, rL).reflect(RN).negate().add(rP);
    reflCam.position.copy(rV);
    reflCam.up.set(0, 1, 0).applyMatrix4(rRot).reflect(RN);
    reflCam.lookAt(rT);
    reflCam.far = camera.far;
    reflCam.updateMatrixWorld();
    reflCam.projectionMatrix.copy(camera.projectionMatrix);
    reflCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    reflU.uReflMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(reflCam.projectionMatrix).multiply(reflCam.matrixWorldInverse);
    reflClip[0].constant = -(reflLevel - 0.004);
    const clip = renderer.clippingPlanes, nu = renderer.shadowMap.needsUpdate;
    renderer.clippingPlanes = reflClip;
    renderer.shadowMap.needsUpdate = false;       // Schatten aus dem letzten Bild genügen (das Bild selbst erneuert sie)
    skyMesh.position.copy(reflCam.position);
    const rt = renderer.getRenderTarget();
    renderer.setRenderTarget(reflRT);
    renderer.render(scene, reflCam);
    renderer.setRenderTarget(rt);
    renderer.clippingPlanes = clip;
    renderer.shadowMap.needsUpdate = nu;
    skyMesh.position.copy(camera.position);
    return true;
  }
  const sizeRefl = () => {
    const sc = tier.refl || 0;
    const w = Math.max(1, Math.round(window.innerWidth * pixelRatio * sc)), h = Math.max(1, Math.round(window.innerHeight * pixelRatio * sc));
    if (sc > 0) reflRT.setSize(w, h); else reflRT.setSize(1, 1);
  };

  const sizeAll = () => {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h);
    if (composer) { composer.setPixelRatio(pixelRatio); composer.setSize(w, h); }
    sizeRefl();
  };
  function setTier(name) {
    tierName = name;
    tier = TIERS[name];
    renderScale = 1;
    pixelRatio = basePR();
    const type = tier.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    if (renderer.shadowMap.type !== type) {
      renderer.shadowMap.type = type;
      scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.needsUpdate = true; }); });
    }
    if (sun.shadow.mapSize.x !== tier.shadow) {
      sun.shadow.mapSize.set(tier.shadow, tier.shadow);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    // Licht: in den realistischen Stufen kräftigere Sonne und dunklere, kühlere Schatten
    const real = tier.detail > 0;
    hemi.intensity = real ? 0.34 : 0.55;
    sun.intensity = real ? 3.1 : 2.7;
    fill.intensity = real ? 0.24 : 0.55;
    rim.intensity = real ? 0.45 : 1.0;
    renderer.toneMappingExposure = real ? 0.9 : 0.97;
    skyMesh.visible = real;
    if (composer) {
      // die Durchgänge haben eigene Puffer (Verschattung, Bloom) – sonst bleiben sie bei jedem Wechsel liegen
      for (const p of composer.passes) p.dispose?.();
      composer.dispose(); composer = null; bloom = null;
    }
    if (tier.post) {
      // Kantenglättung: bei hoher Pixeldichte reichen 2 Abtastungen (spart viel Speicher und Bandbreite auf Tablets)
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: pixelRatio >= 1.5 ? 2 : 4 });
      composer = new EffectComposer(renderer, rt);
      composer.addPass(new RenderPass(scene, camera));
      if (tier.ao) {
        const ao = new GTAOPass(scene, camera, window.innerWidth, window.innerHeight);
        // Hoch: Verschattung in halber Auflösung (günstiger), Ultra: volle Auflösung
        const aoRes = tier.ao;
        const setAoSize = ao.setSize.bind(ao);
        ao.setSize = (w, h) => setAoSize(Math.max(1, Math.round(w * aoRes)), Math.max(1, Math.round(h * aoRes)));
        ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.4, thickness: 1, scale: 1 });
        ao.blendIntensity = 0.85;
        // Sprites, Partikel und durchsichtige Flächen werfen keine Verschattung.
        // Den Hintergrund ebenfalls ausblenden: three.js zeichnet ihn sonst als 2x2-Fläche
        // mit dem Normalen-Material mitten in die Welt (dunkles Viereck am Ursprung).
        ao.overrideVisibility = function () {
          const cache = this._visibilityCache;
          this._bg = this.scene.background;
          this.scene.background = null;
          this.scene.traverse((o) => {
            cache.set(o, o.visible);
            if (o.isPoints || o.isLine || o.isSprite || o.userData.noAO || (o.material && [].concat(o.material).some((m) => m.transparent))) o.visible = false;
          });
        };
        const restore = ao.restoreVisibility;
        ao.restoreVisibility = function () { restore.call(this); this.scene.background = this._bg; };
        composer.addPass(ao);
      }
      bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), 0.55, 0.4, 0);
      // Bloom nur für Leuchtendes: die Materialien schreiben ihre Leuchtstärke in Alpha (> 1)
      bloom.materialHighPassFilter.fragmentShader = `
        uniform sampler2D tDiffuse; varying vec2 vUv;
        void main() {
          vec4 t = texture2D(tDiffuse, vUv);
          float e = clamp(t.a - 1.0, 0.0, 2.0);
          gl_FragColor = vec4(min(t.rgb, vec3(4.0)) * e * 0.12, 1.0);
        }`;
      bloom.materialHighPassFilter.needsUpdate = true;
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
    }
    buildClouds();
    sizeAll();
    shadowDirty = true;
  }
  window.addEventListener('resize', sizeAll);

  const camFwd = new THREE.Vector3();
  // Sichtweite an den Kamera-Abstand anpassen (weit rauszoomen)
  let viewDist = -1;
  function fitView(dist) {
    if (Math.abs(dist - viewDist) < 0.5) return;
    viewDist = dist;
    if (scene.fog) { scene.fog.near = Math.max(34, dist * 1.15 + 14); scene.fog.far = Math.max(90, dist * 2.6 + 50); }
    const far = Math.max(220, dist * 3.2 + 160);
    if (Math.abs(camera.far - far) > 1) { camera.far = far; camera.updateProjectionMatrix(); }
    // Schattenbereich wächst mit (in Stufen, damit die Schattenkarte nicht ständig neu passt)
    const ext = Math.max(20, Math.ceil((dist * 0.85) / 5) * 5);
    const sc = sun.shadow.camera;
    if (sc.right !== ext) {
      Object.assign(sc, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 60 + ext * 2.4 });
      sc.updateProjectionMatrix();
    }
  }
  const SUN_DIR = new THREE.Vector3(10, 22, 8).normalize();
  function frame(dt, target, dist = 16) {
    fitView(dist);
    const ext = sun.shadow.camera.right;
    const sunD = 26 + Math.max(0, ext - 20);
    // Schattenbereich folgt der Kamera in Schritten: dazwischen bleibt die Schattenkarte gültig
    const step = Math.max(2, ext / 8);
    const sx = Math.round(target.x / step) * step, sz = Math.round(target.z / step) * step;
    sun.position.set(sx + SUN_DIR.x * sunD, target.y + SUN_DIR.y * sunD, sz + SUN_DIR.z * sunD);
    sun.target.position.set(sx, target.y, sz);
    const sk = sx + ',' + sz + ',' + ext + ',' + target.y.toFixed(2);
    if (sk !== shadowKey) { shadowKey = sk; shadowDirty = true; }
    if (shadowDirty) { renderer.shadowMap.needsUpdate = true; shadowDirty = false; }
    fill.position.set(target.x - 12, 9, target.z - 7);
    fill.target.position.copy(target);
    camera.getWorldDirection(camFwd);
    rim.position.set(target.x + camFwd.x * 14, 7, target.z + camFwd.z * 14);
    rim.target.position.copy(target);
    skyMesh.position.copy(camera.position);
    for (const c of clouds) {
      c.position.x = target.x; c.position.z = target.z;
      c.material.map.offset.set(target.x / CLOUD_W * c.material.map.repeat.x + performance.now() * c.userData.sp * 0.001, -target.z / CLOUD_W * c.material.map.repeat.y);
    }
    if (flash.intensity > 0.01) flash.intensity *= Math.exp(-dt * 5); else flash.intensity = 0;
    frameNo++;
    if (reflU) {
      const on = tier.refl > 0 && reflLevel != null && frameNo - waterFrame <= 2 && renderReflection();
      reflU.uReflOn.value = on ? 1 : 0;
    }
    if (composer) composer.render(dt); else renderer.render(scene, camera);
  }
  function flashAt(x, y, z, power = 30) { flash.position.set(x, y, z); flash.intensity = power; }
  // Auflösung anpassen; liefert true, wenn sich etwas geändert hat
  function setRenderScale(sc) {
    sc = Math.max(minScale(), Math.min(1, sc));
    const pr = Math.round(basePR() * sc * 100) / 100;
    if (Math.abs(pr - pixelRatio) < 0.04) return false;
    renderScale = sc;
    pixelRatio = pr;
    sizeAll();
    return true;
  }

  return {
    renderer, scene, camera, sun, applySky, setTier, frame, flashAt, setReflection, markWater, shadowsDirty,
    get tierName() { return tierName; }, get tier() { return tier; },
    get pixelRatio() { return pixelRatio; }, get composer() { return composer; },
    setRenderScale, get renderScale() { return renderScale; }, get minRenderScale() { return minScale(); },
  };
}
