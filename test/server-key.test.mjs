/**
 * Der Server-Key darf auf einer öffentlichen Instanz nicht an beliebige
 * Besucher gehen. Ein Fake-Upstream zeigt, welcher Key bei mittwald ankäme.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SERVER_KEY = "sk-server-geheim";
const TOKEN = "zugang-0123456789abcdef";

let upstream;
let upstreamBase;
const seen = [];

function listen(server) {
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server.address().port)));
}

async function freePort() {
  const probe = createServer();
  const port = await listen(probe);
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

async function startApp(env, port) {
  port ??= await freePort();
  const child = spawn(process.execPath, [path.join(ROOT, "server.mjs")], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(port),
      MITTWALD_BASE_URL: upstreamBase,
      MITTWALD_API_KEY: SERVER_KEY,
      ACCESS_TOKEN: "",
      SHARE_SERVER_KEY: "",
      ...env,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Start-Timeout: ${output}`)), 5000);
    const onData = (chunk) => {
      output += chunk;
      if (output.includes("Hosts:")) {
        clearTimeout(timer);
        resolve();
      }
    };
    child.stdout.on("data", onData);
    child.stderr.on("data", (chunk) => {
      output += chunk;
    });
    child.once("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Server beendet (${code}): ${output}`));
    });
  });
  return { child, base: `http://127.0.0.1:${port}`, output: () => output };
}

function stop(app) {
  app.child.removeAllListeners("exit");
  app.child.kill();
}

async function chat(base, key) {
  seen.length = 0;
  const headers = { "Content-Type": "application/json" };
  if (key) headers["x-mittwald-key"] = key;
  const res = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: "Qwen3.8-27B-NVFP4",
      messages: [{ role: "user", content: "Hallo" }],
      effort: "off",
    }),
  });
  await res.text();
  return { status: res.status, auth: seen[0] };
}

async function health(base) {
  const res = await fetch(`${base}/api/health`);
  return res.json();
}

test.before(async () => {
  upstream = createServer((req, res) => {
    seen.push(req.headers.authorization);
    req.resume();
    req.on("end", () => {
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.end("data: [DONE]\n\n");
    });
  });
  upstreamBase = `http://127.0.0.1:${await listen(upstream)}/v1`;
});

test.after(() => upstream.close());

/** Öffentliche Bindung: 0.0.0.0, erreichbar über 127.0.0.1 als erlaubter Host. */
function publicEnv(port, extra = {}) {
  return { HOST: "0.0.0.0", ALLOWED_HOSTS: `127.0.0.1:${port}`, ...extra };
}

async function startPublic(extra) {
  const port = await freePort();
  return startApp(publicEnv(port, extra), port);
}

test("Loopback: Server-Key gilt ohne Browser-Key", async () => {
  const app = await startApp({ HOST: "127.0.0.1", ALLOWED_HOSTS: "" });
  try {
    assert.equal((await health(app.base)).configured, true);
    const result = await chat(app.base, "");
    assert.equal(result.status, 200);
    assert.equal(result.auth, `Bearer ${SERVER_KEY}`);
  } finally {
    stop(app);
  }
});

test("öffentlich ohne ACCESS_TOKEN: Server-Key wird nie benutzt", async () => {
  const app = await startPublic();
  try {
    assert.match(app.output(), /MITTWALD_API_KEY wird ignoriert/);
    assert.equal((await health(app.base)).configured, false);
    const anonymous = await chat(app.base, "");
    assert.equal(anonymous.status, 401);
    assert.equal(anonymous.auth, undefined);
    const own = await chat(app.base, "sk-besucher");
    assert.equal(own.auth, "Bearer sk-besucher");
  } finally {
    stop(app);
  }
});

test("öffentlich mit ACCESS_TOKEN: nur das Token schaltet den Server-Key frei", async () => {
  const app = await startPublic({ ACCESS_TOKEN: TOKEN });
  try {
    assert.equal((await health(app.base)).configured, false);
    assert.equal((await chat(app.base, "")).status, 401);
    assert.equal((await chat(app.base, TOKEN)).auth, `Bearer ${SERVER_KEY}`);
    assert.equal((await chat(app.base, `${TOKEN}x`)).auth, `Bearer ${TOKEN}x`);
  } finally {
    stop(app);
  }
});

test("SHARE_SERVER_KEY=1 gibt den Server-Key bewusst für alle frei", async () => {
  const app = await startPublic({ SHARE_SERVER_KEY: "1" });
  try {
    assert.equal((await health(app.base)).configured, true);
    assert.equal((await chat(app.base, "")).auth, `Bearer ${SERVER_KEY}`);
  } finally {
    stop(app);
  }
});

test("zu kurzes ACCESS_TOKEN verhindert den Start", async () => {
  await assert.rejects(startPublic({ ACCESS_TOKEN: "kurz" }), /mindestens 16 Zeichen/);
});
