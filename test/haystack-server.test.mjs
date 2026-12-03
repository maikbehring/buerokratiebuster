import test from "node:test";
import assert from "node:assert/strict";
import {
  generateTest,
  supportedModels,
  requestFor,
  evaluate,
  previewAround,
  computeCost,
  loadPrices,
  HAYSTACK_MODELS,
  MAX_OUTPUT_TOKENS,
} from "../haystack-server.mjs";

test("Qwen akzeptiert 128k, aber keine 500k Token – 1 Mio. nur mit Kolibri", () => {
  assert.equal(supportedModels(128_000, ["qwen"])[0].supported, true);
  assert.equal(supportedModels(500_000, ["qwen"])[0].supported, false);
  assert.equal(supportedModels(256_000, ["qwen"])[0].supported, false, "der Text braucht mehr als das 256k-Limit");
  const million = supportedModels(1_000_000);
  const kolibri = million.find((entry) => entry.modelId === "kolibri");
  const deepseek = million.find((entry) => entry.modelId === "deepseek");
  assert.equal(kolibri.supported, true);
  assert.equal(deepseek.supported, false, "DeepSeek braucht bei 1 Mio. geschätzt mehr als sein Limit");
});

test("Kontext über dem Limit wird nicht als Anfrage gebaut", () => {
  const big = generateTest({ seed: 1, contextTokens: 32_000, difficulty: "easy", position: 0.5 });
  assert.throws(() => requestFor(big, "qwen", 500_000), /Limit/);
});

test("Generator liefert Metadaten ohne den vollen Text", () => {
  const result = generateTest({ seed: 3, contextTokens: 8_000, difficulty: "easy", position: 0.5 });
  assert.equal(result.tokensEstimated, true);
  assert.ok(result.words > 3_000, `nur ${result.words} Wörter`);
  assert.ok(result.needle.question.startsWith("Wie lautet"));
  const json = JSON.stringify(result);
  assert.ok(json.length < 5_000, "Der vollständige Text darf nicht serialisiert werden");
});

test("erzeugter Text enthält mindestens die Zielgröße in Tokens bei jedem Modell", () => {
  for (const target of [8_000, 32_000]) {
    const result = generateTest({ seed: 9, contextTokens: target, difficulty: "easy", position: 0.3 });
    for (const [modelId, tokens] of Object.entries(result.tokens)) {
      assert.ok(tokens >= target, `${modelId} hat nur ${tokens} von ${target}`);
    }
  }
});

test("Request ist ein frischer Einzelturn ohne Verlauf und mit einheitlichem Budget", () => {
  const result = generateTest({ seed: 4, contextTokens: 8_000, difficulty: "easy", position: 0.5 });
  const request = requestFor(result, "kolibri", 8_000);
  assert.equal(request.messages.length, 2);
  assert.equal(request.messages[0].role, "system");
  assert.equal(request.messages[1].role, "user");
  assert.equal(request.max_tokens, MAX_OUTPUT_TOKENS);
  assert.equal(request.model, "Kolibri-1.1");
  assert.equal(request.chat_template_kwargs.reasoning_effort, "none");
});

test("Vorschau ist klein und markiert die Needle zuverlässig", () => {
  const result = generateTest({ seed: 6, contextTokens: 8_000, difficulty: "easy", position: 0.5 });
  const preview = previewAround(result, result.needle.positions[0], 600);
  assert.ok(preview.text.length <= 700);
  assert.equal(preview.needleHere, true);
});

test("Auswertung erkennt richtig und falsch", () => {
  const result = generateTest({ seed: 5, contextTokens: 8_000, difficulty: "easy", position: 0.5 });
  assert.equal(evaluate(result, result.needle.expected).exact, true);
  assert.equal(evaluate(result, "FALSCH-000-0").exact, false);
});

test("Kosten sind ohne Preise leer und mit Preisen berechnet", () => {
  assert.equal(computeCost("qwen", { prompt_tokens: 1000, completion_tokens: 10 }, {}), null);
  const prices = { qwen: { input: 1, output: 2 } };
  const cost = computeCost("qwen", { prompt_tokens: 1_000_000, completion_tokens: 1_000_000 }, prices);
  assert.equal(cost, 3);
  assert.deepEqual(loadPrices({ HAYSTACK_PRICES: '{"qwen":{"input":1,"output":2}}' }), prices);
  assert.deepEqual(loadPrices({ HAYSTACK_PRICES: "kaputt" }), {});
});

test("Modellprofile spiegeln die dokumentierten Limits", () => {
  assert.equal(HAYSTACK_MODELS.qwen.contextLimit, 256_000);
  assert.equal(HAYSTACK_MODELS.kolibri.contextLimit, 1_048_576);
  assert.equal(HAYSTACK_MODELS.deepseek.contextLimit, 1_048_576);
});
