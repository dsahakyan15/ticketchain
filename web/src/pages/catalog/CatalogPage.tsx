import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  MapPin,
  Search,
  SlidersHorizontal,
  Ticket,
  X,
} from "lucide-react";
import { salesOpen } from "@/domain";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import type { Event, EventFilter } from "@/store/types";
import { Price } from "@/components/ui";
import EventArtwork from "@/components/EventArtwork";
import { date, PageLoading, QueryError, saleLabel, useNow } from "./shared";
import TicketTearHero from "./TicketTearHero";
import CinemaCollection from "./CinemaCollection";
import "./studio-program.css";

const filterParameters = ["q", "city", "type", "period", "status"];

function AboutPlatform() {
  return (
    <section className="studio-about" id="platform" aria-labelledby="platform-title">
      <div className="studio-about-copy studio-width">
        <div>
          <h1 id="platform-title">
            Մեկ տոմս։
            <br />
            Մի ամբողջ երեկո։
          </h1>
          <a href="#all-events" className="ui-button ui-button--primary">
            Բացահայտել միջոցառումները <ArrowDownRight size={18} aria-hidden="true" />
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
        <h3>{event.title} <ArrowUpRight size={17} aria-hidden="true" /></h3>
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

function ProgramRow({
  event,
  sold,
  now,
}: {
  event: Event;
  sold: boolean;
  now: number;
}) {
  const href = "/events/" + event.id;
  const buyable = salesOpen(event, now) && !sold;
  return (
    <article className="program-row">
      <Link className="program-row-photo" to={href} aria-label={event.title}>
        <EventArtwork event={event} />
      </Link>
      <div className="program-row-copy">
        <h3>
          <Link to={href}>{event.title}</Link>
        </h3>
        <p>
          <MapPin size={17} aria-hidden="true" /> {event.venue} · {event.city}
        </p>
        <p>
          <CalendarDays size={17} aria-hidden="true" />
          <time dateTime={new Date(event.startsAt).toISOString()}>{date(event.startsAt)}</time>
        </p>
        <p>
          <Ticket size={17} aria-hidden="true" />
          Սկսած <Price amount={Math.min(...event.groups.map((group) => group.price))} />
        </p>
      </div>
      <Link className={buyable ? "ui-button ui-button--primary" : "ui-button ui-button--secondary"} to={href}>
        {buyable ? "Գնել տոմս" : saleLabel(event, now, sold)}
        <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    </article>
  );
}

export default function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const listRef = useRef<HTMLElement>(null);
  const now = useNow();
  const key = JSON.stringify(filterParameters.map((name) => params.get(name)));
  const active = filterParameters.some((name) => params.has(name));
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
  const clearFilters = () => {
    setFiltersOpen(false);
    setParams((previousParams) => {
      const next = new URLSearchParams(previousParams);
      for (const name of filterParameters) next.delete(name);
      return next;
    }, { replace: true });
  };
  const categories = [
    ...new Set([
      "Կինո",
      "Թատրոն",
      "Համերգ",
      "Բալետ",
      "Սպորտ",
      "Փառատոն",
      ...(catalog.data ?? []).map((e) => e.type),
    ]),
  ];
  const items = (query.data ?? []).map((event) => ({
    event,
    sold: !!event.soldOut,
  }));
  const lead = !active && items.find((row) => row.event.id === "interstellar");
  const ranked = ["dune-part-three", "hamlet-studio", "hans-zimmer-live", "swan-lake", "avengers-doomsday"];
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
        className={active ? "studio-program studio-program--filtered studio-width" : "studio-program studio-width"}
      >
        <div className="studio-program-heading">
          <h2>Միջոցառումներ</h2>
          <p>Ուսումնական ծրագիր։ Միջոցառումներն ու տոմսերի գնումը ցուցադրական են։</p>
        </div>
        <div className="program-tools">
          {!active && (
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
          )}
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
              maxLength={180}
              aria-label="Որոնել միջոցառում"
              key={filter.q}
              defaultValue={filter.q}
              placeholder="Որոնել միջոցառում"
            />
            <button aria-label="Որոնել">
              <Search size={19} aria-hidden="true" />
            </button>
          </form>
          {!active && (
            <button
              className="studio-filter-toggle"
              aria-expanded={filtersOpen}
              aria-controls="program-filters"
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              <SlidersHorizontal size={17} aria-hidden="true" /> Զտիչներ
            </button>
          )}
        </div>
        {(filtersOpen || active) && (
          <div id="program-filters" className="program-filters">
            <label>
              <MapPin size={17} aria-hidden="true" />
              <select
                aria-label="Քաղաք"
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
              <CalendarDays size={17} aria-hidden="true" />
              <select
                aria-label="Ժամանակահատված"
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
            <label>
              <Ticket size={17} aria-hidden="true" />
              <select
                aria-label="Միջոցառման տեսակ"
                value={filter.type || ""}
                onChange={(e) => set("type", e.target.value)}
              >
                <option value="">Բոլոր տեսակները</option>
                {categories.map((type) => <option key={type}>{type}</option>)}
              </select>
            </label>
          </div>
        )}
        {active && query.data?.length !== 0 && (
          <button
            className="clear-program"
            onClick={clearFilters}
          >
            Մաքրել զտիչները <X size={15} aria-hidden="true" />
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
              <p><MapPin size={17} aria-hidden="true" /> {lead.event.venue}</p>
            </div>
          </Link>
        )}
        {rest.length > 0 && (
          <div className={active ? "program-results" : "program-grid"}>
            {rest.map(({ event, sold }) => active
              ? <ProgramRow key={event.id} event={event} sold={sold} now={now} />
              : <ProgramCard key={event.id} event={event} sold={sold} now={now} />
            )}
          </div>
        )}
        {query.data?.length === 0 && !query.error && (
          <div className="studio-program-empty" role="status">
            <h3>Միջոցառում չի գտնվել</h3>
            <p>Փոխեք որոնումը կամ մաքրեք զտիչները։</p>
            <button
              className="ui-button ui-button--primary"
              onClick={clearFilters}
            >
              Մաքրել զտիչները
            </button>
          </div>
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
