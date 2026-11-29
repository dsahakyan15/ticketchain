import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import { useNow } from "@/components/Countdown";
import { windowIndex } from "@/domain";
import { PageHeader, List, ListRow, EmptyState } from "@/components/ui";
import { date, place, ticketState, LoadingTicket, ReadError } from "./shared";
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
  const groups = [...new Set(query.data?.map((r) => r.event.id))];
  return (
    <div className="r04-stack">
      <PageHeader
        title="Իմ տոմսերը"
        action={
          <Link className="r04-link" to="/souvenirs">
            Իմ հուշանվերները →
          </Link>
        }
      />
      {query.error ? (
        <ReadError error={query.error} retry={query.refresh} />
      ) : !query.data ? (
        <LoadingTicket />
      ) : !query.data.length ? (
        <EmptyState
          title="Դեռ տոմս չունեք"
          action={
            <Link className="r04-link" to="/">
              Դիտել միջոցառումները →
            </Link>
          }
        />
      ) : (
        <div className="r04-collection">
          {groups.map((id) => {
            const rows = query.data!.filter((r) => r.event.id === id),
              event = rows[0].event;
            return (
              <section key={id}>
                <h2>{event.title}</h2>
                <p className="r04-meta">
                  {date(event.startsAt)} · {event.venue}
                </p>
                <List>
                  {rows.map(({ ticket, pass }) => (
                    <ListRow
                      key={ticket.id}
                      trailing={
                        <Link className="r04-link" to={"/tickets/" + ticket.id}>
                          Բացել →
                        </Link>
                      }
                    >
                      <p className="r04-status">
                        {ticketState(ticket, event, pass, now)}
                      </p>
                      <p>{place(ticket, event)}</p>
                    </ListRow>
                  ))}
                </List>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
