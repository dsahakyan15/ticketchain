import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import type { Quote, Tx } from "@/store/types";
import { confirmPayment } from "@/auth/wallet";
import {
  money,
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
  const { data: user } = useSession();
  const now = useNow();
  const [promo, setPromo] = useState("");
  const [applied, setApplied] = useState("");
  const [perk, setPerk] = useState(true);
  const [signing, setSigning] = useState(false);
  const [tx, setTx] = useState<Tx>();
  const [error, setError] = useState<Error>();
  const busy = useRef(false);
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
  const quote = useQuery<Quote | null>(
    () =>
      data?.hold.status === "Active" && data.hold.expiresAt > Date.now() && !tx
        ? store.quote(holdId, applied || undefined, souvenirId)
        : Promise.resolve(null),
    [holdId, data?.hold.status, applied, souvenirId, tx?.id],
  );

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
  async function pay() {
    if (!user || !data || busy.current) return;
    busy.current = true;
    setSigning(true);
    setError(undefined);
    try {
      const fresh = await store.quote(holdId, applied || undefined, souvenirId);
      const walletSignature = await confirmPayment(
        user,
        `TicketChain · Ամրագրում ${holdId} · ${money(fresh.final)} · ${fresh.usdc.toFixed(6)} USDC`,
      );
      setTx(
        await store.pay(holdId, {
          promoCode: applied || undefined,
          souvenirId,
          walletSignature,
        }),
      );
    } catch (err) {
      setError(err as Error);
      await store.releaseHold(holdId).catch(() => {});
      query.refresh();
    } finally {
      busy.current = false;
      setSigning(false);
    }
  }
  if (!data)
    return query.error ? (
      <QueryError error={query.error} retry={query.refresh} />
    ) : (
      <p role="status">Բեռնվում է…</p>
    );
  const { hold, event } = data;
  const seconds = Math.max(0, Math.ceil((hold.expiresAt - now) / 1000));
  const closed = expired || hold.status === "Released";
  return (
    <>
      <Link className="back" to={`/events/${event.id}`}>
        ← Վերադառնալ միջոցառմանը
      </Link>
      <div className="title-row">
        <div>
          <h1>Վճարում</h1>
          <p className="sub">{event.title}</p>
        </div>
      </div>
      <section className="panel" style={{ maxWidth: 640 }}>
        <header>
          <h2>Ամրագրում</h2>
          {!closed && !tx && (
            <span role="timer" aria-label="Ամրագրման մնացած ժամանակը">
              {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
            </span>
          )}
        </header>
        {hold.seats.map((s, i) => (
          <p key={seatKey(s)}>
            {place(event, s)}
            {event.kind === "ga" ? ` · Տոմս ${i + 1}` : ""}
          </p>
        ))}
        {query.error && (
          <QueryError error={query.error} retry={query.refresh} />
        )}
        {error && <QueryError error={error} />}
        {tx ? (
          <div
            className={`state-box ${tx.status === "Success" ? "ok" : tx.status === "Fail" ? "bad" : ""}`}
            role="status"
          >
            <b>
              {tx.status === "Pending"
                ? "Սպասում է հաստատման"
                : tx.status === "Success"
                  ? "Վճարումը հաջողվել է"
                  : "Վճարումը ձախողվել է"}
            </b>
            {tx.status === "Pending" && <p>Տոմսի գրանցումը ընթացքի մեջ է…</p>}
            {tx.status === "Fail" && <p>{tx.error}</p>}
            {tx.quote && <PriceLines value={tx.quote} />}
            {tx.status === "Success" && (
              <>
                <p>
                  Ձեր տոմսերը պատրաստ են։ Email հղումը հասանելի է «Նամակներ»
                  բաժնում։
                </p>
                {tx.ticketIds.map((id, i) => (
                  <Link className="btn primary" key={id} to={`/tickets/${id}`}>
                    Ցույց տալ տոմսը {i + 1}
                  </Link>
                ))}
                <Link className="btn" to="/tickets">
                  Իմ տոմսերը
                </Link>
                <Link className="btn" to="/inbox">
                  Նամակներ
                </Link>
              </>
            )}
            {tx.status === "Fail" && (
              <Link className="btn" to={`/events/${event.id}`}>
                Կրկին ընտրել տեղը
              </Link>
            )}
          </div>
        ) : closed ? (
          <div role="status">
            <p>
              {expired
                ? "Ամրագրման ժամկետը լրացել է։"
                : "Ամրագրումն ազատված է։"}{" "}
              Վերադարձեք միջոցառմանը՝ նոր տեղ ընտրելու համար։
            </p>
            <Link className="btn primary" to={`/events/${event.id}`}>
              Վերադառնալ միջոցառմանը
            </Link>
          </div>
        ) : hold.status === "Paid" ? (
          <Link className="btn" to="/tickets">
            Վճարված է · Իմ տոմսերը
          </Link>
        ) : (
          <>
            {data.souvenir && (
              <label className="perk">
                <input
                  type="checkbox"
                  checked={perk && !applied}
                  disabled={signing}
                  onChange={(e) => {
                    setPerk(e.target.checked);
                    setApplied("");
                  }}
                />
                Հուշանվերի զեղչ՝ {Math.round(event.souvenirDiscount * 100)} %
              </label>
            )}
            <form
              className="promo"
              onSubmit={(e) => {
                e.preventDefault();
                setApplied(promo.trim().toUpperCase());
                setError(undefined);
              }}
            >
              <input
                className="input"
                aria-label="Պրոմոկոդ"
                placeholder="Պրոմոկոդ"
                value={promo}
                disabled={signing}
                onChange={(e) => setPromo(e.target.value)}
              />
              <button className="btn" disabled={signing}>
                Կիրառել
              </button>
            </form>
            {applied && (
              <p>
                Պրոմոկոդ՝ {applied}{" "}
                <button
                  className="btn"
                  disabled={signing}
                  onClick={() => {
                    setApplied("");
                    setPromo("");
                  }}
                >
                  Հեռացնել
                </button>
              </p>
            )}
            <p className="faint">
              Պրոմոկոդը և հուշանվերի զեղչը չեն գումարվում։
            </p>
            {quote.error ? (
              <QueryError error={quote.error} retry={quote.refresh} />
            ) : (
              quote.data && (
                <>
                  <PriceLines value={quote.data} />
                  <p className="muted">
                    {quote.data.usdc.toFixed(2)} mock-USDC · Հաշվեկշիռ՝{" "}
                    {user?.balance.toFixed(2)}
                  </p>
                </>
              )
            )}
            <button
              className="btn primary block"
              disabled={
                signing || !quote.data || !!quote.error || !!query.error
              }
              onClick={pay}
            >
              {signing ? "Սպասում ենք ստորագրությանը…" : "Հաստատել և վճարել"}
            </button>
          </>
        )}
      </section>
    </>
  );
}
