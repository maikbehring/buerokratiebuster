/* BürokratieBuster – Flappy Kolibri
   Ein Kolibri aus ASCII-Zeichen fliegt durch Behördengänge.

   Klassisches Browser-Skript ohne Module: stellt window.BB_FLAPPY bereit. */

(function () {
  "use strict";

  // Der Kolibri, 3 Zeilen hoch. Schnabel zeigt nach rechts.
  var BIRD = [
    " /\\ ",
    "(o >",
    " \\/ ",
  ];

  // Flügelvarianten für die Animation.
  var BIRD_UP = [
    "\\/\\ ",
    "(o >",
    " /  ",
  ];

  var BIRD_DOWN = [
    " /\\ ",
    "(o >",
    "\\/  ",
  ];

  // Trefferfläche relativ zur linken oberen Ecke des Sprites: genau die
  // Zeichen, die in allen drei Flügelstellungen sichtbar sind, plus Körper.
  var HITBOX = [
    [1, 0], [2, 0],
    [0, 1], [1, 1], [2, 1], [3, 1],
    [1, 2], [2, 2],
  ];

  var SETTINGS = {
    cols: 62,
    rows: 28,
    cell: 14,
    gravity: 0.055,
    lift: -0.62,
    pipeEvery: 26,     // Zellen zwischen zwei Rohren
    pipeWidth: 3,
    ground: 2,
    birdX: 6,
  };

  // Je weiter der Flug, desto strenger das Amt. Ab `score` gilt die Stufe.
  // wobble: Wie weit die Lücke auf und ab wandert (Zeilen).
  var STAGES = [
    { score: 0,  name: "Antrag",          speed: 0.30, gap: 10, wobble: 0 },
    { score: 5,  name: "Eingangsstempel", speed: 0.34, gap: 9,  wobble: 0 },
    { score: 12, name: "Sachbearbeitung", speed: 0.38, gap: 9,  wobble: 1.2 },
    { score: 20, name: "Rückfrage",       speed: 0.41, gap: 8,  wobble: 2 },
    { score: 30, name: "Widerspruch",     speed: 0.44, gap: 8,  wobble: 2.6 },
    { score: 45, name: "Bescheid",        speed: 0.48, gap: 7,  wobble: 3 },
  ];

  // Titel für die Auswertung, nach erreichten Punkten.
  var RANKS = [
    { score: 0,  title: "Antragsteller" },
    { score: 5,  title: "Praktikant im Bürgerbüro" },
    { score: 12, title: "Sachbearbeiter" },
    { score: 20, title: "Oberinspektor" },
    { score: 30, title: "Amtsrat" },
    { score: 45, title: "Behördenleitung" },
  ];

  var PIPE_BODY = ["[", "#", "]"];
  var PIPE_CAP = "=";
  var GROUND_CHAR = "=";
  var STAMP_CHAR = "§";
  var CLOUD_CHARS = ["~", "-", "."];
  var TRAIL_CHARS = [",", "'", "`", "."];
  var FEATHER_CHARS = ["~", ",", "'", "`", "*"];

  if (typeof window !== "undefined") {
    window.BB_FLAPPY = {
      BIRD: BIRD,
      BIRD_UP: BIRD_UP,
      BIRD_DOWN: BIRD_DOWN,
      HITBOX: HITBOX,
      SETTINGS: SETTINGS,
      STAGES: STAGES,
      RANKS: RANKS,
      PIPE_BODY: PIPE_BODY,
      PIPE_CAP: PIPE_CAP,
      GROUND_CHAR: GROUND_CHAR,
      STAMP_CHAR: STAMP_CHAR,
      CLOUD_CHARS: CLOUD_CHARS,
      TRAIL_CHARS: TRAIL_CHARS,
      FEATHER_CHARS: FEATHER_CHARS,
    };
  }
})();
