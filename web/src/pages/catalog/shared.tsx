import { eventSeatRow } from "@/components/eventSeatRow";
import { useEffect, useState } from "react";
import { breakdown } from "@/domain/money";
import { eventStatus } from "@/domain/lifecycle";
import type { Event, Quote, Seat } from "@/store/types";
import { moneyVisibility } from "@/domain/moneyVisibility";
import { Button, Price, Skeleton } from "@/components/ui";
import "./catalog.css";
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
  `${e.groups.find((g) => g.id === s.groupId)?.name ?? s.groupId}${s.row ? `, ${eventSeatRow(e.id, s.row)} շարք, ${s.seat} տեղ` : ""}`;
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
export function saleNotice(e: Event, now: number, soldOut = false) {
  if (e.cancelled)
    return {
      title: "Միջոցառումը չեղարկված է",
      description: "Տոմսերի վաճառքը փակված է։",
    };
  if (now >= e.endsAt)
    return {
      title: "Միջոցառումն ավարտվել է",
      description: "Տոմսերի վաճառքը փակված է։ Ընտրեք առաջիկա միջոցառում։",
    };
  if (now >= e.startsAt)
    return {
      title: "Միջոցառումն արդեն սկսվել է",
      description: "Տոմսերի վաճառքը փակված է։ Նոր տեղեր ընտրել հնարավոր չէ։",
    };
  if (now < e.salesStart)
    return {
      title: "Վաճառքը դեռ չի սկսվել",
      description: `Տոմսերը հասանելի կլինեն ${date(e.salesStart)}։`,
    };
  if (soldOut)
    return {
      title: "Բոլոր տոմսերը սպառված են",
      description: "Ազատ տեղեր չկան։ Կարող եք ստուգել երկրորդային շուկան։",
    };
  return null;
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
      {!!value.discount && (
        <div>
          <span>Կիրառված զեղչ</span>
          <span>−{money(value.discount)}</span>
        </div>
      )}
      {moneyVisibility("participant").finalPrice && (
        <div className="total">
          <span>Վերջնական գին</span>
          <Price amount={value.final} />
        </div>
      )}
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
    <div role="alert" className="r03-query-error">
      <p>{error.message}</p>
      {retry && <Button onClick={retry}>Կրկին փորձել</Button>}
    </div>
  );
}
export function PageLoading() {
  return (
    <div role="status" aria-label="Բեռնվում է" className="r03-loading">
      <Skeleton height={32} width="60%" />
      <Skeleton height={120} />
      <Skeleton height={120} />
    </div>
  );
}
