import { EventArtwork } from "@/entities/event";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import { eventStatus } from "@/domain";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  List,
  ListRow,
  PageHeader,
  Price,
  ProgressBar,
  StatusPill,
  StickyActionBar,
  Tabs,
  useToast,
} from "@/components/ui";
import { EventForm } from "@/features/create-event";
import {
  amd,
  dateTime,
  errorText,
  Metrics,
  QueryState,
  useLifecycleRefresh,
} from "./shared";
const tabs = [
  { value: "sales", label: "Վաճառք" },
  { value: "edit", label: "Խմբագրել" },
  { value: "promos", label: "Պրոմոկոդեր" },
  { value: "controllers", label: "Հսկիչներ" },
  { value: "danger", label: "Չեղարկում" },
];
export default function EventPage() {
  const { id = "" } = useParams(),
    toast = useToast();
  const query = useQuery(async () => {
    const [event, user] = await Promise.all([
      store.getEvent(id),
      store.getSession(),
    ]);
    if (!user || event.organizerId !== user.id)
      throw new Error("Այս միջոցառումը հասանելի չէ");
    const [stats, seats, promos, controllers, refund, txs] = await Promise.all([
      store.organizerStats(id),
      store.getSeatMap(id),
      store.listPromos(id),
      store.listEventControllers(id),
      store.eventRefundSummary(id),
      store.txLog({ eventId: id }),
    ]);
    return { event, stats, seats, promos, controllers, refund, txs };
  }, [id]);
  const [tab, setTab] = useState("sales"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState(false);
  const [code, setCode] = useState(""),
    [pct, setPct] = useState(10),
    [limit, setLimit] = useState(10),
    [email, setEmail] = useState("");
  const action = async (fn: () => Promise<unknown>, message: string) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      toast({ message, tone: "positive" });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  useLifecycleRefresh(query.data ? [query.data.event] : [], query.refresh);
  if (!query.data || query.error || query.data.event.id !== id)
    return <QueryState {...query} />;
  const { event, stats, seats, promos, controllers, refund, txs } = query.data;
  const closed = event.cancelled,
    started = event.startsAt <= Date.now(),
    duplicate = promos.some((p) => p.code === code.trim().toUpperCase());
  const refunded = txs
    .filter((t) => t.kind === "Refund" && t.status === "Success")
    .reduce((n, t) => n + t.amount, 0);
  return (
    <div className="org-page org-event-workspace">
      <div className="org-event-hero">
        {(event.coverId || event.id === "interstellar") && (
          <EventArtwork event={event} eager />
        )}
        <div>
          <PageHeader
            title={event.title}
            description={`${dateTime(event.startsAt)} · ${event.venue}`}
            back={
              <Link to="/organizer">
                <ArrowLeft size={16} aria-hidden="true" /> Իմ միջոցառումները
              </Link>
            }
            action={<Link to={`/events/${id}`}>Դիտել կատալոգում</Link>}
          />
          <StatusPill tone={closed ? "negative" : "neutral"}>
            {eventStatus(event, Date.now())}
          </StatusPill>
          {!closed && event.salesStart > Date.now() && (
            <p className="org-caption">
              Վաճառքի մեկնարկ՝ {dateTime(event.salesStart)}
            </p>
          )}
          {closed && (
            <p className="org-caption" role="status">
              Վերադարձված է {amd(refunded)}։ Տոմսերն անվավեր են։
            </p>
          )}
        </div>
      </div>
      <Tabs
        label="Միջոցառման կառավարում"
        value={tab}
        options={tabs}
        onChange={(v) => {
          setTab(v);
          setError("");
        }}
      >
        {(active) => (
          <div className="org-stack ui-crossfade">
            {error && (
              <p role="alert" className="org-error">
                {error}
              </p>
            )}
            {active === "sales" && (
              <>
                <h2 className="org-sales-title">Վաճառքի ամփոփում</h2>
                <Metrics stats={stats} />
                <section>
                  <h2>
                    Վաճառք ըստ{" "}
                    {event.kind === "seated" ? "գոտիների" : "կատեգորիաների"}
                  </h2>
                  <List>
                    {event.groups.map((g) => {
                      const sold = seats.filter(
                        (s) => s.groupId === g.id && s.status === "sold",
                      ).length;
                      return (
                        <ListRow key={g.id}>
                          <div style={{ width: "100%" }}>
                            <div className="org-inline">
                              <span>{g.name}</span>
                              <span>
                                {sold} / {g.supply}
                              </span>
                            </div>
                            <ProgressBar
                              label={`${g.name}՝ ${sold} / ${g.supply}`}
                              value={sold}
                              max={g.supply}
                            />
                          </div>
                        </ListRow>
                      );
                    })}
                  </List>
                </section>
                {!closed && (
                  <StickyActionBar>
                    <span>Միջոցառման տվյալները</span>
                    <Button variant="primary" onClick={() => setTab("edit")}>
                      Խմբագրել
                    </Button>
                  </StickyActionBar>
                )}
              </>
            )}
            {active === "edit" &&
              (closed ? (
                <EmptyState title="Չեղարկված միջոցառումը չի խմբագրվում։" />
              ) : (
                <EventForm
                  key={`${id}-${event.firstSale}`}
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
                    toast({
                      message: "Փոփոխությունները պահպանված են",
                      tone: "positive",
                    });
                  }}
                />
              ))}
            {active === "promos" && (
              <section className="org-promo-panel">
                <h2>Պրոմոկոդեր</h2>
                {promos.length ? (
                  <List>
                    {promos.map((p) => (
                      <ListRow
                        key={p.id}
                        trailing={
                          <StatusPill
                            tone={p.used >= p.limit ? "warning" : "neutral"}
                          >
                            {p.used >= p.limit
                              ? "Սպառված"
                              : `${p.used} / ${p.limit}`}
                          </StatusPill>
                        }
                      >
                        <strong>{p.code}</strong> · {Math.round(p.pct * 100)}%
                        զեղչ
                      </ListRow>
                    ))}
                  </List>
                ) : (
                  <EmptyState title="Պրոմոկոդեր չկան։" />
                )}
                {!closed && !started && (
                  <form
                    className="org-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (duplicate) return;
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
                    <h3>Ավելացնել պրոմոկոդ</h3>
                    <fieldset disabled={busy}>
                      <div className="org-fields">
                        <Field
                          label="Կոդ"
                          error={duplicate ? "Այս կոդն արդեն կա" : undefined}
                        >
                          <Input
                            required
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                          />
                        </Field>
                        <Field label="Զեղչ, %">
                          <Input
                            type="number"
                            required
                            min={1}
                            max={90}
                            value={pct}
                            onChange={(e) => setPct(+e.target.value)}
                          />
                        </Field>
                        <Field label="Օգտագործման լիմիտ">
                          <Input
                            type="number"
                            required
                            min={1}
                            step={1}
                            value={limit}
                            onChange={(e) => setLimit(+e.target.value)}
                          />
                        </Field>
                      </div>
                    </fieldset>
                    <StickyActionBar>
                      <span>Միայն այս միջոցառման համար</span>
                      <Button
                        variant="primary"
                        type="submit"
                        loading={busy}
                        disabled={duplicate}
                      >
                        Ավելացնել պրոմոկոդ
                      </Button>
                    </StickyActionBar>
                  </form>
                )}
              </section>
            )}
            {active === "controllers" && (
              <section className="org-staff-panel">
                <h2>Հսկիչներ</h2>
                {controllers.length ? (
                  <List>
                    {controllers.map((c) => (
                      <ListRow
                        key={c.email}
                        trailing={
                          !closed && event.endsAt > Date.now() ? (
                            <Button
                              variant="ghost"
                              disabled={busy}
                              aria-label={`Անջատել ${c.name}`}
                              onClick={() =>
                                void action(
                                  () => store.unassignController(id, c.email),
                                  "Հսկիչն անջատված է",
                                )
                              }
                            >
                              Անջատել
                            </Button>
                          ) : undefined
                        }
                      >
                        <strong>{c.name}</strong>
                        <div className="org-caption">{c.email}</div>
                      </ListRow>
                    ))}
                  </List>
                ) : (
                  <EmptyState title="Հսկիչներ կցված չեն։" />
                )}
                {!closed && event.endsAt > Date.now() && (
                  <form
                    className="org-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void action(async () => {
                        await store.assignController(id, email.trim());
                        setEmail("");
                      }, "Հսկիչը կցված է");
                    }}
                  >
                    <h3>Կցել հսկիչին</h3>
                    <Field
                      label="Հսկիչի էլ․ փոստ"
                      hint="Հաշիվն արդեն պետք է ունենա Հսկիչի դեր։"
                    >
                      <Input
                        type="email"
                        required
                        disabled={busy}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </Field>
                    <StickyActionBar>
                      <span>Մուտք՝ միջոցառման սկաներին</span>
                      <Button variant="primary" type="submit" loading={busy}>
                        Կցել հսկիչին
                      </Button>
                    </StickyActionBar>
                  </form>
                )}
              </section>
            )}
            {active === "danger" && (
              <section className="org-cancel-panel">
                <h2>Չեղարկել միջոցառումը</h2>
                {closed ? (
                  <p>
                    Վերադարձված է <Price amount={refunded} />
                  </p>
                ) : started ? (
                  <p>Մեկնարկից հետո չեղարկել հնարավոր չէ։</p>
                ) : (
                  <>
                    <p>
                      {refund.count} տոմս · վերադարձ՝{" "}
                      <Price amount={refund.amount} />
                    </p>
                    <p className="org-caption">
                      Տոմսերը կդառնան անվավեր, ամրագրումներն ու
                      հայտարարությունները կփակվեն։
                    </p>
                    <StickyActionBar>
                      <span>Գործողությունն անշրջելի է</span>
                      <Button variant="danger" onClick={() => setConfirm(true)}>
                        Չեղարկել միջոցառումը
                      </Button>
                    </StickyActionBar>
                  </>
                )}
              </section>
            )}
          </div>
        )}
      </Tabs>
      <ConfirmDialog
        open={confirm && !closed && !started}
        onClose={() => setConfirm(false)}
        title="Չեղարկե՞լ միջոցառումը"
        danger
        confirmLabel="Հաստատել չեղարկումը"
        consequences={`${refund.count} տոմսի ընթացիկ սեփականատերերին կվերադարձվի ${amd(refund.amount)}։ Տոմսերն անվավեր կդառնան, ամրագրումներն ու հայտարարությունները կփակվեն։ Գործողությունն անշրջելի է։`}
        onConfirm={async () => {
          await store.cancelEvent(id);
          setConfirm(false);
          toast({
            message: "Միջոցառումը չեղարկված է, գումարները վերադարձված են",
            tone: "positive",
          });
        }}
      />
    </div>
  );
}
