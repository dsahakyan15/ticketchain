import { parseQr } from "@/domain/qr";
import { afterEach, describe, expect, it } from "vitest";
import { mergeStudioSeedEvents, seed } from "../seed";
import type { EventDraft, HoldInput } from "../types";
import { createLocalStore } from "./index";

const demoDate = Date.parse("2026-12-09T12:00:00+04:00");

describe("store inputs and public inventory", () => {
  let store: ReturnType<typeof createLocalStore> | undefined;

  afterEach(() => store?.dispose());

  function setup(now = () => demoDate, qrPrivateKey?: Uint8Array) {
    const data = new Map<string, string>();
    return (store = createLocalStore({
      storage: {
        getItem: (key) => data.get(key) ?? null,
        setItem: (key, value) => { data.set(key, value); },
      },
      now,
      qrPrivateKey,
    }));
  }

  function eventDraft(): EventDraft {
    return {
      title: "Inventory test show",
      type: "Կինո",
      city: "Երևան",
      venue: "Cinema Moscow",
      kind: "ga",
      salesStart: demoDate - 1000,
      startsAt: demoDate + 8 * 3600000,
      endsAt: demoDate + 10 * 3600000,
      tone: "#245342",
      description: "",
      limit: 1,
      souvenirDiscount: 0,
      groups: [{ id: "ga", name: "Մուտք", supply: 1, price: 5000, resaleMin: 1100 }],
    };
  }

  it("validates draft values and protects system-owned fields", async () => {
    const client = setup();
    await client.signInAsDemo("yl");
    const invalid = { ...eventDraft(), groups: null } as unknown as EventDraft;
    await expect(client.createEvent(invalid)).rejects.toMatchObject({ code: "GROUPS" });
    const { id } = await client.createEvent({
      ...eventDraft(),
      hidden: true,
      organizerId: "gp",
    } as EventDraft);
    await expect(client.updateEvent(id, { hidden: true } as Partial<EventDraft>))
      .rejects.toMatchObject({ code: "EVENT_INPUT" });
    expect(await client.getEvent(id)).toMatchObject({ organizerId: "yl" });
    expect((await client.getEvent(id)).hidden).toBeUndefined();

    const promo = await client.createPromo(id, {
      code: "TEST10", pct: 0.1, limit: 4, unrelated: "ignore",
    } as Parameters<typeof client.createPromo>[1]);
    expect(promo).not.toHaveProperty("unrelated");
    await expect(client.listEvents({ q: 123 } as never)).rejects.toMatchObject({ code: "EVENT_FILTER" });
  });

  it("keeps private events and their seat plans outside public reads", async () => {
    const client = setup();
    await client.signInAsDemo("admin");
    await client.setRole("gp", "organizer", true);
    await client.setRole("gp", "organizer", false);
    expect((await client.getEvent("gyumri")).hidden).toBe(true);
    await client.signInAsDemo("aram");
    expect((await client.getEvent("interstellar")).controllerIds).toEqual([]);
    expect((await client.listEvents({ q: "Interstellar" }))[0].controllerIds).toEqual([]);
    await expect(client.getEvent("gyumri")).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(client.getSeatMap("gyumri")).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(client.getOrganizerName("gp")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("uses canonical seats and excludes holds and returned tickets from sold-out inventory", async () => {
    let now = demoDate;
    const client = setup(() => now);
    await client.signInAsDemo("yl");
    const event = await client.createEvent(eventDraft());
    const soldOut = async () => (await client.listEvents({ q: event.title }))[0].soldOut;
    await client.signInAsDemo("aram");
    const duplicate: HoldInput = {
      eventId: "interstellar",
      seats: [{ groupId: "standard", row: 2, seat: 12 }, { row: 2, seat: 12, groupId: "standard" }],
    };
    await expect(client.createHold(duplicate)).rejects.toMatchObject({ code: "SEAT" });
    const hold = await client.createHold({
      eventId: event.id, gaQty: { groupId: "ga", qty: 1 },
    });
    expect(await soldOut()).toBe(false);
    await client.pay(hold.id);
    now += 2000;
    expect(await soldOut()).toBe(true);
    const ticket = (await client.myTickets()).find((item) => item.eventId === event.id)!;
    await client.listTicket(ticket.id, 5000);
    expect(await soldOut()).toBe(true);
    await client.delistTicket(ticket.id);
    expect(await soldOut()).toBe(true);
    await client.signInAsDemo("yl");
    await client.cancelEvent(event.id);
    expect(await soldOut()).toBe(false);
  });

  it("issues and verifies gate codes with the store-specific signing key", async () => {
    let now = demoDate;
    const client = setup(() => now, new Uint8Array(32).fill(42));
    await client.signInAsDemo("aram");
    const hold = await client.createHold({
      eventId: "interstellar",
      seats: [{ groupId: "standard", row: 2, seat: 12 }],
    });
    await client.pay(hold.id);
    now += 2000;
    const ticket = (await client.myTickets()).find((entry) => entry.eventId === "interstellar")!;
    const event = await client.getEvent(ticket.eventId);
    now = event.startsAt - 3600000;
    const code = await client.getQrPayload(ticket.id);
    expect(parseQr(code).valid).toBe(false);
    await client.signInAsDemo("gor");
    expect((await client.verifyScan(event.id, code)).code).toBe("GRANTED");
  });

  it("keeps future demos available on a fresh launch without rescheduling existing events", () => {
    const secondWeek = demoDate + 7 * 86400000;
    const future = Date.parse("2027-12-09T12:00:00+04:00");
    const initial = seed(demoDate);
    const countBuyable = (state: ReturnType<typeof seed>, at: number) =>
      state.events.filter((event) =>
        !event.cancelled && !event.hidden && event.salesStart <= at && event.startsAt > at &&
        state.users.some((user) => user.id === event.organizerId && user.roles.includes("organizer")),
      ).length;
    expect(countBuyable(initial, secondWeek)).toBe(15);
    expect(countBuyable(initial, future)).toBe(0);
    expect(countBuyable(seed(future), future)).toBe(11);
    const interstellar = initial.events.find((event) => event.id === "interstellar")!;
    mergeStudioSeedEvents(initial, future);
    expect(initial.events.find((event) => event.id === interstellar.id)?.startsAt)
      .toBe(interstellar.startsAt);
  });
});
