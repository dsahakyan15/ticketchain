import type { Profile } from "@/store/types";
export type { Profile } from "@/store/types";
export interface GoogleProfile extends Profile {
  picture?: string;
}
interface GoogleIdentity {
  initialize(options: {
    client_id: string;
    nonce?: string;
    callback: (response: { credential: string }) => void;
  }): void;
  renderButton(
    element: HTMLElement,
    options: { theme: string; size: string; text: string; locale: string },
  ): void;
  disableAutoSelect(): void;
}
const identity = () =>
  (window as Window & { google?: { accounts: { id: GoogleIdentity } } }).google
    ?.accounts.id;
export const hasGoogleClientId =
  !!import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
let scriptPromise: Promise<GoogleIdentity> | undefined;
export function decodeGoogleCredential(credential: string): GoogleProfile {
  try {
    const segment = credential
      .split(".")[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const data = JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(
          atob(segment.padEnd(Math.ceil(segment.length / 4) * 4, "=")),
          (c) => c.charCodeAt(0),
        ),
      ),
    );
    if (
      typeof data.email !== "string" ||
      !data.email.includes("@") ||
      typeof data.name !== "string" ||
      !data.name.trim()
    )
      throw new Error();
    // Local demo claims are only used without a hosted runtime.
    return {
      email: data.email,
      name: data.name,
      picture: typeof data.picture === "string" ? data.picture : undefined,
    };
  } catch {
    throw new Error("Google-ի պատասխանը վավեր չէ");
  }
}
function loadIdentity(): Promise<GoogleIdentity> {
  if (identity()) return Promise.resolve(identity()!);
  if (!scriptPromise)
    scriptPromise = new Promise<GoogleIdentity>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      const fail = () => {
        clearTimeout(timeout);
        script.remove();
        scriptPromise = undefined;
        reject(new Error("Google-ը հասանելի չէ․ փորձեք կրկին"));
      };
      const timeout = window.setTimeout(fail, 15000);
      script.onload = () => {
        clearTimeout(timeout);
        identity() ? resolve(identity()!) : fail();
      };
      script.onerror = fail;
      document.head.append(script);
    });
  return scriptPromise;
}
export async function renderGoogleButton(
  element: HTMLElement,
  onCredential: (credential: string) => void,
  onError: (error: Error) => void,
  nonce?: string,
): Promise<void> {
  const gis = await loadIdentity();
  if (!element.isConnected) return;
  gis.initialize({
    client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
    nonce,
    callback: ({ credential }) => {
      try {
        onCredential(credential);
      } catch (error) {
        onError(error as Error);
      }
    },
  });
  gis.renderButton(element, {
    theme: "outline",
    size: "large",
    text: "signin_with",
    locale: "hy",
  });
}
export function googleSignOut() {
  identity()?.disableAutoSelect();
}
