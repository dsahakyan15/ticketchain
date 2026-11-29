import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import { useNow } from "@/components/Countdown";
import { windowIndex } from "@/domain";
import ListTicketPanel from "@/components/resale/ListTicketPanel";
import LiveQr from "./LiveQr";
import OfflinePassPanel from "./OfflinePassPanel";
import { message, TicketDetails } from "./shared";
export default function TicketPage() {
  const { id = "" } = useParams();
  const now = useNow();
  const query = useQuery(async () => {
    const ticket = await store.getTicket(id);
    return {
      ticket,
      event: await store.getEvent(ticket.eventId),
      pass: await store.getOfflinePass(id),
    };
  }, [id, windowIndex(now)]);
  const [copy, setCopy] = useState("");
  if (query.error)
    return (
      <>
        <h1>Տոմս</h1>
        <p role="alert">{query.error.message}</p>
        <Link to="/tickets">Իմ տոմսերը</Link>
      </>
    );
  if (!query.data || query.data.ticket.id !== id)
    return <p role="status">Բեռնվում է…</p>;
  const { ticket, event, pass } = query.data;
  const closed = now >= event.endsAt || event.cancelled || ticket.refunded;
  const url = new URL("/t/" + ticket.emailToken, window.location.origin).href;
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopy("Հղումը պատճենված է");
    } catch (e) {
      setCopy(message(e) + "․ պատճենեք ներքևի հղումը");
    }
  }
  return (
    <>
      <Link className="back" to="/tickets">
        ← Իմ տոմսերը
      </Link>
      <div className="title-row">
        <div>
          <h1>QR տոմս</h1>
          <p className="sub">
            Ցույց տվեք այս էկրանը մուտքի մոտ։ Կոդը փոխվում է 15 վայրկյանը մեկ։
          </p>
        </div>
      </div>
      <div className="qr-layout">
        <section className="panel qr-card">
          {closed ? (
            <div className="state-box warn">
              մուտքը փակ է{event.cancelled && " · Միջոցառումը չեղարկված է"}
            </div>
          ) : ticket.status === "Burned" ? (
            <div className="state-box">Տոմսն այրված է մուտքի մոտ</div>
          ) : ticket.status === "Listed" || pass?.active ? (
            <div className="state-box warn">
              <b>QR կոդը սառեցված է</b>
              <span>
                {pass?.active
                  ? "Օֆլայն անցաթուղթ ակտիվ է"
                  : "Տոմսը վաճառքում է"}
              </span>
            </div>
          ) : (
            <LiveQr key={id} ticketId={id} />
          )}
        </section>
        <div className="panel-stack">
          <section className="panel">
            <header>
              <h2>Տոմսի տվյալները</h2>
            </header>
            <TicketDetails ticket={ticket} event={event} />
          </section>
          <section className="panel">
            <header>
              <h2>Email հղում</h2>
            </header>
            <p className="muted">
              Բացվում է առանց մուտքի։ Սառեցվում է վաճառքի կամ ակտիվ անցաթղթի
              դեպքում և անվավեր է դառնում սեփականատիրոջ փոփոխությունից հետո։
            </p>
            <p style={{ overflowWrap: "anywhere" }}>
              <a href={url}>{url}</a>
            </p>
            <button className="btn" onClick={copyLink}>
              Պատճենել հղումը
            </button>
            <p role="status">{copy}</p>
          </section>
          <OfflinePassPanel key={id} ticket={ticket} event={event} now={now} />
          <ListTicketPanel ticketId={id} />
        </div>
      </div>
    </>
  );
}
