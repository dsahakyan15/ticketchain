import { generateKeyPairSync, sign } from "node:crypto";
import { expect, it } from "vitest";
import { createIdentity, type IdentitySession } from "./identity";

const origin = "https://tickets.example";
const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function makeWallet() {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const bytes = publicKey.export({ type: "spki", format: "der" }).subarray(-32);
  let number = BigInt("0x" + bytes.toString("hex"));
  let address = "";
  while (number > 0n) {
    address = alphabet[Number(number % 58n)] + address;
    number /= 58n;
  }
  for (const byte of bytes) {
    if (byte !== 0) break;
    address = "1" + address;
  }
  return { privateKey, address };
}

it("binds Solana signatures to the session, wallet, operation and one-time challenge", async () => {
  const identity = createIdentity({ publicOrigin: origin });
  const wallet = makeWallet();
  const other = makeWallet();
  const session = { key: "tab-1", user: { id: "account", email: "" } };
  const challenge = await identity.createChallenge({
    kind: "wallet", address: wallet.address, action: "linkWallet",
  }, session);
  expect(challenge.message).toMatch(/^Eventra wallet verification\n/);
  expect(challenge.message).toContain(origin);
  const signed = (key: typeof wallet.privateKey) => ({
    challengeId: challenge.challengeId,
    signature: sign(null, Buffer.from(challenge.message!), key).toString("base64"),
  });
  const args = [wallet.address, "Phantom"];
  await expect(identity.authorizeIdentity("linkWallet", args, signed(wallet.privateKey), { ...session, key: "tab-2" }))
    .rejects.toMatchObject({ code: "IDENTITY_PROOF" });
  await expect(identity.authorizeIdentity("signInWithWallet", args, signed(wallet.privateKey), session))
    .rejects.toMatchObject({ code: "IDENTITY_PROOF" });
  await expect(identity.authorizeIdentity("linkWallet", args, signed(other.privateKey), session))
    .rejects.toMatchObject({ code: "IDENTITY_PROOF" });
  await expect(identity.authorizeIdentity("linkWallet", args, signed(wallet.privateKey), session))
    .resolves.toEqual([...args, true]);
  await expect(identity.authorizeIdentity("linkWallet", args, signed(wallet.privateKey), session))
    .rejects.toMatchObject({ code: "IDENTITY_PROOF" });
});

it("requires an expiring one-time code for the exact onboarding address before permitting ticket transfers", async () => {
  let time = Date.now();
  let delivered: { email: string; code: string } | undefined;
  const identity = createIdentity({
    publicOrigin: origin,
    now: () => time,
    sendEmailCode: async (email, code) => { delivered = { email, code }; },
  });
  const session: IdentitySession = { key: "tab", user: { id: "account", email: "unsafe@example.com" } };
  const profile = { name: "Guest", email: "GUEST@example.com" };
  const challenge = await identity.createChallenge({ kind: "email", email: profile.email }, session);
  expect(delivered).toMatchObject({ email: "guest@example.com", code: /^\d{6}$/ });
  await expect(identity.authorizeIdentity("acceptTransfer", ["invite"], undefined, session))
    .rejects.toMatchObject({ code: "PROFILE_REQUIRED" });
  const valid = { challengeId: challenge.challengeId, code: delivered!.code };
  await expect(identity.authorizeIdentity("completeProfile", [{ ...profile, email: "someone@example.com" }], valid, session))
    .rejects.toMatchObject({ code: "IDENTITY_PROOF" });
  await expect(identity.authorizeIdentity("completeProfile", [profile], valid, { ...session, key: "another-tab" }))
    .rejects.toMatchObject({ code: "IDENTITY_PROOF" });
  await expect(identity.authorizeIdentity("completeProfile", [profile], valid, session))
    .resolves.toEqual([{ name: "Guest", email: "guest@example.com" }, true]);
  await expect(identity.authorizeIdentity("completeProfile", [profile], valid, session))
    .rejects.toMatchObject({ code: "IDENTITY_PROOF" });
  const second = await identity.createChallenge({ kind: "email", email: profile.email }, session);
  time = second.expiresAt;
  await expect(identity.authorizeIdentity("completeProfile", [profile], { challengeId: second.challengeId, code: delivered!.code }, session))
    .rejects.toMatchObject({ code: "IDENTITY_PROOF" });
  const verified: IdentitySession = { ...session, user: { id: "account", email: "guest@example.com", emailVerified: true } };
  await expect(identity.authorizeIdentity("acceptTransfer", ["invite"], undefined, verified)).resolves.toEqual(["invite"]);
});

it("verifies Google's JWT signature, audience, account claims and challenge nonce", async () => {
  const client = "client.apps.googleusercontent.com";
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: "jwk" }), kid: "test", alg: "RS256", use: "sig" };
  const identity = createIdentity({
    publicOrigin: origin,
    googleClientId: client,
    fetch: async () => Response.json({ keys: [jwk] }, { headers: { "Cache-Control": "public, max-age=600" } }),
  });
  const claims = (nonce: string) => ({
    nonce, aud: client, iss: "https://accounts.google.com",
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 300,
    email: "guest@gmail.com",
    name: "Verified Name",
    email_verified: true,
    sub: "1305615230490",
  });
  const token = (payload: ReturnType<typeof claims>) => {
    const header = Buffer.from(JSON.stringify({ alg: "RS256", kid: jwk.kid })).toString("base64url");
    const body = header + "." + Buffer.from(JSON.stringify(payload)).toString("base64url");
    return body + "." + sign("RSA-SHA256", Buffer.from(body), privateKey).toString("base64url");
  };
  const session = { key: "tab-1" };
  const challenge = await identity.createChallenge({ kind: "google" }, session);
  const untrusted = [{ email: "spoof@gmail.com", name: "Spoof" }];
  const proof = { challengeId: challenge.challengeId, idToken: token(claims(challenge.nonce!)) };
  await expect(identity.authorizeIdentity("signInWithGoogle", untrusted, proof, { key: "another-tab" }))
    .rejects.toMatchObject({ code: "IDENTITY_PROOF" });
  await expect(identity.authorizeIdentity("signInWithGoogle", untrusted, proof, session))
    .resolves.toEqual([{ email: "guest@gmail.com", name: "Verified Name" }, "1305615230490"]);
  await expect(identity.authorizeIdentity("signInWithGoogle", untrusted, proof, session))
    .rejects.toMatchObject({ code: "IDENTITY_PROOF" });
  const second = await identity.createChallenge({ kind: "google" }, session);
  await expect(identity.authorizeIdentity("signInWithGoogle", untrusted, {
    challengeId: second.challengeId,
    idToken: token({ ...claims(second.nonce!), aud: "wrong-client" }),
  }, session)).rejects.toMatchObject({ code: "IDENTITY_PROOF" });
  const third = await identity.createChallenge({ kind: "google" }, session);
  await expect(identity.authorizeIdentity("signInWithGoogle", untrusted, {
    challengeId: third.challengeId,
    idToken: token({ ...claims(third.nonce!), email: "guest@example.com" }),
  }, session)).rejects.toMatchObject({ code: "IDENTITY_EMAIL_UNVERIFIED" });
});
