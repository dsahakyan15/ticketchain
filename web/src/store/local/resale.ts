import type { EventFilter, Hold, PaymentOptions } from "../types";
import { salesOpen, validResalePrice } from "@/domain";
import {
  check,
  find,
  id,
  journal,
  requireProfile,
  ownedTicket,
  type Context,
} from "./core";
import { assertLimit, beginPay } from "./purchase";
import { matches } from "./events";
export function resale(c: Context) {
  return {
    listTicket: (key: string, price: number) => {
      requireProfile(c);
      const t = ownedTicket(c, key),
        e = find(c.s.events, t.eventId);
      check(
        salesOpen(e, c.now()) && t.status === "Active" && !t.refunded,
        "TICKET_STATE",
      );
      check(
        !c.s.passes.some((p) => p.ticketId === key && p.active),
        "FROZEN",
        "Օֆլայն անցաթուղթը սառեցրել է տոմսը",
      );
      check(
        validResalePrice(price, find(e.groups, t.place.groupId)),
        "RESALE_PRICE",
      );
      const l = {
        id: id(),
        ticketId: key,
        eventId: e.id,
        sellerId: t.ownerId,
        price,
        active: true,
        createdAt: c.now(),
      };
      c.s.listings.push(l);
      t.status = "Listed";
      journal(c, "List", t.ownerId, price, e.id);
      return l;
    },
    delistTicket: (key: string) => {
      requireProfile(c);
      const t = ownedTicket(c, key);
      check(t.status === "Listed", "TICKET_STATE");
      t.status = "Active";
      c.s.listings
        .filter((l) => l.ticketId === key)
        .forEach((l) => (l.active = false));
      c.s.holds
        .filter(
          (h) =>
            h.listingId &&
            c.s.listings.some(
              (l) => l.id === h.listingId && l.ticketId === key,
            ) &&
            h.status === "Active",
        )
        .forEach((h) => (h.status = "Released"));
      journal(c, "Delist", t.ownerId, 0, t.eventId);
    },
    listMarket: (f?: EventFilter) =>
      c.s.listings
        .filter((l) => l.active && matches(find(c.s.events, l.eventId), f))
        .map((l) => ({
          ...l,
          place: { ...find(c.s.tickets, l.ticketId).place },
          held: c.s.holds.some(
            (h) => h.listingId === l.id && h.status === "Active",
          ),
        })),
    holdListing: (key: string) => {
      const u = requireProfile(c),
        l = find(c.s.listings, key),
        e = find(c.s.events, l.eventId);
      check(l.active && salesOpen(e, c.now()), "LISTING_CLOSED");
      check(l.sellerId !== u.id, "OWN_LISTING");
      check(
        !c.s.holds.some((h) => h.userId === u.id && h.status === "Active"),
        "ACTIVE_HOLD",
      );
      check(
        !c.s.holds.some((h) => h.listingId === key && h.status === "Active"),
        "SEAT_TAKEN",
      );
      assertLimit(c, u.id, e.id, 1);
      const h: Hold = {
        id: id(),
        userId: u.id,
        eventId: e.id,
        seats: [find(c.s.tickets, l.ticketId).place],
        expiresAt: c.now() + 600000,
        status: "Active",
        listingId: key,
      };
      c.s.holds.push(h);
      return h;
    },
    payListing: (key: string, options?: PaymentOptions) =>
      beginPay(c, key, options, true),
  };
}
