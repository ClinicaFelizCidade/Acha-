import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import { tmpdir } from "node:os";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
const dir = fs.mkdtempSync(tmpdir() + "/achai-"),
  origin = "http://127.0.0.1:32451";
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
  let item = { type: "Documento", area: "Social", title: "Teste", shared: [] };
  let save = (api, x, status, file) => {
    let f = new FormData();
    f.set("payload", JSON.stringify(x));
    if (file) f.set("upload", new Blob(["jurídico teste"]), "arquivo.txt");
    return api("save", f, status);
  };
  await save(a, item, 200, true);
  assert.equal((await b("list")).items.length, 0);
  await b("file/1", null, 403);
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
  assert.equal((await b("list")).items.length, 0);
  assert.equal((await a("versions/1")).length, 2);
  await a("out", {});
  await a("list", null, 401);
  console.log(
    "OK · contas, convite único, arquivos, índice, permissões, histórico, versões, conflito e revogação",
  );
} finally {
  server.kill();
  await once(server, "exit");
  fs.rmSync(dir, { recursive: true, force: true });
}
