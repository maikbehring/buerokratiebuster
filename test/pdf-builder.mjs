/**
 * Minimaler PDF-Baumeister für Tests: xref-Tabelle, Content-Stream,
 * optionale Flate-Komprimierung und optionale ToUnicode-CMap.
 * Alles bleibt Latin-1, damit Byte- und Zeichenpositionen gleich sind.
 */

import { deflateSync } from "node:zlib";

export function hex4(value) {
  return (value >>> 0).toString(16).padStart(4, "0");
}

export function encodeLine(line, codes) {
  if (codes) {
    // Zweibyte-Codes, die absichtlich nicht den Unicode-Werten entsprechen.
    return `<${[...line].map((ch) => hex4(codes.get(ch))).join("")}>`;
  }
  // WinAnsi: "€" liegt auf 0x80, Umlaute bleiben im Latin-1-Bereich.
  const encoded = line
    .replace(/€/g, "\x80")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
  return `(${encoded})`;
}

export function streamObject(body, compress) {
  if (!compress) {
    return `<< /Length ${Buffer.byteLength(body, "latin1")} >>\nstream\n${body}\nendstream`;
  }
  const data = deflateSync(Buffer.from(body, "latin1"));
  return `<< /Length ${data.length} /Filter /FlateDecode >>\nstream\n${data.toString("latin1")}\nendstream`;
}

export function buildPdf({ pages, compress = false, toUnicode = false }) {
  const objects = [];
  const put = (num, body) => {
    objects[num] = body;
  };

  let codes = null;
  if (toUnicode) {
    const unique = [...new Set(pages.flat().join(""))];
    codes = new Map(unique.map((ch, index) => [ch, index + 1]));
  }

  const font = 3;
  put(font, toUnicode
    ? "<< /Type /Font /Subtype /Type0 /BaseFont /Test /Encoding /Identity-H /ToUnicode 4 0 R >>"
    : "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");

  if (toUnicode) {
    const entries = [...codes.entries()]
      .map(([ch, code]) => `<${hex4(code)}> <${hex4(ch.charCodeAt(0))}>`)
      .join("\n");
    const cmap = [
      "/CIDInit /ProcSet findresource begin",
      "begincmap",
      "1 begincodespacerange",
      "<0000> <FFFF>",
      "endcodespacerange",
      `${codes.size} beginbfchar`,
      entries,
      "endbfchar",
      "endcmap",
    ].join("\n");
    put(4, streamObject(cmap, false));
  }

  const pageNums = [];
  pages.forEach((lines, index) => {
    const pageNum = 10 + index * 2;
    const contentNum = pageNum + 1;
    pageNums.push(pageNum);

    const ops = ["BT", "/F1 12 Tf", "72 720 Td"];
    lines.forEach((line, lineIndex) => {
      if (lineIndex > 0) ops.push("0 -18 Td");
      ops.push(`${encodeLine(line, codes)} Tj`);
    });
    ops.push("ET");

    put(contentNum, streamObject(ops.join("\n"), compress));
    put(pageNum, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${contentNum} 0 R >>`);
  });

  put(1, "<< /Type /Catalog /Pages 2 0 R >>");
  put(2, `<< /Type /Pages /Kids [${pageNums.map((num) => `${num} 0 R`).join(" ")}] /Count ${pageNums.length} >>`);

  let out = "%PDF-1.7\n%\xE2\xE3\xCF\xD3\n";
  const offsets = [];
  for (let num = 1; num < objects.length; num += 1) {
    if (objects[num] === undefined) continue;
    offsets[num] = Buffer.byteLength(out, "latin1");
    out += `${num} 0 obj\n${objects[num]}\nendobj\n`;
  }
  const xrefStart = Buffer.byteLength(out, "latin1");
  out += `xref\n0 ${objects.length}\n`;
  out += "0000000000 65535 f \n";
  for (let num = 1; num < objects.length; num += 1) {
    const offset = offsets[num];
    out += `${String(offset ?? 0).padStart(10, "0")} 00000 ${offset === undefined ? "f" : "n"} \n`;
  }
  out += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}
