/* BürokratieBuster – Amts-Schlange: Spiellogik
   Canvas-basiertes Snake. Tastatur (Pfeile, WASD), Touch-Wischen,
   Pause mit Leertaste, Neustart mit R. */

(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const SETTINGS = () => (window.BB_SNAKE && window.BB_SNAKE.SETTINGS) || { cols: 24, rows: 16, startLength: 4, baseSpeed: 170, minSpeed: 70, speedStep: 6, docsPerLevel: 4 };
  const LABELS = () => (window.BB_SNAKE && window.BB_SNAKE.DOC_LABELS) || ["Antrag"];

  const state = {
    canvas: null,
    ctx: null,
    cell: 24,
    cols: 24,
    rows: 16,
    snake: [],
    dir: { x: 1, y: 0 },
    queue: [],
    food: { x: 0, y: 0, label: "" },
    score: 0,
    best: 0,
    speed: 170,
    running: false,
    paused: false,
    over: false,
    last: 0,
    acc: 0,
    raf: null,
    touchStart: null,
  };

  const STORAGE_BEST = "bb_snake_best";

  function readBest() {
    try { return Number(localStorage.getItem(STORAGE_BEST)) || 0; } catch { return 0; }
  }

  function saveBest(value) {
    try { localStorage.setItem(STORAGE_BEST, String(value)); } catch { /* blockiert */ }
  }

  function fitCanvas() {
    const canvas = state.canvas;
    if (!canvas) return;
    const wrap = canvas.parentElement;
    const width = wrap.clientWidth;
    // Platz für Kopfzeile, Spielkopf und Steuerleiste lassen.
    const compact = document.body.classList.contains("is-snake");
    const reserve = compact ? 190 : 320;
    const maxHeight = Math.max(240, window.innerHeight - reserve);
    const maxWidth = compact ? width : Math.min(width, 780);
    const cell = Math.max(10, Math.min(Math.floor(maxWidth / SETTINGS().cols), Math.floor(maxHeight / SETTINGS().rows)));
    state.cell = cell;
    state.cols = SETTINGS().cols;
    state.rows = SETTINGS().rows;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = cell * state.cols * dpr;
    canvas.height = cell * state.rows * dpr;
    canvas.style.width = `${cell * state.cols}px`;
    canvas.style.height = `${cell * state.rows}px`;
    state.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function randomFood() {
    const free = [];
    for (let y = 0; y < state.rows; y += 1) {
      for (let x = 0; x < state.cols; x += 1) {
        if (!state.snake.some((part) => part.x === x && part.y === y)) free.push({ x, y });
      }
    }
    if (!free.length) return null;
    const spot = free[Math.floor(Math.random() * free.length)];
    const labels = LABELS();
    return { ...spot, label: labels[Math.floor(Math.random() * labels.length)] };
  }

  function reset() {
    const midX = Math.floor(state.cols / 2);
    const midY = Math.floor(state.rows / 2);
    state.snake = [];
    for (let i = 0; i < SETTINGS().startLength; i += 1) {
      state.snake.push({ x: midX - i, y: midY });
    }
    state.dir = { x: 1, y: 0 };
    state.queue = [];
    state.score = 0;
    state.speed = SETTINGS().baseSpeed;
    state.over = false;
    state.paused = false;
    state.running = true;
    state.food = randomFood();
    updateHud();
    draw();
  }

  function updateHud() {
    $("#snakeScore").textContent = String(state.score);
    $("#snakeBest").textContent = String(Math.max(state.best, state.score));
    const level = Math.floor(state.score / SETTINGS().docsPerLevel) + 1;
    $("#snakeLevel").textContent = `Stufe ${level}`;
    $("#snakeStatus").textContent = state.over
      ? "Amtszeit beendet."
      : state.paused
        ? "Pausiert – Leertaste zum Weiterlaufen."
        : state.running
          ? "Läuft."
          : "Bereit. Pfeiltasten oder Wischen.";
  }

  function turn(dx, dy) {
    const last = state.queue.length ? state.queue[state.queue.length - 1] : state.dir;
    if (last.x === -dx && last.y === -dy) return; // Kehrtwende verboten
    if (last.x === dx && last.y === dy) return;
    if (state.queue.length < 3) state.queue.push({ x: dx, y: dy });
    if (!state.running && !state.over) start();
  }

  function step() {
    if (state.queue.length) state.dir = state.queue.shift();
    const head = state.snake[0];
    const next = { x: head.x + state.dir.x, y: head.y + state.dir.y };

    // Wand oder sich selbst?
    if (next.x < 0 || next.y < 0 || next.x >= state.cols || next.y >= state.rows) return gameOver();
    if (state.snake.some((part, index) => index < state.snake.length - 1 && part.x === next.x && part.y === next.y)) return gameOver();

    state.snake.unshift(next);

    if (state.food && next.x === state.food.x && next.y === state.food.y) {
      state.score += 1;
      state.speed = Math.max(SETTINGS().minSpeed, state.speed - SETTINGS().speedStep);
      state.food = randomFood();
      if (!state.food) return gameOver(true);
      updateHud();
    } else {
      state.snake.pop();
    }
  }

  function gameOver(won = false) {
    state.running = false;
    state.over = true;
    if (state.score > state.best) {
      state.best = state.score;
      saveBest(state.best);
    }
    updateHud(won);
    draw();
  }

  function start() {
    if (state.over) reset();
    state.running = true;
    state.paused = false;
    state.last = performance.now();
    state.acc = 0;
    updateHud();
    if (!state.raf) loop(state.last);
  }

  function togglePause() {
    if (state.over) { reset(); start(); return; }
    if (!state.running) { start(); return; }
    state.paused = !state.paused;
    updateHud();
  }

  function loop(now) {
    state.raf = requestAnimationFrame(loop);
    if (!state.running || state.paused) {
      state.last = now;
      return;
    }
    const delta = Math.min(200, now - state.last);
    state.last = now;
    state.acc += delta;
    let stepped = false;
    while (state.acc >= state.speed) {
      state.acc -= state.speed;
      step();
      stepped = true;
      if (!state.running) break;
    }
    if (stepped) draw();
  }

  /* ----------------------------------------------------------------------
     Zeichnen
     ---------------------------------------------------------------------- */

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function draw() {
    const ctx = state.ctx;
    const cell = state.cell;
    if (!ctx) return;

    ctx.fillStyle = "#faf6ec";
    ctx.fillRect(0, 0, cell * state.cols, cell * state.rows);

    // Raster
    ctx.strokeStyle = "rgba(206,196,176,.45)";
    ctx.lineWidth = 1;
    for (let x = 1; x < state.cols; x += 1) {
      ctx.beginPath();
      ctx.moveTo(x * cell + 0.5, 0);
      ctx.lineTo(x * cell + 0.5, cell * state.rows);
      ctx.stroke();
    }
    for (let y = 1; y < state.rows; y += 1) {
      ctx.beginPath();
      ctx.moveTo(0, y * cell + 0.5);
      ctx.lineTo(cell * state.cols, y * cell + 0.5);
      ctx.stroke();
    }

    // Antrag
    if (state.food) {
      const { x, y, label } = state.food;
      const pad = Math.max(3, Math.floor(cell * 0.16));
      ctx.fillStyle = "#e0b23b";
      roundRect(ctx, x * cell + pad, y * cell + pad, cell - pad * 2, cell - pad * 2, 3);
      ctx.fill();
      ctx.fillStyle = "#8a6410";
      ctx.font = `600 ${Math.max(7, Math.floor(cell * 0.26))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.save();
      ctx.translate(x * cell + cell / 2, y * cell + cell / 2);
      ctx.rotate(-0.32);
      ctx.fillText(label.slice(0, 9), 0, 0);
      ctx.restore();
    }

    // Schlange
    state.snake.forEach((part, index) => {
      const inset = index === 0 ? 1 : 2;
      ctx.fillStyle = index === 0 ? "#8b2b21" : `rgba(178,59,46,${Math.max(0.45, 1 - index * 0.035)})`;
      roundRect(ctx, part.x * cell + inset, part.y * cell + inset, cell - inset * 2, cell - inset * 2, index === 0 ? 5 : 3);
      ctx.fill();
      if (index === 0) {
        // Augen in Blickrichtung
        ctx.fillStyle = "#f3eee3";
        const cx = part.x * cell + cell / 2;
        const cy = part.y * cell + cell / 2;
        const off = cell * 0.16;
        const ex = state.dir.x * off;
        const ey = state.dir.y * off;
        const r = Math.max(1.5, cell * 0.08);
        ctx.beginPath();
        ctx.arc(cx + ex - (state.dir.y ? off * 0.7 : 0), cy + ey - (state.dir.x ? off * 0.7 : 0), r, 0, Math.PI * 2);
        ctx.arc(cx + ex + (state.dir.y ? off * 0.7 : 0), cy + ey + (state.dir.x ? off * 0.7 : 0), r, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    if (state.over || state.paused) {
      ctx.fillStyle = "rgba(23,32,27,.55)";
      ctx.fillRect(0, 0, cell * state.cols, cell * state.rows);
      ctx.fillStyle = "#f3eee3";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `600 ${Math.floor(cell * 0.9)}px Georgia, serif`;
      ctx.fillText(state.over ? "Akten geschlossen" : "Pause", (cell * state.cols) / 2, (cell * state.rows) / 2 - cell * 0.4);
      ctx.font = `${Math.floor(cell * 0.42)}px system-ui, sans-serif`;
      ctx.fillText(
        state.over ? `${state.score} Anträge – Taste R für neu` : "Leertaste zum Weiterlaufen",
        (cell * state.cols) / 2,
        (cell * state.rows) / 2 + cell * 0.6,
      );
    }
  }

  /* ----------------------------------------------------------------------
     Eingabe
     ---------------------------------------------------------------------- */

  const KEYS = {
    ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
    W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  };

  function init() {
    const canvas = $("#snakeCanvas");
    if (!canvas) return;
    state.canvas = canvas;
    state.ctx = canvas.getContext("2d");
    state.best = readBest();

    fitCanvas();
    reset();
    state.running = false;
    updateHud();
    draw();

    window.addEventListener("resize", fitCanvas);

    window.addEventListener("keydown", (event) => {
      const box = canvas.getBoundingClientRect();
      const inView = box.top < window.innerHeight && box.bottom > 0;
      if (!inView && !document.body.classList.contains("is-snake")) return;
      if (KEYS[event.key]) {
        event.preventDefault();
        const [dx, dy] = KEYS[event.key];
        turn(dx, dy);
        return;
      }
      if (event.key === " ") {
        event.preventDefault();
        togglePause();
        return;
      }
      if (event.key === "r" || event.key === "R") {
        event.preventDefault();
        reset();
        start();
      }
    });

    // Touch
    canvas.addEventListener("touchstart", (event) => {
      const touch = event.changedTouches[0];
      state.touchStart = { x: touch.clientX, y: touch.clientY };
    }, { passive: true });

    canvas.addEventListener("touchend", (event) => {
      if (!state.touchStart) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - state.touchStart.x;
      const dy = touch.clientY - state.touchStart.y;
      if (Math.abs(dx) < 18 && Math.abs(dy) < 18) {
        togglePause();
      } else if (Math.abs(dx) > Math.abs(dy)) {
        turn(dx > 0 ? 1 : -1, 0);
      } else {
        turn(0, dy > 0 ? 1 : -1);
      }
      state.touchStart = null;
    }, { passive: true });

    $("#snakeStart").addEventListener("click", () => { reset(); start(); });
    $("#snakePause").addEventListener("click", togglePause);
    $("#snakeFocus").addEventListener("click", () => {
      const on = !document.body.classList.contains("is-snake");
      document.body.classList.toggle("is-snake", on);
      $("#snakeFocus").setAttribute("aria-pressed", String(on));
      $("#snakeFocus span").textContent = on ? "Menü zeigen" : "Vollbild";
      setTimeout(fitCanvas, 60);
      if (on) $("#schlange").scrollIntoView({ block: "start", behavior: "instant" });
    });
  }

  // Test-Hook: erlaubt gezielte Prüfungen von Fressen, Wachstum und Ende,
  // ohne den Spielablauf im Browser nachzubauen. Schadet im Normalbetrieb nicht.
  window.BB_SNAKE_STATE = state;
  window.BB_SNAKE_TEST = {
    placeFoodAhead() {
      const head = state.snake[0];
      state.food = { x: head.x + state.dir.x, y: head.y + state.dir.y, label: "Antrag" };
      return state.food;
    },
    step,
    getState: () => ({
      score: state.score,
      length: state.snake.length,
      running: state.running,
      over: state.over,
      speed: state.speed,
    }),
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
