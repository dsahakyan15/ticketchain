import type { Stats } from "@/store/types";
export const amd = (n: number) => `${n.toLocaleString("hy-AM")} ֏`;
export const shortDate = (n: number) => {
  const d = new Date(n);
  const months = [
    "հնվ",
    "փտվ",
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
  return `${d.getDate()} ${months[d.getMonth()]}`;
};
export const dateTime = (n: number) =>
  `${shortDate(n)} ${new Date(n).getFullYear()}, ${String(new Date(n).getHours()).padStart(2, "0")}:${String(new Date(n).getMinutes()).padStart(2, "0")}`;
export const errorText = (e: unknown) =>
  e instanceof Error ? e.message : "Գործողությունը չհաջողվեց";
export function QueryState({
  loading,
  error,
}: {
  loading: boolean;
  error?: Error;
}) {
  return (
    <p role={error ? "alert" : "status"} className="notice">
      {error?.message || (loading ? "Բեռնվում է…" : "Տվյալները չեն գտնվել")}
    </p>
  );
}
export function Metrics({ stats, revenue }: { stats: Stats; revenue: number }) {
  return (
    <div className="kpis">
      <div className="kpi">
        <div className="kpi-label">Վաճառված տոմսեր</div>
        <div className="kpi-value num">
          {stats.sold}
          <small> / {stats.capacity}</small>
        </div>
      </div>
      <div className="kpi">
        <div className="kpi-label">Եկամուտ (անվանական)</div>
        <div className="kpi-value num">{amd(revenue)}</div>
        <div className="delta">Զեղչերը հանված են</div>
      </div>
      <div className="kpi">
        <div className="kpi-label">Սպասում է վճարման</div>
        <div className="kpi-value num">{amd(stats.pendingPayout)}</div>
        <div className="delta">Վճարվում է միջոցառման ավարտից հետո</div>
      </div>
    </div>
  );
}
