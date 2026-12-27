import fs from "node:fs";
const [file, kind] = process.argv.slice(2);
let pages = [],
  remaining = 1500000,
  partial = false;
function add(text) {
  if (text.length > remaining) partial = true;
  pages.push(text.slice(0, remaining));
  remaining -= text.length;
}
try {
  if (kind === "pdf") {
    const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const doc = await getDocument({
      data: new Uint8Array(fs.readFileSync(file)),
      isEvalSupported: false,
      useSystemFonts: false,
      verbosity: 0,
    }).promise;
    for (let i = 1; i <= doc.numPages && remaining > 0 && i <= 500; i++) {
      let p = await doc.getPage(i);
      add((await p.getTextContent()).items.map((x) => x.str).join(" "));
      p.cleanup();
    }
    if (doc.numPages > pages.length) partial = true;
  } else if (kind === "docx") {
    const { default: mammoth } = await import("mammoth");
    add((await mammoth.extractRawText({ path: file })).value);
  } else add(fs.readFileSync(file, "utf8"));
  process.send({ pages, partial });
} catch {
  process.exitCode = 1;
}
