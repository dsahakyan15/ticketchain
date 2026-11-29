import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { store } from "@/store";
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
    [fallback, setFallback] = useState(false);
  const query = useQuery(async () => {
    const ticket = await store.getTicket(id);
    return {
      ticket,
      event: await store.getEvent(ticket.eventId),
      pass: await store.getOfflinePass(id),
    };
  }, [id, windowIndex(now)]);
  if (query.error)
    return (
      <>
        <PageHeader
          title="Տոմս"
          back={<Link to="/tickets">← Իմ տոմսերը</Link>}
        />
        <ReadError error={query.error} retry={query.refresh} />
      </>
    );
  if (!query.data || query.data.ticket.id !== id) return <LoadingTicket />;
  const { ticket, event, pass } = query.data,
    label = ticketState(ticket, event, pass, now);
  const usable = label === "Հաստատված է",
    available =
      ticket.status === "Active" &&
      !ticket.refunded &&
      !event.cancelled &&
      now < event.endsAt;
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
            <LiveQr ticketId={id} />
          ) : (
            <EntryState label={label} used={ticket.status === "Burned"} />
          )}
        </Card>
        <div className="r04-stack">
          <TicketDetails ticket={ticket} event={event} />
          {ticket.status === "Burned" && (
            <Link className="r04-link" to="/souvenirs">
              Դիտել հուշանվերը →
            </Link>
          )}
          <StickyActionBar>
            <Button variant="secondary" onClick={() => setActions(true)}>
              Տոմսի գործողությունները
            </Button>
          </StickyActionBar>
        </div>
      </div>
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
          {available && (
            <OfflinePassPanel
              key={id}
              ticket={ticket}
              event={event}
              now={now}
            />
          )}{" "}
          {!ticket.refunded &&
            !event.cancelled &&
            now < event.startsAt &&
            !pass?.active &&
            ticket.status !== "Burned" && (
              <ListTicketPanel ticketId={id} />
            )}{" "}
          {!available && ticket.status !== "Listed" && <p>{label}</p>}
        </div>
      </Dialog>
    </div>
  );
}
