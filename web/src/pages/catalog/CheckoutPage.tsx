import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Clock, TicketMinus } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import type { Quote, Tx } from "@/store/types";
import {
  Button,
  Input,
  PageHeader,
  Price,
  ProgressBar,
  ResultMark,
  Skeleton,
  useToast,
} from "@/shared/ui";
import { EventArtwork } from "@/entities/event";
import PaymentDialog from "@/features/payment/ui/PaymentDialog";
import "./studio-booking.css";
import {
  date,
  PageLoading,
  place,
  PriceLines,
  QueryError,
  seatKey,
  useNow,
} from "./shared";

export default function CheckoutPage() {
  const { holdId = "" } = useParams();
  return <CheckoutContent key={holdId} holdId={holdId} />;
}
function CheckoutContent({ holdId }: { holdId: string }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { data: user } = useSession();
  const now = useNow();
  const [promo, setPromo] = useState("");
  const [applied, setApplied] = useState("");
  const [perk, setPerk] = useState(true);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [tx, setTx] = useState<Tx>();
  const [error, setError] = useState<Error>();
  const lastNotified = useRef("");
  useEffect(() => {
    if (!tx || tx.status === "Pending" || lastNotified.current === tx.id)
      return;
    lastNotified.current = tx.id;
    toast({
      message:
        tx.status === "Success"
          ? "Վճարումը հաստատված է։"
          : tx.error || "Վճարումը չի կատարվել։",
      tone: tx.status === "Success" ? "positive" : "negative",
    });
  }, [tx, toast]);
  const query = useQuery(async () => {
    const hold = await store.getHold(holdId);
    const [event, souvenirs, transactions] = await Promise.all([
      store.getEvent(hold.eventId),
      store.mySouvenirs(),
      user ? store.txLog({ userId: user.id }) : Promise.resolve([]),
    ]);
    return {
      hold,
      event,
      souvenir: souvenirs.find((s) => s.organizerId === event.organizerId),
      transaction: transactions.find((t) => t.holdId === holdId),
    };
  }, [holdId, user?.id]);
  const data = query.data;
  const souvenirId = !applied && perk ? data?.souvenir?.id : undefined;
  const quote = useQuery<(Quote & { optionKey: string }) | null>(
    () =>
      data?.hold.status === "Active" && data.hold.expiresAt > Date.now() && !tx
        ? store
            .quote(holdId, applied || undefined, souvenirId)
            .then((value) => ({
              ...value,
              optionKey: JSON.stringify([applied, souvenirId]),
            }))
        : Promise.resolve(null),
    [holdId, data?.hold.status, applied, souvenirId, tx?.id],
  );

  const quoteReady =
    quote.data?.optionKey === JSON.stringify([applied, souvenirId]);

  // A deferred cleanup survives React StrictMode's initial effect replay.
  const cleanup = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    clearTimeout(cleanup.current);
    const release = () => {
      void store
        .getHold(holdId)
        .then((h) =>
          h.status === "Active" ? store.releaseHold(holdId) : undefined,
        )
        .catch(() => {});
    };
    window.addEventListener("pagehide", release);
    return () => {
      window.removeEventListener("pagehide", release);
      cleanup.current = setTimeout(release, 0);
    };
  }, [holdId]);
  useEffect(() => {
    if (data?.transaction && !tx) setTx(data.transaction);
  }, [data?.transaction, tx]);
  useEffect(() => {
    if (!tx || tx.status !== "Pending" || !user) return;
    let live = true;
    const refresh = async () => {
      try {
        const result = (await store.txLog({ userId: user.id })).find(
          (t) => t.id === tx.id,
        );
        if (live && result) {
          setTx(result);
          setError(undefined);
        }
      } catch (err) {
        if (live) setError(err as Error);
      }
    };
    const timer = window.setInterval(() => {
      void refresh();
    }, 500);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [tx?.id, tx?.status, user?.id]);
  const expired =
    !!data &&
    data.hold.expiresAt <= now &&
    tx?.status !== "Success" &&
    tx?.status !== "Pending";
  useEffect(() => {
    if (expired && data?.hold.status === "Active")
      void store.releaseHold(holdId).catch(() => {});
  }, [expired, data?.hold.status, holdId]);
  useEffect(() => {
    if (!expired || !data) return;
    const timer = window.setTimeout(
      () =>
        navigate(`/events/${data.event.id}`, {
          replace: true,
          state: { holdExpired: true },
        }),
      4000,
    );
    return () => clearTimeout(timer);
  }, [expired, data?.event.id, navigate]);
  if (!data)
    return query.error ? (
      <QueryError error={query.error} retry={query.refresh} />
    ) : (
      <PageLoading />
    );
  const { hold, event } = data;
  const seconds = Math.max(0, Math.ceil((hold.expiresAt - now) / 1000));
  const closed = expired || hold.status === "Released";
  const active = !tx && !closed && hold.status !== "Paid";
  const seats = hold.seats.map((s, i) => (
    <li key={seatKey(s)}>
      {place(event, s)}
      {event.kind === "ga" ? ` · Տոմս ${i + 1}` : ""}
    </li>
  ));
  const eventMeta = (
    <>
      {seats.length > 4 && (
        <details className="studio-order-seats">
          <summary>{seats.length} տոմս · Տեսնել բոլոր տեղերը</summary>
          <ul className="studio-booking-meta">{seats}</ul>
        </details>
      )}
      <ul className="studio-booking-meta">
        {seats.length <= 4 && seats}
        <li>{event.venue}</li>
        <li><time dateTime={new Date(event.startsAt).toISOString()}>{date(event.startsAt)}</time></li>
      </ul>
    </>
  );
  const timeLeft = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const visibleQuote = quoteReady && !quote.error ? quote.data : undefined;
  const retryEvent = `/events/${event.id}`;

  async function cancelHold() {
    setReleasing(true);
    setError(undefined);
    try {
      await store.releaseHold(holdId);
      query.refresh();
    } catch (err) {
      setError(err as Error);
    } finally {
      setReleasing(false);
    }
  }

  return (
    <div className="r03-checkout studio-checkout">
      {active ? (
        <div className="studio-checkout-layout">
          <section>
            <Link className="studio-back" to={retryEvent}><ArrowLeft size={17} aria-hidden="true" /> Վերադառնալ միջոցառմանը</Link>
            <PageHeader title="Վճարում" />
            <div className="studio-checkout-timer">
              <ProgressBar
                value={seconds}
                max={600}
                warning={seconds <= 60}
                label={`Ամրագրում՝ ${timeLeft}`}
              />
              <strong role="timer" aria-label="Ամրագրման մնացած ժամանակը">{timeLeft}</strong>
            </div>
            <h2>Ամրագրում</h2>
            {eventMeta}
            {query.error && <QueryError error={query.error} retry={query.refresh} />}
            {error && <QueryError error={error} />}
            <form
              className="promo"
              onSubmit={(e) => {
                e.preventDefault();
                setApplied(promo.trim().toUpperCase());
                setError(undefined);
              }}
            >
              <Input
                aria-label="Պրոմոկոդ"
                placeholder="Պրոմոկոդ"
                value={promo}
                disabled={paymentOpen || releasing}
                onChange={(e) => setPromo(e.target.value)}
              />
              <Button type="submit" variant="secondary" disabled={paymentOpen || releasing || !promo.trim()}>
                Կիրառել
              </Button>
            </form>
            {applied && (
              <p className="studio-promo-applied">
                <span>Պրոմոկոդ՝ {applied}</span>
                <Button
                  variant="ghost"
                  disabled={paymentOpen || releasing}
                  onClick={() => {
                    setApplied("");
                    setPromo("");
                  }}
                >
                  Հեռացնել
                </Button>
              </p>
            )}
            {data.souvenir && (
              <>
                <label className="perk">
                  <input
                    type="checkbox"
                    checked={perk && !applied}
                    disabled={paymentOpen || releasing}
                    onChange={(e) => {
                      setPerk(e.target.checked);
                      setApplied("");
                    }}
                  />
                  Հուշանվերի զեղչ
                </label>
                <p className="faint">Պրոմոկոդը և հուշանվերի զեղչը չեն գումարվում։</p>
              </>
            )}
            {quote.error && <QueryError error={quote.error} retry={quote.refresh} />}
            <Button variant="ghost" className="studio-cancel-hold" loading={releasing} disabled={paymentOpen} onClick={() => void cancelHold()}>
              Չեղարկել ամրագրումը
            </Button>
          </section>
          <aside className="studio-checkout-card">
            <EventArtwork event={event} eager />
            <h2>{event.title}</h2>
            {user && <p className="studio-attendee">{user.name}</p>}
            {visibleQuote ? <PriceLines value={visibleQuote} /> : !quote.error && <Skeleton width="100%" height={32} />}
            <Button
              variant="primary"
              loading={paymentOpen}
              disabled={!visibleQuote || !!query.error || !user || releasing}
              onClick={() => setPaymentOpen(true)}
            >
              Վճարել
            </Button>
          </aside>
        </div>
      ) : (
        <div className="studio-checkout-result" role="status">
          {tx?.status === "Pending" ? (
            <>
              <h1>Վճարումն ընթացքի մեջ է</h1>
              <ProgressBar value={1} max={1} label="Վճարումն ընթացքում է" />
              <p>Տոմսի գրանցումը ընթացքի մեջ է…</p>
            </>
          ) : tx ? (
            <>
              <ResultMark success={tx.status === "Success"} />
              <h1>{tx.status === "Success" ? "Վճարումը հաջողվել է" : "Վճարումը ձախողվել է"}</h1>
              <p>{tx.status === "Success" ? "Ձեր տոմսերը պատրաստ են։" : tx.error}</p>
            </>
          ) : closed ? (
            <>
              {expired ? <Clock className="studio-hold-mark" aria-hidden="true" /> : <TicketMinus className="studio-hold-mark" aria-hidden="true" />}
              <h1>{expired ? "Ամրագրման ժամկետը լրացել է" : "Ամրագրումն ազատված է"}</h1>
              <p>Վերադարձեք միջոցառմանը՝ նոր տեղ ընտրելու համար։</p>
            </>
          ) : (
            <>
              <ResultMark success />
              <h1>Վճարված է</h1>
            </>
          )}
          <div className="studio-checkout-result-event">
            <EventArtwork event={event} />
            <div>
              <h2>{event.title}</h2>
              {eventMeta}
              {user && tx?.status === "Success" && <p>{user.name}</p>}
              {tx?.quote && <PriceLines value={tx.quote} />}
            </div>
          </div>
          {query.error && <QueryError error={query.error} retry={query.refresh} />}
          {error && <QueryError error={error} />}
          {tx?.status === "Success" ? (
            <div className="studio-result-actions">
              <Link className="btn primary" to={tx.ticketIds.length === 1 ? `/tickets/${tx.ticketIds[0]}` : "/tickets"}>
                Իմ տոմսերը
              </Link>
              <Link className="btn" to="/inbox">Նամակներ</Link>
            </div>
          ) : tx?.status === "Fail" || closed ? (
            <Link className="btn primary" to={retryEvent} state={expired ? { holdExpired: true } : undefined}>
              {tx?.status === "Fail" ? "Կրկին ընտրել տեղը" : "Վերադառնալ միջոցառմանը"}
            </Link>
          ) : !tx && hold.status === "Paid" && (
            <Link className="btn primary" to="/tickets">Իմ տոմսերը</Link>
          )}
        </div>
      )}
      {paymentOpen && user && quote.data && !closed && !tx && (
        <PaymentDialog
          quantity={hold.seats.length}
          userId={user.id}
          quote={quote.data}
          promoCode={applied || undefined}
          souvenirId={souvenirId}
          onClose={() => setPaymentOpen(false)}
          onPaid={(transaction) => {
            setTx(transaction);
            setPaymentOpen(false);
            setError(undefined);
          }}
        />
      )}
    </div>
  );
}
