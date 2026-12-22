import { describe, it, expect, vi, afterEach } from "vitest";
import {
  safeDestination,
  destination,
  rememberDestination,
  clearDestination,
} from "./flow";
import type { User } from "@/store/types";
afterEach(() => vi.unstubAllGlobals());
describe("auth return route", () => {
  it("rejects external, protocol-relative and auth-loop destinations", () => {
    for (const value of [
      "https://example.org",
      "//example.org",
      "/\\evil",
      "/login",
      "/login?x=1",
      "/onboarding#x",
      null,
    ])
      expect(safeDestination(value)).toBe(false);
    expect(safeDestination("/checkout/held-ticket?from=event")).toBe(true);
  });
  it("keeps the requested route through onboarding and clears it after completion", () => {
    const data = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
      removeItem: (key: string) => data.delete(key),
    });
    const user = { roles: ["participant"] } as User;
    data.set("ticketchain.auth.return", "/tickets");
    expect(destination(user)).toBe("/tickets");
    rememberDestination("/checkout/held-ticket");
    expect(data.get("eventra.auth.return")).toBe("/checkout/held-ticket");
    expect(destination(user)).toBe("/checkout/held-ticket");
    rememberDestination("//external");
    expect(destination(user)).toBe("/checkout/held-ticket");
    clearDestination();
    expect(destination(user)).toBe("/profile");
    expect(destination({ ...user, roles: ["participant", "controller"] })).toBe(
      "/gate",
    );
  });
});
