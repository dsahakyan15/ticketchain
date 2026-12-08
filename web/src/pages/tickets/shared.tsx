import type { Event, Ticket, TicketView } from "@/store/types";
import { date, money, place, ticketCode } from "@/entities/ticket";
export { date, money, place, seatLabel, ticketCode, ticketState } from "@/entities/ticket";
import {
  Button,
  Price,
  Skeleton,
  StatusPill,
  ResultMark,
} from "@/components/ui";
import "./tickets.css";
export const message = (e: unknown) =>
  e instanceof Error ? e.message : "Գործողությունը հնարավոր չէ կատարել";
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

export function TicketStateDetails({
  view,
}: {
  view: Pick<TicketView, "pass" | "usedAt"> & { ticket: Pick<Ticket, "status" | "refunded" | "paid"> };
}) {
  if (view.ticket.refunded)
    return <p>Վերադարձված է {money(view.ticket.paid)}</p>;
  if (view.ticket.status === "Burned")
    return <p>Մուտք՝ {view.usedAt ? date(view.usedAt) : "—"}</p>;
  if (view.pass?.active) return <p>{view.pass.guestName}</p>;
  return null;
}
