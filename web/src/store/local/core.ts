import {
  StoreError,
  type Event,
  type Role,
  type Seat,
  type Ticket,
  type Tx,
} from "../types";
import type { State } from "../state";
export interface Context {
  s: State;
  now: () => number;
  adminEmails: string[];
}
export const id = () => crypto.randomUUID();
export function check(
  value: unknown,
  code: string,
  message = "Գործողությունը հնարավոր չէ կատարել",
): asserts value {
  if (!value) throw new StoreError(code, message);
}
export const find = <T extends { id: string }>(rows: T[], key: string): T => {
  const v = rows.find((x) => x.id === key);
  check(v, "NOT_FOUND", "Տվյալը չի գտնվել");
  return v;
};
export function me(c: Context, role?: Role) {
  const u = c.s.users.find((x) => x.id === c.s.sessionId);
  check(u, "AUTH", "Մուտք գործեք ձեր հաշիվ");
  if (role)
    check(u.roles.includes(role), "FORBIDDEN", "Գործողությունը թույլատրված չէ");
  return u;
}
export function ownedEvent(c: Context, key: string): Event {
  const u = me(c, "organizer"),
    e = find(c.s.events, key);
  check(e.organizerId === u.id, "FORBIDDEN");
  return e;
}
export function ownedTicket(c: Context, key: string): Ticket {
  const u = me(c),
    t = find(c.s.tickets, key);
  check(t.ownerId === u.id, "FORBIDDEN");
  return t;
}
export const sameSeat = (a: Seat, b: Seat) =>
  a.groupId === b.groupId &&
  a.row === b.row &&
  a.seat === b.seat &&
  a.unit === b.unit;
export function allSeats(e: Event): Seat[] {
  return e.groups.flatMap<Seat>((g) =>
    e.kind === "seated"
      ? Array.from({ length: g.rows! }, (_, r) =>
          Array.from({ length: g.seats! }, (_, s) => ({
            groupId: g.id,
            row: r + 1,
            seat: s + 1,
          })),
        ).flat()
      : Array.from({ length: g.supply }, (_, unit) => ({
          groupId: g.id,
          unit: unit + 1,
        })),
  );
}
export function journal(
  c: Context,
  kind: Tx["kind"],
  userId: string,
  amount = 0,
  eventId?: string,
): Tx {
  const tx: Tx = {
    id: id(),
    kind,
    userId,
    amount,
    eventId,
    status: "Success",
    signature: id() + id(),
    createdAt: c.now(),
    settlesAt: c.now(),
    ticketIds: [],
  };
  c.s.txs.push(tx);
  return tx;
}
export function stats(c: Context, events: Event[]) {
  const ids = events.map((e) => e.id),
    tickets = c.s.tickets.filter((t) => ids.includes(t.eventId) && !t.refunded);
  return {
    sold: tickets.length,
    inside: tickets.filter((t) => t.status === "Burned").length,
    capacity: events.reduce(
      (a, e) => a + e.groups.reduce((n, g) => n + g.supply, 0),
      0,
    ),
    revenue: tickets.reduce((a, t) => a + t.paid, 0),
    pendingPayout: c.s.payouts
      .filter((p) => ids.includes(p.eventId) && p.status === "held")
      .reduce((a, p) => a + p.amount, 0),
  };
}

/** Generate a mock Solana address from 32 random bytes, encoded in base58. */
export function address(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  let n = bytes.reduce((v, b) => v * 256n + BigInt(b), 0n),
    out = "";
  while (n) {
    out = alphabet[Number(n % 58n)] + out;
    n /= 58n;
  }
  for (const b of bytes) {
    if (b !== 0) break;
    out = "1" + out;
  }
  return out;
}
