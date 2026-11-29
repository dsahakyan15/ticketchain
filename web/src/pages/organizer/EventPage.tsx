import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import EventForm from "./EventForm";
import { amd, dateTime, errorText, Metrics, QueryState } from "./shared";
export default function EventPage() {
  const { id = "" } = useParams();
  const query = useQuery(async () => {
    const event = await store.getEvent(id);
    const [stats, seats, promos, controllers, txs] = await Promise.all([
      store.organizerStats(id),
      store.getSeatMap(id),
      store.listPromos(id),
      store.listEventControllers(id),
      store.txLog({ eventId: id }),
    ]);
    return { event, stats, seats, promos, controllers, txs };
  }, [id]);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [code, setCode] = useState(""),
    [pct, setPct] = useState(10),
    [limit, setLimit] = useState(10),
    [email, setEmail] = useState("");
  const action = async (fn: () => Promise<unknown>, success: string) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
      setMessage(success);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  if (!query.data || query.error || query.data.event.id !== id)
    return <QueryState {...query} />;
  const { event, stats, seats, promos, controllers, txs } = query.data;
  const refunds = txs.filter(
    (t) => t.kind === "Refund" && t.status === "Success",
  );
  const refundTotal = refunds.reduce((n, t) => n + t.amount, 0);
  return (
    <>
      <Link className="back" to="/organizer">
        ← Վահանակ
      </Link>
      <div className="title-row">
        <div>
          <h1>{event.title}</h1>
          <p className="sub">
            {dateTime(event.startsAt)} · {event.city} · {event.venue}
          </p>
        </div>
        <Link className="btn" to={`/events/${id}`}>
          Դիտել կատալոգում
        </Link>
      </div>
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
      {event.cancelled && (
        <p className="notice" role="status">
          Չեղարկված · Վերադարձված է {amd(refundTotal)} · {refunds.length}{" "}
          վերադարձ։ Տոմսերն անվավեր են։
        </p>
      )}
      <Metrics stats={stats} revenue={stats.revenue} />
      <div className="org-grid">
        <section className="panel span-12">
          <header>
            <h2>
              Վաճառք ըստ{" "}
              {event.kind === "seated" ? "գոտիների" : "կատեգորիաների"}
            </h2>
          </header>
          <div className="rows">
            {event.groups.map((g) => {
              const sold = seats.filter(
                (s) => s.groupId === g.id && s.status === "sold",
              ).length;
              return (
                <div className="row zone-fill" key={g.id}>
                  <div style={{ flex: 1 }}>
                    <div className="fill-label">
                      <span>
                        {g.name} · {amd(g.price)}
                      </span>
                      <span>
                        {sold} / {g.supply}
                      </span>
                    </div>
                    <div className="fill">
                      <i style={{ width: `${(sold / g.supply) * 100}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        <section className="panel span-7">
          <header>
            <h2>Պրոմոկոդեր</h2>
          </header>
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Կոդ</th>
                  <th className="n">Զեղչ</th>
                  <th className="n">Օգտագործված / լիմիտ</th>
                </tr>
              </thead>
              <tbody>
                {promos.map((p) => (
                  <tr key={p.id}>
                    <td>{p.code}</td>
                    <td className="n">{Math.round(p.pct * 100)} %</td>
                    <td className="n">
                      {p.used} / {p.limit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!promos.length && <p className="faint">Պրոմոկոդեր չկան։</p>}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void action(async () => {
                await store.createPromo(id, {
                  code: code.trim(),
                  pct: pct / 100,
                  limit,
                });
                setCode("");
              }, "Պրոմոկոդն ավելացված է");
            }}
          >
            <fieldset
              disabled={busy || event.cancelled}
              style={{ border: 0, padding: 0, minWidth: 0 }}
            >
              <div className="form-grid">
                <label className="field wide">
                  Կոդ
                  <input
                    className="input"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </label>
                <label className="field">
                  Զեղչ, %
                  <input
                    className="input"
                    type="number"
                    required
                    min={1}
                    max={90}
                    value={pct}
                    onChange={(e) => setPct(+e.target.value)}
                  />
                </label>
                <label className="field">
                  Օգտագործման լիմիտ
                  <input
                    className="input"
                    type="number"
                    required
                    min={1}
                    step={1}
                    value={limit}
                    onChange={(e) => setLimit(+e.target.value)}
                  />
                </label>
                <button className="btn" type="submit">
                  Ավելացնել պրոմոկոդ
                </button>
              </div>
            </fieldset>
          </form>
        </section>
        <section className="panel span-5">
          <header>
            <h2>Հսկիչներ</h2>
          </header>
          <div className="rows">
            {controllers.map((c) => (
              <div className="row" key={c.email}>
                <div style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                  {c.name}
                  <span className="sub">{c.email}</span>
                </div>
                <button
                  className="btn"
                  disabled={busy || event.cancelled}
                  onClick={() =>
                    void action(
                      () => store.unassignController(id, c.email),
                      "Հսկիչն անջատված է",
                    )
                  }
                >
                  Անջատել
                </button>
              </div>
            ))}
          </div>
          {!controllers.length && <p className="faint">Կցված հսկիչներ չկան։</p>}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void action(async () => {
                await store.assignController(id, email.trim());
                setEmail("");
              }, "Հսկիչը կցված է");
            }}
          >
            <label className="field">
              Հսկիչի էլ. փոստ
              <input
                className="input"
                type="email"
                required
                disabled={busy || event.cancelled}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <p className="hint">Հաշիվն արդեն պետք է ունենա Հսկիչի դեր։</p>
            <button className="btn" disabled={busy || event.cancelled}>
              Կցել հսկիչին
            </button>
          </form>
        </section>
      </div>
      <section style={{ marginTop: 24 }}>
        <div className="title-row">
          <h2>Խմբագրել միջոցառումը</h2>
        </div>
        <EventForm
          key={id}
          event={event}
          onSave={async (draft) => {
            await store.updateEvent(
              id,
              event.firstSale
                ? {
                    title: draft.title,
                    description: draft.description,
                    tone: draft.tone,
                  }
                : draft,
            );
            setMessage("Փոփոխությունները պահպանված են");
          }}
        />
      </section>
      <section className="panel" style={{ marginTop: 24 }}>
        <header>
          <h2>Չեղարկել միջոցառումը</h2>
        </header>
        {event.cancelled ? (
          <p>Վերադարձված է {amd(refundTotal)}։</p>
        ) : event.startsAt <= Date.now() ? (
          <p>Մեկնարկից հետո միջոցառումը չեղարկել հնարավոր չէ։</p>
        ) : (
          <>
            <p>
              Յուրաքանչյուր ընթացիկ սեփականատիրոջ կվերադարձվի իր վճարած գումարը։
              Ամրագրումներն ու վերավաճառքի հայտարարությունները կփակվեն։
            </p>
            {confirmCancel ? (
              <div role="group" aria-label="Չեղարկման հաստատում">
                <p>
                  Հաստատո՞ւմ եք «{event.title}» միջոցառման չեղարկումը։ Այս
                  գործողությունն անշրջելի է։
                </p>
                <div className="actions">
                  <button
                    className="btn"
                    disabled={busy}
                    onClick={() =>
                      void action(async () => {
                        await store.cancelEvent(id);
                        setConfirmCancel(false);
                      }, "Միջոցառումը չեղարկված է, գումարները վերադարձված են")
                    }
                  >
                    Հաստատել չեղարկումը
                  </button>
                  <button
                    className="btn"
                    disabled={busy}
                    onClick={() => setConfirmCancel(false)}
                  >
                    Հետ գնալ
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="btn"
                disabled={busy}
                onClick={() => setConfirmCancel(true)}
              >
                Չեղարկել միջոցառումը
              </button>
            )}
          </>
        )}
      </section>
    </>
  );
}
