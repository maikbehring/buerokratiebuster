import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let child;
let base;
let port;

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
  port = await freePort();
  child = spawn(process.execPath, ["server.mjs"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), HOST: "127.0.0.1", MITTWALD_API_KEY: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  base = `http://127.0.0.1:${port}`;
  await waitForServer(child, "BürokratieBuster");
});

test.after(() => {
  if (child && !child.killed) child.kill("SIGTERM");
});

function post(pathname, body, headers = {}) {
  return fetch(`${base}${pathname}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

test("generate liefert Metadaten ohne den vollen Text", async () => {
  const res = await post("/api/haystack/generate", {
    seed: 77,
    contextTokens: 8000,
    difficulty: "easy",
    position: 0.5,
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.seed, 77);
  assert.equal(data.tokensEstimated, true);
  assert.ok(data.needle.expected);
  assert.ok(data.needle.question.includes(data.needle.project));
  assert.ok(data.preview.text.length > 0);
  assert.equal(typeof data.body, "undefined");
  const qwen = data.supported.find((entry) => entry.modelId === "qwen");
  assert.equal(qwen.supported, true);
});

test("large Kontext: Qwen wird als nicht unterstützt markiert", async () => {
  const res = await post("/api/haystack/generate", { seed: 1, contextTokens: 500000 });
  const data = await res.json();
  const qwen = data.supported.find((entry) => entry.modelId === "qwen");
  const kolibri = data.supported.find((entry) => entry.modelId === "kolibri");
  assert.equal(qwen.supported, false);
  assert.equal(kolibri.supported, true);
});

test("Preview gibt nur einen Ausschnitt zurück", async () => {
  const res = await fetch(`${base}/api/haystack/preview?seed=5&contextTokens=8000&difficulty=easy&position=0.5`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.text.length <= 1000);
});

test("Run lehnt übergroße Kontexte mit 422 und Code ab", async () => {
  const res = await post("/api/haystack/run", {
    modelId: "qwen",
    seed: 1,
    contextTokens: 500000,
    difficulty: "easy",
    position: 0.5,
  }, { "x-mittwald-key": "sk-test" });
  assert.equal(res.status, 422);
  const data = await res.json();
  assert.equal(data.error.code, "CONTEXT_UNSUPPORTED");
});

test("Run verlangt einen API-Key", async () => {
  const res = await post("/api/haystack/run", {
    modelId: "qwen",
    seed: 1,
    contextTokens: 8000,
    difficulty: "easy",
    position: 0.5,
  });
  assert.equal(res.status, 401);
});

test("Run lehnt unbekannte Modelle ab", async () => {
  const res = await post("/api/haystack/run", {
    modelId: "gpt-5",
    seed: 1,
    contextTokens: 8000,
  }, { "x-mittwald-key": "sk-test" });
  assert.equal(res.status, 400);
});

test("Run verlangt JSON", async () => {
  const res = await fetch(`${base}/api/haystack/run`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: "{}",
  });
  assert.equal(res.status, 415);
});
