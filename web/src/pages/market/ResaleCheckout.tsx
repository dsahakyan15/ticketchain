import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import { confirmPayment } from "@/auth/wallet";
import type { Event, Hold, Listing, User } from "@/store/types";
import { moneyVisibility } from "@/domain";
import { amd, errorText } from "@/components/resale/presentation";
import {
  Button,
  Dialog,
  Price,
  ProgressBar,
  ResultMark,
  Skeleton,
  StickyActionBar,
  useToast,
} from "@/components/ui";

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
  const pending = useRef(false),
    releaseTimer = useRef<ReturnType<typeof setTimeout>>();
  const [stage, setStage] = useState<
    "review" | "signing" | "pending" | "success" | "fail"
  >("review");
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const toast = useToast(),
    notified = useRef("");
  const current = useQuery(() => store.getHold(hold.id), [hold.id]);
  const quote = useQuery(() => store.quote(hold.id), [hold.id]);
  const remaining = Math.max(0, Math.ceil((hold.expiresAt - now) / 1000));
  useEffect(() => {
    clearTimeout(releaseTimer.current);
    const timer = setInterval(() => {
      setNow(Date.now());
      current.refresh();
    }, 1000);
    return () => {
      clearInterval(timer);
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
    } else if (
      stage !== "success" &&
      (current.data?.status === "Released" || remaining === 0)
    ) {
      pending.current = false;
      setStage("fail");
      setError(
        (previous) =>
          previous || "Ամրագրումն ավարտվել է։ Ընտրեք տոմսը և կրկին փորձեք։",
      );
    }
  }, [current.data?.status, remaining, stage]);
  useEffect(() => {
    if (
      (stage === "success" || stage === "fail") &&
      notified.current !== stage
    ) {
      notified.current = stage;
      toast({
        message:
          stage === "success" ? "Տոմսը հաստատված է։" : "Վճարումը չի կատարվել։",
        tone: stage === "success" ? "positive" : "negative",
      });
    }
  }, [stage, toast]);
  async function pay() {
    if (stage !== "review" || !quote.data || pending.current) return;
    pending.current = true;
    setStage("signing");
    try {
      const signature = await confirmPayment(
        user,
        `Տոմս · ${amd(quote.data.final)} · ${hold.id}`,
      );
      const session = await store.getSession();
      if (session?.id !== user.id)
        throw new Error("Հաշիվը փոխվել է։ Կրկին մուտք գործեք։");
      await store.payListing(hold.id, { walletSignature: signature });
      setStage("pending");
      current.refresh();
    } catch (e) {
      pending.current = false;
      setError(errorText(e));
      setStage("fail");
      await store.releaseHold(hold.id).catch(() => {});
    }
  }
  const locked = stage === "pending" || stage === "signing";
  function dismiss() {
    if (!locked) close();
  }
  return (
    <Dialog open title="Տոմսի վճարում" onClose={dismiss}>
      <div className="resale-checkout">
        <p>{event.title}</p>
        {stage !== "success" && stage !== "fail" && (
          <>
            <p role="timer" aria-label="Ամրագրման մնացած ժամանակը">
              Մնացել է {Math.floor(remaining / 60)}:
              {String(remaining % 60).padStart(2, "0")}
            </p>
            <ProgressBar
              value={remaining}
              max={600}
              warning={remaining <= 60}
              label={`Ամրագրում՝ ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`}
            />
            {quote.loading && <Skeleton height={44} />}
            {stage === "review" && (
              <StickyActionBar>
                {moneyVisibility("participant").finalPrice && (
                  <Price amount={listing.price} />
                )}
                <Button
                  variant="primary"
                  disabled={
                    !quote.data ||
                    !!quote.error ||
                    !!current.error ||
                    remaining === 0
                  }
                  onClick={() => void pay()}
                >
                  Հաստատել և վճարել
                </Button>
              </StickyActionBar>
            )}
            {locked && (
              <div
                className="resale-outcome ui-crossfade"
                key={stage}
                role="status"
              >
                <Skeleton width={64} height={8} />
                <strong>
                  {stage === "signing"
                    ? "Հաստատեք դրամապանակում"
                    : "Վճարումն ընթացքում է"}
                </strong>
              </div>
            )}
          </>
        )}
        {(stage === "success" || stage === "fail") && (
          <div
            className="resale-outcome ui-crossfade"
            role={stage === "fail" ? "alert" : "status"}
          >
            <ResultMark success={stage === "success"} />
            <strong>
              {stage === "success"
                ? "Տոմսը հաստատված է"
                : "Վճարումը չի կատարվել"}
            </strong>
            {stage === "success" ? (
              <>
                <Link to={`/tickets/${listing.ticketId}`}>Բացել տոմսը</Link>
                <Link to="/inbox">Նամակներ</Link>
              </>
            ) : (
              <>
                <p>{error}</p>
                <Button onClick={dismiss}>Վերադառնալ շուկա</Button>
                <Link to="/profile">Լիցքավորել հաշվեկշիռը</Link>
              </>
            )}
          </div>
        )}
        {quote.error && stage === "review" && (
          <p role="alert">
            {errorText(quote.error)}{" "}
            <Button onClick={quote.refresh}>Կրկին փորձել</Button>
          </p>
        )}
        {current.error && (
          <p role="alert">
            {errorText(current.error)}{" "}
            <Button onClick={current.refresh}>Կրկին փորձել</Button>
          </p>
        )}
        {stage === "review" && (
          <Button variant="ghost" onClick={dismiss}>
            Չեղարկել ամրագրումը
          </Button>
        )}
      </div>
    </Dialog>
  );
}
