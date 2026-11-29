import { useEffect, useState } from "react";
import { breakdown } from "@/domain/money";
import { eventStatus } from "@/domain/lifecycle";
import type { Event, Quote, Seat } from "@/store/types";
export const money = (n: number) =>
  `${new Intl.NumberFormat("hy-AM").format(n)} ֏`;
export const months = [
  "հնվ",
  "փտր",
  "մրտ",
  "ապր",
  "մյս",
  "հնս",
  "հլս",
  "օգս",
  "սեպ",
  "հոկ",
  "նոյ",
  "դեկ",
];
export function date(n: number) {
  const d = new Date(n + 4 * 3600000);
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}
export const seatKey = (s: Seat) => `${s.groupId}:${s.row}:${s.seat}:${s.unit}`;
export const place = (e: Event, s: Seat) =>
  `${e.groups.find((g) => g.id === s.groupId)?.name ?? s.groupId}${s.row ? `, ${s.row} շարք, ${s.seat} տեղ` : ""}`;
export function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
export function saleLabel(e: Event, now: number, soldOut = false) {
  const status = eventStatus(e, now);
  return status === "Վաճառքը կսկսվի"
    ? `${status} ${date(e.salesStart)}`
    : status === "Վաճառքում" && soldOut
      ? "Սպառված"
      : status;
}
export function selectionPrice(e: Event, seats: Seat[]) {
  return seats.reduce(
    (sum, s) => {
      const b = breakdown(e.groups.find((g) => g.id === s.groupId)!.price);
      return {
        face: sum.face + b.face,
        platform: sum.platform + b.platform,
        fee: sum.fee + b.fee,
        final: sum.final + b.final,
      };
    },
    { face: 0, platform: 0, fee: 0, final: 0 },
  );
}
export function PriceLines({
  value,
}: {
  value: Pick<Quote, "face" | "platform" | "fee" | "final"> & {
    discount?: number;
  };
}) {
  return (
    <div className="price-lines">
      <div>
        <span>Անվանական գին</span>
        <span>{money(value.face + (value.discount ?? 0))}</span>
      </div>
      <div>
        <span>Հարթակի 10 % հավելում</span>
        <span>{money(value.platform)}</span>
      </div>
      <div>
        <span>Սպասարկման վճար</span>
        <span>{money(value.fee)}</span>
      </div>
      {!!value.discount && (
        <div>
          <span>Կիրառված զեղչ</span>
          <span>−{money(value.discount)}</span>
        </div>
      )}
      <div className="total">
        <span>Վերջնական գին</span>
        <span>{money(value.final)}</span>
      </div>
    </div>
  );
}
export function QueryError({
  error,
  retry,
}: {
  error: Error;
  retry?: () => unknown;
}) {
  return (
    <div role="alert">
      <p>{error.message}</p>
      {retry && (
        <button className="btn" onClick={retry}>
          Կրկին փորձել
        </button>
      )}
    </div>
  );
}
