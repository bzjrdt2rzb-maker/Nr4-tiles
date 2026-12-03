# Hexwelt

Ein 3D-Hex-Aufbauspiel für den Browser (Three.js, keine Build-Schritte).

- **Endloser Stapel:** unbegrenzt viele Teile (1–3 Felder), drehbar in 60°-Schritten.
- **Joker 🌈:** passt überall und nimmt die beste Feldart an.
- **Baupläne 📐:** kommen im Stapel vor. Den Rahmen absetzen und jedes Feld mit der verlangten Art füllen, dann entsteht ein Super-Gebäude.
- **Einzigartige Felder 🎁:** Belohnung bei Stern-Meilensteinen (ohne Werbung). Kanten zur Lieblings-Feldart zählen ×2 oder ×3.
- **Modi:** Sandbox (frei, mit Rückgängig) und Highscore (Bauenergie ⚡).
- **Länder:** werden beim Start zufällig gewählt. Aktuell: Winterland mit 8 Super-Gebäuden.

## Starten
Den Ordner mit einem beliebigen statischen Webserver ausliefern, z. B. `python3 -m http.server`, dann `index.html` öffnen.

## Steuerung
- Maus: Hover = Vorschau, Klick = setzen, R / Rechtsklick = drehen, Strg+Z = rückgängig, Ziehen = Karte verschieben, Mausrad = Zoom
- Touch: Feld antippen = Vorschau, nochmal tippen oder „Setzen“ = platzieren, Wischen = verschieben, zwei Finger = Zoom/Drehen

## Neues Land hinzufügen
`src/themes/winter.js` als Vorlage kopieren (Terrains mit Farben und Deko-Funktion, Super-Gebäude mit Bauplan und `build`-Funktion) und in `src/themes/index.js` in `THEMES` eintragen.
