import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Check } from "lucide-react";
import type { Event, EventDraft, Zone } from "@/store/types";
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
import { dateTime } from "@/entities/event/model/dates";
import { MAX_TRANSFER_RECIPIENT_TICKETS } from "@/entities/event/model/limits";
import { saveEventCover } from "@/entities/event/model/coverStorage";
import { prepareEventCover } from "../model/prepareCover";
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
  const interstellar = draft.title.trim().toLowerCase() === "interstellar";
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
  const invalid: Record<string, string> = {};
  const required = "Լրացրեք դաշտը";
  for (const k of ["title", "venue", "city", "type"] as const)
    if (!draft[k].trim()) invalid[k] = required;
  if (
    !Number.isFinite(draft.startsAt) ||
    (!event && draft.startsAt <= Date.now())
  )
    invalid.startsAt = "Ընտրեք ապագա ժամը";
  if (!Number.isFinite(draft.endsAt) || draft.endsAt <= draft.startsAt)
    invalid.endsAt = "Ավարտը պետք է լինի սկզբից հետո";
  if (
    !nowSales &&
    (!Number.isFinite(draft.salesStart) || draft.salesStart > draft.startsAt)
  )
    invalid.salesStart = "Վաճառքը՝ ոչ ուշ, քան սկիզբը";
  if (
    !Number.isInteger(draft.limit) ||
    draft.limit < 1 ||
    draft.limit > MAX_TRANSFER_RECIPIENT_TICKETS
  )
    invalid.limit = "Ընտրեք 1–" + MAX_TRANSFER_RECIPIENT_TICKETS + " տոմս";
  if (
    !Number.isFinite(draft.souvenirDiscount) ||
    draft.souvenirDiscount < 0 ||
    draft.souvenirDiscount > 0.9
  )
    invalid.souvenirDiscount = "Ընտրեք 0–90%";
  draft.groups.forEach((g) => {
    if (!g.name.trim()) invalid[g.id + "name"] = required;
    for (const k of (draft.kind === "seated"
      ? ["rows", "seats"]
      : ["supply"]) as (keyof Zone)[])
      if (!Number.isInteger(g[k]) || Number(g[k]) < 1)
        invalid[g.id + k] = "Մուտքագրեք դրական ամբողջ թիվ";
    if (!Number.isInteger(g.price) || g.price < 1100)
      invalid[g.id + "price"] = "Նվազագույնը՝ 1 100 ֏";
    if (
      !Number.isInteger(g.resaleMin) ||
      g.resaleMin < 1100 ||
      g.resaleMin > g.price + 10000
    )
      invalid[g.id + "resaleMin"] = "1 100 ֏-ից մինչև գին + 10 000 ֏";
  });
  const visible = (n: number) => !!event || step === n;
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (coverLoading || busy) return;
    setChecked(true);
    setError("");
    const keys = Object.keys(invalid).filter((k) => !locked || k === "title");
    const stageKeys = keys.filter((k) =>
      step === 0
        ? ["title", "venue", "city", "type", "startsAt", "endsAt"].includes(k)
        : step === 1
          ? draft.groups.some((g) => k.startsWith(g.id))
          : step === 2
            ? ["salesStart", "limit", "souvenirDiscount"].includes(k)
            : true,
    );
    if ((event ? keys : stageKeys).length) {
      const form = e.currentTarget;
      requestAnimationFrame(() =>
        form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    if (!event && step < 3) {
      setStep(step + 1);
      setChecked(false);
      return;
    }
    if (keys.length) {
      setError("Ստուգեք լրացված դաշտերը");
      return;
    }
    setBusy(true);
    try {
      if (cover && !locked) await saveEventCover(cover.id, cover.image);
      await onSave({
        ...draft,
        title: draft.title.trim(),
        city: draft.city.trim(),
        venue: draft.venue.trim(),
        type: draft.type.trim(),
        salesStart: nowSales ? Date.now() : draft.salesStart,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Գործողությունը չհաջողվեց");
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
  return (
    <form noValidate onSubmit={submit} className="org-form">
      {!event && (
        <>
          <div className="org-step-label" aria-label="Ստեղծման փուլեր">
            {stages.map((s, i) => (
              <span key={s} aria-current={i === step ? "step" : undefined}>
                {s}
              </span>
            ))}
          </div>
        </>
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
                {field("title", "Անվանում")}
                <div className="org-wide org-description">
                  <label htmlFor="event-description">Նկարագրություն</label>
                  <textarea
                    id="event-description"
                    rows={4}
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
                  {field("venue", "Վայր")}
                  {field("startsAt", "Սկիզբ · Երևանի ժամով", "datetime-local")}
                  {field("endsAt", "Ավարտ · Երևանի ժամով", "datetime-local")}
                </div>
              </fieldset>
            </section>
          )}
          {visible(1) && (
            <section>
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
                  onClick={() => set("groups", [...draft.groups, newGroup()])}
                >
                  Ավելացնել {draft.kind === "seated" ? "գոտի" : "կատեգորիա"}
                </Button>
              </fieldset>
            </section>
          )}
          {visible(2) && (
            <section>
              <h2 ref={activeHeading} tabIndex={-1}>
                Վաճառքի կարգավորումներ
              </h2>
              <fieldset
                disabled={locked}
                aria-describedby={locked ? "edit-lock" : undefined}
              >
                <div className="org-fields">
                  <Field label="Վաճառքի մեկնարկ">
                    <Select
                      value={nowSales ? "now" : "scheduled"}
                      onChange={(e) => setNowSales(e.target.value === "now")}
                    >
                      <option value="now">Հիմա</option>
                      <option value="scheduled">Նշված ժամին</option>
                    </Select>
                  </Field>
                  {!nowSales &&
                    field(
                      "salesStart",
                      "Վաճառքի մեկնարկ · Երևանի ժամով",
                      "datetime-local",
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
            </section>
          )}
          {!event && step === 3 && (
            <section className="org-preview">
              <h2 ref={activeHeading} tabIndex={-1}>
                Մասնակցի նախադիտում
              </h2>
              <Card className="org-event">
                {(draft.coverId || interstellar) && (
                  <EventArtwork
                    event={{
                      id: interstellar ? "interstellar" : "",
                      type: draft.type,
                      coverId: draft.coverId,
                    }}
                    draftImage={cover?.image}
                    alt="Միջոցառման շապիկի նախադիտում"
                    eager
                  />
                )}
                <h3>{draft.title}</h3>
                <span>
                  {dateTime(draft.startsAt)} · {draft.city} · {draft.venue}
                </span>
                <p>{draft.description}</p>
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
