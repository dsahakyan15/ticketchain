import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import type { Seat } from "@/store/types";
import { remainingLimit } from "@/domain/money";
import { salesOpen } from "@/domain/lifecycle";
import SeatMap from "@/components/SeatMap";
import {
  date,
  money,
  place,
  PriceLines,
  QueryError,
  saleLabel,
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
  const location = useLocation();
  const { data: user } = useSession();
  const now = useNow();
  const query = useQuery(async () => {
    const [event, seats, accounts, current] = await Promise.all([
      store.getEvent(id),
      store.getSeatMap(id),
      store.listDemoAccounts(),
      store.getSession(),
    ]);
    const tickets = current ? await store.myTickets() : [];
    return {
      event,
      seats,
      organizer: accounts.find((a) => a.id === event.organizerId),
      tickets,
    };
  }, [id, user?.id, Math.floor(now / 5_000)]);
  const [selected, setSelected] = useState<Seat[]>([]);
  const [groupId, setGroupId] = useState("");
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error>();
  if (!query.data)
    return query.error ? (
      <QueryError error={query.error} retry={query.refresh} />
    ) : (
      <p role="status">Բեռնվում է…</p>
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
  const chosen =
    e.kind === "seated"
      ? validSelection
      : available.filter((s) => s.groupId === group.id).slice(0, quantity);
  const open = salesOpen(e, now);
  async function buy() {
    if (!user) {
      navigate("/login", { state: { from: { pathname: `/events/${id}` } } });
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
      navigate(`/checkout/${h.id}`);
    } catch (err) {
      setError(err as Error);
      setBusy(false);
      query.refresh();
    }
  }
  return (
    <>
      <Link className="back" to="/">
        ← Կատալոգ
      </Link>
      {location.state?.holdExpired && (
        <p role="status">Ամրագրման ժամկետը լրացել է։ Ընտրեք նոր տեղը։</p>
      )}
      <div className="title-row">
        <div>
          <h1>{e.title}</h1>
          <p className="sub">
            <b>{date(e.startsAt)}</b> · {e.venue}, {e.city}
          </p>
          <p className="sub">Կազմակերպիչ՝ {organizer?.name ?? e.organizerId}</p>
        </div>
      </div>
      {query.error && <QueryError error={query.error} retry={query.refresh} />}
      <div className="event-layout">
        <section className="panel">
          <header>
            <h2>
              {e.kind === "seated"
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
                <button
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
                  <b>{money(g.price)}</b>
                </button>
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
                <button
                  className="btn"
                  aria-label="Պակասեցնել"
                  disabled={qty <= 1 || busy}
                  onClick={() => setQty(Math.max(1, quantity - 1))}
                >
                  −
                </button>
                <span>{quantity}</span>
                <button
                  className="btn"
                  aria-label="Ավելացնել"
                  disabled={quantity >= Math.min(limit, capacity) || busy}
                  onClick={() => setQty(quantity + 1)}
                >
                  +
                </button>
              </div>
            )}
            {e.kind === "seated" &&
              chosen.map((s) => <p key={seatKey(s)}>{place(e, s)}</p>)}
            {chosen.length ? (
              <PriceLines value={selectionPrice(e, chosen)} />
            ) : (
              <p className="muted">Ընտրեք ազատ տեղը։</p>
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
            {open ? (
              <button
                className="btn primary block"
                disabled={busy || !chosen.length || !!query.error}
                onClick={buy}
              >
                {busy ? "Ամրագրվում է…" : user ? "Գնել" : "Մուտք գործել և գնել"}
              </button>
            ) : (
              <p role="status">{saleLabel(e, now)}</p>
            )}
            {open && !available.length && <p>Սպառված</p>}
          </section>
          <section className="panel zone-list">
            <header>
              <h2>Գներ</h2>
            </header>
            <div className="rows">
              {e.groups.map((g) => (
                <div className="row" key={g.id}>
                  <span>{g.name}</span>
                  <b>{money(g.price)}</b>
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
    </>
  );
}
