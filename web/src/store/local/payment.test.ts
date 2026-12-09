import { beforeEach, expect, it } from "vitest";
import { createLocalStore } from "./index";
import type { Store } from "../types";

let store: Store, now: number;
const place = { groupId: "vip", row: 3, seat: 12 };
beforeEach(() => {
  now = Date.parse("2026-11-29T08:00:00Z");
  const values = new Map<string, string>();
  store = createLocalStore({
    storage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => {
        values.set(key, value);
      },
    },
    now: () => now,
  });
});

it("preserves the reservation when balance is insufficient and accepts an inline top-up", async () => {
  const user = await store.signInWithGoogle({
    name: "Անի",
    email: "ani@example.com",
  });
  const hold = await store.createHold({ eventId: "khach123", seats: [place] });
  await expect(store.pay(hold.id)).rejects.toMatchObject({ code: "BALANCE" });
  expect((await store.getHold(hold.id)).status).toBe("Active");
  expect(await store.txLog({ userId: user.id })).toHaveLength(0);
  await store.topUp((await store.quote(hold.id)).usdc);
  const tx = await store.pay(hold.id);
  await expect(store.releaseHold(hold.id)).rejects.toMatchObject({ code: "PAYMENT_PENDING" });
  now += 1600;
  expect((await store.getHold(hold.id)).status).toBe("Paid");
  expect(
    (await store.txLog({ userId: user.id })).find((t) => t.id === tx.id)
      ?.status,
  ).toBe("Success");
  expect((await store.getSession())?.balance).toBeCloseTo(0);
});

it("allows a new account to top up and buy resale once without losing its reservation", async () => {
  await store.signInAsDemo("aram");
  const primaryHold = await store.createHold({
    eventId: "khach123",
    seats: [place],
  });
  await store.pay(primaryHold.id);
  now += 1600;
  const ticket = (await store.myTickets())[0];
  const listing = await store.listTicket(ticket.id, 20000);
  const buyer = await store.signInWithGoogle({
    name: "Լիա",
    email: "lia@example.com",
  });
  const hold = await store.holdListing(listing.id);
  await expect(store.payListing(hold.id)).rejects.toMatchObject({
    code: "BALANCE",
  });
  expect((await store.getHold(hold.id)).status).toBe("Active");
  expect(
    (await store.listMarket()).find((l) => l.id === listing.id)?.held,
  ).toBe(true);
  await store.topUp((await store.quote(hold.id)).usdc);
  await store.payListing(hold.id);
  await expect(store.releaseHold(hold.id)).rejects.toMatchObject({ code: "PAYMENT_PENDING" });
  await expect(store.payListing(hold.id)).rejects.toMatchObject({
    code: "PAYMENT_PENDING",
  });
  now += 1600;
  expect((await store.getTicket(ticket.id)).ownerId).toBe(buyer.id);
  expect((await store.getSession())?.balance).toBeCloseTo(0);
  await expect(store.payListing(hold.id)).rejects.toBeDefined();
  expect((await store.getSession())?.balance).toBeCloseTo(0);
  expect(await store.listMarket()).toHaveLength(0);
});
