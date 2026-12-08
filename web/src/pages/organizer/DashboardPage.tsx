import { Link, useNavigate } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import { BarChart } from "@/components/charts";
import {
  Button,
  EmptyState,
  PageHeader,
  ProgressBar,
  StatusPill,
} from "@/components/ui";
import { eventStatus } from "@/domain";
import {
  dateTime,
  shortDate,
  Metrics,
  QueryState,
  useLifecycleRefresh,
} from "./shared";
export default function DashboardPage() {
  const navigate = useNavigate();
  const query = useQuery(async () => {
    const user = await store.getSession();
    if (!user?.roles.includes("organizer"))
      throw new Error("Մուտք գործեք որպես կազմակերպիչ");
    const [current, past, stats, txs] = await Promise.all([
      store.listEvents({ organizerId: user.id }),
      store.listEvents({ organizerId: user.id, status: "past" }),
      store.organizerStats(),
      store.txLog(),
    ]);
    const events = [...current, ...past];
    const rows = await Promise.all(
      events.map(async (event) => ({
        event,
        stats: await store.organizerStats(event.id),
      })),
    );
    return { stats, txs, rows };
  });
  useLifecycleRefresh(
    query.data?.rows.map((r) => r.event) || [],
    query.refresh,
  );
  const header = (
    <PageHeader
      title="Իմ միջոցառումները"
      action={
        <Button
          variant="primary"
          onClick={() => navigate("/organizer/events/new")}
        >
          Նոր միջոցառում
        </Button>
      }
    />
  );
  if (!query.data || query.error)
    return (
      <div className="org-page org-dashboard">
        {header}
        <QueryState {...query} />
      </div>
    );
  const { stats, txs, rows } = query.data;
  const days = Array.from({ length: 14 }, (_, i) => {
    const day = 86400000,
      offset = 4 * 3600000;
    return (
      Math.floor((Date.now() + offset) / day) * day - offset - (13 - i) * day
    );
  });
  const ids = new Set(
    rows.filter((r) => !r.event.cancelled).map((r) => r.event.id),
  );
  const values = days.map((d) =>
    txs
      .filter(
        (t) =>
          t.kind === "Mint" &&
          t.status === "Success" &&
          ids.has(t.eventId || "") &&
          t.createdAt >= d &&
          t.createdAt < d + 86400000,
      )
      .reduce((n, t) => n + t.ticketIds.length, 0),
  );
  return (
    <div className="org-page org-dashboard">
      {header}
      <Metrics stats={stats} />
      <div className="org-stack">
        <section>
          <h2>Վերջին 14 օրվա վաճառքը</h2>
          <BarChart
            label={`Վերջին 14 օր՝ ${values.reduce((a, b) => a + b, 0)} տոմս`}
            options={{
              labels: days.map(shortDate),
              values,
              tickFormat: (n: number) => (Number.isInteger(n) ? String(n) : ""),
              height: 180,
              xAt: [0, 4, 9, 13],
            }}
          />
          {values.every((v) => v === 0) && (
            <p className="org-caption">Այս օրերին վաճառք չի եղել։</p>
          )}
        </section>
        <section>
          <h2>Միջոցառումներ · {rows.length}</h2>
          {!rows.length ? (
            <EmptyState title="Դեռ միջոցառումներ չկան։" />
          ) : (
            <div className="org-ledger">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Միջոցառում</th>
                    <th scope="col">Վայր</th>
                    <th scope="col">Ամսաթիվ</th>
                    <th scope="col">Վաճառք</th>
                    <th scope="col">Կարգավիճակ</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ event: e, stats: s }) => (
                    <tr key={e.id}>
                      <th scope="row">
                        <Link to={`/organizer/events/${e.id}`}>{e.title}</Link>
                      </th>
                      <td>
                        {e.venue}
                        <small>{e.city}</small>
                      </td>
                      <td>{dateTime(e.startsAt)}</td>
                      <td>
                        <span>
                          {s.sold} / {s.capacity}
                        </span>
                        <ProgressBar
                          label={`Վաճառված՝ ${s.sold} / ${s.capacity}`}
                          value={s.sold}
                          max={s.capacity}
                        />
                      </td>
                      <td>
                        <StatusPill tone={e.cancelled ? "negative" : "neutral"}>
                          {eventStatus(e, Date.now())}
                        </StatusPill>
                        {!e.cancelled && e.salesStart > Date.now() && (
                          <small>
                            Վաճառքի մեկնարկ՝ {dateTime(e.salesStart)}
                          </small>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
