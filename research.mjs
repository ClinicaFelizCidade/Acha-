import { cases } from "./cases.mjs";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import fs from "node:fs";

const key = (s) => createHash("sha256").update(s).digest("hex");
const flat = (s) =>
  String(s)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const ignore = new Set(
  "o os a as e em de dos da das do que quem por para sobre qual quais onde como um uma no na nos nas com foi sao ao aos esta este esses esse tem ha se entre me mostre procure buscar encontrar preciso quero saber acha encontre diga textos texto consta consta".split(
    " ",
  ),
);
function terms(q) {
  return [
    ...new Set(
      flat(q)
        .match(/[a-z0-9]+/g)
        ?.filter((w) => !ignore.has(w)) || [],
    ),
  ].slice(0, 12);
}
const vector = (b) =>
  new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
function queryVector(corpus, t) {
  let vec;
  for (let w of t) {
    let row = corpus.prepare("SELECT * FROM vocabulary WHERE word=?").get(w);
    if (!row) continue;
    let a = vector(row.vec);
    vec ??= new Float32Array(a.length);
    for (let j = 0; j < a.length; j++) vec[j] += a[j] * row.idf;
  }
  if (!vec) return null;
  let norm = Math.hypot(...vec) || 1;
  return vec.map((v) => v / norm);
}
function cosine(vec, blob) {
  if (!vec || !blob) return 0;
  let a = vector(blob),
    n = 0;
  for (let j = 0; j < a.length; j++) n += a[j] * vec[j];
  return n;
}
function evidence(hit, t, q) {
  let p = hit.body,
    f = flat(p),
    ix = f.indexOf(q),
    phrase = ix >= 0;
  let positions = t.map((w) => f.indexOf(w)).filter((i) => i >= 0);
  if (!phrase) {
    const centers = positions
      .map((i) => [
        i,
        t.reduce(
          (a, w) =>
            a + Number(f.slice(Math.max(0, i - 95), i + 230).includes(w)),
          0,
        ),
      ])
      .sort((a, b) => b[1] - a[1]);
    ix = centers[0]?.[0] || 0;
  }
  let start = Math.max(0, ix - 100),
    snippet = p.slice(start, start + 365);
  return {
    id: hit.id,
    page: hit.p,
    mode: hit.mode,
    snippet,
    offset: start,
    score:
      (phrase ? 5 : 0) +
      (positions.length / t.length) * 4 +
      hit.sim +
      (hit.rank || 0),
  };
}
function actions(text) {
  const rules = [
    [
      "Prazo mencionado",
      /\b(prazo|dias? [uú]teis|no per[ií]odo de|at[eé] o dia)\b/i,
      "Conferir a data de ciência, a unidade e eventuais prorrogações.",
    ],
    [
      "Solicitação ou ordem",
      /\b(requisit[ao]|intim[ae]|solicit[ao]|determino|apresente|encaminh[ae]|providenci[ae]|dever[aá])\w*/i,
      "Identificar o destinatário e localizar eventual resposta.",
    ],
    [
      "Referência a documento",
      /\b(anexo|certid[aã]o|matr[ií]cula|laudo|comprovante|planta|memorial descritivo)\w*/i,
      "Conferir a peça citada, sua versão e a correspondência com o caso.",
    ],
    [
      "Possível pendência",
      /\b(pendente|aus[eê]ncia|faltante|incompleto|n[aã]o consta|aguardando)\w*/i,
      "Checar se outra peça posterior já resolveu o ponto.",
    ],
  ];
  return rules.flatMap(([label, re, check]) => {
    let i = text.search(re);
    return i < 0
      ? []
      : [{ label, check, quote: text.slice(Math.max(0, i - 60), i + 125) }];
  });
}
export function research({ app, sql, db, dir, access }) {
  const path = dir + "/corpus.sqlite";
  const c = fs.existsSync(path)
    ? new DatabaseSync(path, { readOnly: true, allowExtension: false })
    : null;
  c?.exec("PRAGMA query_only=ON;PRAGMA trusted_schema=OFF");
  db.exec(`CREATE TABLE IF NOT EXISTS audit(uid INTEGER,action TEXT,item INTEGER,stamp INTEGER);
 CREATE INDEX IF NOT EXISTS by_user ON grants(uid,item);
 CREATE TABLE IF NOT EXISTS extracted(file TEXT,page INTEGER,method TEXT,PRIMARY KEY(file,page));`);
  const audit = (u, action, id = null) =>
    sql("INSERT INTO audit VALUES(?,?,?,?)").run(u.id, action, id, Date.now());
  const docs = new Map(
    c
      ?.prepare("SELECT key,n,sha FROM docs")
      .all()
      .map((d) => [d.key, d]) || [],
  );
  // Only the imported owner's records can reference the private Drive index.
  function identify(x, u) {
    const b = JSON.parse(x.body);
    if (b.file) return { id: x.id, file: b.file };
    if (
      x.owner !== 1 ||
      !b.url ||
      typeof b.url !== "string" ||
      (x.owner !== u.id && b.allowText !== true)
    )
      return;
    const doc = key(b.url);
    if (docs.has(doc)) return { id: x.id, doc, n: docs.get(doc).n };
  }
  cases({ app, c, sql, identify, audit });
  function scope(u, ids) {
    let visible = sql(
      "SELECT * FROM items WHERE owner=? OR id IN (SELECT item FROM grants WHERE uid=?)",
    ).all(u.id, u.id);
    let allowed = ids ? new Set(ids) : null;
    return visible
      .filter((x) => !allowed || allowed.has(x.id))
      .map((x) => identify(x, u))
      .filter(Boolean);
  }
  // Evidence-only triage. Each selection stays tied to a single checked source.
  app.get("/api/brief/:id", (r, s) => {
    const x = access(r.params.id, r.u),
      d = x && identify(x, r.u);
    if (!d) return s.sendStatus(403);
    const it = d.doc
      ? c
          .prepare("SELECT p,body,mode FROM sheets WHERE doc=? ORDER BY p")
          .iterate(d.doc)
      : sql(
          "SELECT page p,content body,coalesce(method,'texto') mode FROM pages LEFT JOIN extracted USING(file,page) WHERE page>0 AND file=? ORDER BY page",
        ).iterate(d.file);
    let n = 0,
      unclear = 0,
      alerts = {},
      selected = [],
      seen = new Set();
    for (let { p, body, mode } of it) {
      n++;
      if (body.trim().length < 70 || mode === "revisar" || mode === "pendente")
        unclear++;
      for (let signal of actions(body)) {
        let g = (alerts[signal.label] ??= {
          pages: 0,
          examples: [],
          check: signal.check,
        });
        g.pages++;
        if (g.examples.length < 3 && !seen.has(signal.quote)) {
          seen.add(signal.quote);
          g.examples.push({ p, mode, quote: signal.quote });
        }
      }
      const lines = body.replace(/\s+/g, " ").split(/(?<=[.!?])\s+/);
      let best,
        hi = 0;
      for (let line of lines) {
        if (line.length < 55 || line.length > 480 || seen.has(line)) continue;
        const score =
          Number(
            /assunto|objetivo|refere-se|trata-se|finalidade|presente (?:ofício|ação)|em resposta/i.test(
              line,
            ),
          ) *
            5 +
          Number(
            /pedido|objeto|requer|solicita|conclu|determino|regularização|decisão/i.test(
              line,
            ),
          ) *
            3 +
          Number(p <= 2);
        if (score > hi) {
          best = line;
          hi = score;
        }
      }
      if (best) {
        selected.push({ p, mode, quote: best, score: hi });
        seen.add(best);
      }
    }
    audit(r.u, "triagem", x.id);
    s.json({
      n,
      unclear,
      alerts,
      summary: selected
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .sort((a, b) => a.p - b.p),
    });
  });
  db.exec(
    "CREATE TABLE IF NOT EXISTS bookmarks(uid INTEGER,item INTEGER,rev INTEGER,p INTEGER,stamp INTEGER,PRIMARY KEY(uid,item,rev,p))",
  );
  app.post("/api/mark", (r, s) => {
    const { id, p, rev } = r.body;
    const x = access(id, r.u);
    if (!x || !identify(x, r.u)) return s.sendStatus(403);
    if (x.rev !== rev || !Number.isSafeInteger(p) || p <= 0)
      return s.sendStatus(409);
    let args = [r.u.id, x.id, x.rev, p];
    const removed = sql(
      "DELETE FROM bookmarks WHERE uid=? AND item=? AND rev=? AND p=?",
    ).run(...args).changes;
    if (!removed)
      sql("INSERT INTO bookmarks VALUES(?,?,?,?,?)").run(...args, Date.now());
    s.json(!removed);
  });
  app.get("/api/marks", (r, s) => {
    let a = sql(
      "SELECT item,rev,p FROM bookmarks WHERE uid=? ORDER BY stamp DESC",
    ).all(r.u.id);
    s.json(
      a.filter((y) => {
        let x = access(y.item, r.u);
        return x && x.rev === y.rev && identify(x, r.u);
      }),
    );
  });

  app.get("/api/coverage", (r, s) => {
    let docs = scope(r.u).filter((x) => x.doc);
    s.json({ docs: docs.length, pages: docs.reduce((n, x) => n + x.n, 0) });
  });
  app.get("/api/read/:id/:p", (r, s) => {
    const x = access(r.params.id, r.u),
      d = x && identify(x, r.u);
    if (!d) return s.sendStatus(403);
    const p = Number(r.params.p);
    if (!Number.isSafeInteger(p) || p < 1) return s.sendStatus(400);
    let page = d.doc
      ? c
          .prepare("SELECT body,mode FROM sheets WHERE doc=? AND p=?")
          .get(d.doc, p)
      : sql(
          "SELECT content body,coalesce(method,'texto') mode FROM pages LEFT JOIN extracted USING(file,page) WHERE file=? AND page=?",
        ).get(d.file, p);
    if (!page) return s.sendStatus(404);
    const n =
      d.n || sql("SELECT max(page) AS n FROM pages WHERE file=?").get(d.file).n;
    audit(r.u, "leitura", x.id);
    const saved = !!sql(
      "SELECT 1 FROM bookmarks WHERE uid=? AND item=? AND rev=? AND p=?",
    ).get(r.u.id, x.id, x.rev, p);
    s.json({
      ...page,
      p,
      n,
      saved,
      sha: d.doc ? docs.get(d.doc).sha : null,
      checks: actions(page.body),
    });
  });
  app.post("/api/text", (r, s) => {
    let q = flat(r.body.term || "")
        .slice(0, 200)
        .trim(),
      t = terms(q);
    if (!t.length) return s.json([]);
    const ids = Array.isArray(r.body.ids) ? r.body.ids : null;
    const visible = scope(r.u, ids),
      map = new Map(visible.filter((x) => x.doc).map((x) => [x.doc, x.id]));
    let hits = [];
    if (c && map.size) {
      const vec = r.u.id === 1 ? queryVector(c, t) : null;
      const restrict = JSON.stringify([...map.keys()]);
      const exact = r.body.exact === true;
      let query = exact
        ? '"' + (q.match(/[a-z0-9]+/g) || []).join(" ") + '"'
        : t.map((w) => '"' + w + '"' + (w.length >= 5 ? "*" : "")).join(" OR ");
      let rows = c
        .prepare(
          `SELECT s.id,s.doc,s.p,s.body,s.mode,s.vec,bm25(terms) AS weight FROM terms JOIN sheets s ON s.id=terms.rowid WHERE terms MATCH ? AND s.doc IN (SELECT value FROM json_each(?)) ORDER BY weight LIMIT 260`,
        )
        .all(query, restrict);
      for (let row of rows) {
        if (exact && !flat(row.body).includes(q)) continue;
        hits.push(
          evidence(
            {
              ...row,
              id: map.get(row.doc),
              rank: Math.min(2, -row.weight / 8),
              sim: cosine(vec, row.vec),
            },
            t,
            q,
          ),
        );
      }
    }
    for (let x of visible.filter((x) => x.file)) {
      let rows = sql(
        "SELECT page p,content body,coalesce(method,'texto') mode FROM pages LEFT JOIN extracted USING(file,page) WHERE page>0 AND file=? AND " +
          (r.body.exact
            ? "instr(flat,?)>0"
            : t.map(() => "instr(flat,?)>0").join(" OR ")) +
          " LIMIT 100",
      ).all(x.file, ...(r.body.exact ? [q] : t));
      for (let row of rows)
        hits.push(evidence({ ...row, id: x.id, sim: 0 }, t, q));
    }
    audit(r.u, "consulta");
    const seen = new Set();
    s.json(
      hits
        .sort((a, b) => b.score - a.score)
        .filter((x) => {
          let h = flat(x.snippet).replace(/\s+/g, " ") + x.id;
          if (seen.has(h)) return false;
          seen.add(h);
          return true;
        })
        .slice(0, 60)
        .map(({ score, ...x }) => ({ ...x, checks: actions(x.snippet) })),
    );
  });
}
