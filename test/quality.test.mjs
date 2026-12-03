import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// quality.js ist ein klassisches Browser-Skript (UMD). Im ESM-Test laden wir
// es in einer Sandbox, wie schon bei deadline.js.
const source = readFileSync(new URL("../quality.js", import.meta.url), "utf8");
const { diagnose, amtsIndex } = new Function(`globalThis.window = globalThis;\n${source}\nreturn globalThis.BB_QUALITY;`)({});

const german = [
  "Der Bescheid ist am 14. November 2026 bekannt gegeben worden. Die Frist für den Widerspruch beträgt einen Monat.",
  "Sie können bis zum 14. Dezember 2026 Widerspruch einlegen. Achten Sie darauf, dass der Widerspruch schriftlich erfolgt.",
  "Für die Einkommensänderung gilt eine andere Frist. Bitte teilen Sie Änderungen bis zum 15. Dezember 2026 mit.",
  "Die Auszahlung beträgt 967 Euro. Der Gesamtbedarf liegt bei 1.303 Euro. Die Differenz wird mit dem Einkommen verrechnet.",
].join(" ");

const translated = [
  "The decision was announced on November 14, 2026. The deadline for the objection is one month.",
  "Please note that the objection should be submitted in writing. Furthermore, it is necessary to provide all documents.",
  "However, the applicant must report any change of income by December 15, 2026. Therefore, kindly check the attached form.",
  "The payment amounts to 967 Euro whereas the total need is 1,303 Euro. The difference is offset against the income.",
].join(" ");

test("Deutsch-Index erkennt deutschen Text gegenüber englisch geprägter Antwort", () => {
  const result = diagnose([
    { modelId: "kolibri", text: german },
    { modelId: "deepseek", text: translated },
    { modelId: "qwen", text: german.replace("Widerspruch", "Einspruch") },
  ]);
  assert.equal(result.items.length, 3);
  const byId = Object.fromEntries(result.items.map((item) => [item.modelId, item]));
  assert.ok(byId.kolibri.german > byId.deepseek.german, "deutscher Text muss besser abschneiden");
  assert.ok(byId.deepseek.anglicisms >= 4);
  assert.ok(["sehr deutsch", "deutsch"].includes(byId.kolibri.germanLabel));
});

test("Denkökonomie: mehr Wörter pro Satz wird als länger gedacht markiert", () => {
  const short = "Der Bescheid ist da. Die Frist läuft einen Monat. Der Widerspruch muss schriftlich erfolgen.";
  const long =
    "Der Bescheid, der am 14. November 2026 bekannt gegeben worden ist, enthält eine Frist von einem Monat, " +
    "die allerdings nur dann gilt, wenn nicht bereits zuvor eine Änderung der Verhältnisse angezeigt worden ist, " +
    "weshalb die betroffene Person, die eine abweichende Auffassung vertritt, gehalten ist, sich unverzüglich zu äußern.";
  const result = diagnose([
    { modelId: "kolibri", text: short },
    { modelId: "deepseek", text: long },
    { modelId: "qwen", text: short + " Die Prüfung erfolgt schriftlich." },
  ]);
  const byId = Object.fromEntries(result.items.map((item) => [item.modelId, item]));
  assert.ok(byId.kolibri.kurz > byId.deepseek.kurz);
  assert.equal(byId.deepseek.kurzLabel, "länger gedacht");
});

test("Blindmodus übernimmt keine Fremdnamen", () => {
  const result = diagnose([
    { modelId: "kolibri", text: german },
    { modelId: "deepseek", text: translated },
  ]);
  assert.equal(result.blind.length, 2);
  result.blind.forEach((entry) => assert.equal(entry.identifiable, false));
});

test("Amtsdeutsch-Index steigt mit Nominalstil", () => {
  assert.ok(amtsIndex("Die Anwendung der Verordnung erfolgt gemäß der Bestimmung.") > amtsIndex("Der Antrag kommt an."));
});

test("einzelne Antwort liefert Kennzahlen ohne Verteilung", () => {
  const result = diagnose([{ modelId: "kolibri", text: german }]);
  assert.equal(result.items.length, 1);
  assert.match(result.note, /keine Verteilung/);
  assert.equal(result.items[0].german, undefined);
});

test("leere Eingabe meldet einen Fehler statt NaN", () => {
  const result = diagnose([{ modelId: "kolibri", text: "   " }]);
  assert.ok(result.error);
  assert.equal(result.items.length, 0);
});
