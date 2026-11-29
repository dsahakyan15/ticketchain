import { Link, useParams } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import { windowIndex } from "@/domain";
import { useNow } from "@/components/Countdown";
import LiveQr from "./LiveQr";
import { TicketDetails } from "./shared";
export default function EmailTicketPage() {
  const { token = "" } = useParams();
  const now = useNow();
  const query = useQuery(async () => {
    const ticket = await store.getTicketByEmailToken(token);
    return { ticket, event: await store.getEvent(ticket.eventId), token };
  }, [token, windowIndex(now)]);
  return (
    <div className="mail-shell">
      <div className="brand">TicketChain</div>
      <h1>QR տոմս</h1>
      {query.error ? (
        <section className="panel">
          <div className="state-box bad">
            <b>հղումն այլևս գործում չէ</b>
            <span>{query.error.message}</span>
          </div>
          <Link className="btn" to="/">
            Դիտել միջոցառումները
          </Link>
        </section>
      ) : !query.data || query.data.token !== token ? (
        <p role="status">Բեռնվում է…</p>
      ) : (
        <div className="panel-stack">
          <section className="panel qr-card">
            {query.data.event.cancelled ||
            query.data.event.endsAt <= now ||
            query.data.ticket.refunded ? (
              <div className="state-box warn">մուտքը փակ է</div>
            ) : query.data.ticket.status === "Burned" ? (
              <div className="state-box">Տոմսն այրված է մուտքի մոտ</div>
            ) : (
              <LiveQr key={token} token={token} />
            )}
          </section>
          <section className="panel">
            <header>
              <h2>Տոմսի տվյալները</h2>
            </header>
            <TicketDetails
              ticket={query.data.ticket}
              event={query.data.event}
            />
          </section>
        </div>
      )}
    </div>
  );
}
