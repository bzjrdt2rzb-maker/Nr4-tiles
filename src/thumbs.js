// Kleine 3D-Vorschaubilder der Speziallandschaften und einzigartigen Felder (statt Emoji-Symbolen)
import * as THREE from 'three';
import { skyEnvironment } from './render.js';

export function createThumbs({ makeLandmark, makeUnique, sky }) {
  const SIZE = 192;
  let r = null, scene, cam, env = null;
  const cache = new Map();

  function init() {
    if (r) return;
    const cv = document.createElement('canvas');
    cv.width = cv.height = SIZE;
    r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1);
    r.setSize(SIZE, SIZE, false);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;
    scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#eef3ff', '#7f8fb5', 1.2));
    const key = new THREE.DirectionalLight(sky?.sun || '#ffe7c7', 2.6);
    key.position.set(3, 6, 4);
    const rim = new THREE.DirectionalLight('#dbe7ff', 1.4);
    rim.position.set(-4, 3, -5);
    scene.add(key, rim);
    const pm = new THREE.PMREMGenerator(r);
    env = skyEnvironment(pm, sky);
    pm.dispose();
    scene.environment = env;
    cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  }

  function render(obj) {
    init();
    scene.add(obj);
    const box = new THREE.Box3().setFromObject(obj);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const d = sphere.radius / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2)) * 0.95;
    const dir = new THREE.Vector3(0.62, 0.72, 0.9).normalize();
    cam.position.copy(sphere.center).addScaledVector(dir, d);
    cam.lookAt(sphere.center);
    r.render(scene, cam);
    const out = document.createElement('canvas');
    out.width = out.height = SIZE;
    out.getContext('2d').drawImage(r.domElement, 0, 0);
    scene.remove(obj);
    obj.traverse((o) => { if (o.isMesh && o.userData.ownGeo) o.geometry.dispose(); });
    return out;
  }

  function get(kind, id) {
    const k = kind + ':' + id;
    if (!cache.has(k)) {
      const obj = kind === 'super' ? makeLandmark(id) : makeUnique(id);
      const canvas = render(obj);
      cache.set(k, { canvas, url: canvas.toDataURL('image/png') });
    }
    return cache.get(k);
  }

  return {
    get,
    has: (kind, id) => cache.has(kind + ':' + id),
    clear() { cache.clear(); },
  };
}
