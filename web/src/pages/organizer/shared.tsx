import type { Stats } from "@/store/types";
import { moneyVisibility } from "@/domain";
import { useEffect } from "react";
import type { Event } from "@/store/types";
import { Button, EmptyState, Price, Skeleton } from "@/components/ui";
import "../workspaces.css";
import "./organizer.css";
export function useLifecycleRefresh(events: Event[], refresh: () => unknown) {
  useEffect(() => {
    const now = Date.now();
    const next = Math.min(
      ...events
        .flatMap((e) => [e.salesStart, e.startsAt, e.endsAt])
        .filter((t) => t > now),
    );
    if (!Number.isFinite(next)) return;
    const timer = window.setTimeout(
      refresh,
      Math.min(next - now + 50, 2147483647),
    );
    return () => window.clearTimeout(timer);
  }, [events, refresh]);
}
export const amd = (n: number) => `${n.toLocaleString("hy-AM")} ֏`;
const yerevanDate = (n: number) => new Date(n + 4 * 3600000);
export const shortDate = (n: number) => {
  const d = yerevanDate(n);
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
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]}`;
};
export const dateTime = (n: number) => {
  const d = yerevanDate(n);
  return `${shortDate(n)} ${d.getUTCFullYear()}, ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`; // taste-skill-ignore: a clock, not index numbering
};
export const errorText = (e: unknown) =>
  e instanceof Error ? e.message : "Գործողությունը չհաջողվեց";
export function QueryState({
  error,
  refresh,
}: {
  loading?: boolean;
  error?: Error;
  refresh?: () => unknown;
}) {
  return error ? (
    <div role="alert">
      <EmptyState
        title={errorText(error)}
        action={<Button onClick={refresh}>Կրկին փորձել</Button>}
      />
    </div>
  ) : (
    <div role="status" aria-label="Տվյալները բեռնվում են" className="org-stack">
      <Skeleton height={32} width="60%" />
      <Skeleton height={96} />
      <Skeleton height={200} />
    </div>
  );
}
export function Metrics({ stats }: { stats: Stats }) {
  const policy = moneyVisibility("organizer");
  return (
    <dl className="org-metrics">
      <div>
        <dt>Վաճառված / տեղեր</dt>
        <dd>
          {stats.sold} <small>/ {stats.capacity}</small>
        </dd>
      </div>
      {policy.faceValue && (
        <div>
          <dt>Անվանական եկամուտ</dt>
          <dd>
            <Price amount={stats.revenue} />
          </dd>
        </div>
      )}
      {policy.payouts && (
        <div>
          <dt>Սպասում է վճարման</dt>
          <dd>
            <Price amount={stats.pendingPayout} />
          </dd>
        </div>
      )}
    </dl>
  );
}
