import { expect, it } from "vitest";
import { createLocalStore, STORAGE_KEY } from "./index";
import { seed } from "../seed";
import type { State } from "../state";

it("reads QR and entry state atomically, with safe public pass details and live terminal states", async () => {
  const state = seed();
  let now = Date.parse("2026-11-29T08:00:00Z");
  const event = state.events[0];
  event.startsAt = now + 7200000;
  event.endsAt = now + 14400000;
  const ticket = {
    ...state.tickets[0],
    id: "view-ticket",
    eventId: event.id,
    ownerId: "aram",
    ownerAddress: state.users[0].wallets[0].address,
    place: { groupId: "vip", row: 3, seat: 12 },
    status: "Active" as const,
    emailToken: "view-token",
  };
  state.tickets = [ticket];
  state.souvenirs = [];
  const data = new Map([[STORAGE_KEY, JSON.stringify(state)]]);
  const store = createLocalStore({
    storage: {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => {
        data.set(k, v);
      },
    },
    now: () => now,
  });
  await store.signInAsDemo("aram");
  expect((await store.getTicketView(ticket.id)).qr).toMatch(/^TC1/);
  await store.listTicket(ticket.id, 20000);
  expect(
    await store.getTicketViewByEmailToken(ticket.emailToken),
  ).toMatchObject({ ticket: { status: "Listed" }, qr: undefined });
  await store.delistTicket(ticket.id);
  await store.issueOfflinePass(ticket.id, "Անի", "1234");
  const frozen = await store.getTicketViewByEmailToken(ticket.emailToken);
  expect(frozen.qr).toBeUndefined();
  expect(frozen.ticket).not.toHaveProperty("ownerId");
  expect(frozen.ticket).not.toHaveProperty("ownerAddress");
  expect(frozen.ticket).not.toHaveProperty("emailToken");
  expect(frozen.event).not.toHaveProperty("controllerIds");
  expect(frozen.pass).toEqual({
    active: true,
    blocked: false,
    guestName: "Անի",
  });
  expect(frozen.pass).not.toHaveProperty("pinHash");
  await store.revokeOfflinePass(ticket.id);
  const qr = (await store.getTicketView(ticket.id)).qr!;
  await store.signInAsDemo("gor");
  expect((await store.verifyScan(event.id, qr)).code).toBe("GRANTED");
  const burned = await store.getTicketViewByEmailToken(ticket.emailToken);
  expect(burned).toMatchObject({
    ticket: { status: "Burned" },
    usedAt: now,
    qr: undefined,
  });
  await expect(store.getTicketView(ticket.id)).rejects.toMatchObject({
    code: "FORBIDDEN",
  });
  now = event.endsAt;
  expect(
    (await store.getTicketViewByEmailToken(ticket.emailToken)).qr,
  ).toBeUndefined();
  const saved = JSON.parse(data.get(STORAGE_KEY)!) as State;
  saved.tickets[0].refunded = true;
  saved.events[0].cancelled = true;
  data.set(STORAGE_KEY, JSON.stringify(saved));
  expect(
    await store.getTicketViewByEmailToken(ticket.emailToken),
  ).toMatchObject({
    ticket: { refunded: true },
    event: { cancelled: true },
    qr: undefined,
  });
  store.dispose();
});
