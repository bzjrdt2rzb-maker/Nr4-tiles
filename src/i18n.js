// Texte (Deutsch / Englisch)
import { settings } from './settings.js';

const DE = {
  tagline: 'Endlos Land bauen – Feld für Feld',
  allGames: 'Spielesammlung',
  loading: 'Lade 3D-Welt …', loadEngine: 'Lade 3D-Engine …', loadWorld: 'Baue das Land …', loadLook: 'Bereite Licht und Landschaft vor …', loadReady: 'Fertig!',
  loadSave: 'Dein Land wird geladen …', loadSaveFail: 'Spielstand konnte nicht geladen werden.',
  loadFail: 'Laden fehlgeschlagen. Prüfe deine Internetverbindung.', retry: 'Erneut versuchen',
  tip1: 'Gleiche Landschaften nebeneinander geben Punkte.', tip2: 'Halbe Felder sind perfekt für Übergänge.', tip3: 'Baupläne werden zu Speziallandschaften mit großem Bonus.',
  tip4: 'Felder, die rundum von ihrer Art umgeben sind, wachsen zu Gebirgen, Städten oder Meeren.', tip5: 'Der Joker passt sich jeder Nachbarseite an.',
  score: 'Punkte', reward: 'Nächstes einzigartiges Feld', energy: 'Bauenergie', record: 'Rekord',
  energyHint: 'Jedes Teil kostet 1 Energie. Gute Platzierungen und Speziallandschaften laden auf.',
  menu: 'Menü', undo: 'Rückgängig', rotate: 'Drehen', cancel: 'Vorschau entfernen', place: 'Setzen', current: 'Aktuelles Teil – antippen zum Drehen', next: 'Als Nächstes',
  sandbox: 'Sandbox', highscore: 'Highscore',
  sandboxDesc: 'Frei bauen, ohne Ende, mit Rückgängig.', highscoreDesc: 'Jedes Teil kostet Energie. Gute Platzierungen laden auf. Bei 0 ist Schluss.',
  tabPlay: 'Spielen', tabCollection: 'Sammlung', tabGuide: 'Anleitung', tabSettings: 'Optionen',
  chooseLand: 'Land wählen', landSaved: 'Spielstand vorhanden',
  resume: 'Weiterspielen', continueSave: 'Spielstand fortsetzen', newLand: 'Neues Land starten', saveFound: 'Spielstand vorhanden', recordIs: 'Rekord: {n}',
  confirmTitle: 'Neues Land starten?', confirmText: 'Dein gespeicherter {mode}-Spielstand in {land} wird dabei ersetzt. Andere Länder behalten ihren Stand.', confirmYes: 'Neu starten', confirmNo: 'Abbrechen',
  collLandmarks: 'Speziallandschaften', collUniques: 'Einzigartige Felder', built: 'gebaut', found: 'gefunden', notBuilt: 'Noch nicht gebaut', notFound: 'Noch nicht gefunden',
  collEmpty: 'Setz einen Bauplan ab und füll ihn – dann erscheint hier deine erste Speziallandschaft.',
  recipe: '{n}× {t}', bonusPts: '+{n} Punkte', nextTo: 'neben {t}', multShort: '×{n} Punkte',
  rarity2: 'Selten', rarity3: 'Legendär',
  gRules: 'Regeln', gControls: 'Steuerung', restartTut: 'Einführung neu starten',
  rGoal: 'Gleiche Landschaften aneinanderlegen. Jede Kante, an der beide Seiten gleich sind, gibt 1 Punkt.',
  rEdges: 'Die Vorschau zeigt jede Kante: durchgehender Strich = passt, Kreuz = passt nicht.',
  rSplit: 'Halbe Felder: Jede Seite zählt für sich – so baust du Übergänge.',
  rPerfect: 'Perfekt: Passen alle Kanten eines Teils, gibt es 2 Punkte extra.',
  rGroups: 'Große Gruppen: Felder, die rundum von ihrer Art umgeben sind, werden zu {list} (+3).', or: 'oder',
  rJoker: 'Der Joker passt sich an jede Nachbarseite an.',
  rBlueprint: 'Baupläne kommen ab und zu im Stapel. Setz den Rahmen ab und füll ihn mit Feldern, auf denen die angezeigte Landschaft vorkommt – halbe Felder reichen.',
  rUnique: 'Einzigartige Felder gibt es als Belohnung, wenn der Geschenk-Balken voll ist. Kanten zu ihrer Lieblings-Landschaft zählen mehrfach.',
  cTouch: 'Touch', cMouse: 'Maus', cKeys: 'Tastatur', cPad: 'Controller',
  tTap: 'Feld antippen', tTapD: 'Vorschau zeigen', tTwist: 'Ein Finger wischen / Vorschau antippen', tTwistD: 'Teil drehen', tDouble: 'Vorschau doppelt antippen', tDoubleD: 'optimal drehen',
  tDrag: 'Zwei Finger ziehen', tDragD: 'Karte verschieben', tPan: 'Zwei Finger spreizen', tPanD: 'zoomen', tPinch: 'Zwei Finger drehen', tPinchD: 'Karte drehen',
  mMove: 'Maus bewegen', mMoveD: 'Vorschau folgt', mClick: 'Linksklick', mClickD: 'Vorschau festhalten, Klick darauf setzt', mDouble: 'Doppelklick', mDoubleD: 'optimal drehen', mRight: 'Rechtsklick', mRightD: 'Teil drehen',
  mRDrag: 'Rechts ziehen', mRDragD: 'Kamera drehen', mDrag: 'Links ziehen', mDragD: 'Karte verschieben', mWheel: 'Mausrad', mWheelD: 'zoomen',
  pStick: 'Linker Stick / Steuerkreuz', pStickD: 'Vorschau bewegen', pRStick: 'Rechter Stick', pRStickD: 'Kamera drehen', pA: 'A', pAD: 'setzen',
  pB: 'B', pBD: 'Vorschau weg', pLR: 'LB / RB', pLRD: 'Teil drehen', pTrig: 'LT / RT', pTrigD: 'zoomen', pStickPressD: 'optimal drehen', pY: 'Y', pYD: 'rückgängig', pBackD: 'Auto-Bau an/aus', pStart: 'Start', pStartD: 'Menü',
  sGraphics: 'Grafik', sQuality: 'Qualität', qAuto: 'Auto', qLow: 'Niedrig', qMedium: 'Mittel', qHigh: 'Hoch', qUltra: 'Ultra', sFps: 'FPS anzeigen',
  qHint: 'Hoch und Ultra nutzen Leuchteffekte und Umgebungsverdeckung. Auto senkt die Stufe, wenn es ruckelt.',
  sAudio: 'Audio', sMaster: 'Gesamt', sMusic: 'Musik', sSfx: 'Effekte',
  sControls: 'Steuerung', sVibration: 'Vibration', sKeys: 'Tastenbelegung', sResetKeys: 'Standard', pressKey: 'Taste drücken …',
  sAccess: 'Barrierefreiheit', sReduce: 'Bewegung reduzieren', sShake: 'Bildschirmwackeln', sHints: 'Beste Plätze zeigen', sColorblind: 'Farbenblind-Modus', cbOff: 'Aus', cbOn: 'Blau/Orange',
  sContrast: 'Hoher Kontrast', sScale: 'UI-Größe', sLang: 'Sprache',
  sData: 'Daten', sResetAll: 'Fortschritt löschen', resetConfirm: 'Alle Spielstände, Rekorde und die Sammlung löschen?', resetDone: 'Fortschritt gelöscht',
  a_place: 'Setzen', a_rotate: 'Drehen', a_rotateBack: 'Zurückdrehen', a_autoRotate: 'Optimal drehen', a_auto: 'Auto-Bau an/aus', a_cancel: 'Vorschau weg', a_undo: 'Rückgängig (mit Strg)', a_menu: 'Menü',
  a_camLeft: 'Kamera links', a_camRight: 'Kamera rechts', a_zoomIn: 'Zoom +', a_zoomOut: 'Zoom −',
  a_moveUp: 'Vorschau hoch', a_moveDown: 'Vorschau runter', a_moveLeft: 'Vorschau links', a_moveRight: 'Vorschau rechts',
  a_panUp: 'Karte hoch', a_panDown: 'Karte runter', a_panLeft: 'Karte links', a_panRight: 'Karte rechts',
  rwTag: 'Einzigartiges Feld', rwDesc: 'Jede Kante zu {t} gibt {n} Punkte statt 1. Das Feld ist dein nächstes Teil.', rwClaim: 'Feld einsammeln', rwNew: 'Neu in deiner Sammlung',
  goTitle: 'Energie leer', goSub: 'Starke Runde! So hast du gebaut:', goNew: 'Neuer Rekord!', goPlaced: 'Teile gesetzt', goLand: 'Speziallandschaften', goBest: 'Rekord',
  goAgain: 'Nochmal spielen', goMenu: 'Zum Menü',
  pieceSplit: 'Geteilt', pieceJoker: 'Joker – passt überall', pieceBlueprint: 'Bauplan: {n}', half: '½',
  errTaken: 'Feld ist schon belegt', errFree: 'Der Bauplan braucht freie Felder', errTouch: 'Muss an dein Land angrenzen', errNeed: 'Hier muss {t} auf dem Feld sein',
  perfect: 'Perfekt!', core: 'Kern', landmarkDone: '{n} entstanden!', landmarkSub: '+{p} Punkte · +{e} Energie', newLandToast: 'Neues Land: {n}',
  saved: 'Gespeichert', offline: 'Offline – dein Spiel läuft weiter', online: 'Wieder online',
  autoQuality: 'Grafik automatisch auf „{q}“ gesenkt', fps: 'FPS',
  tutSkip: 'Überspringen', tutNext: 'Verstanden', tutStep: 'Schritt {a} von {b}',
  tut1t: 'Tippe auf ein leuchtendes Feld neben deinem Land. Goldene Felder bringen die meisten Punkte.', tut1m: 'Klicke auf ein leuchtendes Feld neben deinem Land. Goldene Felder bringen die meisten Punkte.', tut1k: 'Mit den Pfeiltasten wählst du ein Feld neben deinem Land.',
  tut2t: 'Drehen: mit einem Finger nach links oder rechts wischen oder die Vorschau antippen. Doppeltippen dreht optimal. Die Karte bewegst du mit zwei Fingern.', tut2m: 'Drehen: Rechtsklick oder Taste R. Doppelklick oder Taste T dreht optimal.',
  tut3: 'Striche zeigen passende Kanten, Kreuze unpassende. Gleiche Landschaften geben Punkte.',
  tut4t: 'Tippe auf „Setzen“, wenn es passt.', tut4m: 'Klicke auf die Vorschau, um das Teil zu setzen.',
  noSpot: 'Gerade gibt es keinen passenden Platz.', noFit: 'Passt hier in keiner Drehung.', bestRot: 'Beste Drehung · +{n}', alreadyBest: 'Schon optimal', fitsSlot: 'passt in Bauplan',
  auto: 'Auto', autoTitle: 'Auto-Bau: das Spiel setzt selbst', autoPause: 'Pause', autoPauseTitle: 'Auto-Bau pausieren', autoSpeed: 'Tempo des Auto-Baus',
  autoOn: 'Auto-Bau läuft – Pause jederzeit', autoOff: 'Auto-Bau pausiert – du spielst weiter', autoStuck: 'Auto-Bau angehalten: kein Platz für dieses Teil.',
  tut5: 'Super! Baupläne und Belohnungen siehst du in der Sammlung.',
  close: 'Schließen', on: 'An', off: 'Aus',
};

const EN = {
  tagline: 'Build land endlessly – tile by tile',
  allGames: 'Game collection',
  loading: 'Loading 3D world …', loadEngine: 'Loading 3D engine …', loadWorld: 'Building the land …', loadLook: 'Preparing light and landscape …', loadReady: 'Ready!',
  loadSave: 'Loading your land …', loadSaveFail: 'Could not load the saved game.',
  loadFail: 'Loading failed. Please check your internet connection.', retry: 'Try again',
  tip1: 'Matching landscapes next to each other score points.', tip2: 'Split tiles are perfect for transitions.', tip3: 'Blueprints turn into landmarks with a big bonus.',
  tip4: 'Tiles surrounded by their own kind grow into mountain ranges, towns or seas.', tip5: 'The joker adapts to every neighbouring side.',
  score: 'Score', reward: 'Next unique tile', energy: 'Build energy', record: 'Record',
  energyHint: 'Every tile costs 1 energy. Good placements and landmarks recharge it.',
  menu: 'Menu', undo: 'Undo', rotate: 'Rotate', cancel: 'Remove preview', place: 'Place', current: 'Current tile – tap to rotate', next: 'Up next',
  sandbox: 'Sandbox', highscore: 'Highscore',
  sandboxDesc: 'Build freely, endlessly, with undo.', highscoreDesc: 'Every tile costs energy. Good placements recharge it. At 0 the run ends.',
  tabPlay: 'Play', tabCollection: 'Collection', tabGuide: 'Guide', tabSettings: 'Options',
  chooseLand: 'Choose land', landSaved: 'Saved game',
  resume: 'Resume', continueSave: 'Continue saved game', newLand: 'Start new land', saveFound: 'Saved game', recordIs: 'Record: {n}',
  confirmTitle: 'Start a new land?', confirmText: 'Your saved {mode} game in {land} will be replaced. Other lands keep their progress.', confirmYes: 'Start new', confirmNo: 'Cancel',
  collLandmarks: 'Landmarks', collUniques: 'Unique tiles', built: 'built', found: 'found', notBuilt: 'Not built yet', notFound: 'Not found yet',
  collEmpty: 'Place a blueprint and fill it – your first landmark will appear here.',
  recipe: '{n}× {t}', bonusPts: '+{n} points', nextTo: 'next to {t}', multShort: '×{n} points',
  rarity2: 'Rare', rarity3: 'Legendary',
  gRules: 'Rules', gControls: 'Controls', restartTut: 'Restart introduction',
  rGoal: 'Place matching landscapes next to each other. Every edge where both sides match scores 1 point.',
  rEdges: 'The preview marks every edge: solid bar = match, cross = mismatch.',
  rSplit: 'Split tiles: each side counts on its own – perfect for transitions.',
  rPerfect: 'Perfect: if all edges of a tile match, you get 2 bonus points.',
  rGroups: 'Big groups: tiles surrounded by their own kind become {list} (+3).', or: 'or',
  rJoker: 'The joker adapts to every neighbouring side.',
  rBlueprint: 'Blueprints show up in the stack now and then. Place the frame and fill it with tiles that contain the shown landscape – split tiles count.',
  rUnique: 'Unique tiles are rewards when the gift bar is full. Edges to their favourite landscape count multiple times.',
  cTouch: 'Touch', cMouse: 'Mouse', cKeys: 'Keyboard', cPad: 'Controller',
  tTap: 'Tap a tile', tTapD: 'show preview', tTwist: 'Swipe one finger / tap preview', tTwistD: 'rotate tile', tDouble: 'Double-tap preview', tDoubleD: 'best rotation',
  tDrag: 'Drag two fingers', tDragD: 'move map', tPan: 'Spread two fingers', tPanD: 'zoom', tPinch: 'Twist two fingers', tPinchD: 'rotate map',
  mMove: 'Move mouse', mMoveD: 'preview follows', mClick: 'Left click', mClickD: 'pin preview, click it to place', mDouble: 'Double click', mDoubleD: 'best rotation', mRight: 'Right click', mRightD: 'rotate tile',
  mRDrag: 'Right drag', mRDragD: 'rotate camera', mDrag: 'Left drag', mDragD: 'move map', mWheel: 'Mouse wheel', mWheelD: 'zoom',
  pStick: 'Left stick / D-pad', pStickD: 'move preview', pRStick: 'Right stick', pRStickD: 'rotate camera', pA: 'A', pAD: 'place',
  pB: 'B', pBD: 'remove preview', pLR: 'LB / RB', pLRD: 'rotate tile', pTrig: 'LT / RT', pTrigD: 'zoom', pStickPressD: 'best rotation', pY: 'Y', pYD: 'undo', pBackD: 'auto build on/off', pStart: 'Start', pStartD: 'menu',
  sGraphics: 'Graphics', sQuality: 'Quality', qAuto: 'Auto', qLow: 'Low', qMedium: 'Medium', qHigh: 'High', qUltra: 'Ultra', sFps: 'Show FPS',
  qHint: 'High and Ultra add glow and ambient occlusion. Auto lowers the level when it stutters.',
  sAudio: 'Audio', sMaster: 'Master', sMusic: 'Music', sSfx: 'Effects',
  sControls: 'Controls', sVibration: 'Vibration', sKeys: 'Key bindings', sResetKeys: 'Default', pressKey: 'Press a key …',
  sAccess: 'Accessibility', sReduce: 'Reduce motion', sShake: 'Screen shake', sHints: 'Show best spots', sColorblind: 'Colour-blind mode', cbOff: 'Off', cbOn: 'Blue/Orange',
  sContrast: 'High contrast', sScale: 'UI size', sLang: 'Language',
  sData: 'Data', sResetAll: 'Delete progress', resetConfirm: 'Delete all saved games, records and the collection?', resetDone: 'Progress deleted',
  a_place: 'Place', a_rotate: 'Rotate', a_rotateBack: 'Rotate back', a_autoRotate: 'Best rotation', a_auto: 'Auto build on/off', a_cancel: 'Remove preview', a_undo: 'Undo (with Ctrl)', a_menu: 'Menu',
  a_camLeft: 'Camera left', a_camRight: 'Camera right', a_zoomIn: 'Zoom +', a_zoomOut: 'Zoom −',
  a_moveUp: 'Preview up', a_moveDown: 'Preview down', a_moveLeft: 'Preview left', a_moveRight: 'Preview right',
  a_panUp: 'Map up', a_panDown: 'Map down', a_panLeft: 'Map left', a_panRight: 'Map right',
  rwTag: 'Unique tile', rwDesc: 'Every edge to {t} scores {n} points instead of 1. The tile is your next piece.', rwClaim: 'Collect tile', rwNew: 'New in your collection',
  goTitle: 'Out of energy', goSub: 'Great run! Here is what you built:', goNew: 'New record!', goPlaced: 'Tiles placed', goLand: 'Landmarks', goBest: 'Record',
  goAgain: 'Play again', goMenu: 'Main menu',
  pieceSplit: 'Split', pieceJoker: 'Joker – fits everywhere', pieceBlueprint: 'Blueprint: {n}', half: '½',
  errTaken: 'This tile is already taken', errFree: 'The blueprint needs free tiles', errTouch: 'Must touch your land', errNeed: '{t} must be on this tile',
  perfect: 'Perfect!', core: 'Core', landmarkDone: '{n} completed!', landmarkSub: '+{p} points · +{e} energy', newLandToast: 'New land: {n}',
  saved: 'Saved', offline: 'Offline – your game keeps running', online: 'Back online',
  autoQuality: 'Graphics automatically lowered to “{q}”', fps: 'FPS',
  tutSkip: 'Skip', tutNext: 'Got it', tutStep: 'Step {a} of {b}',
  tut1t: 'Tap a glowing spot next to your land. Golden spots score the most.', tut1m: 'Click a glowing spot next to your land. Golden spots score the most.', tut1k: 'Use the arrow keys to pick a spot next to your land.',
  tut2t: 'Rotate: swipe left or right with one finger or tap the preview. Double-tap for the best rotation. Move the map with two fingers.', tut2m: 'Rotate: right click or press R. Double click or T for the best rotation.',
  tut3: 'Bars show matching edges, crosses show mismatches. Matching landscapes score points.',
  tut4t: 'Tap “Place” when it fits.', tut4m: 'Click the preview to place the tile.',
  noSpot: 'No fitting spot right now.', noFit: 'Does not fit here in any rotation.', bestRot: 'Best rotation · +{n}', alreadyBest: 'Already the best', fitsSlot: 'fits a blueprint',
  auto: 'Auto', autoTitle: 'Auto build: the game places tiles itself', autoPause: 'Pause', autoPauseTitle: 'Pause auto build', autoSpeed: 'Auto build speed',
  autoOn: 'Auto build running – pause any time', autoOff: 'Auto build paused – your turn', autoStuck: 'Auto build stopped: no spot for this tile.',
  tut5: 'Great! Blueprints and rewards are listed in the collection.',
  close: 'Close', on: 'On', off: 'Off',
};

export const STR = { de: DE, en: EN };
export function t(key, params) {
  const dict = STR[settings.lang] || DE;
  let s = dict[key] ?? DE[key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.split('{' + k + '}').join(v);
  return s;
}

// Namen aus dem Land (mit englischer Übersetzung, falls vorhanden)
export function nm(theme, kind, id) {
  const en = settings.lang === 'en' ? theme.en : null;
  switch (kind) {
    case 'theme': return en?.name || theme.name;
    case 'blurb': return en?.blurb || theme.blurb || '';
    case 'terrain': return en?.terrains?.[id] || theme.terrains[id].name;
    case 'cluster': return en?.clusters?.[id] || theme.clusterNames?.[id] || '';
    case 'super': return en?.supers?.[id] || theme.supers.find((s) => s.id === id).name;
    case 'unique': return en?.uniques?.[id] || theme.uniques.find((u) => u.id === id).name;
    default: return id;
  }
}

// statische Texte im HTML
export function applyStatic(root = document) {
  document.documentElement.lang = settings.lang;
  root.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
  root.querySelectorAll('[data-t-title]').forEach((el) => { el.title = t(el.dataset.tTitle); el.setAttribute('aria-label', t(el.dataset.tTitle)); });
}
