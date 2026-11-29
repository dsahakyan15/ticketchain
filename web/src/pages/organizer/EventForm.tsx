import { useState, type FormEvent } from "react";
import type { Event, EventDraft, Zone } from "@/store/types";
import { breakdown } from "@/domain";
import { amd, errorText } from "./shared";
const localDate = (n: number) =>
  Number.isFinite(n)
    ? new Date(n - new Date(n).getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16)
    : "";
const newGroup = (): Zone => ({
  id: crypto.randomUUID(),
  name: "Ընդհանուր",
  rows: 5,
  seats: 10,
  supply: 50,
  price: 5000,
  resaleMin: 1100,
});
const defaults = (): EventDraft => ({
  title: "",
  type: "Համերգ",
  city: "Երևան",
  venue: "",
  kind: "seated",
  startsAt: Date.now() + 3600000,
  endsAt: Date.now() + 10800000,
  salesStart: Date.now(),
  tone: "#c6f24e",
  description: "",
  limit: 4,
  souvenirDiscount: 0.15,
  groups: [newGroup()],
});
export default function EventForm({
  event,
  onSave,
}: {
  event?: Event;
  onSave: (draft: EventDraft) => Promise<void>;
}) {
  const [draft, setDraft] = useState<EventDraft>(() =>
    event
      ? {
          title: event.title,
          type: event.type,
          city: event.city,
          venue: event.venue,
          kind: event.kind,
          startsAt: event.startsAt,
          endsAt: event.endsAt,
          salesStart: event.salesStart,
          tone: event.tone,
          description: event.description,
          limit: event.limit,
          souvenirDiscount: event.souvenirDiscount,
          groups: event.groups.map((g) => ({ ...g })),
        }
      : defaults(),
  );
  const [nowSales, setNowSales] = useState(!event);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const locked = !!event?.firstSale,
    inactive = !!event?.cancelled;
  const set = <K extends keyof EventDraft>(key: K, value: EventDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  const group = (id: string, patch: Partial<Zone>) =>
    setDraft((d) => ({
      ...d,
      groups: d.groups.map((g) => {
        if (g.id !== id) return g;
        const next = { ...g, ...patch };
        if (d.kind === "seated")
          next.supply = (next.rows || 0) * (next.seats || 0);
        return next;
      }),
    }));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const d = {
      ...draft,
      title: draft.title.trim(),
      venue: draft.venue.trim(),
      city: draft.city.trim(),
      type: draft.type.trim(),
      salesStart: nowSales ? Date.now() : draft.salesStart,
    };
    if (
      !locked &&
      ((!event && d.startsAt <= Date.now()) ||
        !Number.isFinite(d.startsAt) ||
        !Number.isFinite(d.endsAt) ||
        !Number.isFinite(d.salesStart) ||
        d.endsAt <= d.startsAt ||
        d.salesStart > d.startsAt)
    ) {
      setError(
        "Սկիզբը պետք է լինի ապագայում, ավարտը՝ սկզբից հետո, իսկ վաճառքի մեկնարկը՝ ոչ ուշ, քան սկիզբը։",
      );
      return;
    }
    setBusy(true);
    try {
      await onSave(d);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit}>
      {locked && (
        <p className="notice" id="edit-lock">
          Առաջին վաճառքից հետո կարող եք փոխել միայն անվանումը, նկարագրությունը և
          գույնը։ Մնացած դաշտերն արգելափակված են։
        </p>
      )}
      <div className="org-grid">
        <section className="panel span-8">
          <header>
            <h2>Տվյալներ</h2>
          </header>
          <fieldset
            disabled={busy || inactive}
            style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
          >
            <div className="form-grid">
              <label className="field wide">
                Անվանում
                <input
                  className="input"
                  required
                  value={draft.title}
                  onChange={(e) => set("title", e.target.value)}
                />
              </label>
              <label className="field wide">
                Նկարագրություն
                <textarea
                  className="input"
                  rows={4}
                  style={{ height: "auto", padding: 12 }}
                  value={draft.description}
                  onChange={(e) => set("description", e.target.value)}
                />
              </label>
              <label className="field">
                Գունային տոն
                <input
                  className="input"
                  type="color"
                  value={draft.tone}
                  onChange={(e) => set("tone", e.target.value)}
                />
              </label>
            </div>
            <fieldset
              disabled={locked}
              aria-describedby={locked ? "edit-lock" : undefined}
              style={{ border: 0, padding: 0, margin: "16px 0 0", minWidth: 0 }}
            >
              <div className="form-grid">
                <label className="field">
                  Միջոցառման տեսակ
                  <input
                    className="input"
                    required
                    value={draft.type}
                    onChange={(e) => set("type", e.target.value)}
                  />
                </label>
                <label className="field">
                  Քաղաք
                  <input
                    className="input"
                    required
                    value={draft.city}
                    onChange={(e) => set("city", e.target.value)}
                  />
                </label>
                <label className="field wide">
                  Վայր
                  <input
                    className="input"
                    required
                    value={draft.venue}
                    onChange={(e) => set("venue", e.target.value)}
                  />
                </label>
                <label className="field">
                  Սկիզբ
                  <input
                    className="input"
                    type="datetime-local"
                    required
                    value={localDate(draft.startsAt)}
                    onChange={(e) =>
                      set("startsAt", new Date(e.target.value).getTime())
                    }
                  />
                </label>
                <label className="field">
                  Ավարտ
                  <input
                    className="input"
                    type="datetime-local"
                    required
                    value={localDate(draft.endsAt)}
                    onChange={(e) =>
                      set("endsAt", new Date(e.target.value).getTime())
                    }
                  />
                </label>
                <div className="field wide">
                  <label>
                    <input
                      type="checkbox"
                      checked={nowSales}
                      onChange={(e) => setNowSales(e.target.checked)}
                    />{" "}
                    Վաճառքի մեկնարկ՝ հիմա
                  </label>
                  <label className="field">
                    Վաճառքի մեկնարկ
                    <input
                      className="input"
                      type="datetime-local"
                      required
                      disabled={nowSales}
                      value={localDate(draft.salesStart)}
                      onChange={(e) =>
                        set("salesStart", new Date(e.target.value).getTime())
                      }
                    />
                  </label>
                </div>
                <label className="field">
                  Տոմսերի լիմիտ
                  <input
                    className="input"
                    type="number"
                    min={1}
                    max={4}
                    step={1}
                    required
                    value={draft.limit}
                    onChange={(e) => set("limit", +e.target.value)}
                  />
                  <span className="hint">1–4 տոմս մեկ մասնակցի համար</span>
                </label>
                <label className="field">
                  Հուշանվերի զեղչ, %
                  <input
                    className="input"
                    type="number"
                    min={0}
                    max={90}
                    required
                    value={Math.round(draft.souvenirDiscount * 100)}
                    onChange={(e) =>
                      set("souvenirDiscount", +e.target.value / 100)
                    }
                  />
                </label>
                <label className="field wide">
                  Տեղերի տեսակ
                  <select
                    className="input"
                    value={draft.kind}
                    onChange={(e) => {
                      const kind = e.target.value as EventDraft["kind"];
                      setDraft((d) => ({
                        ...d,
                        kind,
                        groups: d.groups.map((g) => ({
                          ...g,
                          rows: g.rows || 5,
                          seats: g.seats || 10,
                          supply:
                            kind === "seated"
                              ? (g.rows || 5) * (g.seats || 10)
                              : g.supply,
                        })),
                      }));
                    }}
                  >
                    <option value="seated">Դահլիճի սխեմա</option>
                    <option value="ga">GA կատեգորիաներ</option>
                  </select>
                </label>
                <div className="field wide">
                  <h2>
                    {draft.kind === "seated" ? "Գոտիներ" : "Կատեգորիաներ"}
                  </h2>
                  {draft.groups.map((g, i) => (
                    <fieldset
                      key={g.id}
                      className="panel"
                      style={{ minWidth: 0 }}
                    >
                      <legend>
                        {draft.kind === "seated" ? "Գոտի" : "Կատեգորիա"} {i + 1}
                      </legend>
                      <div className="form-grid">
                        <label className="field wide">
                          Անվանում
                          <input
                            className="input"
                            required
                            value={g.name}
                            onChange={(e) =>
                              group(g.id, { name: e.target.value })
                            }
                          />
                        </label>
                        {draft.kind === "seated" ? (
                          <>
                            <label className="field">
                              Շարքեր
                              <input
                                className="input"
                                type="number"
                                required
                                min={1}
                                step={1}
                                value={g.rows}
                                onChange={(e) =>
                                  group(g.id, { rows: +e.target.value })
                                }
                              />
                            </label>
                            <label className="field">
                              Տեղեր շարքում
                              <input
                                className="input"
                                type="number"
                                required
                                min={1}
                                step={1}
                                value={g.seats}
                                onChange={(e) =>
                                  group(g.id, { seats: +e.target.value })
                                }
                              />
                            </label>
                          </>
                        ) : (
                          <label className="field">
                            Քանակ
                            <input
                              className="input"
                              type="number"
                              required
                              min={1}
                              step={1}
                              value={g.supply}
                              onChange={(e) =>
                                group(g.id, { supply: +e.target.value })
                              }
                            />
                          </label>
                        )}
                        <label className="field">
                          Վերջնական գին, ֏
                          <input
                            className="input"
                            type="number"
                            required
                            min={1100}
                            step={1}
                            value={g.price}
                            onChange={(e) =>
                              group(g.id, { price: +e.target.value })
                            }
                          />
                        </label>
                        <label className="field">
                          Վերավաճառքի նվազագույն գին, ֏
                          <input
                            className="input"
                            type="number"
                            required
                            min={1100}
                            max={g.price + 10000}
                            step={1}
                            value={g.resaleMin}
                            onChange={(e) =>
                              group(g.id, { resaleMin: +e.target.value })
                            }
                          />
                        </label>
                        <button
                          type="button"
                          className="btn"
                          disabled={draft.groups.length === 1}
                          onClick={() =>
                            set(
                              "groups",
                              draft.groups.filter((z) => z.id !== g.id),
                            )
                          }
                        >
                          Հեռացնել {g.name}
                        </button>
                      </div>
                    </fieldset>
                  ))}
                  <button
                    type="button"
                    className="btn"
                    onClick={() => set("groups", [...draft.groups, newGroup()])}
                  >
                    Ավելացնել {draft.kind === "seated" ? "գոտի" : "կատեգորիա"}
                  </button>
                  <p className="hint">
                    Վերավաճառքի նվազագույնը՝ 1 100 ֏, առավելագույնը՝ վերջնական
                    գին + 10 000 ֏։
                  </p>
                </div>
              </div>
            </fieldset>
          </fieldset>
        </section>
        <aside className="panel-stack span-4" aria-live="polite">
          {draft.groups.map((g) => {
            const b = breakdown(g.price);
            return (
              <section className="panel" key={g.id}>
                <header>
                  <h2>Գնի հաշվարկ · {g.name}</h2>
                </header>
                <div className="calc-lines">
                  <div>
                    <span>Անվանական գին</span>
                    <span>{amd(b.face)}</span>
                  </div>
                  <div>
                    <span>Հարթակի 10 %</span>
                    <span>{amd(b.platform)}</span>
                  </div>
                  <div>
                    <span>Սպասարկում և կլորացում</span>
                    <span>{amd(b.fee)}</span>
                  </div>
                  <div className="total">
                    <span>Մասնակիցը կվճարի</span>
                    <span>{amd(b.final)}</span>
                  </div>
                </div>
              </section>
            );
          })}
          <section className="panel">
            <header>
              <h2>Ընդամենը</h2>
            </header>
            <div className="calc-lines">
              <div>
                <span>Տեղեր</span>
                <span>{draft.groups.reduce((n, g) => n + g.supply, 0)}</span>
              </div>
              <div>
                <span>Առավելագույն անվանական եկամուտ</span>
                <span>
                  {amd(
                    draft.groups.reduce(
                      (n, g) => n + g.supply * breakdown(g.price).face,
                      0,
                    ),
                  )}
                </span>
              </div>
            </div>
          </section>
          {!event && (
            <p className="notice">
              Հրապարակելուց հետո միջոցառումն անմիջապես կհայտնվի կատալոգում։
            </p>
          )}
        </aside>
      </div>
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      <div className="actions" style={{ marginTop: 16 }}>
        <button
          type="submit"
          className="btn primary"
          disabled={busy || inactive}
        >
          {busy
            ? "Պահվում է…"
            : event
              ? "Պահել փոփոխությունները"
              : "Հրապարակել"}
        </button>
      </div>
    </form>
  );
}
