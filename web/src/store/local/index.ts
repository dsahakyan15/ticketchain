import type { Store } from "../types";
import type { State } from "../state";
import { seed } from "../seed";
import { type Context, journal, find } from "./core";
import { accounts } from "./accounts";
import { events } from "./events";
import { purchase, settle } from "./purchase";
import { tickets } from "./tickets";
import { resale } from "./resale";
import { gate } from "./gate";
import { admin } from "./admin";
export const STORAGE_KEY = "ticketchain:store:v1";
export const SESSION_KEY = "ticketchain:session:v1";
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export interface LocalStoreOptions {
  storage: StorageAdapter;
  sessionStorage?: StorageAdapter;
  now?: () => number;
  adminEmails?: string[];
  eventTarget?: Pick<Window, "addEventListener" | "removeEventListener">;
}
export function createLocalStore(
  options: LocalStoreOptions,
): Store & { dispose(): void } {
  const listeners = new Set<() => void>();
  const c: Context = {
    s: seed(),
    now: options.now || Date.now,
    adminEmails: (options.adminEmails || []).map((s) => s.trim().toLowerCase()),
  };
  let sessionId: string | null | undefined;
  const reload = () => {
    try {
      const raw = options.storage.getItem(STORAGE_KEY);
      c.s = raw ? (JSON.parse(raw) as State) : seed();
      if (c.s.version !== 1) c.s = seed();
    } catch {
      c.s = seed();
    }
  };
  const loadSession = () => {
    if (sessionId !== undefined) return;
    const saved = options.sessionStorage?.getItem(SESSION_KEY);
    const fallback = options.storage.getItem(SESSION_KEY);
    sessionId = saved != null ? JSON.parse(saved) as string | null
      : fallback !== null ? JSON.parse(fallback) as string | null : c.s.sessionId;
    options.sessionStorage?.setItem(SESSION_KEY, JSON.stringify(sessionId));
  };
  const sharedState = () => JSON.stringify({ ...c.s, sessionId: null });
  const tick = () => {
    for (const tx of c.s.txs.filter(
      (t) => t.status === "Pending" && t.settlesAt <= c.now(),
    ))
      settle(c, tx);
    for (const h of c.s.holds)
      if (h.status === "Active" && h.expiresAt <= c.now())
        h.status = "Released";
    for (const e of c.s.events) {
      if (e.startsAt <= c.now()) {
        c.s.listings
          .filter((l) => l.eventId === e.id && l.active)
          .forEach((l) => {
            l.active = false;
            const t = find(c.s.tickets, l.ticketId);
            if (t.status === "Listed") t.status = "Active";
          });
        c.s.holds
          .filter((h) => h.eventId === e.id && h.status === "Active")
          .forEach((h) => (h.status = "Released"));
      }
      if (e.endsAt <= c.now() && !e.cancelled)
        for (const p of c.s.payouts.filter(
          (p) => p.eventId === e.id && p.status === "held",
        )) {
          find(c.s.users, p.userId).balance += p.amount / 390;
          p.status = "paid";
          journal(c, "Payout", p.userId, p.amount, e.id);
        }
    }
    for (const u of c.s.users)
      u.pendingPayout = c.s.payouts
        .filter((p) => p.userId === u.id && p.status === "held")
        .reduce((n, p) => n + p.amount / 390, 0);
  };
  type LocalMethods = {
    [K in Exclude<keyof Store, "subscribe">]: (
      ...args: Parameters<Store[K]>
    ) => Awaited<ReturnType<Store[K]>>;
  };
  const raw: LocalMethods = {
    ...accounts(c),
    ...events(c),
    ...purchase(c),
    ...tickets(c),
    ...resale(c),
    ...gate(c),
    ...admin(c),
    resetDemo: () => {
      c.s = seed();
    },
  };
  const result: Record<string, unknown> = {};
  let queue = Promise.resolve();
  for (const [key, fn] of Object.entries(raw)) {
    result[key] = (...args: unknown[]) => {
      const run = () => {
        reload();
        loadSession();
        c.s.sessionId = sessionId ?? null;
        const before = sharedState();
        const previousSession = c.s.sessionId;
        tick();
        try {
          return structuredClone(
            (fn as (...args: unknown[]) => unknown)(...args),
          );
        } finally {
          sessionId = c.s.sessionId;
          const sessionChanged = sessionId !== previousSession;
          options.sessionStorage?.setItem(SESSION_KEY, JSON.stringify(sessionId));
          if (sessionChanged) options.storage.setItem(SESSION_KEY, JSON.stringify(sessionId));
          const after = sharedState();
          if (after !== before || !options.storage.getItem(STORAGE_KEY)) {
            options.storage.setItem(STORAGE_KEY, after);
            listeners.forEach((cb) => cb());
          } else if (sessionChanged) {
            listeners.forEach((cb) => cb());
          }
        }
      };
      const task = () =>
        typeof window !== "undefined" && navigator.locks
          ? navigator.locks.request(STORAGE_KEY, run)
          : Promise.resolve().then(run);
      const pending = queue.then(task);
      queue = pending.then(
        () => {},
        () => {},
      );
      return pending;
    };
  }
  const onStorage = (event: globalThis.Event) => {
    if (
      (event as StorageEvent).key === STORAGE_KEY ||
      (event as StorageEvent).key === null
    )
      listeners.forEach((cb) => cb());
  };
  options.eventTarget?.addEventListener("storage", onStorage);
  result.subscribe = (cb: () => void) => {
    listeners.add(cb);
    return () => {
      listeners.delete(cb);
    };
  };
  result.dispose = () => {
    listeners.clear();
    options.eventTarget?.removeEventListener("storage", onStorage);
  };
  return result as unknown as Store & { dispose(): void };
}
