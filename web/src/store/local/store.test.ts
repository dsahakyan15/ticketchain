import { beforeEach, describe, expect, it } from "vitest";
import { createLocalStore, STORAGE_KEY } from "./index";
import { hashPin, signQr, windowIndex } from "@/domain";
import type { EventDraft, Store, Tx } from "../types";
import type { State } from "../state";
let now: number,
  store: Store,
  storage: {
    getItem: (key: string) => string | null;
    setItem: (key: string, v: string) => void;
  };
const place = { groupId: "vip", row: 3, seat: 12 };
const settle = async (tx: Tx) => {
  expect(tx.status).toBe("Pending");
  now += 1600;
  await store.getSession();
  await store.signInAsDemo("admin");
  const result = (await store.txLog()).find((t) => t.id === tx.id)!;
  return result;
};
async function buy(seats = [place]) {
  await store.signInAsDemo("aram");
  const h = await store.createHold({ eventId: "khach123", seats });
  const tx = await settle(await store.pay(h.id));
  expect(tx.status).toBe("Success");
  await store.signInAsDemo("aram");
  return (await store.myTickets()).find((t) => t.id === tx.ticketIds[0])!;
}
beforeEach(() => {
  now = Date.parse("2026-11-29T12:00:00+04:00");
  const data = new Map<string, string>();
  storage = {
    getItem: (k) => data.get(k) || null,
    setItem: (k, v) => {
      data.set(k, v);
    },
  };
  store = createLocalStore({ storage, now: () => now });
});
describe("local Store lifecycle", () => {
  it("keeps existing sessions, tickets and pending invitations after the rename", async () => {
    const ticket = await buy();
    const invite = await store.inviteTransfer(ticket.id, "gor@ticketchain.demo");
    const saved: State = JSON.parse(storage.getItem(STORAGE_KEY)!);
    saved.users.find((u) => u.id === "gor")!.email = invite.email;
    saved.users.find((u) => u.id === "yl")!.email = "custom@example.test";
    saved.resetId = "existing";
    const data = new Map([
      ["ticketchain:store:v1", JSON.stringify(saved)],
      ["ticketchain:session:v1", JSON.stringify("gor")],
      ["ticketchain:session:v1:reset", saved.resetId],
    ]);
    const previous = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => data.set(k, v),
    };
    const reopened = createLocalStore({ storage: previous, sessionStorage: previous, now: () => now });
    try {
      expect((await reopened.getSession())?.email).toBe("gor@eventra.demo");
      await reopened.acceptTransfer(invite.id);
      expect(await reopened.myTickets()).toContainEqual(expect.objectContaining({ id: ticket.id }));
      expect((await reopened.signInAsDemo("yl")).email).toBe("custom@example.test");
      expect(data.has(STORAGE_KEY)).toBe(false);
    } finally {
      reopened.dispose();
    }
  });

  it("publishes only the name of an organizer mentioned in the public catalogue", async () => {
    const profile = { name: "New Organizer", email: "org@example.com" };
    const organizer = await store.signInWithGoogle(profile);
    const application = await store.submitKyc({
      organization: profile.name,
      taxId: "12345678",
    });
    await store.signInAsDemo("admin");
    await store.reviewKyc(application.id, true);
    await store.signInWithGoogle(profile);
    const example = await store.getEvent("khach123");
    await store.createEvent({
      title: "Public concert",
      type: example.type,
      city: example.city,
      venue: example.venue,
      kind: example.kind,
      startsAt: example.startsAt,
      endsAt: example.endsAt,
      salesStart: example.salesStart,
      tone: example.tone,
      description: "",
      souvenirDiscount: example.souvenirDiscount,
      groups: example.groups,
    });
    const privateUser = await store.signInWithGoogle({
      name: "Private Participant",
      email: "participant@example.com",
    });
    await store.signOut();
    expect(await store.getOrganizerName(organizer.id)).toBe(profile.name);
    await expect(store.getOrganizerName(privateUser.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(store.listUsers()).rejects.toBeDefined();
  });
  it("keeps session identity per tab and refresh while sharing purchases", async () => {
    const memory = () => {
      const data = new Map<string, string>();
      return {
        getItem: (k: string) => data.get(k) ?? null,
        setItem: (k: string, v: string) => {
          data.set(k, v);
        },
      };
    };
    const aSession = memory(),
      bSession = memory();
    const a = createLocalStore({
      storage,
      sessionStorage: aSession,
      now: () => now,
    });
    await a.signInAsDemo("aram");
    const b = createLocalStore({
      storage,
      sessionStorage: bSession,
      now: () => now,
    });
    expect((await b.getSession())?.id).toBe("aram");
    await b.signInAsDemo("lilit");
    expect((await a.getSession())?.id).toBe("aram");
    const h = await a.createHold({ eventId: "khach123", seats: [place] });
    const seat = async () =>
      (await b.getSeatMap("khach123")).find(
        (s) => s.groupId === "vip" && s.row === 3 && s.seat === 12,
      );
    expect((await seat())?.status).toBe("held");
    await a.pay(h.id);
    now += 1600;
    expect((await seat())?.status).toBe("sold");
    await b.signOut();
    expect(
      (
        await createLocalStore({
          storage,
          sessionStorage: aSession,
        }).getSession()
      )?.id,
    ).toBe("aram");
    expect(
      await createLocalStore({
        storage,
        sessionStorage: bSession,
      }).getSession(),
    ).toBeNull();
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).sessionId).toBeNull();
  });
  it("notifies KYC approval, publishes role changes and requires a rejection reason", async () => {
    await store.signInAsDemo("aram");
    const application = await store.submitKyc({
      organization: "Արամ ՍՊԸ",
      taxId: "12345678",
      documents: ["գրանցում.pdf"],
    });
    await store.signInAsDemo("admin");
    let notifications = 0;
    const off = store.subscribe(() => notifications++);
    await expect(
      store.reviewKyc(application.id, false, " "),
    ).rejects.toMatchObject({ code: "KYC_REASON" });
    expect(
      (await store.listKycApplications()).find((k) => k.id === application.id)
        ?.status,
    ).toBe("pending");
    await store.reviewKyc(application.id, true);
    expect(notifications).toBeGreaterThan(0);
    off();
    await store.setRole("aram", "controller", true);
    await store.signInAsDemo("aram");
    expect((await store.getSession())?.roles).toEqual(
      expect.arrayContaining(["organizer", "controller"]),
    );
    expect(await store.inbox()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          subject: expect.stringContaining("KYC"),
          ticketId: "",
          token: "",
        }),
      ]),
    );
    await store.signInAsDemo("admin");
    await expect(store.reviewKyc(application.id, true)).rejects.toMatchObject({
      code: "KYC_REVIEWED",
    });
    await store.setRole("aram", "controller", false);
    expect(
      (await store.listUsers()).find((u) => u.id === "aram")?.roles,
    ).not.toContain("controller");
    await store.signInAsDemo("lilit");
    const rejected = await store.submitKyc({
      organization: "Լիլիթ ՍՊԸ",
      taxId: "87654321",
    });
    await store.signInAsDemo("admin");
    expect(
      await store.reviewKyc(rejected.id, false, "Փաստաթուղթը բացակայում է"),
    ).toMatchObject({ status: "rejected", note: "Փաստաթուղթը բացակայում է" });
  });
  it("reports current ticket counts through the admin query after resale", async () => {
    const t = await buy();
    await store.signInAsDemo("admin");
    const before = await store.listUsers();
    const aram = before.find((u) => u.id === "aram")!.ticketCount!;
    const lilit = before.find((u) => u.id === "lilit")!.ticketCount!;
    await store.signInAsDemo("aram");
    const listing = await store.listTicket(t.id, 20000);
    await store.signInAsDemo("lilit");
    const hold = await store.holdListing(listing.id);
    await settle(
      await store.payListing(hold.id, { walletSignature: "signed" }),
    );
    const after = await store.listUsers();
    expect(after.find((u) => u.id === "aram")!.ticketCount).toBe(aram - 1);
    expect(after.find((u) => u.id === "lilit")!.ticketCount).toBe(lilit + 1);
    await store.signInAsDemo("aram");
    await expect(store.listUsers()).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
  it("exposes listing seat metadata publicly without exposing private ticket data", async () => {
    const ticket = await buy();
    const listing = await store.listTicket(ticket.id, 20000);
    await store.signOut();
    const rows = await store.listMarket();
    expect(rows.find((row) => row.id === listing.id)).toEqual({
      ...listing,
      place,
      held: false,
    });
    expect(rows[0]).not.toHaveProperty("emailToken");
    expect(rows[0]).not.toHaveProperty("ownerAddress");
    await expect(store.getTicket(ticket.id)).rejects.toBeDefined();
    await store.signInAsDemo("lilit");
    const hold = await store.holdListing(listing.id);
    expect((await store.listMarket())[0].held).toBe(true);
    await store.releaseHold(hold.id);
    expect((await store.listMarket())[0].held).toBe(false);
  });
  it("persists KYC contact details and limits participants to their own applications", async () => {
    await expect(store.listKycApplications()).rejects.toBeDefined();
    await store.signInAsDemo("aram");
    const form = {
      organization: "Test",
      taxId: "12345678",
      contact: "aram@example.com",
      description: "Concerts",
    };
    const application = await store.submitKyc(form);
    expect(await store.listKycApplications()).toEqual([
      expect.objectContaining(form),
    ]);
    const reopened = createLocalStore({ storage, now: () => now });
    expect(await reopened.listKycApplications()).toEqual([application]);
    await store.signInAsDemo("lilit");
    expect(await store.listKycApplications()).toEqual([]);
    await expect(store.reviewKyc(application.id, true)).rejects.toBeDefined();
    await store.signInAsDemo("admin");
    expect(await store.listKycApplications()).toContainEqual(application);
    await store.reviewKyc(application.id, false, "Revise");
    await store.signInAsDemo("aram");
    expect(await store.listKycApplications()).toEqual([
      expect.objectContaining({ status: "rejected", note: "Revise" }),
    ]);
  });
  it("lets participants track only their own explicitly filtered transactions", async () => {
    await store.signInAsDemo("aram");
    const hold = await store.createHold({
      eventId: "khach123",
      seats: [place],
    });
    const tx = await store.pay(hold.id);
    await expect(store.txLog()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(store.txLog({ userId: "lilit" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    now += 1600;
    expect(
      (await store.txLog({ userId: "aram" })).find((t) => t.id === tx.id),
    ).toMatchObject({ status: "Success", ticketIds: [expect.any(String)] });
    await store.signInAsDemo("lilit");
    expect(await store.txLog({ userId: "lilit" })).toEqual([]);
    await expect(store.txLog({ userId: "aram" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
  it("runs Aram → Lilit, invalidates email and pays 18,600 only after event end", async () => {
    const t = await buy();
    expect(t.paid).toBe(17000);
    const l = await store.listTicket(t.id, 20000);
    await expect(store.getQrPayload(t.id)).rejects.toMatchObject({
      code: "TICKET_STATE",
    });
    await store.signInAsDemo("lilit");
    const h = await store.holdListing(l.id);
    expect(
      (
        await settle(
          await store.payListing(h.id, { walletSignature: "signed" }),
        )
      ).status,
    ).toBe("Success");
    await expect(
      store.getTicketByEmailToken(t.emailToken),
    ).rejects.toMatchObject({ code: "EMAIL_TOKEN" });
    await store.signInAsDemo("aram");
    expect((await store.getSession())!.balance).toBeCloseTo(120 - 17000 / 390);
    expect((await store.getSession())!.pendingPayout).toBeCloseTo(18600 / 390);
    expect((await store.getSession())!.pendingPayouts).toEqual([
      expect.objectContaining({ eventId: t.eventId, usdc: 18600 / 390 }),
    ]);
    const e = await store.getEvent(t.eventId);
    now = e.endsAt;
    expect((await store.getSession())!.balance).toBeCloseTo(
      120 - 17000 / 390 + 18600 / 390,
    );
    expect((await store.getSession())!.pendingPayout).toBe(0);
    expect((await store.getSession())!.pendingPayouts).toEqual([]);
    await store.signInAsDemo("lilit");
    expect((await store.myTickets()).find((x) => x.id === t.id)!.status).toBe(
      "Active",
    );
    expect((await store.inbox()).length).toBe(1);
  });
  it("blocks held seats across instances and expires after ten minutes", async () => {
    await store.signInAsDemo("aram");
    const h = await store.createHold({ eventId: "khach123", seats: [place] });
    const other = createLocalStore({ storage, now: () => now });
    await other.signInAsDemo("lilit");
    expect(
      (await other.getSeatMap("khach123")).find(
        (s) => s.row === 3 && s.seat === 12 && s.groupId === "vip",
      )!.status,
    ).toBe("held");
    await expect(
      other.createHold({ eventId: "khach123", seats: [place] }),
    ).rejects.toMatchObject({ code: "SEAT_TAKEN" });
    now += 600000;
    expect(
      (await other.createHold({ eventId: "khach123", seats: [place] })).id,
    ).not.toBe(h.id);
  });
  it("has no per-person ticket cap, keeps one hold and non-stacking discounts", async () => {
    await buy();
    const seats = (await store.getSeatMap("khach123"))
      .filter((s) => s.status === "free")
      .slice(0, 45)
      .map(({ groupId, row, seat }) => ({ groupId, row, seat }));
    const h = await store.createHold({ eventId: "khach123", seats });
    expect(h.seats).toHaveLength(45);
    await expect(
      store.createHold({ eventId: "khach123", seats: [seats[1]] }),
    ).rejects.toMatchObject({ code: "ACTIVE_HOLD" });
    await expect(store.quote(h.id, "PROMO", "souvenir")).rejects.toMatchObject({
      code: "DISCOUNT_STACK",
    });
  });
  it("buys more than 40 tickets across orders and an order beyond 40 seats", async () => {
    await store.signInAsDemo("aram");
    await store.topUp(10000);
    const free = (await store.getSeatMap("khach123"))
      .filter((s) => s.status === "free")
      .map(({ groupId, row, seat }) => ({ groupId, row, seat }));
    const first = await store.createHold({ eventId: "khach123", seats: free.slice(0, 41) });
    expect((await settle(await store.pay(first.id))).status).toBe("Success");
    await store.signInAsDemo("aram");
    const second = await store.createHold({ eventId: "khach123", seats: free.slice(41, 46) });
    expect((await settle(await store.pay(second.id))).status).toBe("Success");
    await store.signInAsDemo("aram");
    expect(
      (await store.myTickets()).filter((t) => t.eventId === "khach123"),
    ).toHaveLength(46);
  });
  it("refuses to confirm a restored reservation that repeats a seat", async () => {
    await store.signInAsDemo("aram");
    const h = await store.createHold({ eventId: "khach123", seats: [place] });
    const saved: State = JSON.parse(storage.getItem(STORAGE_KEY)!);
    saved.holds.find(hold => hold.id === h.id)!.seats = Array(41).fill(place);
    storage.setItem(STORAGE_KEY, JSON.stringify(saved));
    await expect(store.pay(h.id)).rejects.toMatchObject({ code: "SELECTION" });
    expect((await store.getHold(h.id)).status).toBe("Active");
    expect(await store.myTickets()).toHaveLength(0);
  });
  it("preserves platform fee on discounted primary sales and consumes promo uses", async () => {
    await store.signInAsDemo("yl");
    await store.createPromo("khach123", {
      code: "TEST15",
      pct: 0.15,
      limit: 1,
    });
    await store.signInAsDemo("aram");
    const h = await store.createHold({ eventId: "khach123", seats: [place] });
    expect(await store.quote(h.id, "TEST15")).toMatchObject({
      final: 14500,
      platform: 1545,
      face: 12950,
    });
    expect(
      (await settle(await store.pay(h.id, { promoCode: "TEST15" }))).status,
    ).toBe("Success");
    await store.signInAsDemo("yl");
    expect((await store.listPromos("khach123"))[0].used).toBe(1);
  });
  it("keeps an underfunded reservation available for a top-up", async () => {
    await store.signInWithGoogle({
      email: "new@example.com",
      name: "Նոր մասնակից",
    });
    const h = await store.createHold({ eventId: "khach123", seats: [place] });
    await expect(store.pay(h.id)).rejects.toMatchObject({ code: "BALANCE" });
    expect((await store.getHold(h.id)).status).toBe("Active");
    await store.topUp((await store.quote(h.id)).usdc);
    expect((await settle(await store.pay(h.id))).status).toBe("Success");
  });
  it("rejects expired holds and declined external signatures at settlement", async () => {
    await store.signInAsDemo("lilit");
    const h = await store.createHold({ eventId: "khach123", seats: [place] });
    expect((await settle(await store.pay(h.id))).status).toBe("Fail");
    await store.signInAsDemo("aram");
    const h2 = await store.createHold({ eventId: "khach123", seats: [place] });
    const tx = await store.pay(h2.id);
    now += 600001;
    expect((await settle(tx)).status).toBe("Fail");
  });
  it("checks QR windows, burns once and mints souvenir to the owner", async () => {
    const t = await buy(),
      e = await store.getEvent(t.eventId);
    now = e.startsAt - 3600000;
    const qr = await store.getQrPayload(t.id);
    await store.signInAsDemo("gor");
    expect(
      (
        await store.verifyScan(
          e.id,
          signQr("TC1", {
            t: t.id,
            o: t.ownerAddress,
            e: e.id,
            w: windowIndex(now) - 2,
          }),
        )
      ).code,
    ).toBe("WINDOW");
    expect((await store.verifyScan(e.id, qr)).code).toBe("GRANTED");
    expect((await store.verifyScan(e.id, qr)).code).toBe("BURNED");
    expect((await store.gateStats(e.id)).inside).toBe(1);
    await store.signInAsDemo("aram");
    expect((await store.mySouvenirs())[0].ownerId).toBe("aram");
  });
  it("covers invalid, tampered, wrong-event, forbidden, closed, owner, listed and other-device scans", async () => {
    const t = await buy(),
      e = await store.getEvent(t.eventId);
    let qr = await store.getQrPayload(t.id);
    await store.signInAsDemo("gor");
    expect((await store.verifyScan(e.id, "bad")).code).toBe("FORMAT");
    expect((await store.verifyScan(e.id, qr.slice(0, -3) + "AAA")).code).toBe(
      "SIGNATURE",
    );
    expect((await store.verifyScan("jazz", qr)).code).toBe("EVENT");
    expect((await store.verifyScan(e.id, qr)).code).toBe("CLOSED");
    now = e.startsAt - 3600000;
    const signed = (o = t.ownerAddress, id = t.id) =>
      signQr("TC1", { t: id, o, w: windowIndex(now), e: e.id });
    expect((await store.verifyScan(e.id, signed("wrong"))).code).toBe("OWNER");
    expect(
      (await store.verifyScan(e.id, signed(t.ownerAddress, "missing"))).code,
    ).toBe("OTHER_DEVICE");
    await store.signInAsDemo("aram");
    await store.listTicket(t.id, 20000);
    await store.signInAsDemo("gor");
    expect((await store.verifyScan(e.id, signed())).code).toBe("LISTED");
    await store.signInAsDemo("yl");
    await store.unassignController(e.id, "gor@eventra.demo");
    await store.signInAsDemo("gor");
    expect((await store.verifyScan(e.id, signed())).code).toBe("FORBIDDEN");
  });
  it("freezes QR/email/resale, blocks three wrong PINs and reissues safely", async () => {
    const t = await buy(),
      e = await store.getEvent(t.eventId);
    const p = await store.issueOfflinePass(t.id, "Անի", "1234");
    expect(p.pinHash).toBe(hashPin("1234", p.salt));
    expect(p.qrText).not.toContain("1234");
    await expect(store.getQrPayload(t.id)).rejects.toMatchObject({
      code: "FROZEN",
    });
    await expect(
      store.getQrPayloadByEmailToken(t.emailToken),
    ).rejects.toMatchObject({ code: "FROZEN" });
    await expect(store.listTicket(t.id, 20000)).rejects.toMatchObject({
      code: "FROZEN",
    });
    now = e.startsAt - 3600000;
    await store.signInAsDemo("gor");
    const scan = await store.verifyScan(e.id, p.qrText);
    expect(scan.code).toBe("PIN_REQUIRED");
    expect(scan).toMatchObject({
      guestName: "Անի",
      attemptsRemaining: 3,
      place,
    });
    expect(scan.category).toBe(
      e.groups.find((g) => g.id === place.groupId)?.name,
    );
    expect(await store.submitPassPin(scan.id, "0000")).toMatchObject({
      code: "PIN_INVALID",
      attemptsRemaining: 2,
      guestName: "Անի",
    });
    await store.submitPassPin(scan.id, "0000");
    expect(await store.submitPassPin(scan.id, "0000")).toMatchObject({
      code: "PASS_BLOCKED",
      attemptsRemaining: 0,
    });
    expect((await store.submitPassPin(scan.id, "1234")).code).toBe(
      "PASS_BLOCKED",
    );
    await store.signInAsDemo("aram");
    await store.revokeOfflinePass(t.id);
    const p2 = await store.issueOfflinePass(t.id, "Անի", "5678");
    await store.signInAsDemo("gor");
    expect((await store.verifyScan(e.id, p.qrText)).code).toBe("PASS_REVOKED");
    const s2 = await store.verifyScan(e.id, p2.qrText);
    expect(await store.submitPassPin(s2.id, "5678")).toMatchObject({
      code: "GRANTED",
      place,
      guestName: "Անի",
    });
    expect((await store.submitPassPin(s2.id, "5678")).code).toBe("BURNED");
    await store.signInAsDemo("aram");
    expect((await store.mySouvenirs())[0].ownerId).toBe(t.ownerId);
  });
  it("locks event inventory after sale, cancels and refunds the current owner", async () => {
    const t = await buy();
    await store.signInAsDemo("yl");
    await expect(
      store.updateEvent(t.eventId, { souvenirDiscount: 0.2 }),
    ).rejects.toMatchObject({ code: "EVENT_LOCKED" });
    await expect(
      store.updateEvent(t.eventId, { title: "Նոր վերնագիր" }),
    ).resolves.toBeDefined();
    await store.cancelEvent(t.eventId);
    await store.signInAsDemo("aram");
    expect((await store.getSession())!.balance).toBeCloseTo(120);
    expect((await store.getSession())!.pendingPayout).toBe(0);
    expect((await store.getTicket(t.id)).refunded).toBe(true);
  });
  it("delists automatically at event start and never pays twice", async () => {
    const t = await buy();
    await store.listTicket(t.id, 20000);
    const e = await store.getEvent(t.eventId);
    now = e.startsAt;
    expect((await store.getTicket(t.id)).status).toBe("Active");
    expect(await store.listMarket()).toHaveLength(0);
    now = e.endsAt;
    await store.signInAsDemo("yl");
    const b = (await store.getSession())!.balance;
    expect((await store.getSession())!.balance).toBe(b);
  });
  it("supports GA capacity, role guards, KYC and configured admin email", async () => {
    const s = createLocalStore({
      storage,
      now: () => now,
      adminEmails: ["boss@example.com"],
    });
    await expect(s.listUsers()).rejects.toMatchObject({ code: "AUTH" });
    await s.signInWithGoogle({ email: "boss@example.com", name: "Ադմին" });
    expect((await s.getSession())!.roles).toContain("admin");
    await s.signInAsDemo("aram");
    const k = await s.submitKyc({
      organization: "Նոր կազմակերպություն",
      taxId: "12345678",
    });
    await s.signInAsDemo("admin");
    await s.reviewKyc(k.id, true);
    await s.signInAsDemo("aram");
    const e = await s.createEvent({
      title: "Փոքր համերգ",
      type: "Համերգ",
      city: "Երևան",
      venue: "Դահլիճ",
      kind: "ga",
      salesStart: now - 1000,
      startsAt: now + 3600000,
      endsAt: now + 7200000,
      tone: "#ffffff",
      description: "",
      souvenirDiscount: 0.15,
      groups: [
        { id: "ga", name: "Մուտք", supply: 1, price: 3000, resaleMin: 1100 },
      ],
    } satisfies EventDraft);
    await s.createHold({ eventId: e.id, gaQty: { groupId: "ga", qty: 1 } });
    await s.signInAsDemo("lilit");
    await expect(
      s.createHold({ eventId: e.id, gaQty: { groupId: "ga", qty: 1 } }),
    ).rejects.toMatchObject({ code: "CAPACITY" });
  });
  it("notifies cross-tab subscribers and isolates returned objects", async () => {
    const listeners = new Map<string, EventListener>();
    const target = {
      addEventListener: (k: string, cb: EventListenerOrEventListenerObject) =>
        listeners.set(k, cb as EventListener),
      removeEventListener: (k: string) => listeners.delete(k),
    };
    const s = createLocalStore({
      storage,
      now: () => now,
      eventTarget: target as unknown as Window,
    });
    let calls = 0;
    const off = s.subscribe(() => calls++);
    await s.signInAsDemo("aram");
    const u = (await s.getSession())!;
    u.balance = 999;
    expect((await s.getSession())!.balance).toBe(120);
    const before = calls;
    listeners.get("storage")!({ key: STORAGE_KEY } as unknown as Event);
    expect(calls).toBe(before + 1);
    off();
    s.dispose();
    expect(listeners.size).toBe(0);
  });
});

it("refunds resale buyer at their paid price and cancels all escrow", async () => {
  const t = await buy();
  const l = await store.listTicket(t.id, 20000);
  await store.signInAsDemo("lilit");
  const h = await store.holdListing(l.id);
  await settle(await store.payListing(h.id, { walletSignature: "signed" }));
  await store.signInAsDemo("yl");
  await store.cancelEvent(t.eventId);
  await store.signInAsDemo("lilit");
  expect((await store.getSession())!.balance).toBeCloseTo(85.5);
  await store.signInAsDemo("aram");
  expect((await store.getSession())!.pendingPayout).toBe(0);
  await store.signInAsDemo("yl");
  const otherPayouts = (await store.getSession())!.pendingPayout;
  now = (await store.getEvent(t.eventId)).endsAt;
  expect((await store.getSession())!.balance).toBeCloseTo(otherPayouts);
});
it("applies souvenir discount alone and honors the previous QR window", async () => {
  await store.signInAsDemo("lilit");
  const souvenir = (await store.mySouvenirs())[0];
  const h = await store.createHold({ eventId: "khach123", seats: [place] });
  expect(await store.quote(h.id, undefined, souvenir.id)).toMatchObject({
    final: 14500,
    platform: 1545,
  });
  const tx = await settle(
    await store.pay(h.id, {
      souvenirId: souvenir.id,
      walletSignature: "signed",
    }),
  );
  await store.signInAsDemo("lilit");
  const t = await store.getTicket(tx.ticketIds[0]),
    e = await store.getEvent(t.eventId);
  now = e.startsAt - 3600000;
  const qr = await store.getQrPayload(t.id);
  now += 15000;
  await store.signInAsDemo("gor");
  expect((await store.verifyScan(t.eventId, qr)).code).toBe("GRANTED");
});

describe("organizer reporting access", () => {
  it("scopes transactions to owned events and keeps controller profiles private", async () => {
    const ticket = await buy();
    await store.signInAsDemo("aram");
    await expect(store.txLog()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      store.listEventControllers(ticket.eventId),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await store.signInAsDemo("yl");
    const txs = await store.txLog();
    expect(
      txs.some((t) => t.kind === "Mint" && t.ticketIds.includes(ticket.id)),
    ).toBe(true);
    expect(txs.every((t) => t.eventId === ticket.eventId)).toBe(true);
    const controllers = await store.listEventControllers(ticket.eventId);
    expect(controllers).toEqual([
      { name: "Գոռ Սարգսյան", email: "gor@eventra.demo" },
    ]);
    expect(controllers[0]).not.toHaveProperty("balance");
    await store.signInWithGoogle({
      email: "other@example.com",
      name: "Այլ կազմակերպիչ",
    });
    const other = (await store.getSession())!;
    await store.signInAsDemo("admin");
    await store.setRole(other.id, "organizer", true);
    await store.signInWithGoogle({ email: other.email, name: other.name });
    expect(await store.txLog()).toEqual([]);
    expect(await store.txLog({ eventId: ticket.eventId })).toEqual([]);
    await expect(
      store.listEventControllers(ticket.eventId),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await store.signInAsDemo("admin");
    expect((await store.txLog()).length).toBeGreaterThan(0);
  });

  it("allows sales to start at the event start and rejects later sales", async () => {
    await store.signInAsDemo("yl");
    const base = await store.getEvent("khach123");
    const draft: EventDraft = {
      ...base,
      startsAt: now + 3600000,
      endsAt: now + 7200000,
      salesStart: now + 3600000,
    };
    const event = await store.createEvent(draft);
    expect(event.salesStart).toBe(event.startsAt);
    await expect(
      store.createEvent({ ...draft, salesStart: draft.startsAt + 1 }),
    ).rejects.toMatchObject({ code: "EVENT_DATES" });
  });
});

describe("organizer face-value revenue", () => {
  it("counts discounted primary proceeds and history, never resale receipts", async () => {
    await store.signInAsDemo("yl");
    const historical = (await store.organizerStats()).revenue;
    const seeded = await store.organizerStats("khach123");
    expect(historical).toBeGreaterThan(0);
    await store.createPromo("khach123", { code: "ORG15", pct: 0.15, limit: 2 });
    await store.signInAsDemo("aram");
    const h = await store.createHold({ eventId: "khach123", seats: [place] });
    const quote = await store.quote(h.id, "ORG15");
    const paid = await settle(await store.pay(h.id, { promoCode: "ORG15" }));
    await store.signInAsDemo("yl");
    expect((await store.organizerStats("khach123")).revenue).toBe(
      seeded.revenue + quote.face,
    );
    expect((await store.organizerStats()).revenue).toBe(
      historical + quote.face,
    );
    await store.signInAsDemo("aram");
    const listing = await store.listTicket(paid.ticketIds[0], 20000);
    await store.signInAsDemo("lilit");
    const resaleHold = await store.holdListing(listing.id);
    await settle(
      await store.payListing(resaleHold.id, { walletSignature: "signed" }),
    );
    await store.signInAsDemo("yl");
    expect((await store.organizerStats("khach123")).revenue).toBe(
      seeded.revenue + quote.face,
    );
    expect((await store.organizerStats("khach123")).pendingPayout).toBe(
      seeded.pendingPayout + quote.face,
    );
    await store.cancelEvent("khach123");
    expect((await store.organizerStats("khach123")).revenue).toBe(0);
    expect((await store.organizerStats()).revenue).toBe(
      historical - seeded.revenue,
    );
  });
});
