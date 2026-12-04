// Einstellungen: Grafik, Audio, Steuerung, Barrierefreiheit, Sprache (robust gespeichert)
export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* egal */ } },
};

export const ACTIONS = ['place', 'rotate', 'rotateBack', 'autoRotate', 'auto', 'cancel', 'undo', 'menu', 'camLeft', 'camRight', 'zoomIn', 'zoomOut', 'moveUp', 'moveDown', 'moveLeft', 'moveRight', 'panUp', 'panDown', 'panLeft', 'panRight'];
export const DEFAULT_KEYS = {
  place: ['Enter', ' '], rotate: ['r'], rotateBack: ['f'], autoRotate: ['t'], auto: ['p'], cancel: ['Backspace'], undo: ['z'], menu: ['Escape'],
  camLeft: ['q'], camRight: ['e'], zoomIn: ['+', '='], zoomOut: ['-'],
  moveUp: ['ArrowUp'], moveDown: ['ArrowDown'], moveLeft: ['ArrowLeft'], moveRight: ['ArrowRight'],
  panUp: ['w'], panDown: ['s'], panLeft: ['a'], panRight: ['d'],
};

const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const DEFAULTS = {
  quality: 'auto', fps: false,
  master: 0.8, music: 0.35, sfx: 0.8,
  vibration: true, shake: true, reduceMotion: reduce, hints: true,
  colorblind: 'off', uiScale: 1, contrast: false,
  lang: 'de', keys: DEFAULT_KEYS,
};

const KEY = 'hexwelt-settings';
let cur = { ...DEFAULTS };
try {
  const s = JSON.parse(store.get(KEY) || '{}');
  cur = { ...DEFAULTS, ...s, keys: { ...DEFAULT_KEYS, ...(s.keys || {}) } };
} catch { /* Standardwerte */ }

const listeners = new Set();
export const settings = new Proxy(cur, {
  set(o, k, v) { o[k] = v; store.set(KEY, JSON.stringify(o)); listeners.forEach((fn) => fn(k, v)); return true; },
});
export const onSettings = (fn) => listeners.add(fn);

export function keyMatches(action, e) {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  return (settings.keys[action] || []).some((b) => b === k);
}
export function keyLabel(k) {
  const map = { ' ': 'Space', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc', Backspace: '⌫', Enter: 'Enter' };
  return map[k] || (k.length === 1 ? k.toUpperCase() : k);
}
