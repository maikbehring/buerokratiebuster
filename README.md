# BürokratieBuster

Ein offener Modellvergleich für deutsche Behördentexte. Drei Modelle von **mittwald AI Hosting** treten an zwölf Aufgaben aus dem Verwaltungsalltag an: Bescheide erklären, Widersprüche formulieren, Fristen extrahieren, Aktenvermerke schreiben.

**Die Kandidaten**

| Modell | Hersteller | Kontext | Status |
|---|---|---|---|
| Kolibri 1.1 | Aleph Alpha | 1.048.576 Token (nativ 262.144) | Testphase |
| DeepSeek V4.1 Flash | DeepSeek | 1.048.576 Token | Testphase |
| Qwen3.8 27B | Alibaba | 256.000 Token | Stable |

Die Seite läuft ohne Build, ohne Framework und ohne externe Fonts. Sie hat einen Demo-Modus mit redaktionellen Beispieltexten und einen Live-Modus, der die drei Modelle über einen kleinen lokalen Proxy befragt.

![BürokratieBuster](preview.png)

---

## Schnellstart

Voraussetzung: **Node.js 20+** (entwickelt mit Node 22).

```bash
cd BürokratieBuster
node server.mjs
```

Dann öffnen: **http://127.0.0.1:4173**

Der Demo-Modus funktioniert sofort. Für echte Antworten gibt es zwei Wege:

### Variante A: Key im Browser hinterlegen

1. Auf **API-Key** klicken.
2. mittwald-API-Key eingeben.
3. Speichern. Der Key liegt nur in `sessionStorage` dieser Sitzung und wird an den lokalen Proxy weitergereicht.

### Variante B: Key über die Umgebung

```bash
MITTWALD_API_KEY=sk-... node server.mjs
```

Dann ist der Live-Modus sofort aktiv; im Browser muss nichts eingetragen werden. Der Key wird nicht geloggt und nicht gespeichert.

### Nur Loopback oder explizite Hosts

Der Server bindet standardmäßig an `127.0.0.1`. Ein Start an ein anderes Interface wird verweigert, solange keine `ALLOWED_HOSTS` gesetzt sind:

```bash
HOST=0.0.0.0 ALLOWED_HOSTS=example.com:4173 node server.mjs
```

Das ist eine bewusste Hürde, kein Freifahrtschein: Für eine öffentliche Instanz braucht es zusätzlich TLS, Missbrauchsschutz und eine Datenschutzerklärung.

**Server-Key auf öffentlichen Instanzen:** `MITTWALD_API_KEY` gilt ohne Weiteres nur bei Loopback-Bindung. Bei jeder anderen Bindung wird er ignoriert, und Besucher brauchen einen eigenen Key. Zwei Wege, ihn trotzdem zu nutzen:

```bash
# Nur wer das Token kennt, nutzt den Server-Key. Das Token wird im Browser
# unter „API-Key“ eingetragen (mindestens 16 Zeichen).
ACCESS_TOKEN="$(openssl rand -hex 16)" HOST=0.0.0.0 ALLOWED_HOSTS=example.com MITTWALD_API_KEY=sk-... node server.mjs

# Server-Key bewusst für alle Besucher (etwa hinter einem vorgeschalteten Login).
SHARE_SERVER_KEY=1 HOST=0.0.0.0 ALLOWED_HOSTS=example.com MITTWALD_API_KEY=sk-... node server.mjs
```

Die Startausgabe zeigt, welcher Modus aktiv ist.

Anderer Port:

```bash
PORT=4174 node server.mjs
```

---

## Deployment auf mStudio

Der Standardweg ist der mittwald-Skill `mittwald-zerodeploy` mit Railpack:

```bash
mw experimental deploy --project-id p-n561xp --uri-prefix buerokratiebuster \
  --service-name buerokratiebuster --image-name buerokratiebuster \
  --env PORT=4173 --env HOST=0.0.0.0 \
  --env ALLOWED_HOSTS=buerokratiebuster.p-n561xp.project.space
```

**Fallback für macOS ARM:** Docker Desktop scheitert derzeit am buildx-Export (`x-docker-expose-session-sharedkey`). Dafür gibt es ein reproduzierbares Skript:

```bash
npm run deploy
```

Es baut mit `Dockerfile.deploy` über normales `docker build`, pusht in die Projekt-Registry und erstellt den bestehenden Container neu. Ist `MITTWALD_API_KEY` gesetzt, verlangt das Skript zusätzlich `ACCESS_TOKEN` oder `SHARE_SERVER_KEY=1` und bricht sonst ab:

```bash
ACCESS_TOKEN="$(openssl rand -hex 16)" MITTWALD_API_KEY=sk-... npm run deploy
``` Der Service muss existieren; für den Erst-Deploy den Standardweg auf einem Host ohne den Bug oder eine GitHub Action nutzen.

---

## So funktioniert die Seite

1. **Testkatalog** – zwölf fiktive Fälle mit Ausgangstext, Auftrag, Prüfpunkten und bekannten Fallstricken.
2. **Arena** – eine Aufgabe auswählen, Denktiefe setzen, alle drei Modelle parallel befragen. Die Antworten streamen live ein.
3. **Bewerten** – jede Antwort über sechs Dimensionen (Fachlichkeit, Deutsch, Vollständigkeit, Struktur, Ton, Quellenbindung) mit 1–5 bewerten.
4. **Needle-in-a-Haystack** – synthetisches Archiv aus fiktiven Hosting-Tickets (prozedural aus einem Seed, 13 Themen), darin ein versteckter Wiederherstellungscode. Kontext von 8.000 bis 1.000.000 Token, vier Schwierigkeitsgrade, Needle-Positions-Slider. Der Text wird serverseitig erzeugt und nie vollständig an den Browser ausgeliefert. Alle drei Modelle bekommen denselben Text und dieselbe Frage parallel; gemessen werden Exact Match, TTFT, Gesamtzeit, Token und Token/s. Dazu ein Batch-Benchmark mit Heatmap und JSON-/CSV-Export. Qwen hat 256.000 Token Limit und wird darüber als „nicht unterstützt“ markiert. Tokenzahlen sind Schätzungen.
5. **Chat** – drei fiktive Rollen im Gespräch: Kolibri als Amtmann Dr. Klaus-Dieter Hoffmann im Bürgerbüro der Stadt Espelkamp (Amtsdeutsch, öffentlich zugängliche Kontakt- und Leistungsdaten), DeepSeek als Li Wei (Senior Developer) und Qwen als Chen Yu (Junior Developer). Mehrere Nachrichten, Streaming, Verlauf löschen; der Verlauf bleibt im Browser. Der Chat kennt Datum und Uhrzeit (Deutschland und Hangzhou). Bescheide lassen sich als PDF anhängen – mit Textebene oder per OCR (GLM-OCR, bis 30 Seiten) – und dazu befragen (Fristen, einfache Erklärung, fehlende Unterlagen).
6. **Werkzeuge** – Fristenrechner nach § 187/188/193 BGB (Feiertage je Bundesland) und Checklisten für Personalausweis, Reisepass, Anmeldung und Führerschein. Beides ohne KI; Checklisten-Fortschritt bleibt lokal.
7. **Ergebnis** – gewichteter Gesamtwert, Stärkeprofil als Radar, Vergleich je Aufgabe. Ohne Bewertungen bleibt der Bereich leer; es gibt keine erfundenen Messwerte.
8. **Export** – Lauf als Markdown, Testkatalog als JSON.
9. **Stimmen aus der Praxis** – anonymisierte Zusammenfassung einer öffentlichen Diskussion (Dezember 2026): Anbieterangaben, Kritik und Einordnung, ohne Personen- oder Firmennamen.
10. **Sprachdiagnostik** – prüft automatisch zwei Kolibri-Versprechen: Deutsch-Index (Funktionswörter, englische Floskeln, Wortschatz) und Denkökonomie im Vergleich der Modelle. Dazu ein Namenstest gegen den Bewertungs-Bias. Ohne Noten, ohne KI.
11. **FAQ** – zehn offene Fragen pro Modell (DeepSeek V4.1 Flash, Kolibri 1.1) für den Live-Talk, ohne Antworten.

### Demo vs. Live

- **Demo:** redaktionelle Beispieltexte für Aufgabe 01. Sie zeigen die Oberfläche, werden aber **nicht bewertet** und nicht als Messung ausgegeben.
- **Live:** echte Anfragen an `https://llm.aihosting.mittwald.de/v1`. Antworten und Bewertungen bleiben im `localStorage` des Browsers.

Die Denktiefe wird pro Modell korrekt übersetzt:

| UI | Qwen3.8 | DeepSeek V4.1 | Kolibri 1.1 |
|---|---|---|---|
| Schnell | `enable_thinking: false` | `reasoning_effort: "none"` | `reasoning_effort: "none"` |
| Ausgewogen | `reasoning_effort: "low"` | `reasoning_effort: "low"` | `reasoning_effort: "low"` |
| Gründlich | `reasoning_effort: "xhigh"` | `reasoning_effort: "high"` | `reasoning_effort: "high"` |

Alle Modelle bekommen denselben System-Prompt, dieselbe Temperatur (0,7) und dasselbe `top_p` (0,95). Das Token-Budget ist je Stufe 4.096 / 8.192 / 16.384 – mit einer Ausnahme: **Kolibri 1.1 braucht mit Denken mindestens 32.768 Token**, sonst bleibt die sichtbare Antwort leer, weil das Budget während des Denkens aufgebraucht wird. Der Proxy setzt dort 4.096 / 32.768 / 32.768.

> Kolibri 1.1 empfiehlt selbst Temperatur 1,0 und `top_p` 0,99. Für den Vergleich bleibt es bei den einheitlichen Werten; wer Produktionsqualität messen will, sollte die Hersteller-Defaults separat testen.

---

## Dateien

```
BürokratieBuster/
├── index.html          Oberfläche und Dialoge
├── styles.css          komplettes Design, responsive
├── data.js             Modelle, 12 Aufgaben, Raster, Demo-Texte, Checklisten
├── deadline.js         Fristenrechner nach §§ 187/188/193 BGB
├── quality.js          Sprachdiagnostik (Deutsch-Index, Denkökonomie)
├── needle.js           Needle-Test im Browser (Matrix, Heatmap, Export)
├── haystack.mjs        Prozeduraler Ticket- und Needle-Generator
├── haystack-server.mjs Modellprofile, Limits, Anfragen, Kosten
├── app.js              Rendering, Streaming, Kennzahlen, Bewertung, Export
├── pdf.mjs             PDF-Text-Extraktion ohne Dependencies
├── server.mjs          Static-Server + API-Proxy (Node, ohne Dependencies)
├── konzept.md          ausführliches Konzept und Testdesign
├── prompt.md           Copy-Paste-Prompt zum Nachbauen + Bewertungs-Prompt
└── README.md
```

---

## API-Vertrag des Proxys

### `GET /api/health`

```json
{ "ok": true, "configured": false, "baseURL": "https://llm.aihosting.mittwald.de/v1", "models": ["…"] }
```

`configured` sagt nur, ob ein Key in der Server-Umgebung liegt – nicht, ob er gültig ist.

### `POST /api/chat`

Request:

```json
{
  "model": "Kolibri-1.1",
  "effort": "low",
  "messages": [
    { "role": "system", "content": "…" },
    { "role": "user", "content": "…" }
  ]
}
```

Key per Header `x-mittwald-key: sk-...` oder aus `MITTWALD_API_KEY`.

Response: Server-Sent-Events-Stream im OpenAI-Format, inklusive `usage` am Ende. Fehler kommen als JSON mit `{ "error": { "message": "…" } }` und passendem HTTP-Status.

Der Proxy erlaubt nur die drei Modell-IDs, begrenzt die Body-Größe auf 1,5 MB, den Gesamtprompt auf 300.000 Zeichen und einen Dialog auf 40 Nachrichten, setzt ein Timeout von 240 Sekunden und begrenzt Anfragen auf 120 pro Minute und IP.

### `POST /api/pdf`

Nimmt die PDF als rohen Body (`Content-Type: application/pdf`, max. 5 MB) und liefert die Textebene als JSON zurück. Optional mit `?maxChars=20000` begrenzen.

```json
{
  "ok": true,
  "pages": 2,
  "pageCount": 2,
  "text": "[Seite 1]\n…",
  "chars": 3120,
  "truncated": false,
  "notes": ["1 Seite(n) ohne lesbare Textebene."]
}
```

- **Erkannt:** Flate, ASCII85 und LZW, Objekt-Streams (PDF 1.5+), Seitenbäume, WinAnsi und MacRoman sowie ToUnicode-CMaps (Umlaute über `ä`/`ß` hinaus).
- **Meldet offen:** verschlüsselte Dateien (`ENCRYPTED`), Scans ohne Textebene (`NO_TEXT`), gekürzte Texte und Seiten ohne Text.
- **Scans:** Ohne Textebene antwortet `/api/pdf` mit `NO_TEXT`; die UI versucht dann automatisch `/api/ocr`. CID-Schriften ohne ToUnicode bleiben eine Grenze.
- **Grenzen:** 5 MB, 200 Seiten, 400.000 Zeichen Extraktion, 10 Anfragen pro Minute und IP. Gleiche Origin-/Host-Prüfung wie `/api/chat`.
- **Chat-Budget:** Der Chat-Proxy nimmt bis 300.000 Zeichen Gesamtprompt an. Das entspricht grob 75.000 Input-Token pro Modell. Größere PDFs müssen geteilt werden; die UI prüft das vor dem Lauf.
- **Im UI:** In der Arena „Eigene Aufgabe“ aktivieren, dann *PDF wählen*. Der erkannte Text wird der Aufgabe beim Lauf als Ausgangstext angehängt. Er wird nur im Browser gehalten, nicht gespeichert und protokolliert.

### `POST /api/ocr` (GLM-OCR)

Nimmt eine PDF als rohen Body (max. 5 MB, **max. 30 Seiten**) und liest sie über GLM-OCR – auch Scans ohne Textebene. Der mittwald-Dokumenten-Proxy rendert die Seiten intern; es wird nichts gespeichert.

```json
{ "ok": true, "model": "GLM-OCR", "pages": 2, "text": "…", "usage": { "total_tokens": 2918 } }
```

- Key per Header `x-mittwald-key` oder aus `MITTWALD_API_KEY`.
- Rate-Limit 5/min, Timeout 240 s, gleiche Origin-/Host-Prüfung wie `/api/chat`.
- **OCR ist eine Erkennung, kein Wahrheitsbeweis:** Der Text kann Buchstabenfehler enthalten. Die UI kennzeichnet OCR-Dokumente und lässt den erkannten Text prüfen.

`POST /api/chat` akzeptiert nur `Content-Type: application/json` und prüft `Origin`, `Sec-Fetch-Site` und `Host` gegen die Allowlist. Der Static-Server liefert keine versteckten Pfadkomponenten (`.git`, `.env`, `.well-known`) und keine Symlink-Ziele außerhalb von `ROOT` aus.

---

## Kennzahlen

Die automatischen Werte sind **Diagnose, keine Note**:

- **Wörter / Sätze** – einfache Zählung.
- **Lesbarkeit** – Flesch-Ide-Näherung (180 − Ø Satzlänge − 58,5 × Ø Silben pro Wort). Deutsche Silbenzählung ist genähert.
- **Fakten** – wie viele der hinterlegten Prüfpunkte im Text vorkommen (String-Matching, kein Wahrheitsbeweis).
- **Amtsdeutsch-Index** – Nominalisierungen und typische Floskeln pro 100 Wörter.
- **Risiken** – bekannte Fallstricke aus dem Testkatalog, per Regex erkannt.
- **Zeit / Token / Kosten** – nur im Live-Modus; Token und Kosten aus der API-Usage, sonst geschätzt bzw. leer.

Der Gesamtwert entsteht ausschließlich aus den sechs manuellen Bewertungen:

```
Σ ((Ø Dimension − 1) × Gewicht) / 4
```

Maximal 100 Punkte. Ohne Bewertung gibt es keinen Gesamtwert.

---

## Grenzen

- **Keine Studie.** Zwölf Aufgaben, ein Lauf, ein Bewerter sind eine Stichprobe. Für belastbare Aussagen: drei Wiederholungen pro Aufgabe, randomisierte Reihenfolge, zwei blinde Bewerter.
- **Keine Rechtsberatung.** Alle Fälle sind erfunden; die Rechtsprüfung ersetzt keine Fachaufsicht.
- **Testphase.** Kolibri 1.1 und DeepSeek V4.1 Flash können von mittwald kurzfristig verändert oder abgeschaltet werden.
- **Parameterkompromiss.** Temperatur 0,7 ist ein Fairness-Kompromiss; Kolibri empfiehlt 1,0. Für einen Produktivvergleich sollte man die Hersteller-Defaults separat testen.
- **Kein Batch-Modus.** Die Website vergleicht eine Aufgabe pro Lauf. Ein Kurztest über vier Aufgaben ist manuell; ein automatischer Serienlauf ist Phase 2.

---

## Datenschutz und Sicherheit

- Alle Fälle, Namen, Aktenzeichen und Beträge sind **frei erfunden**.
- Es gibt keine Datenbank, keine Analytics, keine externen Skripte.
- Der Server speichert keine Prompts und keine Antworten. Antworten und Bewertungen bleiben im Browser.
- Der API-Key wird nicht geloggt. Im Browser liegt er in `sessionStorage` und ist mit dem Schließen des Tabs weg.
- Wer echte Fälle testet: personenbezogene Daten vorher entfernen, AV-Vertrag mit mittwald prüfen, § 203 StGB und Landesdatenschutz beachten.
- Die Seite ist ein Vergleichswerkzeug, kein produktives Fachverfahren.

### Rechtliche Hinweise von mittwald

Die Seite ist ein **unabhängiges Testprojekt**, keine offizielle mittwald-Anwendung und keine Rechtsberatung. Für die Nutzung von AI Hosting gelten die Dokumente von mittwald:

- [Datenschutzerklärung](https://www.mittwald.de/datenschutz)
- [AGB](https://www.mittwald.de/agb)
- [Impressum](https://www.mittwald.de/impressum)
- [Sicherheit](https://www.mittwald.de/sicherheit)
- [AI-Hosting & Datenschutz](https://developer.mittwald.de/de/docs/v2/platform/aihosting/access-and-usage/data-protection/) – Modelle laufen stateless, Inhalte werden nicht gespeichert; für Abrechnung und Stabilität fallen Metadaten an (IP, API-Key, Zeitpunkt, Tokenanzahl).

---

## Quellen

- [mittwald AI Hosting – Verfügbare Modelle](https://developer.mittwald.de/de/docs/v2/platform/aihosting/models/)
- [Kolibri-1.1](https://developer.mittwald.de/de/docs/v2/platform/aihosting/models/kolibri-1-1/)
- [DeepSeek-V4.1-Flash-1017](https://developer.mittwald.de/de/docs/v2/platform/aihosting/models/deepseek-v4-1-flash-1017/)
- [Qwen3.8-27B-NVFP4](https://developer.mittwald.de/de/docs/v2/platform/aihosting/models/qwen3-8-27b-nvfp4/)
- [AI Hosting – Produktseite](https://www.mittwald.de/mstudio/ai-hosting)

Modellnamen und Marken gehören den jeweiligen Herstellern. Dieses Projekt ist eine unabhängige Vergleichsoberfläche und keine offizielle mittwald-Anwendung.
