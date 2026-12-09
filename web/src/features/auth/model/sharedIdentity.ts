import { store } from "@/store";
import { identityChallenge, isHosted } from "@/store/shared";
import type { Profile } from "@/store/types";
import { decodeGoogleCredential } from "./google";
import { signMessage } from "./wallet";

const pending = new Map<string, object>();

export function takeIdentityProof(method: string): unknown {
  const proof = pending.get(method);
  pending.delete(method);
  return proof;
}

async function authenticate<T>(method: string, proof: object, action: () => Promise<T>) {
  if (pending.has(method)) throw new Error("Սպասեք ընթացիկ հաստատմանը։");
  pending.set(method, proof);
  try {
    return await action();
  } finally {
    if (pending.get(method) === proof) pending.delete(method);
  }
}

function challengeId(value: unknown): string {
  if (!value || typeof value !== "object" || !("challengeId" in value) || typeof value.challengeId !== "string")
    throw new Error("Հաստատման հարցումը չստացվեց։");
  return value.challengeId;
}

export async function requestGoogleChallenge() {
  const result: unknown = await identityChallenge({ kind: "google" });
  const id = challengeId(result);
  if (!result || typeof result !== "object" || !("nonce" in result) || typeof result.nonce !== "string")
    throw new Error("Google-ի հաստատման հարցումը չստացվեց։");
  return { challengeId: id, nonce: result.nonce };
}

export function signInWithCredential(credential: string, id?: string) {
  if (!id) return store.signInWithGoogle(decodeGoogleCredential(credential));
  return authenticate("signInWithGoogle", { challengeId: id, idToken: credential }, () =>
    store.signInWithGoogle({ name: "", email: "" }),
  );
}

export async function connectVerifiedWallet(action: "signInWithWallet" | "linkWallet", address: string, name: string) {
  if (!(await isHosted())) return store[action](address, name);
  const challenge: unknown = await identityChallenge({ kind: "wallet", address, action });
  const id = challengeId(challenge);
  if (!challenge || typeof challenge !== "object" || !("message" in challenge) || typeof challenge.message !== "string")
    throw new Error("Դրամապանակի հաստատման հարցումը չստացվեց։");
  const signature = await signMessage(address, challenge.message, name);
  return authenticate(action, { challengeId: id, signature }, () => store[action](address, name));
}

export async function requestEmailChallenge(email: string) {
  const result: unknown = await identityChallenge({ kind: "email", email });
  return { challengeId: challengeId(result) };
}

export function completeVerifiedProfile(profile: Profile, proof?: { challengeId: string; code: string }) {
  if (!proof) return store.completeProfile(profile);
  return authenticate("completeProfile", proof, () => store.completeProfile(profile));
}
