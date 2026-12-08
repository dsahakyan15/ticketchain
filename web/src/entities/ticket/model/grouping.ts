import type { Event, OfflinePass, Ticket } from "@/store/types";

export interface OwnedTicketRow {
  ticket: Ticket;
  event: Event;
  pass: Pick<OfflinePass, "active" | "blocked"> | null;
}

export type TicketPeriod = "upcoming" | "past";

export function groupTickets(rows: readonly OwnedTicketRow[], period: TicketPeriod, now: number) {
  const groups = new Map<string, { event: Event; rows: OwnedTicketRow[] }>();
  for (const row of rows) {
    const { event, ticket } = row;
    const past = Boolean(ticket.status === "Burned" || ticket.refunded || event.cancelled || event.endsAt <= now);
    if ((period === "past") !== past) continue;
    const group = groups.get(event.id);
    if (group) group.rows.push(row);
    else groups.set(event.id, { event, rows: [row] });
  }
  return [...groups.values()].sort((a, b) =>
    period === "past" ? b.event.startsAt - a.event.startsAt : a.event.startsAt - b.event.startsAt,
  );
}
