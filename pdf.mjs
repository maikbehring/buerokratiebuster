/**
 * BürokratieBuster – PDF-Text-Extraktion ohne Dependencies.
 *
 * Deckt ab, was in Behörden realistisch ankommt:
 *  - unkomprimierte und Flate-komprimierte Content-Streams,
 *  - klassische xref-Tabellen und PDF 1.5+ Objekt-Streams,
 *  - Seitenbäume mit Vererbung von /Resources und /MediaBox,
 *  - eingebettete Standard-Schriftarten (WinAnsi und MacRomanEncoding),
 *  - ToUnicode-CMaps als bevorzugte Quelle (Umlaute, Ligaturen, Unicode-Schriften).
 *
 * Nicht abgedeckt: verschlüsselte Dateien, Scans ohne Textebene und CID-Schriften
 * ohne ToUnicode-CMap. Genau das wird offen gemeldet, nicht geraten.
 */

import { inflateSync, inflateRawSync, constants as zlibConstants } from "node:zlib";

export const MAX_PAGES = 200;
export const MAX_CHARS = 400_000;

/**
 * Obergrenzen gegen präparierte Dateien (Dekompressionsbomben, riesige
 * Objektzahlen). Echte Bescheide liegen um Größenordnungen darunter:
 * dekodiert werden nur Content-Streams, ToUnicode-CMaps und Objekt-Streams,
 * keine Bilder.
 */
export const MAX_STREAM_BYTES = 16 * 1024 * 1024;
export const MAX_DECODED_BYTES = 64 * 1024 * 1024;
const MAX_FILTERS = 4;
const MAX_OBJSTM_ENTRIES = 100_000;

const WHITESPACE = new Set([" ", "\t", "\n", "\r", "\f", "\u0000"]);
const DELIMITERS = new Set(["(", ")", "<", ">", "[", "]", "{", "}", "/", "%"]);

/* ------------------------------------------------------------------------
   Objektmodell
   ------------------------------------------------------------------------ */

class Ref {
  constructor(num, gen) {
    this.num = num;
    this.gen = gen;
  }
}

class Name {
  constructor(value) {
    this.value = value;
  }
}

class Op {
  constructor(value) {
    this.value = value;
  }
}

class PdfString {
  constructor(bytes) {
    this.bytes = bytes;
  }
}

export class PdfError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
    this.name = "PdfError";
  }
}

function latin1(buffer) {
  return buffer.toString("latin1");
}

function isDigit(code) {
  return code >= 0x30 && code <= 0x39;
}

function isAlpha(code) {
  return (code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a);
}

function isRegular(code) {
  const ch = String.fromCharCode(code);
  return code > 0x20 && !DELIMITERS.has(ch);
}

/* ------------------------------------------------------------------------
   Tokenizer (latin1-String, damit Byte- und Zeichenposition identisch sind)
   ------------------------------------------------------------------------ */

function parseName(source, pos) {
  let i = pos + 1;
  const bytes = [];
  while (i < source.length) {
    const ch = source[i];
    if (ch === "/" || WHITESPACE.has(ch) || DELIMITERS.has(ch)) break;
    if (ch === "#" && /^[0-9a-fA-F]{2}$/.test(source.slice(i + 1, i + 3))) {
      bytes.push(parseInt(source.slice(i + 1, i + 3), 16));
      i += 3;
      continue;
    }
    bytes.push(source.charCodeAt(i) & 0xff);
    i += 1;
  }
  return { value: new Name(Buffer.from(bytes).toString("latin1")), next: i };
}

function parseLiteralString(source, pos) {
  let i = pos + 1;
  let depth = 1;
  const bytes = [];
  while (i < source.length) {
    const ch = source[i];
    if (ch === "\\") {
      const next = source[i + 1];
      i += 2;
      if (next === undefined) break;
      if (next === "n") bytes.push(0x0a);
      else if (next === "r") bytes.push(0x0d);
      else if (next === "t") bytes.push(0x09);
      else if (next === "b") bytes.push(0x08);
      else if (next === "f") bytes.push(0x0c);
      else if (next === "(" || next === ")" || next === "\\") bytes.push(next.charCodeAt(0));
      else if (next === "\r") {
        if (source[i] === "\n") i += 1;
      } else if (next === "\n") {
        /* Zeilenfortsetzung */
      } else if (next >= "0" && next <= "7") {
        let octal = next;
        while (octal.length < 3 && source[i] >= "0" && source[i] <= "7") {
          octal += source[i];
          i += 1;
        }
        bytes.push(parseInt(octal, 8) & 0xff);
      } else {
        bytes.push(next.charCodeAt(0) & 0xff);
      }
      continue;
    }
    if (ch === "(") {
      depth += 1;
      bytes.push(0x28);
      i += 1;
      continue;
    }
    if (ch === ")") {
      depth -= 1;
      i += 1;
      if (depth === 0) break;
      bytes.push(0x29);
      continue;
    }
    bytes.push(source.charCodeAt(i) & 0xff);
    i += 1;
  }
  return { value: new PdfString(Buffer.from(bytes)), next: i };
}

function parseHexString(source, pos) {
  let i = pos + 1;
  let hex = "";
  while (i < source.length && source[i] !== ">") {
    if (/[0-9a-fA-F]/.test(source[i])) hex += source[i];
    i += 1;
  }
  if (hex.length % 2) hex += "0";
  return { value: new PdfString(Buffer.from(hex, "hex")), next: i + 1 };
}

function parseNumber(source, pos) {
  let i = pos;
  while (i < source.length && /[0-9+\-.eE]/.test(source[i])) i += 1;
  const raw = source.slice(pos, i);
  const value = Number(raw);
  if (Number.isFinite(value)) return { value, next: i, number: true };
  return { value: new Op(raw), next: i };
}

function parseToken(source, pos) {
  const ch = source[pos];
  if (ch === undefined) return null;

  if (WHITESPACE.has(ch)) return { value: null, next: pos + 1 };
  if (ch === "%") {
    let i = pos;
    while (i < source.length && source[i] !== "\n" && source[i] !== "\r") i += 1;
    return { value: null, next: i };
  }

  if (ch === "(") return parseLiteralString(source, pos);
  if (ch === "<") {
    if (source[pos + 1] === "<") return { value: new Op("<<"), next: pos + 2 };
    return parseHexString(source, pos);
  }
  if (ch === ">") {
    if (source[pos + 1] === ">") return { value: new Op(">>"), next: pos + 2 };
    return { value: null, next: pos + 1 };
  }
  if (ch === "[" || ch === "]" || ch === "{" || ch === "}" || ch === "'" || ch === '"') {
    return { value: new Op(ch), next: pos + 1 };
  }
  if (ch === "/") return parseName(source, pos);

  const code = source.charCodeAt(pos);
  if (isDigit(code) || ch === "+" || ch === "-" || ch === ".") return parseNumber(source, pos);

  if (isAlpha(code) || ch === "@" || ch === "*" || ch === "\\") {
    let i = pos;
    while (i < source.length && isRegular(source.charCodeAt(i))) i += 1;
    if (i === pos) i = pos + 1;
    return { value: new Op(source.slice(pos, i)), next: i };
  }

  return { value: null, next: pos + 1 };
}

function skipSpace(source, pos) {
  let i = pos;
  while (i < source.length && WHITESPACE.has(source[i])) i += 1;
  return i;
}

/** Zahl, optional gefolgt von "gen R" – daraus wird eine Referenz. */
function numberOrRef(token, source, pos) {
  if (token.number !== true) return { value: token, next: pos };
  // "2 0 R": zwischen Zahl, Generation und R steht Whitespace, den parseToken
  // als eigenes (null-)Token liefert. Ohne skipSpace wird jede Referenz
  // verworfen – und damit Katalog, Seitenbaum und /Contents unlesbar.
  const gen = parseToken(source, skipSpace(source, pos));
  if (gen && gen.number === true && Number.isInteger(gen.value)) {
    const keyword = parseToken(source, skipSpace(source, gen.next));
    if (keyword && keyword.value instanceof Op && keyword.value.value === "R") {
      return { value: new Ref(token.value, gen.value), next: keyword.next };
    }
  }
  return { value: token.value, next: pos };
}

/**
 * Iterativer Parser für PDF-Werte. Rekursion wäre kürzer, aber ein
 * kaputter Stream voller "[ [" würde den Stack sprengen – und genau
 * solche Dateien kommen aus Aktenbeständen.
 */
function parseValue(source, pos) {
  const stack = [];
  let i = pos;
  let root = undefined;
  let rootNext = pos;

  // Der offene Schlüssel gehört zum jeweiligen Container. Ein globaler
  // pendingKey würde bei verschachtelten Dicts (/Resources << … >>) verloren
  // gehen – und ein Name als Wert würde fälschlich zum Schlüssel werden.
  const container = (kind) => ({
    kind,
    dict: kind === "dict" ? Object.create(null) : null,
    array: kind === "array" ? [] : null,
    key: null,
  });

  const attach = (value, next) => {
    const top = stack[stack.length - 1];
    if (!top) {
      if (root === undefined) {
        root = value;
        rootNext = next;
      }
      return;
    }
    if (top.kind === "dict") {
      if (top.key === null) return;
      top.dict[top.key] = value;
      top.key = null;
    } else {
      top.array.push(value);
    }
  };

  while (i < source.length) {
    const token = parseToken(source, i);
    if (!token) break;
    if (token.next <= i) break; // kein Fortschritt: kaputt, aber nicht endlos
    i = token.next;
    const value = token.value;

    if (value === null) continue;

    if (value instanceof Op) {
      const op = value.value;
      if (op === "<<" || op === "[") {
        stack.push(container(op === "<<" ? "dict" : "array"));
        continue;
      }
      if (op === ">>" || op === "]") {
        const top = stack.pop();
        if (!top) continue;
        const built = top.kind === "dict" ? top.dict : top.array;
        if (!stack.length) return { value: built, next: i };
        attach(built, i);
        continue;
      }
      // Unerwarteter Operator: Wert parsen beenden.
      break;
    }

    if (value instanceof Name) {
      const top = stack[stack.length - 1];
      if (top && top.kind === "dict" && top.key === null) {
        top.key = value.value;
      } else {
        attach(value, i);
      }
      continue;
    }

    // token (nicht value) übergeben: numberOrRef braucht die Markierung
    // number: true, die beim Entpacken verloren geht. Vorher wurde jede
    // Referenz "2 0 R" als lose Zahlen 2 und 0 gelesen.
    if (typeof value === "number") {
      const resolved = numberOrRef(token, source, i);
      i = resolved.next;
      attach(resolved.value, i);
      continue;
    }

    attach(value, i);
  }

  if (root === undefined) return null;
  return { value: root, next: rootNext };
}

/* ------------------------------------------------------------------------
   Dokument
   ------------------------------------------------------------------------ */

class PdfDocument {
  constructor(buffer) {
    this.buffer = buffer;
    this.source = latin1(buffer);
    this.objects = new Map();
    this.trailer = Object.create(null);
  }

  async load() {
    const source = this.source;
    const objectPattern = /(\d+)\s+(\d+)\s+obj\b/g;
    const pending = [];
    let match;
    // Position des nächsten "endobj" (Infinity, wenn keins mehr kommt).
    // Wird nur neu gesucht, wenn der Scan daran vorbei ist: so bleibt die
    // Suche linear, auch bei tausenden Objekten ohne "endobj".
    let endobjAt = -1;

    while ((match = objectPattern.exec(source)) !== null) {
      const num = Number(match[1]);
      const start = match.index + match[0].length;
      if (endobjAt !== Infinity && endobjAt < start) {
        const found = source.indexOf("endobj", start);
        endobjAt = found === -1 ? Infinity : found;
      }
      const obj = this.parseIndirectObject(start, endobjAt === Infinity ? source.length : endobjAt);
      if (!obj) continue;
      pending.push([num, obj]);
      // Hinter dem geparsten Objekt weitersuchen, nie innerhalb davon.
      // Sonst findet das Muster "n n obj" in Strings des Objekts erneut
      // Treffer, und jeder Treffer parst bis zum Dateiende (quadratisch).
      // obj.end ist immer gesetzt; stream.end existiert nicht (früher NaN →
      // exec begann wieder bei 0 → Endlosschleife).
      const skip = Number.isFinite(obj.end) ? obj.end : objectPattern.lastIndex;
      if (skip > objectPattern.lastIndex) objectPattern.lastIndex = skip;
    }

    for (const [num, obj] of pending) {
      const existing = this.objects.get(num);
      if (existing) continue;
      this.objects.set(num, obj);
    }

    const trailerPattern = /trailer\s*(<<)/g;
    while ((match = trailerPattern.exec(source)) !== null) {
      const parsed = parseValue(source, match.index + match[0].length - 2);
      if (parsed && parsed.value && typeof parsed.value === "object" && !Array.isArray(parsed.value)) {
        Object.assign(this.trailer, parsed.value);
      }
    }

    for (const obj of this.objects.values()) {
      const type = obj.stream?.dictionary?.Type?.value;
      if (type === "XRef") Object.assign(this.trailer, obj.stream.dictionary);
    }
    const encrypted = this.trailer.Encrypt !== undefined
      || [...this.objects.values()].some((obj) => obj.stream?.dictionary?.Type?.value === "XRef" && obj.stream.dictionary.Encrypt !== undefined);
    this.encrypted = encrypted;

    for (const [num, obj] of [...this.objects.entries()]) {
      const type = obj.stream?.dictionary?.Type?.value;
      if (type !== "ObjStm") continue;
      try {
        await this.expandObjectStream(obj.stream);
      } catch (error) {
        if (isLimitError(error)) throw error;
        /* Ein kaputter Objekt-Stream darf die Extraktion nicht stoppen. */
      }
    }

    return this;
  }

  /**
   * `limit` ist die Position des nächsten "endobj". Der Wert wird nur bis
   * dorthin gelesen, damit ein unbalanciertes "(" nicht bis zum Dateiende
   * läuft. slice() legt in V8 keine Kopie an.
   */
  parseIndirectObject(start, limit = this.source.length) {
    const source = this.source;
    const parsed = parseValue(limit < source.length ? source.slice(0, limit) : source, start);
    if (!parsed) return null;
    const value = parsed.value;
    if (value instanceof Op) return null;

    const tail = source.slice(parsed.next, parsed.next + 32);
    const streamMatch = tail.match(/^[\s]*stream(\r\n|\n|\r)/);
    if (!streamMatch) {
      const end = parsed.next;
      return { value, stream: null, end: Math.max(end, start + 1) };
    }

    const dataStart = parsed.next + streamMatch[0].length;
    const dict = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const stop = this.findStreamEnd(dataStart, dict);
    let dataStop = stop;
    if (dataStop > dataStart && source[dataStop - 1] === "\n") dataStop -= 1;
    if (dataStop > dataStart && source[dataStop - 1] === "\r") dataStop -= 1;

    const end = source.indexOf("endstream", stop);
    const objectEnd = end === -1 ? stop : end + 9;
    return {
      value: dict,
      stream: { dictionary: dict, data: this.buffer.subarray(dataStart, dataStop), decoded: null, end: objectEnd },
      end: objectEnd,
    };
  }

  findStreamEnd(dataStart, dict) {
    const source = this.source;
    const length = dict?.Length;
    if (typeof length === "number" && length > 0 && dataStart + length <= source.length) {
      if (/^\s*endstream/.test(source.slice(dataStart + length, dataStart + length + 12))) {
        return dataStart + length;
      }
    }
    const idx = source.indexOf("endstream", dataStart);
    return idx === -1 ? source.length : idx;
  }

  async expandObjectStream(stream) {
    const dict = stream.dictionary;
    const count = Number(this.resolveOne(dict.N)) || 0;
    const first = Number(this.resolveOne(dict.First)) || 0;
    const text = latin1(await this.decodeStream(stream));
    const header = text.slice(0, first).trim().split(/\s+/).map(Number);
    // /N stammt aus der Datei: nie mehr Einträge lesen, als der Kopf hat.
    const entries = Math.min(count, Math.floor(header.length / 2), MAX_OBJSTM_ENTRIES);
    for (let index = 0; index < entries; index += 1) {
      const num = header[index * 2];
      const offset = header[index * 2 + 1];
      if (!Number.isInteger(num) || !Number.isInteger(offset)) continue;
      if (this.objects.has(num)) continue;
      const parsed = parseValue(text, first + offset);
      if (!parsed) continue;
      this.objects.set(num, { value: parsed.value, stream: null, end: first + offset });
    }
  }

  resolveOne(value) {
    if (!(value instanceof Ref)) return value;
    const found = this.objects.get(value.num);
    return found ? found.value : null;
  }

  getObject(num) {
    return this.objects.get(num) || null;
  }

  async decodeStream(stream) {
    if (stream.decoded) return stream.decoded;
    const dict = stream.dictionary;
    const filterValue = this.resolveOne(dict.Filter ?? dict.F ?? null);
    const parmsValue = this.resolveOne(dict.DecodeParms ?? dict.DP ?? null);
    const filters = Array.isArray(filterValue) ? filterValue.map((entry) => this.resolveOne(entry)) : (filterValue ? [filterValue] : []);
    const parms = Array.isArray(parmsValue) ? parmsValue : [parmsValue];
    if (filters.length > MAX_FILTERS) throw new PdfError("TOO_COMPLEX");

    let data = stream.data;
    for (let index = 0; index < filters.length; index += 1) {
      const filter = filters[index];
      const name = filter instanceof Name ? filter.value : String(filter ?? "");
      const param = parms[index] ? this.resolveOne(parms[index]) : null;
      data = applyFilter(name, data, param);
      this.decodedBytes = (this.decodedBytes || 0) + data.length;
      if (this.decodedBytes > MAX_DECODED_BYTES) throw new PdfError("TOO_COMPLEX");
    }
    stream.decoded = data;
    return data;
  }
}

function applyFilter(name, data, parms) {
  switch (name) {
    case "FlateDecode":
    case "Fl":
      return inflate(data);
    case "ASCIIHexDecode":
    case "AHx": {
      const text = latin1(data).replace(/[^0-9a-fA-F]/g, "");
      return Buffer.from(text.length % 2 ? `${text}0` : text, "hex");
    }
    case "ASCII85Decode":
    case "A85":
      return ascii85(data);
    case "LZWDecode":
    case "LZW":
      return lzwDecode(data, Number(parms?.EarlyChange ?? 1));
    case "RunLengthDecode":
    case "RL":
      return runLength(data);
    default:
      return data;
  }
}

function isLimitError(error) {
  return error instanceof PdfError && error.code === "TOO_COMPLEX";
}

function tooLarge(error) {
  return error?.code === "ERR_BUFFER_TOO_LARGE" || error instanceof RangeError;
}

function inflate(data) {
  try {
    return inflateSync(data, { maxOutputLength: MAX_STREAM_BYTES });
  } catch (error) {
    if (tooLarge(error)) throw new PdfError("TOO_COMPLEX");
    return inflateTolerant(data);
  }
}

/**
 * Manche Erzeuger schreiben einen kaputten Adler-Trailer oder schneiden den
 * Stream ab. Roh-Deflate ohne den 2-Byte-zlib-Kopf prüft keine Prüfsumme,
 * und Z_SYNC_FLUSH liefert, was bis zum Fehler lesbar war.
 */
function inflateTolerant(data) {
  if (data.length < 3) return Buffer.alloc(0);
  try {
    return inflateRawSync(data.subarray(2), {
      finishFlush: zlibConstants.Z_SYNC_FLUSH,
      maxOutputLength: MAX_STREAM_BYTES,
    });
  } catch (error) {
    if (tooLarge(error)) throw new PdfError("TOO_COMPLEX");
    return Buffer.alloc(0);
  }
}

/** Sammelt Ausgabe-Teile und bricht ab, sobald MAX_STREAM_BYTES erreicht ist. */
class ByteSink {
  constructor() {
    this.parts = [];
    this.length = 0;
  }

  push(chunk) {
    this.length += chunk.length;
    if (this.length > MAX_STREAM_BYTES) throw new PdfError("TOO_COMPLEX");
    this.parts.push(chunk);
  }

  done() {
    return Buffer.concat(this.parts, this.length);
  }
}

function ascii85(data) {
  const text = latin1(data).replace(/\s+/g, "");
  const out = [];
  let group = [];
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === "~") break;
    if (ch === "z" && group.length === 0) {
      if (out.length > MAX_STREAM_BYTES) throw new PdfError("TOO_COMPLEX");
      out.push(0, 0, 0, 0);
      continue;
    }
    const code = ch.charCodeAt(0) - 33;
    if (code < 0 || code > 84) continue;
    if (out.length > MAX_STREAM_BYTES) throw new PdfError("TOO_COMPLEX");
    group.push(code);
    if (group.length === 5) {
      let value = 0;
      for (const part of group) value = value * 85 + part;
      out.push((value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff);
      group = [];
    }
  }
  if (group.length) {
    const missing = 5 - group.length;
    while (group.length < 5) group.push(84);
    let value = 0;
    for (const part of group) value = value * 85 + part;
    const bytes = [(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff];
    out.push(...bytes.slice(0, 4 - missing));
  }
  return Buffer.from(out);
}

function lzwDecode(data, earlyChange) {
  const out = new ByteSink();
  let dict = [];
  const reset = () => {
    dict = [];
    for (let i = 0; i < 256; i += 1) dict.push(Buffer.from([i]));
    dict.length = 258;
  };
  reset();
  let codeLength = 9;
  let buffer = 0;
  let bits = 0;
  let previous = null;
  for (let i = 0; i < data.length; i += 1) {
    buffer = ((buffer << 8) | data[i]) & 0xffffff;
    bits += 8;
    while (bits >= codeLength) {
      const code = (buffer >> (bits - codeLength)) & ((1 << codeLength) - 1);
      bits -= codeLength;
      if (code === 256) {
        reset();
        codeLength = 9;
        previous = null;
        continue;
      }
      if (code === 257) return out.done();
      let entry;
      if (dict[code]) entry = dict[code];
      else if (previous) entry = Buffer.concat([previous, previous.subarray(0, 1)]);
      else return out.done();
      out.push(entry);
      // Das Wörterbuch endet bei 4096 Einträgen (12 Bit). Danach wird nichts
      // mehr ergänzt, bis ein Clear-Code (256) kommt.
      if (previous && dict.length < 4096) {
        dict.push(Buffer.concat([previous, entry.subarray(0, 1)]));
        const limit = (1 << codeLength) - (earlyChange ? 1 : 0);
        if (dict.length >= limit && codeLength < 12) codeLength += 1;
      }
      previous = entry;
    }
  }
  return out.done();
}

function runLength(data) {
  const out = new ByteSink();
  let i = 0;
  while (i < data.length) {
    const length = data[i];
    i += 1;
    if (length === 128) break;
    if (length < 128) {
      out.push(data.subarray(i, Math.min(i + length + 1, data.length)));
      i += length + 1;
    } else {
      if (i >= data.length) break;
      out.push(Buffer.alloc(257 - length, data[i]));
      i += 1;
    }
  }
  return out.done();
}

/* ------------------------------------------------------------------------
   Seiten
   ------------------------------------------------------------------------ */

async function pageList(doc) {
  const rootRef = doc.trailer?.Root;
  const root = rootRef instanceof Ref ? doc.getObject(rootRef.num) : null;
  const pagesRef = root?.value?.Pages;
  const pages = [];
  const seen = new Set();

  const walk = (ref, inherited) => {
    if (!(ref instanceof Ref) || seen.has(ref.num)) return;
    seen.add(ref.num);
    const node = doc.getObject(ref.num);
    const dict = node?.value;
    if (!dict || typeof dict !== "object" || Array.isArray(dict)) return;

    const resources = dict.Resources !== undefined ? dict.Resources : inherited.resources;
    const mediaBox = dict.MediaBox !== undefined ? dict.MediaBox : inherited.mediaBox;
    const children = doc.resolveOne(dict.Kids);

    if (Array.isArray(children) && dict.Type?.value !== "Page") {
      for (const child of children) walk(child, { resources, mediaBox });
      return;
    }
    pages.push({ num: ref.num, dict, resources, mediaBox });
  };

  if (pagesRef) walk(pagesRef, {});

  if (!pages.length) {
    for (const [num, obj] of doc.objects) {
      if (obj.value?.Type?.value === "Page") {
        pages.push({ num, dict: obj.value, resources: obj.value.Resources, mediaBox: obj.value.MediaBox });
      }
    }
    pages.sort((a, b) => a.num - b.num);
  }

  return pages;
}

/* ------------------------------------------------------------------------
   Kodierungen und Schriften
   ------------------------------------------------------------------------ */

const WIN_ANSI_HIGH = {
  0x80: "€", 0x82: "‚", 0x83: "ƒ", 0x84: "„", 0x85: "…", 0x86: "†", 0x87: "‡",
  0x88: "ˆ", 0x89: "‰", 0x8a: "Š", 0x8b: "‹", 0x8c: "Œ", 0x8e: "Ž", 0x91: "‘",
  0x92: "’", 0x93: "“", 0x94: "”", 0x95: "•", 0x96: "–", 0x97: "—", 0x98: "˜",
  0x99: "™", 0x9a: "š", 0x9b: "›", 0x9c: "œ", 0x9e: "ž", 0x9f: "Ÿ",
};

const MAC_ROMAN_HIGH = {
  0x80: "Ä", 0x81: "Å", 0x82: "Ç", 0x83: "É", 0x84: "Ñ", 0x85: "Ö", 0x86: "Ü",
  0x87: "á", 0x88: "à", 0x89: "â", 0x8a: "ä", 0x8b: "ã", 0x8c: "å", 0x8d: "ç",
  0x8e: "é", 0x8f: "è", 0x90: "ê", 0x91: "ë", 0x92: "í", 0x93: "ì", 0x94: "î",
  0x95: "ï", 0x96: "ñ", 0x97: "ó", 0x98: "ò", 0x99: "ô", 0x9a: "ö", 0x9b: "õ",
  0x9c: "ú", 0x9d: "ù", 0x9e: "û", 0x9f: "ü", 0xa0: "†", 0xa1: "°", 0xa2: "¢",
  0xa3: "£", 0xa4: "§", 0xa5: "•", 0xa6: "¶", 0xa7: "ß", 0xa8: "®", 0xa9: "©",
  0xaa: "™", 0xab: "´", 0xac: "¨", 0xad: "≠", 0xae: "Æ", 0xaf: "Ø", 0xb0: "∞",
  0xb1: "±", 0xb2: "≤", 0xb3: "≥", 0xb4: "¥", 0xb5: "µ", 0xb6: "∂", 0xb7: "Σ",
  0xb8: "Π", 0xb9: "π", 0xba: "∫", 0xbb: "ª", 0xbc: "º", 0xbd: "Ω", 0xbe: "æ",
  0xbf: "ø", 0xc0: "¿", 0xc1: "¡", 0xc2: "¬", 0xc3: "√", 0xc4: "ƒ", 0xc5: "≈",
  0xc6: "∆", 0xc7: "«", 0xc8: "»", 0xc9: "…", 0xca: "\u00a0", 0xcb: "À", 0xcc: "Ã",
  0xcd: "Õ", 0xce: "Œ", 0xcf: "œ", 0xd0: "–", 0xd1: "—", 0xd2: "“", 0xd3: "”",
  0xd4: "‘", 0xd5: "’", 0xd6: "÷", 0xd7: "◊", 0xd8: "ÿ", 0xd9: "Ÿ", 0xda: "⁄",
  0xdb: "€", 0xdc: "‹", 0xdd: "›", 0xde: "ﬁ", 0xdf: "ﬂ", 0xe0: "‡", 0xe1: "·",
  0xe2: "‚", 0xe3: "„", 0xe4: "‰", 0xe5: "Â", 0xe6: "Ê", 0xe7: "Á", 0xe8: "Ë",
  0xe9: "È", 0xea: "Í", 0xeb: "Î", 0xec: "Ï", 0xed: "Ì", 0xee: "Ó", 0xef: "Ô",
  0xf0: "Ò", 0xf1: "Ò", 0xf2: "Ú", 0xf3: "Û", 0xf4: "Ù", 0xf5: "ı",
  0xf6: "ˆ", 0xf7: "˜", 0xf8: "¯", 0xf9: "˘", 0xfa: "˙", 0xfb: "˚", 0xfc: "¸",
  0xfd: "˝", 0xfe: "˛", 0xff: "ˇ",
};

function winAnsiTable() {
  const table = [];
  for (let i = 0; i < 256; i += 1) {
    if (i >= 0x20 && i < 0x7f) table[i] = String.fromCharCode(i);
    else if (i >= 0xa0) table[i] = String.fromCharCode(i);
    else if (i === 0x7f) table[i] = "•";
    else table[i] = "";
  }
  for (const [code, char] of Object.entries(WIN_ANSI_HIGH)) table[Number(code)] = char;
  return table;
}

function macRomanTable() {
  const table = [];
  for (let i = 0; i < 256; i += 1) {
    if (i >= 0x20 && i < 0x7f) table[i] = String.fromCharCode(i);
    else if (i < 0x20 || i === 0x7f) table[i] = "";
    else table[i] = MAC_ROMAN_HIGH[i] || String.fromCharCode(i);
  }
  return table;
}

const WIN_ANSI = winAnsiTable();
const MAC_ROMAN = macRomanTable();

function hexUtf16(hex) {
  const clean = hex.replace(/[^0-9a-fA-F]/g, "");
  let out = "";
  for (let i = 0; i + 4 <= clean.length; i += 4) {
    out += String.fromCharCode(parseInt(clean.slice(i, i + 4), 16));
  }
  return out;
}

function parseCMap(text) {
  const map = new Map();
  const codeBytes = new Set();

  const toUnicode = (hex) => {
    const utf16 = hexUtf16(hex);
    const units = [];
    for (let i = 0; i < utf16.length; i += 1) units.push(utf16.charCodeAt(i));
    // Surrogate-Paare sind selten, aber gültig.
    try {
      return String.fromCodePoint(...units);
    } catch {
      return String.fromCharCode(...units.filter((unit) => unit !== 0));
    }
  };

  let match;
  const codespace = /begincodespacerange([\s\S]*?)endcodespacerange/g;
  while ((match = codespace.exec(text)) !== null) {
    const pairs = match[1].match(/<([0-9a-fA-F]+)>/g) || [];
    for (const pair of pairs) codeBytes.add(pair.replace(/[<>\s]/g, "").length / 2);
  }

  const bfchar = /beginbfchar([\s\S]*?)endbfchar/g;
  while ((match = bfchar.exec(text)) !== null) {
    const pairs = match[1].match(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]*)>/g) || [];
    for (const pair of pairs) {
      const [, src, dst] = pair.match(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]*)>/);
      const code = parseInt(src, 16);
      if (!Number.isFinite(code)) continue;
      codeBytes.add(src.length / 2);
      map.set(code, toUnicode(dst));
    }
  }

  const bfrange = /beginbfrange([\s\S]*?)endbfrange/g;
  while ((match = bfrange.exec(text)) !== null) {
    const entries = match[1].match(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]*>|\[[^\]]*\])/g) || [];
    for (const entry of entries) {
      const found = entry.match(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]*>|\[[^\]]*\])/);
      if (!found) continue;
      const low = parseInt(found[1], 16);
      const high = parseInt(found[2], 16);
      if (!Number.isFinite(low) || !Number.isFinite(high) || high < low) continue;
      codeBytes.add(found[1].length / 2);
      const span = Math.min(high - low, 512);
      if (found[3].startsWith("[")) {
        const targets = found[3].match(/<([0-9a-fA-F]*)>/g) || [];
        for (let index = 0; index <= span && index < targets.length; index += 1) {
          map.set(low + index, toUnicode(targets[index]));
        }
      } else {
        const base = toUnicode(found[3]);
        if (!base) continue;
        const lastCode = base.charCodeAt(base.length - 1);
        for (let index = 0; index <= span; index += 1) {
          map.set(low + index, base.slice(0, -1) + String.fromCharCode(lastCode + index));
        }
      }
    }
  }

  return { map, codeBytes: [...codeBytes].filter((width) => width === 1 || width === 2).sort((a, b) => a - b) };
}

async function loadFont(doc, ref) {
  if (!(ref instanceof Ref)) return null;
  const dict = doc.getObject(ref.num)?.value;
  if (!dict || typeof dict !== "object" || Array.isArray(dict)) return null;

  const composite = dict.Subtype?.value === "Type0";
  const encodingValue = doc.resolveOne(dict.Encoding);
  const encodingName = encodingValue instanceof Name ? encodingValue.value : null;

  let table = WIN_ANSI;
  if (encodingName === "MacRomanEncoding") table = MAC_ROMAN;
  if (composite) table = null;

  let cmap = null;
  const toUnicodeValue = dict.ToUnicode;
  if (toUnicodeValue instanceof Ref) {
    const streamObj = doc.getObject(toUnicodeValue.num);
    if (streamObj?.stream) {
      const data = await doc.decodeStream(streamObj.stream);
      cmap = parseCMap(latin1(data));
    }
  }

  return { table, cmap, composite };
}

async function loadResources(doc, resourcesValue) {
  const resources = doc.resolveOne(resourcesValue);
  const fonts = new Map();
  if (!resources || typeof resources !== "object" || Array.isArray(resources)) return fonts;
  const fontsDict = doc.resolveOne(resources.Font);
  if (!fontsDict || typeof fontsDict !== "object" || Array.isArray(fontsDict)) return fonts;

  for (const [key, ref] of Object.entries(fontsDict)) {
    try {
      const font = await loadFont(doc, ref);
      if (font) fonts.set(key, font);
    } catch (error) {
      if (isLimitError(error)) throw error;
      /* Schrift kaputt: Standardkodierung bleibt. */
    }
  }
  return fonts;
}

function decodeString(bytes, font) {
  const cmap = font?.cmap;
  const table = font?.table || WIN_ANSI;
  const widths = cmap?.codeBytes?.length ? cmap.codeBytes : (font?.composite ? [2] : [1]);
  let out = "";
  let i = 0;

  while (i < bytes.length) {
    if (cmap && cmap.map.size) {
      const width = i + 1 < bytes.length && widths.includes(2) && !widths.includes(1) ? 2 : 1;
      const code = width === 2 ? (bytes[i] << 8) | bytes[i + 1] : bytes[i];
      const mapped = cmap.map.get(code);
      if (mapped !== undefined) {
        out += mapped;
        i += width;
        continue;
      }
      if (width === 2) {
        // Type0 ohne Mapping: Zeichen weglassen statt raten.
        i += 2;
        continue;
      }
    }
    out += table[bytes[i]] ?? "";
    i += 1;
  }
  return out;
}

/* ------------------------------------------------------------------------
   Content-Stream
   ------------------------------------------------------------------------ */

function matrixMultiply(a, b) {
  return [
    a[0] * b[0] + a[1] * b[2],
    a[0] * b[1] + a[1] * b[3],
    a[2] * b[0] + a[3] * b[2],
    a[2] * b[1] + a[3] * b[3],
    a[4] * b[0] + a[5] * b[2] + b[4],
    a[4] * b[1] + a[5] * b[3] + b[5],
  ];
}

function applyMatrix(m, x, y) {
  return [x * m[0] + y * m[2] + m[4], x * m[1] + y * m[3] + m[5]];
}

/**
 * Liest einen Content-Stream und gibt Textzeilen zurück. Die Zeilen werden
 * über die Texteintrags-Position nachgebaut, weil Text häufig auf
 * "Td/TJ-Wechsel" gesetzt wird und nicht auf absoluten Koordinaten.
 */
function interpretContent(source, fonts) {
  const items = [];
  const stateStack = [];
  let currentFont = null;
  let fontSize = 12;
  let leading = 0;
  let lineMatrix = [1, 0, 0, 1, 0, 0];
  let textMatrix = [1, 0, 0, 1, 0, 0];
  let ctm = [1, 0, 0, 1, 0, 0];
  let operands = [];
  let lineOrigin = null;

  const emit = (text, advance) => {
    if (!text) return false;
    const m = matrixMultiply(textMatrix, ctm);
    let [x, y] = applyMatrix(m, 0, 0);
    const scale = Math.hypot(m[0], m[1]) || 1;
    // Defekte Matrizen: Stück einfach hinten anfügen statt NaN zu werfen.
    if (!Number.isFinite(x)) x = 0;
    if (!Number.isFinite(y)) y = 0;
    const size = Number.isFinite(fontSize * scale) ? fontSize * scale : 12;
    items.push({ text, x: x + (Number.isFinite(advance * size) ? advance * size : 0), y, size });
    return true;
  };

  const moveText = (tx, ty) => {
    // Kaputte Operanden dürfen die Textmatrix nicht mit NaN vergiften:
    // danach passt kein Textstück mehr zu einer Zeile, und rebuildLines
    // hängt jedes Zeichen an dieselbe Linie – bis der Heap voll ist.
    if (!Number.isFinite(tx) || !Number.isFinite(ty)) return;
    lineMatrix = matrixMultiply([1, 0, 0, 1, tx, ty], lineMatrix);
    textMatrix = lineMatrix.slice();
    lineOrigin = [tx, ty];
  };

  const newline = () => {
    if (!Number.isFinite(leading) || !leading) leading = -fontSize * 1.2;
    moveText(0, leading);
  };

  const showArray = (array) => {
    let advance = 0;
    for (const element of array) {
      if (element instanceof PdfString) {
        const text = decodeString(element.bytes, currentFont);
        if (text) {
          emit(text, advance / 1000);
          advance += text.length * 500;
        }
      } else if (typeof element === "number" && Number.isFinite(element)) {
        advance -= element;
      }
    }
  };

  let pos = 0;
  while (pos < source.length) {
    const token = parseToken(source, pos);
    if (!token) break;
    pos = token.next;
    const value = token.value;
    if (value === null) continue;

    if (!(value instanceof Op)) {
      operands.push(value);
      continue;
    }

    if (value.value === "[") {
      const array = [];
      let i = pos;
      while (i < source.length) {
        const inner = parseToken(source, i);
        if (!inner) break;
        i = inner.next;
        if (inner.value instanceof Op && inner.value.value === "]") break;
        if (inner.value === null || inner.value instanceof Op) continue;
        array.push(inner.value);
      }
      operands.push(array);
      pos = i;
      continue;
    }
    if (value.value === "<<") {
      const parsed = parseValue(source, pos + 1);
      if (parsed) {
        operands.push(parsed.value);
        pos = parsed.next;
      }
      continue;
    }

    const op = value.value;
    const numbers = operands.filter((entry) => typeof entry === "number");

    switch (op) {
      case "BT":
        lineMatrix = [1, 0, 0, 1, 0, 0];
        textMatrix = [1, 0, 0, 1, 0, 0];
        lineOrigin = null;
        break;
      case "Tf": {
        const name = operands[operands.length - 2];
        const size = operands[operands.length - 1];
        currentFont = name instanceof Name ? fonts.get(name.value) || null : null;
        if (typeof size === "number" && size > 0) fontSize = Math.min(size, 400);
        break;
      }
      case "TL": {
        const last = numbers[numbers.length - 1];
        if (Number.isFinite(last)) leading = -last;
        break;
      }
      case "Td":
      case "TD": {
        const ty = numbers[numbers.length - 1];
        const tx = numbers[numbers.length - 2];
        if (typeof tx === "number" && typeof ty === "number") {
          if (op === "TD") leading = -ty;
          moveText(tx, ty);
        }
        break;
      }
      case "Tm": {
        const m = numbers.slice(-6);
        if (m.length === 6) {
          lineMatrix = m.slice();
          textMatrix = m.slice();
          lineOrigin = null;
        }
        break;
      }
      case "T*":
        newline();
        break;
      case "Tj": {
        const last = operands[operands.length - 1];
        if (last instanceof PdfString) emit(decodeString(last.bytes, currentFont), 0);
        break;
      }
      case "TJ": {
        const last = operands[operands.length - 1];
        if (Array.isArray(last)) showArray(last);
        break;
      }
      case "'": {
        newline();
        const last = operands[operands.length - 1];
        if (last instanceof PdfString) emit(decodeString(last.bytes, currentFont), 0);
        break;
      }
      case '"': {
        newline();
        const last = operands[operands.length - 1];
        if (last instanceof PdfString) emit(decodeString(last.bytes, currentFont), 0);
        break;
      }
      case "q":
        stateStack.push({ ctm: ctm.slice(), font: currentFont, size: fontSize });
        break;
      case "Q": {
        const saved = stateStack.pop();
        if (saved) {
          ctm = saved.ctm;
          currentFont = saved.font;
          fontSize = saved.size;
        }
        break;
      }
      case "cm": {
        const m = numbers.slice(-6);
        if (m.length === 6 && m.every((entry) => Number.isFinite(entry))) ctm = matrixMultiply(m, ctm);
        break;
      }
      default:
        break;
    }

    // Neue Operandenliste erst nach einem Operator.
    operands = [];
    void lineOrigin;
  }

  return rebuildLines(items);
}

/**
 * Baut aus den Textstücken Zeilen. Textstücke derselben Baseline gehören
 * zusammen, ein deutlich anderer y-Wert startet eine neue Zeile.
 */
function rebuildLines(items) {
  const lines = [];
  let current = null;
  for (const item of items) {
    if (!current) {
      current = { y: item.y, size: item.size, parts: [[item.x, item.text]] };
      continue;
    }
    // NaN würde jeden Vergleich falsch machen und jede Zeile in endlos lange
    // Einzelstücke zerlegen; solche Stücke starten deshalb gleich eine neue Zeile.
    if (!Number.isFinite(item.y) || !Number.isFinite(item.x)) {
      lines.push(current);
      current = { y: 0, size: item.size, parts: [[0, item.text]] };
      continue;
    }
    const tolerance = Math.max(2, (item.size || 12) * 0.6);
    if (Math.abs(item.y - current.y) <= tolerance && Math.abs(item.x - lastX(current)) < 600) {
      current.parts.push([item.x, item.text]);
      current.size = Math.max(current.size, item.size);
    } else {
      lines.push(current);
      current = { y: item.y, size: item.size, parts: [[item.x, item.text]] };
    }
  }
  if (current) lines.push(current);

  const out = [];
  for (const line of lines) {
    line.parts.sort((a, b) => a[0] - b[0]);
    let text = "";
    let prevEnd = null;
    for (const [x, part] of line.parts) {
      if (text && prevEnd !== null) {
        const gap = x - prevEnd;
        const avgChar = line.size * 0.45 || 5;
        if (gap > avgChar * 0.6 && !text.endsWith(" ")) text += " ";
      }
      text += part;
      prevEnd = x + part.length * (line.size * 0.45 || 5);
    }
    const clean = text.replace(/\s+/g, " ").trim();
    if (clean) out.push(clean);
  }
  return out;
}

function lastX(line) {
  const last = line.parts[line.parts.length - 1];
  return last ? last[0] : 0;
}

/* ------------------------------------------------------------------------
   Öffentliche API
   ------------------------------------------------------------------------ */

export async function extractPdfText(buffer, options = {}) {
  const maxChars = options.maxChars ?? MAX_CHARS;
  const maxPages = options.maxPages ?? MAX_PAGES;

  if (!Buffer.isBuffer(buffer) || buffer.length < 8) throw new PdfError("NOT_A_PDF");
  if (latin1(buffer.subarray(0, 1024)).indexOf("%PDF-") === -1) throw new PdfError("NOT_A_PDF");

  const doc = await new PdfDocument(buffer).load();
  if (doc.encrypted) throw new PdfError("ENCRYPTED");

  const pages = await pageList(doc);
  if (!pages.length) throw new PdfError("NO_PAGES");

  const notes = [];
  const results = [];
  let truncated = false;
  let chars = 0;
  const limit = Math.min(pages.length, maxPages);

  for (let index = 0; index < limit; index += 1) {
    const page = pages[index];
    let text = "";
    try {
      const fonts = await loadResources(doc, page.resources);
      const contentsRef = page.dict.Contents;
      const resolved = doc.resolveOne(contentsRef);
      const streams = [];
      if (Array.isArray(resolved)) {
        for (const entry of resolved) {
          if (!(entry instanceof Ref)) continue;
          const streamObj = doc.getObject(entry.num);
          if (streamObj?.stream) streams.push(streamObj.stream);
        }
      } else if (contentsRef instanceof Ref) {
        const streamObj = doc.getObject(contentsRef.num);
        if (streamObj?.stream) streams.push(streamObj.stream);
      }

      const lines = [];
      for (const stream of streams) {
        const data = await doc.decodeStream(stream);
        lines.push(...interpretContent(latin1(data), fonts));
      }
      text = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
    } catch (error) {
      if (isLimitError(error)) throw error;
      notes.push(`Seite ${index + 1} konnte nicht gelesen werden.`);
    }

    if (!text) continue;
    if (chars + text.length > maxChars) {
      const room = maxChars - chars;
      if (room > 400) {
        results.push({ page: index + 1, text: `${text.slice(0, room)}…` });
        chars += room;
      }
      truncated = true;
      break;
    }
    results.push({ page: index + 1, text });
    chars += text.length;
  }

  if (!results.length) throw new PdfError("NO_TEXT");

  const emptyPages = limit - results.length;
  if (emptyPages > 0) notes.push(`${emptyPages} Seite(n) ohne lesbare Textebene.`);
  if (truncated) notes.push(`Text bei ${Math.round(maxChars / 1000)}.000 Zeichen gekürzt.`);
  if (pages.length > maxPages) notes.push(`Nur die ersten ${maxPages} von ${pages.length} Seiten gelesen.`);

  return {
    ok: true,
    pages: results.length,
    pageCount: pages.length,
    text: results.map((page) => `[Seite ${page.page}]\n${page.text}`).join("\n\n"),
    chars,
    truncated,
    notes,
  };
}

/**
 * Zählt die Seiten einer PDF, ohne Text zu extrahieren. Wird für die
 * OCR-Obergrenze (30 Seiten pro GLM-OCR-Anfrage) gebraucht.
 */
export async function countPdfPages(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8) throw new PdfError("NOT_A_PDF");
  if (latin1(buffer.subarray(0, 1024)).indexOf("%PDF-") === -1) throw new PdfError("NOT_A_PDF");
  const doc = await new PdfDocument(buffer).load();
  if (doc.encrypted) throw new PdfError("ENCRYPTED");
  const pages = await pageList(doc);
  if (!pages.length) throw new PdfError("NO_PAGES");
  return pages.length;
}

export const __test = { PdfError, parseValue, parseCMap, decodeString };
