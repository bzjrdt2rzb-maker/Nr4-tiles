// Klang ohne Audiodateien: Effekte und ruhige Hintergrundmusik werden per WebAudio erzeugt.
import { settings, onSettings } from './settings.js';

let ac = null, master, musicBus, sfxBus, delay, noiseBuf;
const PENTA = [0, 2, 4, 7, 9];

function init() {
  if (ac) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ac = new AC();
  master = ac.createGain();
  musicBus = ac.createGain();
  sfxBus = ac.createGain();
  // weicher Hall über eine Rückkopplungs-Verzögerung
  delay = ac.createDelay(1);
  delay.delayTime.value = 0.32;
  const fb = ac.createGain(); fb.gain.value = 0.38;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
  const wet = ac.createGain(); wet.gain.value = 0.35;
  delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(wet); wet.connect(master);
  musicBus.connect(master); sfxBus.connect(master);
  musicBus.connect(delay); sfxBus.connect(delay);
  master.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVolumes();
  return true;
}

function applyVolumes() {
  if (!ac) return;
  const t = ac.currentTime;
  master.gain.setTargetAtTime(settings.master, t, 0.05);
  musicBus.gain.setTargetAtTime(settings.music * 0.5, t, 0.2);
  sfxBus.gain.setTargetAtTime(settings.sfx, t, 0.05);
}
onSettings((k) => { if (k === 'master' || k === 'music' || k === 'sfx') { applyVolumes(); if (k === 'music' && settings.music > 0) startMusic(); } });

// Erster Kontakt schaltet Ton frei (Browser-Regel)
export function unlockAudio() {
  if (!init()) return;
  if (ac.state === 'suspended') ac.resume();
  startMusic();
}
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  if (document.hidden) ac.suspend(); else ac.resume();
});

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

function tone(freq, { type = 'sine', at = 0, dur = 0.3, vol = 0.3, attack = 0.005, bus = sfxBus, glide = 0, detune = 0 } = {}) {
  const t = ac.currentTime + at;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * glide), t + dur);
  o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus);
  o.start(t); o.stop(t + dur + 0.05);
}
function noise({ at = 0, dur = 0.15, vol = 0.2, freq = 1800, q = 0.8, type = 'bandpass' } = {}) {
  const t = ac.currentTime + at;
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(sfxBus);
  s.start(t); s.stop(t + dur + 0.05);
}
const bell = (n, at = 0, vol = 0.18, bus = sfxBus) => {
  tone(midi(n), { type: 'sine', at, dur: 1.1, vol, bus });
  tone(midi(n + 12), { type: 'sine', at, dur: 0.5, vol: vol * 0.35, bus });
  tone(midi(n) * 2.76, { type: 'sine', at, dur: 0.25, vol: vol * 0.12, bus });
};

export function sfx(name, n = 0) {
  if (!ac || ac.state !== 'running' || settings.sfx <= 0 || settings.master <= 0) return;
  switch (name) {
    case 'place':
      noise({ dur: 0.12, vol: 0.25, freq: 2600, q: 0.6 });
      tone(150, { type: 'sine', dur: 0.18, vol: 0.35, glide: 0.45 });
      for (let i = 0; i < Math.min(n, 6); i++) bell(72 + PENTA[i % 5] + 12 * Math.floor(i / 5), 0.05 + i * 0.05, 0.08);
      break;
    case 'rotate': noise({ dur: 0.05, vol: 0.18, freq: 4200, q: 3 }); tone(880, { type: 'triangle', dur: 0.06, vol: 0.06 }); break;
    case 'hover': tone(1320, { type: 'sine', dur: 0.04, vol: 0.025 }); break;
    case 'ui': tone(660, { type: 'triangle', dur: 0.07, vol: 0.08 }); noise({ dur: 0.03, vol: 0.06, freq: 5000, q: 2 }); break;
    case 'invalid': tone(220, { type: 'square', dur: 0.14, vol: 0.05, glide: 0.7 }); tone(196, { type: 'square', at: 0.09, dur: 0.16, vol: 0.05, glide: 0.7 }); break;
    case 'perfect': bell(88, 0.12, 0.12); bell(93, 0.2, 0.1); break;
    case 'core': [76, 79, 83].forEach((m, i) => bell(m, 0.1 + i * 0.08, 0.1)); break;
    case 'landmark':
      [72, 76, 79, 84, 88].forEach((m, i) => bell(m, i * 0.09, 0.16));
      noise({ at: 0.35, dur: 0.9, vol: 0.06, freq: 7000, q: 0.5, type: 'highpass' });
      tone(midi(48), { type: 'triangle', dur: 1.4, vol: 0.12 });
      break;
    case 'reward':
      for (let i = 0; i < 8; i++) bell(79 + PENTA[i % 5] + (i >= 5 ? 12 : 0), i * 0.06, 0.08);
      tone(midi(55), { type: 'triangle', dur: 1.2, vol: 0.1 });
      break;
    case 'gameover': [67, 64, 60, 55].forEach((m, i) => tone(midi(m), { type: 'triangle', at: i * 0.18, dur: 0.5, vol: 0.12 })); break;
    case 'start': [60, 67, 72].forEach((m, i) => bell(m + 12, i * 0.1, 0.1)); break;
    default: break;
  }
}

// ---------- Hintergrundmusik: ruhige Glocken über weichen Flächen ----------
let musicOn = false, nextNote = 0, nextChord = 0, chordIdx = 0;
const CHORDS = [[57, 64, 69, 72], [53, 60, 65, 69], [55, 62, 67, 71], [52, 59, 64, 67]];
function pad(notes, at, dur) {
  for (const n of notes) {
    const t = ac.currentTime + at;
    const o = ac.createOscillator(), o2 = ac.createOscillator();
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    const g = ac.createGain();
    o.type = 'triangle'; o2.type = 'sine';
    o.frequency.value = midi(n); o2.frequency.value = midi(n) * 1.003;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.03, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(musicBus);
    o.start(t); o2.start(t); o.stop(t + dur + 0.1); o2.stop(t + dur + 0.1);
  }
}
function startMusic() {
  if (!ac || musicOn || settings.music <= 0) return;
  musicOn = true;
  nextNote = ac.currentTime + 1.5;
  nextChord = ac.currentTime + 0.2;
  const tick = () => {
    if (!ac) return;
    if (settings.music <= 0) { musicOn = false; return; }
    const now = ac.currentTime;
    if (ac.state === 'running') {
      if (now > nextChord - 0.1) {
        pad(CHORDS[chordIdx % CHORDS.length], nextChord - now, 9.5);
        chordIdx++;
        nextChord += 8;
      }
      if (now > nextNote - 0.1) {
        const ch = CHORDS[(chordIdx + CHORDS.length - 1) % CHORDS.length];
        const n = ch[Math.floor(Math.random() * ch.length)] + 12 + (Math.random() < 0.3 ? 12 : 0);
        bell(n, nextNote - now, 0.05 + Math.random() * 0.04, musicBus);
        nextNote += 0.9 + Math.random() * 2.4;
      }
    } else { nextNote = now + 1; nextChord = now + 0.5; }
    setTimeout(tick, 250);
  };
  tick();
}

// Vibration (wo vorhanden)
export function haptic(pattern) {
  if (!settings.vibration || !navigator.vibrate) return;
  try { navigator.vibrate(pattern); } catch { /* egal */ }
}
