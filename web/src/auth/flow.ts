import type { User } from "@/store/types";
const key = "ticketchain.auth.return";
export function safeDestination(v: unknown): v is string {
  return (
    typeof v === "string" &&
    v.startsWith("/") &&
    !v.startsWith("//") &&
    !v.includes("\\") &&
    !/^\/(login|onboarding)([/?#]|$)/.test(v)
  );
}
export function rememberDestination(v: unknown) {
  if (safeDestination(v)) sessionStorage.setItem(key, v);
}
export function destination(u: User, requested?: unknown) {
  const v = requested ?? sessionStorage.getItem(key);
  return safeDestination(v)
    ? v
    : u.roles.includes("admin")
      ? "/admin"
      : u.roles.includes("organizer")
        ? "/organizer"
        : u.roles.includes("controller")
          ? "/gate"
          : "/profile";
}
export function clearDestination() {
  sessionStorage.removeItem(key);
}
