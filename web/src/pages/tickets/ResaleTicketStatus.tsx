import { useState } from "react";
import { Armchair, CalendarDays, CircleCheck, Info } from "lucide-react";
import { Link } from "react-router-dom";
import { EventArtwork } from "@/entities/event";
import { date, place } from "@/entities/ticket";
import { ResaleBreakdown, type MarketOffer } from "@/features/resale";
import { Button, ConfirmDialog, PageHeader, StatusPill, useToast } from "@/shared/ui";
import { store, type Event, type SoldTicket, type Ticket } from "@/store";

export function ListedTicketView({
  event, ticket, listing,
}: {
  event: Event;
  ticket: Ticket;
  listing?: MarketOffer;
}) {
  const [confirm, setConfirm] = useState(false);
  const toast = useToast();
  const seat = place(ticket, event);
  return (
    <div className="account-screen account-resale-state">
      <PageHeader title="Տոմսը վաճառքում է" />
      <section className="account-panel account-listed-ticket">
        <EventArtwork event={event} variant="poster" eager />
        <div className="account-ticket-summary">
          <h2>{event.title}</h2>
          <p>{event.venue}</p>
          <p className="account-ticket-meta"><CalendarDays size={18} aria-hidden="true" />{date(event.startsAt)}</p>
          <p className="account-ticket-meta"><Armchair size={18} aria-hidden="true" />{seat}</p>
        </div>
        <StatusPill tone="positive">Վաճառքում է</StatusPill>
      </section>
      {listing && (
        <section className="account-panel" aria-label="Վաճառքի գումար">
          <ResaleBreakdown price={listing.price} />
        </section>
      )}
      <p className="account-resale-note"><Info size={20} aria-hidden="true" />Տոմսը ժամանակավորապես չի գործում։</p>
      <div className="account-actions">
        <Button variant="secondary" disabled={listing?.held} onClick={() => setConfirm(true)}>
          {listing?.held ? "Ամրագրված է գնորդի կողմից" : "Հանել վաճառքից"}
        </Button>
        {listing && (
          <Link className="account-button" to={"/market?listing=" + encodeURIComponent(listing.id)}>
            Բացել հայտարարությունը
          </Link>
        )}
        <Link className="r04-link" to="/tickets">Իմ տոմսերը</Link>
      </div>
      <ConfirmDialog
        className="account-dialog"
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Հանե՞լ վաճառքից"
        consequences={
          <>
            <p>{event.title} · {seat}</p>
            <p>Հայտարարությունը կհեռացվի, և տոմսը նորից ակտիվ կլինի։</p>
          </>
        }
        confirmLabel="Հանել վաճառքից"
        danger={false}
        onConfirm={async () => {
          await store.delistTicket(ticket.id);
          toast({ message: "Տոմսը հանված է վաճառքից", tone: "positive" });
        }}
      />
    </div>
  );
}

export function SoldTicketView({ sold }: { sold: SoldTicket }) {
  const { event, price } = sold;
  return (
    <div className="account-screen account-resale-state">
      <header className="ui-page-header">
        <h1 className="account-sold-title"><CircleCheck aria-hidden="true" />Տոմսը վաճառվել է</h1>
      </header>
      <section className="account-panel account-sold-ticket">
        <div className="account-ticket-summary">
          <EventArtwork event={event} eager />
          <h2>{event.title}</h2>
          <p>{event.venue}</p>
          <p>{date(event.startsAt)}</p>
          <p>{place(sold, event)}</p>
        </div>
        <ResaleBreakdown price={price} />
      </section>
      <p>Տոմսն այժմ գնորդի հաշվին է։</p>
      <Link className="account-button account-button--primary" to="/tickets">Իմ տոմսերը</Link>
    </div>
  );
}
