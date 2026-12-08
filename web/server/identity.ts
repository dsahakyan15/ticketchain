import {
  createHmac,
  createPublicKey,
  randomBytes,
  randomInt,
  randomUUID,
  timingSafeEqual,
  verify,
  type KeyObject,
} from "node:crypto";
import { StoreError } from "../src/store/types";

export interface IdentitySession {
  key: string;
  clientKey?: string;
  user?: { id: string; email: string; emailVerified?: boolean } | null;
}

export interface IdentityChallenge {
  challengeId: string;
  expiresAt: number;
  message?: string;
  nonce?: string;
}

export interface IdentityOptions {
  publicOrigin: string;
  googleClientId?: string;
  sendEmailCode?: (email: string, code: string) => Promise<void>;
  now?: () => number;
  fetch?: typeof fetch;
}

type WalletAction = "signInWithWallet" | "linkWallet";
type Challenge =
  | { kind: "google"; nonce: string }
  | { kind: "wallet"; address: string; action: WalletAction; message: string }
  | { kind: "email"; email: string; digest: Buffer };
type PendingChallenge = Challenge & {
  id: string;
  key: string;
  userId?: string;
  expiresAt: number;
  attempts: number;
};

const lifetime = 5 * 60_000;
const base58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const rawEd25519Prefix = Buffer.from("302a300506032b6570032100", "hex");
const googleKeys = "https://www.googleapis.com/oauth2/v3/certs";
const scopes = new Set([
  "inviteTransfer", "getTransfer", "listTransfers", "acceptTransfer",
  "declineTransfer", "revokeTransfer",
]);

function fail(message = "Հաստատումը վավեր չէ կամ ժամկետանց է։", code = "IDENTITY_PROOF"): never {
  throw new StoreError(code, message);
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail();
  return value as Record<string, unknown>;
}

function emailAddress(value: unknown): string {
  if (typeof value !== "string") fail("Մուտքագրեք վավեր էլ․ հասցե։");
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    fail("Մուտքագրեք վավեր էլ․ հասցե։");
  return email;
}

function publicWalletKey(address: unknown): KeyObject {
  if (typeof address !== "string" || address.length < 32 || address.length > 44) fail();
  let number = 0n;
  for (const character of address) {
    const index = base58.indexOf(character);
    if (index < 0) fail();
    number = number * 58n + BigInt(index);
  }
  const leading = address.match(/^1*/)?.[0].length ?? 0;
  const hex = number.toString(16);
  const bytes = number ? Buffer.from(hex.padStart(Math.ceil(hex.length / 2) * 2, "0"), "hex") : Buffer.alloc(0);
  if (leading + bytes.length !== 32) fail();
  return createPublicKey({
    key: Buffer.concat([rawEd25519Prefix, Buffer.alloc(leading), bytes]),
    type: "spki",
    format: "der",
  });
}

function googlePayload(segment: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(segment)) fail();
  try {
    return record(JSON.parse(Buffer.from(segment, "base64url").toString("utf8")));
  } catch {
    return fail();
  }
}

export function createIdentity(options: IdentityOptions) {
  const origin = new URL(options.publicOrigin).origin;
  const now = options.now ?? Date.now;
  const fetchKeys = options.fetch ?? fetch;
  const challenges = new Map<string, PendingChallenge>();
  const rated = new Map<string, { count: number; until: number }>();
  const digestKey = randomBytes(32);
  let keys: Map<string, KeyObject> | undefined;
  let fetchedAt = 0;
  let keyExpiry = 0;
  let loadingKeys: Promise<void> | undefined;

  function rate(entries: [string, number][]) {
    const at = now();
    for (const [key, state] of rated)
      if (state.until <= at) rated.delete(key);
    if (rated.size > 20_000) fail("Չափազանց շատ հարցումներ։ Փորձեք ավելի ուշ։", "IDENTITY_RATE");
    for (const [key, limit] of entries)
      if ((rated.get(key)?.count ?? 0) >= limit)
        fail("Չափազանց շատ հարցումներ։ Փորձեք ավելի ուշ։", "IDENTITY_RATE");
    for (const [key] of entries) {
      const current = rated.get(key);
      if (current) current.count++;
      else rated.set(key, { count: 1, until: at + 10 * 60_000 });
    }
  }

  function start(session: IdentitySession, id: string, challenge: Challenge) {
    const at = now();
    for (const [key, entry] of challenges) {
      if (entry.expiresAt <= at || (entry.key === session.key && entry.kind === challenge.kind))
        challenges.delete(key);
    }
    if (challenges.size >= 4_096) fail("Չափազանց շատ հարցումներ։ Փորձեք ավելի ուշ։", "IDENTITY_RATE");
    const expiresAt = at + lifetime;
    challenges.set(id, {
      ...challenge, id, key: session.key, userId: session.user?.id, attempts: 0, expiresAt,
    });
    return { challengeId: id, expiresAt };
  }

  function pending(
    kind: Challenge["kind"],
    proof: Record<string, unknown>,
    session: IdentitySession,
  ): PendingChallenge {
    const challenge = typeof proof.challengeId === "string" && challenges.get(proof.challengeId);
    if (
      !challenge ||
      challenge.kind !== kind ||
      challenge.key !== session.key ||
      challenge.userId !== session.user?.id ||
      challenge.expiresAt <= now()
    ) fail();
    challenge.attempts++;
    if (challenge.attempts >= 5) challenges.delete(challenge.id);
    return challenge;
  }

  async function loadGoogleKeys() {
    if (!loadingKeys) {
      loadingKeys = (async () => {
        const resp = await fetchKeys(googleKeys, {
          redirect: "error",
          signal: AbortSignal.timeout(5_000),
        });
        if (!resp.ok) fail("Google-ը հասանելի չէ․ փորձեք կրկին։", "IDENTITY_UNAVAILABLE");
        const body = record(await resp.json());
        if (!Array.isArray(body.keys)) fail();
        const nextKeys = new Map<string, KeyObject>();
        for (const value of body.keys) {
          const jwk = record(value);
          if (
            jwk.kty === "RSA" && jwk.alg === "RS256" && jwk.use === "sig" &&
            typeof jwk.kid === "string" && typeof jwk.n === "string" && typeof jwk.e === "string"
          ) {
            nextKeys.set(jwk.kid, createPublicKey({
              key: { kty: "RSA", n: jwk.n, e: jwk.e },
              format: "jwk",
            }));
          }
        }
        if (!nextKeys.size) fail("Google-ը հասանելի չէ․ փորձեք կրկին։", "IDENTITY_UNAVAILABLE");
        const ttl = Number(resp.headers.get("cache-control")?.match(/(?:^|,)\s*max-age=(\d+)/i)?.[1] ?? 300);
        fetchedAt = now();
        keyExpiry = fetchedAt + Math.min(Math.max(ttl, 30), 3_600) * 1_000;
        keys = nextKeys;
      })().finally(() => { loadingKeys = undefined; });
    }
    await loadingKeys;
  }

  async function verifiedGoogle(proof: Record<string, unknown>, session: IdentitySession) {
    const challenge = pending("google", proof, session);
    if (challenge.kind !== "google" || !options.googleClientId) fail();
    // Reserve before awaiting the JWK fetch so simultaneous requests cannot consume one nonce twice.
    challenges.delete(challenge.id);
    const token = proof.idToken;
    if (typeof token !== "string" || token.length > 12_000) fail();
    const [headerSegment, claimsSegment, signature, extra] = token.split(".");
    if (!headerSegment || !claimsSegment || !signature || extra !== undefined) fail();
    const header = googlePayload(headerSegment);
    const claims = googlePayload(claimsSegment);
    const time = Math.floor(now() / 1_000);
    if (
      header.alg !== "RS256" || typeof header.kid !== "string" ||
      !/^[A-Za-z0-9_-]+$/.test(signature) ||
      claims.nonce !== challenge.nonce ||
      claims.aud !== options.googleClientId ||
      (claims.azp !== undefined && claims.azp !== options.googleClientId) ||
      (claims.iss !== "accounts.google.com" && claims.iss !== "https://accounts.google.com") ||
      !Number.isSafeInteger(claims.exp) || (claims.exp as number) <= time ||
      !Number.isSafeInteger(claims.iat) || (claims.iat as number) > time + 60 ||
      (claims.nbf !== undefined && (!Number.isSafeInteger(claims.nbf) || (claims.nbf as number) > time)) ||
      typeof claims.sub !== "string" || !claims.sub || claims.sub.length > 255 ||
      claims.email_verified !== true
    ) fail();
    if (!keys || keyExpiry <= now() || (!keys.has(header.kid) && now() - fetchedAt >= 30_000))
      await loadGoogleKeys();
    const key = keys?.get(header.kid);
    if (!key || !verify("RSA-SHA256", Buffer.from(headerSegment + "." + claimsSegment), key, Buffer.from(signature, "base64url")))
      fail();
    const email = emailAddress(claims.email);
    if (!email.endsWith("@gmail.com") && !(typeof claims.hd === "string" && claims.hd.trim()))
      fail("Այս էլ․ հասցեն հաստատելու համար մուտք գործեք դրամապանակով։", "IDENTITY_EMAIL_UNVERIFIED");
    const name = typeof claims.name === "string" && claims.name.trim()
      ? claims.name.trim().slice(0, 140)
      : email.split("@")[0];
    return [{ name, email }, claims.sub];
  }

  const otpDigest = (id: string, code: string) =>
    createHmac("sha256", digestKey).update(id).update("\0").update(code).digest();

  return {
    async createChallenge(input: unknown, session: IdentitySession): Promise<IdentityChallenge> {
      const body = record(input);
      const kind = body.kind;
      if (kind !== "wallet" && kind !== "email" && kind !== "google") fail();
      const id = randomUUID();
      const limits: [string, number][] = [[kind + ":session:" + session.key, kind === "email" ? 4 : 20]];
      if (session.clientKey) limits.push([kind + ":client:" + session.clientKey, kind === "email" ? 12 : 60]);
      if (kind === "google") {
        if (!options.googleClientId) fail("Google-ի մուտքը կարգավորված չէ։", "IDENTITY_UNAVAILABLE");
        rate(limits);
        const nonce = randomBytes(32).toString("base64url");
        return { ...start(session, id, { kind, nonce }), nonce };
      }

      if (kind === "wallet") {
        const action = body.action;
        if (action !== "signInWithWallet" && action !== "linkWallet") fail();
        if (action === "linkWallet" && !session.user) fail("Մուտք գործեք ձեր հաշիվ։", "AUTH");
        publicWalletKey(body.address);
        const address = body.address as string;
        rate(limits);
        const message = [
          "TicketChain wallet verification",
          "Origin: " + origin,
          "Address: " + address,
          "Action: " + action,
          "Challenge: " + id,
          "Expires: " + new Date(now() + lifetime).toISOString(),
        ].join("\n");
        return { ...start(session, id, { kind, address, action, message }), message };
      }

      if (!session.user) fail("Մուտք գործեք ձեր հաշիվ։", "AUTH");
      if (!options.sendEmailCode) fail("Էլ․ հասցեի հաստատումը կարգավորված չէ։", "IDENTITY_UNAVAILABLE");
      const email = emailAddress(body.email);
      limits.push(["email:destination:" + email, 3]);
      rate(limits);
      const code = String(randomInt(1_000_000)).padStart(6, "0");
      const result = start(session, id, { kind, email, digest: otpDigest(id, code) });
      try {
        await options.sendEmailCode(email, code);
      } catch {
        challenges.delete(id);
        fail("Չհաջողվեց ուղարկել հաստատման կոդը։", "IDENTITY_UNAVAILABLE");
      }
      return result;
    },

    async authorizeIdentity(method: string, args: unknown[], input: unknown, session: IdentitySession): Promise<unknown[]> {
      if (method === "signInWithGoogle") return verifiedGoogle(record(input), session);

      if (method === "signInWithWallet" || method === "linkWallet") {
        const proof = record(input);
        const challenge = pending("wallet", proof, session);
        const [address, name] = args;
        if (
          challenge.kind !== "wallet" || challenge.action !== method || challenge.address !== address ||
          typeof name !== "string" || !name.trim() || name.length > 70 ||
          typeof proof.signature !== "string" || !/^[A-Za-z0-9+/]{86}==$/.test(proof.signature) ||
          !verify(null, Buffer.from(challenge.message), publicWalletKey(address), Buffer.from(proof.signature, "base64"))
        ) fail();
        challenges.delete(challenge.id);
        return [address, name.trim(), true];
      }

      if (method === "completeProfile") {
        if (!session.user) fail("Մուտք գործեք ձեր հաշիվ։", "AUTH");
        const profile = record(args[0]);
        const email = emailAddress(profile.email);
        if (typeof profile.name !== "string" || !profile.name.trim() || profile.name.length > 140) fail();
        if (!session.user.emailVerified || email !== session.user.email.toLowerCase()) {
          const proof = record(input);
          const challenge = pending("email", proof, session);
          if (
            challenge.kind !== "email" || challenge.email !== email ||
            typeof proof.code !== "string" || !/^\d{6}$/.test(proof.code) ||
            !timingSafeEqual(challenge.digest, otpDigest(challenge.id, proof.code))
          ) fail("Հաստատման կոդը սխալ է կամ ժամկետանց։");
          challenges.delete(challenge.id);
        }
        return [{ name: profile.name.trim(), email }, true];
      }

      if (scopes.has(method) && !session.user?.emailVerified)
        fail("Հաստատեք ձեր էլ․ հասցեն։", "PROFILE_REQUIRED");
      return args;
    },
  };
}
