import { TOTP, Secret } from "otpauth";
import QRCode from "qrcode";
import { scryptSync, timingSafeEqual } from "node:crypto";
export function factor({ app, sql, db, hash, token, io }) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS factor(uid INTEGER PRIMARY KEY,secret TEXT,recovery TEXT,last INTEGER)",
  );
  const pending = new Map(),
    tries = new Map();
  const active = (id) => !!sql("SELECT uid FROM factor WHERE uid=?").get(id);
  function totp(name, secret) {
    return new TOTP({
      issuer: "Achaí",
      label: name,
      secret: Secret.fromBase32(secret),
      digits: 6,
      period: 30,
    });
  }
  function verify(u, otp) {
    const record = sql("SELECT * FROM factor WHERE uid=?").get(u.id);
    if (!record) return true;
    if (typeof otp !== "string") return false;
    if (record.recovery === hash(otp)) {
      db.exec("BEGIN");
      sql("DELETE FROM factor WHERE uid=?").run(u.id);
      sql("DELETE FROM sessions WHERE uid=?").run(u.id);
      db.exec("COMMIT");
      io.in("u" + u.id).disconnectSockets();
      return true;
    }
    let now = Date.now(),
      delta = totp(u.name, record.secret).validate({
        token: otp,
        window: 1,
        timestamp: now,
      });
    if (delta === null) return false;
    let step = Math.floor(now / 30000) + delta;
    return !!sql("UPDATE factor SET last=? WHERE uid=? AND last<?").run(
      step,
      u.id,
      step,
    ).changes;
  }
  app.post("/api/factor/start", async (r, s) => {
    let u = r.u,
      now = Date.now(),
      recent = (tries.get(u.id) || []).filter((t) => now - t < 60000);
    if (recent.length >= 5) return s.sendStatus(429);
    tries.set(u.id, [...recent, now]);
    let row = sql("SELECT pw,salt FROM users WHERE id=?").get(u.id);
    if (
      active(u.id) ||
      typeof r.body.password !== "string" ||
      !timingSafeEqual(
        Buffer.from(row.pw, "hex"),
        scryptSync(r.body.password, row.salt, 64),
      )
    )
      return s.sendStatus(403);
    const secret = new Secret({ size: 20 }).base32;
    pending.set(u.id, { secret, until: now + 300000, tries: 0 });
    s.json({
      qr: await QRCode.toDataURL(totp(u.name, secret).toString(), {
        width: 236,
      }),
    });
  });
  app.post("/api/factor/finish", (r, s) => {
    const u = r.u,
      p = pending.get(u.id);
    if (!p || p.until < Date.now() || active(u.id) || ++p.tries > 5)
      return s.sendStatus(403);
    const now = Date.now();
    const delta = totp(u.name, p.secret).validate({
      token: String(r.body.otp),
      window: 1,
      timestamp: now,
    });
    if (delta === null) return s.sendStatus(400);
    const recovery = token();
    sql("INSERT INTO factor VALUES(?,?,?,?)").run(
      u.id,
      p.secret,
      hash(recovery),
      Math.floor(now / 30000) + delta,
    );
    pending.delete(u.id);
    const k = hash(
      r.headers.cookie?.match(/(?:^|; )achai=([a-f0-9]+)/)?.[1] || "",
    );
    sql("DELETE FROM sessions WHERE uid=? AND k<>?").run(u.id, k);
    s.json({ recovery });
  });
  return { active, verify };
}
