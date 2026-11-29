import type { Event, Ticket, OfflinePass, TicketView } from "@/store/types";
import {
  Button,
  Price,
  Skeleton,
  StatusPill,
  ResultMark,
} from "@/components/ui";
import "./tickets.css";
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
  const s = ticket.place,
    g = event.groups.find((g) => g.id === s.groupId)?.name ?? s.groupId;
  return event.kind === "ga"
    ? g + " · №" + (s.unit ?? "—")
    : g + " · շարք " + s.row + ", տեղ " + s.seat;
};
export const message = (e: unknown) =>
  e instanceof Error ? e.message : "Գործողությունը հնարավոր չէ կատարել";
export function ticketState(
  t: Ticket,
  e: Event,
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
export function Status({ ticket }: { ticket: Ticket }) {
  return (
    <StatusPill
      tone={
        ticket.status === "Active"
          ? "positive"
          : ticket.status === "Listed"
            ? "warning"
            : "neutral"
      }
    >
      {ticket.status === "Active"
        ? "Հաստատված է"
        : ticket.status === "Listed"
          ? "Վաճառքում է"
          : "Օգտագործված"}
    </StatusPill>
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
    <dl className="r04-details">
      <dt>Ամսաթիվ</dt>
      <dd>{date(event.startsAt)}</dd>
      <dt>Վայր</dt>
      <dd>{event.venue}</dd>
      <dt>Տեղ</dt>
      <dd>{place(ticket, event)}</dd>
      <dt>Վճարված է</dt>
      <dd>
        <Price amount={ticket.paid} />
      </dd>
      <dt>Տոմս</dt>
      <dd>{ticketCode(ticket.id)}</dd>
    </dl>
  );
}
export function LoadingTicket() {
  return (
    <div role="status" aria-label="Տվյալները բեռնվում են" className="r04-stack">
      <Skeleton height={32} width="65%" />
      <Skeleton height={340} />
    </div>
  );
}
export function ReadError({
  error,
  retry,
}: {
  error: Error;
  retry: () => void;
}) {
  return (
    <div className="r04-stack">
      <p role="alert">{error.message}</p>
      <Button onClick={retry}>Կրկին փորձել</Button>
    </div>
  );
}
export function EntryState({
  label,
  used = false,
}: {
  label: string;
  used?: boolean;
}) {
  return (
    <div className="r04-entry-state" role="status">
      {used && <ResultMark success />}
      <h2>{label}</h2>
    </div>
  );
}

export const ticketCode = (id: string) =>
  "TC-" + id.replace(/^TC-/i, "").slice(0, 6).toUpperCase();
export function TicketStateDetails({ view }: { view: TicketView }) {
  if (view.ticket.refunded)
    return <p>Վերադարձված է {money(view.ticket.paid)}</p>;
  if (view.ticket.status === "Burned")
    return <p>Մուտք՝ {view.usedAt ? date(view.usedAt) : "—"}</p>;
  if (view.pass?.active) return <p>{view.pass.guestName}</p>;
  return null;
}
