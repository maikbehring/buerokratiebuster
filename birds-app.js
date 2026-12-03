/* BürokratieBuster – Kolibri oder nicht?: Frontend
   Ein Bild, zwei Knöpfe, sofort Ergebnis. Zähler läuft mit. */

(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

  const state = {
    pool: [],
    current: null,
    answered: false,
    right: 0,
    total: 0,
  };

  function shuffle(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function restartPool() {
    const birds = (window.BB_BIRD && window.BB_BIRD.BIRDS) || [];
    // Pro Runde jede Art einmal – erst alle durch, dann neu mischen.
    state.pool = shuffle(birds);
  }

  function nextRound() {
    if (!state.pool.length) restartPool();
    if (!state.pool.length) {
      setHint("Keine Vogelbilder hinterlegt.");
      return;
    }
    state.current = state.pool.pop();
    state.answered = false;

    const image = $("#birdImage");
    if (!image) return;
    image.src = state.current.src;
    image.alt = "Vogelfoto – Handelt es sich um einen Kolibri?";
    const stage = {
      result: $("#birdResult"),
      reveal: $("#birdReveal"),
      buttons: $("#birdButtons"),
      round: $("#birdRound"),
    };
    if (!stage.result || !stage.reveal || !stage.buttons) return;
    stage.result.hidden = true;
    image.classList.remove("is-revealed");
    stage.reveal.hidden = true;
    stage.buttons.hidden = false;
    if (stage.round) stage.round.textContent = `Runde ${state.total + 1}`;
    setHint("Kolibri oder nicht? Tippen Sie auf einen der beiden Knöpfe.");
  }

  function answer(guessHummingbird) {
    if (!state.current || state.answered) return;
    const bird = state.current;
    const truth = bird.isHummingbird;
    state.answered = true;
    state.total += 1;
    if (guessHummingbird === truth) state.right += 1;

    const correct = guessHummingbird === truth;
    const el = {
      buttons: $("#birdButtons"),
      result: $("#birdResult"),
      image: $("#birdImage"),
      title: $("#birdResultTitle"),
      name: $("#birdResultName"),
      note: $("#birdResultNote"),
      reveal: $("#birdReveal"),
      score: $("#birdScore"),
    };
    if (el.buttons) el.buttons.hidden = true;
    if (el.result) {
      el.result.hidden = false;
      el.result.className = `bird-result ${correct ? "is-ok" : "is-fail"}`;
    }
    if (el.image) el.image.classList.add("is-revealed");
    if (el.title) el.title.textContent = correct ? "Richtig!" : "Leider nein.";
    if (el.name) el.name.textContent = `${bird.name}${bird.latin ? ` · ${bird.latin}` : ""}`;
    if (el.note) {
      if (truth) el.note.textContent = "Das ist ein Kolibri.";
      else if (bird.kind === "animal") el.note.textContent = bird.funny || "Kein Kolibri – und kein Vogel.";
      else el.note.textContent = "Das ist kein Kolibri.";
    }
    if (el.reveal) el.reveal.hidden = false;
    if (el.score) el.score.textContent = `${state.right} von ${state.total} richtig`;
    setHint(correct ? "Richtig geraten. Weiter geht's." : "Diesmal daneben – die nächste Runde wartet.");
  }

  /**
   * Fokusmodus für den Stream: Kopfzeile und Hinweise ausblenden, damit das
   * Bild und die Knöpfe den Bildschirm füllen. F oder der Knopf schaltet um.
   */
  function toggleFocus(force) {
    const on = typeof force === "boolean" ? force : !document.body.classList.contains("is-focus");
    document.body.classList.toggle("is-focus", on);
    const button = $("#birdFocus");
    if (button) {
      button.setAttribute("aria-pressed", String(on));
      button.querySelector("span").textContent = on ? "Menü zeigen" : "Vollbild";
    }
    if (on) {
      $("#vogel").scrollIntoView({ block: "start", behavior: "instant" });
      document.querySelector(".vogel").style.paddingTop = "0";
    } else {
      document.querySelector(".vogel").style.paddingTop = "";
    }
  }

  function setHint(text) {
    const el = $("#birdHint");
    if (el) el.textContent = text;
  }

  function init() {
    if (!$("#vogel") || !$("#birdImage") || !$("#birdButtons")) return;

    const birds = (window.BB_BIRD && window.BB_BIRD.BIRDS) || [];
    if (!birds.length) {
      $("#birdStage").innerHTML = `<p class="bird-empty">Die Vogelbilder fehlen noch. Bitte später erneut laden.</p>`;
      return;
    }

    $("#birdButtons").addEventListener("click", (event) => {
      const button = event.target.closest("[data-bird-answer]");
      if (!button) return;
      answer(button.dataset.birdAnswer === "ja");
    });
    $("#birdReveal").addEventListener("click", nextRound);

    $("#birdFocus").addEventListener("click", () => toggleFocus());
    window.addEventListener("keydown", (event) => {
      const target = event.target;
      if (target && typeof target.matches === "function" && target.matches("input, textarea, select")) return;
      if (event.key === "f" || event.key === "F") {
        const box = document.querySelector("#vogel").getBoundingClientRect();
        const inView = box.top < window.innerHeight && box.bottom > 0;
        if (!inView && !document.body.classList.contains("is-focus")) return;
        event.preventDefault();
        toggleFocus();
      }
      if ((event.key === " " || event.key === "Enter") && state.answered) {
        event.preventDefault();
        nextRound();
        return;
      }
      if (event.key === "Escape" && document.body.classList.contains("is-focus")) {
        event.preventDefault();
        toggleFocus(false);
      }
    });

    // Beim Verlassen der Seite den Fokusmodus zurücksetzen.
    window.addEventListener("beforeunload", () => document.body.classList.remove("is-focus"));

    nextRound();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
