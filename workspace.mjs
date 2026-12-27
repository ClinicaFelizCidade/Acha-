import fs from "node:fs";
import multer from "multer";
import { loadImage, createCanvas } from "@napi-rs/canvas";
export function workspace({
  app,
  db,
  sql,
  dir,
  hash,
  access,
  admin,
  io,
  providers,
}) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS profiles(uid INTEGER PRIMARY KEY,display TEXT,photo BLOB);CREATE TABLE IF NOT EXISTS directives(area TEXT PRIMARY KEY,body TEXT,uid INTEGER,stamp INTEGER);CREATE TABLE IF NOT EXISTS responses(id INTEGER PRIMARY KEY,owner INTEGER,project TEXT,body TEXT,stamp INTEGER,rev INTEGER,state TEXT)",
  );
  const active = dir + "/visit.json",
    form = fs.existsSync(active) ? JSON.parse(fs.readFileSync(active)) : null;
  app.get("/api/instrument", (r, s) => s.json(form));
  app.get("/api/visits", (r, s) =>
    s.json(
      sql(
        "SELECT id,project,stamp,rev,state FROM responses WHERE owner=? ORDER BY stamp DESC",
      ).all(r.u.id),
    ),
  );
  app.get("/api/visit/:id", (r, s) => {
    let x = sql("SELECT * FROM responses WHERE id=? AND owner=?").get(
      +r.params.id,
      r.u.id,
    );
    if (!x) return s.sendStatus(403);
    s.json({ ...x, body: JSON.parse(x.body) });
  });
  app.post("/api/visit", (r, s) => {
    let { id, project, body, state, rev } = r.body;
    if (
      !form ||
      !body ||
      typeof body !== "object" ||
      !["Rascunho", "Concluída"].includes(state) ||
      typeof project !== "string" ||
      !project.trim() ||
      project.length > 300 ||
      !Object.keys(body).every(
        (k) =>
          /^(?:[1-9]|[1-5]\d|60)(?:[abcx])?$/.test(k) &&
          typeof body[k] === "string" &&
          body[k].length <= 5000,
      )
    )
      return s.sendStatus(400);
    if (state === "Concluída" && (!body[60] || !body[1]))
      return s.sendStatus(400);
    if (id) {
      if (
        !sql(
          "UPDATE responses SET body=?,project=?,state=?,rev=rev+1,stamp=? WHERE id=? AND owner=? AND rev=?",
        ).run(JSON.stringify(body), project, state, Date.now(), id, r.u.id, rev)
          .changes
      )
        return s.sendStatus(409);
    } else
      id = Number(
        sql(
          "INSERT INTO responses(owner,project,body,stamp,rev,state) VALUES(?,?,?,?,1,?)",
        ).run(r.u.id, project, JSON.stringify(body), Date.now(), state)
          .lastInsertRowid,
      );
    s.json({ id });
  });
  app.get("/api/social", (r, s) => {
    let rows = sql(
      "SELECT body,project FROM responses WHERE owner=? AND state='Concluída'",
    )
      .all(r.u.id)
      .filter((x) => !r.query.project || x.project === r.query.project)
      .map((x) => JSON.parse(x.body));
    const count = (k) => rows.filter((a) => a[k] === "Não").length;
    s.json({
      n: rows.length,
      households: rows.filter((a) => a[26]).length,
      members: rows.reduce((n, a) => n + (Number(a[26]) || 0), 0),
      services: ["12a", "12b", "12c"].map((k) => ({
        missing: count(k),
        base: rows.filter((a) => ["Sim", "Não"].includes(a[k])).length,
      })),
    });
  });
  app.post(
    "/api/profile",
    multer({ limits: { fileSize: 2000000, files: 1 } }).single("photo"),
    async (r, s) => {
      let display = String(r.body.display || "")
        .trim()
        .slice(0, 42);
      let photo =
        sql("SELECT photo FROM profiles WHERE uid=?").get(r.u.id)?.photo ||
        null;
      if (r.body.clear === "yes") photo = null;
      if (r.file) {
        const v = r.file.buffer;
        if (
          v.length < 24 ||
          !v.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")) ||
          v.readUInt32BE(16) > 512 ||
          v.readUInt32BE(20) > 512
        )
          return s.sendStatus(400);
        const img = await loadImage(v),
          cv = createCanvas(256, 256);
        cv.getContext("2d").drawImage(img, 0, 0, 256, 256);
        photo = cv.toBuffer("image/png");
      }
      sql("INSERT OR REPLACE INTO profiles VALUES(?,?,?)").run(
        r.u.id,
        display,
        photo,
      );
      s.json(true);
    },
  );
  app.get("/api/photo/:id", (r, s) => {
    let photo = sql("SELECT photo FROM profiles WHERE uid=?").get(
      +r.params.id,
    )?.photo;
    if (!photo) return s.sendStatus(404);
    s.type("png").send(Buffer.from(photo));
  });
  app.get("/api/directives", (r, s) =>
    s.json(sql("SELECT * FROM directives").all()),
  );
  app.post("/api/directives", (r, s) => {
    if (!admin(r.u)) return s.sendStatus(403);
    let { area, body } = r.body;
    if (
      (r.u.face !== 1 && !r.u.role.endsWith("· " + area)) ||
      typeof body !== "string" ||
      body.length > 600 ||
      ![
        "Jurídico",
        "Social",
        "Cartografia",
        "Territorial",
        "Mídias e TI",
      ].includes(area)
    )
      return s.sendStatus(403);
    sql("INSERT OR REPLACE INTO directives VALUES(?,?,?,?)").run(
      area,
      body,
      r.u.id,
      Date.now(),
    );
    io.emit("directives");
    s.json(true);
  });
  app.get("/api/management", (r, s) => {
    if (!admin(r.u)) return s.sendStatus(403);
    s.json(
      sql(
        "SELECT json_extract(body,'$.area') area,json_extract(body,'$.status') state,count(*) n FROM items WHERE json_extract(body,'$.type')='Demanda' GROUP BY area,state",
      )
        .all()
        .filter((x) => r.u.face === 1 || r.u.role.endsWith("· " + x.area)),
    );
  });
  const files = [
    "public/style.css",
    "public/app.js",
    "public/desk.js",
    "public/atlas.js",
    "cases.mjs",
    "research.mjs",
    "public/index.html",
  ];
  app.get("/api/dev", (r, s) => {
    if (r.u.id !== 1) return s.sendStatus(403);
    if (r.query.source) {
      if (!files.includes(r.query.source)) return s.sendStatus(403);
      return s.json(fs.readFileSync(r.query.source, "utf8"));
    }
    s.json({
      files,
      jobs: sql("SELECT state,count(*) n FROM jobs GROUP BY state").all(),
      version: "0.3",
      integrations: Object.keys(providers).filter(
        (k) => providers[k][0] && process.env[providers[k][1]],
      ),
    });
  });
  app.get("/api/layer/:id", (r, s) => {
    const x = access(r.params.id, r.u);
    if (!x || x.owner !== 1 || r.u.id !== 1) return s.sendStatus(403);
    const b = JSON.parse(x.body),
      path = dir + "/layers/" + hash(b.url || "");
    if (!fs.existsSync(path)) return s.sendStatus(404);
    s.type("application/json").send(fs.readFileSync(path));
  });
  app.get("/api/preview/:id", (r, s) => {
    let x = access(r.params.id, r.u);
    if (!x) return s.sendStatus(403);
    let { file, filename } = JSON.parse(x.body);
    let format = {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
      txt: "text/plain",
      pdf: "application/pdf",
    }[filename?.split(".").at(-1).toLowerCase()];
    if (!file || typeof format !== "string" || !/^[a-f0-9]{48}$/.test(file))
      return s.sendStatus(400);
    s.set(
      "Content-Security-Policy",
      "default-src 'none'; frame-ancestors 'self'; sandbox",
    );
    s.type(format).send(fs.readFileSync(dir + "/" + file));
  });
  for (let [k, p] of Object.entries({
    pdf: "pdfjs-dist/build/pdf.min.mjs",
    pdfworker: "pdfjs-dist/build/pdf.worker.min.mjs",
    shp: "shpjs/dist/shp.esm.min.js",
    kml: "@tmcw/togeojson/dist/togeojson.es.mjs",
    zip: "fflate/esm/browser.js",
  }))
    app.get("/api/" + k + ".js", (r, s) =>
      s.type("text/javascript").sendFile(process.cwd() + "/node_modules/" + p),
    );
}
