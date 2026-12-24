import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import Database from "better-sqlite3";

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60_000;
const SCRYPT_KEYLEN = 64;

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, SCRYPT_KEYLEN).toString("hex")}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash, extra] = stored.split(":");
  if (!salt || extra !== undefined || !/^[a-f0-9]{128}$/i.test(hash)) return false;
  const expected = Buffer.from(hash, "hex");
  return expected.length === SCRYPT_KEYLEN &&
    timingSafeEqual(scryptSync(password, salt, SCRYPT_KEYLEN), expected);
}

// Bind sessions to the current credential, even if it is replaced outside the app.
function sessionKey(token: string, stored: string): string {
  return createHash("sha256").update(stored).update(":").update(token).digest("hex");
}

type LoginResult = { token: string } | { retryAfter: number } | { unavailable: true };

export class AuthStore {
  private readonly directory: string;
  private readonly passwordFile: string;
  private connection?: Database.Database;

  constructor(root: string) {
    this.directory = join(root, ".auth");
    this.passwordFile = join(root, ".admin-password");
  }

  // Open lazily so importing a route during the build never creates auth files.
  private get db() {
    if (this.connection?.open) return this.connection;
    mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    const db = new Database(join(this.directory, "sessions.sqlite"));
    try {
      db.exec(`
        CREATE TABLE IF NOT EXISTS sessions (
          id TEXT PRIMARY KEY,
          duration INTEGER NOT NULL CHECK (duration BETWEEN 1 AND 1440),
          expires INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires);
        CREATE TABLE IF NOT EXISTS session_context (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          fingerprint TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS failures (
          ip TEXT PRIMARY KEY,
          count INTEGER NOT NULL,
          expires INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS failure_expiry ON failures(expires);
      `);
    } catch (error) {
      db.close();
      throw error;
    }
    this.connection = db;
    return db;
  }

  close() {
    this.connection?.close();
  }

  private credential(): string {
    try {
      // An empty file disables login, just like other malformed credentials.
      // Only an absent file may fall back to the environment.
      return readFileSync(this.passwordFile, "utf8").trim();
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      return process.env.ADMIN_PASSWORD_HASH || "";
    }
  }

  private saveCredential(hash: string) {
    const temporary = join(this.directory, randomBytes(16).toString("hex"));
    try {
      writeFileSync(temporary, hash, { mode: 0o600, flag: "wx" });
      renameSync(temporary, this.passwordFile);
    } finally {
      rmSync(temporary, { force: true });
    }
  }

  // Called inside an immediate transaction. A temporarily missing/replaced
  // credential must not leave revivable sessions in a different key space.
  private sessionCredential(): string {
    const stored = this.credential();
    const fingerprint = createHash("sha256").update(stored).digest("hex");
    const db = this.db;
    const previous = db.prepare<[], { fingerprint: string }>(
      "SELECT fingerprint FROM session_context WHERE id = 1"
    ).get();
    if (previous?.fingerprint !== fingerprint) {
      // On upgrade, preserve sessions already bound to the current credential.
      if (previous || !stored) db.prepare("DELETE FROM sessions").run();
      db.prepare("INSERT OR REPLACE INTO session_context (id, fingerprint) VALUES (1, ?)").run(fingerprint);
    }
    return stored;
  }

  // Both callers run in an immediate transaction. Password changes have a
  // separate per-session allowance so mistakes don't lock out a shared IP.
  private checkPassword(key: string, password: string, stored: string) {
    const db = this.db;
    const now = Date.now();
    db.prepare("DELETE FROM failures WHERE expires <= ?").run(now);
    const previous = db.prepare<[string], { count: number; expires: number }>(
      "SELECT count, expires FROM failures WHERE ip = ?"
    ).get(key);
    if (previous && previous.count >= MAX_LOGIN_ATTEMPTS) {
      return { retryAfter: Math.ceil((previous.expires - now) / 1000) };
    }
    if (!verifyPassword(password, stored)) {
      const count = (previous?.count ?? 0) + 1;
      db.prepare("INSERT OR REPLACE INTO failures (ip, count, expires) VALUES (?, ?, ?)")
        .run(key, count, Date.now() + LOCKOUT_MS);
      return { retryAfter: count >= MAX_LOGIN_ATTEMPTS ? LOCKOUT_MS / 1000 : 0 };
    }
    db.prepare("DELETE FROM failures WHERE ip = ?").run(key);
    return null;
  }

  login(ip: string, password: string, duration: number): LoginResult {
    const db = this.db;
    return db.transaction(() => {
      db.prepare("DELETE FROM sessions WHERE expires <= ?").run(Date.now());
      const stored = this.sessionCredential();
      if (!/^[^:]+:[a-f0-9]{128}$/i.test(stored)) return { unavailable: true } as const;
      const failed = this.checkPassword(ip, password, stored);
      if (failed) return failed;

      const token = randomBytes(32).toString("hex");
      db.prepare("INSERT INTO sessions (id, duration, expires) VALUES (?, ?, ?)")
        .run(sessionKey(token, stored), duration, Date.now() + duration * 60_000);
      return { token };
    }).immediate();
  }

  private activeSession(token: string, stored: string): boolean {
    return !!this.db.prepare("SELECT 1 FROM sessions WHERE id = ? AND expires > ?")
      .get(sessionKey(token, stored), Date.now());
  }

  verify(token: string): boolean {
    return this.withVerifiedSession(token, () => true) === true;
  }

  // BEGIN IMMEDIATE serializes these short synchronous operations across all
  // workers sharing the session DB, including logout and password rotation.
  withVerifiedSession<T>(token: string, work: () => T): T | undefined {
    return this.db.transaction(() => {
      if (!this.activeSession(token, this.sessionCredential())) return undefined;
      return work();
    }).immediate();
  }

  refresh(token: string, duration?: number): number | undefined {
    const db = this.db;
    return db.transaction(() => {
      const stored = this.sessionCredential();
      const now = Date.now();
      // A revoked or expired session must never be recreated by a late refresh.
      const row = db.prepare<unknown[], { duration: number }>(`
        UPDATE sessions
        SET duration = COALESCE(?, duration), expires = ? + COALESCE(?, duration) * 60000
        WHERE id = ? AND expires > ?
        RETURNING duration
      `).get(duration ?? null, now, duration ?? null, sessionKey(token, stored), now);
      return row?.duration;
    }).immediate();
  }

  logout(token: string) {
    const db = this.db;
    db.transaction(() => {
      db.prepare("DELETE FROM sessions WHERE id = ?").run(sessionKey(token, this.sessionCredential()));
    }).immediate();
  }

  changePassword(token: string, current: string, next: string) {
    const db = this.db;
    return db.transaction(() => {
      const stored = this.sessionCredential();
      if (!this.activeSession(token, stored)) return "unauthorized";
      if (next.length < 8 || next.length > 128) return "invalid";
      const failed = this.checkPassword("change:" + sessionKey(token, stored), current, stored);
      if (failed) return failed.retryAfter ? failed : "invalid";
      db.prepare("DELETE FROM sessions").run();
      this.saveCredential(hashPassword(next));
      return "changed";
    }).immediate();
  }
}

export const auth = new AuthStore(process.cwd());
