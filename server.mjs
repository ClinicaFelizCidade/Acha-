import { workspace } from "./workspace.mjs";
import { factor } from "./factor.mjs";
import compression from "compression";
import { research } from "./research.mjs";
import { queue } from "./queue.mjs";
import path from "node:path";
import express from "express";
import multer from "multer";
import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { Server } from "socket.io";
import fs from "node:fs";
import {
  randomBytes,
  createHash,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { area, length } from "./spatial.mjs";
process.umask(0o077);
const dir = process.env.ACHAI_DATA || "data",
  origin = process.env.PUBLIC_ORIGIN,
  app = express(),
  server = createServer(app);
fs.mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(dir + "/achai.sqlite"),
  sql = (q) => db.prepare(q),
  token = () => randomBytes(24).toString("hex"),
  hash = (s) => createHash("sha256").update(s).digest("hex");
db.exec(`PRAGMA journal_mode=WAL;PRAGMA secure_delete=ON;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT UNIQUE,salt TEXT,pw TEXT,role TEXT,face INTEGER,prefs TEXT DEFAULT '{}');
CREATE TABLE IF NOT EXISTS sessions(k TEXT PRIMARY KEY,uid INTEGER,expires INTEGER);
CREATE TABLE IF NOT EXISTS invites(k TEXT PRIMARY KEY,name TEXT,role TEXT,face INTEGER,expires INTEGER);
CREATE TABLE IF NOT EXISTS items(id INTEGER PRIMARY KEY,owner INTEGER,body TEXT,rev INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS versions(item INTEGER,rev INTEGER,body TEXT,stamp INTEGER);
CREATE TABLE IF NOT EXISTS grants(item INTEGER,uid INTEGER,PRIMARY KEY(item,uid));
CREATE TABLE IF NOT EXISTS logs(uid INTEGER,term TEXT,stamp INTEGER);
CREATE TABLE IF NOT EXISTS stars(uid INTEGER,item INTEGER,PRIMARY KEY(uid,item));`);
const admin = (u) => u.role.startsWith("Coordenação"),
  first = () => !sql("SELECT id FROM users LIMIT 1").get();
function user(r) {
  return sql(
    "SELECT id,name,face,role,prefs FROM users JOIN sessions ON uid=id WHERE k=? AND expires>?",
  ).get(
    hash(r.headers.cookie?.match(/(?:^|; )achai=([a-f0-9]+)/)?.[1] || ""),
    Date.now(),
  );
}
const io = new Server(server, {
  maxHttpBufferSize: 120000,
  allowRequest: (r, cb) =>
    cb(null, r.headers.origin === (origin || "http://" + r.headers.host)),
});
app.use(
  compression({
    filter: (r, s) =>
      r.path.startsWith("/api/factor") ? false : compression.filter(r, s),
  }),
);
app.disable("x-powered-by");
app.use((r, s, next) => {
  s.set({
    "Content-Security-Policy":
      "default-src 'self'; frame-ancestors 'none'; object-src 'none'; frame-src 'self' blob:; img-src 'self' data: blob: https://tile.openstreetmap.org; style-src 'self' 'unsafe-inline'; media-src 'self' blob:",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  });
  if (
    r.method === "POST" &&
    (r.get("X-Achai") !== "1" ||
      r.get("Origin") !== (origin || "http://" + r.headers.host))
  )
    return s.sendStatus(403);
  if (origin && new URL(origin).host !== r.headers.host)
    return s.sendStatus(403);
  if (origin && !origin.startsWith("https://")) return s.sendStatus(403);
  if (!origin && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(r.headers.host))
    return s.sendStatus(403);
  next();
});
app.use((r, s, next) => {
  if (
    !/^\/(?:|index\.html|app\.js|desk\.js|style\.css|logo\.svg|inversa\.svg|clinica\.webp|rio\.webp|Achai[\w-]+\.woff2)$/i.test(
      r.path,
    ) &&
    !r.path.startsWith("/api/") &&
    !r.path.startsWith("/leaf/") &&
    r.path !== "/icons.js" &&
    !user(r)
  )
    return s.sendStatus(401);
  if (/\.webp$/i.test(r.path)) s.set("Cache-Control", "private, no-cache");
  next();
});
app.use(express.static("public"), express.json({ limit: "2mb" }));
app.get("/icons.js", (r, s) =>
  s.sendFile(process.cwd() + "/node_modules/lucide/dist/umd/lucide.min.js"),
);
app.use("/leaf", express.static("node_modules/leaflet/dist"));
app.use("/api", (r, s, next) => {
  s.set("Cache-Control", "no-store");
  r.u = user(r);
  if (!r.u && !["/me", "/login"].includes(r.path)) return s.sendStatus(401);
  next();
});
const providers = {
  GPT: ["https://api.openai.com/v1/chat/completions", "OPENAI_KEY"],
  Grok: ["https://api.x.ai/v1/chat/completions", "XAI_KEY"],
  Gemini: [
    "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    "GEMINI_KEY",
  ],
  Claude: ["https://api.anthropic.com/v1/messages", "ANTHROPIC_KEY"],
  Manus: ["https://api.manus.ai/v1/tasks", "MANUS_KEY"],
  Muse: [process.env.MUSE_COMPAT_URL, "MUSE_KEY"],
  Local: [process.env.LOCAL_URL, "LOCAL_KEY"],
};
const second = factor({ app, sql, db, hash, token, io });
app.get("/api/me", (r, s) =>
  s.json({
    user: r.u ? { ...r.u, factor: second.active(r.u.id) } : null,
    first: first(),
    providers: Object.keys(providers).filter(
      (k) => providers[k][0] && process.env[providers[k][1]],
    ),
  }),
);
const attempts = new Map();
app.post("/api/login", (r, s) => {
  let { name, password, code } = r.body,
    now = Date.now(),
    ip = r.ip;
  let a = (attempts.get(ip) || []).filter((t) => now - t < 60000);
  if (a.length >= 12) return s.sendStatus(429);
  attempts.set(ip, [...a, now]);
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 200
  )
    return s.sendStatus(400);
  let init = first(),
    v = init
      ? { name: "Daylan", role: "IC · Mídias e TI", face: 0 }
      : sql("SELECT * FROM invites WHERE k=? AND expires>?").get(
          hash(String(code)),
          now,
        );
  if (
    init &&
    origin &&
    (!process.env.SETUP_CODE || code !== process.env.SETUP_CODE)
  )
    return s.sendStatus(403);
  if (v) {
    name = v.name;
    let salt = token();
    db.exec("BEGIN");
    try {
      sql("INSERT INTO users(name,salt,pw,role,face) VALUES(?,?,?,?,?)").run(
        name,
        salt,
        scryptSync(password, salt, 64).toString("hex"),
        v.role,
        v.face,
      );
      if (!init) sql("DELETE FROM invites WHERE k=?").run(hash(code));
      if (init && fs.existsSync(dir + "/drive.json"))
        for (let x of JSON.parse(fs.readFileSync(dir + "/drive.json")))
          sql("INSERT INTO items(owner,body) VALUES(1,?)").run(
            JSON.stringify(x),
          );
      db.exec("COMMIT");
    } catch {
      db.exec("ROLLBACK");
      return s.sendStatus(409);
    }
  }
  let u = sql("SELECT * FROM users WHERE name=? COLLATE NOCASE").get(
    String(name),
  );
  if (
    !u ||
    !timingSafeEqual(Buffer.from(u.pw, "hex"), scryptSync(password, u.salt, 64))
  )
    return s.sendStatus(401);
  if (!second.verify(u, r.body.otp)) return s.sendStatus(401);
  let key = token();
  sql("INSERT INTO sessions VALUES(?,?,?)").run(
    hash(key),
    u.id,
    now + 43200000,
  );
  s.cookie("achai", key, {
    httpOnly: true,
    secure: !!origin,
    sameSite: "strict",
    maxAge: 43200000,
  }).json(true);
});
app.post("/api/out", (r, s) => {
  sql("DELETE FROM sessions WHERE uid=?").run(r.u.id);
  io.in("u" + r.u.id).disconnectSockets();
  s.json(true);
});
app.post("/api/invite", (r, s) => {
  if (!admin(r.u) && r.u.id !== 1) return s.sendStatus(403);
  let { name, role, face } = r.body,
    k = token();
  if (
    !admin(r.u) &&
    (face !== 1 || name !== "Adriano" || role !== "Coordenação · Jurídico")
  )
    return s.sendStatus(403);
  if (
    !Number.isInteger(face) ||
    face < 1 ||
    face > 13 ||
    name !==
      [
        "Daylan",
        "Adriano",
        "Anderson",
        "Esner",
        "João",
        "Mariana",
        "Giovana",
        "Francisca",
        "Markus",
        "Elianderson",
        "Carlos",
        "Nathalia",
        "Tiago",
        "Manuella",
      ][face] ||
    role !==
      [
        "IC · Mídias e TI",
        "Coordenação · Jurídico",
        "Coordenação · Social",
        "Coordenação · Territorial",
        "Coordenação · Cartografia",
        "Direito",
        "Jurídico",
        "Social",
        "Territorial",
        "Cartografia",
        "Social",
        "Social",
        "Ciências Sociais",
        "Arquitetura",
      ][face]
  )
    return s.sendStatus(400);
  if (sql("SELECT id FROM users WHERE face=?").get(face))
    return s.sendStatus(409);
  sql("DELETE FROM invites WHERE face=?").run(face);
  if (
    !name?.trim() ||
    !role ||
    !Number.isInteger(face) ||
    face < 0 ||
    face > 13 ||
    (!admin(r.u) &&
      role.startsWith("Coordenação") &&
      sql("SELECT id FROM users WHERE role LIKE 'Coordenação%'").get())
  )
    return s.sendStatus(400);
  sql("INSERT INTO invites VALUES(?,?,?,?,?)").run(
    hash(k),
    name.trim(),
    role,
    face,
    Date.now() + 86400000,
  );
  s.json(k);
});
const access = (id, u) =>
  sql(
    "SELECT * FROM items WHERE id=? AND (owner=? OR EXISTS(SELECT 1 FROM grants WHERE item=items.id AND uid=?))",
  ).get(+id, u.id, u.id);
const grants = (id) =>
  sql("SELECT uid FROM grants WHERE item=?")
    .all(id)
    .map((a) => a.uid);
const aliases = fs.existsSync(dir + "/labels.json")
  ? JSON.parse(fs.readFileSync(dir + "/labels.json"))
  : {};
function data(x, u) {
  let b = JSON.parse(x.body);
  delete b.file;
  delete b.alias;
  if (b.url && x.owner === 1 && u.id === 1 && b.type === "Drive")
    b.alias = aliases[hash(b.url)];

  return {
    ...b,
    id: x.id,
    owner: x.owner,
    rev: x.rev,
    shared: x.owner === u.id ? grants(x.id) : [],
  };
}
app.get("/api/ice/:id", (r, s) => {
  const x = access(r.params.id, r.u);
  if (!x || JSON.parse(x.body).type !== "Reunião") return s.sendStatus(403);
  s.json(JSON.parse(process.env.ICE_SERVERS || "[]"));
});
app.get("/api/list", (r, s) => {
  let uid = r.u.id;
  s.json({
    people: sql(
      "SELECT id,name,face,role,display,photo IS NOT NULL hasPhoto FROM users LEFT JOIN profiles ON users.id=profiles.uid",
    ).all(),
    history: sql(
      "SELECT term,count(*) n FROM logs WHERE uid=? GROUP BY term ORDER BY max(stamp) DESC LIMIT 30",
    ).all(uid),
    stars: sql("SELECT item FROM stars WHERE uid=?")
      .all(uid)
      .map((x) => x.item),
    items: sql(
      "SELECT * FROM items WHERE owner=? OR id IN (SELECT item FROM grants WHERE uid=?) ORDER BY id DESC",
    )
      .all(uid, uid)
      .map((x) => data(x, r.u)),
  });
});
app.post("/api/prefs", (r, s) => {
  sql("UPDATE users SET prefs=? WHERE id=?").run(
    JSON.stringify(r.body),
    r.u.id,
  );
  s.json(true);
});
app.post("/api/history", (r, s) => {
  let t = String(r.body.term || "")
    .trim()
    .slice(0, 160);
  if (t) sql("INSERT INTO logs VALUES(?,?,?)").run(r.u.id, t, Date.now());
  else sql("DELETE FROM logs WHERE uid=?").run(r.u.id);
  s.json(true);
});
app.post("/api/star", (r, s) => {
  let id = +r.body.id;
  if (!access(id, r.u)) return s.sendStatus(403);
  if (!sql("DELETE FROM stars WHERE uid=? AND item=?").run(r.u.id, id).changes)
    sql("INSERT INTO stars VALUES(?,?)").run(r.u.id, id);
  s.json(true);
});
db.exec(
  "CREATE TABLE IF NOT EXISTS pages(file TEXT,page INTEGER,content TEXT,flat TEXT,PRIMARY KEY(file,page))",
);
const norm = (t) =>
  String(t)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
research({ app, sql, db, dir, access });
const index = queue({ db, sql, dir, norm });
workspace({ app, db, sql, dir, hash, access, admin, io, providers });
app.get("/api/index/:id", (r, s) => {
  let x = access(r.params.id, r.u);
  if (!x) return s.sendStatus(403);
  let b = JSON.parse(x.body);
  s.json(
    sql("SELECT content FROM pages WHERE file=? AND page=0").get(b.file || "")
      ?.content || "Índice indisponível ou em processamento",
  );
});
app.post(
  "/api/save",
  multer({
    limits: { fileSize: 40000000, fieldSize: 2000000 },
    storage: multer.memoryStorage(),
  }).single("upload"),
  (r, s) => {
    let b = JSON.parse(r.body.payload),
      id = +b.id,
      old = id && access(id, r.u);
    if (id && old?.owner !== r.u.id) return s.sendStatus(403);
    if (id && old.rev !== b.rev) return s.sendStatus(409);
    if (!b.title?.trim() || (b.url && !/^https:\/\//i.test(b.url)))
      return s.sendStatus(400);
    if (
      !Array.isArray(b.shared ?? []) ||
      b.shared === null ||
      typeof b.title !== "string" ||
      (b.url && typeof b.url !== "string")
    )
      return s.sendStatus(400);
    let { shared = [], rev, owner, ...item } = b;
    if (
      !shared.every(Number.isSafeInteger) ||
      shared.length > 14 ||
      b.title.length > 700 ||
      (typeof b.notes === "object" && b.notes !== null)
    )
      return s.sendStatus(400);
    if (b.url) {
      try {
        let url = new URL(b.url);
        if (url.protocol !== "https:" || url.username || url.password)
          return s.sendStatus(400);
      } catch {
        return s.sendStatus(400);
      }
    }
    delete item.alias;
    delete item.id;
    delete item.file;
    delete item.filename;
    if (old) {
      let prev = JSON.parse(old.body);
      item.file = prev.file;
      item.filename = prev.filename;
    }
    if (r.file) {
      item.file = token();
      item.filename = r.file.originalname;
      fs.writeFileSync(dir + "/" + item.file, r.file.buffer);
    }
    item.date = new Date().toISOString().slice(0, 10);
    if (item.geo) {
      item.ha = area(item.geo) / 10000;
      item.km = length(item.geo);
    }
    if (
      ![
        "Documento",
        "Demanda",
        "Reunião",
        "Mapa",
        "Visita",
        "Gleba",
        "Publicação",
        "Drive",
      ].includes(item.type)
    )
      return s.sendStatus(400);
    if (
      old &&
      JSON.parse(old.body).type === "Reunião" &&
      item.type !== "Reunião"
    )
      io.in("r" + id).disconnectSockets();
    if (!Array.isArray(shared) || !shared.every(Number.isSafeInteger))
      return s.sendStatus(400);
    item.allowText = item.allowText === true && r.u.id === 1 && !item.file;
    let body = JSON.stringify(item),
      prior = old ? grants(id) : [];
    db.exec("BEGIN");
    try {
      if (old) {
        sql("INSERT INTO versions VALUES(?,?,?,?)").run(
          id,
          rev,
          old.body,
          Date.now(),
        );
        sql("UPDATE items SET body=?,rev=rev+1 WHERE id=?").run(body, id);
      } else
        id = Number(
          sql("INSERT INTO items(owner,body) VALUES(?,?)").run(r.u.id, body)
            .lastInsertRowid,
        );
      sql("DELETE FROM grants WHERE item=?").run(id);
      for (let uid of shared)
        sql(
          "INSERT OR IGNORE INTO grants SELECT ?,id FROM users WHERE id=? AND id<>?",
        ).run(id, uid, r.u.id);
      sql("INSERT INTO audit VALUES(?,?,?,?)").run(
        r.u.id,
        old ? "alteração" : "criação",
        id,
        Date.now(),
      );
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    if (r.file && /\.(pdf|docx|txt)$/i.test(item.filename))
      index(item.file, item.filename.split(".").pop().toLowerCase());
    for (let uid of new Set([...prior, ...grants(id), r.u.id]))
      io.to("u" + uid).emit("changed");
    for (let uid of prior.filter(
      (u) =>
        !grants(id).includes(u) ||
        (old && JSON.parse(old.body).allowText && !item.allowText),
    ))
      io.in("u" + uid).disconnectSockets();
    s.json({ id });
  },
);
app.get("/api/versions/:id", (r, s) => {
  let x = access(r.params.id, r.u);
  if (x?.owner !== r.u.id) return s.sendStatus(403);
  s.json(
    sql("SELECT body,rev,stamp FROM versions WHERE item=? ORDER BY rev DESC")
      .all(x.id)
      .map((y) => ({
        ...data({ ...y, id: x.id, owner: x.owner }, r.u),
        stamp: y.stamp,
      })),
  );
});
app.get("/api/file/:id", (r, s) => {
  let x = access(r.params.id, r.u);
  if (!x) return s.sendStatus(403);
  if (r.query.rev && x.owner === r.u.id)
    x = sql("SELECT body FROM versions WHERE item=? AND rev=?").get(
      x.id,
      +r.query.rev,
    );
  let b = JSON.parse(x.body);
  if (!b.file) return s.sendStatus(404);
  if (!/^[a-f0-9]{48}$/.test(b.file)) return s.sendStatus(400);
  sql("INSERT INTO audit VALUES(?,?,?,?)").run(
    r.u.id,
    "download",
    x.id || +r.params.id,
    Date.now(),
  );
  s.download(path.resolve(dir, b.file), b.filename);
});
app.post("/api/ask", async (r, s) => {
  let { provider, model, prompt } = r.body,
    [url, key] = Object.hasOwn(providers, provider) ? providers[provider] : [],
    secret = process.env[key];
  if (
    !url ||
    !secret ||
    !model ||
    typeof prompt !== "string" ||
    !prompt.trim() ||
    prompt.length > 12000 ||
    typeof model !== "string" ||
    model.length > 160
  )
    return s.sendStatus(400);
  if (provider === "Manus") {
    const ans = await fetch(url, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(35000),
      headers: { API_KEY: secret, "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: String(prompt).slice(0, 12000),
        agentProfile: model,
      }),
    });
    if (!ans.ok) return s.sendStatus(502);
    let j = await ans.json();
    return s.json(
      "Tarefa criada no Manus · " + String(j.task_url || j.task_id || j.id),
    );
  }
  let claude = provider === "Claude",
    resp = await fetch(url, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(45000),
      headers: {
        "Content-Type": "application/json",
        ...(claude
          ? { "x-api-key": secret, "anthropic-version": "2023-06-01" }
          : { Authorization: "Bearer " + secret }),
      },
      body: JSON.stringify({
        model,
        max_tokens: 1200,
        messages: [{ role: "user", content: String(prompt).slice(0, 12000) }],
      }),
    });
  if (!resp.ok) return s.sendStatus(502);
  let j = await resp.json();
  s.json(claude ? j.content[0].text : j.choices[0].message.content);
});
io.use((s, next) => {
  s.u = user(s.request);
  next(s.u ? undefined : Error("Sessão"));
});
io.on("connection", (s) => {
  s.join("u" + s.u.id);
  let last = 0;
  s.on("react", (kind) => {
    if (
      !s.room ||
      !["wow", "think", "laugh", "team"].includes(kind) ||
      Date.now() - last < 700 ||
      !user(s.request)
    )
      return;
    last = Date.now();
    io.to(s.room).emit("reaction", s.u.name, kind);
  });
  const expiry = setInterval(() => {
    if (!user(s.request)) s.disconnect(true);
  }, 30000);
  s.once("disconnect", () => clearInterval(expiry));
  s.on("enter", (id) => {
    let row = access(id, s.u);
    if (!row || JSON.parse(row.body).type !== "Reunião" || s.room) return;
    s.room = "r" + row.id;
    s.join(s.room);
    s.to(s.room).emit("peer", s.id, s.u.name);
    for (let other of io.sockets.adapter.rooms.get(s.room))
      if (other !== s.id)
        s.emit("present", other, io.sockets.sockets.get(other).u.name);
  });
  s.on("signal", (to, msg) => {
    if (
      s.room &&
      io.sockets.sockets.get(to)?.room === s.room &&
      user(s.request)
    )
      io.to(to).emit("signal", s.id, msg, s.u.name);
  });
  s.on("disconnect", () => {
    if (s.room) s.to(s.room).emit("gone", s.id);
  });
});
app.use((e, r, s, next) =>
  s
    .status(400)
    .json({ error: "Confira os campos, o formato e o tamanho do arquivo." }),
);
server.listen(Number(process.env.PORT || 3000), "127.0.0.1", () =>
  console.log("Achaí disponível em loopback"),
);
