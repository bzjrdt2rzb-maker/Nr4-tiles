// Register aller Länder. Neues Land: Datei wie winter.js anlegen und hier eintragen.
import winter from './winter.js';

export const THEMES = [winter];

export const getTheme = (id) => THEMES.find((t) => t.id === id) || THEMES[0];
export const pickRandomTheme = () => THEMES[Math.floor(Math.random() * THEMES.length)];
