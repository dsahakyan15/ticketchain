import { afterEach, expect, it } from "vitest";
import { parseQr } from "@/domain";
import { seed } from "../seed";
import type { State } from "../state";
import { createLocalStore, SESSION_KEY, STORAGE_KEY, type StorageAdapter } from "./index";

const disposers: (() => void)[] = [];
afterEach(() => disposers.splice(0).forEach((dispose) => dispose()));

function memory(initial?: State): StorageAdapter {
  const values = new Map<string, string>();
  if (initial) values.set(STORAGE_KEY, JSON.stringify(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
  };
}

function fixture(limit = 2) {
  const state = seed();
  const event = state.events[0];
  const aram = state.users.find((user) => user.id === "aram")!;
  const lilit = state.users.find((user) => user.id === "lilit")!;
  state.seedInventory = false;
  let now = Date.parse("2026-11-29T08:00:00Z");
  event.salesStart = now - 3600_000;
  event.startsAt = now + 7200_000;
  event.endsAt = now + 14400_000;
  event.limit = limit;
  state.tickets = [1, 2].map((n) => ({
    id: "ticket-" + n,
    eventId: event.id,
    ownerId: aram.id,
    ownerAddress: aram.wallets[0].address,
    place: { groupId: event.groups[0].id, row: 1, seat: n },
    status: "Active",
    mint: "mint-" + n,
    paid: event.groups[0].price,
    originalPrice: event.groups[0].price,
    emailToken: "old-" + n,
    boughtAt: now - 1000,
  }));
  const storage = memory(state);
  const newSession = () => {
    const sessionStorage = memory();
    sessionStorage.setItem(SESSION_KEY, "null");
    const store = createLocalStore({ storage, sessionStorage, now: () => now });
    disposers.push(store.dispose);
    return store;
  };
  return {
    sender: newSession(),
    recipient: newSession(),
    newSession,
    aram,
    lilit,
    event,
    storage,
    now: () => now,
    advance: (at: number) => { now = at; },
    mutate: (fn: (saved: State) => void) => {
      const saved = JSON.parse(storage.getItem(STORAGE_KEY)!) as State;
      fn(saved);
      storage.setItem(STORAGE_KEY, JSON.stringify(saved));
    },
  };
}

it("supports an unregistered address with authorization and atomic ownership, QR and link rotation", async () => {
  const { sender, recipient, newSession, event } = fixture();
  await sender.signInAsDemo("aram");
  await expect(sender.inviteTransfer("ticket-1", "unusable")).rejects.toMatchObject({ code: "TRANSFER_EMAIL" });
  const session = await sender.getSession();
  await expect(sender.inviteTransfer("ticket-1", session!.email.toUpperCase())).rejects.toMatchObject({ code: "TRANSFER_EMAIL" });
  const oldQr = await sender.getQrPayload("ticket-1");
  const invitation = await sender.inviteTransfer("ticket-1", "  New.Guest@example.com ");
  expect(invitation).toMatchObject({ email: "new.guest@example.com", status: "pending", delivery: "demo" });
  expect((await sender.getTicketView("ticket-1")).transfer?.id).toBe(invitation.id);
  expect(await sender.getTicketViewByEmailToken("old-1")).not.toHaveProperty("transfer");

  const unrelated = newSession();
  await unrelated.signInAsDemo("lilit");
  await expect(unrelated.getTransfer(invitation.id)).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(unrelated.acceptTransfer(invitation.id)).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(recipient.getTransfer(invitation.id)).rejects.toMatchObject({ code: "AUTH" });
  const guest = await recipient.signInWithGoogle({ name: "New Guest", email: "NEW.GUEST@example.com" });
  expect((await recipient.listTransfers()).map((item) => item.id)).toEqual([invitation.id]);
  await expect(sender.acceptTransfer(invitation.id)).rejects.toMatchObject({ code: "FORBIDDEN" });
  const outcomes = await Promise.allSettled([
    recipient.acceptTransfer(invitation.id),
    recipient.acceptTransfer(invitation.id),
  ]);
  expect(outcomes[0]).toMatchObject({ status: "fulfilled", value: { status: "accepted", recipientId: guest.id } });
  expect(outcomes[1]).toMatchObject({ status: "rejected", reason: { code: "TRANSFER_CLOSED" } });
  const ticket = await recipient.getTicket("ticket-1");
  expect(ticket).toMatchObject({ ownerId: guest.id, ownerAddress: guest.wallets[0].address, admissionVersion: 1 });
  expect(ticket.emailToken).not.toBe("old-1");
  expect(await recipient.inbox()).toHaveLength(1);
  await expect(sender.getTicket("ticket-1")).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(sender.getTicketByEmailToken("old-1")).rejects.toMatchObject({ code: "EMAIL_TOKEN" });
  const controller = newSession();
  await controller.signInAsDemo("gor");
  expect((await controller.verifyScan(event.id, oldQr)).code).toBe("OWNER");
  expect((await controller.verifyScan(event.id, await recipient.getQrPayload(ticket.id))).code).toBe("GRANTED");
});

it("does not revive older QR credentials if a ticket returns to its original wallet", async () => {
  const { sender, recipient, newSession, aram, lilit, event } = fixture();
  await Promise.all([sender.signInAsDemo("aram"), recipient.signInAsDemo("lilit")]);
  const originalQr = await sender.getQrPayload("ticket-1");
  const out = await sender.inviteTransfer("ticket-1", lilit.email);
  await recipient.acceptTransfer(out.id);
  const sentBack = await recipient.inviteTransfer("ticket-1", aram.email);
  await sender.acceptTransfer(sentBack.id);
  const newQr = await sender.getQrPayload("ticket-1");
  expect(parseQr(newQr).payload).toHaveProperty("v", 2);
  const controller = newSession();
  await controller.signInAsDemo("gor");
  expect((await controller.verifyScan(event.id, originalQr)).code).toBe("OWNER");
  expect((await controller.verifyScan(event.id, newQr)).code).toBe("GRANTED");
});

it("serializes competing sales, offline passes and invitations including a buyer's active hold", async () => {
  const { sender, recipient, newSession, lilit, event } = fixture();
  const sameSender = newSession();
  await Promise.all([sender.signInAsDemo("aram"), sameSender.signInAsDemo("aram"), recipient.signInAsDemo("lilit")]);
  const prices = event.groups[0].price;
  const results = await Promise.allSettled([
    sender.inviteTransfer("ticket-1", lilit.email),
    sameSender.inviteTransfer("ticket-1", "other@example.com"),
    sameSender.listTicket("ticket-1", prices),
    sameSender.issueOfflinePass("ticket-1", "Guest", "1234"),
  ]);
  expect(results.map((item) => item.status)).toEqual(["fulfilled", "rejected", "rejected", "rejected"]);
  for (const rejected of results.slice(1)) {
    expect(rejected).toMatchObject({ reason: { code: "TRANSFER_PENDING" } });
  }
  const [first] = await sender.listTransfers();
  await sender.revokeTransfer(first.id);
  const listing = await sender.listTicket("ticket-1", prices);
  const hold = await recipient.holdListing(listing.id);
  await expect(sender.delistTicket("ticket-1")).rejects.toMatchObject({ code: "LISTING_HELD" });
  await expect(sender.inviteTransfer("ticket-1", lilit.email)).rejects.toMatchObject({ code: "TRANSFER_UNAVAILABLE" });
  await recipient.releaseHold(hold.id);
  await sender.delistTicket("ticket-1");
  await sender.issueOfflinePass("ticket-1", "Guest", "1234");
  await expect(sender.inviteTransfer("ticket-1", lilit.email)).rejects.toMatchObject({ code: "TRANSFER_UNAVAILABLE" });
  await sender.revokeOfflinePass("ticket-1");
  await expect(sender.inviteTransfer("ticket-1", lilit.email)).resolves.toMatchObject({ status: "pending" });
});

it("retains owner and releases the reservation when declined, revoked or expired", async () => {
  const { sender, recipient, lilit, event, advance } = fixture();
  await Promise.all([sender.signInAsDemo("aram"), recipient.signInAsDemo("lilit")]);
  const first = await sender.inviteTransfer("ticket-1", lilit.email);
  await expect(recipient.revokeTransfer(first.id)).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(recipient.declineTransfer(first.id)).resolves.toMatchObject({ status: "declined" });
  const second = await sender.inviteTransfer("ticket-1", lilit.email);
  await expect(sender.revokeTransfer(second.id)).resolves.toMatchObject({ status: "revoked" });
  await expect(recipient.acceptTransfer(second.id)).rejects.toMatchObject({ code: "TRANSFER_CLOSED" });
  const third = await sender.inviteTransfer("ticket-1", lilit.email);
  expect(third.expiresAt).toBe(event.startsAt);
  advance(event.startsAt);
  await expect(recipient.getTransfer(third.id)).resolves.toMatchObject({ status: "expired" });
  await expect(recipient.acceptTransfer(third.id)).rejects.toMatchObject({ code: "TRANSFER_CLOSED" });
  await expect(sender.inviteTransfer("ticket-1", lilit.email)).rejects.toMatchObject({ code: "TRANSFER_UNAVAILABLE" });
  expect((await sender.getTicket("ticket-1")).emailToken).toBe("old-1");
});

it("checks held seats and ownership limits at acceptance with no partial write", async () => {
  const { sender, recipient, lilit, event } = fixture(1);
  await Promise.all([sender.signInAsDemo("aram"), recipient.signInAsDemo("lilit")]);
  const a = await sender.inviteTransfer("ticket-1", lilit.email);
  const b = await sender.inviteTransfer("ticket-2", lilit.email);
  const hold = await recipient.createHold({ eventId: event.id, seats: [{ groupId: event.groups[0].id, row: 1, seat: 3 }] });
  await expect(recipient.acceptTransfer(a.id)).rejects.toMatchObject({ code: "LIMIT" });
  await recipient.releaseHold(hold.id);
  await recipient.acceptTransfer(a.id);
  await expect(recipient.acceptTransfer(b.id)).rejects.toMatchObject({ code: "LIMIT" });
  expect((await sender.getTransfer(b.id)).status).toBe("pending");
  expect((await sender.getTicket("ticket-2")).emailToken).toBe("old-2");
});

it("keeps held resale authoritative and exposes only the sale record to the previous seller", async () => {
  const { sender, recipient, newSession, lilit, event, advance } = fixture();
  await Promise.all([sender.signInAsDemo("aram"), recipient.signInAsDemo("lilit")]);
  const price = event.groups[0].price;
  const listing = await sender.listTicket("ticket-1", price);
  const hold = await recipient.holdListing(listing.id);
  const transaction = await recipient.payListing(hold.id, { walletSignature: "confirmed" });
  await expect(sender.delistTicket("ticket-1")).rejects.toMatchObject({ code: "LISTING_HELD" });
  await expect(sender.inviteTransfer("ticket-1", lilit.email)).rejects.toMatchObject({ code: "TRANSFER_UNAVAILABLE" });
  advance(transaction.settlesAt);
  expect(await sender.getSoldTicket("ticket-1")).toMatchObject({ price, event: { id: event.id } });
  expect(await recipient.getSoldTicket("ticket-1")).toBeNull();
  expect(await recipient.getTicket("ticket-1")).toMatchObject({ ownerId: lilit.id, admissionVersion: 1 });
  const other = newSession();
  await other.signInAsDemo("gor");
  expect(await other.getSoldTicket("ticket-1")).toBeNull();
});

it("buys an exact resale offer even if the buyer already owns the event's transfer allowance", async () => {
  const { sender, recipient, lilit, event, mutate, advance } = fixture(1);
  mutate((state) => {
    state.tickets[1].ownerId = lilit.id;
    state.tickets[1].ownerAddress = lilit.wallets[0].address;
  });
  await Promise.all([sender.signInAsDemo("aram"), recipient.signInAsDemo("lilit")]);
  const price = event.groups[0].price - 100;
  const listing = await sender.listTicket("ticket-1", price);
  const hold = await recipient.holdListing(listing.id);
  const transaction = await recipient.payListing(hold.id, { walletSignature: "confirmed" });
  advance(transaction.settlesAt);
  expect(await recipient.getTicket("ticket-1")).toMatchObject({
    ownerId: lilit.id,
    paid: price,
    status: "Active",
  });
  expect((await recipient.myTickets()).map((ticket) => ticket.id)).toEqual(["ticket-1", "ticket-2"]);
});

it("expires invites on a cancelled event or a consumed ticket and migrates legacy data", async () => {
  const { sender, recipient, newSession, lilit, event, mutate } = fixture();
  mutate((state) => { Reflect.deleteProperty(state, "transfers"); });
  await Promise.all([sender.signInAsDemo("aram"), recipient.signInAsDemo("lilit")]);
  const first = await sender.inviteTransfer("ticket-1", lilit.email);
  const second = await sender.inviteTransfer("ticket-2", lilit.email);
  const controller = newSession();
  await controller.signInAsDemo("gor");
  const qr = await sender.getQrPayload("ticket-1");
  expect((await controller.verifyScan(event.id, qr)).code).toBe("GRANTED");
  expect((await recipient.getTransfer(first.id)).status).toBe("expired");
  mutate((state) => { state.events[0].cancelled = true; });
  await expect(recipient.acceptTransfer(second.id)).rejects.toMatchObject({ code: "TRANSFER_CLOSED" });
  expect((await recipient.getTransfer(second.id)).status).toBe("expired");
});
