import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import { PageHeader, List, ListRow, EmptyState } from "@/shared/ui";
import { date, LoadingTicket, ReadError } from "./shared";
import { EventArtwork } from "@/entities/event";
import "./studio-tickets.css";
export default function SouvenirsPage() {
  const query = useQuery(async () => {
    const souvenirs = await store.mySouvenirs(),
      events = await store.listEvents();
    return Promise.all(
      souvenirs.map(async (souvenir) => ({
        souvenir,
        event: await store.getEvent(souvenir.eventId),
        organizer: await store.getOrganizerName(souvenir.organizerId),
        upcoming: events.filter(
          (e) =>
            e.organizerId === souvenir.organizerId &&
            !e.cancelled &&
            e.startsAt > Date.now(),
        ),
      })),
    );
  });
  return (
    <div className="r04-stack studio-souvenirs">
      <PageHeader
        title="Իմ հուշանվերները"
        back={
          <Link className="r04-link" to="/tickets">
            <ArrowLeft size={18} aria-hidden="true" /> Իմ տոմսերը
          </Link>
        }
      />
      {query.error ? (
        <ReadError error={query.error} retry={query.refresh} />
      ) : !query.data ? (
        <LoadingTicket />
      ) : !query.data.length ? (
        <EmptyState
          title="Հուշանվերը կստանաք միջոցառման մուտքի մոտ"
          action={
            <Link className="r04-link" to="/">
              Դիտել միջոցառումները <ArrowRight size={17} aria-hidden="true" />
            </Link>
          }
        />
      ) : (
        <div className="r04-collection">
          {query.data.map(({ souvenir, event, organizer, upcoming }) => (
            <section key={souvenir.id} className="ticket-collection-event">
              <div className="studio-souvenir-art">
                <EventArtwork event={event} />
              </div>
              <div className="studio-souvenir-details">
                <h2>{event.title}</h2>
                <p className="r04-meta">
                  {date(souvenir.createdAt)} · {event.venue}
                </p>
                <p className="studio-souvenir-discount">Հուշանվերի զեղչ · {Math.round(souvenir.discount * 100)}%</p>
                <p className="r04-meta">
                  Կիրառեք {organizer}-ի միջոցառման տոմս գնելիս՝ պրոմոկոդի փոխարեն։
                </p>
                {upcoming.length ? (
                  <List>
                    {upcoming.map((e) => (
                      <ListRow
                        key={e.id}
                        trailing={
                          <Link className="r04-link" to={"/events/" + e.id}>
                            Դիտել <ArrowRight size={17} aria-hidden="true" />
                          </Link>
                        }
                      >
                        {e.title}
                      </ListRow>
                    ))}
                  </List>
                ) : (
                  <p className="r04-meta">
                    Այս Կազմակերպչի նոր միջոցառումներ դեռ չկան։
                  </p>
                )}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
