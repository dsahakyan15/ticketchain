import { useState } from "react";
import { Link } from "react-router-dom";
import { store, StoreError } from "@/store";
import { useQuery } from "@/store/react";
import { useNow } from "@/components/Countdown";
import { windowIndex } from "@/domain";
import { EmptyState, PageHeader, SegmentedControl, StatusPill } from "@/components/ui";
import EventArtwork from "@/components/EventArtwork";
import { date, place, ticketState, LoadingTicket, ReadError } from "./shared";
import TransferHistory from "./TransferHistory";
import "./account.css";

export default function TicketsPage() {
  const now = useNow();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const query = useQuery(async () => {
    const tickets = await store.myTickets();
    const rows = await Promise.all(
      tickets.map(async (ticket) => {
        try {
          const [event, pass] = await Promise.all([
            store.getEvent(ticket.eventId),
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
  const rows = query.data?.filter(({ ticket, event }) => {
    const past = ticket.status === "Burned" || ticket.refunded || event.cancelled || event.endsAt <= now;
    return tab === "past" ? past : !past;
  });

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
      ) : !rows ? (
        <LoadingTicket />
      ) : !rows.length ? (
        <div className="account-panel">
          <EmptyState
            title={query.data?.length ? "Այս բաժնում տոմսեր չկան" : "Դեռ տոմս չունեք"}
            action={<Link className="account-button account-button--primary" to="/">Դիտել միջոցառումները →</Link>}
          />
        </div>
      ) : (
        <div className="account-ticket-list">
          {rows.map(({ ticket, event, pass }) => (
            <article key={ticket.id} className="account-panel account-ticket-row">
              <EventArtwork event={event} />
              <div className="account-ticket-summary">
                <h2>{event.title}</h2>
                <p>{event.venue}</p>
                <p>{date(event.startsAt)}</p>
                <p>{place(ticket, event)}</p>
              </div>
              <div className="account-ticket-row-action">
                <StatusPill tone={tab === "upcoming" && ticket.status === "Active" && !pass?.active ? "positive" : "neutral"}>
                  {ticketState(ticket, event, pass, now)}
                </StatusPill>
                <Link className="account-button account-button--primary" to={"/tickets/" + encodeURIComponent(ticket.id)}>
                  Բացել տոմսը
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
      <Link className="r04-link" to="/souvenirs">Իմ հուշանվերները →</Link>
      <TransferHistory />
    </div>
  );
}
