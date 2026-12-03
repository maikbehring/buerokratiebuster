import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Die CSV-Hilfsfunktion muss Sonderzeichen korrekt maskieren. Sie ist Teil
// von needle.js (Browser-Skript); wir schneiden sie heraus und prüfen sie
// einzeln, damit der Export nicht auf Vertrauen beruht.
const source = readFileSync(new URL("../needle.js", import.meta.url), "utf8");
const start = source.indexOf("  function csvCell(value) {");
const end = source.indexOf("  function exportCsv(", start);
assert.ok(start > -1 && end > start, "csvCell nicht gefunden");
const csvCell = new Function(`${source.slice(start, end)}\nreturn csvCell;`)();

test("CSV maskiert Semikolon, Anführungszeichen und Zeilenumbrüche", () => {
  assert.equal(csvCell("Kolibri 1.1"), "Kolibri 1.1");
  assert.equal(csvCell("K7X-9382-B; falsch"), '"K7X-9382-B; falsch"');
  assert.equal(csvCell('Antwort "ok"'), '"Antwort ""ok"""');
  assert.equal(csvCell("a\nb"), '"a\nb"');
  assert.equal(csvCell(null), "");
});
