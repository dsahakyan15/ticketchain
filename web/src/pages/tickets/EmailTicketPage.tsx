import { Link, useParams } from "react-router-dom";
import { store, StoreError } from "@/store";
import { useQuery } from "@/store/react";
import { windowIndex } from "@/domain";
import { useNow } from "@/components/Countdown";
import { PageHeader, Card, Button } from "@/components/ui";
import LiveQr from "./LiveQr";
import {
  TicketDetails,
  TicketStateDetails,
  ticketState,
  EntryState,
  LoadingTicket,
} from "./shared";
export default function EmailTicketPage() {
  const { token = "" } = useParams(),
    now = useNow();
  const query = useQuery(async () => {
    return { ...(await store.getTicketViewByEmailToken(token)), token };
  }, [token, windowIndex(now)]);
  const data = query.data?.token === token ? query.data : undefined,
    label = data ? ticketState(data.ticket, data.event, data.pass, now) : "";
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
                ? "Տոմսն այլևս ձերը չէ"
                : "Տոմսը հնարավոր չէ բացել"
            }
          />
          {!(
            query.error instanceof StoreError &&
            query.error.code === "EMAIL_TOKEN"
          ) && <Button onClick={query.refresh}>Կրկին փորձել</Button>}
          <Link className="r04-link" to="/">
            Դիտել միջոցառումները →
          </Link>
        </div>
      ) : !data ? (
        <LoadingTicket />
      ) : (
        <div className="r04-stack">
          <p className="r04-status" aria-live="polite">
            {label}
          </p>
          <Card className="r04-ticket">
            {data.qr ? (
              <LiveQr value={data.qr} />
            ) : (
              <EntryState
                label={label}
                used={data.ticket.status === "Burned"}
              />
            )}
            <TicketStateDetails view={data} />
          </Card>
          {data.ticket.status === "Burned" && (
            <Link className="r04-link" to="/souvenirs">
              Դիտել հուշանվերը →
            </Link>
          )}
          <TicketDetails ticket={data.ticket} event={data.event} />
          {(data.ticket.status === "Listed" || data.pass?.active) && (
            <Link className="r04-link" to={"/tickets/" + data.ticket.id}>
              Տոմսի գործողությունները →
            </Link>
          )}
        </div>
      )}
    </main>
  );
}
