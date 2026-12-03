/**
 * Präparierte PDFs dürfen den Server weder aufhängen noch den Speicher
 * sprengen. Jeder Fall muss schnell enden: mit Text oder mit einem PdfError.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";
import { extractPdfText, countPdfPages, PdfError, MAX_STREAM_BYTES } from "../pdf.mjs";

const FAST_MS = 2000;

/** Eine Seite, deren Content-Stream mit `filter` kodiert ist. */
function pdfWithContent(data, filter) {
  const head = Buffer.from(
    "%PDF-1.4\n"
    + "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"
    + "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n"
    + "3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>\nendobj\n"
    + "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n"
    + `4 0 obj\n<< /Length ${data.length}${filter ? ` /Filter ${filter}` : ""} >>\nstream\n`,
    "latin1",
  );
  const tail = Buffer.from("\nendstream\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n", "latin1");
  return Buffer.concat([head, data, tail]);
}

async function settle(promise) {
  const started = Date.now();
  let result;
  let error;
  try {
    result = await promise;
  } catch (caught) {
    error = caught;
  }
  return { result, error, ms: Date.now() - started };
}

/** LZW-Kodierer mit EarlyChange 1, als Gegenstück zum Dekodierer. */
function lzwEncode(input) {
  const dict = new Map();
  for (let i = 0; i < 256; i += 1) dict.set(String.fromCharCode(i), i);
  let size = 258;
  let width = 9;
  let acc = 0;
  let bits = 0;
  const out = [];
  const emit = (code) => {
    // Der Dekodierer liegt beim Lesen einen Eintrag zurück.
    while (width < 12 && size - 1 >= (1 << width) - 1) width += 1;
    acc = (acc << width) | code;
    bits += width;
    while (bits >= 8) {
      out.push((acc >> (bits - 8)) & 0xff);
      bits -= 8;
      acc &= (1 << bits) - 1;
    }
  };
  let word = "";
  for (const ch of input.toString("latin1")) {
    const next = word + ch;
    if (dict.has(next)) {
      word = next;
      continue;
    }
    emit(dict.get(word));
    if (size < 4096) dict.set(next, size++);
    word = ch;
  }
  if (word) emit(dict.get(word));
  emit(257);
  if (bits) out.push((acc << (8 - bits)) & 0xff);
  return Buffer.from(out);
}

test("ObjStm mit riesigem /N endet sofort", async () => {
  const pdf = Buffer.from(
    "%PDF-1.5\n1 0 obj\n<< /Type /ObjStm /N 3000000000 /First 0 /Length 1 >>\nstream\nx\nendstream\nendobj\n",
    "latin1",
  );
  const { error, ms } = await settle(extractPdfText(pdf));
  assert.ok(error instanceof PdfError);
  assert.ok(ms < FAST_MS, `${ms} ms`);
  const counted = await settle(countPdfPages(pdf));
  assert.ok(counted.error instanceof PdfError);
  assert.ok(counted.ms < FAST_MS, `${counted.ms} ms`);
});

test("unbalancierte Klammern führen nicht zu quadratischer Laufzeit", async () => {
  const pdf = Buffer.from(`%PDF-1.4\n${"1 0 obj (".repeat(200_000)}`, "latin1");
  const { error, ms } = await settle(extractPdfText(pdf));
  assert.ok(error instanceof PdfError);
  assert.ok(ms < FAST_MS, `${ms} ms`);
});

test("Objekte nach einem kaputten Objekt werden weiter gefunden", async () => {
  const content = Buffer.from("BT /F1 12 Tf 72 720 Td (Widerspruchsfrist) Tj ET", "latin1");
  const pdf = Buffer.concat([
    Buffer.from("%PDF-1.4\n9 0 obj\n(offene Klammer 7 0 obj\nendobj\n", "latin1"),
    pdfWithContent(content, null).subarray(9),
  ]);
  const result = await extractPdfText(pdf);
  assert.match(result.text, /Widerspruchsfrist/);
});

test("Flate-Bombe wird mit TOO_COMPLEX abgelehnt", async () => {
  const bomb = deflateSync(Buffer.alloc(MAX_STREAM_BYTES * 2, 0x20));
  const { error, ms } = await settle(extractPdfText(pdfWithContent(bomb, "/FlateDecode")));
  assert.equal(error?.code, "TOO_COMPLEX");
  assert.ok(ms < FAST_MS, `${ms} ms`);
});

test("zu lange Filterketten werden abgelehnt", async () => {
  const data = deflateSync(Buffer.from("BT ET", "latin1"));
  const { error } = await settle(extractPdfText(pdfWithContent(data, "[/FlateDecode /AHx /AHx /AHx /AHx]")));
  assert.equal(error?.code, "TOO_COMPLEX");
});

test("viele große Streams zusammen sprengen das Gesamtlimit nicht", async () => {
  const chunk = deflateSync(Buffer.alloc(MAX_STREAM_BYTES - 1024, 0x20));
  const streams = 6;
  let body = "%PDF-1.4\n"
    + "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"
    + "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n"
    + `3 0 obj\n<< /Type /Page /Parent 2 0 R /Contents [${Array.from({ length: streams }, (_, i) => `${10 + i} 0 R`).join(" ")}] >>\nendobj\n`;
  const parts = [Buffer.from(body, "latin1")];
  for (let i = 0; i < streams; i += 1) {
    parts.push(Buffer.from(`${10 + i} 0 obj\n<< /Length ${chunk.length} /Filter /FlateDecode >>\nstream\n`, "latin1"), chunk, Buffer.from("\nendstream\nendobj\n", "latin1"));
  }
  parts.push(Buffer.from("trailer\n<< /Root 1 0 R >>\n", "latin1"));
  const { error, ms } = await settle(extractPdfText(Buffer.concat(parts)));
  assert.equal(error?.code, "TOO_COMPLEX");
  assert.ok(ms < FAST_MS * 2, `${ms} ms`);
});

test("kaputte Adler-Prüfsumme: Text wird trotzdem gelesen", async () => {
  const data = deflateSync(Buffer.from("BT /F1 12 Tf 72 720 Td (Bescheid vom 14.11.2026) Tj ET", "latin1"));
  data[data.length - 1] ^= 0xff;
  const result = await extractPdfText(pdfWithContent(data, "/FlateDecode"));
  assert.match(result.text, /Bescheid vom 14\.11\.2026/);
});

test("Müll-Flate-Stream kostet keine Rechenzeit", async () => {
  const junk = Buffer.alloc(2 * 1024 * 1024, 0x41);
  const { error, ms } = await settle(extractPdfText(pdfWithContent(junk, "/FlateDecode")));
  assert.ok(error instanceof PdfError);
  assert.ok(ms < FAST_MS, `${ms} ms`);
});

test("RunLength-Bombe wird mit TOO_COMPLEX abgelehnt", async () => {
  const data = Buffer.alloc(2_000_000);
  for (let i = 0; i < data.length; i += 2) {
    data[i] = 129;
    data[i + 1] = 0x20;
  }
  const { error, ms } = await settle(extractPdfText(pdfWithContent(data, "/RunLengthDecode")));
  assert.equal(error?.code, "TOO_COMPLEX");
  assert.ok(ms < FAST_MS, `${ms} ms`);
});

test("RunLength dekodiert weiterhin korrekt", async () => {
  const text = Buffer.from("BT /F1 12 Tf 72 720 Td (Aktenzeichen 42) Tj ET", "latin1");
  const data = Buffer.concat([Buffer.from([text.length - 1]), text, Buffer.from([128])]);
  const result = await extractPdfText(pdfWithContent(data, "/RunLengthDecode"));
  assert.match(result.text, /Aktenzeichen 42/);
});

test("LZW dekodiert korrekt, auch über 4096 Wörterbucheinträge hinaus", async () => {
  const words = [];
  for (let i = 0; i < 6000; i += 1) words.push(`(Zeile ${i} ${(i * 7919) % 104729}) Tj`);
  const body = `BT /F1 12 Tf 72 720 Td ${words.join(" ")} (Ende der Frist) Tj ET`;
  const encoded = lzwEncode(Buffer.from(body, "latin1"));
  const result = await extractPdfText(pdfWithContent(encoded, "/LZWDecode"));
  assert.match(result.text, /Zeile 5999/);
  assert.match(result.text, /Ende der Frist/);
});
