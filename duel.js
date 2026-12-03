/* BürokratieBuster – Amtsdeutsch-Duell
   Spiel für den Stream: Der Chat ruft eine Alltagssituation, das Modell macht
   daraus einen maximal aufgeblasenen Behördentext. Die Zuschauer raten, was
   eigentlich gemeint war.

   Klassisches Browser-Skript ohne Module: stellt window.BB_DUEL bereit. */

(function () {
  "use strict";

  // Startkarten für den Chat. Jede Karte hat die einfache Version und die
  // Pointe, die es zu raten gilt.
  var PROMPTS = [
    { id: "termin", plain: "Ich komme morgen zu spät.", punch: "Wer zu spät kommt, hat Pech." },
    { id: "formular", plain: "Bitte füllen Sie das Formular aus.", punch: "Ohne Papier kein Antrag." },
    { id: "urlaub", plain: "Ich mache zwei Wochen Urlaub.", punch: "Zwei Wochen bin ich weg." },
    { id: "krank", plain: "Ich war gestern krank.", punch: "Ich war gestern nicht da, weil ich krank war." },
    { id: "huendchen", plain: "Mein Hund braucht einen Ausweis.", punch: "Der Hund braucht Papiere." },
    { id: "kopfhoerer", plain: "Ich habe Kopfhörer verloren.", punch: "Kopfhörer weg, Ersatz nötig." },
    { id: "kassenbon", plain: "Ich brauche eine Quittung.", punch: "Ich will den Beleg." },
    { id: "umzug", plain: "Ich ziehe nächsten Monat um.", punch: "Neue Wohnung, neues Amt." },
    { id: "laeuft", plain: "Das dauert länger als gedacht.", punch: "Es dauert." },
    { id: "keine_zeit", plain: "Ich schaffe das heute nicht mehr.", punch: "Heute nicht mehr." }
  ];

  var SYSTEM = [
    "Du bist der dümmste, aber fleißigste Sachbearbeiter Deutschlands in einem vollkommen überlasteten Amt.",
    "Deine Aufgabe: Nimm den Satz des Bürgers und gib ihn als eine einzige, maximal aufgeblasene Amtsdeutsch-Schachtel wieder.",
    "Regeln:",
    "- Antworte mit genau EINEM Satz, höchstens 60 Wörter.",
    "- Einfacher Inhalt, abstrakte Sprache: Nominalstil, Amtsfloskeln, Bezugnahmen, Passivkonstruktionen.",
    "- Erfinde keine zusätzlichen Fakten (keine Fristen, keine Beträge, keine Paragrafen).",
    "- Der Satz muss grammatisch korrekt und absurd feierlich klingen.",
    "- Gib nur den Satz zurück, ohne Anführungszeichen und ohne Erklärung."
  ].join("\n");

  if (typeof window !== "undefined") {
    window.BB_DUEL = { PROMPTS: PROMPTS, SYSTEM: SYSTEM };
  }
})();
