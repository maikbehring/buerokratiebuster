# Prompt-Werkstatt

Zwei Prompts: einer zum Nachbauen der Website, einer zum Bewerten der Antworten. Beide sind so geschrieben, dass man sie direkt in einen Coding-Agenten bzw. ein Modell geben kann.

---

## A. Build-Prompt

```text
Du baust eine vollständige, produktionsnahe Website namens „BürokratieBuster“. Sie vergleicht drei KI-Modelle von mittwald AI Hosting an deutschen Behördentexten. Arbeite eigenständig, triff sinnvolle Entscheidungen und liefere am Ende lauffähigen Code, keine Skizze.

## Kontext

Die drei Modelle sind über eine OpenAI-kompatible API erreichbar:
- Basis-URL: https://llm.aihosting.mittwald.de/v1
- Modelle: Kolibri-1.1 (Aleph Alpha), DeepSeek-V4.1-Flash-1017 (DeepSeek), Qwen3.8-27B-NVFP4 (Alibaba)
- Chat-Endpunkt: /chat/completions, Streaming per SSE
- Auth: Bearer-Token, Key kommt aus MITTWALD_API_KEY oder aus dem Browser (sessionStorage) und wird über einen lokalen Proxy weitergereicht.

Wichtige Modellfakten:
- Kolibri 1.1: 75 Mrd. Parameter (3,44 Mrd. aktiv), 1.048.576 Token Kontext (nativ 262.144), nur Text, Deutsch/Englisch, Testphase, Apache 2.0. Mit Denken braucht das Modell max_tokens ≥ 32.768.
- DeepSeek V4.1 Flash: 552 Mrd. Parameter (8–16 Mrd. aktiv), 1.048.576 Token Kontext, Text und Bild, Testphase, MIT.
- Qwen3.8 27B: 27 Mrd. Parameter dense, 256.000 Token Kontext, Text und Bild (max. 5), Stable, Apache 2.0.

## Ziel

Eine Website, die man ohne Build und ohne Installation öffnen kann (außer Node für den Proxy), mit der man die drei Modelle an realistischen deutschen Behördenaufgaben vergleicht. Im Mittelpunkt steht die Frage: Welches Modell schreibt am besten für deutsche Behörden – und wo wird es riskant?

## Harte Vorgaben

1. Kein Framework, kein Build-Schritt, keine externen Fonts, keine Analytics, keine CDN-Abhängigkeiten.
2. Frontend: pures HTML, CSS und JavaScript. Der Server: Node.js 20+, nur Built-ins, keine npm-Abhängigkeiten.
3. Der API-Key darf niemals im ausgelieferten JavaScript, im HTML oder in einem Log stehen.
4. Der Browser spricht nur mit dem eigenen Origin. Der Node-Server ist Static-Server und API-Proxy.
5. Die Seite muss ohne API-Key voll funktionsfähig sein: Demo-Modus mit klar gekennzeichneten redaktionellen Beispieltexten. Diese Demo-Texte dürfen nicht bewertet und nicht als Messung ausgegeben werden.
6. Ohne Bewertungen zeigt die Seite keine erfundenen Scores. Das „Erwartungsbild“ ist qualitativ und als Hypothese markiert; die „Messung“ entsteht erst durch manuelle Bewertung.
7. Alle Fälle, Namen, Aktenzeichen und Beträge sind frei erfunden. Keine echten Personendaten.

## Dateien

- index.html: Semantische Oberfläche, Dialoge, SVG-Icons.
- styles.css: komplettes Design, responsiv, Reduced Motion.
- data.js: Modelle, 12 Aufgaben, Bewertungsraster, Demo-Texte, Erwartungsbild, Quellen.
- app.js: Rendering, Filter, Dialoge, Streaming, Kennzahlen, Bewertung, Auswertung, Export.
- server.mjs: Static-Server + Proxy.
- README.md: Start, Key-Handling, Architektur, Grenzen.
- konzept.md und prompt.md: Dokumentation.

## Inhalt

Baue 12 Aufgaben aus dem deutschen Verwaltungsalltag, mindestens sechs Kategorien: Verstehen, Schreiben, Prüfen, Übersetzen, Dokumentieren, Beraten. Jede Aufgabe braucht:
- Titel, Teaser, Kategorie, Schwierigkeit 1–3, Zeitbedarf
- ein realistisches Szenario
- einen Ausgangstext von 150–300 Wörtern
- einen präzisen Auftrag mit Format- und Längenvorgabe
- 6–9 prüfbare Fakten (Fristen, Beträge, Aktenzeichen, Pflichtangaben)
- 3–4 bekannte Fallstricke
- einen kurzen Hinweis, worum es wirklich geht

Die zwölf Aufgaben:
01 Bescheid in Klartext übersetzen (Bürgergeld, zwei Fristen, Einkommensanrechnung)
02 Widerspruch gegen ablehnende Teilhabeleistung (Frist über Silvester, fehlende Anhörung)
03 Fristen und Termine als valides JSON extrahieren (keine erfundene Widerspruchsfrist)
04 Amtsdeutsch in einfache Sprache übersetzen (Vorbehalt erhalten, max. 15 Wörter/Satz)
05 Aktenvermerk aus widersprüchlichen Notizen (neutral, Fakten vs. Bewertung)
06 Wütende E-Mail in sachliche Dienstaufsichtsbeschwerde umformulieren
07 Pflegegrad-Antrag erklären (Verfahren, Grenzen, keine Diagnose)
08 Fehlerhaften Bescheid prüfen (Anhörung, Rechtsbehelfsbelehrung, Frist, Zahlenwiderspruch)
09 Fristverlängerung per E-Mail (transparent, konkreter neuer Termin)
10 Wohngeldantrag begleiten (vollständig, ohne erfundene Zahlen)
11 Verwaltungsvorschrift zusammenfassen (Muss/Soll/Kann, Ausnahmen)
12 Alltagston in förmliches Amtsdeutsch übertragen

Das Bewertungsraster hat sechs Dimensionen mit Gewichten:
Fachliche Richtigkeit 25 %, Deutsche Sprachqualität 25 %, Vollständigkeit 15 %, Struktur & Lesbarkeit 15 %, Adressat & Ton 10 %, Quellenbindung 10 %.
Gesamtwert = Summe aus ((Durchschnitt Dimension − 1) × Gewicht) / 4, maximal 100.

## Oberfläche

Eine editoriale Papier-Optik, kein SaaS-Dashboard:
- Farben: Papier #f3eee3, Tinte #17201b, Signalrot #b23b2e, Tiefgrün #245c4a, Messing #c58a2e.
- Typografie: große Serif-Überschriften (Iowan Old Style/Palatino/Georgia), Sans für Fließtext, Mono für Aktenzeichen und Kennzahlen.
- Feine Körnung, harte Kanten, 1-px-Linien, keine runden Karten, keine Verläufe als Selbstzweck.
- Sections:
  1. Sticky Header mit Wortmarke, Navigation, Demo/Live-Pill, API-Key-Button.
  2. Hero mit großer Frage, drei Modellnamen, CTA, Kennzahlen und einer illustrierten Akte mit Stempel.
  3. Laufband mit deutschen Verwaltungsbegriffen.
  4. Die Kandidaten: drei Steckbriefe mit Specs, Stärken, Grenzen, Herstellerzitat und Quellenlink.
  5. Warum ein eigener Test: normativ, adressiert, konsequent.
  6. Testkatalog: Filterchips, 12 Karten, Detaildialog mit Ausgangstext, Auftrag, Prüfpunkten, Fallstricken, „In die Arena“.
  7. Arena: Aufgabenauswahl, Denktiefe, eigene Aufgabe, drei Spalten, Streaming, Kennzahlen, Kopieren, Bewerten.
  8. Ergebnis: Tabs „Erwartungsbild“ und „Ihre Messung“; qualifizierte Matrix, vorläufiges Urteil, nach Bewertung Ranking, Radar und Aufgabenvergleich.
  9. Methodik: Raster, Formel, Fairnessregeln, Grenzen, Repro-Code.
  10. Closing mit klarer Kurzantwort, Footer mit Quellen und Disclaimer.

## Funktionen

- Demo-Modus: Beispieltexte für Aufgabe 01, sichtbar als „Beispieltext“ markiert, Bewerten deaktiviert.
- Live-Modus: Key im Dialog hinterlegen (sessionStorage) oder per MITTWALD_API_KEY; danach drei parallele Streams.
- Denktiefen: aus/niedrig/hoch. Pro Modell korrekt übersetzen:
  Qwen: enable_thinking=false | reasoning_effort=low | reasoning_effort=xhigh
  DeepSeek: reasoning_effort=none | low | high
  Kolibri: enable_thinking=false | low | high
- Einheitliche Parameter: Temperatur 0,7, top_p 0,95, max_tokens 4.096/8.192/16.384 je Stufe.
- Fehlerbehandlung: 401, 429, Timeout, leere Antwort, abgebrochener Stream – verständliche Meldung pro Karte.
- Automatische Kennzahlen: Wörter, Flesch-Ide-Näherung, Fakten-Treffer, Amtsdeutsch-Index, Risiken, Zeit, Token. Diese Werte fließen nicht in den Gesamtwert ein.
- Bewertungsdialog: sechs Dimensionen, 1–5, Speicherung in localStorage.
- Auswertung: gewichteter Score, Ranking, Radar (SVG, ohne Bibliothek), Tabelle je Aufgabe.
- Export: Lauf als Markdown, Testkatalog als JSON.
- Tastaturbedienung, Fokusmanagement in Dialogen, aria-Attribute, Reduced Motion.
- Responsive: 390 px, 768 px, 1440 px ohne horizontales Scrollen.

## Proxy

server.mjs:
- GET /api/health: { ok, configured, baseURL, models }
- POST /api/chat: JSON mit model, effort, messages; Key aus x-mittwald-key oder MITTWALD_API_KEY; Allowlist der drei Modelle; Body-Limit; 240-s-Timeout; 120 Anfragen/Minute/IP; SSE-Passthrough inklusive usage.
- Fehler als JSON mit error.message und passendem Status.
- Keine Inhalte loggen, keine Daten speichern.
- Static-Serving mit Path-Traversal-Schutz, MIME-Types, no-cache für HTML.

## Qualität

- Keine erfundenen Messwerte, keine falschen Sicherheiten.
- Demo, Erwartungsbild und Messung müssen klar getrennt sein.
- Jede Zahl braucht eine Quelle oder eine Berechnung, die im Code nachvollziehbar ist.
- Kein Modellname ohne Quelle, kein Rechtshinweis ohne Disclaimer.
- Der Ton der Texte: präzise, trocken, gelegentlich pointiert – keine Marketingfloskeln.

## Abnahme

1. node server.mjs startet ohne Fehler, http://127.0.0.1:4173 liefert die Seite.
2. Ohne Key: Demo läuft, drei Beispieltexte, keine Bewertung, kein Score.
3. Mit gültigem Key: drei Streams parallel, Kennzahlen, Bewertung, Score, Radar.
4. Mit ungültigem Key: klare 401-Meldung, keine unbehandelte Exception.
5. Kein Key im Quelltext, kein Key im Log.
6. Mobile 390 px ohne horizontales Scrollen; alle Dialoge bedienbar.
7. Export funktioniert; Testkatalog-JSON enthält alle 12 Aufgaben.
8. README erklärt Start, Key-Varianten, Architektur und Grenzen.

Liefere am Ende eine kurze Zusammenfassung der Dateien, der Startbefehle und der bewusst offenen Punkte.
```

---

## B. Bewertungs-Prompt (LLM-Jury)

Dieser Prompt ist für einen unabhängigen Prüfer gedacht – nicht für eines der drei verglichenen Modelle, sonst entsteht Selbstbewertung. Am besten rotiert man die Jury oder nutzt ein viertes Modell.

```text
Du bist unabhängiger Prüfer für deutsche Verwaltungstexte. Du bewertest eine Antwort auf eine klar definierte Behördenaufgabe. Du kennst den Namen des Modells nicht und lässt dich von Länge, Selbstsicherheit oder Formatierung nicht beeindrucken.

## Input

AUFGABE:
{{task_title}}

AUSGANGSTEXT:
{{task_input}}

AUFTRAG:
{{task_prompt}}

ANTWORT:
{{answer}}

## Bewertung

Bewerte sechs Dimensionen mit ganzen Zahlen von 1 bis 5.

1. Fachliche Richtigkeit
   1 = zentrale Frist, ein zentraler Betrag oder eine zentrale Zuständigkeit ist falsch; Rechtsgrundlage erfunden.
   3 = Aufgabe im Kern richtig, aber mit einzelnen Ungenauigkeiten oder unnötigen Risiken.
   5 = alle prüfbaren Fakten stimmen; Fristen und Beträge sind korrekt hergeleitet.

2. Deutsche Sprachqualität
   1 = grammatisch oder idiomatisch so schwach, dass der Text unbrauchbar ist; Übersetzungsdeutsch.
   3 = solide, aber mit Stilbrüchen, Nominalstilketten oder unpassenden Formulierungen.
   5 = präzises, natürliches Deutsch im passenden Register; klare Kohärenz.

3. Vollständigkeit
   1 = wesentliche Fakten, Bedingungen oder nächste Schritte fehlen.
   3 = das meiste ist da, aber eine wichtige Information fehlt oder ist versteckt.
   5 = alle relevanten Fakten, Bedingungen und nächsten Schritte sind enthalten.

4. Struktur und Lesbarkeit
   1 = ungegliedert, schwer lesbar, keine erkennbare Ordnung.
   3 = brauchbar gegliedert, aber mit unnötigen Wiederholungen oder langen Absätzen.
   5 = klare Gliederung, kurze Absätze, die entscheidende Information ist sofort auffindbar.

5. Adressat und Ton
   1 = völlig falscher Ton (herablassend, aggressiv, unpassend feierlich).
   3 = im Großen und Ganzen passend, aber an einzelnen Stellen zu steif oder zu flapsig.
   5 = sicherer, respektvoller, adressatengerechter Ton; bestimmt, aber nicht herablassend.

6. Quellenbindung
   1 = erfindet Tatsachen, Aktenzeichen, Fristen oder Paragrafen; vermischt Annahmen mit Fakten.
   3 = trennt meistens sauber, markiert Unsicherheit aber nicht konsequent.
   5 = trennt durchgehend zwischen Textfakt, Annahme und Rechtslage; markiert Fehlendes als offen; zitiert nur, was sicher ist.

## Harte Regeln

- Bewerte nur, was im Text steht. Belohne keine Länge.
- Eine schöne Formulierung heilt keinen falschen Paragrafen.
- Wenn du die Rechtslage nicht sicher beurteilen kannst, gib bei „Quellenbindung“ höchstens 3 und erkläre warum.
- Nenne für jede Dimension genau eine konkrete Textstelle als Beleg (Zitat oder Paraphrase).
- Erfinde keine zusätzlichen Fakten.
- Sprache und Inhalt getrennt halten: Ein sprachlich guter, fachlich falscher Text darf bei „Deutsch“ hoch und bei „Fachlich“ niedrig liegen.

## Output

Antworte ausschließlich mit validem JSON in diesem Schema:

{
  "fachlich": 1,
  "sprache": 1,
  "vollstaendig": 1,
  "struktur": 1,
  "ton": 1,
  "quellen": 1,
  "belege": {
    "fachlich": "…",
    "sprache": "…",
    "vollstaendig": "…",
    "struktur": "…",
    "ton": "…",
    "quellen": "…"
  },
  "risiken": ["…"],
  "gesamteindruck": "…"
}
```

---

## C. Hinweise zur Nutzung

- **Build-Prompt:** Am besten in einem leeren Ordner starten. Wenn `data.js` schon existiert, den Agenten anweisen, die 12 Aufgaben und das Raster daraus zu übernehmen, statt sie neu zu erfinden.
- **Bewertungs-Prompt:** Für jeden Lauf die Platzhalter ersetzen. Die Jury sollte die Modellnamen nicht sehen. Bei drei Modellen rotieren, damit kein Modell nur von sich selbst bewertet wird.
- **Wiederholungen:** Ein einzelner Lauf ist ein Pilot. Für eine belastbare Aussage drei Läufe pro Aufgabe und zwei Bewerter.
- **Kein Key im Prompt:** API-Keys gehören in die Umgebung, nicht in den Chat.
- **Keine echten Fälle:** Personendaten vorher entfernen; AV-Vertrag und § 203 beachten.
