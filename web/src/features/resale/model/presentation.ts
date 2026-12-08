import { StoreError, type Store } from "@/store/types";

export type MarketOffer = Awaited<ReturnType<Store["listMarket"]>>[number];
export function errorText(error: unknown): string {
  const messages: Record<string, string> = {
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
