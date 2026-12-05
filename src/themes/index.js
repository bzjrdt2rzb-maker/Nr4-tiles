// Register aller Länder. Neues Land: Datei wie skandinavien.js anlegen und hier eintragen.
import skandinavien from './skandinavien.js';
import mittelmeer from './mittelmeer.js';
import japan from './japan.js';
import wueste from './wueste.js';
import tropen from './tropen.js';
import kanada from './kanada.js';
import schwebend from './schwebend.js';
import schottland from './schottland.js';
import niederlande from './niederlande.js';
import island from './island.js';
import marokko from './marokko.js';
import australien from './australien.js';
import kenia from './kenia.js';
import indien from './indien.js';
import china from './china.js';
import peru from './peru.js';
import mexiko from './mexiko.js';

export const THEMES = [skandinavien, mittelmeer, japan, wueste, tropen, kanada, schwebend, schottland, niederlande, island, marokko, australien, kenia, indien, china, peru, mexiko];

// Auch alte Kennungen (z. B. "winter" aus früheren Versionen) finden ihr Land
export const getTheme = (id) => THEMES.find((t) => t.id === id || t.legacy?.id === id) || THEMES[0];
export const pickRandomTheme = () => THEMES[Math.floor(Math.random() * THEMES.length)];
