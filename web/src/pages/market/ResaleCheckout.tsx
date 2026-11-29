import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import { confirmPayment } from "@/auth/wallet";
import type { Event, Hold, Listing, User } from "@/store/types";
import { amd, errorText } from "@/components/resale/presentation";

export default function ResaleCheckout({
  hold,
  listing,
  event,
  user,
  close,
}: {
  hold: Hold;
  listing: Listing;
  event: Event;
  user: User;
  close: () => void;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const releaseTimer = useRef<ReturnType<typeof setTimeout>>();
  const [stage, setStage] = useState<
    "review" | "signing" | "pending" | "success" | "fail"
  >("review");
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const current = useQuery(() => store.getHold(hold.id), [hold.id]);
  const quote = useQuery(() => store.quote(hold.id), [hold.id]);
  const remaining = Math.max(0, Math.ceil((hold.expiresAt - now) / 1000));
  useEffect(() => {
    // StrictMode immediately replays effects; release only after a real unmount.
    clearTimeout(releaseTimer.current);
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const timer = setInterval(() => {
      setNow(Date.now());
      current.refresh();
    }, 700);
    return () => {
      clearInterval(timer);
      previous?.focus();
      releaseTimer.current = setTimeout(() => {
        if (!pending.current)
          void store
            .getHold(hold.id)
            .then((h) => {
              if (h.status === "Active") return store.releaseHold(h.id);
            })
            .catch(() => {});
      }, 0);
    };
  }, [hold.id]);
  useEffect(() => {
    if (current.data?.status === "Paid") {
      pending.current = false;
      setStage("success");
    } else if (current.data?.status === "Released" || remaining === 0) {
      pending.current = false;
      setStage("fail");
      setError(
        (previous) =>
          previous ||
          (remaining === 0
            ? "Ամրագրման ժամկետը լրացել է։"
            : "Վճարումը չհաջողվեց կամ ամրագրումը չեղարկվել է։ Ստուգեք հաշվեկշիռը և կրկին փորձեք։"),
      );
    }
  }, [current.data?.status, remaining]);
  async function pay() {
    if (stage !== "review" || !quote.data || pending.current) return;
    pending.current = true;
    setStage("signing");
    try {
      const signature = await confirmPayment(
        user,
        `Վերավաճառք · ${amd(quote.data.final)} · ${quote.data.usdc.toFixed(6)} USDC · Ամրագրում ${hold.id}`,
      );
      const session = await store.getSession();
      if (session?.id !== user.id)
        throw new Error("Հաշիվը փոխվել է։ Կրկին մուտք գործեք։");
      await store.payListing(hold.id, { walletSignature: signature });
      setStage("pending");
      current.refresh();
    } catch (e) {
      pending.current = false;
      try {
        await store.releaseHold(hold.id);
      } catch {
        /* A closed hold needs no further release. */
      }
      setError(errorText(e));
      setStage("fail");
    }
  }
  const locked = stage === "pending" || stage === "signing";
  return (
    <div
      className="scrim"
      onClick={(e) => {
        if (e.target === e.currentTarget && !locked) close();
      }}
    >
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="resale-payment-title"
        tabIndex={-1}
        ref={dialog}
        onKeyDown={(e) => {
          if (e.key === "Escape" && !locked) close();
          if (e.key === "Tab") {
            const nodes = dialog.current?.querySelectorAll<HTMLElement>(
              "button:not(:disabled), a[href]",
            );
            if (!nodes?.length) {
              e.preventDefault();
              return;
            }
            const first = nodes[0],
              last = nodes[nodes.length - 1];
            if (
              e.shiftKey &&
              (document.activeElement === first ||
                document.activeElement === dialog.current)
            ) {
              e.preventDefault();
              last.focus();
            } else if (
              !e.shiftKey &&
              (document.activeElement === last ||
                document.activeElement === dialog.current)
            ) {
              e.preventDefault();
              first.focus();
            }
          }
        }}
      >
        <button
          className="btn close"
          disabled={locked}
          onClick={close}
          aria-label="Փակել վճարումը"
        >
          Փակել
        </button>
        <h2 id="resale-payment-title">Տոմսի վճարում</h2>
        <p>{event.title}</p>
        <div className="state-box">
          <span>Վերջնական գին</span>
          <b className="num">{amd(listing.price)}</b>
          <span>
            {quote.data
              ? `${quote.data.usdc.toFixed(2)} USDC`
              : "Հաշվարկվում է…"}
          </span>
          <span
            className="countdown"
            role="timer"
            aria-label="Ամրագրման մնացած ժամանակը"
          >
            {Math.floor(remaining / 60)}:
            {String(remaining % 60).padStart(2, "0")}
          </span>
        </div>
        {stage === "review" && (
          <>
            <p>
              Տոմսը ամրագրված է ձեզ համար։ Զեղչերը վերավաճառքի դեպքում չեն
              գործում։
            </p>
            <p className="faint">
              Հարթակի 7 %-ը և ցանցի վճարը ներառված են գնի մեջ։
            </p>
            <button
              className="btn primary"
              disabled={!quote.data || !!quote.error || remaining === 0}
              onClick={() => void pay()}
            >
              Հաստատել և վճարել
            </button>
          </>
        )}
        {(stage === "signing" || stage === "pending") && (
          <div className="state-box" role="status">
            <b>
              {stage === "signing"
                ? "Հաստատեք դրամապանակում…"
                : "Վճարումը մշակվում է…"}
            </b>
            <p>Սպասեք գործարքի հաստատմանը։</p>
          </div>
        )}
        {stage === "success" && (
          <div className="state-box ok" role="status">
            <b>Վճարումը հաջողվել է</b>
            <p>
              Տոմսն արդեն ձերն է։ Նոր Email հղումը ուղարկված է «Նամակներ» բաժին։
            </p>
            <Link className="btn" to={`/tickets/${listing.ticketId}`}>
              Բացել տոմսը
            </Link>
            <Link to="/inbox">Նամակներ</Link>
          </div>
        )}
        {stage === "fail" && (
          <div className="state-box bad" role="alert">
            <b>Վճարումը չի կատարվել</b>
            <p>{error}</p>
            <Link to="/profile">Բացել պրոֆիլը</Link>
          </div>
        )}
        {quote.error && stage === "review" && (
          <p role="alert">{errorText(quote.error)}</p>
        )}
        {current.error && <p role="alert">{errorText(current.error)}</p>}
      </div>
    </div>
  );
}
