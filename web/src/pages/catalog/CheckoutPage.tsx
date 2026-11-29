import { useEffect, useRef, useState } from "react";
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
  StickyActionBar,
  useToast,
} from "@/components/ui";
import { confirmPayment } from "@/auth/wallet";
import {
  PageLoading,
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
  const toast = useToast();
  const { data: user } = useSession();
  const now = useNow();
  const [promo, setPromo] = useState("");
  const [applied, setApplied] = useState("");
  const [perk, setPerk] = useState(true);
  const [signing, setSigning] = useState(false);
  const [tx, setTx] = useState<Tx>();
  const [error, setError] = useState<Error>();
  const busy = useRef(false);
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
  async function pay() {
    if (!user || !data || busy.current) return;
    busy.current = true;
    setSigning(true);
    setError(undefined);
    try {
      const fresh = await store.quote(holdId, applied || undefined, souvenirId);
      if (!quote.data || fresh.final !== quote.data.final)
        throw new Error("Գինը փոխվել է։ Կրկին ընտրեք տեղերը։");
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
      toast({ message: (err as Error).message, tone: "negative" });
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
      <PageLoading />
    );
  const { hold, event } = data;
  const seconds = Math.max(0, Math.ceil((hold.expiresAt - now) / 1000));
  const closed = expired || hold.status === "Released";
  return (
    <div className="r03-checkout">
      <Link className="back" to={`/events/${event.id}`}>
        ← Վերադառնալ միջոցառմանը
      </Link>
      <PageHeader title="Վճարում" description={event.title} />
      <section className="panel" style={{ maxWidth: 640 }}>
        <header>
          <h2>Ամրագրում</h2>
          {!closed && !tx && (
            <span role="timer" aria-label="Ամրագրման մնացած ժամանակը">
              {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
            </span>
          )}
        </header>
        {!closed && !tx && (
          <ProgressBar
            value={seconds}
            max={600}
            warning={seconds <= 60}
            label={`Ամրագրում՝ ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`}
          />
        )}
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
            key={tx.status}
            className={`ui-crossfade state-box ${tx.status === "Success" ? "ok" : tx.status === "Fail" ? "bad" : ""}`}
            role="status"
          >
            {tx.status !== "Pending" ? (
              <ResultMark success={tx.status === "Success"} />
            ) : (
              <ProgressBar value={1} max={1} label="Վճարումն ընթացքում է" />
            )}
            <b>
              {tx.status === "Pending"
                ? "Վճարումն ընթացքում է"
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
                <Link
                  className="btn primary"
                  to={
                    tx.ticketIds.length === 1
                      ? `/tickets/${tx.ticketIds[0]}`
                      : "/tickets"
                  }
                >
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
                Հուշանվերի զեղչ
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
              <Input
                aria-label="Պրոմոկոդ"
                placeholder="Պրոմոկոդ"
                value={promo}
                disabled={signing}
                onChange={(e) => setPromo(e.target.value)}
              />
              <Button type="submit" disabled={signing || !promo.trim()}>
                Կիրառել
              </Button>
            </form>
            {applied && (
              <p>
                Պրոմոկոդ՝ {applied}{" "}
                <Button
                  disabled={signing}
                  onClick={() => {
                    setApplied("");
                    setPromo("");
                  }}
                >
                  Հեռացնել
                </Button>
              </p>
            )}
            <p className="faint">
              Պրոմոկոդը և հուշանվերի զեղչը չեն գումարվում։
            </p>
            {quote.error ? (
              <QueryError error={quote.error} retry={quote.refresh} />
            ) : (
              quote.data &&
              quoteReady && (
                <>
                  <PriceLines value={quote.data} />
                </>
              )
            )}
            <StickyActionBar>
              <div className="r03-action-summary">
                <span>{hold.seats.length} տեղ</span>
                {quote.data && quoteReady && !quote.error ? (
                  <strong>
                    <Price amount={quote.data.final} />
                  </strong>
                ) : (
                  <Skeleton width={100} height={24} />
                )}
              </div>
              <Button
                variant="primary"
                loading={signing}
                disabled={
                  !quote.data ||
                  !quoteReady ||
                  !!quote.error ||
                  !!query.error ||
                  closed
                }
                onClick={pay}
              >
                Վճարել
              </Button>
            </StickyActionBar>
          </>
        )}
      </section>
    </div>
  );
}
