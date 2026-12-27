import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const [file, kind, start] = process.argv.slice(2);
let ocr;
const send = (msg) =>
  new Promise((resolve, reject) =>
    process.send(msg, (e) => (e ? reject(e) : resolve())),
  );
async function recognize(p) {
  if (!ocr) {
    const { createWorker } = await import("tesseract.js");
    ocr = await createWorker("por", 1, {
      langPath:
        path.dirname(
          fileURLToPath(import.meta.resolve("@tesseract.js-data/por")),
        ) + "/4.0.0_best_int",
      cacheMethod: "none",
      gzip: true,
    });
  }
  const { createCanvas } = await import("@napi-rs/canvas");
  const v = p.getViewport({ scale: 1 });
  const viewport = p.getViewport({ scale: 1900 / Math.max(v.width, v.height) });
  const canvas = createCanvas(
    Math.ceil(viewport.width),
    Math.ceil(viewport.height),
  );
  await p.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
  return (await ocr.recognize(canvas.toBuffer("image/png"))).data.text.trim();
}
try {
  if (kind === "pdf") {
    const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const task = getDocument({
      data: new Uint8Array(fs.readFileSync(file)),
      isEvalSupported: false,
      useSystemFonts: false,
      verbosity: 0,
    });
    const doc = await task.promise;
    for (let i = Number(start) || 1; i <= doc.numPages; i++) {
      let body = "",
        method = "texto",
        p;
      try {
        p = await doc.getPage(i);
        body = (await p.getTextContent()).items
          .map((t) => (t.str || "") + (t.hasEOL ? "\n" : " "))
          .join("")
          .trim();
        if (body.length <= 75) {
          let result = await recognize(p);
          if (result.length > body.length) {
            body = result;
            method = "OCR";
          } else method = body ? "texto curto" : "sem texto";
        }
      } catch {
        method = "revisar";
      } finally {
        p?.cleanup();
      }
      await send({ i, n: doc.numPages, body, method });
    }
    await task.destroy();
  } else {
    const body =
      kind === "docx"
        ? (
            await (
              await import("mammoth")
            ).default.extractRawText({ path: file })
          ).value
        : fs.readFileSync(file, "utf8");
    await send({ i: 1, n: 1, body, method: "texto" });
  }
  await send({ done: true });
} catch {
  process.exitCode = 1;
} finally {
  await ocr?.terminate();
}
