import type { Store } from "./types";
import { StoreError } from "./types";
import { takeIdentityProof } from "@/auth/sharedIdentity";

const prefix = "/api/studio";
const tokenKey = "eventra:studio-session";
const previousTokenKey = "ticketchain:studio-session";
type Status = { shared: true; hosted: boolean; revision: number };
let detection: Promise<Status | null> | undefined;
let opening: Promise<string> | undefined;

async function network(path: string, init?: RequestInit) {
  try {
    return await fetch(prefix + path, { cache: "no-store", ...init });
  } catch {
    throw new StoreError(
      "OFFLINE",
      "Կապը սերվերի հետ ընդհատվել է։ Փորձեք կրկին։",
    );
  }
}
async function detect() {
  if (import.meta.env.MODE === "demo") return null;
  const response = await network("/status");
  if (
    response.status === 404 ||
    (response.ok && response.headers.get("content-type")?.includes("text/html"))
  )
    return null;
  if (!response.ok) throw new StoreError("SERVER", "Սերվերն անհասանելի է։");
  const data = await response.json();
  if (data.shared !== true)
    throw new StoreError("SERVER", "Սերվերի պատասխանը սխալ է։");
  return data as Status;
}
function runtime() {
  detection ??= detect().catch((error) => {
    detection = undefined;
    throw error;
  });
  return detection;
}
export async function isHosted() {
  return !!(await runtime())?.hosted;
}

async function token() {
  const cached = sessionStorage.getItem(tokenKey) ?? sessionStorage.getItem(previousTokenKey);
  if (cached) return cached;
  opening ??= (async () => {
    const response = await network("/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    if (!response.ok)
      throw new StoreError("SESSION", "Չհաջողվեց բացել աշխատաշրջանը։");
    const { token } = await response.json();
    sessionStorage.setItem(tokenKey, token);
    return token as string;
  })().finally(() => {
    opening = undefined;
  });
  return opening;
}
async function post(path: string, input: unknown) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const key = await token();
    const response = await network(path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
      },
      body: JSON.stringify(input),
    });
    const result = await response.json();
    if (
      response.status === 401 &&
      result.code === "SESSION_EXPIRED" &&
      attempt === 0
    ) {
      if (sessionStorage.getItem(tokenKey) === key)
        sessionStorage.removeItem(tokenKey);
      sessionStorage.removeItem(previousTokenKey);
      continue;
    }
    if (!response.ok)
      throw new StoreError(
        result.code || "SERVER",
        result.message || "Գործողությունը չհաջողվեց։",
      );
    return result;
  }
  throw new StoreError("SESSION", "Աշխատաշրջանն ավարտվել է։");
}
export async function identityChallenge(input: unknown) {
  return await post("/challenge", input);
}

type DisposableStore = Store & { dispose(): void };
export function createStudioStore(
  local: () => Promise<DisposableStore>,
): DisposableStore {
  const listeners = new Set<() => void>();
  const pendingReads = new Map<string, Promise<unknown>>();
  let localStore: DisposableStore | undefined;
  let startingLocal: Promise<DisposableStore> | undefined;
  let revision = -1,
    checking = false,
    disposed = false;
  const notify = () => listeners.forEach((listener) => listener());
  function observe(next: number, force = false) {
    const changed = revision >= 0 && next > revision;
    revision = Math.max(next, revision);
    if (changed || force) {
      pendingReads.clear();
      notify();
    }
  }
  const poll = async () => {
    if (disposed || checking || !listeners.size || document.hidden) return;
    checking = true;
    try {
      if (await runtime()) {
        const response = await network("/status");
        if (response.ok) observe((await response.json()).revision);
      }
    } catch {
      /* Active queries have their own retry feedback. */
    } finally {
      checking = false;
    }
  };
  const interval = window.setInterval(poll, 3000);
  window.addEventListener("focus", poll);
  const base = {
    subscribe(callback: () => void) {
      listeners.add(callback);
      return () => {
        listeners.delete(callback);
      };
    },
    dispose() {
      disposed = true;
      clearInterval(interval);
      window.removeEventListener("focus", poll);
      listeners.clear();
      localStore?.dispose();
    },
  };
  async function invoke(method: string, args: unknown[], proof?: unknown) {
    const status = await runtime();
    if (!status) {
      startingLocal ??= local().then((store) => {
        localStore = store;
        if (disposed) store.dispose();
        else store.subscribe(notify);
        return store;
      });
      const fn = Reflect.get(await startingLocal, method);
      return fn(...args);
    }
    if (revision < 0) revision = status.revision;
    const result = await post("/rpc", { method, args, proof });
    observe(result.revision, /^(signIn|signOut|resetDemo)/.test(method));
    return result.value;
  }
  return new Proxy(base, {
    get(target, key) {
      if (typeof key !== "string" || key in target)
        return Reflect.get(target, key);
      return (...args: unknown[]) => {
        if (
          !/^(get|list(?!Ticket$)|my|quote|platformRevenue|organizerStats|gateStats|scanLog|txLog|eventRefundSummary|inbox$)/.test(
            key,
          )
        )
          return invoke(key, args, takeIdentityProof(key));
        const cacheKey = JSON.stringify([key, args]);
        const prior = pendingReads.get(cacheKey);
        if (prior) return prior;
        const request = invoke(key, args).finally(() => {
          if (pendingReads.get(cacheKey) === request)
            pendingReads.delete(cacheKey);
        });
        pendingReads.set(cacheKey, request);
        return request;
      };
    },
  }) as DisposableStore;
}
