import { beforeEach, expect, it } from "vitest";
import { createLocalStore, STORAGE_KEY } from "./index";
import { seed } from "../seed";
import type { State } from "../state";
import type { Store, Tx } from "../types";
import { moneyVisibility } from "@/domain";
const memory = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      m.set(k, v);
    },
  };
};
let storage: ReturnType<typeof memory>, store: Store, now: number;
const place = { groupId: "vip", row: 3, seat: 12 };
const external = "22222222222222222222222222222222";
const mutate = (fn: (s: State) => void) => {
  const s = JSON.parse(storage.getItem(STORAGE_KEY)!) as State;
  fn(s);
  storage.setItem(STORAGE_KEY, JSON.stringify(s));
};
beforeEach(() => {
  storage = memory();
  now = Date.parse("2026-11-29T08:00:00Z");
  store = createLocalStore({ storage, now: () => now });
});
async function settle(tx: Tx) {
  now += 1600;
  return (await store.txLog({ userId: (await store.getSession())!.id })).find(
    (t) => t.id === tx.id,
  )!;
}
it("locks participant, last admin, self demotion and configured admins", async () => {
  await store.signInAsDemo("admin");
  await expect(
    store.setRole("aram", "participant", false),
  ).rejects.toMatchObject({ code: "PARTICIPANT_REQUIRED" });
  await expect(store.setRole("admin", "admin", false)).rejects.toMatchObject({
    code: "SELF_DEMOTION",
    message: "Չեք կարող հեռացնել ձեր սեփական ադմինիստրատորի դերը",
  });
  await store.setRole("aram", "admin", true);
  await expect(store.setRole("admin", "admin", false)).rejects.toMatchObject({
    code: "SELF_DEMOTION",
  });
  expect(
    (await store.listUsers()).find((u) => u.id === "admin")!.lockedRoles,
  ).toContain("admin");
  await store.setRole("aram", "admin", false);
  const configured = createLocalStore({
    storage,
    now: () => now,
    adminEmails: [" ARAM.MELKONYAN@GMAIL.COM "],
  });
  await expect(
    configured.setRole("aram", "admin", false),
  ).rejects.toMatchObject({ code: "ENV_ADMIN" });
  expect(
    (await configured.listUsers()).find((u) => u.id === "aram")!.lockedRoles,
  ).toContain("admin");
});
it("seeds distinct participant funds and zero balances for operational roles", () => {
  const users = seed().users;
  expect(users.find(u => u.id === "aram")?.balance).toBe(120);
  expect(users.find(u => u.id === "lilit")?.balance).toBe(85.5);
  for (const id of ["yl", "gor", "admin", "jz", "ff", "gp"])
    expect(users.find(u => u.id === id)?.balance).toBe(0);
});
it("removes controller assignments everywhere and publishes the change", async () => {
  await store.signInAsDemo("admin");
  let calls = 0;
  const off = store.subscribe(() => calls++);
  await store.setRole("gor", "controller", false);
  expect(calls).toBeGreaterThan(0);
  off();
  await store.signInAsDemo("yl");
  expect(await store.listEventControllers("khach123")).toEqual([]);
  const state = JSON.parse(storage.getItem(STORAGE_KEY)!) as State;
  expect(state.events.every((e) => !e.controllerIds.includes("gor"))).toBe(
    true,
  );
});
it("guards organizer sales, hides unsold events and releases their holds", async () => {
  await store.signInAsDemo("admin");
  await expect(store.setRole("yl", "organizer", false)).rejects.toMatchObject({
    code: "ORGANIZER_HAS_SALES",
  });
  await store.setRole("gp", "organizer", true);
  await store.setRole("gp", "organizer", false);
  expect((await store.listEvents()).some((e) => e.id === "gyumri")).toBe(false);
  await store.signInAsDemo("aram");
  await expect(
    store.createHold({ eventId: "gyumri", gaQty: { groupId: "ga", qty: 1 } }),
  ).rejects.toMatchObject({ code: "SALES_CLOSED" });
  await store.signInAsDemo("admin");
  mutate((s) =>
    s.events
      .filter((e) => e.organizerId === "yl")
      .forEach((e) => (e.cancelled = true)),
  );
  await expect(store.setRole("yl", "organizer", false)).resolves.toBeDefined();
});
it("selects, validates, persists and falls back from the active wallet", async () => {
  const u = await store.signInAsDemo("aram");
  expect((await store.linkWallet(external, "Phantom")).activeWallet).toBe(
    external,
  );
  expect((await store.getSession())!.activeWallet).toBe(external);
  await expect(store.setActiveWallet("unknown")).rejects.toMatchObject({
    code: "WALLET",
  });
  await store.setActiveWallet(u.wallets[0].address);
  expect((await store.getSession())!.activeWallet).toBe(u.wallets[0].address);
  await store.setActiveWallet(external);
  expect((await store.unlinkWallet(external)).activeWallet).toBe(
    u.wallets[0].address,
  );
});
it("requires an external signature and mints and resells to the selected wallet", async () => {
  await store.signInAsDemo("aram");
  await store.linkWallet(external, "Phantom");
  let h = await store.createHold({ eventId: "khach123", seats: [place] });
  expect((await settle(await store.pay(h.id))).status).toBe("Fail");
  h = await store.createHold({ eventId: "khach123", seats: [place] });
  const tx = await settle(await store.pay(h.id, { walletSignature: "signed" }));
  expect(tx.status).toBe("Success");
  const ticket = await store.getTicket(tx.ticketIds[0]);
  expect(ticket.ownerAddress).toBe(external);
  await expect(store.unlinkWallet(external)).rejects.toMatchObject({
    code: "WALLET_IN_USE",
  });
  const listing = await store.listTicket(ticket.id, 20000);
  const lilit = await store.signInAsDemo("lilit");
  await store.linkWallet("33333333333333333333333333333333", "Phantom");
  h = await store.holdListing(listing.id);
  const resale = await settle(
    await store.payListing(h.id, { walletSignature: "signed" }),
  );
  expect(resale.status).toBe("Success");
  expect((await store.getTicket(ticket.id)).ownerAddress).not.toBe(
    lilit.wallets[0].address,
  );
});
it("rejects wallet changes during a pending payment", async () => {
  const u = await store.signInAsDemo("aram");
  await store.linkWallet(external, "Phantom");
  const h = await store.createHold({ eventId: "khach123", seats: [place] });
  const tx = await store.pay(h.id, { walletSignature: "signed" });
  await store.setActiveWallet(u.wallets[0].address);
  expect((await settle(tx)).status).toBe("Fail");
});
it("requires profile completion before purchase, resale, offline passes or KYC", async () => {
  const u = await store.signInWithWallet(external, "Phantom");
  expect(u).toMatchObject({
    name: "",
    email: "",
    needsOnboarding: true,
    activeWallet: external,
  });
  const actions = [
    () => store.createHold({ eventId: "khach123", seats: [place] }),
    () => store.pay("missing"),
    () => store.holdListing("missing"),
    () => store.payListing("missing"),
    () => store.listTicket("missing", 20000),
    () => store.delistTicket("missing"),
    () => store.issueOfflinePass("missing", "Guest", "1234"),
    () => store.revokeOfflinePass("missing"),
    () => store.submitKyc({ organization: "Test", taxId: "12345678" }),
  ];
  for (const action of actions)
    await expect(action()).rejects.toMatchObject({ code: "PROFILE_REQUIRED" });
  await expect(
    store.completeProfile({ name: " ", email: "a@b.com" }),
  ).rejects.toMatchObject({ code: "PROFILE" });
  await expect(
    store.completeProfile({ name: "A", email: "invalid" }),
  ).rejects.toMatchObject({ code: "PROFILE" });
  await expect(
    store.completeProfile({ name: "A", email: " ARAM.MELKONYAN@GMAIL.COM " }),
  ).rejects.toMatchObject({ code: "EMAIL_IN_USE" });
  expect(
    await store.completeProfile({
      name: " New User ",
      email: " NEW@EXAMPLE.COM ",
    }),
  ).toMatchObject({
    name: "New User",
    email: "new@example.com",
    needsOnboarding: false,
  });
  await expect(
    store.createHold({ eventId: "khach123", seats: [place] }),
  ).resolves.toBeDefined();
});
it("restores original inventory counts and organizers while keeping the walkthrough free", async () => {
  const s = seed();
  for (const [event, counts] of Object.entries({
    khach123: { vip: 61, parter: 158, amfi: 93 },
    jazz: { ga: 174 },
    derby: { west: 2310, east: 4185 },
    hamlet: { parter: 212, balcony: 64 },
    rock: { fan: 523, ga: 1940 },
    gyumri: { ga: 0 },
  })) {
    for (const [group, count] of Object.entries(counts))
      expect(
        s.tickets.filter(
          (t) => t.eventId === event && t.place.groupId === group,
        ),
      ).toHaveLength(count);
  }
  expect(s.events.find((e) => e.id === "jazz")!.organizerId).toBe("jz");
  expect(s.events.find((e) => e.id === "derby")!.organizerId).toBe("ff");
  expect(s.kyc.find((k) => k.userId === "gp")!.status).toBe("pending");
  const map = await store.getSeatMap("khach123");
  expect(
    map.find((s) => s.groupId === "vip" && s.row === 3 && s.seat === 12)!
      .status,
  ).toBe("free");
  expect(map.filter((s) => s.status === "sold")).toHaveLength(312);
  expect(await store.listDemoAccounts()).not.toContainEqual(
    expect.objectContaining({ service: true }),
  );
  await expect(
    store.signInWithGoogle({
      name: "Test",
      email: "inventory@ticketchain.demo",
    }),
  ).rejects.toMatchObject({ code: "SERVICE_ACCOUNT" });
  await expect(
    store.signInWithWallet("11111111111111111111111111111111", "Test"),
  ).rejects.toMatchObject({ code: "SERVICE_ACCOUNT" });
});
it("defaults to current and future events, with explicit past and Yerevan calendar filters", async () => {
  expect((await store.listEvents()).some((e) => e.id === "oldfolk")).toBe(
    false,
  );
  expect((await store.listEvents({ status: "past" })).map((e) => e.id)).toEqual(
    ["oldfolk"],
  );
  const e = await store.getEvent("khach123");
  now = e.startsAt;
  expect(
    (await store.listEvents({ status: "ongoing" })).map((e) => e.id),
  ).toContain(e.id);
  expect(
    (await store.listEvents({ period: "today" })).map((e) => e.id),
  ).toContain(e.id);
  expect(
    (await store.listEvents({ period: "week" })).map((e) => e.id),
  ).toContain(e.id);
  expect(
    (await store.listEvents({ period: "month" })).every(
      (x) => new Date(x.startsAt + 14400000).getUTCMonth() === 11,
    ),
  ).toBe(true);
  const events = await store.listEvents({ period: "all" });
  expect(events.map((e) => e.startsAt)).toEqual(
    events.map((e) => e.startsAt).sort((a, b) => a - b),
  );
  now = e.endsAt;
  expect((await store.listEvents()).some((x) => x.id === e.id)).toBe(false);
});
it("invalidates every tab session on reset, including tabs reopened later", async () => {
  const sa = memory(),
    sb = memory();
  const a = createLocalStore({ storage, sessionStorage: sa, now: () => now });
  const b = createLocalStore({ storage, sessionStorage: sb, now: () => now });
  await a.signInAsDemo("aram");
  await b.signInAsDemo("lilit");
  await a.resetDemo();
  expect(await a.getSession()).toBeNull();
  expect(await b.getSession()).toBeNull();
  expect(
    await createLocalStore({
      storage,
      sessionStorage: sb,
      now: () => now,
    }).getSession(),
  ).toBeNull();
});
it("exposes only the money fields appropriate to the viewing context", () => {
  const visible = (role: Parameters<typeof moneyVisibility>[0]) =>
    Object.entries(moneyVisibility(role))
      .filter(([, v]) => v)
      .map(([k]) => k);
  expect(visible("participant")).toEqual(["finalPrice"]);
  expect(visible("seller")).toEqual(["sellerProceeds"]);
  expect(visible("organizer")).toEqual(["faceValue", "payouts"]);
  expect(visible("controller")).toEqual([]);
  expect(Object.values(moneyVisibility("admin")).every(Boolean)).toBe(true);
});

it("persists compact seed inventory and restores refunds after reopening", async () => {
  await store.signInAsDemo("yl");
  expect(storage.getItem(STORAGE_KEY)!.length).toBeLessThan(100000);
  await store.cancelEvent("khach123");
  const reopened = createLocalStore({ storage, now: () => now });
  const map = await reopened.getSeatMap("khach123");
  expect(map.every((s) => s.status === "free")).toBe(true);
  expect((await reopened.organizerStats("khach123")).revenue).toBe(0);
});
it("leaves unsold events hidden and releases reservations on organizer removal", async () => {
  await store.signInAsDemo("admin");
  await store.setRole("gp", "organizer", true);
  now = (await store.getEvent("gyumri")).salesStart;
  await store.signInAsDemo("aram");
  const h = await store.createHold({
    eventId: "gyumri",
    gaQty: { groupId: "ga", qty: 1 },
  });
  await store.signInAsDemo("admin");
  await store.setRole("gp", "organizer", false);
  await store.signInAsDemo("aram");
  expect((await store.getHold(h.id)).status).toBe("Released");
});
