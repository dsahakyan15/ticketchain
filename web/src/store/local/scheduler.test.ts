import { afterEach, expect, it, vi } from "vitest";
import { createLocalStore, STORAGE_KEY } from "./index";
import { seed } from "../seed";
import type { State } from "../state";

afterEach(() => vi.useRealTimers());
it("settles and expires across idle tabs once, re-arms on storage, and disposes timers", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(Date.parse("2026-11-29T08:00:00Z"));
  const data = new Map<string, string>();
  const targets = [new EventTarget(), new EventTarget()];
  let writes = 0;
  const storage = (index: number) => ({
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
      if (key === STORAGE_KEY) {
        writes++;
        const event = new Event("storage");
        Object.assign(event, { key });
        targets[1 - index].dispatchEvent(event);
      }
    },
  });
  const timer = {
    setTimeout: (cb: () => void, ms: number) => setTimeout(cb, ms),
    clearTimeout: (id: unknown) =>
      clearTimeout(id as ReturnType<typeof setTimeout>),
  };
  const a = createLocalStore({
    storage: storage(0),
    timer,
    eventTarget: targets[0] as Window,
  });
  const b = createLocalStore({
    storage: storage(1),
    timer,
    eventTarget: targets[1] as Window,
  });
  await a.signInAsDemo("aram");
  await b.signInAsDemo("lilit");
  const changed = vi.fn();
  b.subscribe(changed);
  const hold = await a.createHold({
    eventId: "khach123",
    seats: [{ groupId: "vip", row: 3, seat: 12 }],
  });
  const tx = await a.pay(hold.id);
  const before = writes;
  changed.mockClear();
  await vi.advanceTimersByTimeAsync(tx.settlesAt - Date.now());
  const state = () => JSON.parse(data.get(STORAGE_KEY)!) as State;
  expect(state().txs.find((t) => t.id === tx.id)?.status).toBe("Success");
  expect(writes - before).toBe(1);
  expect(changed).toHaveBeenCalled();
  expect((await b.getSession())?.id).toBe("lilit");
  const free = (await a.getSeatMap("khach123")).find(
    (s) => s.status === "free",
  )!;
  const expiring = await a.createHold({ eventId: "khach123", seats: [free] });
  const heldWrites = writes;
  await vi.advanceTimersByTimeAsync(expiring.expiresAt - Date.now());
  expect(state().holds.find((h) => h.id === expiring.id)?.status).toBe(
    "Released",
  );
  expect(writes - heldWrites).toBe(1);
  a.dispose();
  b.dispose();
  expect(vi.getTimerCount()).toBe(0);
});

it("delists at event start and pays only once at event end", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(100000);
  const state = seed();
  state.events = [
    { ...state.events[0], startsAt: 101000, endsAt: 102000, salesStart: 1 },
  ];
  state.tickets = [
    {
      ...seed().tickets[0],
      id: "listed",
      eventId: state.events[0].id,
      status: "Listed",
    },
  ];
  state.listings = [
    {
      id: "listing",
      ticketId: "listed",
      eventId: state.events[0].id,
      sellerId: "lilit",
      price: 5000,
      active: true,
      createdAt: 1,
    },
  ];
  state.payouts = [
    {
      id: "payout",
      userId: "aram",
      eventId: state.events[0].id,
      amount: 3900,
      status: "held",
    },
  ];
  let saved = JSON.stringify(state);
  const storage = {
    getItem: (key: string) => (key === STORAGE_KEY ? saved : null),
    setItem: (key: string, v: string) => {
      if (key === STORAGE_KEY) saved = v;
    },
  };
  const store = createLocalStore({ storage });
  const notify = vi.fn();
  store.subscribe(notify);
  await vi.advanceTimersByTimeAsync(1000);
  expect(notify).toHaveBeenCalledTimes(1);
  expect((JSON.parse(saved) as State).tickets[0].status).toBe("Active");
  await vi.advanceTimersByTimeAsync(1000);
  const final = JSON.parse(saved) as State;
  expect(final.tickets[0].status).toBe("Active");
  expect(final.listings[0].active).toBe(false);
  expect(final.users.find((u) => u.id === "aram")?.balance).toBe(130);
  await store.getSession();
  expect(
    (JSON.parse(saved) as State).txs.filter((t) => t.kind === "Payout"),
  ).toHaveLength(1);
  store.dispose();
});

it("notifies idle derived views at a boundary without writing state", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(100000);
  const state = seed();
  state.events = [
    {
      ...state.events[0],
      salesStart: 100500,
      startsAt: 101000,
      endsAt: 102000,
    },
  ];
  state.tickets = [];
  state.payouts = [];
  const saved = JSON.stringify(state);
  const write = vi.fn();
  const store = createLocalStore({
    storage: {
      getItem: (k) => (k === STORAGE_KEY ? saved : null),
      setItem: write,
    },
  });
  const changed = vi.fn();
  store.subscribe(changed);
  await vi.advanceTimersByTimeAsync(2000);
  expect(changed).toHaveBeenCalledTimes(3);
  expect(write).not.toHaveBeenCalled();
  store.dispose();
});
