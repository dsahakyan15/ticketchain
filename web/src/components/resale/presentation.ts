import { eventSeatRow } from "@/components/eventSeatRow";
import { StoreError } from "@/store/types";
import type { Seat } from "@/store/types";
export const amd = (value: number) =>
  new Intl.NumberFormat("hy-AM").format(value) + " ֏";
export const seatLabel = (place: Seat, name: string, eventId?: string) =>
  place.row !== undefined
    ? `${name} · շարք ${eventSeatRow(eventId, place.row)}, տեղ ${place.seat}`
    : `${name} · ընդհանուր մուտք`;
export function errorText(error: unknown): string {
  const messages: Record<string, string> = {
    LIMIT: "Տոմսերի լիմիտը գերազանցված է։ Ամրագրումները նույնպես հաշվվում են։",
    SEAT_TAKEN: "Տոմսն արդեն ամրագրված է մեկ այլ մասնակցի կողմից։",
    ACTIVE_HOLD:
      "Դուք արդեն ունեք ակտիվ ամրագրում։ Նախ ավարտեք կամ չեղարկեք այն։",
    LISTING_CLOSED: "Հայտարարությունն այլևս հասանելի չէ։",
    HOLD_EXPIRED: "Ամրագրման ժամկետը լրացել է։",
    SALES_CLOSED: "Միջոցառման վաճառքը փակված է։",
    FROZEN: "Օֆլայն անցաթուղթը սառեցրել է տոմսը։",
    AUTH: "Գործողությունը կատարելու համար մուտք գործեք։",
    BALANCE: "Բավարար միջոցներ չկան։ Լիցքավորեք ձեր հաշվեկշիռը պրոֆիլում։",
  };
  return (
    (error instanceof StoreError && messages[error.code]) ||
    (error instanceof Error
      ? error.message
      : "Գործողությունը չհաջողվեց։ Փորձեք կրկին։")
  );
}
