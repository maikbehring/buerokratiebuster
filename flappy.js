/* BürokratieBuster – Flappy Kolibri
   Flappy Bird, aber der Vogel besteht aus ASCII-Zeichen.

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

  var SETTINGS = {
    cols: 62,
    rows: 28,
    cell: 14,
    gravity: 0.055,
    lift: -0.62,
    pipeEvery: 44,     // Zellen zwischen zwei Rohren
    gap: 8,            // Höhe der Lücke
    pipeWidth: 2,
    ground: 2,
    speed: 0.34,       // Zellen pro Frame
  };

  var PIPE_CHAR = "#";
  var GROUND_CHAR = "=";
  var CLOUD_CHARS = ["~", "-", "."];

  if (typeof window !== "undefined") {
    window.BB_FLAPPY = {
      BIRD: BIRD,
      BIRD_UP: BIRD_UP,
      BIRD_DOWN: BIRD_DOWN,
      SETTINGS: SETTINGS,
      PIPE_CHAR: PIPE_CHAR,
      GROUND_CHAR: GROUND_CHAR,
      CLOUD_CHARS: CLOUD_CHARS,
    };
  }
})();
