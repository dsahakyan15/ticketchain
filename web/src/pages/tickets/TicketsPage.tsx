import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import { useNow } from "@/components/Countdown";
import { windowIndex } from "@/domain";
import { date, place, Status } from "./shared";
export default function TicketsPage() {
  const now = useNow();
  const query = useQuery(async () => {
    const tickets = await store.myTickets();
    return Promise.all(
      tickets.map(async (ticket) => ({
        ticket,
        event: await store.getEvent(ticket.eventId),
        pass: await store.getOfflinePass(ticket.id),
      })),
    );
  }, [windowIndex(now)]);
  return (
    <>
      <div className="title-row">
        <div>
          <h1>Իմ տոմսերը</h1>
          <p className="sub">{query.data?.length ?? 0} տոմս</p>
        </div>
        <div className="actions">
          <Link className="btn" to="/souvenirs">
            Իմ հուշանվերները
          </Link>
          <Link className="btn" to="/market">
            Երկրորդային շուկա
          </Link>
        </div>
      </div>
      {query.error ? (
        <p role="alert">{query.error.message}</p>
      ) : query.loading ? (
        <p role="status">Բեռնվում է…</p>
      ) : !query.data?.length ? (
        <div className="empty">
          Դեռ տոմս չունեք։ <Link to="/">Դիտել միջոցառումները</Link>
        </div>
      ) : (
        <div className="panel-stack">
          {[...new Set(query.data.map((row) => row.event.id))].map(
            (eventId) => {
              const rows = query.data!.filter(
                (row) => row.event.id === eventId,
              );
              const event = rows[0].event;
              return (
                <section className="panel" key={eventId}>
                  <header>
                    <h2>{event.title}</h2>
                    <span className="meta">{date(event.startsAt)}</span>
                  </header>
                  {rows.map(({ ticket, pass }) => (
                    <div
                      key={ticket.id}
                      className={
                        "ticket" + (ticket.status === "Burned" ? " burned" : "")
                      }
                      style={{
                        gridTemplateColumns: "minmax(0, 1fr) auto",
                        overflowWrap: "anywhere",
                      }}
                    >
                      <div>
                        <b>{place(ticket, event)}</b>
                        <div className="ev-meta">
                          {event.venue} · {ticket.id}
                        </div>
                        <Status ticket={ticket} />
                        {event.endsAt <= now && <p>մուտքը փակ է</p>}
                        {event.cancelled && <p>Միջոցառումը չեղարկված է</p>}
                        {pass?.active && (
                          <p>
                            {pass.blocked
                              ? "Օֆլայն անցաթուղթն արգելափակված է"
                              : "Օֆլայն անցաթուղթ ակտիվ է"}
                          </p>
                        )}
                      </div>
                      <Link className="btn" to={"/tickets/" + ticket.id}>
                        Դիտել տոմսը
                      </Link>
                    </div>
                  ))}
                </section>
              );
            },
          )}
        </div>
      )}
    </>
  );
}
