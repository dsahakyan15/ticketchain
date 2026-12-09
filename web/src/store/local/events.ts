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
  seatIdentity,
  nonemptyText,
  recordInput,
  type Context,
} from "./core";
import { breakdown } from "@/domain";
import { isCoverId } from "@/entities/event/model/coverId";
import {
  MAX_EVENT_CAPACITY, MAX_EVENT_GROUPS, MAX_GROUP_PRICE, MAX_TRANSFER_RECIPIENT_TICKETS,
} from "@/entities/event/model/limits";
const draftFields = [
  "title", "type", "city", "venue", "kind", "startsAt", "endsAt", "salesStart",
  "tone", "description", "coverId", "limit", "souvenirDiscount", "groups",
] as const satisfies readonly (keyof EventDraft)[];

const validDate = (value: number) =>
  Number.isSafeInteger(value) && value >= 0 && value <= 8.64e15;

export function validateDraft(draft: EventDraft) {
  check(recordInput(draft), "EVENT_INPUT");
  const { title, type, city, venue, kind, startsAt, endsAt, salesStart, tone, description, coverId,
    limit, souvenirDiscount, groups } = draft;
  check(
    nonemptyText(title, 180) && nonemptyText(type, 100) &&
      nonemptyText(city, 100) && nonemptyText(venue, 180) &&
      typeof description === "string" && description.length <= 6000,
    "EVENT_INPUT",
  );
  check(typeof tone === "string" && /^#[\da-f]{6}$/i.test(tone), "EVENT_INPUT");
  check(kind === "ga" || kind === "seated", "EVENT_INPUT");
  check(
    validDate(startsAt) && validDate(endsAt) && validDate(salesStart) &&
      salesStart <= startsAt && startsAt < endsAt,
    "EVENT_DATES",
  );
  check(coverId == null || isCoverId(coverId), "COVER_INPUT", "Շապիկի նկարը չի ճանաչվել։");
  check(Number.isInteger(limit) && limit >= 1 && limit <= MAX_TRANSFER_RECIPIENT_TICKETS, "LIMIT");
  check(
    Number.isFinite(souvenirDiscount) && souvenirDiscount >= 0 && souvenirDiscount <= 0.9,
    "DISCOUNT",
  );
  check(Array.isArray(groups) && groups.length > 0 && groups.length <= MAX_EVENT_GROUPS, "GROUPS");

  let capacity = 0;
  const zoneIds = new Set<string>();
  const zones = groups.map((zone) => {
    check(recordInput(zone), "GROUPS");
    const { id, name, rows, seats, supply, price, resaleMin } = zone;
    check(nonemptyText(id, 128) && nonemptyText(name, 120) && !zoneIds.has(id), "GROUPS");
    zoneIds.add(id);
    check(
      Number.isSafeInteger(price) && price >= 1100 && price <= MAX_GROUP_PRICE &&
        Number.isSafeInteger(resaleMin) && resaleMin >= 1100 && resaleMin <= price + 10000,
      "PRICE",
    );
    check(Number.isSafeInteger(supply) && supply > 0 && supply <= MAX_EVENT_CAPACITY, "CAPACITY");
    const bounded = (count: number | undefined) =>
      count !== undefined && Number.isSafeInteger(count) && count > 0 && count <= MAX_EVENT_CAPACITY;
    if (kind === "seated")
      check(bounded(rows) && bounded(seats) && supply === rows! * seats!, "SEATS");
    else
      check((rows === undefined || bounded(rows)) && (seats === undefined || bounded(seats)), "SEATS");
    capacity += supply;
    check(capacity <= MAX_EVENT_CAPACITY, "CAPACITY");
    return { id, name, rows, seats, supply, price, resaleMin };
  });
  return {
    title, type, city, venue, kind, startsAt, endsAt, salesStart, tone,
    description, coverId, limit, souvenirDiscount, groups: zones,
  };
}

export function validateEventFilter(filter: EventFilter) {
  check(filter !== null && typeof filter === "object" && !Array.isArray(filter), "EVENT_FILTER");
  const { q, city, type, organizerId, from, to, status, period } = filter;
  check(
    [q, city, type, organizerId].every((value) =>
      value === undefined || (typeof value === "string" && value.length <= 180)) &&
      (from === undefined || validDate(from)) && (to === undefined || validDate(to)) &&
      (from === undefined || to === undefined || from <= to) &&
      (status === undefined || ["past", "ongoing", "upcoming"].includes(status)) &&
      (period === undefined || ["all", "today", "week", "month"].includes(period)),
    "EVENT_FILTER",
  );
}
function isEventVisible(c: Context, event: Event) {
  if (!event.hidden) return true;
  const actor = c.s.users.find((user) => user.id === c.s.sessionId);
  return !!actor && (
    actor.roles.includes("admin") || actor.id === event.organizerId ||
    (actor.roles.includes("controller") && event.controllerIds.includes(actor.id)) ||
    c.s.holds.some((hold) => hold.eventId === event.id && hold.userId === actor.id) ||
    c.s.tickets.some((ticket) => ticket.eventId === event.id && ticket.ownerId === actor.id)
  );
}
function visibleEvent(c: Context, key: string) {
  const event = find(c.s.events, key);
  check(isEventVisible(c, event), "NOT_FOUND", "Տվյալը չի գտնվել");
  return event;
}

function eventForReader(c: Context, event: Event): Event {
  const actor = c.s.users.find((user) => user.id === c.s.sessionId);
  if (actor && (
    actor.id === event.organizerId ||
    actor.roles.includes("admin") ||
    (actor.roles.includes("controller") && event.controllerIds.includes(actor.id))
  )) return event;
  return { ...event, controllerIds: [] };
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
    getOrganizerName: (userId: string) => {
      const user = find(c.s.users, userId);
      check(
        c.s.events.some((event) => event.organizerId === user.id && isEventVisible(c, event)) ||
          c.s.souvenirs.some((souvenir) =>
            souvenir.organizerId === user.id && souvenir.ownerId === c.s.sessionId,
          ) || c.s.sessionId === user.id,
        "NOT_FOUND",
        "Տվյալը չի գտնվել",
      );
      return user.name;
    },
    listEvents: (f: EventFilter = {}) => {
      validateEventFilter(f);
      const now = c.now();
      const visible = c.s.events.filter(
        (event) => !event.hidden && matches(event, f) && catalogMatches(event, f, now),
      );
      const soldByEvent = new Map(visible.map((event) => [event.id, new Set<string>()]));
      for (const ticket of c.s.tickets) {
        if (!ticket.refunded)
          soldByEvent.get(ticket.eventId)?.add(seatIdentity(ticket.place));
      }
      return visible.map((event) => ({
        ...eventForReader(c, event),
        soldOut:
          (soldByEvent.get(event.id)?.size ?? 0) >=
          event.groups.reduce((capacity, group) => capacity + group.supply, 0),
      })).sort((a, b) => a.startsAt - b.startsAt);
    },
    getEvent: (key: string) => eventForReader(c, visibleEvent(c, key)),
    getSeatMap: (key: string) => {
      const event = visibleEvent(c, key);
      const tickets = new Set(
        c.s.tickets.filter((ticket) => ticket.eventId === key && !ticket.refunded)
          .map((ticket) => seatIdentity(ticket.place)),
      );
      const holders = new Map<string, string>();
      for (const hold of c.s.holds) {
        if (hold.eventId !== key || hold.status !== "Active") continue;
        for (const place of hold.seats) holders.set(seatIdentity(place), hold.userId);
      }
      return allSeats(event).map((place) => {
        const identity = seatIdentity(place);
        const holder = holders.get(identity);
        const status = tickets.has(identity) ? "sold"
          : holder === undefined ? "free"
            : holder === c.s.sessionId ? "heldByMe" : "held";
        return { ...place, status } as const;
      });
    },
    createEvent: (draft: EventDraft) => {
      const user = me(c, "organizer");
      const fields = validateDraft(draft);
      check(fields.startsAt > c.now(), "EVENT_DATES");
      const event: Event = {
        ...fields,
        id: id(),
        organizerId: user.id,
        controllerIds: [],
        cancelled: false,
        firstSale: false,
      };
      c.s.events.push(event);
      return event;
    },
    updateEvent: (key: string, patch: Partial<EventDraft>) => {
      const event = ownedEvent(c, key);
      check(recordInput(patch), "EVENT_INPUT");
      const fields = Object.keys(patch);
      if (event.firstSale)
        check(
          fields.every((field) => ["title", "description", "tone"].includes(field)),
          "EVENT_LOCKED",
          "Առաջին վաճառքից հետո փոփոխությունն արգելված է",
        );
      check(fields.every((field) => draftFields.some((allowed) => allowed === field)), "EVENT_INPUT");
      const next = validateDraft({ ...event, ...patch });
      for (const field of draftFields)
        if (Object.hasOwn(patch, field)) Object.assign(event, { [field]: next[field] });
      return event;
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
      const e = ownedEvent(c, key);
      check(nonemptyText(email, 254), "CONTROLLER");
      const u = c.s.users.find(
          (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
        );
      check(u && u.roles.includes("controller"), "CONTROLLER");
      if (!e.controllerIds.includes(u.id)) e.controllerIds.push(u.id);
      return e;
    },
    unassignController: (key: string, email: string) => {
      const e = ownedEvent(c, key);
      check(nonemptyText(email, 254), "CONTROLLER");
      const u = c.s.users.find(
          (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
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
        recordInput(input) && nonemptyText(input.code, 64) && Number.isFinite(input.pct) &&
          input.pct > 0 &&
          input.pct <= 0.9 &&
          Number.isSafeInteger(input.limit) &&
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
        pct: input.pct,
        limit: input.limit,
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
