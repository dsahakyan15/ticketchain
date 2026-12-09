import { useState } from "react";
import { Armchair, ArrowRight, CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";
import { store, StoreError } from "@/store";
import { useQuery } from "@/store/react";
import { useNow } from "@/components/Countdown";
import { windowIndex } from "@/domain";
import { date, groupTickets, place, ticketState, type TicketPeriod } from "@/entities/ticket";
import { EmptyState, PageHeader, Price, SegmentedControl, StatusPill } from "@/shared/ui";
import { EventArtwork } from "@/entities/event";
import { LoadingTicket, ReadError } from "./shared";
import { TransferHistoryRows } from "./TransferHistory";
import "./account.css";

export default function TicketsPage() {
  const now = useNow();
  const [tab, setTab] = useState<TicketPeriod>("upcoming");
  const history = useQuery(() => store.listTransfers());
  const pendingTransfers = new Set(
    history.data?.filter((transfer) => transfer.status === "pending").map((transfer) => transfer.ticketId),
  );
  const query = useQuery(async () => {
    const tickets = await store.myTickets();
    const eventQueries = new Map(
      [...new Set(tickets.map((ticket) => ticket.eventId))]
        .map((id) => [id, store.getEvent(id)]),
    );
    const rows = await Promise.all(
      tickets.map(async (ticket) => {
        try {
          const [event, pass] = await Promise.all([
            eventQueries.get(ticket.eventId)!,
            store.getOfflinePass(ticket.id),
          ]);
          return { ticket, event, pass };
        } catch (error) {
          if (error instanceof StoreError && error.code === "FORBIDDEN") return null;
          throw error;
        }
      }),
    );
    return rows.filter((row) => row !== null);
  }, [windowIndex(now)]);
  const groups = query.data && groupTickets(query.data, tab, now);

  return (
    <div className="account-screen">
      <PageHeader title="Իմ տոմսերը" />
      <div className="account-tabs">
        <SegmentedControl
          label="Տոմսերի զտում"
          value={tab}
          onChange={setTab}
          options={[
            { value: "upcoming", label: "Առաջիկա" },
            { value: "past", label: "Անցած" },
          ]}
        />
      </div>
      {query.error ? (
        <ReadError error={query.error} retry={query.refresh} />
      ) : !groups ? (
        <LoadingTicket />
      ) : !groups.length ? (
        <div className="account-panel">
          <EmptyState
            title={query.data?.length ? "Այս բաժնում տոմսեր չկան" : "Դեռ տոմս չունեք"}
            action={
              <Link className="account-button account-button--primary" to="/#all-events">
                Դիտել միջոցառումները <ArrowRight size={17} aria-hidden="true" />
              </Link>
            }
          />
        </div>
      ) : (
        <div className="account-ticket-list">
          {groups.map(({ event, rows }) => (
            <article className="account-panel account-ticket-group" key={event.id}>
              <EventArtwork event={event} />
              <div className="account-ticket-summary account-ticket-event">
                <h2>{event.title}</h2>
                <p>{event.venue}</p>
                <p className="account-ticket-meta">
                  <CalendarDays size={18} aria-hidden="true" />
                  {date(event.startsAt)}
                </p>
                <ul className="account-ticket-seats">
                  {rows.map(({ ticket, pass }) => (
                    <li className="account-ticket-row" key={ticket.id}>
                      <div className="account-seat-summary">
                        <span className="account-ticket-meta">
                          <Armchair size={18} aria-hidden="true" />
                          {place(ticket, event)}
                        </span>
                        <small><Price amount={ticket.paid} /></small>
                      </div>
                      <StatusPill tone={tab === "upcoming" && ticket.status === "Active" && !pass?.active && !pendingTransfers.has(ticket.id) ? "positive" : "neutral"}>
                        {ticketState(ticket, event, pass, now, pendingTransfers.has(ticket.id))}
                      </StatusPill>
                      <Link
                        className="account-button account-button--primary"
                        to={"/tickets/" + encodeURIComponent(ticket.id)}
                        aria-label={"Բացել տոմսը · " + place(ticket, event)}
                      >
                        Բացել տոմսը
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      )}
      <Link className="r04-link account-ticket-secondary" to="/souvenirs">
        Իմ հուշանվերները <ArrowRight size={17} aria-hidden="true" />
      </Link>
      {history.error
        ? <ReadError error={history.error} retry={history.refresh} />
        : history.data && <TransferHistoryRows transfers={history.data} />}
    </div>
  );
}
