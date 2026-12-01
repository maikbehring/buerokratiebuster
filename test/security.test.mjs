import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer, request } from "node:http";
import { symlink, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUTSIDE_LINK = "__test_outside_link";
const INSIDE_LINK = "__test_inside_link";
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
  base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, [path.join(ROOT, "server.mjs")], {
    cwd: ROOT,
    env: {
      ...process.env,
      HOST: "127.0.0.1",
      PORT: String(port),
      ALLOWED_HOSTS: "",
      MITTWALD_API_KEY: "",
      MITTWALD_BASE_URL: "http://127.0.0.1:1/v1",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  await waitForServer(child, `http://127.0.0.1:${port}`);
});

test.after(async () => {
  await unlink(path.join(ROOT, OUTSIDE_LINK)).catch(() => {});
  await unlink(path.join(ROOT, INSIDE_LINK)).catch(() => {});
  if (child && !child.killed) child.kill("SIGTERM");
});

test("liefert die App und normale Dateien aus", async () => {
  assert.equal((await fetch(`${base}/`)).status, 200);
  assert.equal((await fetch(`${base}/README.md`)).status, 200);
});

test("blockiert .git und andere versteckte Pfadkomponenten", async () => {
  assert.equal((await fetch(`${base}/.git/config`)).status, 404);
  assert.equal((await fetch(`${base}/.git/HEAD`)).status, 404);
  assert.equal((await fetch(`${base}/.env`)).status, 404);
  assert.equal((await fetch(`${base}/%2e%2e/.git/config`)).status, 404);
});

test("blockiert Symlink-Ziele außerhalb von ROOT", async () => {
  if (process.platform === "win32") return;
  await symlink("/etc/hosts", path.join(ROOT, OUTSIDE_LINK));
  try {
    assert.equal((await fetch(`${base}/${OUTSIDE_LINK}`)).status, 403);
  } finally {
    await unlink(path.join(ROOT, OUTSIDE_LINK)).catch(() => {});
  }
});

test("erlaubt Symlink-Ziele innerhalb von ROOT", async () => {
  if (process.platform === "win32") return;
  await symlink("README.md", path.join(ROOT, INSIDE_LINK));
  try {
    assert.equal((await fetch(`${base}/${INSIDE_LINK}`)).status, 200);
  } finally {
    await unlink(path.join(ROOT, INSIDE_LINK)).catch(() => {});
  }
});

test("lehnt text/plain am Chat-Endpunkt ab", async () => {
  const response = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: "{}",
  });
  assert.equal(response.status, 415);
});

test("lehnt fremde Origins und cross-site Requests ab", async () => {
  const body = JSON.stringify({
    model: "Kolibri-1.1",
    messages: [{ role: "user", content: "Test" }],
  });
  const evilOrigin = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://evil.example" },
    body,
  });
  assert.equal(evilOrigin.status, 403);

  const crossSite = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: base,
      "Sec-Fetch-Site": "cross-site",
    },
    body,
  });
  assert.equal(crossSite.status, 403);
});

test("erlaubt Same-Origin-JSON ohne Key bis zur Key-Prüfung", async () => {
  const response = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: base,
      "Sec-Fetch-Site": "same-origin",
    },
    body: JSON.stringify({
      model: "Kolibri-1.1",
      messages: [{ role: "user", content: "Test" }],
    }),
  });
  assert.equal(response.status, 401);
});

test("akzeptiert große Prompts bis 300.000 Zeichen", async () => {
  const response = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: base,
      "Sec-Fetch-Site": "same-origin",
    },
    body: JSON.stringify({
      model: "Kolibri-1.1",
      messages: [{ role: "user", content: "x".repeat(250_000) }],
    }),
  });
  // Validierung bestanden; es fehlt nur der Key.
  assert.equal(response.status, 401);
});

test("lehnt Prompts über 300.000 Zeichen ab", async () => {
  const response = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: base,
      "Sec-Fetch-Site": "same-origin",
    },
    body: JSON.stringify({
      model: "Kolibri-1.1",
      messages: [{ role: "user", content: "x".repeat(310_000) }],
    }),
  });
  assert.equal(response.status, 400);
});

test("akzeptiert Chat-Verläufe mit mehreren Nachrichten", async () => {
  const messages = [{ role: "system", content: "Test" }];
  for (let i = 0; i < 9; i += 1) {
    messages.push({ role: i % 2 ? "assistant" : "user", content: `Nachricht ${i}` });
  }
  const response = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: base,
      "Sec-Fetch-Site": "same-origin",
    },
    body: JSON.stringify({ model: "Kolibri-1.1", messages }),
  });
  // Validierung bestanden; es fehlt nur der Key.
  assert.equal(response.status, 401);
});

test("lehnt Chat-Verläufe über 40 Nachrichten ab", async () => {
  const messages = Array.from({ length: 41 }, (_, i) => ({
    role: i % 2 ? "assistant" : "user",
    content: "x",
  }));
  const response = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: base,
      "Sec-Fetch-Site": "same-origin",
    },
    body: JSON.stringify({ model: "Kolibri-1.1", messages }),
  });
  assert.equal(response.status, 400);
});

test("lehnt fremden Host-Header ab", async () => {
  const status = await new Promise((resolve, reject) => {
    const req = request(
      {
        host: "127.0.0.1",
        port,
        path: "/api/health",
        method: "GET",
        headers: { Host: "evil.example" },
      },
      (res) => {
        res.resume();
        res.on("end", () => resolve(res.statusCode));
      },
    );
    req.on("error", reject);
    req.end();
  });
  assert.equal(status, 403);
});
