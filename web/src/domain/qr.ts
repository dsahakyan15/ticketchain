import * as ed from "@noble/ed25519";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";
import { PLATFORM_PRIVATE_KEY, PLATFORM_PUBLIC_KEY } from "./platformKey";
export interface DynamicPayload {
  t: string;
  o: string;
  w: number;
  e: string;
  v?: number;
}
export interface PassPayload {
  t: string;
  g: string;
  n: number;
  e: string;
}
export const windowIndex = (now: number) => Math.floor(now / 15000);
const encode = (v: Uint8Array) =>
  btoa(String.fromCharCode(...v))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
const decode = (v: string) =>
  Uint8Array.from(atob(v.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
    c.charCodeAt(0),
  );
export function deriveQrPublicKey(privateKey: Uint8Array): Uint8Array {
  return ed.getPublicKey(privateKey);
}

export function signQr(
  prefix: "TC1" | "TCP1",
  payload: DynamicPayload | PassPayload,
  privateKey: Uint8Array = PLATFORM_PRIVATE_KEY,
): string {
  const body = encode(new TextEncoder().encode(JSON.stringify(payload)));
  return `${prefix}.${body}.${encode(ed.sign(new TextEncoder().encode(body), privateKey))}`;
}
export function parseQr(text: string, publicKey: Uint8Array = PLATFORM_PUBLIC_KEY): {
  prefix: "TC1" | "TCP1";
  payload: DynamicPayload | PassPayload;
  valid: boolean;
} {
  const [prefix, body, sig, extra] = text.split(".");
  if (!["TC1", "TCP1"].includes(prefix) || !body || !sig || extra !== undefined)
    throw new Error("FORMAT");
  const payload = JSON.parse(
    new TextDecoder().decode(decode(body)),
  ) as DynamicPayload & PassPayload;
  if (
    !payload ||
    typeof payload.t !== "string" ||
    typeof payload.e !== "string" ||
    (prefix === "TC1"
      ? typeof payload.o !== "string" ||
        !Number.isInteger(payload.w) ||
        (payload.v !== undefined &&
          (!Number.isSafeInteger(payload.v) || payload.v < 0))
      : typeof payload.g !== "string" || !Number.isInteger(payload.n))
  )
    throw new Error("FORMAT");
  let valid = false;
  try {
    valid = ed.verify(
      decode(sig),
      new TextEncoder().encode(body),
      publicKey,
    );
  } catch {
    /* malformed signature */
  }
  return { prefix: prefix as "TC1" | "TCP1", payload, valid };
}
export const hashPin = (pin: string, salt: string) =>
  bytesToHex(sha256(new TextEncoder().encode(`${salt}:${pin}`)));
