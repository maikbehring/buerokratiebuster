/* BürokratieBuster – Flappy Kolibri: Spiellogik
   ASCII-Flappy auf Canvas. Steuerung: Leertaste, Pfeil hoch, Klick, Touch.

   Ablauf: bereit → Flug → Gnadenfrist (Absturz) → Auswertung.
   Gezeichnet und getroffen wird auf demselben Zeichenraster: Was man sieht,
   ist auch, was zählt. */

(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const data = () => window.BB_FLAPPY || {};
  const STORAGE_BEST = "bb_flappy_best";
  const STEP_MS = 1000 / 60;        // feste Simulationsrate, unabhängig von Hz
  const GRACE_MS = 1200;            // Absturz bis zur Auswertung
  const RESTART_LOCK_MS = 650;      // Auswertung bleibt mindestens so lange stehen
  const BANNER_FRAMES = 110;

  const COLORS = {
    paper: "#f7f3e8",
    skyline: "#e4dccb",
    skylineWindow: "#d6ccb6",
    cloud: "#cec4b0",
    pipe: "#b23b2e",
    pipeCap: "#7d241a",
    ground: "#3f4d44",
    groundDot: "#7a8577",
    birdHead: "#8b2b21",
    bird: "#a94b2c",
    stamp: "#b8862b",
    text: "#f3eee3",
  };

  const state = {
    canvas: null,
    ctx: null,
    cols: 62,
    rows: 28,
    cell: 14,
    birdY: 14,
    velocity: 0,
    pipes: [],
    stamps: [],
    clouds: [],
    skyline: [],
    particles: [],
    floaters: [],
    score: 0,
    stampsTaken: 0,
    best: 0,
    newBest: false,
    stage: 0,
    banner: 0,
    shake: 0,
    flapFrame: 0,
    groundShift: 0,
    skylineShift: 0,
    running: false,
    started: false,
    dying: false,
    over: false,
    deathAt: 0,
    overAt: 0,
    frame: 0,
    visible: true,
    raf: null,
    last: 0,
    acc: 0,
  };

  const settings = () => data().SETTINGS || { cols: 62, rows: 28, gravity: 0.055, lift: -0.62, pipeEvery: 26, pipeWidth: 3, ground: 2, birdX: 6 };
  const stages = () => data().STAGES || [{ score: 0, name: "Rohre", speed: 0.32, gap: 9, wobble: 0 }];
  const stage = () => stages()[state.stage];
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function readBest() {
    try { return Number(localStorage.getItem(STORAGE_BEST)) || 0; } catch { return 0; }
  }

  function saveBest(value) {
    try { localStorage.setItem(STORAGE_BEST, String(value)); } catch { /* blockiert */ }
  }

  /* ----------------------------------------------------------------------
     Aufbau
     ---------------------------------------------------------------------- */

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

  /** Häuserzeile im Hintergrund: Amtsgebäude aus Doppelpunkten. */
  function buildSkyline() {
    const out = [];
    let x = 0;
    while (x < state.cols * 2) {
      const width = 3 + Math.floor(Math.random() * 5);
      const height = 2 + Math.floor(Math.random() * 6);
      const roof = Math.random() < 0.25 ? "^" : "_";
      for (let i = 0; i < width; i += 1) out.push({ height, top: i === Math.floor(width / 2) && roof === "^" ? "^" : "_", window: i > 0 && i < width - 1 });
      out.push({ height: 0 });
      x += width + 1;
    }
    return out;
  }

  function reset() {
    const s = settings();
    state.birdY = Math.floor(state.rows / 2);
    state.velocity = 0;
    state.pipes = [];
    state.stamps = [];
    state.particles = [];
    state.floaters = [];
    state.score = 0;
    state.stampsTaken = 0;
    state.newBest = false;
    state.stage = 0;
    state.banner = 0;
    state.shake = 0;
    state.frame = 0;
    state.acc = 0;
    state.started = false;
    state.dying = false;
    state.over = false;
    state.running = true;
    state.clouds = Array.from({ length: 7 }, () => ({
      x: Math.random() * state.cols,
      y: Math.floor(Math.random() * (state.rows * 0.4)) + 1,
      char: pick(data().CLOUD_CHARS || ["~"]),
      speed: 0.03 + Math.random() * 0.04,
    }));
    if (!state.skyline.length) state.skyline = buildSkyline();
    // Erstes Rohr schon im Bild, damit man sofort sieht, worum es geht.
    spawnPipe(state.cols - 14);
    spawnPipe(state.cols - 14 + s.pipeEvery);
    updateHud();
    draw();
  }

  /** Obere Kante der Lücke, so dass sie vom vorigen Rohr aus erreichbar bleibt. */
  function nextGapTop(gap) {
    const s = settings();
    const min = 3;
    const max = state.rows - s.ground - gap - 3;
    const prev = state.pipes[state.pipes.length - 1];
    if (!prev) return Math.floor(min + Math.random() * (max - min + 1));
    const reach = 6;
    const low = Math.max(min, prev.baseTop - reach);
    const high = Math.min(max, prev.baseTop + reach);
    return Math.floor(low + Math.random() * (high - low + 1));
  }

  function spawnPipe(x) {
    const s = settings();
    const current = stage();
    const top = nextGapTop(current.gap);
    const prev = state.pipes[state.pipes.length - 1];
    state.pipes.push({
      x,
      baseTop: top,
      top,
      gap: current.gap,
      wobble: current.wobble,
      phase: Math.random() * Math.PI * 2,
      scored: false,
    });
    // Zwischen zwei Rohren liegt manchmal ein Stempel – auf dem Weg, nicht im Weg.
    if (prev && Math.random() < 0.45) {
      const midX = (prev.x + x + s.pipeWidth) / 2;
      const prevCenter = prev.baseTop + prev.gap / 2;
      const nextCenter = top + current.gap / 2;
      const y = Math.round((prevCenter + nextCenter) / 2 + (Math.random() * 2 - 1));
      state.stamps.push({ x: midX, y: clamp(y, 2, state.rows - s.ground - 2), taken: false });
    }
  }

  /* ----------------------------------------------------------------------
     Anzeige
     ---------------------------------------------------------------------- */

  function rankFor(score) {
    const ranks = data().RANKS || [{ score: 0, title: "Antragsteller" }];
    let rank = ranks[0];
    for (const entry of ranks) if (score >= entry.score) rank = entry;
    return rank.title;
  }

  function updateHud() {
    $("#flappyScore").textContent = String(state.score);
    $("#flappyBest").textContent = String(Math.max(state.best, state.score));
    $("#flappyLevel").textContent = `Stufe ${state.stage + 1} · ${stage().name}`;
    $("#flappyStatus").textContent = state.over
      ? `Akte geschlossen: ${rankFor(state.score)}. Leertaste oder Klick für einen neuen Flug.`
      : state.dying
        ? "Autsch – der Flug ist vorbei."
        : state.started
          ? "Flieg! Rohre meiden, § einsammeln."
          : "Leertaste, Klick oder Tippen zum Start.";
  }

  /* ----------------------------------------------------------------------
     Ton: leise, kurz, nie während der Nutzer nichts getan hat
     ---------------------------------------------------------------------- */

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
    } catch {
      return null;
    }
  }

  function tone(freq, { at = 0, length = 0.12, volume = 0.05, type = "sine" } = {}) {
    const ctx = audioCtx;
    if (!ctx || ctx.state !== "running") return;
    try {
      const start = ctx.currentTime + at;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + length + 0.05);
    } catch {
      /* Audio ist Kür */
    }
  }

  const sounds = {
    score: () => tone(880, { length: 0.09, volume: 0.035 }),
    stamp: () => {
      tone(1046.5, { length: 0.08, volume: 0.04, type: "triangle" });
      tone(1568, { at: 0.06, length: 0.14, volume: 0.035, type: "triangle" });
    },
    stage: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, { at: i * 0.09, length: 0.22, volume: 0.04 })),
    // Ein Sterbesound, aber nett: drei weiche, absteigende Töne.
    goodbye: () => [783.99, 659.25, 523.25].forEach((f, i) => tone(f, { at: i * 0.19, length: i === 2 ? 0.95 : 0.55, volume: i === 2 ? 0.11 : 0.08 })),
  };

  /* ----------------------------------------------------------------------
     Effekte
     ---------------------------------------------------------------------- */

  function burst(x, y, count, chars, color, spread = 1) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.08 + Math.random() * 0.22) * spread;
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.05,
        life: 40 + Math.random() * 30,
        max: 70,
        char: pick(chars),
        color,
        gravity: 0.006,
      });
    }
  }

  function floatText(text, x, y, color) {
    state.floaters.push({ text, x, y, life: 55, color });
  }

  function trail() {
    const s = settings();
    state.particles.push({
      x: s.birdX - 0.3,
      y: state.birdY + 0.6 + Math.random() * 0.6,
      vx: -0.25 - Math.random() * 0.1,
      vy: 0.04,
      life: 20,
      max: 20,
      char: pick(data().TRAIL_CHARS || ["'"]),
      color: COLORS.cloud,
      gravity: 0,
    });
  }

  /* ----------------------------------------------------------------------
     Spiel
     ---------------------------------------------------------------------- */

  function canRestart() {
    return state.over && performance.now() - state.overAt > RESTART_LOCK_MS;
  }

  function flap() {
    if (state.dying) return;
    primeAudio();
    if (state.over) {
      if (!canRestart()) return;
      reset();
      startRun();
      return;
    }
    if (!state.started) {
      startRun();
      return;
    }
    state.velocity = settings().lift;
    state.flapFrame = 0;
    trail();
    trail();
  }

  function startRun() {
    state.started = true;
    state.velocity = settings().lift;
    ensureLoop();
    updateHud();
  }

  function ensureLoop() {
    state.running = true;
    state.last = performance.now();
    if (!state.raf) state.raf = requestAnimationFrame(loop);
  }

  function crash() {
    const s = settings();
    state.dying = true;
    state.deathAt = performance.now();
    state.velocity = -0.25;
    state.shake = 14;
    burst(s.birdX + 1.5, state.birdY, 16, data().FEATHER_CHARS || ["*"], COLORS.bird, 1.3);
    updateHud();
  }

  function gameOver() {
    state.running = false;
    state.dying = false;
    state.over = true;
    state.overAt = performance.now();
    if (state.score > state.best) {
      state.best = state.score;
      state.newBest = state.score > 0;
      saveBest(state.best);
    }
    updateHud();
    sounds.goodbye();
    draw();
  }

  function addScore(points, label, x, y, color) {
    state.score += points;
    floatText(label, x, y, color);
    const list = stages();
    const next = state.stage + 1;
    if (next < list.length && state.score >= list[next].score) {
      state.stage = next;
      state.banner = BANNER_FRAMES;
      sounds.stage();
      burst(state.cols / 2, state.rows / 2 - 2, 26, ["*", "+", "§", "."], COLORS.stamp, 2.2);
    }
    updateHud();
  }

  /** Zellen, die der Kolibri gerade belegt – dieselben, die gezeichnet werden. */
  function birdCells() {
    const s = settings();
    const hitbox = data().HITBOX || [[0, 1], [1, 1], [2, 1], [3, 1]];
    const baseY = Math.round(state.birdY) - 1;
    return hitbox.map(([dx, dy]) => [s.birdX + dx, baseY + dy]);
  }

  function pipeHits(pipe, x, y) {
    const s = settings();
    const left = Math.round(pipe.x);
    if (x < left || x >= left + s.pipeWidth) return false;
    const top = Math.round(pipe.top);
    return y < top || y >= top + pipe.gap;
  }

  function stepParticles() {
    for (const p of state.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.life -= 1;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const f of state.floaters) {
      f.y -= 0.05;
      f.life -= 1;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);
    if (state.shake > 0) state.shake -= 1;
    if (state.banner > 0) state.banner -= 1;
  }

  function step() {
    const s = settings();
    const current = stage();
    state.frame += 1;
    state.flapFrame += 1;
    stepParticles();

    // Hintergrund lebt immer, auch vor dem Start.
    for (const cloud of state.clouds) {
      cloud.x -= cloud.speed;
      if (cloud.x < -1) {
        cloud.x = state.cols + 1;
        cloud.y = Math.floor(Math.random() * (state.rows * 0.4)) + 1;
      }
    }

    if (!state.started) {
      // Schaukeln am Start, damit der Vogel lebendig wirkt.
      state.birdY = Math.floor(state.rows / 2) + Math.sin(state.frame / 14) * 1.2;
      state.skylineShift += 0.04;
      return;
    }

    if (state.dying) {
      // Sanfter Absturz statt eingefrorenem Vogel.
      state.velocity = Math.min(1.1, state.velocity + s.gravity * 0.65);
      state.birdY = clamp(state.birdY + state.velocity, 1, state.rows - s.ground - 2);
      return;
    }

    state.velocity += s.gravity;
    state.birdY += state.velocity;
    // Die Decke bremst, sie tötet nicht. Die Rohre reichen ohnehin bis oben.
    if (state.birdY < 1) {
      state.birdY = 1;
      state.velocity = Math.max(0, state.velocity);
    }

    state.groundShift += current.speed;
    state.skylineShift += current.speed * 0.25;

    for (const pipe of state.pipes) {
      pipe.x -= current.speed;
      if (pipe.wobble) {
        const max = state.rows - s.ground - pipe.gap - 2;
        pipe.top = clamp(pipe.baseTop + Math.sin(pipe.phase + state.frame * 0.03) * pipe.wobble, 2, max);
      }
      if (!pipe.scored && pipe.x + s.pipeWidth < s.birdX) {
        pipe.scored = true;
        sounds.score();
        addScore(1, "+1", s.birdX + 1, state.birdY - 2, COLORS.pipeCap);
      }
    }
    for (const stamp of state.stamps) stamp.x -= current.speed;
    state.pipes = state.pipes.filter((pipe) => pipe.x > -s.pipeWidth - 2);
    state.stamps = state.stamps.filter((stamp) => stamp.x > -2 && !stamp.taken);
    const lastPipe = state.pipes[state.pipes.length - 1];
    if (!lastPipe || lastPipe.x < state.cols - s.pipeEvery) spawnPipe(state.cols + 2);

    const cells = birdCells();

    // Stempel einsammeln: großzügig, eine Zelle Spielraum.
    for (const stamp of state.stamps) {
      const sx = Math.round(stamp.x);
      if (cells.some(([x, y]) => Math.abs(x - sx) <= 1 && Math.abs(y - stamp.y) <= 1)) {
        stamp.taken = true;
        state.stampsTaken += 1;
        sounds.stamp();
        burst(sx, stamp.y, 10, ["*", "+", "."], COLORS.stamp);
        addScore(1, "+§", sx, stamp.y - 1, COLORS.stamp);
      }
    }

    // Kollision: Boden oder Rohr. Statt sofort zu sterben, stürzt der
    // Kolibri kurz ab, dann kommt die Auswertung.
    const floor = state.rows - s.ground;
    const hit = cells.some(([x, y]) => y >= floor || state.pipes.some((pipe) => pipeHits(pipe, x, y)));
    if (hit) crash();
  }

  /* ----------------------------------------------------------------------
     Zeichnen – alles mit ASCII-Zeichen
     ---------------------------------------------------------------------- */

  function draw() {
    const ctx = state.ctx;
    if (!ctx) return;
    const cell = state.cell;
    const s = settings();
    const cols = state.cols;
    const rows = state.rows;
    const width = cols * cell;
    const height = rows * cell;

    ctx.save();
    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(0, 0, width, height);
    if (state.shake > 0) {
      const amount = (state.shake / 14) * cell * 0.45;
      ctx.translate((Math.random() * 2 - 1) * amount, (Math.random() * 2 - 1) * amount);
    }

    ctx.font = `700 ${Math.floor(cell * 1.05)}px "SF Mono", Menlo, Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const put = (char, x, y, color) => {
      ctx.fillStyle = color;
      ctx.fillText(char, x * cell + cell / 2, y * cell + cell / 2);
    };

    // Häuserzeile, langsamer als die Rohre (Parallaxe).
    const groundTop = rows - s.ground;
    const skyline = state.skyline;
    const offset = Math.floor(state.skylineShift);
    for (let x = 0; x < cols; x += 1) {
      const column = skyline[(x + offset) % skyline.length];
      if (!column || !column.height) continue;
      for (let h = 0; h < column.height; h += 1) {
        const y = groundTop - 1 - h;
        if (h === column.height - 1) put(column.top, x, y, COLORS.skyline);
        else put(column.window && h % 2 === 1 ? ":" : "|", x, y, column.window && h % 2 === 1 ? COLORS.skylineWindow : COLORS.skyline);
      }
    }

    // Wolken
    for (const cloud of state.clouds) put(cloud.char, Math.round(cloud.x), cloud.y, COLORS.cloud);

    // Stempel
    const stampChar = data().STAMP_CHAR || "§";
    const bob = Math.sin(state.frame / 9) * 0.25;
    for (const stamp of state.stamps) {
      put(stampChar, Math.round(stamp.x), stamp.y + bob, COLORS.stamp);
    }

    // Rohre: Aktenstapel mit Deckel am Rand der Lücke.
    const body = data().PIPE_BODY || ["#", "#", "#"];
    const cap = data().PIPE_CAP || "=";
    for (const pipe of state.pipes) {
      const left = Math.round(pipe.x);
      const top = Math.round(pipe.top);
      for (let dx = 0; dx < s.pipeWidth; dx += 1) {
        const x = left + dx;
        if (x < -1 || x > cols) continue;
        const char = body[dx] || "#";
        for (let y = 0; y < top; y += 1) put(y === top - 1 ? cap : char, x, y, y === top - 1 ? COLORS.pipeCap : COLORS.pipe);
        for (let y = top + pipe.gap; y < groundTop; y += 1) put(y === top + pipe.gap ? cap : char, x, y, y === top + pipe.gap ? COLORS.pipeCap : COLORS.pipe);
      }
    }

    // Boden, scrollt mit.
    const groundChar = data().GROUND_CHAR || "=";
    const shift = Math.floor(state.groundShift);
    for (let y = groundTop; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const dotted = y === rows - 1 && (x + shift) % 4 === 0;
        put(dotted ? "." : groundChar, x, y, dotted ? COLORS.groundDot : COLORS.ground);
      }
    }

    // Partikel
    for (const p of state.particles) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      put(p.char, p.x, p.y, p.color);
    }
    ctx.globalAlpha = 1;

    // Kolibri: nach einem Flügelschlag kurz Flügel oben.
    {
      const frames = [data().BIRD_UP, data().BIRD, data().BIRD_DOWN].map((b) => b || data().BIRD || ["(o >"]);
      const bird = state.dying
        ? frames[2]
        : state.started && state.flapFrame < 8
          ? frames[0]
          : frames[Math.floor(state.frame / 7) % 3];
      const baseY = Math.round(state.birdY) - 1;
      bird.forEach((line, index) => {
        for (let i = 0; i < line.length; i += 1) {
          const char = line[i];
          if (char === " ") continue;
          const shown = state.dying && char === "o" ? "x" : char;
          put(shown, s.birdX + i, baseY + index, index === 1 && i < 2 ? COLORS.birdHead : COLORS.bird);
        }
      });
    }

    // Schwebende Punkte
    ctx.font = `700 ${Math.floor(cell * 0.85)}px system-ui, sans-serif`;
    for (const f of state.floaters) {
      ctx.globalAlpha = clamp(f.life / 25, 0, 1);
      put(f.text, f.x, f.y, f.color);
    }
    ctx.globalAlpha = 1;

    // Großer Punktestand im Flug
    if (state.started && !state.over) {
      ctx.font = `700 ${Math.floor(cell * 2.2)}px Georgia, serif`;
      ctx.fillStyle = "rgba(63,77,68,.22)";
      ctx.fillText(String(state.score), width / 2, cell * 3);
    }

    // Stufenwechsel
    if (state.banner > 0 && !state.over) {
      const t = state.banner / BANNER_FRAMES;
      const alpha = t > 0.85 ? (1 - t) / 0.15 : Math.min(1, t / 0.25);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(23,32,27,.78)";
      ctx.fillRect(0, height / 2 - cell * 2.4, width, cell * 4.2);
      ctx.fillStyle = COLORS.stamp;
      ctx.font = `600 ${Math.floor(cell * 0.6)}px system-ui, sans-serif`;
      ctx.fillText(`STUFE ${state.stage + 1}`, width / 2, height / 2 - cell * 1.1);
      ctx.fillStyle = COLORS.text;
      ctx.font = `600 ${Math.floor(cell * 1.3)}px Georgia, serif`;
      ctx.fillText(stage().name, width / 2, height / 2 + cell * 0.5);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
    // restore() setzt auch die Textausrichtung zurück.
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Überlagerungen
    if (state.over) {
      ctx.fillStyle = "rgba(23,32,27,.62)";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = COLORS.text;
      ctx.font = `600 ${Math.floor(cell * 1.4)}px Georgia, serif`;
      ctx.fillText("Akte geschlossen", width / 2, height / 2 - cell * 3.2);
      ctx.font = `700 ${Math.floor(cell * 2.6)}px Georgia, serif`;
      ctx.fillText(String(state.score), width / 2, height / 2 - cell * 0.6);
      ctx.font = `500 ${Math.floor(cell * 0.7)}px system-ui, sans-serif`;
      const stamps = state.stampsTaken ? ` · ${state.stampsTaken} × §` : "";
      ctx.fillText(`${rankFor(state.score)} · Stufe ${state.stage + 1}${stamps}`, width / 2, height / 2 + cell * 1.4);
      if (state.newBest) {
        ctx.fillStyle = COLORS.stamp;
        ctx.font = `700 ${Math.floor(cell * 0.75)}px system-ui, sans-serif`;
        ctx.fillText("★ Neuer Rekord ★", width / 2, height / 2 + cell * 2.7);
      }
      ctx.fillStyle = COLORS.text;
      ctx.font = `${Math.floor(cell * 0.6)}px system-ui, sans-serif`;
      ctx.fillText(canRestart() ? "Leertaste oder Klick für einen neuen Flug" : "…", width / 2, height / 2 + cell * 4.2);
    } else if (state.dying) {
      // Gnadenfrist: langsam dunkler werden, der Vogel sinkt sanft.
      const fade = clamp((performance.now() - state.deathAt) / GRACE_MS, 0, 1);
      ctx.fillStyle = `rgba(23,32,27,${fade * 0.5})`;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = fade;
      ctx.fillStyle = COLORS.text;
      ctx.font = `600 ${Math.floor(cell * 1.2)}px Georgia, serif`;
      ctx.fillText("Autsch …", width / 2, height / 2);
      ctx.globalAlpha = 1;
    } else if (!state.started) {
      // Oberhalb des Kolibris, damit er sichtbar weiterschaukelt.
      const y = cell * 6;
      ctx.fillStyle = "rgba(247,243,232,.88)";
      ctx.fillRect(width * 0.22, y - cell * 2, width * 0.5, cell * 4);
      ctx.fillStyle = COLORS.birdHead;
      ctx.font = `600 ${Math.floor(cell * 0.9)}px system-ui, sans-serif`;
      ctx.fillText("Leertaste / Klick zum Start", width * 0.47, y - cell * 0.6);
      ctx.fillStyle = COLORS.ground;
      ctx.font = `${Math.floor(cell * 0.6)}px system-ui, sans-serif`;
      ctx.fillText("Aktenstapel meiden · § einsammeln · sechs Stufen bis zum Bescheid", width * 0.47, y + cell * 0.9);
    }
  }

  function loop(now) {
    state.raf = requestAnimationFrame(loop);
    // Außer Sicht ruht das Spiel; der Flug pausiert, statt blind weiterzulaufen.
    if (!state.visible || document.hidden) {
      state.last = now;
      state.acc = 0;
      if (state.dying) state.deathAt += 16;
      return;
    }
    if (!state.running) {
      state.last = now;
      if (state.over) draw(); // „…“ wird zu „Leertaste …“
      return;
    }
    if (state.dying && now - state.deathAt > GRACE_MS) {
      gameOver();
      return;
    }
    // Feste Schrittweite: auf 60, 120 oder 144 Hz gleich schnell.
    state.acc += Math.min(100, now - state.last);
    state.last = now;
    while (state.acc >= STEP_MS) {
      step();
      state.acc -= STEP_MS;
      if (!state.running) break;
    }
    draw();
  }

  /* ----------------------------------------------------------------------
     Eingabe
     ---------------------------------------------------------------------- */

  const TYPING = "input, textarea, select, button, a, [contenteditable], [contenteditable] *";

  function typingTarget(target) {
    return target instanceof Element && target.closest(TYPING) !== null;
  }

  function init() {
    const canvas = $("#flappyCanvas");
    if (!canvas) return;
    state.canvas = canvas;
    state.ctx = canvas.getContext("2d");
    state.best = readBest();
    fitCanvas();
    reset();
    // Bereitschaft: Hintergrund animiert, Spiel wartet auf die erste Eingabe.
    ensureLoop();
    updateHud();

    window.addEventListener("resize", fitCanvas);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        state.visible = entries.some((entry) => entry.isIntersecting);
      }).observe(canvas);
    }
    document.addEventListener("visibilitychange", () => {
      state.last = performance.now();
      state.acc = 0;
    });

    window.addEventListener("keydown", (event) => {
      if (event.key !== " " && event.key !== "ArrowUp" && event.key !== "Enter") return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      // Tippen in Feldern, Dialoge und Buttons bleiben unberührt.
      if (typingTarget(event.target) || document.querySelector("dialog[open]")) return;
      const box = canvas.getBoundingClientRect();
      const inView = box.top < window.innerHeight && box.bottom > 0;
      if (!inView && !document.body.classList.contains("is-flappy")) return;
      event.preventDefault();
      // Gehaltene Taste flattert nicht dauernd und überspringt keine Auswertung.
      if (event.repeat) return;
      flap();
    });

    canvas.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      flap();
    });

    $("#flappyStart").addEventListener("click", (event) => {
      // Fokus abgeben: Sonst löst die nächste Leertaste den Button erneut aus
      // und startet den Flug neu, statt zu flattern.
      event.currentTarget.blur();
      primeAudio();
      reset();
      startRun();
    });

    $("#flappyFocus").addEventListener("click", (event) => {
      event.currentTarget.blur();
      const on = !document.body.classList.contains("is-flappy");
      document.body.classList.toggle("is-flappy", on);
      $("#flappyFocus").setAttribute("aria-pressed", String(on));
      $("#flappyFocus span").textContent = on ? "Menü zeigen" : "Vollbild";
      setTimeout(fitCanvas, 60);
      if (on) $("#flappy").scrollIntoView({ block: "start", behavior: "instant" });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
