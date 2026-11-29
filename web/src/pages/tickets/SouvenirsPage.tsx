import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import { date } from "./shared";
export default function SouvenirsPage() {
  const query = useQuery(async () => {
    const souvenirs = await store.mySouvenirs();
    const events = await store.listEvents();
    return Promise.all(
      souvenirs.map(async (souvenir) => ({
        souvenir,
        event: await store.getEvent(souvenir.eventId),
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
    <>
      <div className="title-row">
        <div>
          <h1>Իմ հուշանվերները</h1>
          <p className="sub">Հուշանվեր NFT՝ մուտքի մոտ այրված տոմսի համար։</p>
        </div>
        <Link className="btn" to="/tickets">
          Իմ տոմսերը
        </Link>
      </div>
      {query.error ? (
        <p role="alert">{query.error.message}</p>
      ) : query.loading ? (
        <p role="status">Բեռնվում է…</p>
      ) : !query.data?.length ? (
        <div className="empty">
          Դեռ հուշանվեր չունեք։ Այն կստանաք միջոցառման մուտքի մոտ տոմսն
          այրվելուց հետո։
        </div>
      ) : (
        <div className="panel-stack">
          {query.data.map(({ souvenir, event, upcoming }) => (
            <section className="panel" key={souvenir.id}>
              <header>
                <h2>{event.title}</h2>
              </header>
              <div className="souvenir">
                <div className="medal">
                  NFT<small>{new Date(souvenir.createdAt).getFullYear()}</small>
                </div>
                <div>
                  <b>{event.venue}</b>
                  <p className="muted">{date(souvenir.createdAt)}</p>
                  <p>
                    Հուշանվերի զեղչ՝ {Math.round(souvenir.discount * 100)} %
                    նույն Կազմակերպչի միջոցառումների համար։
                  </p>
                  <p className="faint">
                    {souvenir.id} · {souvenir.ticketId}
                  </p>
                </div>
              </div>
              <p className="muted">
                Զեղչը գործում է առաջնային վաճառքի ժամանակ և չի գումարվում
                Պրոմոկոդին։
              </p>
              {upcoming.map((e) => (
                <p key={e.id}>
                  <Link className="card-link" to={"/events/" + e.id}>
                    {e.title}
                  </Link>
                </p>
              ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
