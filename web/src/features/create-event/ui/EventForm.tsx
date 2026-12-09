import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Check } from "lucide-react";
import type { Event, EventDraft, Zone } from "@/store/types";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import { breakdown, moneyVisibility } from "@/domain";
import {
  Button,
  Card,
  Field,
  Input,
  Select,
  Price,
  StickyActionBar,
} from "@/components/ui";
import { EventArtwork } from "@/entities/event";
import { dateTime } from "@/shared/lib/yerevanDate";
import { MAX_EVENT_GROUPS, MAX_TRANSFER_RECIPIENT_TICKETS } from "@/entities/event/model/limits";
import { discardEventCover, saveEventCover } from "@/entities/event/model/coverStorage";
import { prepareEventCover } from "../model/prepareCover";
import { validateEventSteps } from "../model/validateEventSteps";
import EventCoverField from "./EventCoverField";
const localDate = (n: number) =>
  Number.isFinite(n)
    ? new Date(n + 4 * 3600000).toISOString().slice(0, 16)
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
  tone: getComputedStyle(document.documentElement)
    .getPropertyValue("--accent")
    .trim(),
  description: "",
  limit: MAX_TRANSFER_RECIPIENT_TICKETS,
  souvenirDiscount: 0.15,
  groups: [newGroup()],
});
const swatches = [
  "#dfc18b",
  "#a8c7b1",
  "#8fbac7",
  "#ca9d89",
  "#d3b46f",
  "#c9a4af",
  "#d6cdeb",
  "#a9bdb7",
];
const stages = ["Հիմնական", "Տեղեր", "Վաճառք", "Նախադիտում"];
const suggestedFields = ["type", "city", "venue"] as const;
const textLengths: Partial<Record<keyof EventDraft, number>> = {
  title: 180, venue: 180, city: 100, type: 100,
};
export default function EventForm({
  event,
  onSave,
}: {
  event?: Event;
  onSave: (draft: EventDraft) => Promise<void>;
}) {
  const catalogue = useQuery(() => store.listEvents());
  const [draft, setDraft] = useState<EventDraft>(() =>
    event
      ? {
          title: event.title,
          description: event.description,
          coverId: event.coverId,
          tone: event.tone,
          type: event.type,
          city: event.city,
          venue: event.venue,
          startsAt: event.startsAt,
          endsAt: event.endsAt,
          salesStart: event.salesStart,
          kind: event.kind,
          limit: event.limit,
          souvenirDiscount: event.souvenirDiscount,
          groups: event.groups.map((g) => ({ ...g })),
        }
      : defaults(),
  );
  const [step, setStep] = useState(0),
    [nowSales, setNowSales] = useState(!event),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [checked, setChecked] = useState(false);
  const [cover, setCover] = useState<{ id: string; image: Blob }>();
  const [coverLoading, setCoverLoading] = useState(false);
  const [coverError, setCoverError] = useState("");
  const activeHeading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  useEffect(() => {
    if (step === previousStep.current) return;
    previousStep.current = step;
    activeHeading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);
  const locked = !!event?.firstSale,
    inactive = !!event?.cancelled;
  const set = <K extends keyof EventDraft>(key: K, value: EventDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  async function selectCover(file: File) {
    setCoverLoading(true);
    setCoverError("");
    try {
      const image = await prepareEventCover(file);
      const id = crypto.randomUUID();
      setCover({ id, image });
      set("coverId", id);
    } catch (error) {
      setCoverError(
        error instanceof Error ? error.message : "Նկարը չի բացվել։",
      );
    } finally {
      setCoverLoading(false);
    }
  }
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
  const validation = { creating: !event, locked, nowSales };
  const invalid: Record<string, string> = checked
    ? Object.assign({}, ...validateEventSteps(draft, validation, Date.now()))
    : {};
  const visible = (n: number) => !!event || step === n;
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (coverLoading || busy) return;
    setChecked(true);
    setError("");
    const now = Date.now();
    const errors = validateEventSteps(draft, validation, now);
    const invalidStep = errors.findIndex((fields, index) =>
      (event || step === 3 || index === step) && Object.keys(fields).length > 0,
    );
    if (invalidStep >= 0) {
      const form = e.currentTarget;
      if (!event) setStep(invalidStep);
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    if (!event && step < 3) {
      setStep(step + 1);
      setChecked(false);
      return;
    }
    setBusy(true);
    let savedCover: string | undefined;
    try {
      if (cover && !locked && cover.id !== event?.coverId) {
        await saveEventCover(cover.id, cover.image);
        savedCover = cover.id;
      }
      await onSave({
        ...draft,
        title: draft.title.trim(),
        city: draft.city.trim(),
        venue: draft.venue.trim(),
        type: draft.type.trim(),
        salesStart: nowSales ? now : draft.salesStart,
      });
      if (event) setCover(undefined);
    } catch (err) {
      let message = err instanceof Error ? err.message : "Գործողությունը չհաջողվեց։";
      if (err instanceof DOMException && err.name === "QuotaExceededError") {
        message = "Դիտարկիչի պահոցը լիքն է։ Ազատեք տարածք և կրկին փորձեք։";
      }
      // A rejected local write has no event referencing the new image. A shared
      // endpoint can commit before its response reaches the browser.
      if (savedCover && import.meta.env.MODE === "demo") {
        try {
          await discardEventCover(savedCover);
        } catch {
          message += " Չհաջողվեց մաքրել չօգտագործված շապիկը։";
        }
      }
      setError(message);
    } finally {
      setBusy(false);
    }
  };
  const field = (
    key: keyof EventDraft,
    label: string,
    type = "text",
    disabled = false,
  ) => (
    <Field
      label={label}
      hint={
        key === "limit"
          ? "1–" + MAX_TRANSFER_RECIPIENT_TICKETS + " տոմս"
          : undefined
      }
      error={checked ? invalid[key] : undefined}
    >
      <Input
        type={type}
        disabled={disabled}
        maxLength={textLengths[key]}
        list={suggestedFields.some((name) => name === key) ? "event-options-" + key : undefined}
        value={
          type === "datetime-local"
            ? localDate(Number(draft[key]))
            : String(draft[key])
        }
        onChange={(e) =>
          set(
            key,
            (type === "datetime-local"
              ? new Date(e.target.value + "+04:00").getTime()
              : type === "number"
                ? +e.target.value
                : e.target.value) as never,
          )
        }
      />
    </Field>
  );
  const capacity = draft.groups.reduce((sum, group) => sum + group.supply, 0);
  const startingPrice = Math.min(...draft.groups.map((group) => group.price));
  const availability = (
    <dl className="org-availability">
      <div><dt>Ընդամենը</dt><dd>{capacity.toLocaleString("hy-AM")} տեղ</dd></div>
      <div><dt>Սկսած</dt><dd><Price amount={startingPrice} /></dd></div>
    </dl>
  );
  return (
    <form noValidate onSubmit={submit} className="org-form">
      {suggestedFields.map((name) => (
        <datalist key={name} id={"event-options-" + name}>
          {[...new Set((catalogue.data ?? []).map((item) => item[name]))].map((value) => (
            <option key={value} value={value} />
          ))}
        </datalist>
      ))}
      {!event && (
        <div className="org-step-label" aria-label="Ստեղծման փուլեր">
          {stages.map((s, i) => (
            <span key={s} aria-current={i === step ? "step" : undefined}>
              {s}
            </span>
          ))}
        </div>
      )}
      {locked && (
        <p id="edit-lock" className="org-caption">
          Առաջին վաճառքից հետո փոխվում են միայն անվանումը, նկարագրությունը և
          գույնը։
        </p>
      )}
      <fieldset disabled={busy || inactive} className="org-stack">
        <div key={event ? "edit" : step} className="org-stack ui-crossfade">
          {visible(0) && (
            <section>
              <h2 ref={activeHeading} tabIndex={-1}>
                Հիմնական տվյալներ
              </h2>
              <div className="org-fields">
                <div className="org-wide">{field("title", "Անվանում")}</div>
                <div className="org-wide org-description">
                  <label htmlFor="event-description">Նկարագրություն</label>
                  <textarea
                    id="event-description"
                    rows={4}
                    maxLength={6000}
                    value={draft.description}
                    onChange={(e) => set("description", e.target.value)}
                  />
                </div>
                <EventCoverField
                  coverId={draft.coverId}
                  image={cover?.image}
                  disabled={locked || busy}
                  loading={coverLoading}
                  error={coverError}
                  onPick={(file) => void selectCover(file)}
                  onRemove={() => {
                    setCover(undefined);
                    setCoverError("");
                    set("coverId", null);
                  }}
                />
                <fieldset className="org-wide">
                  <legend>Գունային տոն</legend>
                  <div className="org-swatches">
                    {(swatches.includes(draft.tone)
                      ? swatches
                      : [...swatches.slice(0, 7), draft.tone]
                    ).map((tone) => (
                      <Button
                        key={tone}
                        aria-label={"Գույն՝ " + tone}
                        aria-pressed={draft.tone === tone}
                        onClick={() => set("tone", tone)}
                        style={{ "--swatch": tone } as React.CSSProperties}
                      >
                        {draft.tone === tone ? (
                          <Check size={16} aria-hidden="true" />
                        ) : null}
                      </Button>
                    ))}
                  </div>
                </fieldset>
              </div>
              <fieldset
                disabled={locked}
                aria-describedby={locked ? "edit-lock" : undefined}
              >
                <div className="org-fields">
                  {field("type", "Միջոցառման տեսակ")}
                  {field("city", "Քաղաք")}
                  <div className="org-venue">{field("venue", "Վայր")}</div>
                  {field("startsAt", "Սկիզբ · Երևանի ժամով", "datetime-local")}
                  {field("endsAt", "Ավարտ · Երևանի ժամով", "datetime-local")}
                </div>
              </fieldset>
            </section>
          )}
          {visible(1) && (
            <section className="org-seat-settings">
              <h2 ref={activeHeading} tabIndex={-1}>
                Տեղեր և գներ
              </h2>
              <fieldset
                disabled={locked}
                aria-describedby={locked ? "edit-lock" : undefined}
              >
                <Field label="Տեղերի տեսակ">
                  <Select
                    value={draft.kind}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        kind: e.target.value as EventDraft["kind"],
                        groups: d.groups.map((g) => ({
                          ...g,
                          supply:
                            e.target.value === "seated"
                              ? (g.rows || 5) * (g.seats || 10)
                              : g.supply,
                          rows: g.rows || 5,
                          seats: g.seats || 10,
                        })),
                      }))
                    }
                  >
                    <option value="seated">Դահլիճի սխեմա</option>
                    <option value="ga">Առանց համարակալման</option>
                  </Select>
                </Field>
                <div className="org-groups">
                  {draft.groups.map((g, i) => (
                    <div className="org-group" key={g.id}>
                      <h3>
                        {draft.kind === "seated" ? "Գոտի" : "Կատեգորիա"} {i + 1}
                      </h3>
                      <div className="org-fields">
                        {(
                          [
                            "name",
                            ...(draft.kind === "seated"
                              ? ["rows", "seats"]
                              : ["supply"]),
                            "price",
                            "resaleMin",
                          ] as (keyof Zone)[]
                        ).map((k) => (
                          <Field
                            key={k}
                            label={
                              (
                                {
                                  name: "Անվանում",
                                  rows: "Շարքեր",
                                  seats: "Տեղեր շարքում",
                                  supply: "Քանակ",
                                  price: "Վերջնական գին, ֏",
                                  resaleMin: "Վերավաճառքի նվազագույն գին, ֏",
                                } as Record<string, string>
                              )[k]
                            }
                            error={checked ? invalid[g.id + k] : undefined}
                          >
                            <Input
                              maxLength={k === "name" ? 120 : undefined}
                              type={k === "name" ? "text" : "number"}
                              value={g[k] ?? ""}
                              onChange={(e) =>
                                group(g.id, {
                                  [k]:
                                    k === "name"
                                      ? e.target.value
                                      : +e.target.value,
                                })
                              }
                            />
                          </Field>
                        ))}
                      </div>
                      <p className="org-caption">
                        Մասնակիցը կվճարի <Price amount={g.price} /> · Անվանական՝{" "}
                        <Price amount={breakdown(g.price).face} />
                      </p>
                      <Button
                        variant="ghost"
                        disabled={draft.groups.length === 1}
                        onClick={() =>
                          set(
                            "groups",
                            draft.groups.filter((z) => z.id !== g.id),
                          )
                        }
                      >
                        Հեռացնել {g.name}
                      </Button>
                    </div>
                  ))}
                </div>
                <Button
                  disabled={draft.groups.length >= MAX_EVENT_GROUPS}
                  onClick={() => set("groups", [...draft.groups, newGroup()])}
                >
                  Ավելացնել {draft.kind === "seated" ? "գոտի" : "կատեգորիա"}
                </Button>
              </fieldset>
              {!event && <aside className="org-step-summary" aria-label="Տեղերի ամփոփում">{availability}</aside>}
            </section>
          )}
          {visible(2) && (
            <section className="org-sale-settings">
              <h2 ref={activeHeading} tabIndex={-1}>
                Վաճառքի կարգավորումներ
              </h2>
              <fieldset
                disabled={locked}
                aria-describedby={locked ? "edit-lock" : undefined}
              >
                <div className="org-fields">
                  <Field label="Վաճառքի մեկնարկ" error={nowSales ? invalid.salesStart : undefined}>
                    <Select
                      value={nowSales ? "now" : "scheduled"}
                      onChange={(e) => setNowSales(e.target.value === "now")}
                    >
                      <option value="now">Հիմա</option>
                      <option value="scheduled">Նշված ժամին</option>
                    </Select>
                  </Field>
                  {!nowSales && (
                    <div className="org-wide">
                      {field("salesStart", "Վաճառքի մեկնարկ · Երևանի ժամով", "datetime-local")}
                    </div>
                  )}
                  {field(
                    "limit",
                    "Տոմսերի սահմանաչափը փոխանցում ստացողի համար",
                    "number",
                  )}
                  <Field
                    label="Հուշանվերի զեղչ, %"
                    error={checked ? invalid.souvenirDiscount : undefined}
                  >
                    <Input
                      type="number"
                      value={Math.round(draft.souvenirDiscount * 100)}
                      onChange={(e) =>
                        set("souvenirDiscount", +e.target.value / 100)
                      }
                    />
                  </Field>
                </div>
              </fieldset>
              {!event && (
                <aside className="org-step-summary" aria-label="Միջոցառման ամփոփում">
                  <h3>{draft.title}</h3>
                  <p>{draft.venue}</p>
                  <p>{dateTime(draft.startsAt)}</p>
                  {availability}
                </aside>
              )}
            </section>
          )}
          {!event && step === 3 && (
            <section className="org-preview">
              <h2 ref={activeHeading} tabIndex={-1}>
                Մասնակցի նախադիտում
              </h2>
              <Card className="org-event">
                <EventArtwork
                  event={{ id: "", type: draft.type, coverId: draft.coverId }}
                  draftImage={cover?.image}
                  alt="Միջոցառման շապիկի նախադիտում"
                  eager
                />
                <h3>{draft.title}</h3>
                <span>{draft.venue} · {draft.city}</span>
                <span>{dateTime(draft.startsAt)}</span>
                {draft.description && <p>{draft.description}</p>}
                {draft.groups.map((g) => (
                  <div className="org-inline" key={g.id}>
                    <span>
                      {g.name} · {g.supply} տեղ
                    </span>
                    {moneyVisibility("participant").finalPrice && (
                      <Price amount={g.price} />
                    )}
                  </div>
                ))}
              </Card>
              <p className="org-caption">
                Հրապարակելուց հետո կհայտնվի կատալոգում։
              </p>
            </section>
          )}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="org-error">
          {error}
        </p>
      )}
      {!inactive && (
        <StickyActionBar className="org-form-actions">
          {!event && step > 0 ? (
            <Button
              disabled={busy}
              onClick={() => {
                setStep(step - 1);
                setChecked(false);
                setError("");
              }}
            >
              <ArrowLeft size={17} aria-hidden="true" />
              Հետ
            </Button>
          ) : (
            <span>{event ? "Փոփոխությունները՝ անմիջապես" : ""}</span>
          )}
          <div className="org-submit-group">
            {!event && <span className="muted">Սևագիր</span>}
            <Button
              type="submit"
              variant="primary"
              loading={busy}
              disabled={coverLoading}
            >
              {event
                ? "Պահել փոփոխությունները"
                : step === 3
                  ? "Հրապարակել"
                  : "Շարունակել"}
            </Button>
          </div>
        </StickyActionBar>
      )}
    </form>
  );
}
