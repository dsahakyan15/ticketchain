import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { homedir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import nodemailer from "nodemailer";
import { createLocalStore, SESSION_KEY, STORAGE_KEY } from "../src/store/local";
import {
  StoreError,
  type Store,
  type TicketTransfer,
} from "../src/store/types";
import type { State } from "../src/store/state";
import { createIdentity } from "./identity";

const guest = new Set([
  "getSession",
  "listEvents",
  "getEvent",
  "getSeatMap",
  "getOrganizerName",
  "listMarket",
  "getTicketViewByEmailToken",
  "listDemoAccounts",
  "signInWithGoogle",
  "signInWithWallet",
  "signInAsDemo",
  "signOut",
]);
const demoOnly = new Set(["signInAsDemo", "resetDemo"]);
const internal = new Set([
  "dispose",
  "subscribe",
  "getTicketByEmailToken",
  "getQrPayloadByEmailToken",
]);
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const localHost = (host: string) =>
  ["localhost", "127.0.0.1", "[::1]"].includes(host);
const localPeer = (ip?: string) =>
  ["::1", "127.0.0.1", "::ffff:127.0.0.1"].includes(ip || "");
type Env = Record<string, string | undefined>;

function defaultDataDirectory(profile: string) {
  const current = join(homedir(), ".eventra", profile);
  const previous = join(homedir(), ".ticketchain", profile);
  // Existing databases include the signing key for tickets already issued.
  if (!existsSync(join(current, "studio.sqlite")) && existsSync(join(previous, "studio.sqlite")))
    return previous;
  return current;
}

export function createStudioRuntime(env: Env = process.env) {
  const configuredOrigin = env.TC_PUBLIC_ORIGIN
    ? new URL(env.TC_PUBLIC_ORIGIN).origin
    : undefined;
  const hosted =
    !!configuredOrigin && !localHost(new URL(configuredOrigin).hostname);
  if (hosted && !configuredOrigin!.startsWith("https://"))
    throw new Error("TC_PUBLIC_ORIGIN must use HTTPS on hosted installations.");
  const profile = hash(
    process.cwd() + "|" + (configuredOrigin || "localhost"),
  ).slice(0, 16);
  const directory = env.TC_DATA_DIR || defaultDataDirectory(profile);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(directory, "studio.sqlite"));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000;
    CREATE TABLE IF NOT EXISTS app (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL, revision INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, actor TEXT NOT NULL DEFAULT 'null', marker TEXT NOT NULL DEFAULT '', expires INTEGER NOT NULL);`);
  db.exec(
    "CREATE TABLE IF NOT EXISTS signing (id INTEGER PRIMARY KEY CHECK(id=1), seed BLOB NOT NULL)",
  );
  db.prepare("INSERT OR IGNORE INTO signing VALUES(1,?)").run(randomBytes(32));
  const qrPrivateKey = db.prepare("SELECT seed FROM signing WHERE id=1").get()!
    .seed as Uint8Array;
  const load = db.prepare("SELECT data,revision FROM app WHERE id=1");
  const version = db.prepare("SELECT revision FROM app WHERE id=1");
  const save = db.prepare(
    "INSERT INTO app VALUES(1,?,1) ON CONFLICT(id) DO UPDATE SET data=excluded.data,revision=app.revision+1",
  );
  const lookup = db.prepare(
    "SELECT actor,marker FROM sessions WHERE id=? AND expires>?",
  );
  const updateActor = db.prepare(
    "UPDATE sessions SET actor=?,marker=? WHERE id=?",
  );
  const revision = () => Number(version.get()?.revision ?? 0);
  const mail =
    env.TC_SMTP_HOST && env.TC_MAIL_FROM
      ? nodemailer.createTransport({
          host: env.TC_SMTP_HOST,
          port: Number(env.TC_SMTP_PORT || 587),
          secure: env.TC_SMTP_SECURE === "true",
          requireTLS:
            env.TC_SMTP_REQUIRE_TLS !== "false" &&
            env.TC_SMTP_SECURE !== "true",
          auth: env.TC_SMTP_USER
            ? { user: env.TC_SMTP_USER, pass: env.TC_SMTP_PASSWORD }
            : undefined,
          connectionTimeout: 10000,
          greetingTimeout: 10000,
          socketTimeout: 15000,
        })
      : undefined;
  async function sendEmail(email: string, subject: string, text: string) {
    if (!mail)
      throw new StoreError(
        "MAIL_UNAVAILABLE",
        "Էլ․ փոստի առաքումը կարգավորված չէ։",
      );
    await mail.sendMail({
      from: env.TC_MAIL_FROM,
      to: { name: "", address: email },
      subject,
      text,
    });
  }
  const identity = createIdentity({
    publicOrigin: configuredOrigin || "http://localhost",
    googleClientId: env.TC_GOOGLE_CLIENT_ID || env.VITE_GOOGLE_CLIENT_ID,
    sendEmailCode: (email, code) =>
      sendEmail(
        email,
        "Eventra · Հաստատեք էլ․ հասցեն",
        "Ձեր հաստատման կոդը՝ " + code,
      ),
  });
  let queue = Promise.resolve(),
    lastTick = 0;
  function transaction<T>(job: () => Promise<T> | T) {
    const task = queue.then(async () => {
      db.exec("BEGIN IMMEDIATE");
      try {
        const result = await job();
        db.exec("COMMIT");
        return result;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    });
    queue = task.then(
      () => {},
      () => {},
    );
    return task;
  }
  function actorFor(session: string) {
    const row = lookup.get(session, Date.now());
    if (!row)
      throw new StoreError("SESSION_EXPIRED", "Աշխատաշրջանն ավարտվել է։");
    return row as { actor: string; marker: string };
  }
  function withStore<T>(
    session: string | null,
    job: (store: Store) => Promise<T>,
  ) {
    return transaction(async () => {
      const state = load.get();
      let data = state?.data as string | undefined;
      const row = session ? actorFor(session) : { actor: "null", marker: "" };
      const { actor, marker } = row;
      const store = createLocalStore({
        requireEmailVerification: hosted,
        qrPrivateKey,
        storage: {
          getItem: (key) => (key === STORAGE_KEY ? (data ?? null) : null),
          setItem: (key, value) => {
            if (key === STORAGE_KEY) {
              data = value;
              save.run(value);
            }
          },
        },
        sessionStorage: {
          getItem: (key) => (key === SESSION_KEY ? row.actor : row.marker),
          setItem: (key, value) => {
            if (key === SESSION_KEY) row.actor = value;
            else row.marker = value;
          },
        },
        adminEmails: (env.TC_ADMIN_EMAILS || "").split(",").filter(Boolean),
        timer: { setTimeout: () => undefined, clearTimeout: () => {} },
      });
      try {
        const result = await job(store);
        if (session && (row.actor !== actor || row.marker !== marker))
          updateActor.run(row.actor, row.marker, session);
        return result;
      } finally {
        store.dispose();
      }
    });
  }
  // Persist the delivery result separately from SMTP I/O. A slow relay cannot lock a seat or undo a completed invitation.
  async function deliver(transfer: TicketTransfer, origin: string) {
    if (!mail) return;
    try {
      const link = new URL(
        "/transfer/" + encodeURIComponent(transfer.id),
        origin,
      ).href;
      await sendEmail(
        transfer.email,
        "Eventra · Տոմսի փոխանցման հրավեր",
        transfer.senderName +
          " ցանկանում է ձեզ փոխանցել «" +
          transfer.eventTitle +
          "» միջոցառման տոմսը։\n\n" +
          "Մուտք գործեք այս էլ․ հասցեով և հաստատեք կամ մերժեք հրավերը։\n" +
          link,
      );
      transfer.delivery = "email";
    } catch {
      transfer.delivery = "failed";
    }
    await transaction(() => {
      const state = JSON.parse(String(load.get()?.data)) as State;
      const pending = state.transfers.find((t) => t.id === transfer.id);
      if (pending) {
        pending.delivery = transfer.delivery;
        save.run(JSON.stringify(state));
      }
    });
  }
  const attempts = new Map<string, { since: number; count: number }>();
  function limit(key: string, max: number) {
    const now = Date.now();
    const item = attempts.get(key);
    if (!item || item.since < now - 60000) {
      if (attempts.size > 1024)
        for (const [k, v] of attempts)
          if (v.since < now - 60000) attempts.delete(k);
      attempts.set(key, { since: now, count: 1 });
    } else if (++item.count > max)
      throw new StoreError("RATE_LIMIT", "Խնդրում ենք կրկին փորձել ավելի ուշ։");
  }
  async function handle(req: IncomingMessage, res: ServerResponse) {
    function json(status: number, data: unknown) {
      res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(JSON.stringify(data));
    }
    try {
      const origin =
        configuredOrigin || new URL("http://" + req.headers.host).origin;
      if (
        !hosted &&
        (!localPeer(req.socket.remoteAddress) ||
          !localHost(new URL("http://" + req.headers.host).hostname) ||
          req.headers.forwarded ||
          req.headers["x-forwarded-for"] ||
          req.headers["x-forwarded-host"])
      )
        throw new StoreError("FORBIDDEN");
      const path = (req.url || "").split("?")[0].slice("/api/studio".length);
      if (req.method === "GET" && path === "/status") {
        if (Date.now() - lastTick > 2500) {
          lastTick = Date.now();
          await withStore(null, (store) => store.getSession());
        }
        return json(200, { shared: true, hosted, revision: revision() });
      }
      if (
        req.method !== "POST" ||
        !req.headers["content-type"]?.startsWith("application/json") ||
        (req.headers.origin && req.headers.origin !== origin)
      )
        throw new StoreError("FORBIDDEN");
      const parts: Buffer[] = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 32768) throw new StoreError("BAD_INPUT");
        parts.push(Buffer.from(chunk));
      }
      let body;
      try {
        body = JSON.parse(Buffer.concat(parts).toString());
      } catch {
        throw new StoreError("BAD_INPUT");
      }
      if (path === "/session") {
        limit(req.socket.remoteAddress || "local", 120);
        const token = randomBytes(32).toString("base64url");
        db.prepare("DELETE FROM sessions WHERE expires<=?").run(Date.now());
        db.prepare("INSERT INTO sessions(id,expires) VALUES(?,?)").run(
          hash(token),
          Date.now() + 7 * 86400000,
        );
        return json(201, { token });
      }
      const session = hash(
        req.headers.authorization?.match(/^Bearer ([\w-]{43})$/)?.[1] || "",
      );
      const row = actorFor(session);
      const actor = row.actor !== "null";
      if (path === "/challenge") {
        limit("challenge:" + (req.socket.remoteAddress || ""), 32);
        const user = actor
          ? await withStore(session, (store) => store.getSession())
          : null;
        const result = await identity.createChallenge(body, {
          key: session,
          clientKey: req.socket.remoteAddress,
          user: user ?? undefined,
        });
        return json(200, result);
      }
      if (path !== "/rpc") return json(404, { code: "NOT_FOUND" });
      const { method, proof } = body;
      let { args } = body;
      if (
        typeof method !== "string" ||
        !Array.isArray(args) ||
        args.length > 4 ||
        internal.has(method)
      )
        throw new StoreError("BAD_INPUT");
      args = args.map((arg: unknown) => (arg === null ? undefined : arg));
      if (!actor && !guest.has(method))
        throw new StoreError("AUTH", "Մուտք գործեք ձեր հաշիվ");
      if (hosted && method === "listDemoAccounts")
        return json(200, { value: [], revision: revision() });
      if (hosted && demoOnly.has(method)) throw new StoreError("FORBIDDEN");
      if (hosted && method === "topUp" && env.TC_DEMO_FUNDS !== "true")
        throw new StoreError(
          "DEMO_ONLY",
          "Փորձնական համալրումը հասանելի չէ այս միջավայրում։",
        );
      if (
        [
          "signInWithGoogle",
          "signInWithWallet",
          "linkWallet",
          "completeProfile",
        ].includes(method)
      ) {
        // Proof flags are produced only by the identity verifier, never by a JSON caller.
        args = args.slice(0, method.endsWith("Wallet") ? 2 : 1);
      }
      if (
        hosted &&
        (/^(signInWith|linkWallet$|completeProfile$)/.test(method) ||
          method.endsWith("Transfer") ||
          ["getTransfer", "listTransfers"].includes(method))
      ) {
        const user = actor
          ? await withStore(session, (store) => store.getSession())
          : null;
        args = await identity.authorizeIdentity(method, args, proof, {
          key: session,
          clientKey: req.socket.remoteAddress,
          user: user ?? undefined,
        });
      }
      const value = await withStore(session, async (store) => {
        if (row.actor !== actorFor(session).actor)
          throw new StoreError(
            "SESSION_CHANGED",
            "Հաշիվը փոխվել է։ Կրկին փորձեք։",
          );
        if (
          !Object.hasOwn(store, method) ||
          typeof Reflect.get(store, method) !== "function"
        )
          throw new StoreError("BAD_INPUT");
        return await Reflect.apply(Reflect.get(store, method), store, args);
      });
      if (method === "inviteTransfer")
        await deliver(value as TicketTransfer, origin);
      json(200, { value, revision: revision() });
    } catch (error) {
      const known = error instanceof StoreError;
      const code = known ? error.code : "SERVER";
      json(
        code === "SESSION_EXPIRED"
          ? 401
          : code === "FORBIDDEN"
            ? 403
            : code === "RATE_LIMIT"
              ? 429
              : known
                ? 400
                : 500,
        {
          code,
          message: known
            ? error.message
            : "Սերվերը չկարողացավ ավարտել գործողությունը։",
        },
      );
    }
  }
  return {
    middleware(req: IncomingMessage, res: ServerResponse, next: () => void) {
      if (req.url?.startsWith("/api/studio/")) void handle(req, res);
      else next();
    },
    async close() {
      await queue;
      mail?.close();
      db.close();
    },
  };
}
