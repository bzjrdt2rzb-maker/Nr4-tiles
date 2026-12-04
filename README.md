# Hexwelt

<img src="icons/icon.svg" width="120" alt="Hexwelt-Logo">

Ein 3D-Hex-Aufbauspiel für den Browser (Three.js, keine Build-Schritte). Spielbar unter
<https://bzjrdt2rzb-maker.github.io/Nr4-tiles/>.

## Spielprinzip
- **Kanten passen lassen:** Jede Kante, an der beide Seiten dieselbe Landschaft haben, gibt 1 Punkt. Die Vorschau zeigt Striche (passt) und Kreuze (passt nicht). Passt ein ganzes Teil, gibt es „Perfekt“ mit 2 Extrapunkten.
- **Halbe Felder:** Viele Felder sind geteilt (3/3, 2/4, 1/5 – z. B. halb Wald, halb Dorf). Jede Seite zählt für sich.
- **Zusammenwachsen:** Gleiche Nachbarn werden verbunden (Bergketten, Waldränder, Wege, Zäune). Felder, die rundum von ihrer Art umgeben sind, werden zum Kern einer großen Landschaft (Gebirge, Urwald, Stadt, Fjord, Blumenwiese, Schneefeld) – mit eigener Optik und 3 Extrapunkten.
- **Endloser Stapel:** unbegrenzt viele Teile, immer ein einzelnes Feld (nur Baupläne sind größer), drehbar in 60°-Schritten. Joker passen sich jeder Nachbarseite an.
- **Baupläne:** kommen selten im Stapel (höchstens 2 offen). Mit der verlangten Feldart gefüllt entsteht eine von 36 Speziallandschaften (sechs je Feldart). Halbe Felder zählen, wenn die verlangte Art darauf vorkommt. Bauplan-Felder, in die das aktuelle Teil passt, pulsieren groß; die anderen werden blass.
- **Einzigartige Felder:** Belohnung bei Punkte-Meilensteinen (ohne Werbung). Kanten zur Lieblings-Feldart zählen doppelt oder dreifach.
- **Gelände:** Ufer sind abgerundet, Wasser liegt tiefer. Benachbarte Berge verschmelzen zu einem durchgehenden Gebirge mit Schneegipfeln. Je größer eine zusammenhängende Gruppe aus Wald, Dorf oder Gebirge ist, desto höher und breiter wachsen Bäume, Häuser und Gipfel.
- **Beste Plätze und optimale Drehung:** Ohne Vorschau leuchten die Plätze, die mit dem aktuellen Teil die meisten Punkte bringen, golden (mit Punktzahl; abschaltbar in den Optionen). Wer einen goldenen Platz wählt, bekommt das Teil gleich in der besten Drehung. Doppeltippen bzw. Doppelklick auf die Vorschau (oder Taste T) dreht das Teil optimal.
- **Weiche Übergänge:** Die Grundfarben verschiedener Feldarten gehen fließend ineinander über – zwischen Nachbarfeldern und innerhalb halber Felder (Wiese wird zum Dorfplatz, Schnee zur Wiese); die Felder bleiben am feinen Rand trotzdem als Sechsecke lesbar. Setzt man ein Teil, verwandelt sich das Gelände der Nachbarn fließend (Ufer wandern, Berge wachsen, Farben gleiten, Bäume und Häuser blenden ein und aus), statt umzuspringen.
- **Laden:** Ein gespeichertes Land baut sich nach „Weiter“ Stück für Stück von der Mitte aus auf, mit Fortschrittsanzeige – auch große Länder lassen sich so ohne Hänger laden.
- **Auto-Bau:** Der Knopf „Auto“ lässt das Spiel selbst bauen: Es zeigt kurz den besten Platz in bester Drehung und setzt dann (Tempo 1×, 2×, 4×, 8× oder 16×). Pause jederzeit über denselben Knopf, Taste P oder Back am Controller – jede eigene Eingabe (Drehen, Tippen, Setzen) übernimmt ebenfalls. Einzigartige Felder werden selbst eingesammelt; Menü und Spielende halten an.
- **Sammlung:** alle gebauten Speziallandschaften und gefundenen einzigartigen Felder mit 3D-Vorschau.
- **Modi:** Sandbox (frei, mit Rückgängig) und Highscore (jedes Teil kostet Energie, gute Platzierungen laden auf).
- **Länder:** im Menü unter „Land wählen“ aussuchen (beim allerersten Start zufällig). Jedes Land hat seinen eigenen Spielstand, Rekord und seine eigene Sammlung – ein Landwechsel löscht nichts, „Spielstand vorhanden“ zeigt, wo es weitergeht. Ältere Spielstände werden beim ersten Start automatisch ihrem Land zugeordnet.
  - **Norwegen** – Sommer mit Wiesen, Wäldern, falunroten Dörfern mit Wegen, Seen und Fjorden, Gebirge mit Schneegipfeln und Schneefeldern. Speziallandschaften zeigen Kultur aus dem Norden (Stabkirche, Mittsommerfest, Langschiffe, Sauna, Schiffssetzung, Nordlicht-Camp der Samen, Hanseviertel, Fjordbrücke, Bockwindmühlen, Fjordpferde u. a.).
  - **Italien** – goldene Weizenfelder mit Zypressen, silbergrüne Olivenhaine, weiße Dörfer mit Terrakottadächern, Glockenturm und Brunnen, türkises Meer mit Fischerbooten, Kalksteinfelsen mit Pinien und Ziegen und Lavendelfelder in Reihen mit Bienenstöcken. Speziallandschaften: Weingut, Zypressenallee, Windmühlen, Sonnenblumenfeld, Ölmühle, Trulli-Hof, Zitronengarten, Kloster im Hain, Piazza, Blaue Kuppeln, Amphitheater, Aquädukt, Fischerhafen, Delfine, Segelregatta, Felsentor, Felsenkloster, Tempelruine, Bergfestung, Marmorbruch, Lavendel-Destille, Imkerei, Abtei im Lavendel und Heißluftballons. Einzigartige Felder: Trullo, Windmühle, Stadtbrunnen, Leuchtturm, Weiße Kapelle, Bienenhaus und Säulenruine.
  - **Japan** – Frühling: überflutete Reisfelder mit Setzlingen und Strohhut-Bauern, Bambushaine mit Steinlaternen, Kirschhaine mit Blütenteppich und Hanami-Picknick, Dörfer mit dunklen Holzhäusern, weißem Putz, Shoji-Fenstern und geschwungenen Ziegeldächern, Seen mit Lotus, Koi und Holzbooten sowie ein Vulkan mit Schneekrone, Schwarzkiefern und Dampf. In der Luft segeln Kirschblütenblätter. Speziallandschaften: Reisterrassen, Reisernte, Bambushain, Teehaus-Garten, Hanami-Fest, Pagode, Burg, Tausend Torii, Torii im See, Rote Brücke, Onsen-Ryokan und Gipfelschrein. Einzigartige Felder: Vogelscheuche, Koi-Teich, Zen-Garten, Tempelglocke, Uralter Kirschbaum und Jizo-Statuen.
  - **Ägypten** – goldene Sicheldünen mit Karawanen, Palmenhaine mit Gartenbeeten und Bewässerungsgräben, Lehmstädte mit Dachterrassen, Kuppeln und Minarett, türkise Quellseen mit Schilf und Felukken, rote Tafelberge mit Kakteen und eine Steppe mit Schirmakazien, Ziegenherden und Nomadenzelten. Neben Dünen weht der Sand die Hänge hinauf. In der Luft treibt feiner Sandstaub. Speziallandschaften: Karawane, Pyramiden, Oasenquelle, Dattelernte, Basar, Palast, Wasserräder, Badehaus im See, Felsenstadt, Felsenbogen, Nomadenlager und Karawanserei. Einzigartige Felder: Brunnen, Wasserrad, Sphinx, Minarett, Uralte Palme und Steinbogen.
  - **Französisch-Polynesien** – weiße Strände mit geneigten Kokospalmen, Schildkröten und Muscheln, dichter Dschungel mit Brettwurzeln, Farnen und Papageien, Pfahldörfer mit Strohdächern, Feuerstelle und Tikis, Bananen- und Ananasplantagen, türkise Lagunen mit Korallen, Fischen und Auslegerkanus sowie grüne Basaltgipfel, die neben dem Dschungel fast ganz bewachsen sind. Abends leuchten Glühwürmchen. Speziallandschaften: Schildkrötenstrand, Schiffswrack, Dschungeltempel, Baumhausdorf, Pfahldorf, Inselfest, Korallenriff, Wasserbungalows, Wasserfall, Steinwächter, Bananenernte und Ananasfarm. Einzigartige Felder: Hängematte, Urwaldriese, Tiki-Platz, Leuchtturm, Kaskade und Obststand.
  - **Kanada** – Herbst: flammend rote Ahornwälder mit Laub am Boden, Mischwald aus goldenen Espen und dunklen Fichten, Farmen mit Kürbisfeldern, Strohrundballen und roten Scheunen, bunte Holzstädtchen mit weißer Kirche, klare Seen mit Kanus, Seetauchern und Wasserflugzeugen und die verschneiten Rocky Mountains mit Schneeziegen. In der Luft wirbeln Ahornblätter. Speziallandschaften: Zuckerhütte, Herbststraße, Holzfällerlager, Elchwiese, Kürbisfest, Rote Scheune, Hauptstraße, Kirchplatz, Kanutour, Biberdamm, Berglodge und Gletscher. Einzigartige Felder: Inukshuk, Totempfahl, Wasserflugzeug, Überdachte Brücke, Riesenkürbis und Uralter Ahorn.
  - **Schwebende Inseln** – Fantasy: Zauberwiesen mit leuchtenden Blumen und Feenringen, Elfenwald mit türkisen und violetten Kronen, Pilzhaine mit Riesenpilzen und Pilzhäusern, Turmdörfer mit spitzen Dächern und Wimpeln, Himmelsseen mit Leuchtseerosen und Kristallgipfel. Überall schweben kleine Felsinseln, in der Luft tanzen Lichtfunken. Speziallandschaften: Feenring, Schwebende Gärten, Weltenbaum, Elfenbrücken, Pilzdorf, Leuchtpilz-Hain, Magierakademie, Luftschiffhafen, Mondtempel, Himmelsfälle, Kristallhöhle und Drachenhort. Einzigartige Felder: Portal, Wunschbrunnen, Himmelsburg, Eulenbaum, Leuchtlotus und Pilzhaus.
  - **Schottland** – violette Heide mit Ginster und Disteln, Glens mit Waldkiefern und Rothirschen, Weiden mit Schafen, Hochlandrindern und Trockenmauern, graue Steindörfer, dunkle Lochs mit Ruderbooten und die verschneiten Highlands. Speziallandschaften: Steinkreis, Hochlandspiele, Hirschrudel, Viadukt mit Dampfzug, Schafpferch, Hochlandrinder, Whiskybrennerei, Klosterruine, Burg im See, Seeungeheuer, Berghütte und Burgruine. Einzigartige Felder: Dudelsackspieler, Broch, Hochlandrind, Telefonzelle, Leuchtturm und Alte Kiefer.

## Starten
Am Handy: Seite öffnen, dann Teilen und „Zum Home-Bildschirm“. Hexwelt startet dann wie eine App und läuft nach dem ersten Laden auch offline.

Lokal: den Ordner mit einem statischen Webserver ausliefern, z. B. `python3 -m http.server`, dann `index.html` öffnen.

## Steuerung
Alle Tasten lassen sich in den Optionen neu belegen.

| | Touch | Maus | Tastatur | Gamepad |
|---|---|---|---|---|
| Vorschau | Feld antippen | Maus bewegen (folgt), Klick hält fest | Pfeiltasten | linker Stick / Steuerkreuz |
| Drehen | mit einem Finger nach links/rechts wischen oder Vorschau antippen | Rechtsklick | R (zurück: F) | LB / RB / X |
| Optimal drehen | Vorschau doppelt antippen | Doppelklick | T (ohne Vorschau: zum besten Platz) | Stick drücken (L3 / R3) |
| Setzen | Knopf „Setzen“ | Klick auf die festgehaltene Vorschau oder „Setzen“ | Enter / Leertaste | A |
| Abbrechen | Knopf mit Kreuz | Knopf mit Kreuz | Rücktaste | B |
| Rückgängig (Sandbox) | Knopf | Strg+Z | Z | Y |
| Kamera (weit rauszoomen möglich) | nur mit zwei Fingern: ziehen, spreizen, drehen | ziehen, Mausrad, Q/E | W A S D, Q/E, +/- | rechter Stick, LT/RT |
| Auto-Bau an/aus | Knopf „Auto“ (daneben Tempo) | Knopf „Auto“ | P | Back |
| Menü / Pause | Menüknopf | – | Esc | Start |

In Menüs: Pfeiltasten oder Steuerkreuz bewegen den Fokus, Enter oder A bestätigt, Esc oder B geht zurück, LB/RB wechseln die Reiter.

## Optionen
- **Grafik:** Automatisch, Niedrig, Mittel, Hoch, Ultra. Niedrig und Mittel bleiben schlicht (Low-Poly, schnell auf Handys), mit runder Uferlinie, Wellen-Glanz und Tiefenverlauf im Wasser. Hoch und Ultra sind auf Realismus ausgelegt:
  - Gelände mit feinerem Netz (12 bzw. 16 Unterteilungen), weicher Schattierung und prozeduralen Oberflächen: Gras mit trockenen und satten Stellen, Fels mit Graten und Flechten (dreiachsig projiziert), Sand und Kies am Ufer, Erde und Kiesel im Dorf, Schnee.
  - Echtes Wasser: eigene Wasserfläche über einem Seegrund. Echtes Spiegelbild der Landschaft (Berge, Bäume, Häuser), von den Wellen verzerrt. Licht wird je nach Tiefe und Blickwinkel geschluckt (flach klar, tief dunkelblau – in Italien türkis), Lichtnetz (Kaustik) am Grund, nasser Sand an der Wasserlinie, Sonnenglitzern und Schaumlinien, die ans Ufer laufen.
  - Grashalme, die sich im Wind wiegen (Ultra: doppelt so dicht), Nadelbäume mit Zweig-Etagen, Laubkronen mit Beulen, runde Stämme, unregelmäßige Felsen, Holzverschalung an Hauswänden.
  - Kräftigeres Sonnenlicht, Umgebungsverdeckung (Hoch: halbe, Ultra: volle Auflösung), Leuchten nur auf leuchtenden Flächen (Fenster, Feuer), Himmel mit Horizont in Blickrichtung.
  „Automatisch“ senkt die Stufe, wenn das Spiel ruckelt. Optional FPS-Anzeige.
- **Flüssig auch auf Tablets:** Die Schattenkarte wird nur neu berechnet, wenn sich etwas bewegt oder verändert (Setzen, Verwandeln, Vorschau, Kamera-Ausschnitt). Das Spiegelbild im Wasser zeichnet nur Felder in Ufernähe. Ruckelt es trotzdem, senkt Hexwelt in Hoch/Ultra die Auflösung leicht (bis auf normale Bildschirmauflösung) und hebt sie wieder an, sobald es flüssig läuft; die FPS-Anzeige zeigt dann den Anteil in Prozent.
- **Ton:** Gesamt, Musik und Effekte getrennt. Musik und Effekte werden im Browser erzeugt (keine Audiodateien).
- **Barrierefreiheit:** Bewegung reduzieren, Bildschirmwackeln aus, hoher Kontrast, Modus für Farbsehschwäche (Blau/Orange statt Grün/Rot), Größe der Bedienelemente 80–150 %, Vibration.
- **Sprache:** Deutsch oder Englisch.

## Technik
- `src/render.js` – Renderer, Licht, Himmel als Umgebungslicht, Wolkenmeer, Qualitätsstufen, Nachbearbeitung und das Spiegelbild für das Wasser (gespiegelte Kamera, Hoch: 35 %, Ultra: 50 % Auflösung).
- `src/terrain.js` – Gelände als Höhenfeld: runde Ufer (geglättete Wassermaske), Gebirge aus dem Abstand zum Flachland, nahtlose Kanten zwischen Nachbarfeldern. In Hoch/Ultra: feineres Netz, Seegrund mit Wasserfläche, Grate im Gebirge, weiche Normalen.
- `src/detail.js` – realistische Oberflächen (Hoch/Ultra): kachelbare Rausch-Textur im Browser erzeugt, Shader-Bausteine für Gelände, Modelle, Wasser und Gras. `src/grass.js` – Grasbüschel auf den Wiesen.
- Große Gebiete: je größer eine zusammenhängende Gruppe gleicher Feldart, desto eindrucksvoller wird sie – Wiesen werden zu Blumenwiesen mit Lupinen- und Margeritenflecken, Kornfelder bekommen Mohn und Kornblumen, Dörfer werden zu Städten mit großen, hohen Häusern, Wälder bekommen höhere Bäume und Gebirge wachsen bis zu doppelt so hoch und deutlich breiter, mit Hauptgipfel, Zwischengipfeln und Sätteln (`growOf` und `peaks` in `src/terrain.js`).
- Nachbarschaft: Gebirge, Wälder und Bäume passen sich den Feldarten in der Nähe an – neben Schnee reicht der Schnee weit herab und die Tannen sind verschneit, neben Wiese und Wald werden die Hänge grün und der Wald wächst hinauf, am Wasser ist der Fels nass und bemoost, neben Lavendel blühen die Hänge. Im Land einstellbar über `affinity` (Feldart -> `snow`, `green`, `wet`, `flower`) und die Farben `relief.wet`/`relief.flower`/`relief.lush`; in der Deko hilft `nearType` aus `src/themes/kit.js`.
- `src/themes/kit.js` – Werkzeugkiste für Speziallandschaften und einzigartige Felder, die im echten Gelände stehen: Sockel am Hang (`footing`), Bänder und Wege, die dem Boden folgen, Seile und Stützen, Fenster, Holzhäuser, Felsbrocken, Dampf und ein Rand, der sich den Nachbarfeldern anpasst (`adaptiveRim`).
- `src/themes/common.js` – gemeinsame Bausteine der Länder ab Schottland: Menschen, Tiere, Häuser, Bäume, Boote, Zäune, Mauern, Dorfwege und Gebirgsdeko – alle Teile sitzen sauber aneinander.
- `src/themes/ambient.js` – Luftstimmung eines Landes (`makeAmbient`): schwebende oder fallende Teilchen in Schichten, z. B. Kirschblütenblätter, Staub, Glühwürmchen oder Laub.
- Farben: alle Modell- und Geländefarben werden beim Bauen leicht abgedunkelt und entsättigt (`gradeColor` in `src/geo.js`), damit die Welt natürlicher wirkt.
- `src/geo.js` – Modell-Baukasten: viele Teile werden zu einem Mesh verschmolzen; Rauheit, Metall und Leuchten stehen pro Eckpunkt. Zwei Detailstufen der Grundformen (Low-Poly bzw. mehr Segmente, weiche Rundungen, Blätterwerk).
- `src/icons.js` – eigenes SVG-Symbolsystem (Bedienung, Spielsymbole, Landschaftssymbole). Keine Emoji.
- `src/fx.js` – Partikel (Staub, Funken, Ringe, Konfetti). `src/audio.js` – Klänge, Musik, Vibration.
- `src/screens.js` – Menü mit Spielen, Sammlung, Anleitung und Optionen. `src/i18n.js` – Texte. `src/settings.js` – Einstellungen und Tastenbelegung.
- `sw.js` – Offline-Zwischenspeicher (eigene Dateien erst aus dem Netz, sonst aus dem Speicher; die feste Three.js-Version vom CDN direkt aus dem Speicher).

## Neues Land hinzufügen
`src/themes/skandinavien.js` als Vorlage kopieren (Terrains mit Farben, Symbol und `deco(b, ctx)`, `edgeDeco` für Verbindungen, `clusterNames`, Speziallandschaften mit Bauplan und `build`-Funktion, `sky`, `surfaces`, englische Namen unter `en`) und in `src/themes/index.js` in `THEMES` eintragen. Optional: `waterType`/`mountainType` (welche Feldarten tiefer liegen bzw. zum Gebirge werden), `relief` und `shore` (Farben für Gebirge und Ufer), `surface` je Feldart (`grass`, `moss`, `rock`, `sand`, `snow`, `dirt` – Oberfläche in Hoch/Ultra, Gras wächst auf `grass` und `moss`), `water` (Wasserfarbe in Hoch/Ultra: `absorb` = Dämpfung je Farbkanal R/G/B, `deep`, `mix`, `gain` für das Streulicht), `blurb` und `badge` (Kurzbeschreibung und Farben der Karte im Land-Menü), `legacy` (alte Kennungen, damit frühere Spielstände weiterlaufen). Speziallandschaften stehen im echten Gelände: `build(b, pts, rng, ctx)` bekommt `ctx.ground(x, z)`; mit `pads(pts, rng)` werden Bauplätze eingeebnet (Kreise `{ x, z, r, e, rel, fall }` oder Streifen `{ ax, az, bx, bz, r }`, `rel` = Anteil der natürlichen Berghöhe; `paint`/`det` färben z. B. Pisten und Wege ein, `flat: false` nur färben), `grass` schaltet Gras ein oder aus. Einzigartige Felder: `pad`, `padFall`, `rel`, `paint { r, color, det }` für den Bauplatz; der Boden ringsum übernimmt die Feldart der Nachbarn.
