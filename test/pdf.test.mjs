import test from "node:test";
import assert from "node:assert/strict";
import { extractPdfText, countPdfPages, PdfError, __test } from "../pdf.mjs";
import { buildPdf } from "./pdf-builder.mjs";

test("liest Text aus einer unkomprimierten PDF", async () => {
  const pdf = buildPdf({ pages: [["Bescheid über Bürgergeld", "Betrag: 967,00 €"]] });
  const result = await extractPdfText(pdf);
  assert.equal(result.ok, true);
  assert.equal(result.pages, 1);
  assert.match(result.text, /Bescheid über Bürgergeld/);
  assert.match(result.text, /967,00 €/);
  assert.equal(result.truncated, false);
});

test("liest Text aus Flate-komprimierten Streams", async () => {
  const pdf = buildPdf({
    pages: [["Widerspruchsfrist", "Der Widerspruch ist binnen eines Monats einzulegen."]],
    compress: true,
  });
  const result = await extractPdfText(pdf);
  assert.match(result.text, /Widerspruchsfrist/);
  assert.match(result.text, /binnen eines Monats/);
});

test("nutzt ToUnicode, wenn eine Type0-Schrift eingebettet ist", async () => {
  const pdf = buildPdf({ pages: [["Maßnahme für Mitarbeiter"]], toUnicode: true });
  const result = await extractPdfText(pdf);
  assert.match(result.text, /Maßnahme für Mitarbeiter/);
});

test("ordnet Text über mehrere Seiten zu", async () => {
  const pdf = buildPdf({ pages: [["Erste Seite"], ["Zweite Seite"]] });
  const result = await extractPdfText(pdf);
  assert.equal(result.pages, 2);
  assert.match(result.text, /\[Seite 1\][\s\S]*Erste Seite/);
  assert.match(result.text, /\[Seite 2\][\s\S]*Zweite Seite/);
});

test("kürzt den Text am Zeichenlimit und meldet das offen", async () => {
  const longLine = "Frist ".repeat(400);
  const pdf = buildPdf({ pages: [[longLine]] });
  const result = await extractPdfText(pdf, { maxChars: 900 });
  assert.equal(result.truncated, true);
  assert.ok(result.chars <= 900);
  assert.ok(result.notes.some((note) => /gekürzt/.test(note)));
});

test("zählt PDF-Seiten für die OCR-Grenze", async () => {
  const pdf = buildPdf({ pages: [["Erste"], ["Zweite"], ["Dritte"]] });
  assert.equal(await countPdfPages(pdf), 3);
});

test("verweigert Nicht-PDFs mit klarem Fehler", async () => {
  await assert.rejects(
    () => extractPdfText(Buffer.from("Das ist kein PDF")),
    (error) => error instanceof PdfError && error.code === "NOT_A_PDF",
  );
});

test("meldet eine PDF ohne Text als NO_TEXT", async () => {
  const pdf = buildPdf({ pages: [["   "]] });
  await assert.rejects(
    () => extractPdfText(pdf),
    (error) => error instanceof PdfError && error.code === "NO_TEXT",
  );
});

test("verweigert verschlüsselte PDFs", async () => {
  const pdf = Buffer.from(
    "%PDF-1.7\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\ntrailer\n<< /Root 1 0 R /Encrypt 9 0 R >>\n%%EOF",
    "latin1",
  );
  await assert.rejects(
    () => extractPdfText(pdf),
    (error) => error instanceof PdfError && error.code === "ENCRYPTED",
  );
});

test("Tokenizer: versteht verschachtelte Literale und Hex-Strings", () => {
  const { parseValue } = __test;
  const parsed = parseValue(`(a \\(b\\) c) <48616c6c6f>`, 0);
  assert.ok(parsed);
});
