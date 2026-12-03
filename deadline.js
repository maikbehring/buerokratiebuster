/* BürokratieBuster – Fristenrechner nach §§ 187, 188, 193 BGB.
   Keine Rechtsberatung. Feiertage nach Bundesland, ohne lokale Sonderfälle. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BB_DEADLINE = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const STATES = [
    { code: "DE", name: "Nur bundesweite Feiertage" },
    { code: "BW", name: "Baden-Württemberg" },
    { code: "BY", name: "Bayern" },
    { code: "BE", name: "Berlin" },
    { code: "BB", name: "Brandenburg" },
    { code: "HB", name: "Bremen" },
    { code: "HH", name: "Hamburg" },
    { code: "HE", name: "Hessen" },
    { code: "MV", name: "Mecklenburg-Vorpommern" },
    { code: "NI", name: "Niedersachsen" },
    { code: "NW", name: "Nordrhein-Westfalen" },
    { code: "RP", name: "Rheinland-Pfalz" },
    { code: "SL", name: "Saarland" },
    { code: "SN", name: "Sachsen" },
    { code: "ST", name: "Sachsen-Anhalt" },
    { code: "SH", name: "Schleswig-Holstein" },
    { code: "TH", name: "Thüringen" },
  ];

  const pad = (value) => String(value).padStart(2, "0");
  const iso = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

  function addDays(date, days) {
    const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    next.setDate(next.getDate() + days);
    return next;
  }

  function addMonths(date, months) {
    const target = new Date(date.getFullYear(), date.getMonth(), 1);
    target.setMonth(target.getMonth() + months);
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(date.getDate(), lastDay));
    return target;
  }

  /** Ostersonntag nach Meeus/Jones/Butcher. */
  function easterSunday(year) {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(year, month - 1, day);
  }

  /** Buß- und Bettag: der Mittwoch vor dem 23. November. */
  function bussUndBettag(year) {
    let day = new Date(year, 10, 23);
    do {
      day = addDays(day, -1);
    } while (day.getDay() !== 3);
    return day;
  }

  /** Feiertage eines Jahres als Map ISO -> Name. */
  function holidayMap(year, state) {
    const map = new Map();
    const add = (date, name) => map.set(iso(date), name);
    const fixed = (month, day, name) => add(new Date(year, month - 1, day), name);
    const relative = (offset, name) => add(addDays(easter, offset), name);
    const easter = easterSunday(year);

    fixed(1, 1, "Neujahr");
    relative(-2, "Karfreitag");
    relative(1, "Ostermontag");
    fixed(5, 1, "Tag der Arbeit");
    relative(39, "Christi Himmelfahrt");
    relative(50, "Pfingstmontag");
    fixed(10, 3, "Tag der Deutschen Einheit");
    fixed(12, 25, "1. Weihnachtstag");
    fixed(12, 26, "2. Weihnachtstag");
    // Einmalig bundesweit: 500 Jahre Reformation.
    if (year === 2017) fixed(10, 31, "Reformationstag");

    switch (state) {
      case "BW":
        fixed(1, 6, "Heilige Drei Könige");
        relative(60, "Fronleichnam");
        fixed(11, 1, "Allerheiligen");
        break;
      case "BY":
        fixed(1, 6, "Heilige Drei Könige");
        relative(60, "Fronleichnam");
        fixed(11, 1, "Allerheiligen");
        break;
      case "BE":
        if (year >= 2019) fixed(3, 8, "Internationaler Frauentag");
        // Einmalig: 75. und 80. Jahrestag des Kriegsendes.
        if (year === 2020 || year === 2025) fixed(5, 8, "Tag der Befreiung");
        break;
      case "BB":
        relative(0, "Ostersonntag");
        relative(49, "Pfingstsonntag");
        fixed(10, 31, "Reformationstag");
        break;
      case "HB":
      case "HH":
      case "NI":
      case "SH":
        if (year >= 2018) fixed(10, 31, "Reformationstag");
        break;
      case "HE":
        relative(60, "Fronleichnam");
        break;
      case "MV":
        if (year >= 2023) fixed(3, 8, "Internationaler Frauentag");
        fixed(10, 31, "Reformationstag");
        break;
      case "NW":
      case "RP":
        relative(60, "Fronleichnam");
        fixed(11, 1, "Allerheiligen");
        break;
      case "SL":
        relative(60, "Fronleichnam");
        fixed(8, 15, "Mariä Himmelfahrt");
        fixed(11, 1, "Allerheiligen");
        break;
      case "SN":
        fixed(10, 31, "Reformationstag");
        add(bussUndBettag(year), "Buß- und Bettag");
        break;
      case "ST":
        fixed(1, 6, "Heilige Drei Könige");
        fixed(10, 31, "Reformationstag");
        break;
      case "TH":
        if (year >= 2019) fixed(9, 20, "Weltkindertag");
        fixed(10, 31, "Reformationstag");
        break;
      default:
        break;
    }
    return map;
  }

  function parseDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
    if (!match) return null;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    if (
      date.getFullYear() !== Number(match[1]) ||
      date.getMonth() !== Number(match[2]) - 1 ||
      date.getDate() !== Number(match[3])
    ) {
      return null;
    }
    return date;
  }

  /** Bekanntgabefiktion seit 1.1.2025: vierter Tag nach Aufgabe zur Post. */
  const POSTAL_DAYS = 4;

  /**
   * Berechnet das Fristende.
   * - Mit `postal` ist `date` der Tag der Aufgabe zur Post. Der Bescheid gilt
   *   am vierten Tag danach als bekanntgegeben (§ 41 Abs. 2 VwVfG,
   *   § 37 Abs. 2 SGB X, § 122 Abs. 2 AO, je in der Fassung seit 1.1.2025).
   *   Dieser Tag wird nicht verschoben, auch nicht am Wochenende: Ob er sich
   *   verschiebt, beurteilen die Gerichte je nach Rechtsgebiet verschieden.
   *   Ohne Verschiebung ist das Ergebnis die vorsichtigere Frist.
   * - Der Bekanntgabetag zählt nicht (§ 187 Abs. 1 BGB).
   * - Monate/Jahre enden am entsprechenden Tag (§ 188 Abs. 2 BGB), notfalls am Monatsletzten.
   * - Samstag, Sonntag und Feiertage verschieben das Ende (§ 193 BGB).
   */
  function calculateDeadline({ date, count = 1, unit = "months", state = "NW", postal = false } = {}) {
    const given = parseDate(date);
    if (!given) throw new Error("Bitte ein gültiges Datum angeben.");
    const event = postal ? addDays(given, POSTAL_DAYS) : given;
    const amount = Number(count);
    if (!Number.isInteger(amount) || amount < 1 || amount > 120) {
      throw new Error("Die Frist muss zwischen 1 und 120 liegen.");
    }

    let rawEnd;
    if (unit === "days") rawEnd = addDays(event, amount);
    else if (unit === "weeks") rawEnd = addDays(event, 7 * amount);
    else if (unit === "months") rawEnd = addMonths(event, amount);
    else if (unit === "years") rawEnd = addMonths(event, 12 * amount);
    else throw new Error("Unbekannte Fristeinheit.");

    const holidays = new Map();
    for (const year of [rawEnd.getFullYear(), rawEnd.getFullYear() + 1]) {
      for (const [key, name] of holidayMap(year, state)) holidays.set(key, name);
    }

    // Ein Tag verschiebt das Ende, wenn er Feiertag, Samstag oder Sonntag ist.
    // Der Feiertag geht vor: Fällt Neujahr auf einen Samstag, wird es als
    // Neujahr benannt. `reason` beschreibt nur das ursprüngliche Ende, nicht
    // den letzten übersprungenen Tag.
    const blocker = (day) => {
      const key = iso(day);
      if (holidays.has(key)) return holidays.get(key);
      if (day.getDay() === 6) return "Samstag";
      if (day.getDay() === 0) return "Sonntag";
      return "";
    };
    const reason = blocker(rawEnd);
    let end = new Date(rawEnd);
    for (let step = 0; step < 14 && blocker(end); step += 1) end = addDays(end, 1);

    return {
      posted: postal ? iso(given) : null,
      event: iso(event),
      start: iso(addDays(event, 1)),
      rawEnd: iso(rawEnd),
      end: iso(end),
      shifted: iso(rawEnd) !== iso(end),
      reason,
      holiday: holidays.get(iso(rawEnd)) || null,
    };
  }

  return {
    STATES,
    calculateDeadline,
    holidays: (year, state) => Object.fromEntries(holidayMap(year, state)),
    easterSunday: (year) => iso(easterSunday(year)),
  };
});
