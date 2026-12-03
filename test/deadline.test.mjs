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

test("Postzugang: Bekanntgabe am vierten Tag nach Aufgabe zur Post", () => {
  // Katalogfall 02: zur Post am Fr 27.11.2026 → bekanntgegeben Di 01.12.2026.
  // Fristende Fr 01.01.2027 ist Neujahr, danach Wochenende → Mo 04.01.2027.
  const result = calculateDeadline({ date: "2026-11-27", count: 1, unit: "months", state: "NW", postal: true });
  assert.equal(result.posted, "2026-11-27");
  assert.equal(result.event, "2026-12-01");
  assert.equal(result.start, "2026-12-02");
  assert.equal(result.rawEnd, "2027-01-01");
  assert.equal(result.end, "2027-01-04");
  assert.equal(result.reason, "Neujahr");
});

test("Postzugang: Katalogfall 01 endet am 18.12.2026", () => {
  const result = calculateDeadline({ date: "2026-11-14", count: 1, unit: "months", state: "NW", postal: true });
  assert.equal(result.event, "2026-11-18");
  assert.equal(result.end, "2026-12-18");
});

test("Postzugang: der Fiktionstag selbst wird nicht verschoben (vorsichtige Frist)", () => {
  // Zur Post am Mi 25.11.2026 → vierter Tag ist So 29.11.2026.
  const result = calculateDeadline({ date: "2026-11-25", count: 2, unit: "weeks", state: "NW", postal: true });
  assert.equal(result.event, "2026-11-29");
  assert.equal(result.end, "2026-12-14");
});

test("ohne Postzugang bleibt das Datum der Bekanntgabetag", () => {
  const result = calculateDeadline({ date: "2026-11-27", count: 1, unit: "months", state: "NW" });
  assert.equal(result.posted, null);
  assert.equal(result.event, "2026-11-27");
  assert.equal(result.end, "2026-12-28");
});

test("Brandenburg: Reformationstag verschiebt das Fristende", () => {
  const result = calculateDeadline({ date: "2028-10-03", count: 4, unit: "weeks", state: "BB" });
  assert.equal(result.rawEnd, "2028-10-31");
  assert.equal(result.end, "2028-11-01");
  assert.equal(result.reason, "Reformationstag");
});

test("einmalige Feiertage: Reformationstag 2017 bundesweit, 8. Mai 2025 in Berlin", () => {
  assert.equal(holidays(2017, "NW")["2017-10-31"], "Reformationstag");
  assert.equal(holidays(2018, "NW")["2018-10-31"], undefined);
  assert.equal(holidays(2025, "BE")["2025-05-08"], "Tag der Befreiung");
  assert.equal(holidays(2026, "BE")["2026-05-08"], undefined);
  const result = calculateDeadline({ date: "2025-04-08", count: 1, unit: "months", state: "BE" });
  assert.equal(result.end, "2025-05-09");
});

test("Begründung nennt das ursprüngliche Ende, nicht den letzten übersprungenen Tag", () => {
  // Rohes Ende Sa 04.04.2026, danach Ostersonntag und Ostermontag.
  const result = calculateDeadline({ date: "2026-03-04", count: 1, unit: "months", state: "NW" });
  assert.equal(result.rawEnd, "2026-04-04");
  assert.equal(result.end, "2026-04-07");
  assert.equal(result.reason, "Samstag");
});
