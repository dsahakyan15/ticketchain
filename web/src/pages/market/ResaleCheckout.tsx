import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import PaymentDialog from "@/components/payment/PaymentDialog";
import type { Event, Hold, Listing, Seat, User } from "@/store/types";
import { moneyVisibility } from "@/domain";
import { errorText, seatLabel } from "@/components/resale/presentation";
import { date } from "@/pages/catalog/shared";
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
  listing: Listing & { place: Seat };
  event: Event;
  user: User;
  close: () => void;
}) {
  const pending = useRef(false),
    releaseTimer = useRef<ReturnType<typeof setTimeout>>();
  const closing = useRef(false);
  const [releasing, setReleasing] = useState(false);
  const [releaseError, setReleaseError] = useState("");
  const [stage, setStage] = useState<"review" | "pending" | "success" | "fail">(
    "review",
  );
  const [error, setError] = useState("");
  const [paymentOpen, setPaymentOpen] = useState(false);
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
    if (closing.current) return;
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
  const locked = stage === "pending";
  async function dismiss() {
    if (locked || paymentOpen || closing.current) return;
    if (stage !== "review") {
      close();
      return;
    }
    closing.current = true;
    setReleasing(true);
    setReleaseError("");
    try {
      await store.releaseHold(hold.id);
      close();
    } catch (cause) {
      setReleaseError(errorText(cause));
      setReleasing(false);
      closing.current = false;
      current.refresh();
    }
  }
  return (
    <>
      <Dialog open title="Տոմսի վճարում" onClose={() => void dismiss()} className="studio-resale-dialog">
        <div className="resale-checkout">
          <div className="studio-resale-event">
            <strong>{event.title}</strong>
            <p>{event.venue}</p>
            <p>{date(event.startsAt)}</p>
            <p>{seatLabel(listing.place, event.groups.find((group) => group.id === listing.place.groupId)?.name ?? listing.place.groupId, event.id)}</p>
          </div>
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
                      remaining === 0 || releasing
                    }
                    onClick={() => setPaymentOpen(true)}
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
                  <strong>Վճարումն ընթացքում է</strong>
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
                  <Button onClick={() => void dismiss()}>Վերադառնալ շուկա</Button>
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
          {releaseError && <p role="alert">{releaseError}</p>}
          {stage === "review" && (
            <Button variant="ghost" loading={releasing} onClick={() => void dismiss()}>
              Չեղարկել ամրագրումը
            </Button>
          )}
        </div>
      </Dialog>
      {paymentOpen && quote.data && stage === "review" && remaining > 0 && (
        <PaymentDialog
          quote={quote.data}
          userId={user.id}
          resale
          onClose={() => setPaymentOpen(false)}
          onPaid={() => {
            pending.current = true;
            setStage("pending");
            setPaymentOpen(false);
            current.refresh();
          }}
        />
      )}
    </>
  );
}
