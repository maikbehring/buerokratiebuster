/**
 * BürokratieBuster – Needle-in-a-Haystack: Serverlogik.
 *
 * Trennt die HTTP-Schicht (server.mjs) von Testbarkeit. Der große Testtext
 * verlässt den Server nie vollständig: das Frontend bekommt nur Metadaten,
 * Positionsdaten und eine Vorschau rund um die Needle.
 */

import {
  TOKENS_PER_WORD,
  buildHaystack,
  buildMessages,
  checkAnswer,
  estimateTokens,
  HAYSTACK_SYSTEM_PROMPT,
  DIFFICULTIES,
} from "./haystack.mjs";

/* ----------------------------------------------------------------------
   Modell-Profile (Quelle: mittwald Developer Portal, Dezember 2026)
   ---------------------------------------------------------------------- */

export const HAYSTACK_MODELS = {
  kolibri: {
    apiId: "Kolibri-1.1",
    name: "Kolibri 1.1",
    contextLimit: 1_048_576,
    outputLimit: 65_536,
    sampling: { temperature: 1.0, top_p: 0.99, top_k: 128 },
    chatTemplateKwargs: { reasoning_effort: "none" },
  },
  deepseek: {
    apiId: "DeepSeek-V4.1-Flash-1017",
    name: "DeepSeek V4.1 Flash",
    contextLimit: 1_048_576,
    outputLimit: 262_144,
    sampling: { temperature: 1.0, top_p: 1.0 },
    chatTemplateKwargs: { reasoning_effort: "none" },
  },
  qwen: {
    apiId: "Qwen3.8-27B-NVFP4",
    name: "Qwen 3.8 27B",
    contextLimit: 256_000,
    outputLimit: 32_768,
    sampling: { temperature: 1.0, top_p: 0.95, top_k: 20 },
    chatTemplateKwargs: { enable_thinking: false },
  },
};

export const MAX_OUTPUT_TOKENS = 2048;
const RESERVED_TOKENS = 2000; // Systemprompt, Frage, Antwortpuffer

export function modelProfile(modelId) {
  return HAYSTACK_MODELS[modelId] || null;
}

/**
 * Prüft, ob ein Modell eine Kontextlänge abdecken kann. Die Schätzung ist
 * bewusst konservativ: Wir rechnen auf der Obergrenze der Token-Faktoren.
 */
export function supportedModels(contextTokens, models = Object.keys(HAYSTACK_MODELS)) {
  return models.map((modelId) => {
    const profile = HAYSTACK_MODELS[modelId];
    // Der Schätzwert je Modell ist der ehrlichere Maßstab als die gewählte
    // Größe: Bei 1 Mio. liegt der Text selbst für Kolibri knapp über dem Limit.
    const estimated = Math.round(contextTokens * (TOKENS_PER_WORD[modelId] || 2.6) / 2.2);
    const needed = estimated + MAX_OUTPUT_TOKENS + RESERVED_TOKENS;
    const fits = Boolean(profile) && needed <= profile.contextLimit;
    return {
      modelId,
      name: profile?.name || modelId,
      supported: fits,
      contextLimit: profile?.contextLimit || 0,
      reason: fits
        ? null
        : `Kontextlimit ${profile?.contextLimit ? profile.contextLimit.toLocaleString("de-DE") : "unbekannt"} Token – der Text braucht geschätzt rund ${needed.toLocaleString("de-DE")}.`,
    };
  });
}

/* ----------------------------------------------------------------------
   Text erzeugen (nur serverseitig)
   ---------------------------------------------------------------------- */

const CACHE_LIMIT = 4;
const textCache = new Map();

export function generateTest({ seed, contextTokens, difficulty, position, positions }) {
  const key = [seed, contextTokens, difficulty, (positions || [position ?? 0.5]).join(",")].join("|");
  if (textCache.has(key)) return textCache.get(key);

  // Wörter aus Token: Wir nehmen den kleinsten gemessenen Faktor (Kolibri,
  // ~2,2 Token je Wort), damit der Text die gewählte Länge bei JEDEM Modell
  // mindestens erreicht. Die tatsächliche Länge wird gegen die Limits geprüft.
  const safeTokens = Math.max(contextTokens, 4000);
  const targetWords = Math.ceil(safeTokens / 2.2) * 1.04;

  const positionsArr = positions && positions.length ? positions : [position ?? 0.5];
  const result = buildHaystack({
    seed: Number(seed) || 1,
    targetWords,
    difficulty: DIFFICULTIES.includes(difficulty) ? difficulty : "easy",
    positions: positionsArr,
  });

  const tokens = estimateTokens(result.words, Object.keys(HAYSTACK_MODELS));
  const payload = {
    seed: result.seed,
    difficulty: result.difficulty,
    words: result.words,
    tickets: result.tickets,
    avgWordsPerTicket: result.avgWordsPerTicket,
    tokens,
    tokensEstimated: true,
    needle: {
      project: result.needle.project,
      difficulty: result.needle.difficulty,
      expected: result.needle.expected,
      question: result.needle.question,
      positions: result.needle.positions,
      clean: result.needle.clean,
    },
    supported: supportedModels(contextTokens),
  };
  Object.defineProperty(payload, "body", { value: result.body, enumerable: false });
  textCache.set(key, payload);
  if (textCache.size > CACHE_LIMIT) {
    textCache.delete(textCache.keys().next().value);
  }
  return payload;
}

/**
 * Vorschau rund um eine Position als Anteil 0–1. Gibt nur einen Ausschnitt
 * zurück – nicht den gesamten Text.
 */
export function previewAround(test, position = 0.5, chars = 900) {
  const body = test.body;
  const center = Math.round(Math.max(0, Math.min(1, position)) * body.length);
  const half = Math.max(200, Math.floor(chars / 2));
  const start = Math.max(0, center - half);
  const end = Math.min(body.length, center + half);
  return {
    start,
    end,
    text: body.slice(start, end),
    needleHere: (test.needle.positions || []).some((p) => p != null && Math.abs(p - position) < half / body.length),
  };
}

/**
 * Baut die Anfrage für ein Modell. Nie Ausnahme: immer frischer Einzelturn.
 */
export function requestFor(test, modelId, contextTokens) {
  const profile = HAYSTACK_MODELS[modelId];
  if (!profile) throw new Error(`Unbekanntes Modell: ${modelId}`);
  const supported = supportedModels(contextTokens, [modelId])[0].supported;
  if (!supported) {
    const error = new Error(`Kontextlänge ${contextTokens.toLocaleString("de-DE")} Token über dem Limit von ${profile.name}.`);
    error.code = "CONTEXT_UNSUPPORTED";
    throw error;
  }
  const messages = buildMessages(test.body, test.needle.question);
  return {
    model: profile.apiId,
    messages,
    max_tokens: MAX_OUTPUT_TOKENS,
    stream: true,
    stream_options: { include_usage: true },
    chat_template_kwargs: profile.chatTemplateKwargs,
    ...profile.sampling,
  };
}

export function evaluate(test, answer) {
  const result = checkAnswer(answer, test.needle.expected);
  return {
    expected: test.needle.expected,
    answer: String(answer ?? ""),
    exact: result.exact,
    hits: result.hits,
    normalized: result.normalized,
  };
}

/* ----------------------------------------------------------------------
   Kosten (optional – nur, wenn Preise bekannt sind)
   ---------------------------------------------------------------------- */

const PRICE_ENV = "HAYSTACK_PRICES";

export function loadPrices(env = process.env) {
  const raw = env[PRICE_ENV];
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    const prices = {};
    for (const [modelId, value] of Object.entries(parsed)) {
      const input = Number(value?.input);
      const output = Number(value?.output);
      if (Number.isFinite(input) && Number.isFinite(output)) prices[modelId] = { input, output };
    }
    return prices;
  } catch {
    return {};
  }
}

/** Preise in € pro 1 Mio. Token. Ohne Preis: null. */
export function computeCost(modelId, usage, prices = loadPrices()) {
  const price = prices[modelId];
  if (!price || !usage) return null;
  const input = Number(usage.prompt_tokens) || 0;
  const output = Number(usage.completion_tokens) || 0;
  return (input / 1_000_000) * price.input + (output / 1_000_000) * price.output;
}

export { HAYSTACK_SYSTEM_PROMPT, DIFFICULTIES };
