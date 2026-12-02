import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// deadline.js ist ein klassisches Browser-Skript (UMD). Im ESM-Test laden wir
// es in einer Sandbox, damit Node die Datei nicht als ES-Modul interpretiert.
const source = readFileSync(new URL("../deadline.js", import.meta.url), "utf8");
const sandbox = {};
const { calculateDeadline, holidays, easterSunday } = new Function(
  "globalThis",
  `${source}\nreturn globalThis.BB_DEADLINE;`,
)(sandbox);

test("ein Monat: Bekanntgabetag zählt nicht, Frist endet am gleichen Tag", () => {
  const result = calculateDeadline({ date: "2026-11-14", count: 1, unit: "months", state: "NW" });
  assert.equal(result.start, "2026-11-15");
  assert.equal(result.rawEnd, "2026-12-14");
  assert.equal(result.end, "2026-12-14");
  assert.equal(result.shifted, false);
});

test("Sonntag verschiebt das Fristende auf Montag (§ 193 BGB)", () => {
  const result = calculateDeadline({ date: "2026-11-20", count: 1, unit: "months", state: "NW" });
  assert.equal(result.rawEnd, "2026-12-20");
  assert.equal(result.end, "2026-12-21");
  assert.equal(result.shifted, true);
  assert.equal(result.reason, "Sonntag");
});

test("Feiertag verschiebt das Fristende", () => {
  const result = calculateDeadline({ date: "2026-05-04", count: 1, unit: "months", state: "NW" });
  assert.equal(result.rawEnd, "2026-06-04");
  assert.equal(result.end, "2026-06-05");
  assert.equal(result.reason, "Fronleichnam");
  assert.equal(result.holiday, "Fronleichnam");
});

test("Monatsende wird geklemmt und dann verschoben", () => {
  const result = calculateDeadline({ date: "2026-01-31", count: 1, unit: "months", state: "NW" });
  assert.equal(result.rawEnd, "2026-02-28");
  assert.equal(result.end, "2026-03-02");
});

test("Schaltjahr: 31. Januar plus ein Monat endet am 29. Februar", () => {
  const result = calculateDeadline({ date: "2024-01-31", count: 1, unit: "months", state: "NW" });
  assert.equal(result.rawEnd, "2024-02-29");
});

test("Wochen und Tage werden korrekt addiert", () => {
  const weeks = calculateDeadline({ date: "2026-11-14", count: 2, unit: "weeks", state: "NW" });
  assert.equal(weeks.rawEnd, "2026-11-28");
  assert.equal(weeks.end, "2026-11-30");

  const days = calculateDeadline({ date: "2026-11-14", count: 14, unit: "days", state: "NW" });
  assert.equal(days.rawEnd, "2026-11-28");
  assert.equal(days.end, "2026-11-30");
});

test("ungültige Eingaben werden abgelehnt", () => {
  assert.throws(() => calculateDeadline({ date: "2026-02-30", count: 1, unit: "months" }));
  assert.throws(() => calculateDeadline({ date: "2026-11-14", count: 0, unit: "months" }));
  assert.throws(() => calculateDeadline({ date: "2026-11-14", count: 1, unit: "stunden" }));
});

test("Feiertage: Ostern, NRW und Sachsen", () => {
  assert.equal(easterSunday(2026), "2026-04-05");
  const nrw = holidays(2026, "NW");
  assert.equal(nrw["2026-06-04"], "Fronleichnam");
  assert.equal(nrw["2026-11-01"], "Allerheiligen");
  assert.equal(nrw["2026-10-31"], undefined);

  const sachsen = holidays(2026, "SN");
  assert.equal(sachsen["2026-11-18"], "Buß- und Bettag");

  const berlin = holidays(2026, "BE");
  assert.equal(berlin["2026-03-08"], "Internationaler Frauentag");

  const bund = holidays(2026, "DE");
  assert.equal(bund["2026-10-03"], "Tag der Deutschen Einheit");
  assert.equal(bund["2026-06-04"], undefined);
});
