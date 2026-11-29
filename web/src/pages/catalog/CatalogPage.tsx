import { Link, useSearchParams } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import type { EventFilter } from "@/store/types";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Price,
} from "@/components/ui";
import {
  date,
  months,
  PageLoading,
  QueryError,
  saleLabel,
  useNow,
} from "./shared";
export default function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const now = useNow();
  const period = (
    ["today", "week", "month"].includes(params.get("period") ?? "")
      ? params.get("period")
      : "all"
  ) as EventFilter["period"];
  const past = params.get("status") === "past";
  const filter: EventFilter = {
    q: params.get("q") || undefined,
    city: params.get("city") || undefined,
    type: params.get("type") || undefined,
    period,
    status: past ? "past" : undefined,
  };
  const query = useQuery(
    async () =>
      Promise.all(
        (await store.listEvents(filter)).map(async (event) => ({
          event,
          seats: await store.getSeatMap(event.id),
        })),
      ),
    [params.toString(), Math.floor(now / 60000)],
  );
  const options = useQuery(async () => [
    ...(await store.listEvents()),
    ...(await store.listEvents({ status: "past" })),
  ]);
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
  return (
    <div className="r03-catalog">
      <PageHeader title="Միջոցառումներ" />
      <div className="r03-filters">
        {(["city", "type"] as const).map((key) => (
          <div
            className="r03-chips"
            role="group"
            aria-label={key === "city" ? "Քաղաք" : "Տեսակ"}
            key={key}
          >
            <Button
              aria-pressed={!params.get(key)}
              onClick={() => set(key, "")}
            >
              {key === "city" ? "Բոլոր քաղաքները" : "Բոլոր տեսակները"}
            </Button>
            {[...new Set((options.data ?? []).map((e) => e[key]))].map(
              (value) => (
                <Button
                  key={value}
                  aria-pressed={params.get(key) === value}
                  onClick={() =>
                    set(key, params.get(key) === value ? "" : value)
                  }
                >
                  {value}
                </Button>
              ),
            )}
          </div>
        ))}
        <div className="r03-chips" role="group" aria-label="Ժամանակահատված">
          {(
            [
              ["all", "Բոլորը"],
              ["today", "Այսօր"],
              ["week", "Այս շաբաթ"],
              ["month", "Այս ամիս"],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              aria-pressed={period === value}
              onClick={() => set("period", value === "all" ? "" : value)}
            >
              {label}
            </Button>
          ))}
          <Button
            aria-pressed={past}
            onClick={() =>
              setParams((old) => {
                const next = new URLSearchParams(old);
                next.delete("period");
                if (past) next.delete("status");
                else next.set("status", "past");
                return next;
              })
            }
          >
            Անցած
          </Button>
          {params.size > 0 && (
            <Button variant="ghost" onClick={() => setParams({})}>
              Մաքրել
            </Button>
          )}
        </div>
      </div>
      <section aria-label="Միջոցառումների ցանկ">
        <div className="r03-heading">
          <h2>{past ? "Անցած միջոցառումներ" : "Առաջիկա միջոցառումներ"}</h2>
          <span className="muted" aria-live="polite">
            {query.data?.length ?? 0} միջոցառում
          </span>
        </div>
        {!query.data && !query.error && <PageLoading />}
        {query.error && (
          <QueryError error={query.error} retry={query.refresh} />
        )}
        {query.data?.length === 0 && (
          <EmptyState
            title="Միջոցառում չի գտնվել"
            action={
              <Button onClick={() => setParams({})}>Մաքրել ֆիլտրերը</Button>
            }
          />
        )}
        <div className="r03-events">
          {query.data?.map(({ event: e, seats }) => (
            <Card key={e.id} className={`r03-event r03-tone-${e.kind}`}>
              <Link to={`/events/${e.id}`} className="r03-event-link">
                <div className="r03-date">
                  <b>{new Date(e.startsAt + 14400000).getUTCDate()}</b>
                  <span>
                    {months[new Date(e.startsAt + 14400000).getUTCMonth()]}
                  </span>
                </div>
                <div className="r03-event-identity">
                  <span className="muted">{e.type}</span>
                  <h3>{e.title}</h3>
                  <p>
                    {e.venue} · {e.city}
                  </p>
                  <time>{date(e.startsAt)}</time>
                  <Badge>
                    {saleLabel(
                      e,
                      now,
                      seats.length > 0 &&
                        seats.every((s) => s.status === "sold"),
                    )}
                  </Badge>
                </div>
                <span className="r03-from">
                  <Price amount={Math.min(...e.groups.map((g) => g.price))} />
                  -ից <span aria-hidden="true">↗</span>
                </span>
              </Link>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
