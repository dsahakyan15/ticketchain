import { sha512 } from "@noble/hashes/sha2.js";
import * as ed from "@noble/ed25519";
// Deliberate frontend simulation of a server signing key. Never use this key in production.
export const PLATFORM_PRIVATE_KEY = new Uint8Array([
  19, 228, 17, 83, 91, 14, 180, 77, 142, 29, 52, 173, 247, 62, 101, 199, 22,
  167, 92, 211, 3, 74, 239, 160, 132, 101, 9, 37, 187, 141, 66, 250,
]);
ed.hashes.sha512 = sha512;
export const PLATFORM_PUBLIC_KEY = ed.getPublicKey(PLATFORM_PRIVATE_KEY);
