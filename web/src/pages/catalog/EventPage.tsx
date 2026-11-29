import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import type { Seat } from "@/store/types";
import { remainingLimit } from "@/domain/money";
import { salesOpen } from "@/domain/lifecycle";
import {
  Button,
  PageHeader,
  Price,
  StickyActionBar,
  useToast,
} from "@/components/ui";
import { StoreError } from "@/store/types";
import SeatMap from "@/components/SeatMap";
import {
  PageLoading,
  date,
  place,
  PriceLines,
  QueryError,
  saleNotice,
  seatKey,
  selectionPrice,
  useNow,
} from "./shared";
export default function EventPage() {
  const { id = "" } = useParams();
  return <EventContent key={id} id={id} />;
}
function EventContent({ id }: { id: string }) {
  const navigate = useNavigate();
  const toast = useToast();
  const location = useLocation();
  const { data: user } = useSession();
  const now = useNow();
  const query = useQuery(async () => {
    const [event, seats, current] = await Promise.all([
      store.getEvent(id),
      store.getSeatMap(id),
      store.getSession(),
    ]);
    const tickets = current ? await store.myTickets() : [];
    return {
      event,
      seats,
      organizer: await store.getOrganizerName(event.organizerId),
      tickets,
    };
  }, [id, user?.id, Math.floor(now / 5_000)]);
  const [selected, setSelected] = useState<Seat[]>([]);
  const [groupId, setGroupId] = useState("");
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error>();
  useEffect(() => {
    if (!query.data) return;
    const free = new Set(
      query.data.seats.filter((s) => s.status === "free").map(seatKey),
    );
    setSelected((current) =>
      current.every((s) => free.has(seatKey(s)))
        ? current
        : current.filter((s) => free.has(seatKey(s))),
    );
  }, [query.data]);
  if (!query.data)
    return query.error ? (
      <QueryError error={query.error} retry={query.refresh} />
    ) : (
      <PageLoading />
    );
  const { event: e, seats, organizer, tickets } = query.data;
  const held = seats.filter((s) => s.status === "heldByMe").length;
  const limit = remainingLimit(
    e.limit,
    tickets.filter((t) => t.eventId === id && !t.refunded).length,
    held,
  );
  const available = seats.filter((s) => s.status === "free");
  const validSelection = selected
    .filter((s) => available.some((a) => seatKey(a) === seatKey(s)))
    .slice(0, limit);
  const group = e.groups.find((g) => g.id === groupId) ?? e.groups[0];
  const capacity = available.filter((s) => s.groupId === group.id).length;
  const quantity = Math.min(qty, capacity, limit);
  const open = salesOpen(e, now);
  const chosen = !open
    ? []
    : e.kind === "seated"
      ? validSelection
      : available.filter((s) => s.groupId === group.id).slice(0, quantity);
  const notice = saleNotice(e, now, !available.length);
  async function buy() {
    if (!user) {
      navigate("/login", { state: { from: { pathname: `/events/${id}` } } });
      return;
    }
    if (user.needsOnboarding) {
      navigate("/onboarding", {
        state: { from: { pathname: `/events/${id}` } },
      });
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      const h = await store.createHold(
        e.kind === "seated"
          ? {
              eventId: id,
              seats: chosen.map(({ groupId, row, seat }) => ({
                groupId,
                row,
                seat,
              })),
            }
          : { eventId: id, gaQty: { groupId: group.id, qty: quantity } },
      );
      toast({ message: "Տեղերն ամրագրված են։", tone: "positive" });
      navigate(`/checkout/${h.id}`);
    } catch (err) {
      if (err instanceof StoreError && err.code === "PROFILE_REQUIRED")
        navigate("/onboarding", {
          state: { from: { pathname: `/events/${id}` } },
        });
      setError(err as Error);
      toast({ message: (err as Error).message, tone: "negative" });
      setBusy(false);
      query.refresh();
    }
  }
  return (
    <div className="r03-event-page">
      <Link className="back" to="/">
        ← Կատալոգ
      </Link>
      {location.state?.holdExpired && (
        <p role="status">Ամրագրման ժամկետը լրացել է։ Ընտրեք նոր տեղը։</p>
      )}
      <PageHeader
        title={e.title}
        description={`${date(e.startsAt)} · ${e.venue}, ${e.city}`}
      />
      <p className="muted r03-organizer">Կազմակերպիչ՝ {organizer}</p>
      {notice && (
        <section className="r03-sale-status" role="status" aria-live="polite">
          <strong>{notice.title}</strong>
          <p>{notice.description}</p>
          {open && !available.length ? (
            <Link to="/market">Ստուգել երկրորդային շուկան →</Link>
          ) : (
            <Link to="/">Դիտել միջոցառումները →</Link>
          )}
        </section>
      )}
      {query.error && <QueryError error={query.error} retry={query.refresh} />}
      <div className="event-layout">
        <section className="panel">
          <header>
            <h2>
              {!open
                ? "Տոմսերի վաճառքը փակ է"
                : e.kind === "seated"
                  ? "Ընտրեք տեղերը սխեմայից"
                  : "Ընտրեք կատեգորիան"}
            </h2>
            <span className="meta">{available.length} ազատ</span>
          </header>
          {e.kind === "seated" ? (
            <SeatMap
              event={e}
              seats={seats}
              selected={validSelection}
              limit={limit}
              disabled={!open || busy}
              onToggle={(s) =>
                setSelected(
                  validSelection.some((a) => seatKey(a) === seatKey(s))
                    ? validSelection.filter((a) => seatKey(a) !== seatKey(s))
                    : [...validSelection, s],
                )
              }
            />
          ) : (
            <div className="cat-pick">
              {e.groups.map((g) => (
                <Button
                  key={g.id}
                  aria-pressed={group.id === g.id}
                  disabled={
                    !open || busy || !available.some((s) => s.groupId === g.id)
                  }
                  onClick={() => {
                    setGroupId(g.id);
                    setQty(1);
                  }}
                >
                  <span>
                    <b>{g.name}</b>
                    <br />
                    {available.filter((s) => s.groupId === g.id).length} ազատ
                  </span>
                  <Price amount={g.price} />
                </Button>
              ))}
            </div>
          )}
        </section>
        <div className="panel-stack">
          <section className="panel">
            <header>
              <h2>Ձեր տոմսերը</h2>
            </header>
            {e.kind === "ga" && (
              <div className="qty">
                <Button
                  variant="secondary"
                  aria-label="Պակասեցնել"
                  disabled={!open || quantity <= 1 || busy}
                  onClick={() => setQty(Math.max(1, quantity - 1))}
                >
                  −
                </Button>
                <span>{quantity}</span>
                <Button
                  variant="secondary"
                  aria-label="Ավելացնել"
                  disabled={
                    !open || quantity >= Math.min(limit, capacity) || busy
                  }
                  onClick={() => setQty(quantity + 1)}
                >
                  +
                </Button>
              </div>
            )}
            {e.kind === "seated" &&
              chosen.map((s) => <p key={seatKey(s)}>{place(e, s)}</p>)}
            {chosen.length ? (
              <PriceLines value={selectionPrice(e, chosen)} />
            ) : (
              <p className="muted">
                {notice ? notice.title : "Ընտրեք ազատ տեղը։"}
              </p>
            )}
            <p className="faint">
              Տոմսերի լիմիտ՝ {e.limit} · Կարող եք ընտրել ևս {limit}
            </p>
            {held > 0 && (
              <p role="status">
                Դուք արդեն ունեք ամրագրում։ Ավարտեք կամ փակեք վճարումը։
              </p>
            )}
            {error && <QueryError error={error} />}
          </section>
          <section className="panel zone-list">
            <header>
              <h2>Գներ</h2>
            </header>
            <div className="rows">
              {e.groups.map((g) => (
                <div className="row" key={g.id}>
                  <span>{g.name}</span>
                  <Price amount={g.price} />
                </div>
              ))}
            </div>
          </section>
          <section className="panel">
            <header>
              <h2>Միջոցառման մասին</h2>
            </header>
            <p style={{ whiteSpace: "pre-wrap" }}>{e.description}</p>
          </section>
        </div>
      </div>
      {open && available.length > 0 && (
        <StickyActionBar>
          <div className="r03-action-summary" aria-live="polite">
            <span>
              {chosen.length ? `${chosen.length} տեղ` : "Ընտրեք ազատ տեղը"}
            </span>
            <strong>
              <Price amount={selectionPrice(e, chosen).final} />
            </strong>
          </div>
          <Button
            variant="primary"
            loading={busy}
            disabled={!chosen.length || !!query.error || held > 0}
            onClick={buy}
          >
            {user ? "Շարունակել" : "Մուտք գործել"}
          </Button>
        </StickyActionBar>
      )}
    </div>
  );
}
