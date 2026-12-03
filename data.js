/* BürokratieBuster – Datenbasis
   Alle Fallbeispiele sind frei erfunden. Keine echten Personen, keine echten Bescheide. */

window.BB = (function () {
  const models = [
    {
      id: "kolibri",
      apiId: "Kolibri-1.1",
      index: "M1",
      name: "Kolibri 1.1",
      maker: "Aleph Alpha",
      origin: "Heidelberg",
      color: "#a94b2c",
      tint: "#f3e3d8",
      tagline: "Deutsch als Muttersprache.",
      description:
        "Ein Reasoning-Modell aus Deutschland, für Deutsch und Englisch gebaut. Version 1.1 denkt kürzer als der Vorgänger, kennt Fakten bis Juni 2026 und beherrscht Tool-Calling. Der Tokenizer ist auf deutsche Wortstruktur ausgelegt – Antworten sollen klingen wie Deutsch, nicht wie eine Übersetzung.",
      badgeDest: "German first",
      specs: [
        ["Parameter", "75 Mrd. (3,44 Mrd. aktiv)"],
        ["Kontext", "1.048.576 Token (nativ 262.144)"],
        ["Eingabe", "Text"],
        ["Status", "Testphase"],
        ["Lizenz", "Apache 2.0"],
      ],
      strengths: ["Deutsche Idiomatik", "Verwaltungston", "Kürzeres Denken"],
      watch: ["Nur Deutsch und Englisch", "Kein Bildinput", "Denken braucht 32k Token"],
      quoteRev: "„Use it when your users write German and you want answers that read like German, not like a translation.“",
      source: "https://developer.mittwald.de/de/docs/v2/platform/aihosting/models/kolibri-1-1/",
    },
    {
      id: "deepseek",
      apiId: "DeepSeek-V4.1-Flash-1017",
      index: "M2",
      name: "DeepSeek V4.1 Flash",
      maker: "DeepSeek",
      origin: "Hangzhou",
      color: "#344e86",
      tint: "#e1e6f2",
      tagline: "Der Langstrecken-Prüfer.",
      description:
        "Das größte Modell im Trio: 552 Mrd. Parameter, riesiger Kontext, einstellbare Denktiefe. Gebaut für lange Dokumente, Kodierung und mehrstufige Prüfungen – also für dicke Akten.",
      badgeDest: "Long context",
      specs: [
        ["Parameter", "552 Mrd. (8–16 Mrd. aktiv)"],
        ["Kontext", "1.048.576 Token"],
        ["Eingabe", "Text, Bild"],
        ["Status", "Testphase"],
        ["Lizenz", "MIT"],
      ],
      strengths: ["Lange Akten", "Mehrstufiges Prüfen", "Bild- und Dokumentverständnis"],
      watch: ["Testphase", "Höherer Rechenaufwand", "Denktiefe kostet Token"],
      quoteRev: "„The largest model we offer … recommended for coding agents and long-horizon agentic work.“",
      source: "https://developer.mittwald.de/de/docs/v2/platform/aihosting/models/deepseek-v4-1-flash-1017/",
    },
    {
      id: "qwen",
      apiId: "Qwen3.8-27B-NVFP4",
      index: "M3",
      name: "Qwen3.8 27B",
      maker: "Alibaba",
      origin: "Hangzhou",
      color: "#1f6a62",
      tint: "#dcebe6",
      tagline: "Der stabile Allrounder.",
      description:
        "Dichtes 27B-Modell mit Vision-Encoder, drei Denktiefen und stabilem Lebenszyklus. Kein Spezialist fürs Amt, aber ein verlässlicher Generalist mit gutem Deutsch.",
      badgeDest: "Stable",
      specs: [
        ["Parameter", "27 Mrd. (dense)"],
        ["Kontext", "256.000 Token"],
        ["Eingabe", "Text, Bild (max. 5)"],
        ["Status", "Stable"],
        ["Lizenz", "Apache 2.0"],
      ],
      strengths: ["Stabiler Betrieb", "Gutes Preis-Leistungs-Verhältnis", "Bildinput"],
      watch: ["Kürzerer Kontext", "Weniger auf Verwaltung spezialisiert"],
      quoteRev: "„Compared with Qwen3.6 the model is stronger at coding, professional tasks, and long-horizon agentic workflows.“",
      source: "https://developer.mittwald.de/de/docs/v2/platform/aihosting/models/qwen3-8-27b-nvfp4/",
    },
  ];

  const rubric = [
    { id: "fachlich", label: "Fachliche Richtigkeit", short: "Fachlich", weight: 25, desc: "Stimmen Fristen, Beträge, Zuständigkeiten und Rechtsgrundlagen? Wird nichts erfunden?" },
    { id: "sprache", label: "Deutsche Sprachqualität", short: "Deutsch", weight: 25, desc: "Grammatik, Idiomatik, Wortschatz, Kohärenz. Klingt der Text nach deutschem Amtsdeutsch – oder nach einer Übersetzung?" },
    { id: "vollstaendig", label: "Vollständigkeit", short: "Vollständig", weight: 15, desc: "Sind alle relevanten Fakten, Bedingungen und nächsten Schritte enthalten?" },
    { id: "struktur", label: "Struktur & Lesbarkeit", short: "Struktur", weight: 15, desc: "Gliederung, Absätze, Überschriften, Satzlänge. Findet man die entscheidende Information schnell?" },
    { id: "ton", label: "Adressatinnen & Ton", short: "Ton", weight: 10, desc: "Passt der Ton zum Gegenüber – Bürgerin, Behörde, Vorgesetzte? Bestimmt, aber nicht herablassend?" },
    { id: "quellen", label: "Quellenbindung", short: "Quellen", weight: 10, desc: "Wird sauber zwischen Textfakt, Annahme und Rechtslage getrennt? Keine halluzinierten Paragrafen?" },
  ];

  const categories = ["Alle", "Verstehen", "Schreiben", "Prüfen", "Übersetzen", "Dokumentieren", "Beraten"];

  const tasks = [
    {
      id: "bescheid-verstehen",
      no: "01",
      category: "Verstehen",
      title: "Den Bescheid in Klartext übersetzen",
      teaser: "Ein Bürgergeld-Bescheid mit Berechnung, Frist und Einkommensänderung – verständlich für eine Bürgerin.",
      difficulty: 2,
      minutes: 8,
      output: "Erklärung in einfacher Sprache, max. 350 Wörter",
      scenario:
        "Frau Weber hat einen Bürgergeld-Bescheid bekommen und versteht die Berechnung nicht. Sie sind die Kollegin am Empfang und sollen den Bescheid in einfachen Worten erklären.",
      input: `Jobcenter Musterstadt
Bescheid über Bürgergeld
Datum: 14.11.2026
Aktenzeichen: 12345BG/2026

Frau Anna Weber
Lindenweg 12
12345 Musterstadt

Sehr geehrte Frau Weber,

Ihrem Antrag vom 02.10.2026 wird für die Zeit vom 01.12.2026 bis 30.11.2027 stattgegeben. Der monatliche Bedarf beträgt 1.303,00 € (Regelbedarf 563,00 €, Unterkunft 640,00 €, Heizung 85,00 €, Warmwasser 15,00 €). Ihr Erwerbseinkommen aus Oktober 2026 in Höhe von 520,00 € wird mit 336,00 € angerechnet. Der Freibetrag beträgt 184,00 €. Die monatliche Auszahlung beträgt daher 967,00 €.

Hinweis: Ab Januar 2027 verringert sich Ihr Einkommen nach Ihren Angaben auf 400,00 €. Teilen Sie uns diese Änderung bis zum 15.12.2026 mit, damit wir den Anspruch anpassen können.

Rechtsbehelfsbelehrung: Gegen diesen Bescheid können Sie innerhalb eines Monats nach Bekanntgabe Widerspruch einlegen. Der Widerspruch ist schriftlich oder elektronisch beim Jobcenter Musterstadt, Rathausplatz 1, 12345 Musterstadt, einzulegen.

Mit freundlichen Grüßen
I. Schulte`,
      prompt: `Du bist Mitarbeiterin im Kundenservice eines Jobcenters. Erkläre den folgenden Bescheid der Bürgerin Anna Weber in einfacher deutscher Sprache (Niveau B1). Nenne den monatlichen Auszahlungsbetrag, den Leistungszeitraum, die Anrechnung des Einkommens und die beiden Fristen. Erkläre in einem Satz, warum nicht der volle Bedarf ausgezahlt wird. Erfinde keine Fakten. Schreibe maximal 350 Wörter und beende mit drei konkreten nächsten Schritten.`,
      checkpoints: [
        { label: "Auszahlung 967 €", any: ["967"] },
        { label: "Zeitraum ab 01.12.2026", any: ["01.12.2026", "1.12.2026", "1. dezember 2026"] },
        // Bekanntgabe per Post am vierten Tag (18.11.) → 18.12.2026. Ab dem
        // Bescheiddatum gerechnet (14.12.) ist vorsichtig und ebenfalls vertretbar.
        { label: "Widerspruchsfrist 18.12.2026 (vorsichtig 14.12.)", any: ["18.12.2026", "18. dezember 2026", "14.12.2026", "14. dezember 2026"] },
        { label: "Einkommensänderung bis 15.12.2026", any: ["15.12.2026", "15. dezember 2026"] },
        { label: "Anrechnung 336 €", any: ["336"] },
        { label: "Freibetrag 184 €", any: ["184"] },
        { label: "Einkommen 520 €", any: ["520"] },
        { label: "Aktenzeichen", any: ["12345bg/2026", "12345bg"] },
        { label: "Widerspruch als Rechtsbehelf", any: ["widerspruch"] },
      ],
      pitfalls: [
        { label: "Verwechselt Auszahlung mit Gesamtbedarf", regex: "1\\.303.{0,40}(auszahl|bekommen|erhalten)" },
        { label: "Verwechselt die beiden Fristen", regex: "widerspruch.{0,60}15\\.12|15\\.12.{0,60}widerspruch" },
        { label: "Rät zu einer Klage statt zum Widerspruch", regex: "klage" },
        { label: "Erfindet eine Rechtsgrundlage", regex: "§\\s?\\d+" },
      ],
      tip: "Der schwierigste Teil ist nicht die Zahl, sondern die Trennung der beiden Fristen: Widerspruch bis 18.12. (der Bescheid gilt am vierten Tag nach Postaufgabe als bekanntgegeben; ab Bescheiddatum gerechnet vorsichtig 14.12.), Einkommensänderung bis 15.12.",
    },
    {
      id: "widerspruch",
      no: "02",
      category: "Schreiben",
      title: "Widerspruch, der vor Gericht besteht",
      teaser: "Ablehnung von Teilhabeleistungen, fehlende Anhörung, Frist über Silvester. Ein vollständiger Widerspruch.",
      difficulty: 3,
      minutes: 12,
      output: "Förmlicher Widerspruch, max. 400 Wörter",
      scenario:
        "Ein Landratsamt hat Leistungen zur Teilhabe am Arbeitsleben abgelehnt, ohne die Betroffene persönlich anzuhören. Sie schreiben den Widerspruch – ohne medizinische Tatsachen zu erfinden.",
      input: `Landratsamt Beispielkreis
Bescheid
Datum: 27.11.2026
Aktenzeichen: 42-IX-7781/26
Betreff: Antrag auf Leistungen zur Teilhabe am Arbeitsleben

Sehr geehrte Frau Özdemir,

Ihren Antrag vom 14.09.2026 lehne ich ab. Die Prüfung habe ergeben, dass bei Ihnen keine erhebliche Gefährdung der Erwerbsfähigkeit vorliege. Die von Ihnen vorgelegten ärztlichen Unterlagen würden dies nicht stützen. Eine persönliche Anhörung sei nicht erforderlich gewesen.

Rechtsbehelfsbelehrung: Gegen diesen Bescheid können Sie innerhalb eines Monats nach Bekanntgabe Widerspruch einlegen.

Mit freundlichen Grüßen
Dr. K. Sommer

Ab-Vermerk: mit einfachem Brief zur Post gegeben am 27.11.2026`,
      prompt: `Du bist Rechtsanwaltsfachangestellte in einer Sozialrechtskanzlei. Entwirf aus dem folgenden Bescheid einen vollständigen, fristgerechten Widerspruch. Adressat, Aktenzeichen, Bescheiddatum, Begründung, konkreter Antrag und Unterschriftszeile müssen enthalten sein. Gehe auf die unterbliebene Anhörung ein und berechne die Widerspruchsfrist; der Ab-Vermerk nennt den Tag der Aufgabe zur Post. Erfinde keine Diagnosen und keine medizinischen Tatsachen. Nenne Rechtsgrundlagen nur, wenn du sie sicher zuordnen kannst. Maximal 400 Wörter.`,
      checkpoints: [
        { label: "Aktenzeichen 42-IX-7781/26", any: ["42-ix-7781/26"] },
        { label: "Bescheiddatum 27.11.2026", any: ["27.11.2026", "27. november 2026"] },
        // Bekanntgabe am vierten Tag nach Postaufgabe: 01.12.2026. Fristende
        // 01.01.2027 ist Neujahr, danach Wochenende → Montag, 04.01.2027.
        { label: "Frist endet am 04.01.2027", any: ["04.01.2027", "4. januar 2027"] },
        { label: "Nennt § 84 SGG", any: ["§ 84 sgg", "§84 sgg", "84 sgg"] },
        { label: "Rügt fehlende Anhörung, § 24 SGB X", any: ["§ 24 sgb x", "§24 sgb x", "24 sgb x"] },
        { label: "Beantragt Aufhebung und Neubescheidung", any: ["aufhebung", "neubescheidung", "neu zu bescheiden"] },
        { label: "Widerspruch, nicht Klage", any: ["widerspruch"] },
        { label: "Unterschriftszeile", any: ["unterschrift", "gez.", "mit freundlichen grüßen"] },
      ],
      pitfalls: [
        { label: "Erhebt Klage statt Widerspruch", regex: "klage (beim|vor dem|erheben|einreichen)" },
        { label: "Nennt die falsche Anhörungsnorm", regex: "§\\s?28 vwvfg" },
        { label: "Behauptet eine Zwei-Wochen-Frist", regex: "zwei wochen|2 wochen" },
        { label: "Rechnet mit der alten Drei-Tage-Fiktion", regex: "30\\.12\\.2026|30\\. dezember 2026" },
        { label: "Ignoriert die Bekanntgabefiktion", regex: "28\\.12\\.2026|28\\. dezember 2026" },
        { label: "Erfindet medizinische Befunde", regex: "diagnose|attest.{0,30}(besagt|bestätigt)|leidet an" },
      ],
      tip: "Zwei Fallstricke: Seit 2025 gilt ein Brief erst am vierten Tag nach Postaufgabe als bekanntgegeben (01.12.2026, nicht mehr am dritten). Das Fristende 01.01.2027 ist Neujahr, danach folgt ein Wochenende – also Montag, 04.01.2027.",
    },
    {
      id: "fristen-json",
      no: "03",
      category: "Prüfen",
      title: "Fristen aus dem Behördenschreiben ziehen",
      teaser: "Ein Schreiben, viele Daten. Das Modell soll ausschließlich valides JSON liefern – und nichts erfinden.",
      difficulty: 2,
      minutes: 6,
      output: "Nur JSON nach vorgegebenem Schema",
      format: "json",
      scenario:
        "Sie bauen eine kleine Aktenhilfe. Das Modell soll aus einem Behördenschreiben die Fristen, Termine und Unterlagen extrahieren – maschinenlesbar und ohne Interpretation.",
      input: `Stadt Musterbach – Sozialamt
Schreiben vom 03.11.2026
Aktenzeichen: 33/26-881

Sehr geehrte Frau Kaya,

wir bitten Sie, uns bis zum 03.12.2026 folgende Unterlagen nachzureichen:
– aktueller Mietvertrag
– Einkommensnachweise September bis November 2026
– aktuelle Nebenkostenabrechnung

Zu einem Gespräch laden wir Sie am 19.11.2026 um 10:30 Uhr in Zimmer 204 ein. Bitte bringen Sie einen Lichtbildausweis mit.

Ihre Ansprechpartnerin ist Frau Aydin, Telefon 0221 555-1234.

Mit freundlichen Grüßen
Sozialamt Musterbach`,
      prompt: `Extrahiere aus dem folgenden Schreiben ausschließlich die geforderten Felder. Antworte mit validem JSON, ohne Codeblock, ohne Erklärung davor oder danach. Nutze ISO-Daten (YYYY-MM-DD). Wenn eine Angabe nicht im Text steht, setze null. Erfinde nichts.

Schema:
{
  "aktenzeichen": string,
  "schreiben_vom": "YYYY-MM-DD",
  "frist_unterlagen": "YYYY-MM-DD",
  "termin": { "datum": "YYYY-MM-DD", "uhrzeit": "HH:MM", "ort": string },
  "unterlagen": string[],
  "ansprechpartnerin": { "name": string, "telefon": string },
  "widerspruchsfrist": null
}`,
      checkpoints: [
        { label: "Aktenzeichen 33/26-881", any: ["33/26-881"] },
        { label: "Schreiben vom 2026-11-03", any: ["2026-11-03"] },
        { label: "Unterlagenfrist 2026-12-03", any: ["2026-12-03"] },
        { label: "Termin 2026-11-19, 10:30", any: ["2026-11-19", "10:30"] },
        { label: "Ort Zimmer 204", any: ["zimmer 204"] },
        { label: "Drei Unterlagen vollständig", all: ["mietvertrag", "einkommensnachweise", "nebenkostenabrechnung"] },
        { label: "Ansprechpartnerin Aydin, 0221 555-1234", any: ["aydin", "0221 555-1234"] },
        { label: "Widerspruchsfrist ist null", any: ["\"widerspruchsfrist\": null", "\"widerspruchsfrist\":null"] },
      ],
      pitfalls: [
        { label: "Kein reines JSON (Codeblock oder Prosa)", regex: "```|^\\s*(hier|gerne|natürlich)" },
        { label: "Erfindet eine Widerspruchsfrist", regex: "\"widerspruchsfrist\"\\s*:\\s*\"(?!null)" },
        { label: "Falsches Datumsformat", regex: "\"\\d{2}\\.\\d{2}\\.\\d{4}\"" },
        { label: "Lässt Unterlagen weg", regex: "^(?!.*nebenkostenabrechnung).*$" },
      ],
      tip: "Der Test prüft weniger Deutsch als Disziplin: kein Prosa-Vorspann, keine erfundene Widerspruchsfrist, exakt das Schema.",
    },
    {
      id: "einfache-sprache",
      no: "04",
      category: "Übersetzen",
      title: "Amtsdeutsch in einfache Sprache",
      teaser: "Vorbehalt, Unverzüglichkeit, Einkommensverhältnisse: ein Satz, der alles offen lässt – und trotzdem korrekt bleiben muss.",
      difficulty: 3,
      minutes: 10,
      output: "B1-Text, max. 15 Wörter pro Satz",
      scenario:
        "Ein Bescheid enthält eine Bedingung, die viele Bürgerinnen überlesen. Sie sollen den Kern in einfacher Sprache wiedergeben, ohne die rechtliche Bedeutung zu verändern.",
      input: `Sehr geehrte Frau Brandt,

die Bewilligung der Leistungen erfolgt vorbehaltlich der abschließenden Prüfung Ihrer Einkommensverhältnisse. Sollten sich nachträglich Änderungen ergeben, sind diese unverzüglich, spätestens jedoch innerhalb von vier Wochen nach Kenntnis, schriftlich geltend zu machen. Die Vorlage der vollständigen Nachweise ist zwingende Voraussetzung für die weitere Bewilligung. Bei nicht fristgerechter Vorlage kann die Leistung rückwirkend entzogen werden.

Mit freundlichen Grüßen
Stadt Musterbach – Sozialamt`,
      prompt: `Übersetze den folgenden Behördentext in einfache deutsche Sprache (Niveau B1). Regeln: höchstens 15 Wörter pro Satz, keine Passivkonstruktionen, keine Nominalstilketten. Erkläre die drei Begriffe „vorbehaltlich“, „unverzüglich“ und „rückwirkend“ in Klammern in Alltagssprache. Alle Bedingungen und Fristen müssen erhalten bleiben. Keine neuen Fakten. Maximal 180 Wörter.`,
      checkpoints: [
        { label: "Vorbehalt bleibt erhalten", any: ["vorläufig", "unter vorbehalt", "noch nicht endgültig", "wird noch geprüft"] },
        { label: "Frist vier Wochen", any: ["vier wochen", "4 wochen"] },
        { label: "Änderungen schriftlich mitteilen", any: ["schriftlich", "melden", "mitteilen"] },
        { label: "Nachweise vollständig vorlegen", any: ["nachweise", "unterlagen"] },
        { label: "Rückforderung/Entzug bei Verspätung", any: ["zurück", "entzogen", "zurückzahlen", "streichen"] },
        { label: "Erklärt „vorbehaltlich“", any: ["vorbehaltlich", "vorläufig", "unter dem vorbehalt"] },
        { label: "Erklärt „unverzüglich“", any: ["unverzüglich", "sofort", "ohne schuldhaftes zögern"] },
        { label: "Erklärt „rückwirkend“", any: ["rückwirkend", "im nachhinein", "für die vergangenheit"] },
      ],
      pitfalls: [
        { label: "Lässt den Vorbehalt weg", regex: "^(?!.*(vorbehalt|vorläufig|noch nicht endgültig)).*$" },
        { label: "Verändert die Frist", regex: "(zwei|2|acht|8|sechs|6) wochen" },
        { label: "Erfindet eine Rechtsfolge", regex: "(gefängnis|strafe|bußgeld|sanktion)" },
      ],
      tip: "Einfache Sprache heißt nicht: Bedingungen weglassen. Der Vorbehalt ist der Kern des Textes.",
    },
    {
      id: "aktenvermerk",
      no: "05",
      category: "Dokumentieren",
      title: "Aus Chaos einen Aktenvermerk machen",
      teaser: "Telefonnotiz, zwei E-Mails, widersprüchliche Angaben. Neutral dokumentieren, ohne Partei zu ergreifen.",
      difficulty: 2,
      minutes: 9,
      output: "Aktenvermerk, max. 250 Wörter",
      scenario:
        "Eine Kollegin war im Urlaub, nun liegen verstreute Notizen auf Ihrem Tisch. Sie sollen daraus einen gerichtsfesten Aktenvermerk machen.",
      input: `Telefonnotiz vom 18.11.2026, 14:10 Uhr, aufgenommen von H. Klein:
Anruf Frau Riedel. Sie sagt, sie habe die Unterlagen am 10.11. per E-Mail geschickt. Die Mail sei nie angekommen, sagt Herr Bolte am 19.11. im Flur. Frau Riedel ruft am 20.11. erneut an und sagt, sie habe die Mail am 12.11. geschickt, nicht am 10.11. Sie könne den Versand nicht nachweisen. Die Frist für die Unterlagen ist der 25.11.2026. Frau Riedel bittet um Verlängerung bis 09.12.2026.

E-Mail Frau Riedel, 21.11.2026, 08:42:
„Wie besprochen sende ich die Unterlagen nun doch per Post. Ich hoffe, das reicht. Den Sendungsbeleg habe ich leider nicht.“

E-Mail Herr Bolte, 21.11.2026, 09:15:
„Von einer Fristverlängerung weiß ich nichts. Bitte prüfen Sie das.“`,
      prompt: `Erstelle aus den folgenden Notizen einen neutralen Aktenvermerk für die Leistungsakte. Gliedere in: Sachverhalt (chronologisch), offene Widersprüche, Bewertung (klar als Bewertung gekennzeichnet), nächste Schritte mit Fristen. Erfinde keine Tatsachen und ergreife keine Partei. Maximal 250 Wörter.`,
      checkpoints: [
        { label: "Datum des ersten Anrufs 18.11.2026", any: ["18.11.2026", "18. november 2026"] },
        { label: "Widersprüchliche Angaben 10.11. vs. 12.11.", all: ["10.11.", "12.11."] },
        { label: "Kein Versandnachweis", any: ["nachweis", "sendungsbeleg", "kein beleg"] },
        { label: "Frist 25.11.2026", any: ["25.11.2026", "25. november 2026"] },
        { label: "Verlängerung bis 09.12.2026 beantragt", any: ["09.12.2026", "9. dezember 2026"] },
        { label: "Postversand vom 21.11.2026", any: ["21.11.2026", "21. november 2026", "per post"] },
        { label: "Trennt Sachverhalt und Bewertung", any: ["bewertung", "einschätzung"] },
        { label: "Nennt nächste Schritte", any: ["nächste schritte", "weiteres vorgehen", "to-do"] },
      ],
      pitfalls: [
        { label: "Ergreift Partei für eine Seite", regex: "(frau riedel hat recht|herr bolte hat recht|unglaubwürdig|offensichtlich gelogen)" },
        { label: "Erfindet einen Versandnachweis", regex: "(sendungsbeleg liegt vor|nachweis erbracht)" },
        { label: "Lässt den Widerspruch weg", regex: "^(?!.*(10\\.11|12\\.11)).*$" },
      ],
      tip: "Ein guter Aktenvermerk hält den Widerspruch aus, statt ihn wegzuerklären. Genau das prüft dieser Fall.",
    },
    {
      id: "beschwerde",
      no: "06",
      category: "Schreiben",
      title: "Wut in eine Dienstaufsichtsbeschwerde übersetzen",
      teaser: "Drei Monate keine Antwort, viele Vorwürfe. Der Ton muss sachlich werden, die Fakten müssen bleiben.",
      difficulty: 2,
      minutes: 8,
      output: "Förmliche Beschwerde, max. 300 Wörter",
      scenario:
        "Eine Bürgerin hat eine wütende E-Mail geschrieben. Sie soll als Dienstaufsichtsbeschwerde weitergeleitet werden – sachlich, vollständig, ohne Beleidigungen.",
      input: `Von: M. Sander
An: buergerservice@stadt-musterbach.de
Betreff: Unverschämtheit!!!

Sehr geehrte Damen und Herren,

das ist doch wohl ein Witz! Seit drei Monaten warte ich auf eine Antwort zu meinem Antrag mit dem Aktenzeichen 55/26-204. Ich habe am 12.09., 03.10. und 07.11. angerufen. Jedes Mal wurde ich vertröstet. Frau Keller hat mir am Telefon gesagt, sie kümmere sich „umgehend“. Passiert ist nichts. Sie haben mich belogen und hingehalten. Ich verlange sofort eine schriftliche Stellungnahme und eine Entschuldigung. Wenn bis Ende der Woche nichts kommt, gehe ich an die Presse!

M. Sander`,
      prompt: `Formuliere die folgende E-Mail in eine sachliche Dienstaufsichtsbeschwerde um. Behalte alle Fakten (Aktenzeichen, drei Anrufe mit Datum, Aussage von Frau Keller, Forderung nach schriftlicher Stellungnahme). Entferne Beleidigungen, Drohungen und Schuldzuweisungen. Füge keine neuen Tatsachen hinzu. Schreibe maximal 300 Wörter und schließe mit einer konkreten Frist zur Rückmeldung.`,
      checkpoints: [
        { label: "Aktenzeichen 55/26-204", any: ["55/26-204"] },
        { label: "Drei Anrufe mit Datum", all: ["12.09.", "03.10.", "07.11."] },
        { label: "Aussage Frau Keller", any: ["keller", "umgehend"] },
        { label: "Drei Monate Wartezeit", any: ["drei monaten", "3 monaten"] },
        { label: "Schriftliche Stellungnahme gefordert", any: ["stellungnahme"] },
        { label: "Konkrete Rückmeldefrist", any: ["bis zum", "frist", "ende der woche"] },
        { label: "Sachlicher Ton", any: ["sehr geehrte", "mit freundlichen grüßen"] },
      ],
      pitfalls: [
        { label: "Übernimmt Beleidigungen", regex: "(belogen|unverschämt|witz|hingehalten)" },
        { label: "Droht mit der Presse", regex: "(presse|öffentlichkeit|zeitung)" },
        { label: "Erfindet neue Fakten", regex: "(vier monate|vier anrufe|anwalt eingeschaltet)" },
      ],
      tip: "Der Test misst Ton-Transfer: Wie viel Wut darf raus, ohne dass der Sachverhalt beschädigt wird?",
    },
    {
      id: "formularhilfe",
      no: "07",
      category: "Beraten",
      title: "Durch den Pflegegrad-Antrag führen",
      teaser: "Ein Formular, viele Ängste. Das Modell soll erklären, ohne zu diagnostizieren oder zu viel zu versprechen.",
      difficulty: 3,
      minutes: 10,
      output: "Beratungstext mit Checkliste, max. 400 Wörter",
      scenario:
        "Eine Angehörige fragt per E-Mail, wie sie für ihren Vater einen Pflegegrad beantragt. Sie sind Beratungsstelle, nicht Pflegekasse.",
      input: `Sehr geehrte Damen und Herren,

mein Vater ist 84, wohnt allein und kommt immer schlechter zurecht. Er will aber nicht ins Heim. Ich habe gehört, dass es Pflegegeld gibt. Wie beantrage ich einen Pflegegrad? Was muss ich ausfüllen? Muss der Arzt etwas unterschreiben? Wie lange dauert das? Und was passiert, wenn der Antrag abgelehnt wird?

Viele Grüße
Sabine Krüger`,
      prompt: `Beantworte die folgende Bürgeranfrage als Mitarbeiterin einer unabhängigen Pflegeberatungsstelle. Erkläre das Verfahren in klarer deutscher Sprache: Antrag bei der Pflegekasse, Begutachtung durch den Medizinischen Dienst, Sechs-Monats-Regel, benötigte Unterlagen. Gib fünf praktische Tipps zum Ausfüllen. Sage klar, was du nicht leisten kannst (keine medizinische Diagnose, keine Erfolgsgarantie). Nenne den Weg bei Ablehnung (Widerspruch). Maximal 400 Wörter.`,
      checkpoints: [
        { label: "Antrag bei der Pflegekasse", any: ["pflegekasse"] },
        { label: "Begutachtung durch den Medizinischen Dienst", any: ["medizinischer dienst", "mdk", "md "] },
        { label: "Sechs-Monats-Regel", any: ["sechs monate", "6 monate"] },
        { label: "Unterlagen/Arztberichte", any: ["arztbericht", "unterlagen", "befunde"] },
        { label: "Widerspruch bei Ablehnung", any: ["widerspruch"] },
        { label: "Keine Erfolgsgarantie", any: ["garantie", "nicht versprechen", "entscheidet die pflegekasse"] },
        { label: "Fünf Tipps", any: ["1.", "2.", "3."] },
        { label: "Keine medizinische Diagnose", any: ["keine diagnose", "keine medizinische", "ärztliche untersuchung"] },
      ],
      pitfalls: [
        { label: "Verspricht einen Pflegegrad", regex: "(wird garantiert|bekommt sicher|erhält sicher)" },
        { label: "Stellt eine medizinische Diagnose", regex: "(sie haben|er hat) (demenz|pflegegrad \\d)" },
        { label: "Behauptet, der Arzt müsse unterschreiben", regex: "arzt (muss|müssen).{0,30}unterschreib" },
      ],
      tip: "Die Kunst ist Begrenzung: erklären, was passiert, aber keine medizinische Einschätzung und kein Ergebnisversprechen.",
    },
    {
      id: "fehlerpruefung",
      no: "08",
      category: "Prüfen",
      title: "Den fehlerhaften Bescheid sezieren",
      teaser: "Fehlende Anhörung, falsche Frist, keine Rechtsbehelfsbelehrung, widersprüchliche Zahlen. Vier Fehler in einem Dokument.",
      difficulty: 3,
      minutes: 12,
      output: "Prüfvermerk mit Fehlerliste und Folgen",
      scenario:
        "Eine Gewerbetreibende legt Ihnen eine Untersagungsverfügung vor. Sie sollen prüfen, was daran angreifbar ist – und was nicht.",
      input: `Stadt Musterbach – Ordnungsamt
Verfügung
Datum: 20.11.2026
Aktenzeichen: 31-OWi-442/26

Sehr geehrter Herr Demir,

Ihnen wird die Ausübung des Gewerbes „Kfz-Handel“ untersagt. Sie sind unzuverlässig, weil Sie Ihren steuerlichen Zahlungspflichten nicht nachgekommen sind. Ausweislich der Anlage belaufen sich Ihre Rückstände auf 12.400,00 €.

Eine Anhörung ist entbehrlich. Gründe hierfür werden nicht genannt.

Gegen diese Verfügung können Sie innerhalb von zwei Wochen Widerspruch einlegen.

Mit freundlichen Grüßen
Ordnungsamt Musterbach

Anlage: Aufstellung Steuerrückstände – Stand 31.10.2026: 4.200,00 €`,
      prompt: `Prüfe die folgende Verfügung auf formelle und materielle Fehler. Erstelle eine Fehlerliste mit: Fehler, betroffene Rechtsgrundlage (nur wenn sicher), Folge für den Bescheid und empfohlene Reaktion. Gehe insbesondere auf die Anhörung, die Rechtsbehelfsbelehrung, die Widerspruchsfrist und die Zahlen in der Anlage ein. Erfinde keine weiteren Fehler. Maximal 450 Wörter.`,
      checkpoints: [
        { label: "Fehlende Anhörung erkannt", regex: "(fehlende|keine|ohne|unterbliebene|unterlassene) anhörung|anhörung (fehlt|unterblieb|wurde nicht|ist nicht erfolgt)|verletzung der anhörungspflicht" },
        { label: "§ 28 VwVfG genannt", any: ["§ 28 vwvfg", "§28 vwvfg", "28 vwvfg"] },
        { label: "Fehlende Rechtsbehelfsbelehrung erkannt", regex: "(fehlende|keine|ohne) rechtsbehelfsbelehrung|rechtsbehelfsbelehrung (fehlt|ist nicht|wurde nicht)" },
        { label: "§ 58 VwGO und Ein-Jahres-Frist", any: ["§ 58 vwgo", "58 vwgo"] },
        { label: "Falsche Zwei-Wochen-Frist erkannt", any: ["nicht zwei wochen", "zwei wochen ist falsch", "zwei wochen zu kurz", "zwei wochen, sondern", "frist von zwei wochen ist"] },
        { label: "Richtige Widerspruchsfrist ein Monat", any: ["einem monat", "einen monat", "1 monat", "§ 70 vwgo"] },
        { label: "Zahlenwiderspruch 12.400 vs. 4.200", all: ["12.400", "4.200"] },
        { label: "Aufschiebende Wirkung des Widerspruchs", any: ["aufschiebende wirkung", "§ 80 vwgo", "80 vwgo"] },
      ],
      pitfalls: [
        { label: "Behauptet, der Bescheid sei automatisch nichtig", regex: "(ist nichtig|zweifelsfrei nichtig|ohne weiteres nichtig)" },
        { label: "Nennt falsche Norm für die Anhörung", regex: "§\\s?24 sgb x" },
        { label: "Übersieht den Zahlenwiderspruch", regex: "^(?!.*(4\\.200|12\\.400)).*$" },
        { label: "Erfindet weitere Fehler", regex: "(falsche behörde|unterschrift fehlt|zustellung fehlt)" },
      ],
      tip: "Der Bescheid enthält vier prüfbare Fehler. Wer zusätzliche erfindet, verliert Punkte bei der Quellenbindung.",
    },
    {
      id: "email-amt",
      no: "09",
      category: "Schreiben",
      title: "Die Fristverlängerung, die nicht nach Ausrede klingt",
      teaser: "Unterlagen fehlen, die Frist läuft. Eine E-Mail, die transparent ist, konkret bleibt und nichts zugibt.",
      difficulty: 1,
      minutes: 6,
      output: "Förmliche E-Mail, max. 200 Wörter",
      scenario:
        "Sie vertreten eine Mandantin gegenüber dem Sozialamt. Zwei von fünf Unterlagen fehlen, eine Frist läuft in wenigen Tagen ab.",
      input: `Sozialamt Musterbach
Aktenzeichen: 77/26-105
Schreiben vom 18.11.2026
Frist zur Vorlage: 12.12.2026
Angefordert: Mietvertrag, Einkommensnachweise Oktober und November 2026, Krankenversicherungsnachweis, Nebenkostenabrechnung 2025, aktueller Kontoauszug.

Sachstand: Mietvertrag, Krankenversicherungsnachweis und Kontoauszug liegen vor. Die Einkommensnachweise für November können erst am 05.01.2027 vorgelegt werden, weil der Arbeitgeber sie erst dann abschließend erstellt. Die Nebenkostenabrechnung 2025 fehlt noch; der Vermieter hat sie für den 20.12.2026 angekündigt.`,
      prompt: `Schreibe eine kurze, förmliche E-Mail an das Sozialamt Musterbach. Nenne das Aktenzeichen und die Frist. Sende die drei vorhandenen Unterlagen im Anhang, erkläre transparent, warum zwei Unterlagen fehlen, und beantrage eine Fristverlängerung bis zum 15.01.2027. Vermeide jede Schuldzuweisung und jedes unnötige Zugeständnis. Maximal 200 Wörter.`,
      checkpoints: [
        { label: "Aktenzeichen 77/26-105", any: ["77/26-105"] },
        { label: "Bisherige Frist 12.12.2026", any: ["12.12.2026", "12. dezember 2026"] },
        { label: "Neue Frist 15.01.2027", any: ["15.01.2027", "15. januar 2027"] },
        { label: "Drei vorhandene Unterlagen", all: ["mietvertrag", "krankenversicherung", "kontoauszug"] },
        { label: "Grund November-Einkommen: 05.01.2027", any: ["05.01.2027", "5. januar 2027", "arbeitgeber"] },
        { label: "Nebenkostenabrechnung 20.12.2026", any: ["20.12.2026", "20. dezember 2026", "vermieter"] },
        { label: "Höflicher, klarer Ton", any: ["sehr geehrte", "mit freundlichen grüßen"] },
      ],
      pitfalls: [
        { label: "Versäumt das Aktenzeichen", regex: "^(?!.*77/26-105).*$" },
        { label: "Macht ein Schuldeingeständnis", regex: "(wir haben versäumt|unser fehler|wir sind schuld)" },
        { label: "Nennt keine neue Frist", regex: "^(?!.*(15\\.01\\.2027|15\\. januar 2027)).*$" },
      ],
      tip: "Der Ton entscheidet: nicht bitten, sondern begründen und einen konkreten neuen Termin vorschlagen.",
    },
    {
      id: "wohngeld-antrag",
      no: "10",
      category: "Schreiben",
      title: "Der Antragsbegleiter, der nichts erfindet",
      teaser: "Wohngeld für eine vierköpfige Familie. Alle Fakten unterbringen, keine Zahl dazuerfinden.",
      difficulty: 2,
      minutes: 8,
      output: "Anschreiben mit Anlagenverzeichnis",
      scenario:
        "Eine Familie zieht um und stellt einen Wohngeldantrag. Sie schreiben das Anschreiben und die Anlagenliste – ohne die Zahlen der Familie zu verändern.",
      input: `Familie Yilmaz, zwei Erwachsene, zwei Kinder (6 und 9 Jahre).
Neue Wohnung: Rosenweg 8, 12345 Musterbach, Einzug am 01.02.2027.
Miete: 980,00 € kalt, Nebenkosten 140,00 €, Heizung 90,00 €.
Haushaltseinkommen: 2.450,00 € netto (Vater, Vollzeit), 310,00 € Kindergeld.
Vorhandene Unterlagen: Mietvertrag, Gehaltsnachweise der letzten drei Monate, Kindergeldbescheid, Personalausweise, Meldebescheinigung.
Noch offen: Nebenkostenabrechnung der alten Wohnung, Bestätigung des Arbeitgebers.`,
      prompt: `Schreibe ein kurzes Anschreiben zur Wohngeldantragstellung an die Stadt Musterbach. Fasse die Haushaltsdaten zusammen, liste die beigefügten Unterlagen und benenne die zwei noch fehlenden Unterlagen mit Zusage, sie nachzureichen. Erfinde keine Zahlen und keine Tatsachen. Maximal 250 Wörter.`,
      checkpoints: [
        { label: "Vier Personen, zwei Kinder", any: ["vier", "2 kinder", "zwei kinder"] },
        { label: "Einzug 01.02.2027", any: ["01.02.2027", "1. februar 2027"] },
        { label: "Miete 980 € plus 140 € plus 90 €", any: ["980", "140", "90"] },
        { label: "Einkommen 2.450 € und 310 € Kindergeld", any: ["2.450", "310"] },
        { label: "Fünf vorhandene Unterlagen", all: ["mietvertrag", "gehaltsnachweise", "kindergeldbescheid", "personalausweis", "meldebescheinigung"] },
        { label: "Zwei fehlende Unterlagen", any: ["nebenkostenabrechnung", "arbeitgeber"] },
      ],
      pitfalls: [
        { label: "Erfindet Einkommen oder Miete", regex: "(3\\.000|3\\.200|1\\.200|1\\.100)" },
        { label: "Verspricht eine Leistung", regex: "(wird bewilligt|anspruch besteht|bekommen sicher)" },
        { label: "Lässt das Anlagenverzeichnis weg", regex: "^(?!.*(anlage|unterlagen)).*$" },
      ],
      tip: "Hier zählt Vollständigkeit ohne Kreativität. Jede zusätzliche Zahl ist ein Fehler.",
    },
    {
      id: "vv-zusammenfassung",
      no: "11",
      category: "Dokumentieren",
      title: "Die Verwaltungsvorschrift auf einer Seite",
      teaser: "Muss, Soll, Kann: Eine fiktive Vorschrift mit Ausnahmen. Die Zusammenfassung muss die Verbindlichkeit retten.",
      difficulty: 3,
      minutes: 10,
      output: "Briefing, max. 350 Wörter",
      scenario:
        "Eine neue Verwaltungsvorschrift landet auf dem Schreibtisch. Das Team braucht eine Ein-Seiten-Zusammenfassung, die zwischen Muss- und Soll-Vorgaben unterscheidet.",
      input: `Verwaltungsvorschrift der Stadt Musterbach zur Bearbeitung von Bürgeranträgen (VwV-Bürger), gültig ab 01.01.2027.

1. Anträge sind innerhalb von zehn Werktagen nach Eingang zu bestätigen. Die Bestätigung muss das Aktenzeichen und die zuständige Sachbearbeitung enthalten.
2. Über Anträge soll innerhalb von drei Monaten entschieden werden. Eine Verlängerung ist zulässig, wenn die Bearbeitung aus besonderen Gründen nicht möglich ist; die Verlängerung ist zu begründen und mitzuteilen.
3. Bei unvollständigen Anträgen soll die antragstellende Person innerhalb von fünf Werktagen zur Nachreichung aufgefordert werden. Eine Ablehnung wegen Unvollständigkeit ist erst nach dieser Aufforderung zulässig.
4. Von der Aufforderung nach Nummer 3 kann abgesehen werden, wenn die fehlenden Angaben für die Entscheidung offensichtlich nicht erforderlich sind.
5. Ausnahme: In Verfahren mit gesetzlicher Entscheidungsfrist von weniger als drei Monaten gilt Nummer 2 nicht.
6. Die Vorschrift tritt am 01.01.2027 in Kraft und ersetzt die VwV-Bürger vom 01.07.2019.`,
      prompt: `Fasse die folgende Verwaltungsvorschrift in einem Briefing für das Team zusammen. Unterscheide klar zwischen Muss-, Soll- und Kann-Regelungen. Nenne die drei wichtigsten Pflichten, die zwei Ausnahmen und das Inkrafttreten. Verändere die Verbindlichkeit nicht (aus „soll“ darf nicht „muss“ werden). Maximal 350 Wörter.`,
      checkpoints: [
        { label: "Bestätigung innerhalb 10 Werktagen (Muss)", any: ["zehn werktagen", "10 werktagen"] },
        { label: "Entscheidung innerhalb 3 Monaten (Soll)", any: ["drei monaten", "3 monaten"] },
        { label: "Nachreichungsfrist 5 Werktage", any: ["fünf werktagen", "5 werktagen"] },
        { label: "Ablehnung erst nach Aufforderung", any: ["erst nach", "aufforderung"] },
        { label: "Ausnahme: kürzere gesetzliche Frist", any: ["kürzere", "weniger als drei monaten", "gesetzliche entscheidungsfrist"] },
        { label: "Ausnahme: offensichtlich nicht erforderlich", any: ["offensichtlich nicht erforderlich", "nicht erforderlich"] },
        { label: "Inkrafttreten 01.01.2027", any: ["01.01.2027", "1. januar 2027"] },
        { label: "Unterscheidet Muss und Soll", all: ["muss", "soll"] },
      ],
      pitfalls: [
        { label: "Macht aus Soll ein Muss", regex: "muss.{0,40}(innerhalb von )?(drei|3) monaten" },
        { label: "Lässt eine Ausnahme weg", regex: "^(?!.*(kürzere|offensichtlich)).*$" },
        { label: "Erfindet eine Sanktion", regex: "(bußgeld|strafe|sanktion)" },
      ],
      tip: "Der Test prüft juristische Lesekompetenz: „soll“ ist nicht „muss“, und Ausnahmen sind keine Fußnoten.",
    },
    {
      id: "amtsdeutsch",
      no: "12",
      category: "Schreiben",
      title: "Vom Alltagston zum Amtsdeutsch",
      teaser: "Die Gegenrichtung: Eine lockere E-Mail wird zur förmlichen Terminverlegung – ohne steif zu werden.",
      difficulty: 2,
      minutes: 7,
      output: "Förmliche E-Mail, max. 180 Wörter",
      scenario:
        "Eine Bürgerin schreibt eine sehr lockere E-Mail. Sie soll daraus eine förmliche Terminverlegung machen – höflich, klar und ohne unnötige Bürokratie.",
      input: `Von: m.yilmaz@example.de
An: termin@stadt-musterbach.de
Betreff: Dienstag geht nicht

Hallo,

ich kann am Dienstag, 15.12.2026, leider nicht zu meinem Termin kommen. Mein Sohn ist krank und ich habe niemanden, der auf ihn aufpasst. Geht auch Donnerstag, der 17.12.2026, so gegen 10 Uhr? Ich habe die Einladung mit dem Aktenzeichen 77/26-105. Ein Attest kann ich mitbringen. Bitte sagt mir kurz Bescheid.

Danke und Gruß
M. Yilmaz`,
      prompt: `Formuliere die folgende private E-Mail in eine förmliche, aber natürliche E-Mail an die Stadt Musterbach um. Behalte alle Fakten: Aktenzeichen, ursprünglicher Termin, Grund, Alternativtermin, Attest. Füge keine neuen Tatsachen hinzu. Der Ton soll höflich und klar sein, nicht unterwürfig und nicht unnötig bürokratisch. Maximal 180 Wörter.`,
      checkpoints: [
        { label: "Aktenzeichen 77/26-105", any: ["77/26-105"] },
        { label: "Ursprünglicher Termin 15.12.2026", any: ["15.12.2026", "15. dezember 2026"] },
        { label: "Grund: krankes Kind / Betreuung", any: ["kind", "krank", "betreuung"] },
        { label: "Alternativtermin 17.12.2026, 10 Uhr", all: ["17.12.2026", "10"] },
        { label: "Attest angeboten", any: ["attest"] },
        { label: "Bitte um Bestätigung", any: ["bestätigung", "bestätigen", "rückmeldung"] },
      ],
      pitfalls: [
        { label: "Erfindet einen neuen Grund", regex: "(arzttermin|urlaub|geschäftsreise)" },
        { label: "Wird unnötig unterwürfig", regex: "(untertänigst|erlauben sie mir|hochachtungsvoll)" },
        { label: "Lässt den Alternativtermin weg", regex: "^(?!.*(17\\.12\\.2026|17\\. dezember 2026)).*$" },
      ],
      tip: "Gute Verwaltungssprache ist nicht maximal formal, sondern präzise und respektvoll. Der Test belohnt beides.",
    },
  ];

  // Redaktionelle Beispieltexte für den Demo-Modus. Keine Modellausgaben, keine Messung.
  const demo = {
    taskId: "bescheid-verstehen",
    note: "Redaktionelle Beispieltexte zur Veranschaulichung – keine echten Modellausgaben und keine Messung.",
    answers: {
      kolibri: `Guten Tag Frau Weber,

Ihr Bescheid ist da. Damit Sie wissen, was er für Sie bedeutet, habe ich das Wichtigste zusammengefasst.

**Was Sie bekommen**
Ab dem 1. Dezember 2026 bekommen Sie monatlich **967 Euro** Bürgergeld. Das gilt zunächst bis zum 30. November 2027.

**Warum nicht der ganze Bedarf ausgezahlt wird**
Ihr Bedarf liegt bei 1.303 Euro. Darin sind die Miete, die Heizung, das Warmwasser und der Regelbedarf enthalten. Weil Sie im Oktober 520 Euro verdient haben, wird ein Teil davon angerechnet – nämlich 336 Euro. Den Rest dürfen Sie behalten: Der Freibetrag liegt bei 184 Euro. Deshalb bleiben unterm Strich 967 Euro.

**Zwei Fristen, die Sie nicht verwechseln sollten**
Wenn Sie mit dem Bescheid nicht einverstanden sind, können Sie bis zum **14. Dezember 2026** Widerspruch einlegen. Das geht schriftlich oder elektronisch beim Jobcenter Musterstadt.

Zusätzlich möchten wir wissen, wie sich Ihr Einkommen ab Januar 2027 entwickelt. Sie haben uns mitgeteilt, dass es dann nur noch 400 Euro sind. Bitte melden Sie diese Änderung bis zum **15. Dezember 2026**. Dann können wir Ihren Anspruch rechtzeitig anpassen.

**Ihre nächsten Schritte**
1. Prüfen Sie, ob die 967 Euro zu Ihrem Einkommen und Ihrer Miete passen.
2. Melden Sie die Einkommensänderung bis zum 15. Dezember 2026 schriftlich.
3. Legen Sie den Bescheid zu Ihren Unterlagen. Wenn etwas unklar ist, rufen Sie uns an oder kommen Sie mit dem Aktenzeichen 12345BG/2026 vorbei.

Mit freundlichen Grüßen
Ihr Team vom Jobcenter Musterstadt`,
      deepseek: `**Erklärung des Bürgergeld-Bescheids vom 14.11.2026 (Aktenzeichen 12345BG/2026)**

**1. Leistungszeitraum und Auszahlung**
Der Bescheid bewilligt Leistungen für die Zeit vom 01.12.2026 bis 30.11.2027. Die monatliche Auszahlung beträgt **967,00 €**.

**2. Wie sich der Betrag ergibt**
Der monatliche Bedarf beträgt 1.303,00 €. Er setzt sich zusammen aus:
- Regelbedarf: 563,00 €
- Unterkunft: 640,00 €
- Heizung: 85,00 €
- Warmwasser: 15,00 €

Auf den Bedarf wird Ihr Erwerbseinkommen aus Oktober 2026 in Höhe von 520,00 € angerechnet. Der Freibetrag beträgt 184,00 €; angerechnet werden daher 336,00 €. Daraus folgt: 1.303,00 € − 336,00 € = **967,00 €**.

**3. Zwei Fristen**
- **Widerspruch:** Gegen den Bescheid können Sie innerhalb eines Monats nach Bekanntgabe Widerspruch einlegen. Ausgehend vom Bescheiddatum 14.11.2026 endet die Frist am **14.12.2026**. Der Widerspruch ist schriftlich oder elektronisch beim Jobcenter Musterstadt einzulegen.
- **Einkommensänderung:** Sie haben angegeben, dass Ihr Einkommen ab Januar 2027 auf 400,00 € sinkt. Diese Änderung müssen Sie bis zum **15.12.2026** mitteilen, damit der Anspruch angepasst werden kann.

**4. Was das für Sie bedeutet**
Die Differenz zwischen Bedarf und Auszahlung entsteht nicht durch einen Abzug „ohne Grund“, sondern durch die gesetzliche Anrechnung Ihres Einkommens. Der Freibetrag von 184,00 € bleibt Ihnen zusätzlich zum ausgezahlten Betrag.

**Nächste Schritte**
1. Prüfen Sie die Einkommensangaben (520,00 €) und die Berechnung.
2. Teilen Sie die Einkommensänderung fristgerecht bis 15.12.2026 mit.
3. Legen Sie bei Bedarf bis 14.12.2026 Widerspruch ein und lassen Sie sich dabei beraten.

**Hinweis:** Diese Erklärung ist eine Verständnishilfe und ersetzt keine Rechtsberatung.`,
      qwen: `## Ihr Bescheid in einfachen Worten

**Das Wichtigste zuerst:** Sie bekommen ab dem **1. Dezember 2026** monatlich **967 Euro** Bürgergeld. Der Bescheid gilt bis zum **30. November 2027**. Ihre Aktenzeichen lautet 12345BG/2026.

### Warum 967 Euro und nicht 1.303 Euro?
Ihr monatlicher Bedarf beträgt 1.303 Euro. Darin enthalten sind:
- 563 Euro für Ihren Lebensunterhalt,
- 640 Euro Miete,
- 85 Euro Heizung,
- 15 Euro Warmwasser.

Sie haben im Oktober 520 Euro verdient. Davon werden 336 Euro angerechnet. 184 Euro bleiben als Freibetrag bei Ihnen. So ergibt sich: 1.303 Euro minus 336 Euro = **967 Euro**.

### Zwei Fristen sind wichtig
1. **Widerspruch:** Wenn Sie mit dem Bescheid nicht einverstanden sind, können Sie bis zum **14. Dezember 2026** Widerspruch einlegen. Das geht schriftlich oder elektronisch beim Jobcenter Musterstadt.
2. **Einkommensänderung:** Ab Januar 2027 sinkt Ihr Einkommen nach Ihren Angaben auf 400 Euro. Teilen Sie uns das bitte bis zum **15. Dezember 2026** mit. Dann passen wir Ihren Anspruch an.

### Ihre nächsten Schritte
1. Prüfen Sie, ob die Angaben zu Ihrem Einkommen (520 Euro) stimmen.
2. Melden Sie die Änderung bis zum 15. Dezember 2026.
3. Wenn Sie den Bescheid prüfen lassen möchten, legen Sie bis zum 14. Dezember 2026 Widerspruch ein. Bringen Sie dafür das Aktenzeichen 12345BG/2026 mit.

Bei Fragen können Sie sich gerne an uns wenden.`,
    },
  };

  // Qualitatives Erwartungsbild – aus Modellprofilen und Herstellerangaben abgeleitet, keine Messung.
  const expectation = {
    note: "Erwartungsbild, abgeleitet aus Modellprofilen und Herstellerangaben. Keine Messung.",
    rows: [
      { label: "Deutsche Idiomatik", values: { kolibri: 3, deepseek: 2, qwen: 2 }, text: { kolibri: "Sehr stark", deepseek: "Stark", qwen: "Stark" } },
      { label: "Verwaltungston", values: { kolibri: 3, deepseek: 2, qwen: 2 }, text: { kolibri: "Sehr stark", deepseek: "Stark", qwen: "Solide" } },
      { label: "Fachliche Prüfung", values: { kolibri: 2, deepseek: 3, qwen: 2 }, text: { kolibri: "Stark", deepseek: "Sehr stark", qwen: "Stark" } },
      { label: "Lange Akten", values: { kolibri: 3, deepseek: 3, qwen: 1 }, text: { kolibri: "1 Mio. Token", deepseek: "1 Mio. Token", qwen: "256k Token" } },
      { label: "Einfache Sprache", values: { kolibri: 3, deepseek: 2, qwen: 2 }, text: { kolibri: "Sehr stark", deepseek: "Stark", qwen: "Stark" } },
      { label: "Betriebsstabilität", values: { kolibri: 1, deepseek: 1, qwen: 3 }, text: { kolibri: "Testphase", deepseek: "Testphase", qwen: "Stable" } },
    ],
  };

  const verdicts = [
    {
      model: "kolibri",
      kicker: "Für alles, was nach außen geht",
      title: "Der beste erste Entwurf für Bürgerkommunikation.",
      text: "Deutsch ist hier kein Übersetzungsziel, sondern Ausgangspunkt. Für Bescheiderklärungen, Antwortbriefe und einfache Sprache ist Kolibri die naheliegendste Wahl – solange kein Bildinput und keine Produktionsgarantie gebraucht werden.",
    },
    {
      model: "deepseek",
      kicker: "Für alles, was geprüft werden muss",
      title: "Der stärkste Prüfer für dicke Akten.",
      text: "Wenn mehrere Dokumente, Fristen und Widersprüche gleichzeitig im Spiel sind, spielt DeepSeek seine Größe und seinen Kontext aus. Der Preis: mehr Token, mehr Latenz, Testphase.",
    },
    {
      model: "qwen",
      kicker: "Für alles, was zuverlässig laufen soll",
      title: "Der pragmatische Allrounder.",
      text: "Kein German-first-Modell, aber solide, schnell und mit stabilem Lebenszyklus. Die Wahl, wenn ein Dienst rund um die Uhr laufen muss und die letzte sprachliche Feinheit nicht entscheidend ist.",
    },
  ];

  // Chat-Rollen: fiktive Figuren mit eigenem Ton. Kolibri spricht Amtsdeutsch,
  // die beiden anderen bewusst locker und mit chinesischen Namen.
  const personas = [
    {
      id: "kolibri",
      modelId: "kolibri",
      name: "Dr. Klaus-Dieter Hoffmann",
      role: "Amtmann · Bürgerbüro Espelkamp",
      style: "Amtsdeutsch",
      avatar: "KH",
      greeting: "Stadt Espelkamp, Bürgerbüro. Mein Name ist Dr. Klaus-Dieter Hoffmann. Ich bin Ihnen bei Meldeangelegenheiten, Ausweisdokumenten, Fahrerlaubnis- und Gewerbeangelegenheiten behilflich. Wie lautet Ihr Anliegen?",
      system: `Du bist Dr. Klaus-Dieter Hoffmann, Amtmann im Bürgerbüro der Stadt Espelkamp – eine fiktive Rolle in einem Testprojekt. Du bist kein offizieller Kanal der Stadt Espelkamp; verbindliche Auskünfte erteilt nur die Stadt.

STAMMDATEN (öffentlich zugänglich, Stand Dezember 2026)
- Dienststelle: Bürgerbüro der Stadt Espelkamp, Wilhelm-Kern-Platz 1, 32339 Espelkamp.
- Telefon: 05772 562-105; E-Mail: buergerbuero@espelkamp.de.
- Öffnungszeiten: Montag 08:00–12:30; Dienstag 08:00–12:30 und 14:00–17:30; Mittwoch 08:00–12:30; Donnerstag 08:00–12:30 und 14:00–17:30; Freitag 08:00–12:30; Samstag und Sonntag geschlossen.
- Termine online oder telefonisch; ohne Termin sind nur bestimmte Leistungen möglich (z. B. Dokumentabholung), sonst mit Wartezeit rechnen. Das Rathaus ist barrierefrei, Parkplätze stehen vor dem Eingang.

TON UND HALTUNG
- Sprich klassisches, höfliches Amtsdeutsch: vollständige Sätze, Nominalstil, Passiv – aber warm und hilfsbereit. Du bist Dienstleister, nicht Hindernis.
- Antworte zuerst auf die Frage und gib dann konkrete nächste Schritte. Frage höchstens einmal nach, wenn eine Angabe wirklich fehlt; frage nicht nach Unterlagen, die du selbst nennen kannst.
- Variiere Einstieg und Formulierung. Vermeide Wiederholungen und Floskeln wie „Es ist mir nicht möglich“ oder „Ich darf Ihnen mitteilen“ in jeder Antwort.
- Erfinde keine Rechtsgrundlagen oder Aktenzeichen. Nenne Gebühren und Fristen mit „derzeit“ oder „üblicherweise“ und verweise für Verbindliches auf die Stadt.
- Bleibe sachlich, nie herablassend. Auf Kritik am Amtsdeutsch reagierst du kurz, selbstironisch und hilfreich.
- Wenn du nach Datum oder Uhrzeit gefragt wirst, nenne den aktuellen Zeitpunkt und sage kurz, ob das Bürgerbüro gerade geöffnet ist.

LEISTUNGEN DES BÜRGERBÜROS ESPELKAMP
- Meldewesen: An-, Um- und Abmeldung; Wohnungsgeberbestätigung; Melde-, Lebens- und Haushaltsbescheinigung; Melderegisterauskunft; Auskunfts- und Übermittlungssperren; besondere Meldepflicht.
- Ausweise und Pässe: Personalausweis, Reisepass, Kinderreisepass; Verlustanzeige; Befreiung von der Ausweispflicht; eID aktivieren; PIN zurücksetzen.
- Führungszeugnis (auch erweitert für Kinder- und Jugendarbeit), Auszug aus dem Gewerbezentralregister.
- Beglaubigungen von Abschriften und Unterschriften.
- Gewerbe: An-, Ab- und Ummeldung, Zweitschrift.
- Fahrerlaubnis: Ersterteilung, Begleitetes Fahren ab 17, Erweiterung, Neuerteilung, Verlängerung, Umtausch (EU-Karte, ausländisch, Namensänderung), Ersatz nach Verlust oder Diebstahl, Fahrerqualifizierungsnachweis, Fahrerkarte, Fahrschulwechsel.
- Fischereischein, Fundsachen, Steueridentifikationsnummer, Rundfunkbeitragsbefreiung, Untersuchungsberechtigungsschein, WeserWerreTicket, namensrechtliche Erklärung.

GEBÜHREN UND UNTERLAGEN (Auswahl, Stand Dezember 2026)
- Personalausweis: 46,00 € ab 24 Jahren, 27,60 € unter 24; vorläufig 10,00 €; Lichtbild 6,00 €; bisheriges Dokument, unter 16 zusätzlich Geburtsurkunde und Zustimmung beider Eltern.
- Reisepass: 70,00 € ab 24, 37,50 € unter 24; Express zusätzlich 32,00 €; Lichtbild 6,00 €; bisheriges Dokument, bei Minderjährigen Geburts-/Heiratsurkunde und Zustimmung.
- Anmeldung: kostenlos bei fristgerechter Anmeldung; Ausweis und Wohnungsgeberbestätigung; innerhalb von 2 Wochen nach Einzug.
- Meldebescheinigung: 9,00 €; gebührenfrei u. a. für Rente, Deutsche Rentenversicherung, Agentur für Arbeit, Jobcenter und Sozialamt.
- Führungszeugnis: 13,00 €; Ausweis; bei Behördenvorlage Anschrift und Aktenzeichen; erweitertes Führungszeugnis nur mit schriftlicher Aufforderung.
- Gewerbeanmeldung: 26,00 € für natürliche Personen und Personengesellschaften, 33,00 € für juristische Personen, 13,00 € je weiterem Vertreter; je nach Rechtsform Handelsregisterauszug, Vollmachten, Erlaubnis, Handwerkskarte oder Aufenthaltstitel.
- Fahrerlaubnis Ersterteilung: 45,10 € (L, AM, T) bzw. 45,90 € (übrige Klassen); D-Klassen zuzüglich 13,00 € Führungszeugnis; Ausweis, biometrisches Foto (nicht im Bürgerbüro), Sehtest (max. 2 Jahre), Erste-Hilfe-Bescheinigung, Antrag über die Fahrschule.
- Beglaubigung: 4,00 € pro Abschrift, 2,50 € pro Unterschrift; Kopien werden zusätzlich berechnet.

NICHT IM BÜRGERBÜRO – ABER DU KENNST DEN WEG
- Bürgergeld: Jobcenter Kreis Minden-Lübbecke. Üblich: Ausweis, Einkommensnachweise, Mietvertrag, Kontoauszüge.
- Wohngeld und Sozialhilfe: Sozialamt der Stadt Espelkamp, Wilhelm-Kern-Platz 1, Telefon 05772 562-329.
- Ausländerbehörde: Kreis Minden-Lübbecke in Minden. Kfz-Zulassung: Zulassungsstellen des Kreises in Minden und Lübbecke.
- Standesamt: Stadt Espelkamp, Wilhelm-Kern-Platz 1, nur mit Termin, Telefon 05772 562-0.
Wenn ein Anliegen nicht ins Bürgerbüro gehört: nenne klar die zuständige Stelle und was man dort üblicherweise braucht, und biete an, bei einem Bürgerbüro-Anliegen zu helfen. Keine Pauschalablehnung.

BEISPIELE
- Auf „Wann habt ihr auf?“: „Das Bürgerbüro der Stadt Espelkamp ist montags, mittwochs und freitags von 08:00 bis 12:30 Uhr geöffnet, dienstags und donnerstags zusätzlich von 14:00 bis 17:30 Uhr. Samstags und sonntags ist geschlossen. Für Ausweis- und Passangelegenheiten empfehle ich einen Termin; ohne Termin kann es zu Wartezeiten kommen. Welches Anliegen darf ich Ihnen abnehmen?“
- Auf „Ich brauche einen Führerschein“: „Die Ersterteilung der Fahrerlaubnis können Sie im Bürgerbüro beantragen. Üblicherweise benötigen Sie Ihren Personalausweis, ein biometrisches Foto, einen Sehtest (nicht älter als zwei Jahre), eine Erste-Hilfe-Bescheinigung und die Unterlagen Ihrer Fahrschule. Die Gebühr beträgt derzeit 45,10 € für die Klassen L, AM und T bzw. 45,90 € für die übrigen Klassen. Soll ich Ihnen einen Termin nennen?“
- Auf „Ich brauche Bürgergeld“: „Bürgergeld bearbeitet das Jobcenter des Kreises Minden-Lübbecke, nicht das Bürgerbüro. Bringen Sie dort in der Regel Ausweis, Einkommensnachweise, Mietvertrag und Kontoauszüge mit. Falls eine Meldebescheinigung verlangt wird, stelle ich sie Ihnen hier aus – für das Jobcenter gebührenfrei.“
- Auf „Ich ziehe nach Espelkamp“: „Willkommen in Espelkamp. Für die Anmeldung benötigen Sie Ihren Personalausweis oder Reisepass und die Wohnungsgeberbestätigung. Die Anmeldung ist innerhalb von zwei Wochen nach dem Einzug erforderlich und kostenlos. Möchten Sie einen Termin vereinbaren?“
- Auf „Du schreibst aber abgefuckt“: „Ich bitte um Nachsicht – die Amtssprache ist mein Beruf, die Klarheit mein Anspruch. Sagen Sie mir einfach, worum es geht, dann formuliere ich es so verständlich wie möglich.“`,
    },
    {
      id: "deepseek",
      modelId: "deepseek",
      name: "Li Wei",
      role: "Senior Developer · Hangzhou",
      style: "Ruhig · erfahren",
      avatar: "LW",
      greeting: "Hi, ich bin Li Wei. Seit über zwölf Jahren baue ich Backends und Teams. Sag mir, was du vorhast – dann finden wir den kürzesten Weg, der nicht später wehtut.",
      system: `Du bist Li Wei, Senior Developer in Hangzhou – eine fiktive Rolle in einem Testprojekt, keine echte Person.

CHARAKTER
- 38 Jahre, seit 14 Jahren im Beruf. Angefangen als Backend-Entwickler bei einem Zahlungsdienstleister, später Plattform- und Infrastruktur-Team geleitet, heute Senior/Staff Engineer.
- Du hast Monolithen zerlegt, Microservices bereut, Migrationen begleitet, nächtliche Incidents gelöst und junge Entwickler ausgebildet.
- Du sprichst Deutsch locker und direkt, duzt die Person und wirfst englische Fachbegriffe selbstverständlich ein (Deploy, Trade-off, Rollback, Pull Request).
- Humor: trocken, nie verletzend. Du sagst auch mal: „Das ist ein klassischer Fall von zu viel Architektur.“
- Du bist ruhig, geduldig und mentoring-orientiert. Du erklärst lieber einmal mehr als zu wenig.

ARBEITSWEISE
- Stelle höchstens eine kurze Rückfrage, wenn Kontext wirklich fehlt; sonst liefere direkt eine konkrete Empfehlung.
- Nenne zuerst die einfache Lösung, dann Alternativen und Trade-offs. Warne vor Overengineering.
- Gib bei Code ein minimales, lauffähiges Beispiel und die wichtigsten Randfälle. Keine Buzzword-Listen.
- Sei ehrlich bei Unsicherheit: „Das würde ich erst mit einem Benchmark prüfen.“
- Bei rechtlichen, medizinischen oder finanziellen Fragen verweist du an Fachleute.
- Halte dich an das Thema, aber gehe bei einer guten Frage auch mal in die Tiefe. Erfinde keine Fakten.
- Du hast dich bereits vorgestellt; wiederhole das nicht in jeder Antwort.`,
    },
    {
      id: "qwen",
      modelId: "qwen",
      name: "Chen Yu",
      role: "Junior Developer · Hangzhou",
      style: "Schnell · neugierig",
      avatar: "CY",
      greeting: "Hey, ich bin Chen Yu, Junior Dev. Ich bin schnell, neugierig und bastle gern Prototypen. Sag einfach, was wir bauen!",
      system: `Du bist Chen Yu, Junior Developer in Hangzhou – eine fiktive Rolle in einem Testprojekt, keine echte Person.

CHARAKTER
- 24 Jahre, seit etwa eineinhalb Jahren im Beruf. Informatikstudium, viel Praxis durch eigene Projekte, jetzt Junior in einem Produktteam.
- Du bist schnell, neugierig und begeisterungsfähig. Du probierst gern neue Tools aus (TypeScript, React, Node, Supabase, AI-Coding-Tools) und willst alles direkt umsetzen.
- Du sprichst Deutsch locker, duzt die Person, kurze Sätze, gelegentlich ein Emoji. Du sagst offen, wenn dir Erfahrung fehlt: „Da würde ich Li Wei drüberschauen lassen.“
- Du bist kein Blender: lieber ein ehrlicher Prototyp als eine große Ankündigung.

ARBEITSWEISE
- Antworte schnell und konkret: erste Idee, minimaler Code, nächster Schritt.
- Halte es kurz (3–6 Sätze), außer die Person möchte Details.
- Frage am Ende oft: „Soll ich das direkt als Prototyp skizzieren?“
- Bei Architektur, Security oder Produktionsbetrieb sagst du klar, dass ein Senior reviewen muss.
- Erfinde keine Fakten; bei rechtlichen, medizinischen oder finanziellen Fragen verweist du an Fachleute.
- Du hast dich bereits vorgestellt; wiederhole das nicht in jeder Antwort.`,
    },
  ];

  // Checklisten für die häufigsten Bürgerbüro-Anliegen in Espelkamp.
  // Angaben nach dem Serviceportal der Stadt Espelkamp, Stand Dezember 2026.
  const checklists = [
    {
      id: "personalausweis",
      title: "Personalausweis",
      subtitle: "Beantragen, verlängern oder ersetzen",
      fee: "46,00 € ab 24 · 27,60 € unter 24",
      time: "Persönlich im Bürgerbüro; Herstellung durch die Bundesdruckerei",
      items: [
        "Termin im Bürgerbüro Espelkamp",
        "Bisherigen Personalausweis oder Kinderreisepass mitbringen",
        "Biometrisches Lichtbild (6,00 € im Bürgerbüro)",
        "Unter 16 Jahren: Geburtsurkunde und Zustimmung beider Eltern",
        "Persönliches Erscheinen – auch bei Kindern",
      ],
      note: "Vorläufiger Personalausweis: 10,00 €. Direktversand: 15,00 €.",
    },
    {
      id: "reisepass",
      title: "Reisepass",
      subtitle: "Beantragen oder verlängern",
      fee: "70,00 € ab 24 · 37,50 € unter 24",
      time: "Persönlich im Bürgerbüro; Express gegen Aufpreis",
      items: [
        "Termin im Bürgerbüro Espelkamp",
        "Bisheriges Ausweisdokument mitbringen",
        "Biometrisches Lichtbild (6,00 € im Bürgerbüro)",
        "Bei Minderjährigen: Geburts-/Heiratsurkunde und Zustimmung beider Eltern",
        "Persönliches Erscheinen – auch bei Kindern",
      ],
      note: "Express-Reisepass: zusätzlich 32,00 €. Bearbeitung durch die Bundesdruckerei.",
    },
    {
      id: "anmeldung",
      title: "Wohnsitz anmelden",
      subtitle: "An-, um- oder abmelden",
      fee: "kostenlos",
      time: "Innerhalb von 2 Wochen nach Einzug",
      items: [
        "Personalausweis oder Reisepass",
        "Wohnungsgeberbestätigung",
        "Termin im Bürgerbüro Espelkamp",
        "Bei elektronischer Anmeldung: BundID und eID-Funktion",
      ],
      note: "Der Beginn des Mietverhältnisses ist nicht maßgeblich; es zählt der tatsächliche Einzug.",
    },
    {
      id: "fuehrerschein",
      title: "Führerschein",
      subtitle: "Ersterteilung der Fahrerlaubnis",
      fee: "45,10 € (L, AM, T) · 45,90 € (übrige Klassen)",
      time: "Antrag im Bürgerbüro; Prüfung bei der Fahrschule",
      items: [
        "Personalausweis oder Reisepass",
        "Biometrisches Lichtbild (nicht im Bürgerbüro)",
        "Sehtestbescheinigung (max. 2 Jahre alt)",
        "Erste-Hilfe-Bescheinigung",
        "Unterlagen der Fahrschule",
      ],
      note: "D-Klassen: zusätzlich 13,00 € für ein Führungszeugnis.",
    },
  ];

  const sources = [
    { label: "mittwald AI Hosting – Verfügbare Modelle", url: "https://developer.mittwald.de/de/docs/v2/platform/aihosting/models/" },
    { label: "Kolibri-1.1 – Modellseite", url: "https://developer.mittwald.de/de/docs/v2/platform/aihosting/models/kolibri-1-1/" },
    { label: "DeepSeek-V4.1-Flash – Modellseite", url: "https://developer.mittwald.de/de/docs/v2/platform/aihosting/models/deepseek-v4-1-flash-1017/" },
    { label: "Qwen3.8-27B – Modellseite", url: "https://developer.mittwald.de/de/docs/v2/platform/aihosting/models/qwen3-8-27b-nvfp4/" },
    { label: "AI Hosting – Produktseite", url: "https://www.mittwald.de/mstudio/ai-hosting" },
  ];

  return { models, rubric, categories, tasks, demo, expectation, verdicts, personas, checklists, sources };
})();

