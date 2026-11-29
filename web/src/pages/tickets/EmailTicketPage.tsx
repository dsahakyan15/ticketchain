import { Link, useParams } from "react-router-dom";
import { store, StoreError } from "@/store";
import { useQuery } from "@/store/react";
import { windowIndex } from "@/domain";
import { useNow } from "@/components/Countdown";
import { PageHeader, Card, Button } from "@/components/ui";
import LiveQr from "./LiveQr";
import {
  TicketDetails,
  ticketState,
  EntryState,
  LoadingTicket,
} from "./shared";
export default function EmailTicketPage() {
  const { token = "" } = useParams(),
    now = useNow();
  const query = useQuery(async () => {
    const ticket = await store.getTicketByEmailToken(token);
    return { ticket, event: await store.getEvent(ticket.eventId), token };
  }, [token, windowIndex(now)]);
  const data = query.data?.token === token ? query.data : undefined,
    label = data ? ticketState(data.ticket, data.event, null, now) : "";
  return (
    <main className="r04-public">
      <Link className="r04-link" to="/">
        TicketChain
      </Link>
      <PageHeader title={data && !query.error ? data.event.title : "QR տոմս"} />
      {query.error ? (
        <div className="r04-stack">
          <EntryState
            label={
              query.error instanceof StoreError &&
              query.error.code === "EMAIL_TOKEN"
                ? "Հղումն այլևս գործում չէ"
                : "Տոմսը հնարավոր չէ բացել"
            }
          />
          <Button onClick={query.refresh}>Կրկին փորձել</Button>
          <Link className="r04-link" to="/">
            Դիտել միջոցառումները →
          </Link>
        </div>
      ) : !data ? (
        <LoadingTicket />
      ) : (
        <div className="r04-stack">
          <Card className="r04-ticket">
            {label === "Հաստատված է" ? (
              <LiveQr token={token} />
            ) : (
              <EntryState
                label={label}
                used={data.ticket.status === "Burned"}
              />
            )}
          </Card>
          <TicketDetails ticket={data.ticket} event={data.event} />
        </div>
      )}
    </main>
  );
}
