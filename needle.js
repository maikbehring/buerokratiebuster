/* BürokratieBuster – Needle-in-a-Haystack: Frontend
   Klassisches Browser-Skript. Kein API-Key, keine Testtexte im Speicher –
   alles Große bleibt auf dem Server. */

(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const STORAGE_KEY = "bb_key";

  const MODELS = [
    { id: "kolibri", name: "Kolibri 1.1", color: "#a94b2c" },
    { id: "deepseek", name: "DeepSeek V4.1 Flash", color: "#344e86" },
    { id: "qwen", name: "Qwen 3.8 27B", color: "#1f6a62" },
  ];

  const DIFFICULTY_LABEL = {
    easy: "Leicht",
    medium: "Mittel",
    hard: "Schwer",
    expert: "Experte",
  };

  const state = {
    test: null,
    running: false,
    serverKey: false,
    controller: null,
    startedAt: 0,
    timer: null,
    results: {},          // modelId -> result | { error }
    cancelRequested: false,
    batch: {
      running: false,
      controller: null,
      rows: [],           // einzelne Läufe
      total: 0,
      done: 0,
    },
  };

  /* ----------------------------------------------------------------------
     Hilfen
     ---------------------------------------------------------------------- */

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function fmtNum(value, digits = 0) {
    if (value === null || value === undefined || Number.isNaN(value)) return "—";
    return Number(value).toLocaleString("de-DE", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  }

  function fmtMs(ms) {
    if (ms === null || ms === undefined) return "—";
    return ms >= 1000 ? `${fmtNum(ms / 1000, 2)} s` : `${fmtNum(ms)} ms`;
  }

  function fmtCost(value) {
    return typeof value === "number" ? `${fmtNum(value, 5)} €` : "—";
  }

  // Der Key kommt aus dem API-Key-Dialog der Seite. Ist dort keiner
  // hinterlegt, gilt der serverseitige Key (MITTWALD_API_KEY).
  function apiKey() {
    return (sessionStorage.getItem(STORAGE_KEY) || "").trim();
  }

  function keyHeaders() {
    const key = apiKey();
    return key ? { "x-mittwald-key": key } : {};
  }

  function hasKey() {
    return Boolean(apiKey()) || state.serverKey;
  }

  async function detectServerKey() {
    try {
      const response = await fetch("/api/health");
      if (!response.ok) return false;
      const data = await response.json();
      state.serverKey = Boolean(data.configured);
      return state.serverKey;
    } catch {
      return false;
    }
  }

  function contextValue() {
    const select = $("#needleContext");
    if (!select) return 32000;
    if (select.value === "custom") {
      const value = Number($("#needleCustom")?.value || 0);
      return Math.min(1_000_000, Math.max(4000, Math.round(value / 1000) * 1000));
    }
    return Number(select.value);
  }

  function currentParams() {
    return {
      contextTokens: contextValue(),
      difficulty: $("#needleDifficulty").value,
      seed: Math.max(1, Number($("#needleSeed").value) || 1),
      position: (Number($("#needlePosition").value) || 0) / 100,
    };
  }

  /* ----------------------------------------------------------------------
     Test erzeugen
     ---------------------------------------------------------------------- */

  async function loadTest() {
    const params = currentParams();
    setStatus("Textarchiv wird erzeugt …");
    try {
      const response = await fetch("/api/haystack/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error?.message || "Testtext konnte nicht erzeugt werden.");
      state.test = data;
      state.results = {};
      renderModels();
      renderMatrix();
      renderResults();
      loadPreview(params.position);
      const tokens = data.tokens;
      setStatus(
        `${DIFFICULTY_LABEL[data.difficulty]} · ${fmtNum(data.tickets)} erfundene Tickets · ${fmtNum(data.words)} Wörter · ` +
        `geschätzt: ${fmtNum(tokens.deepseek)} Token für DeepSeek, ${fmtNum(tokens.qwen)} für Qwen, ${fmtNum(tokens.kolibri)} für Kolibri`,
      );
    } catch (error) {
      setStatus(error.message, "error");
    }
  }

  async function loadPreview(position = 0.5) {
    const box = $("#needlePreviewBox");
    const pre = $("#needlePreview");
    if (!box || !pre) return;
    const params = currentParams();
    const query = new URLSearchParams({
      seed: String(params.seed),
      contextTokens: String(params.contextTokens),
      difficulty: params.difficulty,
      position: String(position),
    });
    try {
      const response = await fetch(`/api/haystack/preview?${query.toString()}`);
      const data = await response.json();
      if (!response.ok) throw new Error("Vorschau nicht verfügbar.");
      pre.textContent = data.text;
      box.hidden = false;
    } catch {
      box.hidden = true;
    }
  }

  /* ----------------------------------------------------------------------
     Modellkarten
     ---------------------------------------------------------------------- */

  function renderModels() {
    const host = $("#needleModels");
    if (!host) return;
    host.innerHTML = MODELS.map((model) => {
      const support = state.test?.supported?.find((entry) => entry.modelId === model.id);
      const result = state.results[model.id];
      const unsupported = support && !support.supported;
      const status = result
        ? result.error
          ? { label: result.error.code === "TIMEOUT" ? "Timeout" : result.error.code === "CONTEXT_UNSUPPORTED" ? "Nicht unterstützt" : "Fehler", variant: "is-error" }
          : { label: result.exact ? "Gefunden" : "Nicht gefunden", variant: result.exact ? "is-ok" : "is-fail" }
        : unsupported
          ? { label: "Nicht unterstützt", variant: "is-off" }
          : state.running
            ? { label: "Läuft …", variant: "is-live" }
            : { label: "Bereit", variant: "" };

      return `
        <article class="needle-model${unsupported ? " is-unsupported" : ""}" style="--model:${model.color}">
          <header>
            <div>
              <p class="needle-model-name">${esc(model.name)}</p>
              <p class="needle-model-limit">${support ? `Limit ${fmtNum(support.contextLimit)} Token` : "—"}</p>
            </div>
            <span class="needle-status ${status.variant}"><i></i>${esc(status.label)}</span>
          </header>
          <div class="needle-answer" data-answer="${model.id}">${
            result
              ? result.error
                ? esc(result.error.message)
                : esc(result.answer?.trim() || "(leere Antwort)")
              : unsupported
                ? esc(support.reason)
                : "—"
          }</div>
          <dl class="needle-metrics">
            <div><dt title="Time to First Token: Zeit bis zum ersten Antwortwort">Erstes Wort</dt><dd>${result?.ttft != null ? fmtMs(result.ttft) : "—"}</dd></div>
            <div><dt title="Gesamtzeit der Anfrage">Gesamtzeit</dt><dd>${result ? fmtMs(result.elapsed) : "—"}</dd></div>
            <div><dt title="Eingabe-Token / Ausgabe-Token">Token</dt><dd>${result?.usage ? `${fmtNum(result.usage.prompt_tokens)} / ${fmtNum(result.usage.completion_tokens)}` : "—"}</dd></div>
            <div><dt title="Ausgabe-Token pro Sekunde">Tok/s</dt><dd>${result?.tokensPerSecond != null ? fmtNum(result.tokensPerSecond, 1) : "—"}</dd></div>
            <div><dt>Kosten</dt><dd>${result ? fmtCost(result.cost) : "—"}</dd></div>
          </dl>
        </article>
      `;
    }).join("");
    updateRunButtons();
  }

  function updateRunButtons() {
    const run = $("#needleRun");
    const cancel = $("#needleCancel");
    if (run) run.disabled = state.running || !state.test;
    if (cancel) cancel.disabled = !state.running;
    const batchStart = $("#batchStart");
    const batchCancel = $("#batchCancel");
    if (batchStart) batchStart.disabled = state.batch.running || state.running || !state.test;
    if (batchCancel) batchCancel.disabled = !state.batch.running;
  }

  /* ----------------------------------------------------------------------
     Matrix
     ---------------------------------------------------------------------- */

  // 2400 kleine Blöcke in 120 Spalten = 20 Zeilen. Jeder Block steht für gut
  // 0,04 % des Textes – so ist auch eine Million Token ein echter Heuhaufen.
  const CELLS = 2400;

  function renderMatrix() {
    const host = $("#needleMatrix");
    if (!host) return;
    const positions = state.test?.needle?.positions || [];
    const blocks = Array.from({ length: CELLS }, (_, index) => {
      const share = index / CELLS;
      const near = positions.some((position) => position != null && Math.abs(position - share) < 0.5 / CELLS + 0.004);
      return `<span class="needle-cell${near ? " is-needle" : ""}" data-share="${share.toFixed(4)}"></span>`;
    });
    host.innerHTML = blocks.join("");
    host.style.setProperty("--cells", String(CELLS));
  }

  function markMatrix(resultsByModel) {
    const cells = Array.from(document.querySelectorAll("#needleMatrix .needle-cell"));
    if (!cells.length) return;
    // Erfolg, wenn mindestens ein Modell gefunden hat.
    const values = Object.values(resultsByModel).filter((entry) => entry && !entry.error);
    if (!values.length) return;
    const found = values.some((entry) => entry.exact);
    cells.forEach((cell) => {
      if (cell.classList.contains("is-needle")) cell.classList.add(found ? "is-found" : "is-missed");
    });
  }

  /* ----------------------------------------------------------------------
     Timer
     ---------------------------------------------------------------------- */

  function startTimer() {
    stopTimer();
    $("#needleTimer").textContent = "0,0 s";
    state.startedAt = performance.now();
    state.timer = setInterval(() => {
      const seconds = (performance.now() - state.startedAt) / 1000;
      const el = $("#needleTimer");
      if (el) el.textContent = `${fmtNum(seconds, 1)} s`;
    }, 100);
  }

  function stopTimer() {
    if (state.timer) clearInterval(state.timer);
    state.timer = null;
  }

  /* ----------------------------------------------------------------------
     Einzel-Lauf
     ---------------------------------------------------------------------- */

  async function runTest() {
    if (!state.test) {
      await loadTest();
      if (!state.test) return;
    }
    if (!hasKey()) {
      setStatus("Bitte zuerst oben rechts im API-Key-Dialog einen mittwald-Key hinterlegen.", "error");
      return;
    }

    const params = currentParams();
    state.running = true;
    state.cancelRequested = false;
    state.results = {};
    state.controller = new AbortController();
    renderModels();
    renderResults();
    startTimer();
    setStatus("Läuft: Alle drei Modelle bekommen jetzt denselben Text und dieselbe Frage.");

    const selected = state.test.supported
      .filter((entry) => entry.supported)
      .map((entry) => entry.modelId);

    await Promise.all(selected.map((modelId) => runOne(modelId, params, state.controller.signal)));

    stopTimer();
    state.running = false;
    state.controller = null;
    renderModels();
    renderResults();
    markMatrix(state.results);
    updateRunButtons();
  }

  async function runOne(modelId, params, signal) {
    const answerEl = document.querySelector(`[data-answer="${modelId}"]`);
    if (answerEl) {
      answerEl.textContent = "";
      answerEl.classList.add("is-streaming");
    }
    const start = Date.now();
    let ttft = null;

    try {
      const response = await fetch("/api/haystack/run", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...keyHeaders() },
        body: JSON.stringify({ ...params, modelId }),
        signal,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        state.results[modelId] = {
          error: { message: data?.error?.message || `HTTP ${response.status}`, code: data?.error?.code || `HTTP_${response.status}` },
        };
        renderModels();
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
        for (const raw of events) {
          const line = raw.split("\n").find((part) => part.startsWith("data:"));
          if (!line) continue;
          let event;
          try {
            event = JSON.parse(line.slice(5).trim());
          } catch {
            continue;
          }
          if (event.type === "delta") {
            if (ttft === null) ttft = Date.now() - start;
            if (answerEl) answerEl.textContent += event.text;
          } else if (event.type === "done") {
            state.results[modelId] = { ...event.result, ttft: event.result.ttft ?? ttft };
          } else if (event.type === "error") {
            state.results[modelId] = {
              error: {
                message: event.message,
                code: event.code === "ABORTED" ? "ABORTED" : event.code === "TIMEOUT" ? "TIMEOUT" : "API_ERROR",
              },
            };
          }
        }
      }
    } catch (error) {
      const aborted = error?.name === "AbortError" || state.cancelRequested;
      state.results[modelId] = {
        error: {
          message: aborted ? "Abgebrochen." : `Netzwerkfehler: ${error.message}`,
          code: aborted ? "ABORTED" : "NETWORK",
        },
      };
    } finally {
      if (answerEl) answerEl.classList.remove("is-streaming");
      renderModels();
      updateMatrixFromResults();
    }
  }

  function updateMatrixFromResults() {
    const cells = Array.from(document.querySelectorAll("#needleMatrix .needle-cell"));
    if (!cells.length) return;
    const needleCells = cells.filter((cell) => cell.classList.contains("is-needle"));
    for (const model of MODELS) {
      const result = state.results[model.id];
      if (!result || result.error) continue;
      needleCells.forEach((cell) => {
        cell.classList.remove("is-found", "is-missed");
        cell.classList.add(result.exact ? "is-found" : "is-missed");
        cell.dataset.result = result.exact ? "gefunden" : "nicht gefunden";
      });
    }
  }

  /* ----------------------------------------------------------------------
     Ergebnisdarstellung
     ---------------------------------------------------------------------- */

  function renderResults() {
    const host = $("#needleResults");
    if (!host) return;
    const entries = Object.entries(state.results).filter(([, result]) => result);
    if (!entries.length) {
      host.innerHTML = "";
      return;
    }

    const answerNote = state.test
      ? `Erwartete Antwort: <b>${esc(state.test.needle.expected)}</b> · Projekt <b>${esc(state.test.needle.project)}</b> · ${DIFFICULTY_LABEL[state.test.difficulty]}`
      : "";

    host.innerHTML = `
      <p class="needle-answer-note">${answerNote}</p>
      <table class="needle-table">
        <thead>
          <tr><th>Modell</th><th>Richtig?</th><th>Antwort des Modells</th><th>Erstes Wort</th><th>Gesamtzeit</th><th>Eingabe / Ausgabe-Token</th><th>Token je Sekunde</th><th>Kosten</th></tr>
        </thead>
        <tbody>
          ${entries.map(([modelId, result]) => {
            const model = MODELS.find((entry) => entry.id === modelId);
            if (result.error) {
              return `<tr class="is-error"><td>${esc(model?.name || modelId)}</td><td colspan="7">${esc(result.error.message)} <span class="needle-code">${esc(result.error.code)}</span></td></tr>`;
            }
            return `<tr class="${result.exact ? "is-ok" : "is-fail"}">
              <td>${esc(model?.name || modelId)}</td>
              <td>${result.exact ? "✓ ja" : "✗ nein"}</td>
              <td class="mono">${esc(result.normalized)}</td>
              <td>${result.ttft != null ? fmtMs(result.ttft) : "—"}</td>
              <td>${fmtMs(result.elapsed)}</td>
              <td>${result.usage ? `${fmtNum(result.usage.prompt_tokens)} / ${fmtNum(result.usage.completion_tokens)}` : "—"}</td>
              <td>${result.tokensPerSecond != null ? fmtNum(result.tokensPerSecond, 1) : "—"}</td>
              <td>${fmtCost(result.cost)}</td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    `;
  }

  function setStatus(message, variant = "") {
    const el = $("#needleStatus");
    if (!el) return;
    el.textContent = message;
    el.classList.toggle("is-error", variant === "error");
  }

  /* ----------------------------------------------------------------------
     Batch-Benchmark
     ---------------------------------------------------------------------- */

  function parseList(value, fallback) {
    const list = String(value || "")
      .split(/[,\s;]+/)
      .map((item) => Number(item.trim()))
      .filter((item) => Number.isFinite(item) && item > 0);
    return list.length ? list : fallback;
  }

  function batchPlan() {
    const candidates = parseList($("#batchContexts").value, [8000, 32000, 128000]);
    const contexts = candidates.map((value) => Math.min(1_000_000, Math.max(4000, value)));
    const positions = parseList($("#batchPositions").value, [10, 50, 90])
      .map((value) => Math.min(100, Math.max(0, value)));
    const repeats = Math.min(5, Math.max(1, Number($("#batchRepeats").value) || 1));
    const difficulty = $("#needleDifficulty").value;
    const seedBase = Math.max(1, Number($("#needleSeed").value) || 1);
    const plan = [];
    for (const contextTokens of contexts) {
      for (const position of positions) {
        for (let repeat = 0; repeat < repeats; repeat += 1) {
          plan.push({ contextTokens, position, seed: seedBase + repeat * 101 + position });
        }
      }
    }
    return { plan, difficulty };
  }

  async function startBatch() {
    if (!state.test) {
      await loadTest();
      if (!state.test) return;
    }
    if (!hasKey()) {
      setStatus("Für das automatische Testen wird ein API-Key benötigt.", "error");
      return;
    }

    const { plan, difficulty } = batchPlan();
    state.batch = {
      running: true,
      controller: new AbortController(),
      rows: [],
      total: plan.length,
      done: 0,
    };
    $("#batchExport").hidden = false;
    $("#heatmap").hidden = false;
    renderHeatmap();
    updateRunButtons();
    setStatus(`Läuft: ${plan.length} Kombinationen × 3 Modelle = ${plan.length * MODELS.length} Läufe.`);

    for (const item of plan) {
      if (!state.batch.running) break;
      for (const model of MODELS) {
        if (!state.batch.running) break;
        const row = await runBatchCell(model, item, difficulty);
        state.batch.rows.push(row);
        state.batch.done += 1;
        renderHeatmap();
        $("#batchCount").textContent = `${state.batch.done} von ${state.batch.total * MODELS.length} Läufen · ${fmtNum(state.batch.rows.length)} Zeilen`;
      }
      // Rate-Limits schonen: kurze Pause zwischen den Positionen.
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }

    state.batch.running = false;
    updateRunButtons();
    const succeeded = state.batch.rows.filter((row) => row.status === "found").length;
    $("#batchCount").textContent = `${state.batch.rows.length} Läufe · ${succeeded} gefunden`;
    setStatus(`Fertig: ${succeeded} von ${state.batch.rows.length} Läufen haben den Code gefunden.`);
  }

  async function runBatchCell(model, item, difficulty) {
    const params = {
      modelId: model.id,
      contextTokens: item.contextTokens,
      difficulty,
      seed: item.seed,
      position: item.position / 100,
    };
    const row = {
      modelId: model.id,
      model: model.name,
      contextTokens: item.contextTokens,
      position: item.position,
      seed: item.seed,
      difficulty,
      status: "error",
      answer: "",
      expected: "",
      ttft: null,
      elapsed: null,
      promptTokens: null,
      completionTokens: null,
      cost: null,
      error: "",
      at: new Date().toISOString(),
    };

    try {
      const response = await fetch("/api/haystack/run", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...keyHeaders() },
        body: JSON.stringify(params),
        signal: state.batch.controller.signal,
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        row.error = data?.error?.message || `HTTP ${response.status}`;
        row.status = data?.error?.code === "CONTEXT_UNSUPPORTED" ? "unsupported" : "api_error";
        return row;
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
        for (const raw of events) {
          const line = raw.split("\n").find((part) => part.startsWith("data:"));
          if (!line) continue;
          let event;
          try {
            event = JSON.parse(line.slice(5).trim());
          } catch {
            continue;
          }
          if (event.type === "done") {
            row.expected = event.result.expected;
            row.answer = event.result.normalized;
            row.status = event.result.exact ? "found" : "wrong";
            row.ttft = event.result.ttft;
            row.elapsed = event.result.elapsed;
            row.promptTokens = event.result.usage?.prompt_tokens ?? null;
            row.completionTokens = event.result.usage?.completion_tokens ?? null;
            row.cost = event.result.cost ?? null;
          } else if (event.type === "error") {
            row.error = event.message;
            row.status = event.code === "ABORTED" ? "timeout" : "api_error";
          }
        }
      }
    } catch (error) {
      const aborted = error?.name === "AbortError";
      row.error = aborted ? "Abgebrochen." : error.message;
      row.status = aborted ? "timeout" : "api_error";
    }
    return row;
  }

  const HEAT_COLORS = {
    found: "#3d6b4f",
    wrong: "#b23b2e",
    api_error: "#8a6d3b",
    timeout: "#5b5b5b",
    unsupported: "#c9c2b3",
  };

  function renderHeatmap() {
    const host = $("#heatmap");
    if (!host) return;
    if (!state.batch.rows.length) {
      host.innerHTML = "";
      return;
    }

    const contexts = [...new Set(state.batch.rows.map((row) => row.contextTokens))].sort((a, b) => a - b);
    const positions = [...new Set(state.batch.rows.map((row) => row.position))].sort((a, b) => a - b);

    const grids = MODELS.map((model) => {
      const rows = positions.map((position) => {
        const cells = contexts.map((contextTokens) => {
          const items = state.batch.rows.filter(
            (row) => row.modelId === model.id && row.contextTokens === contextTokens && row.position === position,
          );
          if (!items.length) return `<td class="heat-cell is-empty" title="—">—</td>`;
          const found = items.filter((row) => row.status === "found").length;
          const statuses = items.map((row) => row.status);
          const dominant = statuses.includes("found") ? "found" : statuses[0];
          const rate = Math.round((found / items.length) * 100);
          const color = found ? HEAT_COLORS.found : HEAT_COLORS[dominant] || "#8a6d3b";
          const label = items.length === 1 ? (items[0].status === "found" ? "✓" : statusLabel(items[0].status)) : `${rate} %`;
          return `<td class="heat-cell" style="--heat:${color}" title="${esc(
            `${items.length} Lauf/Läufe · ${found} gefunden · Status ${[...new Set(statuses)].map(statusLabel).join(", ")}`,
          )}">${esc(label)}</td>`;
        }).join("");
        return `<tr><th scope="row">${position} %</th>${cells}</tr>`;
      }).join("");

      return `
        <div class="heat-grid" style="--model:${model.color}">
          <h3>${esc(model.name)}</h3>
          <table>
            <thead><tr><th></th>${contexts.map((context) => `<th scope="col">${context >= 1000 ? `${fmtNum(context / 1000)}k` : fmtNum(context)}</th>`).join("")}</tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `;
    }).join("");

    host.innerHTML = `
      <div class="heat-legend">
        <span><i style="background:${HEAT_COLORS.found}"></i>gefunden</span>
        <span><i style="background:${HEAT_COLORS.wrong}"></i>falsche Antwort</span>
        <span><i style="background:${HEAT_COLORS.api_error}"></i>API-Fehler</span>
        <span><i style="background:${HEAT_COLORS.timeout}"></i>Timeout/Abbruch</span>
        <span><i style="background:${HEAT_COLORS.unsupported}"></i>nicht unterstützt</span>
      </div>
      <div class="heat-grids">${grids}</div>
    `;
  }

  function statusLabel(status) {
    return {
      found: "gefunden",
      wrong: "falsch",
      api_error: "API-Fehler",
      timeout: "Timeout",
      unsupported: "nicht unterstützt",
      error: "Fehler",
    }[status] || status;
  }

  /* ----------------------------------------------------------------------
     Export
     ---------------------------------------------------------------------- */

  function download(name, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function exportJson() {
    const payload = {
      tool: "BürokratieBuster Needle-Test",
      exportedAt: new Date().toISOString(),
      test: state.test
        ? {
            seed: state.test.seed,
            difficulty: state.test.difficulty,
            words: state.test.words,
            tickets: state.test.tickets,
            tokens: state.test.tokens,
            tokensEstimated: state.test.tokensEstimated,
            needle: state.test.needle,
          }
        : null,
      singleRun: state.results,
      batch: state.batch.rows,
    };
    download(`needle-test-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2), "application/json");
  }

  function csvCell(value) {
    const text = String(value ?? "");
    return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }

  function exportCsv() {
    const header = [
      "zeit", "modell", "modell_id", "kontext_token", "position_prozent", "seed", "schwierigkeit",
      "status", "ttft_ms", "gesamt_ms", "input_tokens", "output_tokens", "kosten_eur", "fehler",
      "erwartet", "antwort",
    ];
    // Einzellauf und Batch zusammen exportieren.
    const single = Object.entries(state.results).map(([modelId, result]) => ({
      at: new Date().toISOString(),
      modelId,
      model: MODELS.find((entry) => entry.id === modelId)?.name || modelId,
      contextTokens: state.test?.seed != null ? currentParams().contextTokens : "",
      position: currentParams().position * 100,
      seed: state.test?.seed,
      difficulty: state.test?.difficulty,
      status: result.error ? result.error.code : result.exact ? "found" : "wrong",
      ttft: result.ttft ?? null,
      elapsed: result.elapsed ?? null,
      promptTokens: result.usage?.prompt_tokens ?? null,
      completionTokens: result.usage?.completion_tokens ?? null,
      cost: result.cost ?? null,
      error: result.error?.message || "",
      expected: result.expected ?? state.test?.needle?.expected ?? "",
      answer: result.answer ?? "",
    }));
    const rows = [...single, ...state.batch.rows];
    const lines = [header.join(";")];
    for (const row of rows) {
      lines.push([
        row.at, row.model, row.modelId, row.contextTokens, row.position, row.seed, row.difficulty,
        row.status, row.ttft, row.elapsed, row.promptTokens, row.completionTokens, row.cost, row.error,
        row.expected, row.answer,
      ].map(csvCell).join(";"));
    }
    download(`needle-test-${new Date().toISOString().slice(0, 10)}.csv`, lines.join("\n"), "text/csv;charset=utf-8");
  }

  /* ----------------------------------------------------------------------
     Ereignisse
     ---------------------------------------------------------------------- */

  function init() {
    if (!$("#needle")) return;

    $("#needleContext").addEventListener("change", () => {
      const custom = $("#needleContext").value === "custom";
      $("#needleCustomWrap").hidden = !custom;
      loadTest();
    });
    $("#needleCustom").addEventListener("change", () => loadTest());
    $("#needleDifficulty").addEventListener("change", () => loadTest());
    $("#needleSeed").addEventListener("change", () => loadTest());
    $("#needlePosition").addEventListener("input", () => {
      $("#needlePosValue").textContent = `${$("#needlePosition").value} %`;
    });
    $("#needlePosition").addEventListener("change", () => loadPreview(currentParams().position));

    $("#needleRun").addEventListener("click", () => runTest());
    $("#needleCancel").addEventListener("click", () => {
      state.cancelRequested = true;
      state.controller?.abort();
      setStatus("Abbruch angefordert. Die laufenden Anfragen werden gestoppt.");
    });

    $("#batchStart").addEventListener("click", () => startBatch());
    $("#batchCancel").addEventListener("click", () => {
      state.batch.running = false;
      state.batch.controller?.abort();
      setStatus("Wird abgebrochen …");
    });
    $("#exportJson").addEventListener("click", exportJson);
    $("#exportCsv").addEventListener("click", exportCsv);

    // Erster Test wenn die Sektion in den Blick kommt – kein Budget verschwenden.
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !state.test) {
          observer.disconnect();
          loadTest();
        }
      }, { rootMargin: "200px" });
      observer.observe($("#needle"));
    } else {
      loadTest();
    }

    $("#needlePosValue").textContent = `${$("#needlePosition").value} %`;
    updateRunButtons();
    detectServerKey().then((configured) => {
      if (configured) updateRunButtons();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
