import { deriveQrPublicKey } from "@/domain/qr";
import type { Store } from "../types";
import type { State } from "../state";
import { mergeStudioSeedEvents, seed } from "../seed";
import { type Context, journal, find, activeWallet } from "./core";
import { accounts } from "./accounts";
import { events } from "./events";
import { purchase, settle } from "./purchase";
import { tickets } from "./tickets";
import { resale } from "./resale";
import { expireTransfers, transfers } from "./transfers";
import { gate } from "./gate";
import { admin } from "./admin";
export const STORAGE_KEY = "eventra:store:v1";
export const SESSION_KEY = "eventra:session:v1";
// Keep the restored audience below browser localStorage quotas. Only changes to
// these deterministic tickets (for example refunds) need persistence.
const seedTickets = seed().tickets.filter((t) => t.ownerId === "seed-audience");
const seedTicketJson = new Map(
  seedTickets.map((t) => [t.id, JSON.stringify(t)]),
);
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export interface LocalStoreOptions {
  storage: StorageAdapter;
  sessionStorage?: StorageAdapter;
  now?: () => number;
  initialState?: (now: number) => State;
  adminEmails?: string[];
  qrPrivateKey?: Uint8Array;
  requireEmailVerification?: boolean;
  timer?: {
    setTimeout(callback: () => void, delay: number): unknown;
    clearTimeout(handle: unknown): void;
  };
  eventTarget?: Pick<Window, "addEventListener" | "removeEventListener">;
}
export function createLocalStore(
  options: LocalStoreOptions,
): Store & { dispose(): void } {
  // Reuse the original keys and cross-tab lock when this browser already has a store.
  const previousKey = "ticketchain:store:v1";
  const usePrevious = options.storage.getItem(STORAGE_KEY) === null &&
    options.storage.getItem(previousKey) !== null;
  const storageKey = usePrevious ? previousKey : STORAGE_KEY;
  const sessionKey = usePrevious ? "ticketchain:session:v1" : SESSION_KEY;
  const listeners = new Set<() => void>();
  const privateKey = options.qrPrivateKey && new Uint8Array(options.qrPrivateKey);
  const now = options.now ?? Date.now;
  const initialState = options.initialState ?? seed;
  const c: Context = {
    s: initialState(now()),
    qrKeys: privateKey && { privateKey, publicKey: deriveQrPublicKey(privateKey) },
    now,
    adminEmails: (options.adminEmails || []).map((s) => s.trim().toLowerCase()),
    requireEmailVerification: options.requireEmailVerification,
  };
  let sessionId: string | null | undefined;
  const resetKey = sessionKey + ":reset";
  let resetId = options.sessionStorage?.getItem(resetKey) ?? "";
  const reload = () => {
    try {
      const raw = options.storage.getItem(storageKey);
      c.s = raw ? (JSON.parse(raw) as State) : initialState(c.now());
      if (c.s.version !== 1) c.s = initialState(c.now());
      c.s.transfers ??= [];
      c.s.roleRequests ??= [];
      // Events saved before purchase caps were removed still carry a limit.
      for (const e of c.s.events) delete (e as { limit?: number }).limit;
      if (raw) mergeStudioSeedEvents(c.s, c.now());
      if (raw && c.s.seedInventory) {
        const tickets = new Map(seedTickets.map((t) => [t.id, t]));
        for (const t of c.s.tickets) tickets.set(t.id, t);
        c.s.tickets = structuredClone([...tickets.values()]);
      }
    } catch {
      c.s = initialState(c.now());
    }
  };
  const loadSession = () => {
    if ((c.s.resetId || "") !== resetId) {
      resetId = c.s.resetId || "";
      sessionId = null;
      options.sessionStorage?.setItem(sessionKey, "null");
      options.sessionStorage?.setItem(resetKey, resetId);
    }
    if (sessionId !== undefined) return;
    const saved = options.sessionStorage?.getItem(sessionKey);
    const fallback = options.storage.getItem(sessionKey);
    sessionId =
      saved != null
        ? (JSON.parse(saved) as string | null)
        : fallback !== null
          ? (JSON.parse(fallback) as string | null)
          : c.s.sessionId;
    options.sessionStorage?.setItem(sessionKey, JSON.stringify(sessionId));
  };
  const sharedState = () =>
    JSON.stringify({
      ...c.s,
      sessionId: null,
      tickets: c.s.seedInventory
        ? c.s.tickets.filter(
            (t) => seedTicketJson.get(t.id) !== JSON.stringify(t),
          )
        : c.s.tickets,
    });
  const tick = () => {
    expireTransfers(c);
    for (const u of c.s.users) {
      u.activeWallet = activeWallet(u).address;
      u.needsOnboarding = !u.name.trim() || !u.email.trim();
      if (!u.roles.includes("participant")) u.roles.push("participant");
      if (
        u.email &&
        (!c.requireEmailVerification || u.emailVerified) &&
        c.adminEmails.includes(u.email.toLowerCase()) &&
        !u.roles.includes("admin")
      )
        u.roles.push("admin");
    }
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
    ...transfers(c),
    ...gate(c),
    ...admin(c),
    resetDemo: () => {
      c.s = initialState(c.now());
      c.s.resetId = crypto.randomUUID();
      resetId = c.s.resetId;
      options.sessionStorage?.setItem(resetKey, resetId);
    },
  };
  const result: Record<string, unknown> = {};
  let queue = Promise.resolve();
  let disposed = false;
  let wakeTimer: unknown;
  const timer = options.timer ?? {
    setTimeout: (callback: () => void, delay: number) => {
      const handle = setTimeout(callback, delay);
      (handle as unknown as { unref?: () => void }).unref?.();
      return handle;
    },
    clearTimeout: (handle: unknown) =>
      clearTimeout(handle as ReturnType<typeof setTimeout>),
  };
  const enqueue = <T>(run: () => T) => {
    const task = () =>
      typeof window !== "undefined" && navigator.locks
        ? navigator.locks.request(storageKey, run)
        : Promise.resolve().then(run);
    const pending = queue.then(task);
    queue = pending.then(
      () => {},
      () => {},
    );
    return pending;
  };
  const arm = () => {
    timer.clearTimeout(wakeTimer);
    if (disposed) return;
    const now = c.now();
    const deadlines = [
      ...c.s.transfers
        .filter((t) => t.status === "pending")
        .map((t) => t.expiresAt),
      ...c.s.txs.filter((t) => t.status === "Pending").map((t) => t.settlesAt),
      ...c.s.holds.filter((h) => h.status === "Active").map((h) => h.expiresAt),
      ...c.s.events
        .filter((e) => !e.cancelled)
        .flatMap((e) =>
          [e.salesStart, e.startsAt - 3 * 3600000, e.startsAt, e.endsAt].filter(
            (at) => at > now,
          ),
        ),
    ];
    if (!deadlines.length) return;
    const next = Math.min(...deadlines);
    wakeTimer = timer.setTimeout(
      () => {
        void enqueue(() => {
          if (disposed) return;
          // Commands and wake-ups reload under one cross-tab lock. A sibling
          // may already have persisted this transition; write only changes.
          reload();
          loadSession();
          c.s.sessionId = sessionId ?? null;
          const before = sharedState();
          tick();
          const after = sharedState();
          if (after !== before) options.storage.setItem(storageKey, after);
          arm();
          // Event boundaries also change views with no persisted mutation.
          listeners.forEach((cb) => cb());
        });
      },
      Math.max(0, Math.min(next - now, 2147483647)),
    );
  };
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
          options.sessionStorage?.setItem(
            sessionKey,
            JSON.stringify(sessionId),
          );
          if (sessionChanged)
            options.storage.setItem(sessionKey, JSON.stringify(sessionId));
          const after = sharedState();
          arm();
          if (after !== before || !options.storage.getItem(storageKey)) {
            options.storage.setItem(storageKey, after);
            listeners.forEach((cb) => cb());
          } else if (sessionChanged) {
            listeners.forEach((cb) => cb());
          }
        }
      };
      return enqueue(run);
    };
  }
  const onStorage = (event: globalThis.Event) => {
    if (
      (event as StorageEvent).key === storageKey ||
      (event as StorageEvent).key === null
    ) {
      reload();
      arm();
      listeners.forEach((cb) => cb());
    }
  };
  options.eventTarget?.addEventListener("storage", onStorage);
  result.subscribe = (cb: () => void) => {
    listeners.add(cb);
    return () => {
      listeners.delete(cb);
    };
  };
  result.dispose = () => {
    disposed = true;
    timer.clearTimeout(wakeTimer);
    listeners.clear();
    options.eventTarget?.removeEventListener("storage", onStorage);
  };
  reload();
  arm();
  return result as unknown as Store & { dispose(): void };
}
