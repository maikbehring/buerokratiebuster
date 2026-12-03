/* BürokratieBuster – Amtsdeutsch-Duell
   Stream-Spiel: Kolibri erfindet eine Alltagssituation und bläht sie zu einem
   Behördenschachtelsatz auf. Gezeigt wird nur der Amtsbrief – die Lösung erst
   auf Knopfdruck.

   Klassisches Browser-Skript ohne Module: stellt window.BB_DUEL bereit. */

(function () {
  "use strict";

  var SYSTEM = [
    "Du bist ein überarbeiteter, humorloser Sachbearbeiter in einem deutschen Amt.",
    "Erfinde für ein Ratespiel EINE alltägliche, harmlose Situation und formuliere sie anschließend als extrem aufgeblasenen Amtsdeutsch-Satz.",
    "Antworte AUSSCHLIESSLICH in genau diesem Format, ohne Einleitung und ohne weitere Zeilen:",
    "EINFACH: <die Situation in einem kurzen, einfachen Satz, höchstens 12 Wörter>",
    "AMT: <dieselbe Situation als ein einziger absurder Behördenschachtelsatz, 30 bis 55 Wörter>",
    "Regeln für den Amtssatz:",
    "- Genau EIN Satz, grammatisch korrekt.",
    "- Nominalstil, Amtsfloskeln, Bezugnahmen, Passiv („erfolgt die Kenntnisnahme“, „wird hiermit darauf hingewiesen“).",
    "- Erfinde keine Beträge, Fristen oder Paragrafen; es geht nicht um Recht, nur um Sprache.",
    "- Der Amtssatz muss sich so verhalten, dass man den einfachen Satz dahinter erraten kann.",
    "- Keine Erklärung, kein Kommentar, keine Anführungszeichen um den ganzen Text.",
  ].join("\n");

  if (typeof window !== "undefined") {
    window.BB_DUEL = { SYSTEM: SYSTEM };
  }
})();
