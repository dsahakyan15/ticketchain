import { Link, useSearchParams } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import { date, money, months, QueryError, saleLabel, useNow } from "./shared";
export default function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const now = useNow();
  const query = useQuery(async () =>
    Promise.all(
      (await store.listEvents()).map(async (event) => ({
        event,
        organizer: await store.getOrganizerName(event.organizerId),
        seats: await store.getSeatMap(event.id),
      })),
    ),
  );
  const set = (key: string, value: string) =>
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  const all = query.data ?? [];
  const list = all.filter(
    ({ event: e }) =>
      (!params.get("q") ||
        `${e.title} ${e.venue}`
          .toLocaleLowerCase()
          .includes(params.get("q")!.toLocaleLowerCase())) &&
      (!params.get("city") || e.city === params.get("city")) &&
      (!params.get("type") || e.type === params.get("type")) &&
      (!params.get("from") ||
        e.startsAt >= Date.parse(`${params.get("from")}T00:00:00+04:00`)) &&
      (!params.get("to") ||
        e.startsAt <= Date.parse(`${params.get("to")}T23:59:59.999+04:00`)),
  );
  return (
    <>
      <div className="title-row">
        <div>
          <h1>Միջոցառումներ Հայաստանում</h1>
          <p className="sub">Ընտրեք միջոցառումը և ամրագրեք ձեր տեղը</p>
        </div>
      </div>
      <div className="filters" style={{ flexWrap: "wrap" }}>
        <label>
          Որոնում{" "}
          <input
            className="input"
            type="search"
            value={params.get("q") ?? ""}
            onChange={(e) => set("q", e.target.value)}
            placeholder="Միջոցառում կամ վայր"
          />
        </label>
        {(["city", "type"] as const).map((key) => (
          <label key={key}>
            {key === "city" ? "Քաղաք" : "Տեսակ"}{" "}
            <select
              className="input"
              value={params.get(key) ?? ""}
              onChange={(e) => set(key, e.target.value)}
            >
              <option value="">Բոլորը</option>
              {[...new Set(all.map((x) => x.event[key]))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Սկսած{" "}
          <input
            className="input"
            type="date"
            value={params.get("from") ?? ""}
            onChange={(e) => set("from", e.target.value)}
          />
        </label>
        <label>
          Մինչև{" "}
          <input
            className="input"
            type="date"
            value={params.get("to") ?? ""}
            onChange={(e) => set("to", e.target.value)}
          />
        </label>
        {params.size > 0 && (
          <button className="btn" onClick={() => setParams({})}>
            Մաքրել
          </button>
        )}
      </div>
      <section className="panel" aria-label="Միջոցառումների ցանկ">
        <header>
          <h2>Մոտակա միջոցառումները</h2>
          <span className="meta">{list.length} արդյունք · ըստ ամսաթվի</span>
        </header>
        {query.loading && <p role="status">Բեռնվում է…</p>}
        {query.error && (
          <QueryError error={query.error} retry={query.refresh} />
        )}
        {!query.loading && !query.error && !list.length && (
          <p className="empty">Այս ֆիլտրերով միջոցառում չկա։ Փոխեք որոնումը։</p>
        )}
        {list.map(({ event: e, seats, organizer }) => (
          <Link
            className="event-row"
            style={{ gridTemplateColumns: "64px minmax(0, 1fr) auto" }}
            key={e.id}
            to={`/events/${e.id}`}
          >
            <div
              className="date-tile"
              style={{ borderLeft: `4px solid ${e.tone}` }}
            >
              <b>{new Date(e.startsAt + 4 * 3600000).getUTCDate()}</b>
              <span>
                {months[new Date(e.startsAt + 4 * 3600000).getUTCMonth()]}
              </span>
            </div>
            <div>
              <div className="ev-title">{e.title}</div>
              <div className="ev-meta">{organizer}</div>
              <div className="ev-meta">
                {e.venue} · {e.city} · {date(e.startsAt)}
              </div>
              <span className="pill">
                {saleLabel(
                  e,
                  now,
                  seats.every((s) => s.status === "sold"),
                )}
              </span>
            </div>
            <div className="price-from">
              <b>{money(Math.min(...e.groups.map((g) => g.price)))}</b>
              <span>-ից</span>
            </div>
          </Link>
        ))}
      </section>
    </>
  );
}
