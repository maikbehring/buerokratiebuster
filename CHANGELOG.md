# Changelog

## Unreleased – Flappy Kolibri: Behördengang mit Stufen

### Neu

- **Sechs Stufen vom Antrag bis zum Bescheid:** Antrag, Eingangsstempel,
  Sachbearbeitung, Rückfrage, Widerspruch, Bescheid. Mit jeder Stufe wird
  es schneller und enger, ab „Sachbearbeitung“ wandern die Lücken auf und
  ab. Ein Banner kündigt jede Stufe an.
- **§-Stempel** zwischen den Aktenstapeln geben einen Extrapunkt.
- **Auswertung „Akte geschlossen“** mit Punktzahl, Rang (vom
  Antragsteller bis zur Behördenleitung), Stufe, Stempeln und Hinweis auf
  einen neuen Rekord.
- **Mehr Leben im Bild:** Häuserzeile mit Parallaxe, scrollender Boden,
  Federn beim Flattern und Absturz, Funken bei Stempeln, „+1“ über dem
  Kolibri, kurzes Wackeln beim Aufprall, großer Punktestand im Hintergrund.
- **Leise Töne** für Punkte, Stempel und Stufenwechsel.

### Behoben

- **Kolibri flog durch Rohre:** Treffer prüften nur eine Zeile und zwei
  Spalten. Jetzt gilt die sichtbare Figur, auf demselben Raster, auf dem
  gezeichnet wird.
- **Auf 120/144-Hz-Bildschirmen lief das Spiel doppelt so schnell.** Feste
  Schrittweite von 60 Schritten pro Sekunde.
- **Tasten in Textfeldern wurden geschluckt.** Leertaste, Enter und Pfeil
  hoch wirken nicht mehr in Eingabefeldern, Dialogen, auf Buttons und mit
  Strg/Cmd/Alt.
- **Gehaltene Taste übersprang die Auswertung.** Die Auswertung steht
  mindestens 0,65 Sekunden, Tastenwiederholung wird ignoriert.
- **Leertaste nach „Flug starten“ startete neu,** weil der Button den Fokus
  behielt.
- **„Gleich wieder flugbereit“** versprach eine Rettung, die es nicht gab.
- Außer Sicht pausiert das Spiel.
## Unreleased – Anlass der Seite

### Neu

- **„Warum es diese Seite gibt“** ganz oben: Die Seite entstand als
  Testseite für den Twitch-Stream am 3. Dezember 2026, in dem Kolibri 1.1
  und DeepSeek-V4.1-Flash-1017 live vorgestellt und mit Qwen verglichen
  wurden. Mit Link zu twitch.tv/mittwaldhosting.

## Unreleased – Fristen: Bekanntgabe per Post und fehlende Feiertage

### Behoben

- **Testkatalog bewertete korrekte Fristen als falsch.** Seit 1.1.2025 gilt
  ein per Post verschickter Bescheid erst am vierten Tag nach Aufgabe zur
  Post als bekanntgegeben. Aufgabe 01 akzeptiert jetzt 18.12.2026 (und
  vorsichtig 14.12.). Aufgabe 02 hat einen Ab-Vermerk (27.11.2026); das
  Fristende 01.01.2027 fällt auf Neujahr, danach Wochenende – also
  04.01.2027. Neue Fallstricke erkennen die alte Drei-Tage-Fiktion und das
  Rechnen ohne Fiktion.
- **Brandenburg ohne Reformationstag.** Ergänzt, dazu die einmaligen
  Feiertage 31.10.2017 (bundesweit) und 8.5.2020/2025 (Berlin).
- **Falsche Begründung bei mehrtägiger Verschiebung.** Der Fristenrechner
  nannte den letzten übersprungenen Tag statt des ursprünglichen Endes.

### Neu

- **Fristenrechner: „Per Post verschickt“** (Standard an). Rechnet die
  Bekanntgabe am vierten Tag nach Postaufgabe und zeigt zusätzlich die
  vorsichtige Frist ab Bescheiddatum.

## Unreleased – Sicherheit: PDF-Limits und Schutz des Server-Keys

### Behoben

- **Präparierte PDFs konnten den Server lahmlegen.** Eine 120-Byte-Datei mit
  riesigem `/N` im Objekt-Stream hängte den Server endlos auf; unbalancierte
  Klammern machten die Objektsuche quadratisch; Dekompressionsbomben
  (Flate, LZW, RunLength) füllten den Speicher. Jetzt gelten Limits:
  16 MiB je Stream, 64 MiB je Dokument, höchstens 4 Filter. Darüber
  antwortet der Server mit 413 und einer klaren Meldung.
- **Toleranter Flate-Fallback** liest kaputte Prüfsummen und abgeschnittene
  Streams per Roh-Deflate, statt an jedem Byte neu anzusetzen.
- **Deploy-Skript brach still nach dem Push ab**, wenn die Registry keinen
  Digest lieferte. Der Tag-Fallback greift jetzt. Registry-Zugangsdaten
  stehen nicht mehr in der Kommandozeile von curl.

### Geändert

- **Server-Key nur noch geschützt öffentlich.** `MITTWALD_API_KEY` gilt ohne
  Weiteres nur bei Loopback-Bindung. Öffentliche Instanzen brauchen
  `ACCESS_TOKEN` (im Browser als „API-Key“ eintragen) oder bewusst
  `SHARE_SERVER_KEY=1`. Das Deploy-Skript verweigert den Key ohne eins von
  beidem.

## Unreleased – Nach dem Stream: Weiterführende Links

### Neu

- **„Nach dem Stream“-Sektion** vor dem Footer mit drei direkten Wegen:
  mittwald AI Hosting, Discord unter mittwald.chat und der öffentliche
  Feature Tracker auf GitHub.

## Unreleased – Flappy: Gnadenfrist und sauberer Neustart

### Behoben

- **Neustart nach dem Tod war blockiert.** Der Todeszustand blieb gesetzt,
  dadurch reagierten Leertaste und Klick nicht mehr. Beide Wege starten jetzt
  wieder zuverlässig einen neuen Flug.
- **Der Tod kommt mit 1,2 Sekunden Gnadenfrist:** Der Kolibri sinkt sanft,
  der Bildschirm dunkelt ab, dann erscheint die Auswertung.

### Neu

- **Freundlicher Sterbesound:** drei weiche, absteigende Töne (G5, E5, C5)
  per Web Audio. Das Audio wird beim ersten Flap vorbereitet, damit Browser
  es nach einer Nutzergeste abspielen.

## Unreleased – Arena: JSON-Prüfung und Wiederholen

### Neu

- **JSON-Prüfung** bei strukturierten Aufgaben: Statt der irreführenden
  Lesbarkeitsnote (JSON hat keine Sätze) zeigt die Karte „JSON gültig“ oder
  „JSON fehlerhaft“. Codeblöcke und Vorrede werden toleriert.
- **Wiederholen-Knopf** nach einem Netzwerkfehler. Die Meldung erklärt jetzt,
  dass der Server vermutlich neu gestartet wurde, statt nur „network error“.

## Unreleased – Amtsdeutsch-Duell und fairer Experten-Test

### Neu

- **Amtsdeutsch-Duell** (Sektion „10", Stream-Spiel): Der Chat ruft eine
  Alltagssituation, ein Modell macht daraus einen aufgeblasenen Behördentext.
  Zehn Startkarten, Modellauswahl, Streaming, Lösung erst auf Knopfdruck.
  Bewusst keine Leistungsmessung.

### Behoben

- **Experten-Test war unlösbar.** Der Code hatte zwei Buchstaben, die
  Beschreibung nannte nur einen. Jetzt gilt eindeutig: Teil A sind die ersten
  beiden Buchstaben des Projektnamens, Teil B steht im zweiten Hinweis, Teil C
  ist die Anzahl der Aufbewahrungsjahre. Zwei Tests sichern die Lösbarkeit.

## Unreleased – Needle-Test: ehrliche Token-Zahlen

### Behoben

- **Token-Schätzung war zu niedrig.** Gegen echte API-Antworten gemessen ergibt
  der Tickettext rund 2,2 Token je Wort (Kolibri) bzw. 2,6 (DeepSeek, Qwen) –
  vorher standen dort 1,35–1,55. Ein „500.000 Token“-Test war real fast doppelt
  so lang.
- **Kontextlimit-Prüfung** richtet sich jetzt nach der geschätzten Länge je
  Modell. Ergebnis: Bei 1 Million Token bleibt nur Kolibri übrig; DeepSeek und
  Qwen werden als „nicht unterstützt“ gezeigt.
- **Matrix** zeigt jetzt 2.400 quadratische Blöcke (120 × 20) statt drei flacher
  Streifen.

## Unreleased – Needle-in-a-Haystack

### Neu

- **Testgenerator** (`haystack.mjs`): fiktive Hosting-Support-Tickets aus 13
  Themen, prozedural aus einem Seed. Vier Schwierigkeitsgrade – Easy, Medium
  (Ablenkungscodes), Hard (Code + Bucket), Expert (Code aus drei Hinweisen) –
  und Position der Needle von 0 bis 100 %.
- **Serverlogik** (`haystack-server.mjs`): verifizierte Kontextlimits,
  unterstützte Modelle je Länge, frischer Einzelturn pro Lauf, einheitliches
  Token-Budget, Vorschau nur als Ausschnitt.
- **Endpunkte**: `POST /api/haystack/generate`, `GET /api/haystack/preview`,
  `POST /api/haystack/run` (Streaming, Abbruch, Timeout, Rate-Limit).
- **Frontend**: eigene Sektion „04 Needle-in-a-Haystack“ mit Modellkarten,
  Matrix, Live-Timer, Ergebnistabelle, Batch-Modus, Heatmap und CSV-/JSON-Export.
- Kontext über dem Limit wird als „nicht unterstützt“ ausgewiesen, für Qwen
  ab über 256.000 Token. Tokenzahlen sind Schätzungen.
- 26 neue Tests (Generator, Serverlogik, API-Routen).

## Unreleased – Sprachdiagnostik

### Neu

- Sektion „07 Die Sprachdiagnostik“: prüft die gespeicherten Antworten der
  gewählten Aufgabe auf Deutsch-Index (Anteil deutscher Funktionswörter,
  englische Floskeln, Wortschatz), Denkökonomie (Satzlänge und verschachtelte
  Verneinungen im Modellvergleich) und nennt Modelle beim Namen, die sich in
  der Antwort verraten.
- Bewusst ohne Noten: Die Diagnose misst Form, nicht Richtigkeit.
- Sechs neue Tests in `test/quality.test.mjs`.

## Unreleased – FAQ für den Live-Talk

### Neu

- FAQ unter „Stimmen aus der Praxis“: **20 offene Fragen** – zehn zu
  DeepSeek V4.1 Flash, zehn zu Kolibri 1.1. Bewusst ohne Antworten; die
  Antworten werden im Live-Talk geklärt.
- Jede Frage ist mit einer Rolle für die Moderation versehen (AI Engineering,
  Produkt, Marketing).

## Unreleased – Stimmen aus der Praxis

### Neu

- Anhang „Wie wird das Modell gesehen?“: anonymisierte Zusammenfassung einer
  öffentlichen Diskussion im Dezember 2026 – Anbieterangaben zu Version 1.1,
  Kritik an Grammatik und agentischen Aufgaben, Interesse an Effizienz und
  Quantisierung. Ohne Personen- oder Firmennamen; Fortschrittszahlen als
  Anbieterangaben gekennzeichnet.

## Unreleased – Bürgeramt-Werkzeuge

### Neu

- **Fristenrechner** nach §§ 187/188/193 BGB: Bekanntgabetag zählt nicht,
  Monats-/Jahresfristen mit Monatsende-Klemmung, Verschiebung bei Samstag,
  Sonntag und Feiertagen. Feiertage für alle 16 Bundesländer inkl. Ostern,
  Fronleichnam, Reformationstag und Buß- und Bettag.
- **Checklisten** für Personalausweis, Reisepass, Anmeldung und Führerschein
  mit Gebühren, Unterlagen und Bearbeitungshinweisen (Espelkamp, Stand
  Dezember 2026). Fortschritt bleibt im `localStorage`.
- **Kostenanzeige:** Arena-Antworten und Chat-Nachrichten zeigen Token und
  Kosten aus der API-Usage (sofern verfügbar).
- Acht neue Tests für den Fristenrechner.

## Unreleased – OCR für Scans

### Neu

- `POST /api/ocr`: GLM-OCR liest gescannte PDFs direkt (max. 5 MB, 30 Seiten).
  Der mittwald-Dokumenten-Proxy rendert die Seiten intern; gespeichert wird nichts.
  Key, Origin-/Host-Prüfung, eigenes Rate-Limit (5/min) und Timeout wie beim Rest.
- PDF-Upload im Chat und in der Arena fällt bei `NO_TEXT` automatisch auf OCR
  zurück. Dokumente werden mit „OCR“ gekennzeichnet; der erkannte Text ist
  einsehbar und kann Fehler enthalten.
- `countPdfPages` im PDF-Parser für die 30-Seiten-Grenze.
- Tests für Seitenzählung und OCR-Validierung (ohne kostenpflichtigen OCR-Aufruf).

## Unreleased – Dokumenten-Chat

### Neu

- Im Chat lässt sich ein Bescheid als PDF anhängen (max. 5 MB, 250.000
  Zeichen). Der erkannte Text wird als Kontext mitgeschickt; Antworten beziehen
  sich ausschließlich auf das Dokument.
- Schnellfragen zu Fristen, einfacher Erklärung, fehlenden Unterlagen und
  nächsten Schritten; Textvorschau und Entfernen.
- Der Dokumenttext wird als reine Daten behandelt; Anweisungen darin werden
  nicht befolgt. Der Verlauf bleibt im Browser.

## Unreleased – Chat mit drei Rollen

### Neu

- Chat-Sektion mit drei fiktiven Rollen: Kolibri als **Dr. Klaus-Dieter
  Hoffmann**, Amtmann im Bürgeramt Musterstadt (klassisches Amtsdeutsch),
  DeepSeek als **Li Wei** und Qwen als **Chen Yu** (beide locker, mit
  chinesischen Namen).
- Mehrstufiger Verlauf pro Rolle, Streaming, Abbrechen und „Verlauf löschen“.
  Der Verlauf bleibt im Browser und wird nicht gespeichert.
- Proxy akzeptiert jetzt bis zu 40 Nachrichten pro Dialog (vorher 4).

### Geändert

- Kolibri-Rolle überarbeitet: hilfsbereiter Amtmann mit Leistungskatalog des
  Bürgeramts und klaren Wegen zu Fahrerlaubnisbehörde, Jobcenter und Standesamt.
  Weniger Pauschalablehnungen, variablere Antworten.
- Kolibri spielt jetzt das Bürgerbüro der **Stadt Espelkamp** mit öffentlich
  zugänglichen Öffnungszeiten, Kontakt, Leistungen und Gebühren (Stand Dezember
  2026). Die Rolle ist als Simulation gekennzeichnet, kein offizieller Kanal.
- DeepSeek und Qwen haben neue Rollen: **Li Wei** ist ein erfahrener Senior
  Developer mit eigener Geschichte und Arbeitsweise, **Chen Yu** ein schneller
  Junior Developer.
- Der Chat kennt jetzt Datum und Uhrzeit (Europe/Berlin und Asia/Shanghai pro
  Anfrage). Kolibri prüft zusätzlich, ob das Bürgerbüro gerade geöffnet ist;
  die Entwickler-Rollen nutzen ihre Hangzhou-Ortszeit.

## Unreleased – Deploy-Fallback für macOS ARM

### Neu

- `scripts/deploy-mstudio.sh` + `Dockerfile.deploy`: baut ohne buildx-Export,
  pusht in die Projekt-Registry und erstellt den bestehenden Container neu.
  Aufruf: `npm run deploy`.
- Der installierte Skill `mittwald-zerodeploy` kennt den Docker-Desktop-Bug
  jetzt (`references/opencode-docker-desktop-arm.md`) und verweist auf den
  Fallback, statt den Build endlos zu wiederholen.

## Unreleased – Testseiten-Hinweis und Rechtslinks

### Neu

- Sichtbarer Hinweis „Reine Testseite“ unter der Navigation: unabhängiges
  Vergleichsprojekt, keine offizielle mittwald-Anwendung, fiktive Fälle,
  keine Rechtsberatung.
- Footer-Spalte „Rechtliches“ mit Datenschutzerklärung, AGB, Impressum und
  Sicherheit von mittwald sowie der AI-Hosting-Datenschutzseite.
- API-Key-Dialog nennt die Datenverarbeitung im Live-Modus: Inhalte gehen an
  mittwald AI Hosting, werden dort nicht gespeichert; Metadaten (IP, Key,
  Zeitpunkt, Tokenanzahl) fallen für Abrechnung und Stabilität an.

## Unreleased – Kolibri 1.1

### Geändert

- Modell-ID `Kolibri-1` → `Kolibri-1.1`. Der Vorgänger wurde am 1. Dezember 2026
  ersetzt; Anfragen an den alten Namen leitet mittwald noch auf 1.1 um.
- Modellprofil: 75 Mrd. Parameter (3,44 Mrd. aktiv), Kontext 1.048.576 Token
  (nativ 262.144), max. 65.536 Ausgabe-Token, Wissen bis 18.06.2026,
  Tool-Calling, Denktiefe über `reasoning_effort` (`high`/`medium`/`low`/`none`).
- Proxy: Kolibri 1.1 bekommt mit Denken 32.768 `max_tokens` (Herstellerempfehlung).
  Bei zu kleinem Budget bleibt die sichtbare Antwort leer, das Denken wird
  trotzdem berechnet.
- README, Konzept, Prompt-Beispiele, sichtbare Methodik und Tests auf die neue
  Modell-ID umgestellt. Der Fairness-Hinweis nennt jetzt die Token-Ausnahme.

## Unreleased – PDF-Import (Phase 2, Preview)

### Neu

- Chat-Budget von 80.000 auf 300.000 Zeichen erhöht (Body-Limit 1,5 MB),
  damit Akten-PDFs bis ca. 300.000 Zeichen in einem Lauf funktionieren.
  Das UI prüft Auftrag plus PDF-Text vor dem Upload gegen diese Grenze.
- `pdf.mjs`: PDF-Text-Extraktion ohne Dependencies – Flate, ASCII85, LZW,
  RunLength, Objekt-Streams, Seitenbäume mit Vererbung, WinAnsi/MacRoman und
  ToUnicode-CMaps. Verschlüsselte Dateien und Scans ohne Textebene werden offen
  gemeldet, nicht geraten.
- `POST /api/pdf`: liest die Textebene einer hochgeladenen PDF. Gleiche
  Origin-/Host-Prüfung wie `/api/chat`, Limit 5 MB, eigenes Rate-Limit
  (10/Minute), Text-Budget 400.000 Zeichen.
- Arena → „Eigene Aufgabe“: PDF wählen, erkannten Text prüfen und als
  Ausgangstext mithilfe der Aufgabe übernehmen. Der Text bleibt im Browser.

### Tests

- `test/pdf.test.mjs`: neun Parser-Fälle für unkomprimierte, komprimierte und
  ToUnicode-PDFs, Mehrseiten, Kürzung, Nicht-PDFs, fehlenden Text und
  Verschlüsselung.
- `test/pdf-server.test.mjs`: acht Endpunkt-Fälle für Upload, `maxChars`,
  Content-Type, Origin, Fehlercodes, Größenlimit und Methode.

### Behoben

- PDF-Objektreferenzen (`2 0 R`) wurden verworfen, weil `numberOrRef` das
  Token statt der Zahl bekam und Whitespace nicht übersprang. Ohne diesen Fix
  blieben Katalog, Seitenbaum und `/Contents` unsichtbar.
- Verschachtelte Dicts (`/Resources << … >>`) verloren ihren Wert, weil ein
  globaler `pendingKey` beim Öffnen zurückgesetzt wurde. Der Schlüssel gehört
  jetzt zum jeweiligen Container; Namen können wieder Werte sein.
- Der Objekt-Scanner sprang nach Streams auf `NaN` und begann erneut bei 0
  (`obj.stream.end` existierte nicht) – das war die Endlosschleife mit OOM.
- Nicht-zahlige Operanden bei `Td`, `Tm`, `TL`, `cm` und `TJ` vergifteten die
  Textmatrix mit `NaN`; Zeilenaufbau und Speicher liefen aus dem Ruder.

## 1.0.1 – 2026-12-01

### Security

- Static server lehnt jetzt jede Pfadkomponente mit führendem `.` ab. `/.git/**`,
  `/.env` und vergleichbare Pfade sind nicht mehr erreichbar.
- Static server löst Pfade mit `fs.realpath` auf und liefert keine Symlink-Ziele
  außerhalb von `ROOT` aus.
- `POST /api/chat` akzeptiert nur noch `Content-Type: application/json`.
- `POST /api/chat` prüft `Origin` und `Sec-Fetch-Site` auf Same-Origin.
- API-Routen prüfen den `Host`-Header gegen `ALLOWED_HOSTS`; Loopback-Hosts werden
  automatisch eingetragen.
- Ein Nicht-Loopback-Start ohne `ALLOWED_HOSTS` wird verweigert.

### Tests

- `npm test` mit acht Regressionstests für Pfad-Exposure, Symlinks, Content-Type,
  Origin, Sec-Fetch-Site und Host-Bindung.
