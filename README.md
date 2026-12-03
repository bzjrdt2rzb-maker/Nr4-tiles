# Hexwelt

<img src="icons/icon.svg" width="120" alt="Hexwelt-Logo">

Ein 3D-Hex-Aufbauspiel für den Browser (Three.js, keine Build-Schritte).

- **Kanten passen lassen:** Jede Kante, an der beide Seiten dieselbe Landschaft haben, gibt ⭐1. Die Vorschau zeigt grüne (passt) und rote (passt nicht) Markierungen. Passt ein ganzes Teil, gibt es ✨+2.
- **Halbe Felder:** Viele Felder sind geteilt (3/3, 2/4, 1/5 – z. B. halb Wald, halb Dorf). Jede Seite zählt für sich, so entstehen Übergänge.
- **Zusammenwachsen:** Gleiche Nachbarn werden verbunden (Bergketten, Waldränder, Wege, Zäune). Felder, die rundum von ihrer Art umgeben sind, werden zum Kern einer großen Landschaft (⛰️ Gebirge, 🌲 Urwald, 🏘️ Stadt, 🌊 Meer, ❄️ Schneefeld) – mit eigener Optik und +3.
- **Endloser Stapel:** unbegrenzt viele Teile – immer ein einzelnes Feld (nur Baupläne sind größer), drehbar in 60°-Schritten. Joker 🌈 passen sich jeder Nachbarseite an.
- **Baupläne 📐:** kommen selten im Stapel (höchstens 2 offen). Mit der verlangten Feldart gefüllt entsteht eine von 20 Speziallandschaften (Orca-Bucht, Leuchtturm, Eisberge, Eislaufsee, Schloss, Stadt, Weihnachtsmarkt, Bahnhof, Skistation, Schanze, Sternwarte, Mine, Elchwald, Sägewerk, Baumhäuser, Rentierfarm, Eispalast, Schlittenrennen, Schneemann-Park, Schneefestung).
- **Einzigartige Felder 🎁:** Belohnung bei Stern-Meilensteinen (ohne Werbung). Kanten zur Lieblings-Feldart zählen ×2 oder ×3.
- **Modi:** Sandbox (frei, mit Rückgängig) und Highscore (Bauenergie ⚡).
- **Länder:** werden beim Start zufällig gewählt. Aktuell: Winterland.

## Starten
Am Handy: Seite öffnen → Teilen → „Zum Home-Bildschirm“. Dann startet Hexwelt wie eine App mit eigenem Logo.

Den Ordner mit einem beliebigen statischen Webserver ausliefern, z. B. `python3 -m http.server`, dann `index.html` öffnen.

## Steuerung
- **Touch:** Feld antippen = Vorschau. Vorschau mit zwei Fingern drehen (oder antippen) = Teil drehen, Vorschau ziehen = verschieben, ✓ = setzen, ✕ = abbrechen. Ohne Vorschau: wischen = Karte verschieben, zwei Finger = zoomen und Karte drehen.
- **Maus:** Vorschau folgt der Maus, Klick = setzen, Rechtsklick / R = Teil drehen, rechts ziehen oder Q/E = Kamera drehen, Ziehen = verschieben, Mausrad = Zoom, Strg+Z = rückgängig.

## Neues Land hinzufügen
`src/themes/winter.js` als Vorlage kopieren (Terrains mit Farben und `deco(b, ctx)`, `edgeDeco` für Verbindungen, `clusterNames`, Speziallandschaften mit Bauplan und `build`-Funktion) und in `src/themes/index.js` in `THEMES` eintragen.
