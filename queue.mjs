import { fork } from "node:child_process";
import fs from "node:fs";
export function queue({ db, sql, norm, dir }) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS jobs(file TEXT PRIMARY KEY, kind TEXT, next INTEGER DEFAULT 1, state TEXT DEFAULT 'fila')",
  );
  let busy = false;
  function run() {
    if (busy) return;
    const job = sql(
      "SELECT * FROM jobs WHERE state='fila' ORDER BY rowid LIMIT 1",
    ).get();
    if (!job) return;
    busy = true;
    const { file, kind, next } = job;
    const child = fork(
      "./indexer.mjs",
      [dir + "/" + file, kind, String(next)],
      { silent: true, execArgv: ["--max-old-space-size=512"], env: {} },
    );
    child.stdout.resume();
    child.stderr.resume();
    let timer,
      finished = false;
    function reset() {
      clearTimeout(timer);
      timer = setTimeout(() => child.kill(), 120000);
    }
    const status = (msg) =>
      sql("INSERT OR REPLACE INTO pages VALUES(?,0,?,?)").run(file, msg, "");
    reset();
    child.on("message", ({ i, n, method, body, done }) => {
      reset();
      if (done) {
        let missing = sql(
          "SELECT count(*) k FROM extracted WHERE file=? AND method IN ('sem texto','revisar')",
        ).get(file).k;
        status(
          missing
            ? "Processado · " + missing + " página(s) a revisar"
            : "Texto pesquisável",
        );
        sql("DELETE FROM jobs WHERE file=?").run(file);
        finished = true;
        return;
      }
      db.exec("BEGIN");
      try {
        sql("INSERT OR REPLACE INTO pages VALUES(?,?,?,?)").run(
          file,
          i,
          body,
          norm(body),
        );
        sql("INSERT OR REPLACE INTO extracted VALUES(?,?,?)").run(
          file,
          i,
          method,
        );
        sql("UPDATE jobs SET next=? WHERE file=?").run(i + 1, file);
        status("Processando página " + i + " de " + n);
        db.exec("COMMIT");
      } catch {
        db.exec("ROLLBACK");
        child.kill();
      }
    });
    child.once("exit", () => {
      clearTimeout(timer);
      if (!finished) {
        status("Interrompido · confira o arquivo");
        sql("UPDATE jobs SET state='falha' WHERE file=?").run(file);
      }
      busy = false;
      setImmediate(run);
    });
  }
  setImmediate(run);
  return (file, kind) => {
    sql("INSERT OR IGNORE INTO jobs(file,kind) VALUES(?,?)").run(file, kind);
    run();
  };
}
