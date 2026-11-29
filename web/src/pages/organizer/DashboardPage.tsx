import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import { BarChart } from "@/components/charts";
import { amd, dateTime, shortDate, Metrics, QueryState } from "./shared";
export default function DashboardPage() {
  const query = useQuery(async () => {
    const user = await store.getSession();
    if (!user) throw new Error("Մուտք գործեք");
    const [events, stats, txs] = await Promise.all([
      store.listEvents({ organizerId: user.id }),
      store.organizerStats(),
      store.txLog(),
    ]);
    const rows = await Promise.all(
      events.map(async (event) => ({
        event,
        stats: await store.organizerStats(event.id),
      })),
    );
    return { events, stats, txs, rows };
  });
  if (!query.data || query.error) return <QueryState {...query} />;
  const { events, stats, txs, rows } = query.data;
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - 13 + i);
    return d;
  });
  const cancelled = events.filter((e) => e.cancelled).map((e) => e.id);
  const values = days.map((d) => {
    const end = new Date(d);
    end.setDate(end.getDate() + 1);
    return txs
      .filter(
        (t) =>
          t.kind === "Mint" &&
          t.status === "Success" &&
          t.createdAt >= +d &&
          t.createdAt < +end &&
          !cancelled.includes(t.eventId || ""),
      )
      .reduce((n, t) => n + t.ticketIds.length, 0);
  });
  return (
    <>
      <div className="title-row">
        <div>
          <h1>Իմ միջոցառումները</h1>
          <p className="sub">Վաճառք, անվանական եկամուտ և սպասվող վճարումներ</p>
        </div>
        <Link className="btn primary" to="/organizer/events/new">
          Նոր միջոցառում
        </Link>
      </div>
      <Metrics stats={stats} revenue={stats.revenue} />
      <div className="org-grid">
        <section className="panel span-12">
          <header>
            <h2>Վաճառք ըստ օրերի</h2>
            <span className="meta">
              Վերջին 14 օր · տոմսեր, առանց չեղարկվածների
            </span>
          </header>
          <BarChart
            options={{
              labels: days.map((d) => shortDate(+d)),
              values,
              height: 220,
            }}
          />
          {values.every((v) => v === 0) && (
            <p className="faint">Այս օրերին վաճառք չի եղել։</p>
          )}
        </section>
        <section className="panel span-12">
          <header>
            <h2>Միջոցառումներ · {events.length}</h2>
          </header>
          {!rows.length ? (
            <p className="notice">
              Դեռ միջոցառումներ չկան։ Ստեղծեք ձեր առաջին միջոցառումը։
            </p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>Միջոցառում</th>
                    <th>Սկիզբ</th>
                    <th className="n">Վաճառված / տեղեր</th>
                    <th className="n">Անվանական եկամուտ</th>
                    <th>Վիճակ</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ event: e, stats: s }) => (
                    <tr key={e.id}>
                      <td>
                        <Link to={`/organizer/events/${e.id}`}>{e.title}</Link>
                        <span className="sub">
                          {e.city} · {e.venue}
                        </span>
                      </td>
                      <td>{dateTime(e.startsAt)}</td>
                      <td className="n">
                        {s.sold} / {s.capacity}
                      </td>
                      <td className="n">{amd(s.revenue)}</td>
                      <td>
                        {e.cancelled
                          ? "Չեղարկված"
                          : e.endsAt <= Date.now()
                            ? "Անցած"
                            : e.salesStart > Date.now()
                              ? "Վաճառքը կսկսվի " + dateTime(e.salesStart)
                              : "Վաճառքը բաց է"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
