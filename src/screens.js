// Menü mit Tabs: Spielen · Sammlung · Anleitung · Optionen
import { t, nm, applyStatic } from './i18n.js';
import { settings, onSettings, ACTIONS, DEFAULT_KEYS, keyLabel } from './settings.js';
import { ic, gi, ti, glyphMarkup } from './icons.js';
import { sfx } from './audio.js';

// Spielesammlung mit Links zu allen Spielen (Repo Nr5-spielesammlung)
const GAMES_URL = 'https://bzjrdt2rzb-maker.github.io/Nr5-spielesammlung/';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createMenu(ctx) {
  let tab = 'play';
  let sel = ctx.store.get('hexwelt-lastmode') || 'sandbox';
  let theme = null;
  let ctlTab = window.matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'mouse';
  let thumbJob = 0;
  const api = { capturingKey: null };
  const body = $('menuBody');

  const isOpen = () => !$('menu').classList.contains('hidden');
  const curTheme = () => (ctx.G ? ctx.T : theme || ctx.T);

  // ---------- Spielen ----------
  function renderPlay() {
    const T = curTheme();
    const G = ctx.G;
    const running = G && !G.over;
    const hasSave = (m, id = T.id) => !!ctx.store.get(ctx.saveKey(m, id));
    const best = ctx.store.get('hexwelt-best-' + T.id) || 0;
    const modeCard = (m, icon, name, desc) => `
      <button class="mode" role="radio" aria-checked="${sel === m}" data-mode="${m}" type="button">
        <span class="micon">${ic(icon)}</span><b>${name}</b><span class="d">${desc}</span>
        ${hasSave(m) || (running && G.mode === m) ? `<span class="savechip" title="${t('saveFound')}">${ic('cloud')}</span>` : ''}
      </button>`;
    let primary, secondary = '';
    if (running && G.mode === sel) {
      primary = `<button class="btn primary wide" data-act="resume" type="button">${ic('play')}<span>${t('resume')}</span></button>`;
      secondary = `<button class="btn secondary wide" data-act="new" type="button">${ic('flag')}<span>${t('newLand')}</span></button>`;
    } else if (hasSave(sel)) {
      primary = `<button class="btn primary wide" data-act="continue" type="button">${ic('play')}<span>${t('continueSave')}</span></button>`;
      secondary = `<button class="btn secondary wide" data-act="new" type="button">${ic('flag')}<span>${t('newLand')}</span></button>`;
    } else {
      primary = `<button class="btn primary wide" data-act="new" type="button">${ic('play')}<span>${t('newLand')}</span></button>`;
    }
    // Land-Auswahl: jedes Land hat seinen eigenen Spielstand je Modus
    const landCard = (th) => {
      const [c1, c2, c3] = th.badge || ['#a5b4fc', '#4f46e5', '#312e81'];
      return `<button class="landopt" role="radio" aria-checked="${th.id === T.id}" data-land="${th.id}" type="button">
        <span class="hexbadge" style="background:linear-gradient(160deg, ${c1}, ${c2} 60%, ${c3})">${glyphMarkup(th.glyph, th.ink || '#ffffff')}</span>
        <span class="lt"><b>${esc(nm(th, 'theme'))}</b><small>${esc(nm(th, 'blurb'))}</small></span>
        ${hasSave(sel, th.id) ? `<span class="savechip" title="${t('landSaved')}">${ic('cloud')}</span>` : ''}
      </button>`;
    };
    body.innerHTML = `<section>
      <button class="btn secondary small games-link" data-act="games" type="button" title="${t('allGames')}">${ic('back')}<span>${t('allGames')}</span></button>
      <div class="hero"><img src="icons/icon.svg" alt=""><h1 class="title" id="menuTitle">Hexwelt</h1><p>${t('tagline')}</p></div>
      <h3 class="lands-h">${t('chooseLand')}</h3>
      <div class="lands" role="radiogroup" aria-label="${t('chooseLand')}">${ctx.THEMES.map(landCard).join('')}</div>
      <div class="modes" role="radiogroup">
        ${modeCard('sandbox', 'infinity', t('sandbox'), t('sandboxDesc'))}
        ${modeCard('score', 'trophy', t('highscore'), t('highscoreDesc') + `<br>${gi('crown', 'tiny')} ${t('recordIs', { n: best })}`)}
      </div>
      <div class="actions">${primary}${secondary}</div>
    </section>`;
  }

  // ---------- Sammlung ----------
  function renderCollection() {
    const T = curTheme();
    const coll = ctx.collection(T.id);
    const th = ctx.thumbs();
    const counts = (cells) => { const c = {}; cells.forEach((x) => { c[x[2]] = (c[x[2]] || 0) + 1; }); return Object.entries(c); };
    const supers = T.supers.map((s) => {
      const built = coll.supers.includes(s.id);
      return `<li class="tile ${built ? '' : 'locked'}">
        <div class="thumb skeleton" data-kind="super" data-id="${s.id}"><img alt=""></div>
        <span class="${built ? 'done' : 'lock'}" title="${built ? t('built') : t('notBuilt')}">${ic(built ? 'check' : 'lock')}</span>
        <b>${esc(nm(T, 'super', s.id))}</b>
        <span class="sub">${counts(s.cells).map(([k, n]) => `${n}× ${ctx.tchip(k, false)}`).join(' ')} <span class="bonus">+${s.bonus}</span></span>
      </li>`;
    }).join('');
    const uniques = (T.uniques || []).map((u) => {
      const found = coll.uniques.includes(u.id);
      return `<li class="tile ${u.mult >= 3 ? 'legend' : 'rare'} ${found ? '' : 'locked'}">
        <div class="thumb skeleton" data-kind="unique" data-id="${u.id}"><img alt=""></div>
        <span class="${found ? 'done' : 'lock'}" title="${found ? t('found') : t('notFound')}">${ic(found ? 'check' : 'lock')}</span>
        <span class="rar r${u.mult >= 3 ? 3 : 2}">${t(u.mult >= 3 ? 'rarity3' : 'rarity2')}</span>
        <b>${esc(nm(T, 'unique', u.id))}</b>
        <span class="sub">${gi('star', 'tiny')}×${u.mult} ${ctx.tchip(u.likes, false)}</span>
      </li>`;
    }).join('');
    body.innerHTML = `<section>
      <h3 class="sec">${gi('blueprint')}${t('collLandmarks')}<span class="count">${coll.supers.length}/${T.supers.length} ${t('built')}</span></h3>
      ${coll.supers.length ? '' : `<p class="empty">${ic('info')}<span>${t('collEmpty')}</span></p>`}
      <ul class="grid" style="list-style:none;margin:0;padding:0">${supers}</ul>
      <h3 class="sec">${gi('gift')}${t('collUniques')}<span class="count">${coll.uniques.length}/${(T.uniques || []).length} ${t('found')}</span></h3>
      <ul class="grid" style="list-style:none;margin:0;padding:0">${uniques}</ul>
    </section>`;
    // Vorschaubilder nach und nach erzeugen (Skelett bis dahin)
    const job = ++thumbJob;
    const pending = [...body.querySelectorAll('.thumb.skeleton')];
    const fill = (el) => { const r = th.get(el.dataset.kind, el.dataset.id); el.querySelector('img').src = r.url; el.classList.remove('skeleton'); };
    pending.filter((el) => th.has(el.dataset.kind, el.dataset.id)).forEach(fill);
    const rest = pending.filter((el) => el.classList.contains('skeleton'));
    const next = () => {
      if (job !== thumbJob || !rest.length) return;
      fill(rest.shift());
      setTimeout(next, 16);
    };
    setTimeout(next, 60);
  }

  // ---------- Anleitung ----------
  // "Gebirge, Urwald, Stadt oder Schneefeld" aus den Namen des Landes
  function groupList(T, terr) {
    const names = terr.map((k) => nm(T, 'cluster', k)).filter(Boolean);
    return names.length > 1 ? names.slice(0, -1).join(', ') + ' ' + t('or') + ' ' + names[names.length - 1] : names.join('');
  }
  function kbd(k) {
    const arrows = { ArrowUp: -90, ArrowDown: 90, ArrowLeft: 180, ArrowRight: 0 };
    if (k in arrows) return `<kbd><svg class="i" aria-hidden="true" style="transform:rotate(${arrows[k]}deg)"><use href="#i-chevron"></use></svg></kbd>`;
    return `<kbd>${esc(keyLabel(k))}</kbd>`;
  }
  const padBtn = (l, c) => `<span class="padbtn" style="background:${c}">${l}</span>`;
  function renderGuide() {
    const T = curTheme();
    const terr = Object.keys(T.terrains);
    const rules = [
      [gi('star'), t('rGoal')],
      [`<span style="display:flex;gap:2px">${ic('check')}</span>`, t('rEdges')],
      [ti(terr[1] || terr[0]), t('rSplit')],
      [gi('perfect'), t('rPerfect')],
      [ti(terr.find((x) => x === 'rock') || terr[0]), t('rGroups', { list: groupList(T, terr) })],
      [gi('joker'), t('rJoker')],
      [gi('blueprint'), t('rBlueprint')],
      [gi('gift'), t('rUnique')],
    ];
    const K = settings.keys;
    const ctl = {
      touch: [[t('tTap'), t('tTapD')], [t('tTwist'), t('tTwistD')], [t('tDouble'), t('tDoubleD')], [t('tDrag'), t('tDragD')], [t('tPan'), t('tPanD')], [t('tPinch'), t('tPinchD')]],
      mouse: [[t('mMove'), t('mMoveD')], [t('mClick'), t('mClickD')], [t('mDouble'), t('mDoubleD')], [t('mRight'), t('mRightD')], [t('mRDrag'), t('mRDragD')], [t('mDrag'), t('mDragD')], [t('mWheel'), t('mWheelD')]],
      keys: ['moveUp', 'place', 'rotate', 'rotateBack', 'autoRotate', 'auto', 'cancel', 'camLeft', 'camRight', 'zoomIn', 'zoomOut', 'panUp', 'undo', 'menu'].map((a) => [
        a === 'moveUp' ? [K.moveUp, K.moveLeft, K.moveDown, K.moveRight].map((x) => kbd(x[0])).join(' ') : a === 'panUp' ? [K.panUp, K.panLeft, K.panDown, K.panRight].map((x) => kbd(x[0])).join(' ') : (a === 'undo' ? kbd('Ctrl') + ' + ' : '') + (K[a] || []).map(kbd).join(' '),
        a === 'moveUp' ? t('pStickD') : a === 'panUp' ? t('mDragD') : t('a_' + a),
      ]),
      pad: [[t('pStick'), t('pStickD')], [t('pRStick'), t('pRStickD')], [padBtn('A', '#16a34a'), t('pAD')], [padBtn('B', '#dc2626'), t('pBD')], [`${kbd('LB')} ${kbd('RB')}`, t('pLRD')], [`${kbd('L3')} ${kbd('R3')}`, t('pStickPressD')], [`${kbd('LT')} ${kbd('RT')}`, t('pTrigD')], [padBtn('Y', '#ca8a04'), t('pYD')], [kbd('Back'), t('pBackD')], [kbd('Start'), t('pStartD')]],
    };
    const tabs = [['touch', 'hand', t('cTouch')], ['mouse', 'mouse', t('cMouse')], ['keys', 'keyboard', t('cKeys')], ['pad', 'gamepad', t('cPad')]];
    body.innerHTML = `<section>
      <h3 class="sec">${ic('book')}${t('gRules')}</h3>
      <ul class="rules">${rules.map(([icn, txt]) => `<li><span class="ri">${icn}</span><p>${txt}</p></li>`).join('')}</ul>
      <h3 class="sec">${ic('move')}${t('gControls')}</h3>
      <div class="ctl-tabs" role="tablist">${tabs.map(([k, icn, l]) => `<button role="tab" type="button" data-ctl="${k}" aria-selected="${ctlTab === k}">${ic(icn)}<span>${l}</span></button>`).join('')}</div>
      <div class="ctl">${ctl[ctlTab].map(([a, b]) => `<div><span>${a}</span><span>${b}</span></div>`).join('')}</div>
      <button class="btn secondary wide" data-act="tutorial" type="button">${ic('rotateCcw')}<span>${t('restartTut')}</span></button>
    </section>`;
  }

  // ---------- Optionen ----------
  const sw = (k, label, icn) => `<div class="set-row"><span>${ic(icn)}${label}</span><button class="switch" role="switch" aria-checked="${!!settings[k]}" data-set="${k}" type="button" aria-label="${label}"></button></div>`;
  const range = (k, label, icn, min, max, step, scale = 100) => {
    const v = Math.round(settings[k] * scale);
    return `<div class="set-row"><label for="r-${k}">${ic(icn)}${label}</label><span style="display:flex;align-items:center;gap:.5rem;flex:1;justify-content:flex-end"><input id="r-${k}" type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-range="${k}" data-scale="${scale}" style="--p:${((v - min) / (max - min)) * 100}%"><span class="range-val">${v}%</span></span></div>`;
  };
  const seg = (k, opts) => `<div class="seg seg-${k}" role="radiogroup">${opts.map(([v, l]) => `<button role="radio" type="button" aria-checked="${settings[k] === v}" data-seg="${k}" data-val="${v}">${l}</button>`).join('')}</div>`;
  function renderSettings() {
    const keys = ACTIONS.map((a) => `<div class="set-row"><span>${t('a_' + a)}</span><button class="keybtn ${api.capturingKey === a ? 'wait' : ''}" type="button" data-key="${a}" aria-label="${t('a_' + a)}">${api.capturingKey === a ? `<kbd>${t('pressKey')}</kbd>` : (settings.keys[a] || []).map(kbd).join('')}</button></div>`).join('');
    body.innerHTML = `<section>
      <div class="set-group"><h3>${ic('monitor')}${t('sGraphics')}</h3>
        ${seg('quality', [['auto', t('qAuto')], ['low', t('qLow')], ['medium', t('qMedium')], ['high', t('qHigh')], ['ultra', t('qUltra')]])}
        <p class="set-hint">${t('qHint')}</p>
        ${sw('fps', t('sFps'), 'activity')}
      </div>
      <div class="set-group"><h3>${ic('volume')}${t('sAudio')}</h3>
        ${range('master', t('sMaster'), 'volume', 0, 100, 5)}
        ${range('music', t('sMusic'), 'music', 0, 100, 5)}
        ${range('sfx', t('sSfx'), 'sparkles', 0, 100, 5)}
      </div>
      <div class="set-group"><h3>${ic('access')}${t('sAccess')}</h3>
        ${sw('reduceMotion', t('sReduce'), 'eye')}
        ${sw('shake', t('sShake'), 'shake')}
        ${sw('contrast', t('sContrast'), 'layers')}
        <div class="set-row"><span>${ic('palette')}${t('sColorblind')}</span></div>
        ${seg('colorblind', [['off', t('cbOff')], ['on', t('cbOn')]])}
        ${range('uiScale', t('sScale'), 'text', 80, 150, 10)}
      </div>
      <div class="set-group"><h3>${ic('gamepad')}${t('sControls')}</h3>
        ${sw('hints', t('sHints'), 'sparkles')}
        ${sw('vibration', t('sVibration'), 'vibrate')}
        <div class="set-row"><span>${ic('keyboard')}${t('sKeys')}</span><button class="btn small secondary" data-act="resetkeys" type="button">${ic('rotateCcw')}<span>${t('sResetKeys')}</span></button></div>
        <div class="keys">${keys}</div>
      </div>
      <div class="set-group"><h3>${ic('lang')}${t('sLang')}</h3>
        ${seg('lang', [['de', 'Deutsch'], ['en', 'English']])}
      </div>
      <div class="set-group"><h3>${ic('trash')}${t('sData')}</h3>
        <button class="btn secondary wide" data-act="reset" type="button">${ic('trash')}<span>${t('sResetAll')}</span></button>
      </div>
    </section>`;
  }

  function render() {
    for (const b of document.querySelectorAll('#tabbar .tab')) b.setAttribute('aria-selected', String(b.dataset.tab === tab));
    if (tab === 'play') renderPlay();
    else if (tab === 'collection') renderCollection();
    else if (tab === 'guide') renderGuide();
    else renderSettings();
  }
  function setTab(n) {
    if (n === tab) return;
    tab = n;
    body.scrollTop = 0;
    render();
    sfx('ui');
  }

  // ---------- Ereignisse ----------
  $('tabbar').addEventListener('click', (e) => { const b = e.target.closest('.tab'); if (b) setTab(b.dataset.tab); });
  body.addEventListener('click', async (e) => {
    const el = e.target.closest('button');
    if (!el) return;
    if (el.dataset.land) { ctx.selectLand(el.dataset.land); theme = ctx.T; sfx('ui'); render(); body.querySelector(`[data-land="${el.dataset.land}"]`)?.focus(); return; }
    if (el.dataset.mode) { sel = el.dataset.mode; ctx.store.set('hexwelt-lastmode', sel); sfx('ui'); render(); body.querySelector(`[data-mode="${sel}"]`)?.focus(); return; }
    if (el.dataset.ctl) { ctlTab = el.dataset.ctl; sfx('ui'); render(); body.querySelector(`[data-ctl="${ctlTab}"]`)?.focus(); return; }
    if (el.dataset.set) { settings[el.dataset.set] = !settings[el.dataset.set]; sfx('ui'); render(); body.querySelector(`[data-set="${el.dataset.set}"]`)?.focus(); return; }
    if (el.dataset.seg) { const k = el.dataset.seg; settings[k] = el.dataset.val; sfx('ui'); render(); body.querySelector(`[data-seg="${k}"][data-val="${el.dataset.val}"]`)?.focus(); return; }
    if (el.dataset.key) { api.capturingKey = el.dataset.key; render(); body.querySelector(`[data-key="${api.capturingKey}"]`)?.focus(); return; }
    const act = el.dataset.act;
    if (act === 'resume') { api.close(); sfx('ui'); }
    else if (act === 'continue') ctx.continueSaved(sel);
    else if (act === 'games') { sfx('ui'); window.location.href = GAMES_URL; }
    else if (act === 'new') {
      const T = curTheme();
      const has = !!ctx.store.get(ctx.saveKey(sel, T.id)) && !(ctx.G && ctx.G.over && ctx.G.mode === sel);
      if (has) {
        const ok = await ctx.confirmDialog(t('confirmTitle'), t('confirmText', { mode: sel === 'score' ? t('highscore') : t('sandbox'), land: nm(T, 'theme') }), t('confirmYes'), t('confirmNo'));
        if (!ok) { body.querySelector('[data-act="new"]')?.focus(); return; }
      }
      ctx.store.set('hexwelt-lastmode', sel);
      ctx.startNew(sel);
    } else if (act === 'tutorial') ctx.restartTutorial();
    else if (act === 'resetkeys') { settings.keys = { ...DEFAULT_KEYS }; sfx('ui'); render(); }
    else if (act === 'reset') {
      const ok = await ctx.confirmDialog(t('sResetAll'), t('resetConfirm'), t('sResetAll'), t('confirmNo'));
      if (ok) { ctx.resetProgress(); ctx.toast(t('resetDone')); render(); }
    }
  });
  body.addEventListener('input', (e) => {
    const r = e.target.closest('[data-range]');
    if (!r) return;
    const v = Number(r.value);
    settings[r.dataset.range] = v / Number(r.dataset.scale);
    r.style.setProperty('--p', ((v - r.min) / (r.max - r.min)) * 100 + '%');
    r.nextElementSibling.textContent = v + '%';
  });
  body.addEventListener('change', (e) => { if (e.target.closest('[data-range]')) sfx('ui'); });
  // Tastenbelegung: nächste Taste übernehmen
  window.addEventListener('keydown', (e) => {
    if (!api.capturingKey) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const a = api.capturingKey;
    api.capturingKey = null;
    if (e.key !== 'Escape' || a === 'menu') {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      settings.keys = { ...settings.keys, [a]: [k] };
    }
    render();
    body.querySelector(`[data-key="${a}"]`)?.focus();
  }, true);
  onSettings((k) => { if (k === 'lang') { applyStatic(); if (isOpen()) render(); } });

  // ---------- öffentliche Schnittstelle ----------
  api.open = (tb) => {
    if (tb) tab = tb;
    if (ctx.G) sel = ctx.G.over ? sel : ctx.G.mode;
    render();
    ctx.openOverlay('menu');
    setTimeout(() => (body.querySelector('.btn.primary') || body.querySelector('button'))?.focus({ preventScroll: true }), 30);
  };
  api.close = () => {
    if (!ctx.G) return; // Startmenü bleibt offen, bis ein Spiel läuft
    api.capturingKey = null;
    ctx.closeOverlay('menu');
  };
  api.cycleTab = (d) => {
    const order = ['play', 'collection', 'guide', 'settings'];
    setTab(order[(order.indexOf(tab) + d + order.length) % order.length]);
    document.querySelector('#tabbar .tab[aria-selected="true"]')?.focus();
  };
  Object.defineProperty(api, 'theme', { get: () => theme, set: (v) => { theme = v; } });
  return api;
}
