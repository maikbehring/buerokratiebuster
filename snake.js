/* BürokratieBuster – Amts-Schlange
   Snake für den Stream: Die Schlange frisst Anträge und wächst mit jedem
   Formular. Rein zum Spaß, ohne Messwert.

   Klassisches Browser-Skript ohne Module: stellt window.BB_SNAKE bereit. */

(function () {
  "use strict";

  var SETTINGS = {
    cols: 24,
    rows: 16,
    startLength: 4,
    baseSpeed: 170,   // Millisekunden je Schritt
    minSpeed: 70,
    speedStep: 6,     // Beschleunigung je gefressenem Antrag
    docsPerLevel: 4,  // so viele Anträge pro Stufe
  };

  var DOC_LABELS = [
    "Antrag", "Formular", "Vermerk", "Bescheid", "Anlage",
    "Nachweis", "Gutachten", "Stempel", "Akte", "Widerspruch",
  ];

  if (typeof window !== "undefined") {
    window.BB_SNAKE = { SETTINGS: SETTINGS, DOC_LABELS: DOC_LABELS };
  }
})();
