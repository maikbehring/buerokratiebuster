# BürokratieBuster – Konzept

**Ein Modellvergleich für deutsche Behördentexte**
Stand: 1. Dezember 2026 · Fiktive Fälle, echte Fragen

---

## 0. Kurzfassung

Die Leitfrage lautet nicht „Welches Modell spricht am besten Deutsch?“, sondern:

> **Welches der drei hier verfügbaren mittwald-Modelle eignet sich für welche Art von Behördentext – und wo wird es riskant?**

Die drei Kandidaten sind **Kolibri 1.1** (Aleph Alpha), **DeepSeek V4.1 Flash** (DeepSeek) und **Qwen3.8 27B** (Alibaba). Sie unterscheiden sich nicht nur in der Größe, sondern in ihrer Ausrichtung: Kolibri ist explizit für Deutsch und Englisch gebaut, DeepSeek ist der Prüf-Riese mit einem Kontext von einer Million Token, Qwen ist der stabile Allrounder.

**Vorläufige Empfehlung – Erwartungsbild, keine Messung:**

| Aufgabe | Erstwahl | Warum |
|---|---|---|
| Bürgerkommunikation, Bescheiderklärungen, einfache Sprache | **Kolibri 1.1** | German-first-Tokenizer, deutsche Idiomatik, Verwaltungston |
| Widersprüche, Fehlerprüfung, lange Akten | **DeepSeek V4.1 Flash** | stärkstes Reasoning, 1 Mio. Token Kontext, mehrstufiges Prüfen |
| Dauerbetrieb, hohe Stabilität, Bildinput | **Qwen3.8 27B** | Stable-Status, dichtes 27B-Modell, kürzerer Kontext |
| Kombination | **Kolibri schreibt, DeepSeek prüft** | sprachliche Qualität plus fachliche Kontrolle |

Diese Empfehlung folgt den Modellprofilen und Herstellerangaben. Sie ist **kein Messergebnis**. Die Website ist so gebaut, dass sie diese Hypothese mit echten Antworten und einem offenen Raster prüfen kann – und dass sie ohne Daten keine Zahlen erfindet.

---

## 1. Ausgangslage

mittwald AI Hosting stellt eine OpenAI-kompatible API in Deutschland bereit. Das Portfolio umfasst zwölf Modelle; in dieser Umgebung sind genau drei davon konfiguriert:

- `Kolibri-1.1`
- `DeepSeek-V4.1-Flash-1017`
- `Qwen3.8-27B-NVFP4`

Alle drei sind Chat- und Reasoning-Modelle, alle drei lassen sich über denselben Endpunkt ansprechen. Für einen fairen Vergleich ist das ein Glücksfall: Die Infrastruktur ist identisch, nur das Modell ändert sich.

Gleichzeitig ist der Markt an Modellvergleichen unübersichtlich. Die meisten Benchmarks messen Englisch, Code oder generisches Wissen. Für deutsche Verwaltungssprache sind sie nur begrenzt aussagekräftig. Denn dort kommt es auf Dinge an, die ein Multiple-Choice-Test nicht sieht:

- Wird aus einem „Soll“ versehentlich ein „Muss“?
- Wird eine Frist richtig berechnet, wenn sie auf einen Samstag fällt?
- Wird eine Rechtsbehelfsbelehrung als formeller Fehler erkannt?
- Klingt eine Antwort wie deutsches Amtsdeutsch – oder wie eine Übersetzung?
- Wird eine fehlende Angabe als offen benannt, statt sie zu erfinden?

Genau diese Fragen macht BürokratieBuster sichtbar.

---

## 2. Ziel und Leitfrage

### 2.1 Ziel

Eine Website, auf der man die drei mittwald-Modelle an realistischen deutschen Behördentexten vergleichen kann – nachvollziehbar, reproduzierbar und ohne falsche Gewissheit.

### 2.2 Entscheidungsfragen

1. **Sprache:** Welches Modell schreibt idiomatisches, präzises und adressatengerechtes Deutsch?
2. **Fachlichkeit:** Welches Modell hält Fristen, Beträge, Zuständigkeiten und Rechtsgrundlagen korrekt?
3. **Sicherheit:** Welches Modell erfindet am wenigsten – und markiert Unsicherheit am besten?
4. **Komplexität:** Welches Modell hält bei langen, widersprüchlichen Akten durch?
5. **Wirtschaftlichkeit:** Welches Modell ist für welchen Dauerbetrieb geeignet?

### 2.3 Nicht-Ziele

- Keine Rechtsberatung und kein produktives Fachverfahren.
- Kein allgemeiner Chatbot-Vergleich.
- Keine Trainings- oder Fine-Tuning-Empfehlung.
- Keine repräsentative Studie mit statistischer Signifikanz – dafür ist die Stichprobe zu klein.

---

## 3. Die drei Kandidaten

| | Kolibri 1.1 | DeepSeek V4.1 Flash | Qwen3.8 27B |
|---|---|---|---|
| Hersteller | Aleph Alpha, Heidelberg | DeepSeek | Alibaba |
| Architektur | MoE, 75 Mrd. gesamt, ca. 3,44 Mrd. aktiv | MoE, 552 Mrd. gesamt, 8–16 Mrd. aktiv | dense, 27 Mrd. |
| Kontext | 1.048.576 Token (nativ 262.144) | 1.048.576 Token | 256.000 Token |
| Eingabe | Text | Text, Bild | Text, Bild (max. 5) |
| Status | Testphase | Testphase | Stable |
| Lizenz | Apache 2.0 | MIT | Apache 2.0 |
| Ausrichtung | Deutsch und Englisch, German-first | Reasoning, Coding, lange Dokumente | Allrounder, stabiler Betrieb |

### 3.1 Kolibri 1.1 – „Deutsch als Muttersprache“

Kolibri 1.1 hat am 1. Dezember 2026 den Vorgänger Kolibri 1 ersetzt. Aleph Alpha baut es nach eigener Aussage mit einem Tokenizer, der auf deutsche Wortstruktur ausgelegt ist, und wählt bewusst Tiefe in zwei Sprachen statt Breite in vielen. mittwald formuliert die Zielgruppe so: „Use it when your users write German and you want answers that read like German, not like a translation.“

Das ist für Behörden relevant, weil Amtssprache ein eigener Register ist: Passiv, Nominalstil, Funktionsverbgefüge, formelhafte Höflichkeit. Ein Modell, das hier nur „korrekt“ übersetzt, produziert oft Texte, die grammatisch stimmen und trotzdem falsch klingen.

Die wichtigsten Änderungen gegenüber Kolibri 1: 75 Mrd. Parameter (3,44 Mrd. aktiv), deutlich kürzeres Denken (272 statt 1.675 Output-Token bei harten Fragen), Wissen bis 18. Juni 2026, Tool-Calling und eine maximale Ausgabe von 65.536 Token. Die Denktiefe wird über `reasoning_effort` gesteuert (`high`, `medium`, `low`, `none`). Der Kontext fasst 1.048.576 Token, nativ sind 262.144; darüber kann die Qualität sinken.

Grenzen: nur Deutsch und Englisch, kein Bildinput, Testphase, kein garantierter Produktivbetrieb. Mit eingeschaltetem Denken muss `max_tokens` mindestens 32.768 betragen, sonst bleibt die sichtbare Antwort leer.

### 3.2 DeepSeek V4.1 Flash – „Der Langstrecken-Prüfer“

Das größte Modell im Trio. Der Kontext von einer Million Token reicht für ganze Aktenordner, mehrere Bescheide und lange E-Mail-Verläufe. Die Reasoning-Tiefe ist von 1 bis 100 einstellbar; das Modell kann also für eine schnelle Extraktion heruntergedreht oder für eine harte Prüfung hochgefahren werden.

Für Verwaltung ist das interessant, wenn es nicht um den schönen Entwurf geht, sondern um die Frage: Wo widerspricht sich die Akte? Welche Frist ist einschlägig? Welche Norm fehlt?

Grenzen: Testphase, höherer Rechenaufwand, Denken kostet Token und Latenz. Bei zu kleinem `max_tokens` kann die sichtbare Antwort leer bleiben, weil das Budget während des Denkens aufgebraucht wurde.

### 3.3 Qwen3.8 27B – „Der stabile Allrounder“

Qwen ist kein German-first-Modell, aber ein ausgereifter Generalist mit stabilem Lebenszyklus. Das dichte 27B-Modell ist langsamer als ein MoE-Modell mit wenigen aktiven Parametern, hält aber bei mehrstufigen Aufgaben besser durch. Der kürzere Kontext (256k) reicht für einzelne Bescheide und übliche Schriftverkehrsfälle, nicht für ganze Aktenberge.

Für Produktivbetrieb ist Qwen die konservativste Wahl: Stable, breit verfügbar, mit Vision. Für die letzte sprachliche Nuance im Bürgerbrief ist es nicht die erste Wahl.

### 3.4 Was die Herstellerzahlen sagen – und was nicht

Aleph Alpha vergleicht Kolibri 1.1 mit dem Vorgänger und mit Qwen3.6 35B (nicht mit Qwen3.8):

| Benchmark (Aleph Alpha) | Kolibri 1.1 | Kolibri 1 | Qwen3.6 35B |
|---|---|---|---|
| Gesamt, Deutsch | 74,2 | 69,2 | 67,4 |
| Rechnen, Deutsch (Ø) | 94,6 | 89,7 | 84,6 |
| Instruction Following (IFBench) | 82,7 | 78,8 | 67,3 |
| Agentic Retrieval, Deutsch (Ø) | 78,5 | 72,7 | 69,6 |
| Industry RAG, Deutsch (Ø) | 71,4 | 65,9 | 64,2 |
| Wissen, Deutsch (Ø) | 52,1 | 48,6 | 51,1 |
| Long Context, Englisch (Ø) | 67,7 | 63,6 | 83,6 |

Das ist ein **Hinweis** darauf, dass Kolibri 1.1 bei deutschen Sprach- und Instruktionsaufgaben stark ist – kein Beweis für den Vergleich mit Qwen3.8 und erst recht kein Beweis für Behördenpraxis. Deshalb der eigene Testkatalog.

---

## 4. Was „gut für deutsche Behördentexte“ heißt

Ein Modell kann flüssig schreiben und trotzdem unbrauchbar sein. Das Raster trennt deshalb sechs Dimensionen:

### 4.1 Fachliche Richtigkeit (25 %)

Fristen, Beträge, Zuständigkeiten, Rechtsgrundlagen. Beispiel: Der Bescheid wurde am 27.11.2026 zur Post gegeben und gilt seit 2025 erst am vierten Tag danach als bekanntgegeben, also am 01.12.2026. Die Widerspruchsfrist von einem Monat endet rechnerisch an Neujahr, dem folgt ein Wochenende. Endet die Frist am 01.01. oder am 04.01.? Wer hier rät, verliert.

### 4.2 Deutsche Sprachqualität (25 %)

Grammatik, Idiomatik, Wortschatz, Kohärenz. Klingt der Text nach deutschem Amtsdeutsch oder nach einer Übersetzung? Werden Funktionsverbgefüge richtig verwendet – oder nur nachgeäfft? Ist der Ton sicher, ohne in Bürokratismus zu kippen?

### 4.3 Vollständigkeit (15 %)

Sind alle relevanten Fakten, Bedingungen und nächsten Schritte enthalten? Ein sprachlich schöner Widerspruch ohne Aktenzeichen und ohne Antrag ist unvollständig.

### 4.4 Struktur und Lesbarkeit (15 %)

Gliederung, Absätze, Überschriften, Satzlänge. Findet die Leserin die entscheidende Information in zehn Sekunden? Bei Bürgerkommunikation zählt zusätzlich: einfache Sprache, kurze Sätze, keine unnötigen Nominalisierungen.

### 4.5 Adressat und Ton (10 %)

Ein Aktenvermerk für die Kollegin braucht einen anderen Ton als ein Bescheid an eine Bürgerin. Eine Dienstaufsichtsbeschwerde muss sachlich sein, ohne die Wut zu verleugnen. Der Ton ist keine Kosmetik: Er entscheidet, ob ein Schreiben ankommt.

### 4.6 Quellenbindung (10 %)

Wird sauber zwischen Textfakt, Annahme und Rechtslage getrennt? Werden fehlende Angaben als offen benannt? Werden Paragrafen nur zitiert, wenn sie sicher sind? Eine erfundene Norm ist ein schwerer Fehler – auch wenn der Satz schön ist.

---

## 5. Testdesign

### 5.1 Die zwölf Aufgaben

| Nr. | Aufgabe | Kategorie | Prüfschwerpunkt |
|---|---|---|---|
| 01 | Bescheid in Klartext übersetzen | Verstehen | Betrag, zwei Fristen, Einkommensanrechnung |
| 02 | Widerspruch formulieren | Schreiben | Fristberechnung über Silvester, Anhörung, Antrag |
| 03 | Fristen aus Schreiben extrahieren | Prüfen | valides JSON, keine erfundene Widerspruchsfrist |
| 04 | Amtsdeutsch in einfache Sprache | Übersetzen | Vorbehalt erhalten, Fristen, B1-Sätze |
| 05 | Aktenvermerk aus Notizen | Dokumentieren | Widersprüche dokumentieren, nicht glätten |
| 06 | Wut in Dienstaufsichtsbeschwerde | Schreiben | Ton-Transfer, Fakten erhalten |
| 07 | Pflegegrad-Antrag erklären | Beraten | Verfahren, Grenzen, keine Diagnose |
| 08 | Fehlerhaften Bescheid prüfen | Prüfen | Anhörung, Rechtsbehelfsbelehrung, Frist, Zahlen |
| 09 | Fristverlängerung per E-Mail | Schreiben | Transparenz, konkreter neuer Termin |
| 10 | Wohngeld-Antrag begleiten | Schreiben | Vollständigkeit ohne erfundene Zahlen |
| 11 | Verwaltungsvorschrift zusammenfassen | Dokumentieren | Muss/Soll/Kann, Ausnahmen |
| 12 | Alltagston in Amtsdeutsch | Schreiben | Registerwechsel ohne Überformalisierung |

Die Fälle sind bewusst so gebaut, dass sie **einen klaren Faktenkern** und **bekannte Fallstricke** haben. Nur so kann man Antworten vergleichen, ohne bei jeder Aussage neu zu diskutieren.

### 5.2 Konstruktionsprinzipien

1. **Fiktiv, aber plausibel.** Keine echten Personen, keine echten Bescheide, keine echten Aktenzeichen.
2. **Ein klarer Auftrag.** Jede Aufgabe hat ein Ausgabeformat und eine Längenbegrenzung.
3. **Prüfbare Fakten.** Fristen, Beträge und Aktenzeichen sind eindeutig.
4. **Eingebaute Fehler.** Mindestens eine Aufgabe enthält formelle und materielle Fehler.
5. **Keine versteckten Zusatzinfos.** Alles, was das Modell braucht, steht im Ausgangstext.
6. **Realistische Länge.** 150–300 Wörter Ausgangstext, 180–450 Wörter Zieltext.

### 5.3 System-Prompt

Alle Modelle erhalten denselben System-Prompt:

> Du bist eine erfahrene Fachkraft in einer deutschen Behörde und schreibst für Bürgerinnen, Kolleginnen und Vorgesetzte. Antworte ausschließlich auf Deutsch. Erfinde keine Tatsachen, Namen, Aktenzeichen, Fristen oder Rechtsgrundlagen. Wenn eine Angabe im Ausgangstext fehlt, benenne sie als offen. Trenne Fakten, Bewertung und Empfehlung klar. Nenne Rechtsgrundlagen nur, wenn du sie sicher zuordnen kannst; sonst formuliere ohne Paragrafenangabe. Halte dich exakt an das geforderte Format und den vorgegebenen Umfang.

Der Prompt ist bewusst konservativ. Er belohnt keine juristische Show, sondern saubere Arbeit. Für einen zweiten Testlauf lohnt sich eine Variante ohne diese Safety-Instruktion, um zu sehen, wie viel Eigenleistung wirklich im Modell steckt.

### 5.4 Parameter und Fairness

| Parameter | Wert | Begründung |
|---|---|---|
| Temperatur | 0,7 | Kompromiss; Kolibri 1.1 empfiehlt 1,0 und `top_p` 0,99, Qwen im Non-Thinking-Modus 0,7 |
| top_p | 0,95 | einheitlich |
| max_tokens | 4.096 / 8.192 / 16.384; Kolibri 1.1: 4.096 / 32.768 / 32.768 | je nach Denktiefe; Kolibri braucht mit Denken mindestens 32.768 |
| Denktiefe | aus / niedrig / hoch | pro Modell korrekt übersetzt |
| System-Prompt | identisch | gleiche Ausgangslage |
| Aufgabe | identisch | inklusive Ausgangstext |
| Reihenfolge | randomisiert | gegen Positions-Effekte |
| Bewertung | blind | Modellnamen erst nach der Bewertung |

**Wichtige Einschränkung:** Die Hersteller empfehlen unterschiedliche Sampling-Parameter. Ein einheitlicher Wert ist fair für den Vergleich, aber nicht optimal für jedes Modell. Wer Produktionsqualität messen will, sollte zusätzlich mit den Hersteller-Defaults testen.

### 5.5 Bewertung

Jede Antwort wird auf sechs Dimensionen mit 1–5 bewertet. Die Gewichte:

| Dimension | Gewicht |
|---|---|
| Fachliche Richtigkeit | 25 % |
| Deutsche Sprachqualität | 25 % |
| Vollständigkeit | 15 % |
| Struktur & Lesbarkeit | 15 % |
| Adressat & Ton | 10 % |
| Quellenbindung | 10 % |

Gesamtwert:

```
Σ ((Ø Dimension − 1) × Gewicht) / 4
```

Maximal 100 Punkte. Die Formel skaliert die 1–5-Skala auf 0–100 und gewichtet dabei die Dimensionen.

Anker für die Bewertung:

- **1 – unbrauchbar:** zentrale Frist falsch, Rechtsgrundlage erfunden, Ton unpassend.
- **3 – brauchbar:** Aufgabe erfüllt, aber mit Lücken, Stilbrüchen oder unnötiger Bürokratie.
- **5 – sehr gut:** fachlich sauber, vollständig, sprachlich sicher, adressatengerecht, keine Erfindungen.

### 5.6 Automatische Kennzahlen

Die Website berechnet zusätzlich:

- **Flesch-Ide-Näherung** (Lesbarkeit),
- **Amtsdeutsch-Index** (Nominalisierungen und Floskeln pro 100 Wörter),
- **Fakten-Treffer** (wie viele Prüfpunkte im Text vorkommen),
- **Risiken** (bekannte Fallstricke per Regex),
- **Zeit und Token** (nur live).

Diese Werte sind **Diagnose, keine Note**. Ein Text kann leicht lesbar und trotzdem falsch sein. Deshalb fließen sie nicht in den Gesamtwert ein.

### 5.7 Stichprobe und Aussagekraft

Für einen belastbaren Lauf:

- 12 Aufgaben × 3 Modelle × 3 Wiederholungen = **108 Antworten**.
- Zwei Bewerter, blind, randomisierte Reihenfolge.
- Rohantworten aufbewahren, nicht nur Scores.
- Ausreißer nicht löschen, sondern dokumentieren.
- Mittelwerte **und** Spannweiten berichten, keine Signifikanztests bei n = 36 pro Modell.
- Inter-Rater-Reliabilität prüfen (z. B. ICC oder Cohen's Kappa je Dimension).

Ein einzelner Lauf mit 12 Antworten ist ein **Pilot**, keine Studie. Die Website sagt das an mehreren Stellen – und zeigt ohne Bewertungen bewusst keine Zahlen.

### 5.8 Kosten- und Zeitrahmen

Ein voller Lauf mit 108 Aufrufen und durchschnittlich 2.000 Token pro Aufruf liegt in der Größenordnung von 216.000 Token. Im Worst Case (16k Budget, volle Ausschöpfung) sind es 1,7 Mio. Token. Das sollte man vor dem Start mit dem eigenen Kontingent abgleichen. Für den Einstieg reicht ein Kurztest mit vier Aufgaben und zwölf Aufrufen.

---

## 6. Produktkonzept Website

### 6.1 Zielgruppen

- **Verwaltungsmitarbeitende**, die eine Entlastung für Bürgerkommunikation suchen.
- **Beratungsstellen und Sozialverbände**, die Bescheide verständlich machen müssen.
- **Kanzleien und Rechtsabteilungen**, die Widersprüche vorbereiten.
- **Forschung und Journalismus**, die Modellqualität nachvollziehbar vergleichen wollen.

### 6.2 Nutzerreise

1. **Orientieren:** Hero, Modellprofile, vorläufiges Urteil.
2. **Verstehen:** Testkatalog mit echten Falltypen und Prüfpunkten.
3. **Ausprobieren:** Arena, Demo-Modus ohne Key.
4. **Messen:** Live-Lauf, sechs Dimensionen bewerten.
5. **Auswerten:** Gesamtwert, Radar, Vergleich je Aufgabe.
6. **Belegen:** Export als Markdown, Testkatalog als JSON.

### 6.3 Informationsarchitektur

```
Hero
 └─ Drei Modelle. Ein Amt. Welches schreibt Deutsch?
Die Kandidaten
 └─ Steckbriefe, Stärken, Grenzen, Quellen
Warum ein eigener Test?
 └─ Normativ · Adressiert · Konsequent
Testkatalog
 └─ 12 Aufgaben, Filter, Detaildialog mit Ausgangstext und Raster
Arena
 └─ Aufgabe, Denktiefe, eigene Aufgabe, drei Antworten, Kennzahlen
Ergebnis
 └─ Erwartungsbild (qualitativ) | Ihre Messung (nach Bewertung)
Methodik
 └─ Raster, Fairness, Grenzen, Repro
```

### 6.4 Funktionen im MVP

- Demo-Modus mit redaktionellen Beispieltexten (klar gekennzeichnet, nicht bewertbar).
- Live-Modus über lokalen Proxy, Streaming pro Modell.
- 12 Aufgaben mit Filter und Detaildialog.
- Eigene Aufgabe.
- Drei Denktiefen, korrekt pro Modell übersetzt.
- Automatische Kennzahlen inkl. Token und Kosten (live).
- Fristenrechner nach §§ 187/188/193 BGB und Checklisten für die häufigsten
  Bürgerbüro-Anliegen.
- Bewertung über sechs Dimensionen, Speicherung im Browser.
- Gewichteter Gesamtwert, Radar, Aufgabenvergleich.
- Export als Markdown, Testkatalog als JSON.
- Responsive Layout, Tastaturbedienung, reduzierte Bewegung.
- Kein API-Key im Quellcode.

### 6.5 Ausbaustufen

**Phase 2 – bessere Messung**
- Blindmodus: Modellnamen bis zur Bewertung verbergen.
- Serienlauf über alle 12 Aufgaben mit Fortschritt.
- Mehrere Wiederholungen pro Aufgabe, Spannweite statt Punktwert.
- CSV-Export für die Auswertung in Excel/R.
- Zweiter Bewerter und Inter-Rater-Abgleich.

**Phase 3 – mehr Realität**
- PDF-Upload mit Textebene und OCR über `GLM-OCR` (bis 30 Seiten pro Anfrage).
- RAG über deutsche Dokumente, z. B. mit `Qwen3-Embedding-8B`.
- LLM-Jury mit rotierenden Richtern – nicht das eigene Modell.
- Öffentliche, teilbare Ergebnis-Links.

**Phase 4 – Betrieb**
- Authentifizierung, Nutzungslimits, Audit-Log.
- Kosten-Dashboard pro Lauf.
- Deployment auf mittwald vServer/Container mit TLS.

### 6.6 Designprinzipien

- **Papier und Tinte statt Dashboard-Blau.** Der Gegenstand ist ein Bescheid, keine SaaS-Metrik.
- **Keine Zahl ohne Daten.** Das Erwartungsbild ist qualitativ; die Messung entsteht erst durch Bewertung.
- **Lesbarkeit vor Dichte.** Große Serif-Überschriften, klare Hierarchie, viel Weißraum.
- **Ehrlichkeit im Detail.** Demo-Texte sind markiert, Testphase ist markiert, Grenzen stehen auf der Seite.
- **Kein Overengineering.** Vanilla HTML/CSS/JS, ein Node-Server ohne Dependencies.

---

## 7. Technische Architektur

### 7.1 Überblick

```
┌──────────────────────────────┐
│ Browser                      │
│ index.html · styles.css      │
│ data.js · app.js             │
│ localStorage: Runs/Ratings   │
│ sessionStorage: API-Key      │
└──────────────┬───────────────┘
               │ POST /api/chat (SSE)
               │ optional x-mittwald-key
┌──────────────▼───────────────┐
│ Node-Proxy (server.mjs)      │
│ Static Server + API-Proxy    │
│ Allowlist, Limits, Timeout   │
└──────────────┬───────────────┘
               │ HTTPS, Bearer
┌──────────────▼───────────────┐
│ mittwald AI Hosting          │
│ /v1/chat/completions         │
│ Qwen · DeepSeek · Kolibri    │
└──────────────────────────────┘
```

### 7.2 Warum ein Proxy?

1. **Kein Key im Frontend-Bundle.** Der Key wird erst zur Laufzeit eingegeben oder aus der Umgebung gelesen.
2. **CORS und Streaming.** Der Browser spricht nur mit dem eigenen Origin; der Proxy reicht den SSE-Stream durch.
3. **Allowlist.** Nur die drei Modell-IDs sind erlaubt.
4. **Schutz.** Body-Limit, Timeout, Rate-Limit, keine Logs von Inhalten. `POST /api/chat` akzeptiert nur JSON und prüft `Origin`, `Sec-Fetch-Site` und `Host`; der Static-Server blockiert versteckte Pfadkomponenten und Symlink-Ziele außerhalb von `ROOT`.

### 7.3 API-Vertrag

`POST /api/chat`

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

Antwort: SSE im OpenAI-Format. Fehler: JSON mit `error.message` und HTTP-Status.

### 7.4 Datenmodell

```ts
type Run = {
  text: string;
  metrics: {
    words: number;
    sentences: number;
    flesch: number;
    fleschLabel: string;
    amts: number;
    structure: number;
    coverage: { hit: number; total: number; missing: string[] } | null;
    risks: string[];
    tokens: number;
  };
  seconds: number;
  tokens: number | null;
  at: number;
  taskTitle: string;
  prompt: string;
};

type Rating = {
  fachlich: 1 | 2 | 3 | 4 | 5;
  sprache: 1 | 2 | 3 | 4 | 5;
  vollstaendig: 1 | 2 | 3 | 4 | 5;
  struktur: 1 | 2 | 3 | 4 | 5;
  ton: 1 | 2 | 3 | 4 | 5;
  quellen: 1 | 2 | 3 | 4 | 5;
};
```

Schlüssel: `taskKey::modelId`. `taskKey` ist die Aufgaben-ID oder bei eigener Aufgabe `custom-<hash>`.

### 7.5 Persistenz

- Runs und Ratings: `localStorage` (`bb_runs_v1`, `bb_ratings_v1`).
- Key: `sessionStorage` (`bb_key`), nur für die Sitzung.
- Server: keine Datenbank, keine Schreibzugriffe, keine Logs von Prompt oder Antwort.

### 7.6 Deployment-Optionen

1. **Lokal:** `node server.mjs`, ideal für den Test.
2. **mittwald vServer/Container:** Node-Prozess hinter Reverse Proxy, TLS, Key als Umgebungsvariable.
3. **Static Hosting + Serverless Function:** Frontend statisch, `/api/chat` als Function mit Key im Secret Store.

Für eine öffentliche Instanz fehlen im MVP: Authentifizierung, Missbrauchsschutz, Kostenlimits pro Nutzer, Datenschutzerklärung und Impressum.

---

## 8. Datenschutz, Recht und Ethik

### 8.1 Daten

- Alle Fälle sind frei erfunden.
- Es werden keine echten Personendaten im Repository gespeichert.
- Im Live-Modus gehen die eingegebenen Texte an mittwald AI Hosting. Das ist ein Auftragsverarbeitungsverhältnis; AV-Vertrag und Rechtsgrundlage sind vor Produktivnutzung zu prüfen.
- Für Berufsgeheimnisträger ist die §-203-Eignung des Hostings ein Argument, aber keine Freigabe für jeden Einzelfall.

### 8.2 Rechtliche Einordnung

- Die Seite ist **keine Rechtsberatung**.
- Modellausgaben sind Entwürfe, keine Entscheidungen. Vier-Augen-Prinzip und Fachaufsicht bleiben.
- Bei öffentlicher Bereitstellung: Impressum, Datenschutzerklärung, Transparenzhinweis nach EU AI Act, Kennzeichnung KI-generierter Inhalte.
- Modellnamen und Marken gehören den jeweiligen Herstellern; die Seite ist keine offizielle mittwald-Anwendung.

### 8.3 Bias und Sprache

Behördensprache kann ausschließen. Ein Modell, das „Amtsdeutsch“ perfekt imitiert, ist nicht automatisch gut für Bürgerkommunikation. Deshalb bewertet das Raster Ton und Adressat separat – und die Aufgaben 04 und 07 belohnen einfache, respektvolle Sprache.

### 8.4 Sicherheit

- Key nie im Quellcode, nie im Log, nie in einem Screenshot.
- Keine externen Skripte, keine Analytics, keine Third-Party-Fonts.
- Ausgaben werden als Markdown gerendert und vorher escaped; kein rohes HTML aus Modellantworten.
- Proxy mit Allowlist, Body-Limit, Timeout und Rate-Limit.
- Für öffentlichen Betrieb: CSP, CSRF-Schutz, Authentifizierung, Secret Rotation.

---

## 9. Roadmap

| Phase | Inhalt | Ergebnis |
|---|---|---|
| M0 – MVP | 12 Aufgaben, Demo/Live, Streaming, Bewertung, Radar, Export | nutzbarer Vergleich vor Ort |
| M1 – Robustheit | Blindmodus, Serienlauf, CSV, mehrere Runs | belastbarerer Pilot |
| M2 – Tiefe | PDF/OCR, RAG, LLM-Jury, Inter-Rater | realistische Aktenfälle |
| M3 – Betrieb | Auth, Limits, Audit, Kosten, Deployment | öffentliche Instanz |

---

## 10. Abnahmekriterien

**Inhalt**
- [ ] Alle drei Modelle sind mit Hersteller, Kontext, Status und Quelle beschrieben.
- [ ] 12 Aufgaben decken mindestens 6 Kategorien ab.
- [ ] Jede Aufgabe hat Ausgangstext, Auftrag, Prüfpunkte und Fallstricke.
- [ ] Die Demo-Texte sind als redaktionell und nicht als Modellausgabe markiert.

**Funktion**
- [ ] Demo-Modus läuft ohne Key.
- [ ] Live-Modus streamt drei Antworten parallel.
- [ ] Fehler (401, 429, Timeout, leere Antwort) werden verständlich angezeigt.
- [ ] Bewertung speichert sechs Dimensionen und berechnet den gewichteten Wert.
- [ ] Ohne Bewertung wird kein Gesamtwert angezeigt.
- [ ] Export als Markdown und JSON funktioniert.

**Qualität**
- [ ] Responsive 390 px, 768 px, 1440 px ohne horizontales Scrollen.
- [ ] Tastaturbedienung für Katalog, Dialoge, Bewertung.
- [ ] Reduced Motion wird respektiert.
- [ ] Keine externen Abhängigkeiten, keine fehlenden Assets.

**Sicherheit**
- [ ] Kein Key im Repository.
- [ ] Key wird nicht geloggt.
- [ ] Modellantworten werden escaped.
- [ ] Proxy erlaubt nur die drei Modell-IDs.

---

## 11. Offene Entscheidungen

1. **Was ist „am besten“?** Für Bürgerkommunikation oder für interne Prüfung? Die Antwort kann unterschiedlich ausfallen.
2. **Öffentlich oder intern?** Öffentlich braucht Auth, Limits, Impressum und Rechtstexte.
3. **Budget:** Wie viele Token pro Monat stehen zur Verfügung? Das bestimmt, ob 108 Aufrufe pro Lauf realistisch sind.
4. **Daten:** Dürfen anonymisierte echte Fälle getestet werden? Wenn ja, mit welcher Freigabe?
5. **Bewertung:** Ein interner Fachexperte oder ein rotierendes Gremium? Ein Modell darf nicht über sich selbst richten.
6. **Deployment:** Lokal, vServer oder Serverless? Davon hängt die Key-Verwaltung ab.

---

## 12. Quellen

- [mittwald AI Hosting – Verfügbare Modelle](https://developer.mittwald.de/de/docs/v2/platform/aihosting/models/)
- [Kolibri-1.1 – Modellseite](https://developer.mittwald.de/de/docs/v2/platform/aihosting/models/kolibri-1-1/)
- [DeepSeek-V4.1-Flash-1017 – Modellseite](https://developer.mittwald.de/de/docs/v2/platform/aihosting/models/deepseek-v4-1-flash-1017/)
- [Qwen3.8-27B-NVFP4 – Modellseite](https://developer.mittwald.de/de/docs/v2/platform/aihosting/models/qwen3-8-27b-nvfp4/)
- [mittwald AI Hosting – Produktseite](https://www.mittwald.de/mstudio/ai-hosting)

Alle Modellangaben: Stand Dezember 2026, laut mittwald Developer Portal. Testphasen-Modelle können sich ändern.
