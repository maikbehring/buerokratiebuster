/* BürokratieBuster – Amtsdeutsch-Duell: Frontend
   Ein Knopf, eine Runde: Kolibri erfindet Situation und Schachtelsatz.
   Zeigt nur den Amtsbrief; die Lösung erst auf Klick. */

(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

  const MODEL = { apiId: "Kolibri-1.1", effort: "low", name: "Kolibri 1.1" };

  const state = {
    running: false,
    round: 0,
    solution: "",
    revealed: false,
    controller: null,
  };

  function keyHeaders() {
    const key = (sessionStorage.getItem("bb_key") || "").trim();
    return key ? { "x-mittwald-key": key } : {};
  }

  function setText(text, streaming) {
    const el = $("#duelText");
    el.textContent = text;
    el.classList.toggle("is-streaming", Boolean(streaming));
    $("#duelStage").hidden = false;
  }

  /**
   * Zerlegt die Modellantwort: „EINFACH: …“ und „AMT: …“.
   * Während des Streams fehlt das AMT noch – dann zeigen wir den Rest.
   */
  function splitAnswer(raw) {
    const text = String(raw || "");
    const simple = text.match(/EINFACH:\s*(.+?)(?=\n|AMT:|$)/i);
    const amt = text.match(/AMT:\s*([\s\S]+)/i);
    return {
      simple: simple ? simple[1].trim() : "",
      amt: amt ? amt[1].replace(/\n+/g, " ").trim() : "",
    };
  }

  function showSolution() {
    const box = $("#duelSolution");
    if (!box) return;
    if (state.revealed) {
      box.hidden = true;
      state.revealed = false;
      $("#duelReveal").textContent = "Lösung aufdecken";
      return;
    }
    box.textContent = state.solution ? `Gemeint war: ${state.solution}` : "Für diese Runde gibt es keine Lösung.";
    box.hidden = false;
    state.revealed = true;
    $("#duelReveal").textContent = "Lösung verbergen";
  }

  async function newRound() {
    if (state.running) return;
    state.running = true;
    state.revealed = false;
    state.solution = "";
    state.round += 1;
    $("#duelRun").disabled = true;
    $("#duelReveal").disabled = true;
    $("#duelSolution").hidden = true;
    $("#duelReveal").textContent = "Lösung aufdecken";
    $("#duelRound").textContent = `Runde ${state.round}`;
    setText("Das Amt formuliert …", false);
    $("#duelText").classList.add("is-streaming");

    const controller = new AbortController();
    state.controller = controller;
    const timer = setTimeout(() => controller.abort(), 120000);

    let raw = "";
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...keyHeaders() },
        body: JSON.stringify({
          model: MODEL.apiId,
          effort: MODEL.effort,
          messages: [
            { role: "system", content: window.BB_DUEL.SYSTEM },
            { role: "user", content: "Neue Runde. Erfinde eine neue Situation." },
          ],
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setText(data?.error?.message || `Fehler ${response.status}`, false);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";
        for (const event of events) {
          const line = event.split("\n").find((part) => part.startsWith("data:"));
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
            setText(chunk.error.message || "Fehler", false);
            return;
          }
          const delta = chunk.choices?.[0]?.delta?.content;
          if (!delta) continue;
          raw += delta;
          const parts = splitAnswer(raw);
          // Live nur den Amtsbrief zeigen; die einfache Lösung erst später.
          setText(parts.amt || (parts.simple ? "Das Amt formuliert …" : raw.trim()), true);
        }
      }

      const parts = splitAnswer(raw);
      state.solution = parts.simple;
      setText(parts.amt || raw.trim() || "(leere Antwort)", false);
      $("#duelReveal").disabled = false;
      if (!parts.amt) {
        setText(raw.trim(), false);
      }
    } catch (error) {
      const aborted = error?.name === "AbortError";
      setText(aborted ? "Abgebrochen." : `Netzwerkfehler: ${error.message}`, false);
    } finally {
      clearTimeout(timer);
      state.running = false;
      state.controller = null;
      $("#duelRun").disabled = false;
      $("#duelText").classList.remove("is-streaming");
    }
  }

  function init() {
    if (!$("#duell")) return;
    $("#duelRun").addEventListener("click", newRound);
    $("#duelReveal").addEventListener("click", showSolution);
    $("#duelCopy").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText($("#duelText").textContent || "");
        $("#duelCopy").textContent = "Kopiert";
        setTimeout(() => { $("#duelCopy").textContent = "Kopieren"; }, 1500);
      } catch {
        /* Clipboard blockiert – Text bleibt markierbar. */
      }
    });
    $("#duelRound").textContent = "Noch keine Runde";
    // Erste Runde gleich vorbereiten, damit im Stream nichts ländert.
    if (!(sessionStorage.getItem("bb_key") || "").trim()) {
      fetch("/api/health").then((r) => r.json()).then((data) => {
        if (data?.configured) newRound();
      }).catch(() => {});
    } else {
      newRound();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
