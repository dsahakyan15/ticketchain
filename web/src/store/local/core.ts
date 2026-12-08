import {
  StoreError,
  type Event,
  type Role,
  type Seat,
  type Ticket,
  type Tx,
  type User,
} from "../types";
import type { State } from "../state";
export interface Context {
  s: State;
  now: () => number;
  adminEmails: string[];
  qrKeys?: { privateKey: Uint8Array; publicKey: Uint8Array };
  requireEmailVerification?: boolean;
}
export const id = () => crypto.randomUUID();
export function check(
  value: unknown,
  code: string,
  message = "Գործողությունը հնարավոր չէ կատարել",
): asserts value {
  if (!value) throw new StoreError(code, message);
}
export const recordInput = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
export const nonemptyText = (value: unknown, maxLength: number): value is string =>
  typeof value === "string" && value.length <= maxLength && value.trim().length > 0;
export const seatIdentity = ({ groupId, row, seat, unit }: Seat) =>
  JSON.stringify([groupId, row, seat, unit]);

export const find = <T extends { id: string }>(rows: T[], key: string): T => {
  const v = rows.find((x) => x.id === key);
  check(v, "NOT_FOUND", "Տվյալը չի գտնվել");
  return v;
};
export function me(c: Context, role?: Role) {
  const u = c.s.users.find((x) => x.id === c.s.sessionId);
  check(u, "AUTH", "Մուտք գործեք ձեր հաշիվ");
  if (role) {
    check(u.roles.includes(role), "FORBIDDEN", "Գործողությունը թույլատրված չէ");
    if (role !== "participant" && c.requireEmailVerification)
      check(u.emailVerified, "PROFILE_REQUIRED", "Հաստատեք ձեր էլ․ հասցեն։");
  }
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

export function requireProfile(c: Context) {
  const u = me(c);
  check(
    u.name.trim() && u.email.trim() && (!c.requireEmailVerification || u.emailVerified),
    "PROFILE_REQUIRED",
    "Լրացրեք ձեր անունը և էլ․ հասցեն՝ շարունակելու համար",
  );
  return u;
}
export function activeWallet(u: User) {
  const wallet =
    u.wallets.find((w) => w.address === u.activeWallet) ||
    u.wallets.find((w) => !w.embedded) ||
    u.wallets[0];
  check(wallet, "WALLET", "Ընտրեք դրամապանակը");
  return wallet;
}
export function organizerHasSales(c: Context, userId: string) {
  return c.s.events.some(
    (e) =>
      e.organizerId === userId &&
      !e.cancelled &&
      e.endsAt > c.now() &&
      (e.firstSale ||
        c.s.tickets.some((t) => t.eventId === e.id && !t.refunded)),
  );
}
export function userView(c: Context, u: User): User {
  const lockedRoles: Role[] = ["participant"];
  if (
    u.roles.includes("admin") &&
    (u.id === c.s.sessionId ||
      c.adminEmails.includes(u.email.toLowerCase()) ||
      c.s.users.filter((x) => x.roles.includes("admin")).length <= 1)
  )
    lockedRoles.push("admin");
  if (organizerHasSales(c, u.id)) lockedRoles.push("organizer");
  return {
    ...u,
    activeWallet: activeWallet(u).address,
    needsOnboarding:
      !u.name.trim() || !u.email.trim() ||
      (c.requireEmailVerification === true && !u.emailVerified),
    lockedRoles,
  };
}
