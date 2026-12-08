import { ArrowRight } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import type { Tx } from "@/store/types";
import { moneyVisibility } from "@/domain";
import { LineChart } from "@/components/charts";
import {
  Button,
  Dialog,
  EmptyState,
  Field,
  List,
  ListRow,
  PageHeader,
  Price,
  Select,
  StatusPill,
} from "@/components/ui";
import { QueryState, dateTime, money } from "./shared";
const kinds: Record<Tx["kind"], string> = {
  Mint: "Առաջնային վաճառք",
  Resale: "Վերավաճառք",
  List: "Վաճառքի հանում",
  Delist: "Վաճառքից հանում",
  Burn: "Մուտք",
  Refund: "Վերադարձ",
  Payout: "Վճարում",
  TopUp: "Համալրում",
};
const statuses = {
  Pending: "Ընթացքում է",
  Success: "Հաստատված է",
  Fail: "Ձախողված է",
};
const day = (n: number) => new Date(n + 4 * 3600000).toISOString().slice(0, 10);
export default function DashboardPage() {
  const [period, setPeriod] = useState("30"),
    [status, setStatus] = useState<Tx["status"] | "">(""),
    [kind, setKind] = useState<Tx["kind"] | "">(""),
    [selected, setSelected] = useState<string>();
  const legendId = "r08-legend-" + useId().replace(/:/g, "");
  const query = useQuery(async () => {
    const today =
      Math.floor((Date.now() + 4 * 3600000) / 86400000) * 86400000 -
      4 * 3600000;
    const range =
      period === "all"
        ? {}
        : {
            from: today - (Number(period) - 1) * 86400000,
            to: today + 86400000 - 1,
          };
    const [revenue, transactions, users, applications, upcoming, past] =
      await Promise.all([
        store.platformRevenue(range),
        store.txLog(range),
        store.listUsers(),
        store.listKycApplications(),
        store.listEvents(),
        store.listEvents({ status: "past" }),
      ]);
    return {
      revenue,
      transactions,
      users,
      applications,
      events: [...upcoming, ...past],
      range,
    };
  }, [period]);
  const pending = query.data?.transactions.some((t) => t.status === "Pending");
  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(query.refresh, 2000);
    return () => window.clearInterval(timer);
  }, [pending, query.refresh]);
  const data = query.data,
    revenue = data?.revenue;
  const transactions = (data?.transactions || [])
    .filter(
      (t) => (!status || t.status === status) && (!kind || t.kind === kind),
    )
    .sort((a, b) => b.createdAt - a.createdAt);
  const tx = data?.transactions.find((t) => t.id === selected);
  const queue = data?.applications.filter((k) => k.status === "pending") || [];
  const buckets = new Map<
    string,
    { primary: number; resale: number; fees: number }
  >();
  if (data) {
    const first =
      data.range.from ??
      Math.min(
        Date.now(),
        ...data.revenue.transactions.map((t) => t.createdAt),
      );
    const monthly = (Date.now() - first) / 86400000 > 90;
    const start = new Date(day(first) + "T00:00:00Z");
    if (monthly) start.setUTCDate(1);
    const end = new Date(day(Date.now()) + "T23:59:59Z");
    while (start <= end) {
      buckets.set(start.toISOString().slice(0, monthly ? 7 : 10), {
        primary: 0,
        resale: 0,
        fees: 0,
      });
      if (monthly) start.setUTCMonth(start.getUTCMonth() + 1);
      else start.setUTCDate(start.getUTCDate() + 1);
    }
    for (const t of revenue?.transactions || []) {
      const b = buckets.get(day(t.createdAt).slice(0, monthly ? 7 : 10));
      if (b) {
        b[t.kind === "Mint" ? "primary" : "resale"] += t.quote?.platform || 0;
        b.fees += t.quote?.fee || 0;
      }
    }
  }
  const viewer = moneyVisibility("admin");
  const amount = (t: Tx) => t.amount;
  const person = (t: Tx) =>
    data?.users.find((u) => u.id === t.userId)?.name || t.userId;
  const event = (t: Tx) =>
    data?.events.find((e) => e.id === t.eventId)?.title || t.eventId || "—";
  const state = (t: Tx) => (
    <StatusPill
      tone={
        t.status === "Success"
          ? "positive"
          : t.status === "Fail"
            ? "negative"
            : "warning"
      }
    >
      {statuses[t.status]}
    </StatusPill>
  );
  return (
    <div className="r08 r08-finance">
      <PageHeader title="Հարթակի եկամուտներ" />
      <div className="r08-toolbar">
        <Field label="Ժամանակահատված · Երևան">
          <Select value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="1">Այսօր</option>
            <option value="7">Վերջին 7 օրը</option>
            <option value="30">Վերջին 30 օրը</option>
            <option value="all">Ամբողջը</option>
          </Select>
        </Field>
        <Button variant="ghost" onClick={query.refresh}>
          Թարմացնել
        </Button>
      </div>
      <QueryState {...query} retry={query.refresh} />
      {data && !query.error && (
        <>
          <section className="r08-overview" aria-label="Եկամուտների ամփոփում">
            <div className="r08-summary">
              <div>
                <p className="r08-muted">Ընդհանուր եկամուտ</p>
                <p className="r08-total">
                  <Price amount={revenue?.total || 0} />
                </p>
              </div>
              {viewer.platformFees && (
                <>
                  <div>
                    <p className="r08-muted">Առաջնային վաճառք · 10 %</p>
                    <p className="r08-total">{money(revenue?.primary || 0)}</p>
                  </div>
                  <div>
                    <p className="r08-muted">Վերավաճառք · 7 %</p>
                    <p className="r08-total">{money(revenue?.resale || 0)}</p>
                  </div>
                  <div>
                    <p className="r08-muted">Սպասարկման վճար</p>
                    <p className="r08-total">{money(revenue?.fees || 0)}</p>
                  </div>
                </>
              )}
            </div>
            <div className="r08-chart">
              <h2>Եկամուտների ընթացքը</h2>
              <div id={legendId} />
              <LineChart
                label="Հարթակի եկամուտները՝ ըստ աղբյուրի, դրամ"
                options={{
                  legend: "#" + legendId,
                  labels: [...buckets.keys()].map((key) =>
                    key.length === 7 ? key : key.slice(5).replace("-", "/"),
                  ),
                  height: 190,
                  fill: false,
                  format: (value) =>
                    new Intl.NumberFormat("hy-AM", {
                      maximumFractionDigits: 2,
                    }).format(value) + " ֏",
                  series: [
                    {
                      name: "Առաջնային",
                      values: [...buckets.values()].map((b) => b.primary),
                      colour: "var(--chart-1)",
                    },
                    {
                      name: "Վերավաճառք",
                      values: [...buckets.values()].map((b) => b.resale),
                      colour: "var(--chart-2)",
                      dash: true,
                    },
                    {
                      name: "Սպասարկում",
                      values: [...buckets.values()].map((b) => b.fees),
                      colour: "var(--text)",
                    },
                  ],
                }}
              />
              {!revenue?.transactions.length && (
                <p className="r08-muted">Այս ժամանակահատվածում եկամուտ չկա։</p>
              )}
            </div>
          </section>
          <div className="r08-context">
            <Link to="/admin/kyc">
              Սպասող հայտեր՝ {queue.length}{" "}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/admin/users">
              {data.users.length} օգտատեր ·{" "}
              {data.users.filter((u) => u.roles.includes("organizer")).length}{" "}
              կազմակերպիչ <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <span>{data.events.length} միջոցառում</span>
          </div>
          <section aria-labelledby="journal-title">
            <div className="r08-section-heading">
              <h2 id="journal-title">Գործարքների մատյան</h2>
              <span className="r08-muted">{transactions.length} գործարք</span>
            </div>
            <div className="r08-toolbar">
              <Field label="Կարգավիճակ">
                <Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as typeof status)}
                >
                  <option value="">Բոլորը</option>
                  {Object.entries(statuses).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Տեսակ">
                <Select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as typeof kind)}
                >
                  <option value="">Բոլորը</option>
                  {Object.entries(kinds).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </Select>
              </Field>
              {(kind || status) && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setKind("");
                    setStatus("");
                  }}
                >
                  Մաքրել ֆիլտրերը
                </Button>
              )}
            </div>
            <div className="r08-desktop">
              <table className="r08-table">
                <thead>
                  <tr>
                    <th>Գործարք / ժամ</th>
                    <th>Մասնակից / միջոցառում</th>
                    <th>Կարգավիճակ</th>
                    <th className="r08-number">Գումար</th>
                    <th>
                      <span className="r08-muted">Տվյալներ</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => (
                    <tr key={t.id}>
                      <td>
                        {kinds[t.kind]}
                        <small>{dateTime(t.createdAt)}</small>
                      </td>
                      <td>
                        {person(t)}
                        <small>{event(t)}</small>
                      </td>
                      <td>{state(t)}</td>
                      <td className="r08-number">
                        <Price amount={amount(t)} />
                      </td>
                      <td>
                        <Button
                          variant="ghost"
                          aria-label={"Դիտել " + t.id + " գործարքը"}
                          onClick={() => setSelected(t.id)}
                        >
                          Դիտել
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="r08-mobile">
              <List>
                {transactions.map((t) => (
                  <ListRow key={t.id} trailing={<Price amount={amount(t)} />}>
                    <Button variant="ghost" onClick={() => setSelected(t.id)}>
                      {kinds[t.kind]}
                    </Button>
                    <small>
                      {person(t)} · {dateTime(t.createdAt)}
                    </small>
                    {state(t)}
                  </ListRow>
                ))}
              </List>
            </div>
            {!transactions.length && (
              <EmptyState
                title="Ընտրված ֆիլտրերով գործարքներ չկան։"
                action={
                  kind || status ? (
                    <Button
                      onClick={() => {
                        setKind("");
                        setStatus("");
                      }}
                    >
                      Մաքրել ֆիլտրերը
                    </Button>
                  ) : undefined
                }
              />
            )}
          </section>
        </>
      )}
      <Dialog
        className="r08-transaction"
        open={!!tx}
        onClose={() => setSelected(undefined)}
        title="Գործարքի տվյալներ"
      >
        <div className="r08-transaction-body">
          {tx && (
            <>
              <p>
                {kinds[tx.kind]} · {state(tx)}
              </p>
              <dl className="r08-facts">
                <div>
                  <dt>Գործարք</dt>
                  <dd>{tx.id}</dd>
                </div>
                <div>
                  <dt>Ժամ</dt>
                  <dd>{dateTime(tx.createdAt)}</dd>
                </div>
                <div>
                  <dt>Մասնակից</dt>
                  <dd>{person(tx)}</dd>
                </div>
                <div>
                  <dt>Միջոցառում</dt>
                  <dd>{event(tx)}</dd>
                </div>
                <div>
                  <dt>Գումար</dt>
                  <dd>
                    <Price amount={amount(tx)} />
                  </dd>
                </div>
                <div>
                  <dt>Ստորագրություն</dt>
                  <dd>{tx.signature || "—"}</dd>
                </div>
              </dl>
              {tx.error && <p role="alert">{tx.error}</p>}
            </>
          )}
        </div>
      </Dialog>
    </div>
  );
}
