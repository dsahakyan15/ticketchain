import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import type { Event, EventFilter } from "@/store/types";
import { EmptyState, Price } from "@/components/ui";
import EventArtwork from "@/components/EventArtwork";
import { date, PageLoading, QueryError, saleLabel, useNow } from "./shared";
import TicketTearHero from "./TicketTearHero";
import CinemaCollection from "./CinemaCollection";

function AboutPlatform() {
  return (
    <section className="studio-about" aria-labelledby="platform-title">
      <div className="studio-about-copy studio-width">
        <div>
          <h1 id="platform-title">
            Մեկ տոմս։
            <br />
            Մի ամբողջ երեկո։
          </h1>
          <a href="#all-events" className="ui-button ui-button--primary">
            Բացահայտել միջոցառումները
          </a>
        </div>
        <dl>
          <div>
            <dt>Ընտրեք միջոցառում</dt>
            <dd>
              Բացահայտեք կինոդիտումներ, համերգներ և ներկայացումներ ձեր քաղաքում։
            </dd>
          </div>
          <div>
            <dt>Գնեք տոմս</dt>
            <dd>Ընտրեք ձեր տեղը կամ ազատ մուտքի տոմսը և հաստատեք գնումը։</dd>
          </div>
          <div>
            <dt>Փոխանցեք կամ վերավաճառեք</dt>
            <dd>
              Եթե ծրագրերը փոխվել են, տոմսը փոխանցեք ընկերոջը կամ դրեք վաճառքի։
            </dd>
          </div>
        </dl>
      </div>
      <div className="studio-filmstrip" aria-hidden="true">
        {["theatre", "interstellar", "concert"].map((name) => (
          <img
            key={name}
            src={`/images/studio/${name}.jpg`}
            alt=""
            loading="lazy"
          />
        ))}
      </div>
    </section>
  );
}

function ProgramCard({
  event,
  sold,
  now,
}: {
  event: Event;
  sold: boolean;
  now: number;
}) {
  return (
    <Link className="program-card" to={"/events/" + event.id}>
      <div className="program-photo">
        <EventArtwork event={event} />
      </div>
      <div className="program-card-copy">
        <small>{event.type}</small>
        <h3>{event.title}</h3>
        <span>{event.venue}</span>
        <time>{date(event.startsAt)}</time>
        <div className="program-foot">
          <span>{saleLabel(event, now, sold)}</span>
          <Price amount={Math.min(...event.groups.map((g) => g.price))} />
        </div>
      </div>
    </Link>
  );
}

export default function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const listRef = useRef<HTMLElement>(null);
  const now = useNow();
  const key = params.toString();
  const active = ["q", "city", "type", "period", "status"].some((k) =>
    params.has(k),
  );
  const previous = useRef(key);
  useEffect(() => {
    if (previous.current !== key)
      listRef.current?.scrollIntoView({ behavior: "instant" });
    previous.current = key;
  }, [key]);
  const period = (
    ["today", "week", "month"].includes(params.get("period") || "")
      ? params.get("period")
      : "all"
  ) as EventFilter["period"];
  const filter: EventFilter = {
    q: params.get("q") || undefined,
    city: params.get("city") || undefined,
    type: params.get("type") || undefined,
    period,
    status: params.get("status") === "past" ? "past" : undefined,
  };
  const query = useQuery(
    () => store.listEvents(filter),
    [key, Math.floor(now / 60000)],
  );
  const catalog = useQuery(async () => [
    ...(await store.listEvents()),
    ...(await store.listEvents({ status: "past" })),
  ]);
  const set = (k: string, v: string) => {
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        if (v) next.set(k, v);
        else next.delete(k);
        if (k === "period") next.delete("status");
        if (k === "status") next.delete("period");
        return next;
      },
      { replace: true },
    );
  };
  const categories = [
    ...new Set([
      "Կինո",
      "Թատրոն",
      "Համերգ",
      "Բալետ",
      "Սպորտ",
      ...(catalog.data ?? []).map((e) => e.type),
    ]),
  ];
  const items = (query.data ?? []).map((event) => ({
    event,
    sold: !!event.soldOut,
  }));
  const lead = !active && items.find((row) => row.event.id === "interstellar");
  const ranked = ["hamlet", "hans-zimmer-live", "swan-lake", "khach123"];
  const rest = items
    .filter((row) => !lead || row.event.id !== lead.event.id)
    .sort((a, b) => {
      const rank = (id: string) =>
        ranked.includes(id) ? ranked.indexOf(id) : ranked.length;
      return rank(a.event.id) - rank(b.event.id);
    });
  return (
    <>
      {!active && (
        <>
          <TicketTearHero />
          <AboutPlatform />
        </>
      )}
      <section
        id="all-events"
        ref={listRef}
        className="studio-program studio-width"
      >
        <h2>Միջոցառումներ</h2>
        <div className="program-tools">
          <div
            className="program-tabs"
            role="group"
            aria-label="Միջոցառման տեսակ"
          >
            {["", ...categories].map((type) => (
              <button
                key={type}
                aria-pressed={(filter.type || "") === type}
                onClick={() => set("type", type)}
              >
                {type === "Համերգ" ? "Համերգներ" : type || "Բոլորը"}
              </button>
            ))}
          </div>
          <form
            className="program-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              set(
                "q",
                String(new FormData(e.currentTarget).get("q") || "").trim(),
              );
            }}
          >
            <input
              name="q"
              type="search"
              aria-label="Որոնել միջոցառում"
              key={filter.q}
              defaultValue={filter.q}
              placeholder="Որոնել միջոցառում"
            />
            <button aria-label="Որոնել">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <circle cx="10" cy="10" r="6" />
                <path d="m15 15 5 5" />
              </svg>
            </button>
          </form>
          <button
            className="studio-filter-toggle"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            Զտիչներ
          </button>
        </div>
        {(filtersOpen || filter.city || period !== "all" || filter.status) && (
          <div className="program-filters">
            <label>
              Քաղաք{" "}
              <select
                value={filter.city || ""}
                onChange={(e) => set("city", e.target.value)}
              >
                <option value="">Բոլոր քաղաքները</option>
                {[...new Set((catalog.data ?? []).map((e) => e.city))].map(
                  (city) => (
                    <option key={city}>{city}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              Ժամանակահատված{" "}
              <select
                value={filter.status || period}
                onChange={(e) =>
                  e.target.value === "past"
                    ? set("status", "past")
                    : set(
                        "period",
                        e.target.value === "all" ? "" : e.target.value,
                      )
                }
              >
                {[
                  ["all", "Բոլորը"],
                  ["today", "Այսօր"],
                  ["week", "Այս շաբաթ"],
                  ["month", "Այս ամիս"],
                  ["past", "Անցած"],
                ].map(([v, label]) => (
                  <option key={v} value={v}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        {active && (
          <button
            className="clear-program"
            onClick={() => setParams({}, { replace: true })}
          >
            Մաքրել զտիչները ×
          </button>
        )}
        {query.loading && <PageLoading />}
        {query.error && (
          <QueryError error={query.error} retry={query.refresh} />
        )}
        {lead && (
          <Link className="program-feature" to={"/events/" + lead.event.id}>
            <img src="/images/studio/interstellar-wide.jpg" alt="" />
            <div>
              <h3>{lead.event.title}</h3>
              <p>{lead.event.venue}</p>
            </div>
          </Link>
        )}
        <div className="program-grid">
          {rest.map(({ event, sold }) => (
            <ProgramCard key={event.id} event={event} sold={sold} now={now} />
          ))}
        </div>
        {query.data?.length === 0 && (
          <EmptyState
            title="Միջոցառում չի գտնվել"
            action={
              <button onClick={() => setParams({})}>Մաքրել զտիչները</button>
            }
          />
        )}
      </section>
      {!active && (
        <div className="studio-width studio-cinema">
          <CinemaCollection />
        </div>
      )}
    </>
  );
}
