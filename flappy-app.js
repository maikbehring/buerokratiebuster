/* BürokratieBuster – Flappy Kolibri: Spiellogik
   ASCII-Flappy-Bird auf Canvas. Steuerung: Leertaste, Klick, Touch. */

(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const data = () => window.BB_FLAPPY || {};
  const STORAGE_BEST = "bb_flappy_best";

  const state = {
    canvas: null,
    ctx: null,
    cols: 62,
    rows: 28,
    cell: 14,
    birdY: 10,
    velocity: 0,
    pipes: [],
    clouds: [],
    score: 0,
    best: 0,
    running: false,
    over: false,
    started: false,
    dying: false,
    deathTimer: 0,
    frame: 0,
    raf: null,
    last: 0,
    grace: 1200,
  };

  function settings() {
    return data().SETTINGS || { cols: 62, rows: 28, cell: 14, gravity: 0.055, lift: -0.62, pipeEvery: 44, gap: 8, pipeWidth: 2, ground: 2, speed: 0.34 };
  }

  function readBest() {
    try { return Number(localStorage.getItem(STORAGE_BEST)) || 0; } catch { return 0; }
  }

  function saveBest(value) {
    try { localStorage.setItem(STORAGE_BEST, String(value)); } catch { /* blockiert */ }
  }

  function fitCanvas() {
    const canvas = state.canvas;
    if (!canvas) return;
    const s = settings();
    const wrap = canvas.parentElement;
    const width = wrap.clientWidth;
    const compact = document.body.classList.contains("is-flappy");
    const reserve = compact ? 150 : 240;
    const maxHeight = Math.max(200, window.innerHeight - reserve);
    const cell = Math.max(8, Math.min(Math.floor(width / s.cols), Math.floor(maxHeight / s.rows)));
    state.cell = cell;
    state.cols = s.cols;
    state.rows = s.rows;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = cell * state.cols * dpr;
    canvas.height = cell * state.rows * dpr;
    canvas.style.width = `${cell * state.cols}px`;
    canvas.style.height = `${cell * state.rows}px`;
    state.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function reset() {
    const s = settings();
    state.birdY = Math.floor(state.rows / 2);
    state.velocity = 0;
    state.pipes = [];
    state.score = 0;
    state.frame = 0;
    state.over = false;
    state.dying = false;
    state.deathTimer = 0;
    state.started = false;
    state.running = true;
    state.clouds = Array.from({ length: 6 }, () => ({
      x: Math.random() * state.cols,
      y: Math.floor(Math.random() * (state.rows * 0.45)) + 2,
      char: (data().CLOUD_CHARS || ["~"])[Math.floor(Math.random() * 3)],
    }));
    // Erstes Rohr schon im Bild, damit man sofort sieht, worum es geht.
    spawnPipe(state.cols - 16);
    spawnPipe(state.cols - 16 + s.pipeEvery);
    updateHud();
    draw();
  }

  function spawnPipe(x) {
    const s = settings();
    const top = 3 + Math.floor(Math.random() * Math.max(1, state.rows - s.gap - s.ground - 6));
    state.pipes.push({ x, top, scored: false });
  }

  function updateHud() {
    $("#flappyScore").textContent = String(state.score);
    $("#flappyBest").textContent = String(Math.max(state.best, state.score));
    $("#flappyStatus").textContent = state.over
      ? "Am Boden. Leertaste oder Klick für einen neuen Flug."
      : state.dying
        ? "Autsch – gleich wieder flugbereit."
        : state.started
          ? "Flieg!"
          : "Leertaste, Klick oder Tippen zum Start.";
  }

  function flap() {
    if (state.dying) return;
    primeAudio();
    if (state.over) {
      reset();
      startRun();
      return;
    }
    if (!state.started) {
      startRun();
      return;
    }
    state.velocity = settings().lift;
  }

  function startRun() {
    state.started = true;
    state.velocity = settings().lift;
    updateHud();
  }

  function gameOver() {
    state.running = false;
    state.over = true;
    // Der Todeszustand ist abgeschlossen; sonst blockiert er den Neustart
    // über Leertaste und Klick.
    state.dying = false;
    state.deathTimer = 0;
    if (state.score > state.best) {
      state.best = state.score;
      saveBest(state.best);
    }
    updateHud();
    playGoodbye();
    draw();
  }

  let audioCtx = null;

  // Audio frühzeitig anlegen, solange noch eine echte Nutzer-Geste da ist.
  function primeAudio() {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch (err) {
      return null;
    }
  }

  // Ein Sterbesound, aber nett: drei weiche, absteigende Töne.
  function playGoodbye() {
    const ctx = primeAudio();
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      const notes = [783.99, 659.25, 523.25];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = t + i * 0.19;
        const length = i === notes.length - 1 ? 0.95 : 0.55;
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(i === notes.length - 1 ? 0.11 : 0.08, start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + length + 0.05);
      });
    } catch (err) {
      /* Browsers blockieren Audio ohne Klick */
    }
  }

  function step() {
    const s = settings();
    state.frame += 1;

    if (!state.started) {
      // Schaukeln am Start, damit der Vogel lebendig wirkt.
      state.birdY = Math.floor(state.rows / 2) + Math.round(Math.sin(state.frame / 14) * 1.2);
      return;
    }

    if (state.dying) {
      // Sanfter Absturz statt eingefrorenem Vogel.
      state.velocity = Math.min(1.1, state.velocity + s.gravity * 0.65);
      state.birdY += state.velocity;
      const floor = state.rows - s.ground - 1.2;
      if (state.birdY > floor) {
        state.birdY = floor;
        state.velocity = 0;
      }
      if (state.birdY < 0.4) {
        state.birdY = 0.4;
        state.velocity = 0;
      }
      return;
    }

    state.velocity += s.gravity;
    state.birdY += state.velocity;

    // Wolken driften langsam.
    for (const cloud of state.clouds) {
      cloud.x -= 0.06;
      if (cloud.x < -1) {
        cloud.x = state.cols + 1;
        cloud.y = Math.floor(Math.random() * (state.rows * 0.45)) + 2;
      }
    }

    // Rohre bewegen, nachrücken, zählen.
    for (const pipe of state.pipes) {
      pipe.x -= s.speed;
      if (!pipe.scored && pipe.x + s.pipeWidth < 3) {
        pipe.scored = true;
        state.score += 1;
        updateHud();
      }
    }
    state.pipes = state.pipes.filter((pipe) => pipe.x > -s.pipeWidth - 2);
    const lastPipe = state.pipes[state.pipes.length - 1];
    if (!lastPipe || lastPipe.x < state.cols - s.pipeEvery) {
      spawnPipe(state.cols + 2);
    }

    // Kollision: Decke, Boden, Rohr. Statt sofort zu sterben,
    // bekommt der Kolibri eine kurze Gnadenfrist.
    const birdRow = Math.round(state.birdY);
    let hit = false;
    if (birdRow < 0 || birdRow > state.rows - s.ground - 1) hit = true;
    for (const pipe of state.pipes) {
      const overlapsX = 1 < pipe.x + s.pipeWidth && 3 > pipe.x;
      if (!overlapsX) continue;
      const gapTop = pipe.top;
      const gapBottom = pipe.top + s.gap;
      if (birdRow < gapTop || birdRow > gapBottom) hit = true;
    }
    if (hit && !state.dying) {
      state.dying = true;
      state.deathTimer = performance.now() + state.grace;
      state.velocity = 0;
      updateHud();
    }
  }

  /* ----------------------------------------------------------------------
     Zeichnen – alles mit ASCII-Zeichen
     ---------------------------------------------------------------------- */

  function draw() {
    const ctx = state.ctx;
    const cell = state.cell;
    const s = settings();
    const cols = state.cols;
    const rows = state.rows;
    if (!ctx) return;

    ctx.fillStyle = "#f7f3e8";
    ctx.fillRect(0, 0, cols * cell, rows * cell);

    ctx.font = `700 ${Math.floor(cell * 1.05)}px "SF Mono", Menlo, Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const put = (char, x, y, color = "#6d756b") => {
      ctx.fillStyle = color;
      ctx.fillText(char, x * cell + cell / 2, y * cell + cell / 2);
    };

    // Himmel
    for (const cloud of state.clouds) {
      put(cloud.char, Math.round(cloud.x), cloud.y, "#cec4b0");
    }

    // Rohre
    const pipeChar = data().PIPE_CHAR || "#";
    for (const pipe of state.pipes) {
      for (let dx = 0; dx < s.pipeWidth; dx += 1) {
        const x = Math.round(pipe.x) + dx;
        for (let y = 0; y < pipe.top; y += 1) put(pipeChar, x, y, "#b23b2e");
        for (let y = pipe.top + s.gap; y < rows - s.ground; y += 1) put(pipeChar, x, y, "#b23b2e");
      }
    }

    // Boden
    const groundChar = data().GROUND_CHAR || "=";
    for (let y = rows - s.ground; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) put(groundChar, x, y, "#3f4d44");
    }

    // Kolibri
    const flapFrame = Math.floor(state.frame / 6) % 3;
    const bird = flapFrame === 0
      ? (data().BIRD_UP || data().BIRD || ["(o>"])
      : flapFrame === 1
        ? (data().BIRD || ["(o>"])
        : (data().BIRD_DOWN || data().BIRD || ["(o>"]);
    const birdX = 2;
    const baseY = Math.round(state.birdY) - 1;
    bird.forEach((line, index) => {
      for (let i = 0; i < line.length; i += 1) {
        const char = line[i];
        if (char === " ") continue;
        put(char, birdX + i, baseY + index, index === 0 ? "#8b2b21" : "#a94b2c");
      }
    });

    // Überlagerung
    if (state.over || state.dying || !state.started) {
      if (state.over) {
        ctx.fillStyle = "rgba(23,32,27,.55)";
        ctx.fillRect(0, 0, cols * cell, rows * cell);
        ctx.fillStyle = "#f3eee3";
        ctx.font = `600 ${Math.floor(cell * 1.1)}px Georgia, serif`;
        ctx.fillText("Bodenkontakt", (cols * cell) / 2, (rows * cell) / 2 - cell);
        ctx.font = `${Math.floor(cell * 0.6)}px system-ui, sans-serif`;
        ctx.fillText(`${state.score} Rohre – Leertaste für neu`, (cols * cell) / 2, (rows * cell) / 2 + cell);
      } else if (state.dying) {
        // Gnadenfrist: langsam dunkler werden, der Vogel sinkt sanft.
        const left = Math.max(0, state.deathTimer - performance.now());
        const fade = 1 - left / state.grace;
        ctx.fillStyle = `rgba(23,32,27,${0.42 + fade * 0.18})`;
        ctx.fillRect(0, 0, cols * cell, rows * cell);
        ctx.fillStyle = "#f3eee3";
        ctx.font = `600 ${Math.floor(cell * 1.1)}px Georgia, serif`;
        ctx.fillText("Autsch …", (cols * cell) / 2, (rows * cell) / 2 - cell);
        ctx.font = `500 ${Math.floor(cell * 0.7)}px system-ui, sans-serif`;
        ctx.fillText("gleich wieder flugbereit", (cols * cell) / 2, (rows * cell) / 2 + cell);
      } else {
        ctx.fillStyle = "rgba(247,243,232,.82)";
        ctx.fillRect(0, (rows * cell) / 2 - cell * 1.6, cols * cell, cell * 3.2);
        ctx.fillStyle = "#8b2b21";
        ctx.font = `600 ${Math.floor(cell * 0.75)}px system-ui, sans-serif`;
        ctx.fillText("Leertaste / Klick zum Start", (cols * cell) / 2, (rows * cell) / 2);
      }
    }
  }

  function loop(now) {
    state.raf = requestAnimationFrame(loop);
    if (!state.running) {
      state.last = now;
      return;
    }
    if (state.dying && now > state.deathTimer) {
      gameOver();
      return;
    }
    const delta = Math.min(50, now - state.last);
    state.last = now;
    // Auf ~60 fps normalisieren
    const frames = delta / 16.67;
    for (let i = 0; i < Math.max(1, Math.round(frames)); i += 1) {
      step();
      if (!state.running) break;
    }
    draw();
  }

  function init() {
    const canvas = $("#flappyCanvas");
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

    const control = (event) => {
      if (event.type === "keydown") {
        if (event.key !== " " && event.key !== "Enter" && event.key !== "ArrowUp") return;
        const box = canvas.getBoundingClientRect();
        const inView = box.top < window.innerHeight && box.bottom > 0;
        if (!inView && !document.body.classList.contains("is-flappy")) return;
        event.preventDefault();
        if (state.dying) return;
        if (!state.running && !state.over) {
          state.running = true;
          state.last = performance.now();
          if (!state.raf) state.raf = requestAnimationFrame(loop);
        }
        flap();
        return;
      }
    };

    window.addEventListener("keydown", control);

    canvas.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      if (state.dying) return;
      if (!state.running && !state.over) {
        state.running = true;
        state.last = performance.now();
        if (!state.raf) state.raf = requestAnimationFrame(loop);
      }
      flap();
    });

    $("#flappyStart").addEventListener("click", () => {
      primeAudio();
      reset();
      state.running = true;
      state.last = performance.now();
      if (!state.raf) state.raf = requestAnimationFrame(loop);
      flap();
    });

    $("#flappyFocus").addEventListener("click", () => {
      const on = !document.body.classList.contains("is-flappy");
      document.body.classList.toggle("is-flappy", on);
      $("#flappyFocus").setAttribute("aria-pressed", String(on));
      $("#flappyFocus span").textContent = on ? "Menü zeigen" : "Vollbild";
      setTimeout(fitCanvas, 60);
      if (on) $("#flappy").scrollIntoView({ block: "start", behavior: "instant" });
    });

    state.last = performance.now();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
