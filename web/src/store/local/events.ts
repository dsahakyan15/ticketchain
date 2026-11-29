import type { Event, EventDraft, EventFilter, Promo } from "../types";
import {
  check,
  find,
  id,
  journal,
  me,
  ownedEvent,
  stats,
  allSeats,
  sameSeat,
  type Context,
} from "./core";
import { breakdown } from "@/domain";
export function validateDraft(d: EventDraft) {
  check(
    d.title.trim() &&
      d.venue.trim() &&
      Number.isFinite(d.startsAt) &&
      Number.isFinite(d.endsAt) &&
      Number.isFinite(d.salesStart) &&
      d.salesStart <= d.startsAt &&
      d.startsAt < d.endsAt,
    "EVENT_DATES",
  );
  check(Number.isInteger(d.limit) && d.limit >= 1 && d.limit <= 4, "LIMIT");
  check(d.souvenirDiscount >= 0 && d.souvenirDiscount <= 0.9, "DISCOUNT");
  check(
    d.groups.length &&
      new Set(d.groups.map((g) => g.id)).size === d.groups.length,
    "GROUPS",
  );
  for (const g of d.groups) {
    check(
      g.name.trim() &&
        Number.isInteger(g.price) &&
        g.price >= 1100 &&
        g.resaleMin >= 1100 &&
        g.resaleMin <= g.price + 10000,
      "PRICE",
    );
    check(Number.isInteger(g.supply) && g.supply > 0, "CAPACITY");
    if (d.kind === "seated")
      check(
        Number.isInteger(g.rows) &&
          Number.isInteger(g.seats) &&
          g.rows! > 0 &&
          g.seats! > 0 &&
          g.supply === g.rows! * g.seats!,
        "SEATS",
      );
  }
}
export const matches = (e: Event, f: EventFilter = {}) =>
  (!f.q || (e.title + e.venue).toLowerCase().includes(f.q.toLowerCase())) &&
  (!f.city || e.city === f.city) &&
  (!f.type || e.type === f.type) &&
  (!f.organizerId || e.organizerId === f.organizerId) &&
  (f.from === undefined || e.startsAt >= f.from) &&
  (f.to === undefined || e.startsAt <= f.to);
export function events(c: Context) {
  return {
    getOrganizerName: (userId: string) => find(c.s.users, userId).name,
    listEvents: (f: EventFilter = {}) =>
      c.s.events
        .filter(
          (e) => !e.hidden && matches(e, f) && catalogMatches(e, f, c.now()),
        )
        .sort((a, b) => a.startsAt - b.startsAt),
    getEvent: (key: string) => find(c.s.events, key),
    getSeatMap: (key: string) => {
      const e = find(c.s.events, key);
      return allSeats(e).map((place) => {
        const sold = c.s.tickets.some(
          (t) => t.eventId === key && !t.refunded && sameSeat(t.place, place),
        );
        const held = c.s.holds.find(
          (h) =>
            h.eventId === key &&
            h.status === "Active" &&
            h.seats.some((s) => sameSeat(s, place)),
        );
        return {
          ...place,
          status: sold
            ? ("sold" as const)
            : held
              ? held.userId === c.s.sessionId
                ? ("heldByMe" as const)
                : ("held" as const)
              : ("free" as const),
        };
      });
    },
    createEvent: (draft: EventDraft) => {
      const u = me(c, "organizer");
      validateDraft(draft);
      check(draft.startsAt > c.now(), "EVENT_DATES");
      const e: Event = {
        ...draft,
        id: id(),
        organizerId: u.id,
        controllerIds: [],
        cancelled: false,
        firstSale: false,
      };
      c.s.events.push(e);
      return e;
    },
    updateEvent: (key: string, patch: Partial<EventDraft>) => {
      const e = ownedEvent(c, key);
      if (e.firstSale)
        check(
          Object.keys(patch).every((k) =>
            ["title", "description", "tone"].includes(k),
          ),
          "EVENT_LOCKED",
          "Առաջին վաճառքից հետո փոփոխությունն արգելված է",
        );
      validateDraft({ ...e, ...patch });
      Object.assign(e, patch);
      return e;
    },
    eventRefundSummary: (key: string) => {
      ownedEvent(c, key);
      const tickets = c.s.tickets.filter(
        (t) => t.eventId === key && !t.refunded,
      );
      return {
        count: tickets.length,
        amount: tickets.reduce((sum, t) => sum + t.paid, 0),
      };
    },
    cancelEvent: (key: string) => {
      const e = ownedEvent(c, key);
      check(!e.cancelled && c.now() < e.startsAt, "CANCEL_CLOSED");
      e.cancelled = true;
      for (const t of c.s.tickets.filter(
        (t) => t.eventId === key && !t.refunded,
      )) {
        find(c.s.users, t.ownerId).balance += t.paid / 390;
        t.refunded = true;
        if (t.status === "Listed") t.status = "Active";
        journal(c, "Refund", t.ownerId, t.paid, key);
        c.s.mails.push({
          id: id(),
          userId: t.ownerId,
          ticketId: t.id,
          token: "",
          read: false,
          subject: `${e.title} · Չեղարկված է։ Վերադարձված է ${t.paid.toLocaleString("hy-AM")} ֏։`,
          createdAt: c.now(),
        });
      }
      c.s.listings
        .filter((l) => l.eventId === key)
        .forEach((l) => (l.active = false));
      c.s.holds
        .filter((h) => h.eventId === key)
        .forEach((h) => (h.status = "Released"));
      c.s.passes
        .filter((p) =>
          c.s.tickets.some((t) => t.eventId === key && t.id === p.ticketId),
        )
        .forEach((p) => (p.active = false));
      c.s.payouts
        .filter((p) => p.eventId === key && p.status === "held")
        .forEach((p) => (p.status = "cancelled"));
      return e;
    },
    assignController: (key: string, email: string) => {
      const e = ownedEvent(c, key),
        u = c.s.users.find(
          (u) => u.email.toLowerCase() === email.toLowerCase(),
        );
      check(u && u.roles.includes("controller"), "CONTROLLER");
      if (!e.controllerIds.includes(u.id)) e.controllerIds.push(u.id);
      return e;
    },
    unassignController: (key: string, email: string) => {
      const e = ownedEvent(c, key),
        u = c.s.users.find(
          (u) => u.email.toLowerCase() === email.toLowerCase(),
        );
      check(u, "CONTROLLER");
      e.controllerIds = e.controllerIds.filter((x) => x !== u.id);
      return e;
    },
    listEventControllers: (key: string) => {
      const e = ownedEvent(c, key);
      return c.s.users
        .filter((u) => e.controllerIds.includes(u.id))
        .map(({ name, email }) => ({ name, email }));
    },
    createPromo: (
      key: string,
      input: Pick<Promo, "code" | "pct" | "limit">,
    ) => {
      ownedEvent(c, key);
      check(
        input.code.trim() &&
          input.pct > 0 &&
          input.pct <= 0.9 &&
          Number.isInteger(input.limit) &&
          input.limit > 0,
        "PROMO",
      );
      check(
        !c.s.promos.some(
          (p) =>
            p.eventId === key && p.code === input.code.trim().toUpperCase(),
        ),
        "PROMO_EXISTS",
      );
      const p = {
        ...input,
        code: input.code.trim().toUpperCase(),
        id: id(),
        eventId: key,
        used: 0,
      };
      c.s.promos.push(p);
      return p;
    },
    listPromos: (key: string) => {
      ownedEvent(c, key);
      return c.s.promos.filter((p) => p.eventId === key);
    },
    organizerStats: (key?: string) => {
      const u = me(c, "organizer");
      if (key) ownedEvent(c, key);
      const mine = c.s.events.filter(
        (e) => e.organizerId === u.id && (!key || e.id === key),
      );
      const ids = mine.filter((e) => !e.cancelled).map((e) => e.id);
      const mints = c.s.txs.filter(
        (t) =>
          t.kind === "Mint" &&
          t.status === "Success" &&
          ids.includes(t.eventId || ""),
      );
      const minted = new Set(mints.flatMap((t) => t.ticketIds));
      // Historical seed tickets predate the transaction journal. Resales never
      // change the organizer's primary-sale proceeds.
      const historical = c.s.tickets.filter(
        (t) => ids.includes(t.eventId) && !t.refunded && !minted.has(t.id),
      );
      return {
        ...stats(c, mine),
        pendingPayout: c.s.payouts
          .filter(
            (p) =>
              ids.includes(p.eventId) &&
              p.userId === u.id &&
              p.status === "held",
          )
          .reduce((n, p) => n + p.amount, 0),
        revenue:
          mints.reduce((n, t) => n + (t.quote?.face || 0), 0) +
          historical.reduce((n, t) => n + breakdown(t.originalPrice).face, 0),
      };
    },
  };
}

/** Calendar filters use the event timezone, independently of browser timezone. */
function catalogMatches(e: Event, f: EventFilter, now: number) {
  if (
    f.status === "past"
      ? e.endsAt > now
      : f.status === "ongoing"
        ? e.startsAt > now || e.endsAt <= now
        : f.status === "upcoming"
          ? e.startsAt <= now
          : e.endsAt <= now
  )
    return false;
  if (!f.period || f.period === "all") return true;
  const offset = 4 * 3600000,
    day = 86400000;
  const d = new Date(now + offset);
  let start =
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - offset;
  let end = start + day;
  if (f.period === "week") {
    start -= ((d.getUTCDay() + 6) % 7) * day;
    end = start + 7 * day;
  }
  if (f.period === "month") {
    start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - offset;
    end = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - offset;
  }
  return e.startsAt >= start && e.startsAt < end;
}
