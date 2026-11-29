import type { Event, Ticket } from "@/store/types";
export const date = (value: number) => {
  const d = new Date(value + 4 * 3600000);
  const months = [
    "հնվ",
    "փտվ",
    "մրտ",
    "ապր",
    "մյս",
    "հնս",
    "հլս",
    "օգս",
    "սեպ",
    "հոկ",
    "նոյ",
    "դեկ",
  ];
  return (
    d.getUTCDate() +
    " " +
    months[d.getUTCMonth()] +
    " " +
    d.getUTCFullYear() +
    ", " +
    String(d.getUTCHours()).padStart(2, "0") +
    ":" +
    String(d.getUTCMinutes()).padStart(2, "0")
  );
};
export const money = (value: number) =>
  new Intl.NumberFormat("hy-AM").format(value) + " ֏";
export const place = (ticket: Ticket, event: Event) => {
  const seat = ticket.place;
  const group =
    event.groups.find((g) => g.id === seat.groupId)?.name ?? seat.groupId;
  return event.kind === "ga"
    ? group + " · №" + (seat.unit ?? "—")
    : group + " · շարք " + seat.row + ", տեղ " + seat.seat;
};
export const message = (error: unknown) =>
  error instanceof Error ? error.message : "Գործողությունը հնարավոր չէ կատարել";
export function Status({ ticket }: { ticket: Ticket }) {
  return (
    <span
      className={
        "pill " +
        (ticket.status === "Active"
          ? "pos"
          : ticket.status === "Listed"
            ? "warn"
            : "")
      }
    >
      {ticket.status}
    </span>
  );
}
export function TicketDetails({
  ticket,
  event,
}: {
  ticket: Ticket;
  event: Event;
}) {
  return (
    <dl className="kv-list" style={{ overflowWrap: "anywhere" }}>
      <dt>Միջոցառում</dt>
      <dd>
        <b>{event.title}</b>
      </dd>
      <dt>Ամսաթիվ</dt>
      <dd>{date(event.startsAt)}</dd>
      <dt>Վայր</dt>
      <dd>{event.venue}</dd>
      <dt>Տեղ</dt>
      <dd>{place(ticket, event)}</dd>
      <dt>Տոմս</dt>
      <dd>{ticket.id}</dd>
      <dt>NFT mint</dt>
      <dd>{ticket.mint}</dd>
      <dt>Վճարված գին</dt>
      <dd>{money(ticket.paid)}</dd>
      <dt>Կարգավիճակ</dt>
      <dd>
        <Status ticket={ticket} />
      </dd>
    </dl>
  );
}
