/* BürokratieBuster – Amtsdeutsch-Duell: Frontend
   Klassisches Browser-Skript. Nutzt denselben /api/chat-Proxy wie die Arena. */

(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const ESC = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

  const MODELS = [
    { id: "kolibri", name: "Kolibri 1.1", apiId: "Kolibri-1.1", effort: "low" },
    { id: "deepseek", name: "DeepSeek V4.1 Flash", apiId: "DeepSeek-V4.1-Flash-1017", effort: "none" },
    { id: "qwen", name: "Qwen 3.8 27B", apiId: "Qwen3.8-27B-NVFP4", effort: "off" },
  ];

  const state = {
    running: false,
    controller: null,
    revealed: false,
    punch: "",
  };

  function keyHeaders() {
    const key = (sessionStorage.getItem("bb_key") || "").trim();
    return key ? { "x-mittwald-key": key } : {};
  }

  function renderCards() {
    const host = $("#duelCards");
    if (!host) return;
    const prompts = (window.BB_DUEL && window.BB_DUEL.PROMPTS) || [];
    host.innerHTML = prompts.map((prompt) => `
      <button class="duel-card" type="button" data-duel-prompt="${ESC(prompt.plain)}" data-duel-punch="${ESC(prompt.punch)}">
        <span class="duel-card-plain">${ESC(prompt.plain)}</span>
        <span class="duel-card-punch">Lösung versteckt</span>
      </button>
    `).join("");
  }

  function renderModels() {
    const select = $("#duelModel");
    if (!select) return;
    select.innerHTML = MODELS.map((model) => `<option value="${model.id}">${ESC(model.name)}</option>`).join("");
  }

  function setStage(modelName潜在的, text, done) {
    $("#duelStage").hidden = false;
    $("#duelStageModel").textContent = modelName || "";
    $("#duelText").textContent = text;
    $("#duelText").classList.toggle("is-streaming", !done);
  }

  async function bloat(situation, punch) {
    if (state.running) return;
    const prompt = String(situation || "").trim();
    if (!prompt) {
      $("#duelPrompt").focus();
      return;
    }
    const model = MODELS.find((entry) => entry.id === $("#duelModel").value) || MODELS[0];
    state.running = true;
    state.revealed = false;
    state.punch = punch || "";
    $("#duelRun").disabled = true;
    $("#duelSolution").hidden = true;

    setStage(model.name, "Amt schreibt …", false);

    const controller = new AbortController();
    state.controller = controller;
    const timer = setTimeout(() => controller.abort(), 120000);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...keyHeaders() },
        body: JSON.stringify({
          model: model.apiId,
          effort: model.effort,
          messages: [
            { role: "system", content: window.BB_DUEL.SYSTEM },
            { role: "user", content: prompt },
          ],
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setStage(model.name, data?.error?.message || `Fehler ${response.status}`, true);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let text = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";
        for (const raw of events) {
          const line = raw.split("\n").find((part) => part.startsWith("data:"));
          if (!line) continue;
          const data = line.slice(5).trim();
          if (!data || data === "[DONE]") continue;
          let chunk;
          try {
            chunk = JSON.parse(data);
          } catch {
            continue;
          }
          if (chunk.error) {
            setStage(model.name, chunk.error.message || "Fehler", true);
            return;
          }
          const delta = chunk.choices?.[0]?.delta?.content;
          if (delta) {
            text += delta;
            setStage(model.name, text, false);
          }
        }
      }
      setStage(model.name, text || "(leere Antwort)", true);
    } catch (error) {
      const aborted = error?.name === "AbortError";
      setStage(model.name, aborted ? "Abgebrochen." : `Netzwerkfehler: ${error.message}`, true);
    } finally {
      clearTimeout(timer);
      state.running = false;
      state.controller = null;
      $("#duelRun").disabled = false;
    }
  }

  function reveal() {
    const solution = $("#duelSolution");
    if (!solution) return;
    if (state.revealed) {
      solution.hidden = true;
      state.revealed = false;
      return;
    }
    solution.textContent = state.punch ? `Gemeint war: ${state.punch}` : "Gemeint war: die einfache Alltagssituation.";
    solution.hidden = false;
    state.revealed = true;
  }

  function init() {
    if (!$("#duell")) return;
    renderModels();
    renderCards();

    $("#duelCards").addEventListener("click", (event) => {
      const card = event.target.closest("[data-duel-prompt]");
      if (!card) return;
      $("#duelPrompt").value = card.dataset.duelPrompt;
      $("#duelPrompt").focus();
      bloat(card.dataset.duelPrompt, card.dataset.duelPunch);
    });

    $("#duelRun").addEventListener("click", () => bloat($("#duelPrompt").value, ""));

    $("#duelPrompt").addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        bloat($("#duelPrompt").value, "");
      }
    });

    $("#duelReveal").addEventListener("click", reveal);

    $("#duelCopy").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText($("#duelText").textContent || "");
        $("#duelCopy").textContent = "Kopiert";
        setTimeout(() => { $("#duelCopy").textContent = "Kopieren"; }, 1500);
      } catch {
        /* Clipboard blockiert – Text bleibt markierbar. */
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
