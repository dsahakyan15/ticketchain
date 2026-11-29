import { useEffect, useId, useState } from "react";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import { resale, resaleRange, salesOpen, validResalePrice } from "@/domain";
import { amd, errorText } from "./presentation";

export interface ListTicketPanelProps {
  ticketId: string;
  onListed?: () => void;
}
export default function ListTicketPanel({
  ticketId,
  onListed,
}: ListTicketPanelProps) {
  const fieldId = useId();
  const query = useQuery(async () => {
    const ticket = await store.getTicket(ticketId);
    const [event, pass, listings] = await Promise.all([
      store.getEvent(ticket.eventId),
      store.getOfflinePass(ticketId),
      store.listMarket(),
    ]);
    return {
      ticket,
      event,
      pass,
      listing: listings.find((l) => l.ticketId === ticketId),
    };
  }, [ticketId]);
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(Date.now());
  const group = query.data?.event.groups.find(
    (g) => g.id === query.data?.ticket.place.groupId,
  );
  useEffect(() => {
    setPrice(group ? String(group.price) : "");
    setError("");
    setNotice("");
  }, [ticketId, group?.price]);
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
      query.refresh();
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  async function update(remove: boolean) {
    if (!group || busy) return;
    if (!remove && !validResalePrice(Number(price), group)) {
      const range = resaleRange(group);
      setError(
        `Գինը պետք է լինի ամբողջ թիվ՝ ${amd(range.min)}-ից ${amd(range.max)}։`,
      );
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (remove) await store.delistTicket(ticketId);
      else await store.listTicket(ticketId, Number(price));
      setNotice(
        remove
          ? "Տոմսը հանված է վաճառքից։ QR-ը կրկին ակտիվ է։"
          : "Տոմսը դրված է վաճառքի։ QR-ը սառեցված է։",
      );
      onListed?.();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  const data = query.data;
  const reason =
    data &&
    (data.ticket.status === "Burned"
      ? "Այրված տոմսը հնարավոր չէ վերավաճառել։"
      : data.ticket.refunded
        ? "Այս տոմսի գումարը վերադարձված է։"
        : data.pass?.active
          ? "Վերավաճառելու համար նախ հետ կանչեք օֆլայն անցաթուղթը։"
          : data.event.cancelled
            ? "Միջոցառումը չեղարկված է։"
            : now >= data.event.startsAt
              ? "Վերավաճառքը փակվում է միջոցառման սկզբին։"
              : !salesOpen(data.event, now)
                ? "Վաճառքը դեռ չի սկսվել։"
                : "");
  const split = resale(Number(price) || 0);
  return (
    <section className="panel" aria-labelledby={`${fieldId}-title`}>
      <header>
        <h2 id={`${fieldId}-title`}>Վերավաճառք</h2>
      </header>
      {query.loading && <p role="status">Տվյալները բեռնվում են…</p>}
      {query.error && <p role="alert">{errorText(query.error)}</p>}
      {data && group && (
        <>
          {data.ticket.status === "Listed" ? (
            <>
              <p>
                Վաճառքում է՝ {amd(data.listing?.price ?? Number(price))}։ QR-ը և
                Email հղումը սառեցված են։
              </p>
              <button
                className="btn"
                disabled={busy}
                onClick={() => void update(true)}
              >
                Հանել վաճառքից
              </button>
            </>
          ) : reason ? (
            <p className="notice">{reason}</p>
          ) : (
            <form
              className="sell-form"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void update(false);
              }}
            >
              <label htmlFor={fieldId}>Վերավաճառքի գին, ֏</label>
              <input
                id={fieldId}
                className="input num"
                type="number"
                inputMode="numeric"
                step="1"
                min={resaleRange(group).min}
                max={resaleRange(group).max}
                value={price}
                disabled={busy}
                aria-invalid={!!error}
                aria-describedby={`${fieldId}-hint ${fieldId}-error`}
                onChange={(e) => {
                  setPrice(e.target.value);
                  setError("");
                }}
              />
              <button className="btn primary" disabled={busy}>
                {busy ? "Սպասեք…" : "Դնել վաճառքի"}
              </button>
              <p className="hint" id={`${fieldId}-hint`}>
                Վերավաճառքի գնային միջակայք՝ {amd(resaleRange(group).min)} –{" "}
                {amd(resaleRange(group).max)}։
              </p>
              <p className="hint">
                Դուք կստանաք՝ {amd(split.seller)} (93 %) · Հարթակ՝{" "}
                {amd(split.fee)} (7 %)։
              </p>
            </form>
          )}
          <p className="faint">
            Գումարը կստանաք միջոցառման ավարտից հետո։ Մինչ այդ այն «սպասում է
            վճարման»։ Վաճառքում տոմսի QR-ը սառեցվում է։
          </p>
        </>
      )}
      <p id={`${fieldId}-error`} role={error ? "alert" : undefined}>
        {error}
      </p>
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
