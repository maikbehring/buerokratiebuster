import test from "node:test";
import assert from "node:assert/strict";
import {
  buildHaystack,
  buildMessages,
  checkAnswer,
  estimateTokens,
  createRandom,
  makeCode,
} from "../haystack.mjs";

test("derselbe Seed liefert denselben Text", () => {
  const a = buildHaystack({ seed: 7, targetWords: 800 });
  const b = buildHaystack({ seed: 7, targetWords: 800 });
  assert.equal(a.body, b.body);
  assert.equal(a.needle.expected, b.needle.expected);
});

test("verschiedene Seeds liefern verschiedene Texte", () => {
  const a = buildHaystack({ seed: 7, targetWords: 800 });
  const b = buildHaystack({ seed: 8, targetWords: 800 });
  assert.notEqual(a.body, b.body);
});

test("erreicht mindestens die Zielwortzahl und erzeugt mehrere Tickets", () => {
  const result = buildHaystack({ seed: 1, targetWords: 3000 });
  assert.ok(result.words >= 3000, `nur ${result.words} Wörter`);
  assert.ok(result.tickets > 10);
});

test("Ticket enthält Pflichtfelder", () => {
  const { body } = buildHaystack({ seed: 3, targetWords: 400 });
  for (const field of ["Zeitstempel:", "Kunde:", "Projekt:", "Domain:", "Produkt:", "Problembeschreibung", "Fehleranalyse", "Durchgeführte Maßnahmen", "Lösung", "Status:"]) {
    assert.ok(body.includes(field), `Feld fehlt: ${field}`);
  }
});

test("Needle ist eindeutig und kommt genau einmal vor", () => {
  for (const difficulty of ["easy", "medium", "hard", "expert"]) {
    const result = buildHaystack({ seed: 11, targetWords: 1200, difficulty });
    assert.equal(result.needle.clean, true, `${difficulty} ist nicht sauber`);
    assert.equal(result.needle.duplicates.length, 0);
    const needleFact = result.needle.facts[0];
    assert.equal(result.body.split(needleFact).length - 1, 1, `${difficulty}: Needle nicht eindeutig`);
  }
});

test("erwartete Antwort steht nie als solche im Prompt", () => {
  for (const difficulty of ["easy", "medium", "hard", "expert"]) {
    const result = buildHaystack({ seed: 21, targetWords: 900, difficulty });
    const messages = buildMessages(result.body, result.needle.question);
    const prompt = messages.map((message) => message.content).join("\n");
    assert.equal(prompt.includes(result.needle.question) && !prompt.includes("Erwartete Antwort"), true);
    // Der Code steht nur in den Fakten, nicht in der Frage.
    assert.ok(!result.needle.question.includes(result.needle.expected.split("|")[0]));
  }
});

test("Positionen werden tokenbezogen in den Text einsortiert", () => {
  const result = buildHaystack({ seed: 5, targetWords: 4000, difficulty: "hard", positions: [0.1, 0.9] });
  const [first, second] = result.needle.positions;
  assert.ok(first > 0.02 && first < 0.2, `erste Position ${first}`);
  assert.ok(second > 0.8 && second < 0.98, `zweite Position ${second}`);
});

test("jeder Code sieht wie ein Wiederherstellungscode aus", () => {
  const random = createRandom(99);
  for (let i = 0; i < 50; i += 1) {
    assert.match(makeCode(random), /^[A-HJ-NP-Z2-9]{1}[A-HJ-NP-Z2-9]{2}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]$/);
  }
});

test("checkAnswer erkennt exakte und falsche Antworten", () => {
  assert.equal(checkAnswer("K7X-9382-B", "K7X-9382-B").exact, true);
  assert.equal(checkAnswer("Der Code lautet k7x-9382-b.", "K7X-9382-B").exact, true);
  assert.equal(checkAnswer("K7X-9382-C", "K7X-9382-B").exact, false);
  assert.equal(checkAnswer("ABC-1234-D", "ABC-1234-D|mtw-backup").exact, false);
  assert.equal(checkAnswer("ABC-1234-D, Bucket mtw-backup-77", "ABC-1234-D|mtw-backup").exact, true);
});

test("Token-Schätzung liegt nahe am gemessenen Verhältnis (2,2–2,6 Token je Wort)", () => {
  const estimate = estimateTokens(1000, ["kolibri", "deepseek", "qwen"]);
  // Gemessen an echten API-Antworten: rund 2,15 bis 2,6 Token je Wort.
  assert.ok(estimate.kolibri >= 2200 && estimate.kolibri <= 2600, `Kolibri: ${estimate.kolibri}`);
  assert.ok(estimate.deepseek >= estimate.kolibri);
  assert.ok(estimate.qwen >= estimate.kolibri);
});

test("Expert-Needle ist aus den Fakten eindeutig konstruierbar", () => {
  for (const seed of [1, 7, 4711, 99, 2026]) {
    const result = buildHaystack({ seed, targetWords: 4000, difficulty: "expert", positions: [0.2, 0.8] });
    const { project, expected, facts } = result.needle;
    const text = facts.join(" ");
    const [partA, partB, partC] = expected.split("-");

    // Teil A: die ersten beiden Buchstaben des Projektnamens.
    assert.equal(partA, project.slice(0, 2).toUpperCase(), `Teil A passt nicht bei ${project}`);
    assert.match(text, /ersten beiden Buchstaben des Projektnamens/);

    // Teil B: vier Zeichen, im Hinweistext genannt.
    assert.match(text, new RegExp(`Teil B\\) lautet ${partB}`));

    // Teil C: die Zahl der Aufbewahrungsjahre.
    assert.match(text, new RegExp(`${Number(partC)} Jahre Aufbewahrung`));
  }
});

test("Expert-Code ist im Text nicht bereits fertig zu finden", () => {
  const result = buildHaystack({ seed: 4711, targetWords: 4000, difficulty: "expert", positions: [0.2, 0.8] });
  assert.equal(result.body.includes(result.needle.expected), false, "Code darf nicht ausgeschrieben im Text stehen");
});
