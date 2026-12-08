import { useState } from "react";
import { Armchair, ArrowLeft, ArrowRight, CalendarDays, Info, QrCode } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { store, StoreError, type SoldTicket } from "@/store";
import { useQuery } from "@/store/react";
import { useNow } from "@/components/Countdown";
import { salesOpen, windowIndex } from "@/domain";
import {
  Button, ConfirmDialog, Dialog, Input, PageHeader, Price, StatusPill, useToast,
} from "@/shared/ui";
import { ListTicketPanel, ResaleBreakdown } from "@/features/resale";
import LiveQr from "./LiveQr";
import OfflinePassPanel from "./OfflinePassPanel";
import { EventArtwork } from "@/entities/event";
import {
  date, EntryState, LoadingTicket, place, ReadError,
  ticketCode, ticketState, TicketStateDetails,
} from "./shared";
import "./account.css";

export default function TicketPage() {
  const { id = "" } = useParams();
  const now = useNow();
  const toast = useToast();
  const [actions, setActions] = useState(false);
  const [resaleOpen, setResaleOpen] = useState(false);
  const [delist, setDelist] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [fallback, setFallback] = useState(false);
  const query = useQuery(async () => {
    try {
      const view = await store.getTicketView(id);
      const listing = view.ticket.status === "Listed"
        ? (await store.listMarket()).find((item) => item.ticketId === id)
        : undefined;
      return { view, listing };
    } catch (error) {
      if (!(error instanceof StoreError) || error.code !== "FORBIDDEN") throw error;
      const sold = await store.getSoldTicket(id);
      if (!sold) throw error;
      return { sold };
    }
  }, [id, windowIndex(now)]);
  const back = <Link className="r04-link account-icon-link" to="/tickets"><ArrowLeft size={18} aria-hidden="true" /> Իմ տոմսերը</Link>;

  if (query.error) {
    return (
      <div className="account-screen">
        <PageHeader title="Տոմսի մանրամասները" back={back} />
        {query.error instanceof StoreError && query.error.code === "FORBIDDEN" ? (
          <EntryState label="Տոմսն այլևս ձերը չէ" />
        ) : (
          <ReadError error={query.error} retry={query.refresh} />
        )}
      </div>
    );
  }
  if (!query.data) return <LoadingTicket />;
  if (query.data.sold) return <SoldTicketView sold={query.data.sold} />;
  if (!query.data.view || query.data.view.ticket.id !== id) return <LoadingTicket />;

  const { view, listing } = query.data;
  const { ticket, event, pass, transfer } = view;
  const listed = ticket.status === "Listed";
  const label = transfer ? "Փոխանցման հրավերն ուղարկված է" : ticketState(ticket, event, pass, now);
  const available =
    ticket.status === "Active" && !ticket.refunded && !event.cancelled && now < event.endsAt;
  const canTransfer = available && now < event.startsAt && !pass?.active && !transfer;
  const canSell = canTransfer && salesOpen(event, now);
  const usable = !!view.qr;
  const ticketPath = "/tickets/" + encodeURIComponent(id);
  const url = new URL("/t/" + ticket.emailToken, window.location.origin).href;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast({ message: "Հղումը պատճենված է", tone: "positive" });
    } catch {
      setFallback(true);
    }
  }

  if (resaleOpen && canSell) {
    return (
      <div className="account-screen">
        <PageHeader
          title="Տոմսի վերավաճառք"
          back={<Button variant="ghost" onClick={() => setResaleOpen(false)}><ArrowLeft size={19} aria-hidden="true" /> Վերադառնալ տոմսին</Button>}
        />
        <div className="account-columns">
          <section className="account-panel"><ListTicketPanel ticketId={id} /></section>
          <section className="account-panel account-ticket-summary">
            <EventArtwork event={event} className="account-transfer-cover" />
            <h2>{event.title}</h2>
            <p>{event.venue}</p>
            <p>{date(event.startsAt)}</p>
            <p>{place(ticket, event)}</p>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="account-screen">
      <PageHeader title={listed ? "Տոմսը վաճառքում է" : "Տոմսի մանրամասները"} back={back} />
      <div className="account-ticket-detail">
        <EventArtwork event={event} className="account-detail-cover" eager />
        <section className="account-panel account-ticket-summary">
          <h2>{event.title}</h2>
          <p>{event.venue}</p>
          <p className="account-ticket-meta"><CalendarDays size={18} aria-hidden="true" />{date(event.startsAt)}</p>
          <p className="account-ticket-meta"><Armchair size={18} aria-hidden="true" />{place(ticket, event)}</p>
          <dl className="account-pairs account-ticket-lines">
            <dt>Վճարված է</dt>
            <dd><Price amount={ticket.paid} /></dd>
            <dt>Տոմսի համարը</dt>
            <dd>{ticketCode(ticket.id)}</dd>
          </dl>
          <div role="status">
            <StatusPill tone={available && !pass?.active && !transfer ? "positive" : "neutral"}>
              {label}
            </StatusPill>
          </div>
          <TicketStateDetails view={view} />
          {listing && <ResaleBreakdown price={listing.price} />}
          {listed && (
            <p className="account-ticket-meta">
              <Info size={18} aria-hidden="true" />Տոմսը ժամանակավորապես չի գործում։
            </p>
          )}
          {transfer && (
            <Link className="r04-link account-icon-link" to={"/transfer/" + encodeURIComponent(transfer.id)}>
              Դիտել փոխանցման հրավերը <ArrowRight size={17} aria-hidden="true" />
            </Link>
          )}
          {available && pass?.active && (
            <>
              <p>Վերավաճառքի կամ փոխանցման համար նախ հետ կանչեք օֆլայն անցաթուղթը։</p>
              <OfflinePassPanel ticket={ticket} event={event} now={now} />
            </>
          )}
          {listed && !event.cancelled && now < event.startsAt && (
            <Button disabled={listing?.held} onClick={() => setDelist(true)}>
              {listing?.held ? "Ամրագրված է գնորդի կողմից" : "Հանել վաճառքից"}
            </Button>
          )}
          {ticket.status === "Burned" && (
            <Link className="account-button account-icon-link" to="/souvenirs">Դիտել հուշանվերը <ArrowRight size={17} aria-hidden="true" /></Link>
          )}
          <div className="account-ticket-actions">
            {canSell && <Button variant="primary" onClick={() => setResaleOpen(true)}>Դնել վաճառքի</Button>}
            {canTransfer && <Link className="account-button" to={ticketPath + "/transfer"}>Փոխանցել տոմսը</Link>}
            {usable && <Button onClick={() => setQrOpen(true)}><QrCode size={18} aria-hidden="true" /> Ցույց տալ մուտքի QR-ը</Button>}
            {usable && <Button variant="ghost" onClick={() => setActions(true)}>Տոմսի գործողությունները</Button>}
          </div>
        </section>
      </div>
      <ConfirmDialog
        className="account-dialog"
        open={delist && listed}
        onClose={() => setDelist(false)}
        title="Հանե՞լ վաճառքից"
        consequences="Հայտարարությունը կհեռացվի, և տոմսը նորից ակտիվ կլինի։"
        confirmLabel="Հանել վաճառքից"
        danger={false}
        onConfirm={async () => {
          await store.delistTicket(id);
          setResaleOpen(false);
          toast({ message: "Տոմսը հանված է վաճառքից", tone: "positive" });
        }}
      />
      <Dialog
        className="account-dialog"
        open={qrOpen && usable}
        onClose={() => setQrOpen(false)}
        title="Մուտքի QR"
      >
        {qrOpen && view.qr && <LiveQr value={view.qr} />}
      </Dialog>
      <Dialog
        className="account-dialog"
        open={actions && usable}
        onClose={() => setActions(false)}
        title="Տոմսի գործողությունները"
      >
        <div className="r04-stack">
          <Button onClick={copy}>Պատճենել տոմսի հղումը</Button>
          {fallback && (
            <Input aria-label="Տոմսի հղում" readOnly value={url} onFocus={(event) => event.target.select()} />
          )}
          {available && !pass?.active && !transfer && (
            <OfflinePassPanel ticket={ticket} event={event} now={now} />
          )}
        </div>
      </Dialog>
    </div>
  );
}

function SoldTicketView({ sold }: { sold: SoldTicket }) {
  const { event, price } = sold;
  return (
    <div className="account-screen">
      <PageHeader title="Տոմսը վաճառվել է" back={<Link className="r04-link account-icon-link" to="/tickets"><ArrowLeft size={18} aria-hidden="true" /> Իմ տոմսերը</Link>} />
      <div className="account-ticket-detail">
        <EventArtwork event={event} className="account-detail-cover" eager />
        <section className="account-panel account-ticket-summary">
          <h2>{event.title}</h2>
          <p>{event.venue}</p>
          <p>{date(event.startsAt)}</p>
          <p>{place(sold, event)}</p>
          <ResaleBreakdown price={price} />
          <p>Տոմսն այժմ գնորդի հաշվին է։</p>
          <Link className="account-button" to="/tickets">Իմ տոմսերը</Link>
        </section>
      </div>
    </div>
  );
}
