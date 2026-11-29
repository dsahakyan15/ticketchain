import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import type { Tx } from "@/store/types";
import { LineChart } from "@/components/charts";
import { AdminNav, QueryState, dateTime, money } from "./shared";

const kinds: Tx["kind"][] = [
  "Mint",
  "Resale",
  "List",
  "Delist",
  "Burn",
  "Refund",
  "Payout",
  "TopUp",
];
const statuses = {
  Pending: "Սպասում է",
  Success: "Հաջողված",
  Fail: "Ձախողված",
};
const day = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const initialFrom = () => {
  const d = new Date();
  d.setDate(d.getDate() - 13);
  return day(d);
};

export default function DashboardPage() {
  const legendId = "revenue-legend-" + useId().replace(/:/g, "");
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(() => day(new Date()));
  const [status, setStatus] = useState<Tx["status"] | "">("");
  const [kind, setKind] = useState<Tx["kind"] | "">("");
  const valid = !!from && !!to && from <= to;
  const query = useQuery(async () => {
    if (!valid) throw new Error("Ընտրեք վավեր ժամանակահատված։");
    const range = {
      from: new Date(from + "T00:00:00").getTime(),
      to: new Date(to + "T23:59:59.999").getTime(),
    };
    const [revenue, transactions, users, applications, events] =
      await Promise.all([
        store.platformRevenue(range),
        store.txLog(range),
        store.listUsers(),
        store.listKycApplications(),
        store.listEvents(),
      ]);
    return { revenue, transactions, users, applications, events };
  }, [from, to, valid]);
  // Pending transactions settle lazily on Store reads; keep the journal live.
  const pending = query.data?.transactions.some((t) => t.status === "Pending");
  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(query.refresh, 2000);
    return () => window.clearInterval(timer);
  }, [pending, query.refresh]);
  const data = query.data;
  const transactions = (data?.transactions || [])
    .filter(
      (t) => (!status || t.status === status) && (!kind || t.kind === kind),
    )
    .sort((a, b) => b.createdAt - a.createdAt);
  const buckets = new Map<
    string,
    { primary: number; resale: number; fees: number }
  >();
  if (valid) {
    // Bound the chart to monthly bins for long date ranges.
    const monthly =
      (new Date(to).getTime() - new Date(from).getTime()) / 86400000 > 90;
    const cursor = new Date(from + "T00:00:00");
    if (monthly) cursor.setDate(1);
    const end = new Date(to + "T23:59:59");
    while (cursor <= end) {
      buckets.set(monthly ? day(cursor).slice(0, 7) : day(cursor), {
        primary: 0,
        resale: 0,
        fees: 0,
      });
      if (monthly) cursor.setMonth(cursor.getMonth() + 1);
      else cursor.setDate(cursor.getDate() + 1);
    }
    for (const t of data?.revenue.transactions || []) {
      const key = day(new Date(t.createdAt));
      const bucket = buckets.get(monthly ? key.slice(0, 7) : key);
      if (bucket) {
        bucket[t.kind === "Mint" ? "primary" : "resale"] +=
          t.quote?.platform || 0;
        bucket.fees += t.quote?.fee || 0;
      }
    }
  }
  const revenue = data?.revenue;
  const queue = data?.applications.filter((k) => k.status === "pending") || [];
  return (
    <>
      <div className="title-row">
        <div>
          <h1>Platform Admin CRM</h1>
          <p className="sub">
            Հարթակի եկամուտներ և գործարքներ ·{" "}
            <Link to="/admin/kyc">{queue.length} KYC հայտ սպասում է</Link>
          </p>
        </div>
      </div>
      <AdminNav />
      <div className="row" style={{ flexWrap: "wrap", marginBottom: 16 }}>
        <label className="field">
          Սկիզբ
          <input
            className="input"
            type="date"
            value={from}
            max={to}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label className="field">
          Ավարտ
          <input
            className="input"
            type="date"
            value={to}
            min={from}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <button className="btn" onClick={query.refresh}>
          Թարմացնել
        </button>
      </div>
      <QueryState {...query} retry={query.refresh} />
      <div className="panel-stack">
        <div className="kpis">
          {[
            ["Ընդհանուր եկամուտ", revenue?.total],
            ["Առաջնային վաճառքի 10 %", revenue?.primary],
            ["Վերավաճառքի 7 %", revenue?.resale],
            ["Սպասարկման վճար", revenue?.fees],
          ].map(([label, value]) => (
            <div className="kpi" key={label}>
              <div className="kpi-label">{label}</div>
              <div className="kpi-value num">
                {typeof value === "number" ? money(value) : "—"}
              </div>
            </div>
          ))}
        </div>
        <div className="admin-grid tc-admin-grid">
          <div className="panel-stack">
            <section className="panel">
              <header>
                <h2>Եկամուտ ըստ օրերի և աղբյուրների</h2>
                <span className="meta">Միայն հաջողված վաճառքներ · ֏</span>
              </header>
              <div id={legendId} />
              <LineChart
                label="Առաջնային վաճառքի, վերավաճառքի և սպասարկման եկամուտներ"
                options={{
                  legend: "#" + legendId,
                  labels: [...buckets.keys()],
                  height: 210,
                  format: money,
                  series: [
                    {
                      name: "Առաջնային 10 %",
                      values: [...buckets.values()].map((b) => b.primary),
                      colour: "var(--accent)",
                    },
                    {
                      name: "Վերավաճառք 7 %",
                      values: [...buckets.values()].map((b) => b.resale),
                      colour: "var(--muted)",
                      dash: true,
                    },
                    {
                      name: "Սպասարկման վճար",
                      values: [...buckets.values()].map((b) => b.fees),
                      colour: "var(--text)",
                    },
                  ],
                }}
              />
              {revenue?.transactions.length === 0 && (
                <p className="muted">Այս ժամանակահատվածում եկամուտ չկա։</p>
              )}
            </section>
            <section className="panel">
              <header style={{ flexWrap: "wrap" }}>
                <h2>Գործարքների մատյան · {transactions.length}</h2>
                <div className="row" style={{ flexWrap: "wrap" }}>
                  <select
                    className="input"
                    aria-label="Գործարքի կարգավիճակ"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as typeof status)}
                  >
                    <option value="">Բոլոր կարգավիճակները</option>
                    {Object.entries(statuses).map(([v, label]) => (
                      <option key={v} value={v}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <select
                    className="input"
                    aria-label="Գործարքի տեսակ"
                    value={kind}
                    onChange={(e) => setKind(e.target.value as typeof kind)}
                  >
                    <option value="">Բոլոր տեսակները</option>
                    {kinds.map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </div>
              </header>
              <div className="table-wrap tc-admin-table">
                <table>
                  <thead>
                    <tr>
                      <th>Ժամ</th>
                      <th>Տեսակ</th>
                      <th>Մասնակից / միջոցառում</th>
                      <th>Կարգավիճակ</th>
                      <th className="n">Գումար</th>
                      <th>Ստորագրություն</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((t) => (
                      <tr key={t.id}>
                        <td>{dateTime(t.createdAt)}</td>
                        <td>{t.kind}</td>
                        <td>
                          {data?.users.find((u) => u.id === t.userId)?.name ||
                            t.userId}
                          <span className="sub">
                            {data?.events.find((e) => e.id === t.eventId)
                              ?.title ||
                              t.eventId ||
                              "—"}
                          </span>
                          <span className="sub mono-id">{t.id}</span>
                        </td>
                        <td>
                          <span
                            className={
                              "pill " +
                              (t.status === "Success"
                                ? "pos"
                                : t.status === "Fail"
                                  ? "neg"
                                  : "warn")
                            }
                          >
                            {statuses[t.status]}
                          </span>
                          {t.error && <span className="sub">{t.error}</span>}
                        </td>
                        <td className="n">{money(t.amount)}</td>
                        <td>
                          <details>
                            <summary className="mono-id">
                              {t.signature.slice(0, 8)}…
                            </summary>
                            <span
                              className="mono-id"
                              style={{
                                whiteSpace: "normal",
                                overflowWrap: "anywhere",
                              }}
                            >
                              {t.signature}
                            </span>
                          </details>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!query.loading && !query.error && !transactions.length && (
                <p className="empty">Ընտրված ֆիլտրերով գործարքներ չկան։</p>
              )}
            </section>
          </div>
          <div className="panel-stack">
            <section className="panel">
              <header>
                <h2>KYC հայտեր</h2>
                <Link className="card-link" to="/admin/kyc">
                  Դիտել բոլորը
                </Link>
              </header>
              <div className="rows">
                {queue.slice(0, 4).map((k) => (
                  <div className="row" key={k.id}>
                    <span style={{ flex: 1 }}>
                      {k.organization}
                      <span className="sub faint">ՀՎՀՀ {k.taxId}</span>
                    </span>
                    <Link className="btn" to="/admin/kyc">
                      Դիտել
                    </Link>
                  </div>
                ))}
                {!queue.length && <p className="muted">Սպասող հայտեր չկան։</p>}
              </div>
            </section>
            <section className="panel">
              <header>
                <h2>Կազմակերպիչներ</h2>
                <Link className="card-link" to="/admin/users">
                  Դերեր
                </Link>
              </header>
              <div className="rows">
                {data?.users
                  .filter((u) => u.roles.includes("organizer"))
                  .map((u) => (
                    <div className="row" key={u.id}>
                      <span>
                        {u.name}
                        <span className="sub faint">
                          {
                            data.events.filter((e) => e.organizerId === u.id)
                              .length
                          }{" "}
                          միջոցառում
                        </span>
                      </span>
                    </div>
                  ))}
              </div>
            </section>
            <section className="panel">
              <header>
                <h2>Հարթակի տվյալներ</h2>
              </header>
              <div className="rows">
                <div className="row">
                  Մասնակիցներ՝ {data?.users.length ?? "—"}
                </div>
                <div className="row">
                  Միջոցառումներ՝ {data?.events.length ?? "—"}
                </div>
                <div className="row">
                  Հաջողված վաճառքներ՝ {revenue?.transactions.length ?? "—"}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
