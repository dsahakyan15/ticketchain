import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import type { Seat } from "@/store/types";
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, Minus, Plus } from "lucide-react";
import { salesOpen } from "@/domain/lifecycle";
import {
  Button,
  Input,
  PageHeader,
  Price,
  useToast,
} from "@/shared/ui";
import { StoreError } from "@/store/types";
import SeatMap from "@/components/SeatMap";
import { EventArtwork } from "@/entities/event";
import "./studio-booking.css";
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
    const [event, seats] = await Promise.all([
      store.getEvent(id),
      store.getSeatMap(id),
    ]);
    return {
      event,
      seats,
      organizer: await store.getOrganizerName(event.organizerId),
    };
  }, [id, user?.id, Math.floor(now / 5_000)]);
  const [choosingSeats, setChoosingSeats] = useState(Boolean(location.state?.holdExpired));
  const eventLoaded = Boolean(query.data);
  const selectionHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (choosingSeats) selectionHeading.current?.focus();
  }, [choosingSeats, eventLoaded]);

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
  const { event: e, seats, organizer } = query.data;
  const held = seats.filter((s) => s.status === "heldByMe").length;
  const available = seats.filter((s) => s.status === "free");
  const validSelection = selected.filter((s) =>
    available.some((a) => seatKey(a) === seatKey(s)),
  );
  const group = e.groups.find((g) => g.id === groupId) ?? e.groups[0];
  const capacity = available.filter((s) => s.groupId === group.id).length;
  const quantity = Math.max(1, Math.min(qty, capacity));
  const open = salesOpen(e, now);
  const chosen = !open
    ? []
    : e.kind === "seated"
      ? validSelection
      : available.filter((s) => s.groupId === group.id).slice(0, quantity);
  const notice = saleNotice(e, now, !available.length);
  async function buy() {
    if (!user) {
      navigate("/login", { state: { from: `/events/${id}` } });
      return;
    }
    if (user.needsOnboarding) {
      navigate("/onboarding", {
        state: { from: `/events/${id}` },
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
          state: { from: `/events/${id}` },
        });
      setError(err as Error);
      toast({ message: (err as Error).message, tone: "negative" });
      setBusy(false);
      query.refresh();
    }
  }
  const showMap = e.kind === "seated" && choosingSeats && open && available.length > 0;
  const prices = (
    <section className="studio-event-prices">
      <h2>Գներ</h2>
      <ul>
        {e.groups.map((g) => (
          <li key={g.id}>
            <span>{g.name}</span>
            <Price amount={g.price} />
          </li>
        ))}
      </ul>
    </section>
  );
  const summary = (
    <section className="studio-seat-summary">
      <h2>Ձեր տոմսերը</h2>
      {showMap && <EventArtwork event={e} className="studio-summary-art" />}
      {showMap && <strong className="studio-summary-title">{e.title}</strong>}
      {e.kind === "ga" ? (
        <div className="studio-quantity">
          <span>{quantity} տոմս</span>
          <div className="qty">
            <Button
              variant="secondary"
              aria-label="Պակասեցնել"
              disabled={!open || quantity <= 1 || busy}
              onClick={() => setQty(Math.max(1, quantity - 1))}
            >
              <Minus aria-hidden="true" size={18} />
            </Button>
            <Input
              className="studio-qty-input"
              type="number"
              inputMode="numeric"
              aria-label="Տոմսերի քանակ"
              min={1}
              max={capacity}
              value={quantity}
              disabled={!open || busy || capacity < 1}
              onChange={(event) => {
                const next = Math.floor(Number(event.target.value));
                if (Number.isFinite(next)) setQty(Math.max(1, Math.min(next, capacity)));
              }}
            />
            <Button
              variant="secondary"
              aria-label="Ավելացնել"
              disabled={!open || quantity >= capacity || busy}
              onClick={() => setQty(quantity + 1)}
            >
              <Plus aria-hidden="true" size={18} />
            </Button>
          </div>
        </div>
      ) : chosen.length ? (
        <ul className="studio-seat-selection">
          {chosen.map((s) => <li key={seatKey(s)}>{place(e, s)}</li>)}
        </ul>
      ) : (
        <p className="muted">Ընտրեք ազատ տեղը։</p>
      )}
      {chosen.length > 0 && <PriceLines value={selectionPrice(e, chosen)} />}
      {held > 0 && (
        <p role="status">
          Դուք արդեն ունեք ամրագրում։ Ավարտեք կամ փակեք վճարումը։
        </p>
      )}
      {error && <QueryError error={error} />}
      {held === 0 && (
        <Button
          variant="primary"
          loading={busy}
          disabled={!chosen.length || !!query.error}
          onClick={buy}
        >
          {user ? "Շարունակել" : "Մուտք գործել"}
        </Button>
      )}
    </section>
  );

  return (
    <div className="r03-event-page studio-event">
      {location.state?.holdExpired && (
        <p role="status" className="studio-event-alert">
          Ամրագրման ժամկետը լրացել է։ Ընտրեք նոր տեղը։
        </p>
      )}
      {query.error && <QueryError error={query.error} retry={query.refresh} />}
      {showMap ? (
        <div className="studio-seat-layout">
          <section>
            <Button variant="ghost" className="studio-back" onClick={() => setChoosingSeats(false)}>
              <ArrowLeft aria-hidden="true" size={17} /> Միջոցառման մասին
            </Button>
            <h1 ref={selectionHeading} tabIndex={-1}>Ընտրեք տեղերը սխեմայից</h1>
            <p className="studio-event-meta">
              <span><strong>{e.title}</strong> · {e.venue}</span>
              <time dateTime={new Date(e.startsAt).toISOString()}>{date(e.startsAt)}</time>
            </p>
            <SeatMap
              event={e}
              seats={seats}
              selected={validSelection}
              disabled={busy}
              onToggle={(s) =>
                setSelected(
                  validSelection.some((a) => seatKey(a) === seatKey(s))
                    ? validSelection.filter((a) => seatKey(a) !== seatKey(s))
                    : [...validSelection, s],
                )
              }
            />
          </section>
          {summary}
        </div>
      ) : (
        <div className="studio-event-layout">
          <div className="studio-event-poster">
            <EventArtwork event={e} eager variant="poster" />
          </div>
          <div className="studio-event-copy">
            <Link className="studio-back" to="/#all-events"><ArrowLeft aria-hidden="true" size={17} /> Միջոցառումներ</Link>
            <PageHeader title={e.title} />
            <div className="studio-event-meta">
              <time dateTime={new Date(e.startsAt).toISOString()}>
                <CalendarDays size={20} aria-hidden="true" />{date(e.startsAt)}
              </time>
              <span><MapPin size={20} aria-hidden="true" />{e.venue} · {e.city}</span>
            </div>
            {notice && (
              <section className="r03-sale-status" role="status" aria-live="polite">
                <strong>{notice.title}</strong>
                <p>{notice.description}</p>
                {open && !available.length ? (
                  <Link className="btn primary" to={"/market?event=" + encodeURIComponent(e.id)}>
                    Ստուգել երկրորդային շուկան
                  </Link>
                ) : (
                  <Link to="/#all-events">Դիտել միջոցառումները <ArrowRight aria-hidden="true" size={17} /></Link>
                )}
              </section>
            )}
            {!notice && e.kind === "ga" && (
              <section className="studio-event-choices">
                <h2>Ընտրեք կատեգորիան</h2>
                <div className="cat-pick">
                  {e.groups.map((g) => {
                    const free = available.filter((s) => s.groupId === g.id).length;
                    return (
                      <Button
                        key={g.id}
                        aria-pressed={group.id === g.id}
                        disabled={busy || !free}
                        onClick={() => { setGroupId(g.id); setQty(1); }}
                      >
                        <span>{g.name}<small>{free} ազատ</small></span>
                        <Price amount={g.price} />
                      </Button>
                    );
                  })}
                </div>
                {summary}
              </section>
            )}
            <section className="studio-event-about">
              <h2>Միջոցառման մասին</h2>
              <p>{e.description.replace("կազմակերպչի KYC-ն հաստատելուց", "կազմակերպչի հայտը հաստատելուց")}</p>
            </section>
            {!notice && e.kind === "seated" && (
              <>
                {prices}
                <Button variant="primary" onClick={() => setChoosingSeats(true)}>
                  Ընտրել տեղը
                </Button>
              </>
            )}
            <p className="studio-event-organizer muted">Կազմակերպիչ՝ {organizer}</p>
            {import.meta.env.MODE === "demo" && <p className="muted">Ուսումնական ցուցադրություն․ գնումը փորձնական է։</p>}
          </div>
        </div>
      )}
    </div>
  );
}
