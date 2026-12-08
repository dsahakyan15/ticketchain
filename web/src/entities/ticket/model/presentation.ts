import { eventSeatRow } from "@/components/eventSeatRow";
import type { Event, OfflinePass, Ticket } from "@/store/types";

const months = ["հնվ", "փտվ", "մրտ", "ապր", "մյս", "հնս", "հլս", "օգս", "սեպ", "հոկ", "նոյ", "դեկ"];

export function date(value: number) {
  const time = new Date(value + 4 * 3600000);
  const hour = String(time.getUTCHours()).padStart(2, "0");
  const minute = String(time.getUTCMinutes()).padStart(2, "0");
  return `${time.getUTCDate()} ${months[time.getUTCMonth()]} ${time.getUTCFullYear()}, ${hour}:${minute}`;
}

export const money = (value: number) =>
  new Intl.NumberFormat("hy-AM").format(value) + " ֏";

export const seatLabel = (seat: Ticket["place"], eventId?: string) =>
  seat.unit !== undefined
    ? "№" + seat.unit
    : "Շարք " + (seat.row === undefined ? "—" : eventSeatRow(eventId, seat.row)) + " · Տեղ " + seat.seat;

export function place(ticket: Pick<Ticket, "place">, event: Pick<Event, "id" | "kind" | "groups">) {
  const seat = ticket.place;
  const group = event.groups.find((g) => g.id === seat.groupId)?.name ?? seat.groupId;
  return group + " · " + (event.kind === "ga" ? "№" + (seat.unit ?? "—") : seatLabel(seat, event.id));
}

export function ticketState(
  t: Pick<Ticket, "status" | "refunded">,
  e: Pick<Event, "endsAt" | "cancelled">,
  p: Pick<OfflinePass, "active" | "blocked"> | null | undefined,
  now: number,
) {
  if (t.refunded) return "Գումարը վերադարձված է";
  if (e.cancelled) return "Միջոցառումը չեղարկված է";
  if (t.status === "Burned") return "Օգտագործված";
  if (e.endsAt <= now) return "Մուտքը փակ է";
  if (t.status === "Listed") return "Վաճառքում է";
  if (p?.active)
    return p.blocked ? "Անցաթուղթն արգելափակված է" : "Օֆլայն անցաթուղթ ակտիվ է";
  return "Հաստատված է";
}

export const ticketCode = (id: string) =>
  "TC-" + id.replace(/^TC-/i, "").slice(0, 6).toUpperCase();
