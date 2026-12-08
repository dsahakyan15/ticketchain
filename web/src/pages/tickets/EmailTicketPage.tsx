import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { store, StoreError } from "@/store";
import { useQuery } from "@/store/react";
import { windowIndex } from "@/domain";
import { useNow } from "@/components/Countdown";
import { Button, Dialog, PageHeader, Price } from "@/components/ui";
import EventArtwork from "@/components/EventArtwork";
import LiveQr from "./LiveQr";
import {
  date,
  LoadingTicket,
  place,
  ticketCode,
  ticketState,
  TicketStateDetails,
} from "./shared";
import "./studio-tickets.css";

export default function EmailTicketPage() {
  const { token = "" } = useParams();
  const now = useNow();
  const index = windowIndex(now);
  const [qrOpen, setQrOpen] = useState(false);
  const query = useQuery(async () => {
    return { ...(await store.getTicketViewByEmailToken(token)), token };
  }, [token, index]);
  const data = query.data?.token === token ? query.data : undefined;
  const showQr = !query.error && !!data?.qr;
  useEffect(() => {
    if (!showQr) setQrOpen(false);
  }, [showQr, token]);
  const invalid = query.error instanceof StoreError && query.error.code === "EMAIL_TOKEN";

  return (
    <div className="r04-public studio-public-ticket">
      <header className="studio-public-nav">
        <Link className="studio-public-brand" to="/">TicketChain</Link>
        <nav aria-label="Հիմնական նավարկում">
          <Link to="/">Միջոցառումներ</Link>
          <Link to="/market">Վերավաճառք</Link>
          <Link to="/tickets">Իմ տոմսերը</Link>
        </nav>
      </header>
      <div className="studio-public-main">
        {query.error ? (
          <section className="studio-public-error">
            <svg viewBox="0 0 40 40" aria-hidden="true" fill="none">
              <path d="m12 27 5-5m6-5 5-5M15 31l-3 3a6 6 0 0 1-9-9l6-6a6 6 0 0 1 8 0m6 2a6 6 0 0 0 8 0l6-6a6 6 0 0 0-9-9l-3 3M8 8l5 5m14 14 5 5" />
            </svg>
            <h1>Տոմսը հնարավոր չէ բացել</h1>
            <p>{invalid ? "Հղումն այլևս վավեր չէ։" : "Տվյալները հասանելի չեն։"}</p>
            <div>
              <Link className="btn primary" to="/">Դիտել միջոցառումները</Link>
              {!invalid && <Button onClick={query.refresh}>Կրկին փորձել</Button>}
            </div>
          </section>
        ) : (
          <>
            <PageHeader title="Ձեր տոմսը" />
            {!data ? <LoadingTicket /> : (
              <>
                <article className="studio-public-card">
                  <EventArtwork event={data.event} eager />
                  <div className="studio-public-details">
                    <header>
                      <div>
                        <h2>{data.event.title}</h2>
                        <p>{data.event.venue}</p>
                      </div>
                      <p className="studio-ticket-status" aria-live="polite">
                        {ticketState(data.ticket, data.event, data.pass, now)}
                      </p>
                    </header>
                    <dl className="studio-ticket-fields">
                      <div><dt>Ամսաթիվ</dt><dd>{date(data.event.startsAt)}</dd></div>
                      <div><dt>Տեղ</dt><dd>{place(data.ticket, data.event)}</dd></div>
                      <div><dt>Վճարված է</dt><dd><Price amount={data.ticket.paid} /></dd></div>
                    </dl>
                    <footer>
                      <p>Տոմսի համար <strong>{ticketCode(data.ticket.id)}</strong></p>
                      {showQr && (
                        <Button variant="secondary" onClick={() => setQrOpen(true)}>
                          Բացել մուտքի կոդը
                        </Button>
                      )}
                    </footer>
                    <TicketStateDetails view={data} />
                  </div>
                </article>
                <div className="studio-public-actions">
                  <Link className="r04-link" to="/">Միջոցառումներ</Link>
                  {data.ticket.status === "Burned" && (
                    <Link className="r04-link" to="/souvenirs">Դիտել հուշանվերը →</Link>
                  )}
                  {(data.ticket.status === "Listed" || data.pass?.active) && (
                    <Link className="r04-link" to={"/tickets/" + data.ticket.id}>Տոմսի գործողությունները →</Link>
                  )}
                </div>
                {showQr && data.qr && (
                  <Dialog open={qrOpen} onClose={() => setQrOpen(false)} title="Մուտքի կոդը" className="studio-ticket-code-dialog">
                    <LiveQr value={data.qr} />
                  </Dialog>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
