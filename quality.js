/* BürokratieBuster – Sprachdiagnostik
   Misst zwei Dinge, die sich automatisch prüfen lassen: Deutschsprachigkeit
   und Denkökonomie. Keine Qualitätsnote, kein Wahrheitsbeweis.

   Klassisches Browser-Skript ohne Module: stellt window.BB_QUALITY bereit und
   liefert dieselben Funktionen für die Tests in Node zurück. */

(function () {
  const STOPWORDS = new Set(
    (
      "der die das den dem des ein eine einen einem einer eines und oder aber sowie " +
      "in im an am auf aus bei mit nach von vor zu zum zur für über unter zwischen " +
      "ist sind war waren wird werden wurde wurden sein hat haben hatte hatten " +
      "sich nicht auch nur noch schon so wie wenn dass sie er es wir ihr ich du " +
      "man diese dieser dieses diesen diesem als da dort hier dann doch kann können " +
      "muss müssen soll sollen darf dürfen wäre würden damit weil obwohl während " +
      "the of and to in is are was were be been for on with that this it as by at " +
      "from or an not have has had will would can could should which their they"
    ).split(/\s+/),
  );

  // Funktionswörter, die die deutsche Wortstellung tragen. Ihre Dichte
  // markiert grammatisch deutsches Schreiben – und Behördendeutsch gleichermaßen.
  const FUNCTION_WORDS = new Set(
    "der die das den dem des ein eine einen einem einer eines zu von mit im in am auf aus bei ist sind wird werden nicht auch sich".split(" "),
  );

  const AMTS_RE =
    /\b(hiermit|diesbezüglich|vorbehaltlich|sofern|gemäß|hinsichtlich|antragsgemäß|in kenntnis|zur verfügung|die betreffende|unter vorbehalt|im rahmen|auf grundlage)\b/gi;

  const ANGLICISMS = [
    "therefore", "however", "additionally", "furthermore", "the service", "the applicant",
    "please", "kindly", "should be", "it is", "the decision", "i will", "dear", "regards",
  ];

  const NEGATIONS = /\b(nicht|kein|keine|keinen|keinem|keiner|keines|ohne|nie|niemals|nichts)\b/gi;

  function modelNames() {
    const models = (typeof window !== "undefined" && window.BB && window.BB.models) || [];
    return Object.fromEntries(models.map((model) => [model.id, model.name]));
  }

  function ascii(value) {
    return String(value ?? "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ß/g, "ss")
      .replace(/\s+/g, " ")
      .trim();
  }

  function splitWords(text) {
    return String(text ?? "").match(/[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß'’\-]*/g) || [];
  }

  function splitSentences(text) {
    const parts = String(text ?? "").replace(/\s+/g, " ").match(/[^.!?]+[.!?]+/g);
    return (parts || []).map((part) => part.trim()).filter(Boolean);
  }

  function distinctRatio(words) {
    const content = words
      .map((word) => ascii(word))
      .filter((word) => word.length > 3 && !STOPWORDS.has(word));
    if (!content.length) return 0;
    return new Set(content).size / content.length;
  }

  function percentile(values, value) {
    if (!values.length) return 50;
    const below = values.filter((item) => item < value).length;
    return Math.round((below / values.length) * 100);
  }

  function label(score) {
    if (score >= 80) return "sehr deutsch";
    if (score >= 60) return "deutsch";
    if (score >= 40) return "gemischt";
    if (score >= 20) return "fremdsprachlich geprägt";
    return "kaum deutsch";
  }

  function amtsIndex(text) {
    const words = splitWords(text);
    if (!words.length) return 0;
    const nominal = words.filter((word) => /(ung|heit|keit|schaft|tion|ierung|ität)$/i.test(word)).length;
    const phrases = (String(text).match(AMTS_RE) || []).length;
    return ((nominal + phrases) / words.length) * 100;
  }

  /**
   * Erwartet die Antworten der eigenen Läufe: [{modelId, text}].
   * Der Deutsch-Index setzt die Dichte deutscher Funktionswörter in ein
   * absolutes Verhältnis: Deutsch trägt rund 18–25 %, Englisch unter 10 %.
   * Die Denkökonomie ist relativ – sie vergleicht die Läufe derselben Aufgabe.
   */
  function diagnose(runs) {
    const items = (runs || [])
      .filter((run) => run && run.text && String(run.text).trim())
      .map((run) => {
        const text = String(run.text);
        const words = splitWords(text);
        const sentences = splitSentences(text);
        const lower = ascii(text);
        const functionWords = words.filter((word) => FUNCTION_WORDS.has(ascii(word))).length;
        const anglicisms = ANGLICISMS.filter((term) => lower.includes(term)).length;
        const negation = (text.match(/\b(nicht|kein|keine|keinen|ohne|nichts)\b/gi) || []).length;
        return {
          modelId: run.modelId,
          words: words.length,
          sentences: sentences.length,
          asl: sentences.length ? words.length / sentences.length : 0,
          distinct: distinctRatio(words),
          functionDensity: words.length ? functionWords / words.length : 0,
          anglicisms,
          denseSentence: sentences.filter((sentence) => splitWords(sentence).length > 30 && NEGATIONS.test(sentence)).length,
          amts: amtsIndex(text),
          negation,
        };
      });

    if (!items.length) return { items, blind: [], error: "Keine Antworten zum Prüfen." };
    if (items.length === 1) {
      return {
        items,
        blind: [],
        note: "Mit nur einer Antwort gibt es keine Verteilung. Die Werte lassen sich lesen, aber nicht vergleichen.",
      };
    }

    // 1) Deutsch-Index: höherer Anteil deutscher Funktionswörter, weniger
    //    Anglizismen und ein reicherer (nicht wiederholender) Wortschatz.
    const distinctValues = items.map((item) => item.distinct);
    items.forEach((item) => {
      const funcScore = Math.max(0, Math.min(100, ((item.functionDensity - 0.08) / 0.14) * 100));
      const vocabScore = percentile(distinctValues, item.distinct);
      const english = Math.min(1, item.anglicisms / 3);
      item.german = Math.round(Math.max(0, funcScore * 0.8 + vocabScore * 0.2 - english * 40));
      item.germanLabel = label(item.german);
    });

    // 2) Kürzeres Denken: weniger Sätze für dieselbe Wortzahl und weniger
    //    verschachtelte Verneinungssätze.
    items.forEach((item) => {
      const economy =
        (percentile(items.map((other) => other.asl), item.asl) - 50) * -0.9 +
        (percentile(items.map((other) => other.denseSentence), item.denseSentence) - 50) * -1.1;
      item.kurz = Math.round(Math.max(-100, Math.min(100, economy)));
      item.kurzLabel = item.kurz > 20 ? "kürzer gedacht" : item.kurz < -20 ? "länger gedacht" : "unklar";
    });

    // 3) Namenstest: nennt eine Antwort ein anderes Modell beim Namen, ist
    //    diese Antwort nicht blind zu bewerten.
    const names = modelNames();
    const blind = items.map((item) => {
      let name = "";
      try {
        if (typeof document === "undefined") return { modelId: item.modelId, identifiable: false, name };
        const node = document.querySelector(`.arena-card[data-model="${item.modelId}"] [data-response]`);
        const text = node ? node.textContent || "" : "";
        for (const other of items) {
          if (other.modelId === item.modelId) continue;
          const hit = names[other.modelId];
          if (hit && ascii(text).includes(ascii(hit))) {
            name = hit;
            break;
          }
        }
      } catch {
        name = "";
      }
      return { modelId: item.modelId, identifiable: Boolean(name), name };
    });

    return { items, blind, note: "Sprachdiagnostik misst Form, keine Richtigkeit. Sie ersetzt kein menschliches Urteil." };
  }

  const api = { diagnose, amtsIndex, ascii, splitWords, splitSentences };
  if (typeof window !== "undefined") window.BB_QUALITY = api;
  return api;
})();
