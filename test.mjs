import { TOTP } from "otpauth";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import { tmpdir } from "node:os";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
const dir = fs.mkdtempSync(tmpdir() + "/achai-"),
  origin = "http://127.0.0.1:32451";
const url = "https://example.org/documento.pdf";
const key = createHash("sha256").update(url).digest("hex");
let idx = new DatabaseSync(dir + "/corpus.sqlite");
idx.exec(
  "CREATE TABLE docs(key,sha,n);CREATE TABLE sheets(id INTEGER PRIMARY KEY,doc,p,mode,body,vec);CREATE VIRTUAL TABLE terms USING fts5(body);CREATE TABLE vocabulary(word,idf,vec)",
);
idx.prepare("INSERT INTO docs VALUES(?,?,?)").run(key, "demo", 1);
let example = "Esta matrícula tem prazo de dez dias.";
idx.prepare("INSERT INTO sheets VALUES(1,?,1,'OCR',?,null)").run(key, example);
idx.prepare("INSERT INTO terms VALUES(?)").run(example);
idx.close();
fs.writeFileSync(dir + "/visit.json", "[]");
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, ACHAI_DATA: dir, PORT: "32451", PUBLIC_ORIGIN: "" },
});
try {
  await once(server.stdout, "data");
  function client() {
    let cookie = "";
    return async (p, b, status = 200) => {
      let file = b instanceof FormData;
      let r = await fetch(origin + "/api/" + p, {
        method: b ? "POST" : "GET",
        headers: {
          cookie,
          origin,
          "X-Achai": "1",
          ...(!file ? { "Content-Type": "application/json" } : {}),
        },
        body: !b ? undefined : file ? b : JSON.stringify(b),
      });
      assert.equal(r.status, status, p);
      if (r.headers.get("set-cookie"))
        cookie = r.headers.get("set-cookie").split(";")[0];
      if (status === 200) return p.startsWith("file/") ? r.text() : r.json();
    };
  }
  let a = client(),
    b = client(),
    c = client(),
    password = "password-for-tests-only";
  await a("list", null, 401);
  await a("login", { password });
  let code = await a("invite", {
    name: "Adriano",
    role: "Coordenação · Jurídico",
    face: 1,
  });
  await b("login", { password, code });
  await c("login", { password, code }, 401);
  await b("dev", null, 403);
  await a("dev?source=.env", null, 403);
  await b("management");
  await a("management", null, 403);
  await a("directives", { area: "Social", body: "teste" }, 403);
  await b("directives", { area: "Jurídico", body: "teste" });
  const visitFixture = {
    project: "Teste",
    body: { 1: "Teste", 26: "3", "12a": "Não", 60: "Equipe" },
    state: "Rascunho",
  };
  const { id } = await a("visit", visitFixture);
  assert.equal((await a("social")).n, 0);
  await b("visit/" + id, null, 403);
  await b("visit", { ...visitFixture, id, rev: 1 }, 409);
  await a("visit", { ...visitFixture, id, rev: 1, state: "Concluída" });
  await a("visit", { ...visitFixture, id, rev: 1 }, 409);
  assert.equal((await a("social")).members, 3);
  assert.equal((await b("social")).n, 0);
  let item = {
    type: "Documento",
    area: "Social",
    project: "Caso",
    title: "Teste",
    shared: [],
  };
  let save = (api, x, status, file) => {
    let f = new FormData();
    f.set("payload", JSON.stringify(x));
    if (file) f.set("upload", new Blob(["jurídico teste"]), "arquivo.txt");
    return api("save", f, status);
  };
  await save(a, item, 200, true);
  assert.equal((await b("list")).items.length, 0);
  await b("file/1", null, 403);
  await b("case", { project: "Caso" }, 404);
  await b("preview/1", null, 403);
  for (
    let i = 0;
    i < 30 && !(await a("text", { term: "juridico" })).length;
    i++
  )
    await wait(100);
  assert.equal((await a("text", { term: "juridico" })).length, 1);
  assert.equal((await b("text", { term: "juridico" })).length, 0);
  let x = (await a("list")).items[0];
  x.shared = [2];
  await save(a, x);
  assert.equal(await b("file/1"), "jurídico teste");
  await save(a, x, 409);
  await save(b, x, 403);
  await b("versions/1", null, 403);
  await a("history", { term: "privado" });
  assert.equal((await b("list")).history.length, 0);
  await save(a, { ...x, rev: 2, shared: [] });
  await b("file/1", null, 403);
  await b("case", { project: "Caso" }, 404);
  await b("preview/1", null, 403);
  assert.equal((await b("list")).items.length, 0);
  assert.equal((await a("versions/1")).length, 2);
  const entry = {
    url,
    title: "Documento.pdf",
    type: "Drive",
    area: "Jurídico",
    shared: [2],
  };
  await save(a, entry);
  assert.equal((await b("text", { term: "matricula" })).length, 0);
  await b("read/2/1", null, 403);
  await b("brief/2", null, 403);
  await save(a, { ...entry, id: 2, rev: 1, allowText: true });
  assert.equal(
    (await b("text", { term: "matricula tem", exact: true })).length,
    1,
  );
  assert.equal(
    (await b("text", { term: "matricula dez", exact: true })).length,
    0,
  );
  assert.equal((await b("read/2/1")).body, example);
  assert.equal((await b("brief/2")).alerts["Prazo mencionado"].pages, 1);
  assert.equal(await b("mark", { id: 2, rev: 2, p: 1 }), true);
  assert.equal((await b("marks")).length, 1);
  assert.equal((await a("marks")).length, 0);
  await save(a, { ...entry, id: 2, rev: 2, allowText: false });
  await b("read/2/1", null, 403);
  assert.equal((await b("marks")).length, 0);
  await save(b, { ...entry, allowText: true, shared: [] });
  await b("read/3/1", null, 403);
  await a("factor/start", { password: "wrong" }, 403);
  let setup = await a("factor/start", { password });
  assert.ok(setup.qr.startsWith("data:image/png"));
  await a("factor/finish", { otp: "invalid" }, 400);
  // Isolated test account with an authenticator fixture. No live credentials.
  const fixture = new DatabaseSync(dir + "/achai.sqlite");
  const otp = new TOTP();
  fixture
    .prepare("INSERT INTO factor VALUES(1,?,?,0)")
    .run(otp.secret.base32, "unused");
  fixture.close();
  await a("out", {});
  await c("login", { name: "Daylan", password }, 401);
  const code2 = otp.generate();
  await c("login", { name: "Daylan", password, otp: code2 });
  await client()("login", { name: "Daylan", password, otp: code2 }, 401);
  await a("list", null, 401);
  console.log(
    "OK · contas, convite único, arquivos, índice, permissões, histórico, versões, conflito e revogação",
  );
} finally {
  server.kill();
  await once(server, "exit");
  fs.rmSync(dir, { recursive: true, force: true });
}
