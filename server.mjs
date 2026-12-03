#!/usr/bin/env node
/**
 * BürokratieBuster – lokaler Proxy und Static-Server.
 *
 * Start:
 *   node server.mjs
 *   MITTWALD_API_KEY=sk-... node server.mjs
 *
 * Der Key kann alternativ pro Anfrage über den Header x-mittwald-key
 * kommen (dann hält ihn die Seite nur in sessionStorage). Der Server
 * speichert und loggt keine Keys.
 */

import { createServer } from "node:http";
import { createHash, timingSafeEqual } from "node:crypto";
import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { extractPdfText, countPdfPages, PdfError } from "./pdf.mjs";
import {
  generateTest,
  previewAround,
  requestFor,
  evaluate,
  computeCost,
  loadPrices,
  modelProfile,
} from "./haystack-server.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ROOT_REAL = await realpath(ROOT);
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || "127.0.0.1";
const BASE_URL = (process.env.MITTWALD_BASE_URL || "https://llm.aihosting.mittwald.de/v1").replace(/\/+$/, "");
const ENV_KEY = (process.env.MITTWALD_API_KEY || "").trim();

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);
const IS_LOOPBACK_BIND = LOOPBACK_HOSTS.has(HOST.toLowerCase());

function normalizeHost(value) {
  return String(value || "").trim().toLowerCase().replace(/\.$/, "");
}

const ALLOWED_HOSTS = new Set(
  (process.env.ALLOWED_HOSTS || "")
    .split(",")
    .map((entry) => normalizeHost(entry))
    .filter(Boolean)
);

if (IS_LOOPBACK_BIND) {
  for (const host of ["127.0.0.1", "localhost", "[::1]"]) {
    ALLOWED_HOSTS.add(host);
    ALLOWED_HOSTS.add(`${host}:${PORT}`);
  }
} else {
  for (const host of [...ALLOWED_HOSTS]) {
    if (!host.includes(":") || host.endsWith("]")) ALLOWED_HOSTS.add(`${host}:${PORT}`);
  }
}

/*
 * Der Server-Key (MITTWALD_API_KEY) gilt ohne Weiteres nur bei
 * Loopback-Bindung. Auf einer öffentlichen Instanz würde sonst jeder
 * Besucher das Kontingent des Betreibers nutzen. Dort gibt es zwei Wege:
 *  - ACCESS_TOKEN: Wer dieses Token im Browser als „API-Key“ einträgt,
 *    bekommt den Server-Key. Alle anderen brauchen einen eigenen Key.
 *  - SHARE_SERVER_KEY=1: Server-Key für alle, z. B. hinter einem
 *    vorgeschalteten Login. Bewusste Entscheidung des Betreibers.
 */
const ACCESS_TOKEN = (process.env.ACCESS_TOKEN || "").trim();
const SHARE_SERVER_KEY = process.env.SHARE_SERVER_KEY === "1";
const SERVER_KEY_OPEN = Boolean(ENV_KEY) && (IS_LOOPBACK_BIND || SHARE_SERVER_KEY);

if (ACCESS_TOKEN && ACCESS_TOKEN.length < 16) {
  console.error("Start verweigert: ACCESS_TOKEN muss mindestens 16 Zeichen lang sein.");
  process.exit(1);
}

function digest(value) {
  return createHash("sha256").update(value).digest();
}

function isAccessToken(value) {
  return Boolean(ACCESS_TOKEN) && timingSafeEqual(digest(value), digest(ACCESS_TOKEN));
}

/** Key für die Anfrage an mittwald: eigener Key, Zugangs-Token oder Server-Key. */
function resolveApiKey(req) {
  const header = req.headers["x-mittwald-key"];
  const userKey = (Array.isArray(header) ? header[0] : header || "").trim();
  if (userKey) return isAccessToken(userKey) ? ENV_KEY : userKey;
  return SERVER_KEY_OPEN ? ENV_KEY : "";
}

if (!IS_LOOPBACK_BIND && ALLOWED_HOSTS.size === 0) {
  console.error(
    "Start verweigert: HOST ist nicht Loopback, aber ALLOWED_HOSTS ist leer. " +
    "Setze z. B. ALLOWED_HOSTS=example.com:4173 oder binde an 127.0.0.1."
  );
  process.exit(1);
}


const ALLOWED_MODELS = new Set([
  "Qwen3.8-27B-NVFP4",
  "DeepSeek-V4.1-Flash-1017",
  "Kolibri-1.1",
]);

const MAX_TOKENS = { off: 4096, low: 8192, high: 16384 };

// Kolibri-1.1 denkt vor jeder Antwort. Laut mittwald-Doku muss max_tokens
// mit Denken mindestens 32.768 betragen, sonst ist content leer
// (finish_reason "length", Denken wird trotzdem berechnet).
const MODEL_MAX_TOKENS = {
  "Kolibri-1.1": { off: 4096, low: 32768, high: 32768 },
};

const CHAT_MAX_CHARS = 300_000;
const CHAT_MAX_BYTES = 1_500_000;

const PDF_MAX_BYTES = 5 * 1024 * 1024;
const PDF_MAX_RATE = 10;
const OCR_MAX_PAGES = 30;
const OCR_MAX_RATE = 5;

const EFFORT = {
  "Qwen3.8-27B-NVFP4": {
    off: { enable_thinking: false },
    low: { reasoning_effort: "low" },
    high: { reasoning_effort: "xhigh" },
  },
  "DeepSeek-V4.1-Flash-1017": {
    off: { reasoning_effort: "none" },
    low: { reasoning_effort: "low" },
    high: { reasoning_effort: "high" },
  },
  "Kolibri-1.1": {
    off: { reasoning_effort: "none" },
    low: { reasoning_effort: "low" },
    high: { reasoning_effort: "high" },
  },
};

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".md": "text/markdown; charset=utf-8",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

const rate = new Map();
const pdfRate = new Map();
const ocrRate = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of rate) {
    if (entry.reset < now) rate.delete(ip);
  }
  for (const [ip, entry] of pdfRate) {
    if (entry.reset < now) pdfRate.delete(ip);
  }
  for (const [ip, entry] of ocrRate) {
    if (entry.reset < now) ocrRate.delete(ip);
  }
  for (const [ip, entry] of needleRate) {
    if (entry.reset < now) needleRate.delete(ip);
  }
}, 60000).unref();

function securityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
}

function isInside(root, target) {
  const relative = path.relative(root, target);
  return relative === "" || (
    relative !== ".." &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

function isAllowedHost(hostHeader) {
  const host = normalizeHost(hostHeader);
  return host.length > 0 && ALLOWED_HOSTS.has(host);
}

function isAllowedOrigin(originHeader, hostHeader) {
  const origin = String(originHeader || "").trim();
  if (!origin) return true;
  if (origin === "null") return false;
  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
  return normalizeHost(parsed.host) === normalizeHost(hostHeader) && isAllowedHost(parsed.host);
}

function isAllowedApiRequest(req) {
  const host = req.headers.host || "";
  if (!isAllowedHost(host)) return false;
  if (!isAllowedOrigin(req.headers.origin, host)) return false;
  const site = String(req.headers["sec-fetch-site"] || "").toLowerCase();
  if (site && site !== "same-origin" && site !== "none") return false;
  return true;
}

function isJsonContentType(req) {
  const contentType = String(req.headers["content-type"] || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  return contentType === "application/json";
}

function sendJson(res, status, payload) {
  if (res.writableEnded) return;
  const body = JSON.stringify(payload);
  securityHeaders(res);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function sendText(res, status, text) {
  if (res.writableEnded) return;
  securityHeaders(res);
  res.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(text);
}

function readBody(req, limit = CHAT_MAX_BYTES) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        const error = new Error("Anfrage zu groß.");
        error.status = 413;
        reject(error);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function readBodyBuffer(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        const error = new Error("Die Datei ist zu groß (max. 5 MB).");
        error.status = 413;
        reject(error);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function isPdfContentType(req) {
  const type = String(req.headers["content-type"] || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  return type === "application/pdf" || type === "application/octet-stream";
}

const PDF_ERRORS = {
  NOT_A_PDF: [400, "Das ist keine lesbare PDF-Datei."],
  ENCRYPTED: [400, "Die PDF ist verschlüsselt. Verschlüsselte Dateien werden nicht gelesen."],
  NO_PAGES: [422, "In der PDF wurden keine Seiten gefunden."],
  NO_TEXT: [422, "Keine Textebene gefunden. Gescannte PDFs können über die OCR-Funktion gelesen werden."],
  TOO_COMPLEX: [413, "Die PDF ist zu groß oder zu verschachtelt, um sie sicher zu lesen."],
};

async function handlePdf(req, res, url) {
  const ip = req.socket.remoteAddress || "local";
  const now = Date.now();
  const entry = pdfRate.get(ip) || { count: 0, reset: now + 60_000 };
  if (entry.reset < now) {
    entry.count = 0;
    entry.reset = now + 60_000;
  }
  entry.count += 1;
  pdfRate.set(ip, entry);
  if (entry.count > PDF_MAX_RATE) {
    return sendJson(res, 429, { error: { message: "Zu viele PDF-Anfragen. Bitte eine Minute warten." } });
  }

  let raw;
  try {
    raw = await readBodyBuffer(req, PDF_MAX_BYTES);
  } catch (error) {
    return sendJson(res, error.status || 400, { error: { message: error.status === 413 ? error.message : "Ungültige Anfrage." } });
  }

  const requested = Number.parseInt(url.searchParams.get("maxChars") || "", 10);
  const maxChars = Number.isFinite(requested) ? Math.min(Math.max(requested, 1000), 400_000) : 400_000;

  try {
    const result = await extractPdfText(raw, { maxChars });
    return sendJson(res, 200, result);
  } catch (error) {
    if (error instanceof PdfError) {
      const mapped = PDF_ERRORS[error.code] || [422, "Die PDF konnte nicht gelesen werden."];
      return sendJson(res, mapped[0], { error: { message: mapped[1], code: error.code } });
    }
    console.error("PDF-Fehler:", error?.message || error);
    return sendJson(res, 500, { error: { message: "PDF konnte nicht verarbeitet werden." } });
  }
}

async function handleOcr(req, res) {
  const ip = req.socket.remoteAddress || "local";
  const now = Date.now();
  const entry = ocrRate.get(ip) || { count: 0, reset: now + 60_000 };
  if (entry.reset < now) {
    entry.count = 0;
    entry.reset = now + 60_000;
  }
  entry.count += 1;
  ocrRate.set(ip, entry);
  if (entry.count > OCR_MAX_RATE) {
    return sendJson(res, 429, { error: { message: "Zu viele OCR-Anfragen. Bitte eine Minute warten." } });
  }

  const apiKey = resolveApiKey(req);
  if (!apiKey) {
    return sendJson(res, 401, { error: { message: "Kein API-Key. Bitte im Browser hinterlegen oder MITTWALD_API_KEY setzen." } });
  }

  let raw;
  try {
    raw = await readBodyBuffer(req, PDF_MAX_BYTES);
  } catch (error) {
    return sendJson(res, error.status || 400, { error: { message: error.status === 413 ? error.message : "Ungültige Anfrage." } });
  }

  let pages;
  try {
    pages = await countPdfPages(raw);
  } catch (error) {
    if (error instanceof PdfError) {
      const mapped = PDF_ERRORS[error.code] || [422, "Die PDF konnte nicht gelesen werden."];
      return sendJson(res, mapped[0], { error: { message: mapped[1], code: error.code } });
    }
    return sendJson(res, 422, { error: { message: "Die PDF konnte nicht gelesen werden." } });
  }

  if (pages > OCR_MAX_PAGES) {
    return sendJson(res, 422, {
      error: {
        message: `OCR unterstützt maximal ${OCR_MAX_PAGES} Seiten pro Anfrage. Bitte teilen Sie die Datei.`,
        code: "TOO_MANY_PAGES",
      },
    });
  }

  const body = {
    model: "GLM-OCR",
    messages: [{
      role: "user",
      content: [
        {
          type: "image_url",
          image_url: { url: `data:application/pdf;base64,${raw.toString("base64")}` },
        },
        {
          type: "text",
          text: "Extrahiere den gesamten Text aus diesem Dokument. Gib ausschließlich den erkannten Text zurück, ohne Kommentare. Behalte Absätze und die Lesereihenfolge bei.",
        },
      ],
    }],
    temperature: 0.1,
    top_p: 1.0,
    max_tokens: Math.min(4096 * pages, 65536),
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 240_000);
  let upstream;
  try {
    upstream = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timeout);
    const message = error?.name === "AbortError"
      ? "Die OCR-Anfrage an mittwald AI Hosting hat zu lange gedauert."
      : `mittwald AI Hosting ist nicht erreichbar: ${error.message}`;
    return sendJson(res, 504, { error: { message } });
  }
  clearTimeout(timeout);

  if (!upstream.ok) {
    const text = await upstream.text().catch(() => "");
    return sendJson(res, upstream.status, { error: { message: extractUpstreamError(text, upstream.status) } });
  }

  const data = await upstream.json().catch(() => null);
  const content = data?.choices?.[0]?.message?.content;
  const text = Array.isArray(content)
    ? content.map((part) => (typeof part?.text === "string" ? part.text : "")).join("")
    : String(content || "");
  if (!text.trim()) {
    return sendJson(res, 502, { error: { message: "OCR hat keinen Text geliefert." } });
  }

  return sendJson(res, 200, {
    ok: true,
    model: "GLM-OCR",
    pages,
    text: text.trim(),
    usage: data?.usage || null,
  });
}

function validMessages(messages) {
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 40) return false;
  let total = 0;
  for (const message of messages) {
    if (!message || typeof message !== "object") return false;
    if (!["system", "user", "assistant"].includes(message.role)) return false;
    if (typeof message.content !== "string") return false;
    total += message.content.length;
  }
  return total > 0 && total <= CHAT_MAX_CHARS;
}

function extractUpstreamError(text, status) {
  try {
    const parsed = JSON.parse(text);
    const message = parsed?.error?.message || parsed?.detail || parsed?.message;
    if (typeof message === "string" && message.trim()) return message.trim();
  } catch {
    /* plain text */
  }
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  return clean ? clean.slice(0, 500) : `Upstream-Fehler (HTTP ${status}).`;
}

async function handleChat(req, res) {
  const ip = req.socket.remoteAddress || "local";
  const now = Date.now();
  const entry = rate.get(ip) || { count: 0, reset: now + 60_000 };
  if (entry.reset < now) {
    entry.count = 0;
    entry.reset = now + 60_000;
  }
  entry.count += 1;
  rate.set(ip, entry);
  if (entry.count > 120) {
    return sendJson(res, 429, { error: { message: "Zu viele Anfragen. Bitte eine Minute warten." } });
  }

  let payload;
  try {
    payload = JSON.parse(await readBody(req));
  } catch (error) {
    return sendJson(res, error.status || 400, { error: { message: error.status === 413 ? error.message : "Ungültiges JSON." } });
  }

  const model = payload?.model;
  if (!ALLOWED_MODELS.has(model)) {
    return sendJson(res, 400, { error: { message: "Unbekanntes Modell. Erlaubt sind die drei Modelle aus dem Vergleich." } });
  }
  if (!validMessages(payload?.messages)) {
    return sendJson(res, 400, { error: { message: "Ungültige Nachrichten. Erwartet wird ein Dialog mit max. 40 Nachrichten und 300.000 Zeichen." } });
  }

  const effort = ["off", "low", "high"].includes(payload?.effort) ? payload.effort : "low";
  const apiKey = resolveApiKey(req);

  if (!apiKey) {
    return sendJson(res, 401, {
      error: { message: "Kein API-Key. Bitte im Browser hinterlegen oder MITTWALD_API_KEY setzen." },
    });
  }

  const upstreamBody = {
    model,
    messages: payload.messages.map((message) => ({ role: message.role, content: message.content })),
    temperature: 0.7,
    top_p: 0.95,
    max_tokens: (MODEL_MAX_TOKENS[model] || MAX_TOKENS)[effort],
    stream: true,
    stream_options: { include_usage: true },
    chat_template_kwargs: EFFORT[model][effort],
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 240_000);

  res.on("close", () => {
    if (!res.writableEnded) controller.abort();
  });

  let upstream;
  try {
    upstream = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(upstreamBody),
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timeout);
    const message = error?.name === "AbortError"
      ? "Die Anfrage an mittwald AI Hosting hat zu lange gedauert."
      : `mittwald AI Hosting ist nicht erreichbar: ${error.message}`;
    return sendJson(res, 504, { error: { message } });
  }

  if (!upstream.ok) {
    clearTimeout(timeout);
    const text = await upstream.text().catch(() => "");
    const message = extractUpstreamError(text, upstream.status);
    return sendJson(res, upstream.status, { error: { message, status: upstream.status } });
  }

  if (!upstream.body) {
    clearTimeout(timeout);
    return sendJson(res, 502, { error: { message: "Upstream hat keinen Stream geliefert." } });
  }

  securityHeaders(res);
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders?.();

  try {
    const reader = upstream.body.getReader();
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) res.write(Buffer.from(value));
    }
    res.end();
  } catch (error) {
    if (!res.writableEnded) {
      if (error?.name !== "AbortError") {
        try {
          res.write(`data: ${JSON.stringify({ error: { message: `Stream abgebrochen: ${error.message}` } })}\n\n`);
        } catch {
          /* Verbindung ist bereits weg. */
        }
      }
      res.end();
    }
  } finally {
    clearTimeout(timeout);
  }
}

/* ----------------------------------------------------------------------
   Needle-in-a-Haystack
   ---------------------------------------------------------------------- */

const needleRate = new Map();
const NEEDLE_MAX_RATE = 30; // Requests pro Minute
const NEEDLE_MAX_CONCURRENT = 3;
let needleConcurrent = 0;

function needleLimit(ip) {
  const now = Date.now();
  const entry = needleRate.get(ip) || { count: 0, reset: now + 60_000 };
  if (entry.reset < now) {
    entry.count = 0;
    entry.reset = now + 60_000;
  }
  entry.count += 1;
  needleRate.set(ip, entry);
  return entry.count <= NEEDLE_MAX_RATE;
}

function needleContext(value) {
  const requested = Number.parseInt(value, 10);
  const allowed = 4000;
  const max = 1_000_000;
  return Number.isFinite(requested) ? Math.min(Math.max(requested, allowed), max) : 32_000;
}

async function handleHaystackGenerate(req, res) {
  if (!needleLimit(req.socket.remoteAddress || "local")) {
    return sendJson(res, 429, { error: { message: "Zu viele Test-Anfragen. Bitte eine Minute warten." } });
  }
  let payload;
  try {
    payload = JSON.parse(await readBody(req, 64_000));
  } catch {
    return sendJson(res, 400, { error: { message: "Ungültiges JSON." } });
  }

  const contextTokens = needleContext(payload?.contextTokens);
  const seed = Number.isFinite(Number(payload?.seed)) ? Number(payload.seed) : Date.now() % 100_000;
  const difficulty = String(payload?.difficulty || "easy");
  const position = Math.min(1, Math.max(0, Number(payload?.position) ?? 0.5));

  try {
    const test = generateTest({ seed, contextTokens, difficulty, position });
    const preview = previewAround(test, position, 900);
    const prices = loadPrices();
    return sendJson(res, 200, {
      ...test,
      preview,
      prices: { configured: Object.keys(prices).length > 0 },
    });
  } catch (error) {
    console.error("Haystack-Generierung:", error?.message || error);
    return sendJson(res, 500, { error: { message: "Testtext konnte nicht erzeugt werden." } });
  }
}

async function handleHaystackPreview(req, res, url) {
  if (!needleLimit(req.socket.remoteAddress || "local")) {
    return sendJson(res, 429, { error: { message: "Zu viele Test-Anfragen. Bitte eine Minute warten." } });
  }
  const seed = Number(url.searchParams.get("seed") || 1);
  const contextTokens = needleContext(url.searchParams.get("contextTokens"));
  const difficulty = String(url.searchParams.get("difficulty") || "easy");
  const position = Math.min(1, Math.max(0, Number(url.searchParams.get("position")) || 0.5));
  try {
    const test = generateTest({ seed, contextTokens, difficulty, position });
    return sendJson(res, 200, previewAround(test, position, 900));
  } catch {
    return sendJson(res, 500, { error: { message: "Vorschau nicht möglich." } });
  }
}

/**
 * Startet einen Lauf und streamt Ereignisse als SSE:
 *   { type: "start", model, requestId, params }
 *   { type: "delta", text }
 *   { type: "usage", usage, cost }
 *   { type: "done", result }  oder  { type: "error", message, code }
 */
async function handleHaystackRun(req, res) {
  const ip = req.socket.remoteAddress || "local";
  if (!needleLimit(ip)) {
    return sendJson(res, 429, { error: { message: "Zu viele Test-Anfragen. Bitte eine Minute warten." } });
  }
  let payload;
  try {
    payload = JSON.parse(await readBody(req, 64_000));
  } catch {
    return sendJson(res, 400, { error: { message: "Ungültiges JSON." } });
  }

  const apiKey = resolveApiKey(req);
  if (!apiKey) {
    return sendJson(res, 401, { error: { message: "Kein API-Key. Bitte im Browser hinterlegen oder MITTWALD_API_KEY setzen." } });
  }

  const modelId = String(payload?.modelId || "");
  const profile = modelProfile(modelId);
  if (!profile) {
    return sendJson(res, 400, { error: { message: "Unbekanntes Modell." } });
  }
  const contextTokens = needleContext(payload?.contextTokens);
  const seed = Number.isFinite(Number(payload?.seed)) ? Number(payload.seed) : 12345;
  const difficulty = String(payload?.difficulty || "easy");
  const rawPosition = Number(payload?.position);
  const position = Number.isFinite(rawPosition) ? Math.min(1, Math.max(0, rawPosition)) : 0.5;

  let test;
  let upstreamBody;
  try {
    test = generateTest({ seed, contextTokens, difficulty, position });
    upstreamBody = requestFor(test, modelId, contextTokens);
  } catch (error) {
    if (error.code === "CONTEXT_UNSUPPORTED") {
      return sendJson(res, 422, {
        error: { message: error.message, code: "CONTEXT_UNSUPPORTED" },
      });
    }
    return sendJson(res, 500, { error: { message: "Anfrage konnte nicht gebaut werden." } });
  }

  if (needleConcurrent >= NEEDLE_MAX_CONCURRENT) {
    return sendJson(res, 429, {
      error: { message: "Zu viele gleichzeitige Läufe. Bitte warten, bis ein Test abgeschlossen ist." },
    });
  }

  needleConcurrent += 1;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Number(process.env.HAYSTACK_TIMEOUT_MS || 600_000));
  res.on("close", () => {
    if (!res.writableEnded) controller.abort();
  });

  securityHeaders(res);
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders?.();

  const send = (event) => {
    if (!res.writableEnded) res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  const startedAt = Date.now();
  send({
    type: "start",
    model: modelId,
    params: {
      seed,
      contextTokens,
      difficulty,
      position,
      apiModel: profile.apiId,
      temperature: profile.sampling.temperature,
      top_p: profile.sampling.top_p,
      top_k: profile.sampling.top_k ?? null,
      chat_template_kwargs: profile.chatTemplateKwargs,
      max_tokens: upstreamBody.max_tokens,
      words: test.words,
      estTokens: test.tokens[modelId],
      tokensEstimated: true,
    },
  });

  try {
    const upstream = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(upstreamBody),
      signal: controller.signal,
    });

    if (!upstream.ok) {
      const text = await upstream.text().catch(() => "");
      send({ type: "error", message: extractUpstreamError(text, upstream.status), code: `HTTP_${upstream.status}` });
      res.end();
      return;
    }
    if (!upstream.body) {
      send({ type: "error", message: "Upstream hat keinen Stream geliefert.", code: "NO_BODY" });
      res.end();
      return;
    }

    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let answer = "";
    let usage = null;
    let ttft = null;
    let reasoning = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") continue;
        let chunk;
        try {
          chunk = JSON.parse(data);
        } catch {
          continue;
        }
        if (chunk.error) {
          send({ type: "error", message: String(chunk.error.message || "Upstream-Fehler"), code: "STREAM_ERROR" });
          continue;
        }
        const choice = chunk.choices?.[0];
        const reasoningDelta = choice?.delta?.reasoning;
        if (reasoningDelta) reasoning += reasoningDelta;
        const delta = choice?.delta?.content;
        if (delta) {
          if (ttft === null) ttft = Date.now() - startedAt;
          answer += delta;
          send({ type: "delta", text: delta });
        }
        if (chunk.usage) usage = chunk.usage;
      }
    }

    const elapsed = Date.now() - startedAt;
    const outputTokens = usage?.completion_tokens ?? null;
    const evaluation = evaluate(test, answer);
    const cost = computeCost(modelId, usage);
    send({
      type: "done",
      result: {
        ...evaluation,
        ttft,
        elapsed,
        usage: usage
          ? {
              prompt_tokens: usage.prompt_tokens ?? null,
              completion_tokens: usage.completion_tokens ?? null,
              total_tokens: usage.total_tokens ?? null,
            }
          : null,
        tokensPerSecond: outputTokens && elapsed ? Number(((outputTokens / elapsed) * 1000).toFixed(2)) : null,
        cost,
        reasoningChars: reasoning.length,
      },
    });
    res.end();
  } catch (error) {
    const aborted = error?.name === "AbortError";
    send({
      type: "error",
      message: aborted ? "Der Lauf wurde abgebrochen oder hat zu lange gedauert." : `Fehler: ${error.message}`,
      code: aborted ? "ABORTED" : "REQUEST_FAILED",
    });
    res.end();
  } finally {
    clearTimeout(timeout);
    needleConcurrent -= 1;
  }
}

async function handleStatic(req, res, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return sendText(res, 400, "Ungültiger Pfad.");
  }

  if (decoded.includes("\0")) return sendText(res, 400, "Ungültiger Pfad.");
  if (decoded === "/") decoded = "/index.html";

  const relativePath = decoded.replace(/^\/+/, "");
  const segments = relativePath.split(/[\\/]+/);
  if (segments.some((segment) => segment.startsWith("."))) {
    return sendText(res, 404, "Nicht gefunden.");
  }

  const resolved = path.resolve(ROOT, `.${decoded}`);
  if (!isInside(ROOT, resolved)) {
    return sendText(res, 403, "Zugriff verweigert.");
  }

  let real;
  try {
    real = await realpath(resolved);
  } catch {
    return sendText(res, 404, "Nicht gefunden.");
  }
  if (!isInside(ROOT_REAL, real)) {
    return sendText(res, 403, "Zugriff verweigert.");
  }

  let info;
  try {
    info = await stat(real);
  } catch {
    return sendText(res, 404, "Nicht gefunden.");
  }

  if (info.isDirectory()) {
    return handleStatic(req, res, `${decoded.replace(/\/+$/, "")}/index.html`);
  }

  const ext = path.extname(real).toLowerCase();
  const type = MIME[ext] || "application/octet-stream";
  securityHeaders(res);
  res.writeHead(200, {
    "Content-Type": type,
    "Content-Length": info.size,
    "Cache-Control": "no-cache",
  });

  if (req.method === "HEAD") {
    res.end();
    return;
  }

  const stream = createReadStream(real);
  stream.on("error", () => {
    if (!res.writableEnded) res.destroy();
  });
  stream.pipe(res);
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const { pathname } = url;

    if (pathname === "/api/health") {
      if (!isAllowedHost(req.headers.host || "")) {
        return sendJson(res, 403, { error: { message: "Host nicht erlaubt." } });
      }
      return sendJson(res, 200, {
        ok: true,
        configured: SERVER_KEY_OPEN,
        baseURL: BASE_URL,
        models: [...ALLOWED_MODELS],
      });
    }

    if (pathname === "/api/chat") {
      if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return sendJson(res, 405, { error: { message: "Nur POST ist erlaubt." } });
      }
      if (!isAllowedApiRequest(req)) {
        return sendJson(res, 403, { error: { message: "Origin oder Host nicht erlaubt." } });
      }
      if (!isJsonContentType(req)) {
        return sendJson(res, 415, { error: { message: "Content-Type muss application/json sein." } });
      }
      return handleChat(req, res);
    }

    if (pathname === "/api/pdf") {
      if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return sendJson(res, 405, { error: { message: "Nur POST ist erlaubt." } });
      }
      if (!isAllowedApiRequest(req)) {
        return sendJson(res, 403, { error: { message: "Origin oder Host nicht erlaubt." } });
      }
      if (!isPdfContentType(req)) {
        return sendJson(res, 415, { error: { message: "Content-Type muss application/pdf sein." } });
      }
      return handlePdf(req, res, url);
    }

    if (pathname === "/api/ocr") {
      if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return sendJson(res, 405, { error: { message: "Nur POST ist erlaubt." } });
      }
      if (!isAllowedApiRequest(req)) {
        return sendJson(res, 403, { error: { message: "Origin oder Host nicht erlaubt." } });
      }
      if (!isPdfContentType(req)) {
        return sendJson(res, 415, { error: { message: "Content-Type muss application/pdf sein." } });
      }
      return handleOcr(req, res);
    }

    if (pathname === "/api/haystack/generate") {
      if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return sendJson(res, 405, { error: { message: "Nur POST ist erlaubt." } });
      }
      if (!isAllowedApiRequest(req)) {
        return sendJson(res, 403, { error: { message: "Origin oder Host nicht erlaubt." } });
      }
      if (!isJsonContentType(req)) {
        return sendJson(res, 415, { error: { message: "Content-Type muss application/json sein." } });
      }
      return handleHaystackGenerate(req, res);
    }

    if (pathname === "/api/haystack/preview") {
      if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        return sendJson(res, 405, { error: { message: "Nur GET ist erlaubt." } });
      }
      if (!isAllowedApiRequest(req)) {
        return sendJson(res, 403, { error: { message: "Origin oder Host nicht erlaubt." } });
      }
      return handleHaystackPreview(req, res, url);
    }

    if (pathname === "/api/haystack/run") {
      if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return sendJson(res, 405, { error: { message: "Nur POST ist erlaubt." } });
      }
      if (!isAllowedApiRequest(req)) {
        return sendJson(res, 403, { error: { message: "Origin oder Host nicht erlaubt." } });
      }
      if (!isJsonContentType(req)) {
        return sendJson(res, 415, { error: { message: "Content-Type muss application/json sein." } });
      }
      return handleHaystackRun(req, res);
    }

    if (pathname.startsWith("/api/")) {
      return sendJson(res, 404, { error: { message: "Unbekannter API-Pfad." } });
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      res.setHeader("Allow", "GET, HEAD");
      return sendText(res, 405, "Methode nicht erlaubt.");
    }

    return handleStatic(req, res, pathname);
  } catch (error) {
    console.error("Serverfehler:", error?.message || error);
    if (!res.headersSent) {
      return sendJson(res, 500, { error: { message: "Interner Serverfehler." } });
    }
    res.end();
  }
});

server.listen(PORT, HOST, () => {
  const url = `http://${HOST}:${PORT}`;
  console.log("");
  console.log("  BürokratieBuster");
  console.log(`  → ${url}`);
  let keyInfo = "nicht gesetzt (im Browser hinterlegen)";
  if (SERVER_KEY_OPEN) keyInfo = IS_LOOPBACK_BIND ? "aus MITTWALD_API_KEY" : "aus MITTWALD_API_KEY, für alle Besucher (SHARE_SERVER_KEY=1)";
  else if (ENV_KEY && ACCESS_TOKEN) keyInfo = "aus MITTWALD_API_KEY, nur mit ACCESS_TOKEN";
  else if (ENV_KEY) keyInfo = "MITTWALD_API_KEY wird ignoriert (öffentliche Bindung ohne ACCESS_TOKEN)";
  console.log(`  API-Key: ${keyInfo}`);
  console.log(`  Hosts: ${[...ALLOWED_HOSTS].join(", ")}`);
  if (!IS_LOOPBACK_BIND) {
    console.warn("  WARNUNG: Nicht-Loopback-Bindung. Nur mit TLS, Auth und ALLOWED_HOSTS betreiben.");
  }
  console.log("");
});

server.on("clientError", (error, socket) => {
  if (!socket.writable) return;
  socket.end("HTTP/1.1 400 Bad Request\r\n\r\n");
});

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
