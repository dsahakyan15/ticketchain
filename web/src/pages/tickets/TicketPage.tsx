import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { store, StoreError } from "@/store";
import { useQuery } from "@/store/react";
import { useNow } from "@/components/Countdown";
import { windowIndex } from "@/domain";
import {
  Button,
  Card,
  Dialog,
  PageHeader,
  StickyActionBar,
  useToast,
  Input,
} from "@/components/ui";
import ListTicketPanel from "@/components/resale/ListTicketPanel";
import LiveQr from "./LiveQr";
import OfflinePassPanel from "./OfflinePassPanel";
import {
  message,
  TicketStateDetails,
  TicketDetails,
  ticketState,
  EntryState,
  LoadingTicket,
  ReadError,
} from "./shared";
export default function TicketPage() {
  const { id = "" } = useParams(),
    now = useNow(),
    toast = useToast();
  const [actions, setActions] = useState(false),
    [resaleOpen, setResaleOpen] = useState(false),
    [fallback, setFallback] = useState(false);
  const query = useQuery(async () => {
    return store.getTicketView(id);
  }, [id, windowIndex(now)]);
  if (query.error)
    return (
      <>
        <PageHeader
          title="Տոմս"
          back={<Link to="/tickets">← Իմ տոմսերը</Link>}
        />
        {query.error instanceof StoreError &&
        query.error.code === "FORBIDDEN" ? (
          <EntryState label="Տոմսն այլևս ձերը չէ" />
        ) : (
          <ReadError error={query.error} retry={query.refresh} />
        )}
      </>
    );
  if (!query.data || query.data.ticket.id !== id) return <LoadingTicket />;
  const { ticket, event, pass } = query.data,
    label = ticketState(ticket, event, pass, now);
  const usable = !!query.data.qr,
    available =
      ticket.status === "Active" &&
      !ticket.refunded &&
      !event.cancelled &&
      now < event.endsAt;
  const resaleAvailable = available && now < event.startsAt && !pass?.active;
  const url = new URL("/t/" + ticket.emailToken, window.location.origin).href;
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast({ message: "Հղումը պատճենված է", tone: "positive" });
    } catch (e) {
      setFallback(true);
      toast({ message: message(e), tone: "negative" });
    }
  }
  return (
    <div className="r04-stack">
      <PageHeader
        title={event.title}
        back={
          <Link className="r04-link" to="/tickets">
            ← Իմ տոմսերը
          </Link>
        }
      />
      <p className="r04-status" aria-live="polite">
        {label}
      </p>
      <div className="r04-layout">
        <Card className="r04-ticket">
          {usable ? (
            <LiveQr value={query.data.qr!} />
          ) : (
            <>
              <EntryState label={label} used={ticket.status === "Burned"} />
              <TicketStateDetails view={query.data} />
            </>
          )}
        </Card>
        <div className="r04-stack">
          <TicketDetails ticket={ticket} event={event} />
          {available && pass?.active && now < event.startsAt && (
            <p className="r04-meta">
              Վերավաճառքի համար նախ հետ կանչեք օֆլայն անցաթուղթը։
            </p>
          )}
          {ticket.status === "Listed" &&
            !event.cancelled &&
            now < event.startsAt && (
              <Button
                onClick={async () => {
                  try {
                    await store.delistTicket(id);
                    toast({
                      message: "Տոմսը հանված է վաճառքից",
                      tone: "positive",
                    });
                  } catch (e) {
                    toast({ message: message(e), tone: "negative" });
                  }
                }}
              >
                Հանել վաճառքից
              </Button>
            )}
          {available && pass?.active && (
            <OfflinePassPanel ticket={ticket} event={event} now={now} />
          )}
          {ticket.status === "Burned" && (
            <Link className="r04-link" to="/souvenirs">
              Դիտել հուշանվերը →
            </Link>
          )}
          {(available || ticket.status === "Listed") && (
            <StickyActionBar>
              {resaleAvailable && (
                <Button variant="primary" onClick={() => setResaleOpen(true)}>
                  Դնել վաճառքի
                </Button>
              )}
              <Button
                variant="secondary"
                aria-label="Տոմսի գործողությունները"
                onClick={() => setActions(true)}
              >
                {resaleAvailable ? "Ավելին" : "Տոմսի գործողությունները"}
              </Button>
            </StickyActionBar>
          )}
        </div>
      </div>
      <Dialog
        open={resaleOpen && resaleAvailable}
        onClose={() => setResaleOpen(false)}
        title="Տոմսի վերավաճառք"
      >
        {resaleOpen && resaleAvailable && <ListTicketPanel ticketId={id} />}
      </Dialog>
      <Dialog
        open={actions}
        onClose={() => setActions(false)}
        title="Տոմսի գործողությունները"
      >
        <div className="r04-stack">
          {usable && (
            <>
              <Button onClick={copy}>Պատճենել Email հղումը</Button>
              {fallback && (
                <Input
                  aria-label="Email հղում"
                  readOnly
                  value={url}
                  onFocus={(e) => e.target.select()}
                />
              )}
            </>
          )}
          {available && !pass?.active && (
            <OfflinePassPanel
              key={id}
              ticket={ticket}
              event={event}
              now={now}
            />
          )}
          {!available && ticket.status !== "Listed" && <p>{label}</p>}
        </div>
      </Dialog>
    </div>
  );
}
