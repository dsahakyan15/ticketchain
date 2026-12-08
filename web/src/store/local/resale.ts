import type { EventFilter, Hold, PaymentOptions } from "../types";
import { salesOpen, validResalePrice } from "@/domain";
import {
  check,
  find,
  id,
  journal,
  me,
  requireProfile,
  ownedTicket,
  type Context,
} from "./core";
import { assertLimit, beginPay } from "./purchase";
import { matches, validateEventFilter } from "./events";
import { checkNotTransferring } from "./transfers";
export function resale(c: Context) {
  return {
    listTicket: (key: string, price: number) => {
      requireProfile(c);
      const t = ownedTicket(c, key),
        e = find(c.s.events, t.eventId);
      check(
        !e.hidden && find(c.s.users, e.organizerId).roles.includes("organizer") &&
          salesOpen(e, c.now()) && t.status === "Active" && !t.refunded,
        "TICKET_STATE",
      );
      check(
        !c.s.passes.some((p) => p.ticketId === key && p.active),
        "FROZEN",
        "Օֆլայն անցաթուղթը սառեցրել է տոմսը",
      );
      checkNotTransferring(c, key);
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
      const listing = c.s.listings.find((l) => l.active && l.ticketId === key);
      check(
        !listing ||
          !c.s.holds.some((hold) => hold.listingId === listing.id && hold.status === "Active"),
        "LISTING_HELD",
        "Տոմսը ժամանակավորապես ամրագրված է գնորդի կողմից։",
      );
      t.status = "Active";
      if (listing) listing.active = false;
      journal(c, "Delist", t.ownerId, 0, t.eventId);
    },
    getSoldTicket: (key: string) => {
      const user = me(c);
      const ticket = c.s.tickets.find((t) => t.id === key);
      if (!ticket || ticket.ownerId === user.id) return null;
      const listing = [...c.s.listings].reverse().find((l) =>
        l.ticketId === key &&
        l.sellerId === user.id &&
        c.s.holds.some((h) => h.listingId === l.id && h.status === "Paid"),
      );
      return listing
        ? { event: find(c.s.events, listing.eventId), place: ticket.place, price: listing.price }
        : null;
    },
    listMarket: (f: EventFilter = {}) => {
      validateEventFilter(f);
      return c.s.listings
        .filter((listing) => {
          if (!listing.active) return false;
          const event = find(c.s.events, listing.eventId);
          return !event.hidden && salesOpen(event, c.now()) &&
            find(c.s.users, event.organizerId).roles.includes("organizer") &&
            matches(event, f);
        })
        .map((l) => ({
          ...l,
          place: { ...find(c.s.tickets, l.ticketId).place },
          held: c.s.holds.some(
            (h) => h.listingId === l.id && h.status === "Active",
          ),
        }));
    },
    holdListing: (key: string) => {
      const u = requireProfile(c),
        l = find(c.s.listings, key),
        e = find(c.s.events, l.eventId);
      check(
        l.active && !e.hidden && salesOpen(e, c.now()) &&
          find(c.s.users, e.organizerId).roles.includes("organizer"),
        "LISTING_CLOSED",
      );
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
