import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildPdf } from "./pdf-builder.mjs";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let child;
let base;

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => resolve(address.port));
    });
  });
}

function waitForServer(proc, expected) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Server-Start-Timeout")), 5000);
    const onData = (chunk) => {
      if (chunk.toString().includes(expected)) {
        clearTimeout(timer);
        proc.stdout.off("data", onData);
        resolve();
      }
    };
    proc.stdout.on("data", onData);
    proc.once("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Server vorzeitig beendet: ${code}`));
    });
  });
}

test.before(async () => {
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, [path.join(ROOT, "server.mjs")], {
    cwd: ROOT,
    env: {
      ...process.env,
      HOST: "127.0.0.1",
      PORT: String(port),
      ALLOWED_HOSTS: "",
      MITTWALD_API_KEY: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  await waitForServer(child, `http://127.0.0.1:${port}`);
});

test.after(() => {
  if (child && !child.killed) child.kill("SIGTERM");
});

async function postPdf(body, headers = {}, query = "") {
  return fetch(`${base}/api/pdf${query}`, {
    method: "POST",
    headers: { "Content-Type": "application/pdf", ...headers },
    body,
  });
}

test("liest eine hochgeladene PDF und liefert die Seiten", async () => {
  const pdf = buildPdf({ pages: [["Bescheid über Bürgergeld", "Betrag: 967,00 €"], ["Zweite Seite"]] });
  const response = await postPdf(pdf);
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.ok, true);
  assert.equal(data.pages, 2);
  assert.equal(data.pageCount, 2);
  assert.match(data.text, /Bescheid über Bürgergeld/);
  assert.match(data.text, /\[Seite 2\]/);
});

test("unterstützt das maxChars-Limit", async () => {
  const pdf = buildPdf({ pages: [["Frist ".repeat(400)]] });
  // Der Server klemmt maxChars auf mindestens 1.000 Zeichen.
  const response = await postPdf(pdf, {}, "?maxChars=1200");
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.truncated, true);
  assert.ok(data.chars <= 1200);
});

test("lehnt fremde Content-Types ab", async () => {
  const pdf = buildPdf({ pages: [["Hallo"]] });
  const response = await postPdf(pdf, { "Content-Type": "text/plain" });
  assert.equal(response.status, 415);
});

test("lehnt fremde Origins ab", async () => {
  const pdf = buildPdf({ pages: [["Hallo"]] });
  const response = await postPdf(pdf, { Origin: "https://evil.example" });
  assert.equal(response.status, 403);
});

test("meldet ungültige PDFs als JSON-Fehler", async () => {
  const response = await postPdf(Buffer.from("Das ist kein PDF"));
  assert.equal(response.status, 400);
  const data = await response.json();
  assert.equal(data.error.code, "NOT_A_PDF");
  assert.ok(data.error.message);
});

test("meldet verschlüsselte PDFs", async () => {
  const pdf = Buffer.from(
    "%PDF-1.7\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\ntrailer\n<< /Root 1 0 R /Encrypt 9 0 R >>\n%%EOF",
    "latin1",
  );
  const response = await postPdf(pdf);
  assert.equal(response.status, 400);
  const data = await response.json();
  assert.equal(data.error.code, "ENCRYPTED");
});

test("lehnt zu große Dateien ab", async () => {
  const huge = Buffer.alloc(5 * 1024 * 1024 + 1024, 0x20);
  huge.write("%PDF-1.7\n", 0, "latin1");
  const response = await postPdf(huge).catch(() => null);
  assert.ok(!response || response.status === 413, `Status ${response?.status}`);
});

test("erlaubt nur POST", async () => {
  const response = await fetch(`${base}/api/pdf`);
  assert.equal(response.status, 405);
});

test("OCR: nur POST und PDF-Content-Type", async () => {
  const get = await fetch(`${base}/api/ocr`);
  assert.equal(get.status, 405);

  const wrongType = await fetch(`${base}/api/ocr`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: "x",
  });
  assert.equal(wrongType.status, 415);
});

test("OCR: lehnt fremde Origins ab", async () => {
  const pdf = buildPdf({ pages: [["Hallo"]] });
  const response = await fetch(`${base}/api/ocr`, {
    method: "POST",
    headers: { "Content-Type": "application/pdf", Origin: "https://evil.example" },
    body: pdf,
  });
  assert.equal(response.status, 403);
});

test("OCR: verlangt einen API-Key", async () => {
  const pdf = buildPdf({ pages: [["Hallo"]] });
  const response = await fetch(`${base}/api/ocr`, {
    method: "POST",
    headers: { "Content-Type": "application/pdf" },
    body: pdf,
  });
  assert.equal(response.status, 401);
});
