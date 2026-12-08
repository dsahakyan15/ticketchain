import { useEffect, useRef, useState } from "react";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import type { Event, ScanCode, ScanResult } from "@/store/types";
import { scanningOpen, scanDayEnd } from "@/domain";
import {
  BottomSheet,
  Button,
  EmptyState,
  Field,
  Input,
  List,
  ListRow,
  PageHeader,
  ResultFlash,
  ResultMark,
  Select,
  Skeleton,
  StatusPill,
  StickyActionBar,
  useToast,
} from "@/components/ui";
import QrScanner from "@/components/scanner/QrScanner";
import { scanFeedback } from "@/components/scanner/feedback";
import "../workspaces.css";
import "./gate.css";

const reasons: Record<ScanCode, string> = {
  GRANTED: "Մուտքը թույլատրված է",
  PIN_REQUIRED: "Հյուրի PIN-ը",
  FORMAT: "Սկանավորման կոդը սխալ է",
  SIGNATURE: "Ստորագրությունն անվավեր է",
  WINDOW: "Սկանավորման կոդը հնացած է",
  EVENT: "Այլ միջոցառման տոմս",
  FORBIDDEN: "Միջոցառումը ձեզ կցված չէ",
  CLOSED: "Մուտքը փակ է",
  OTHER_DEVICE: "Մուտքը հաստատված չէ",
  OWNER: "Սեփականատերը չի համընկնում",
  LISTED: "Տոմսը վաճառքի է",
  BURNED: "Տոմսն արդեն այրված է",
  FROZEN: "Պահանջվում է անցաթուղթ",
  PASS_REVOKED: "Անցաթուղթը հետ է կանչված",
  PIN_INVALID: "PIN-ը սխալ է",
  PASS_BLOCKED: "Անցաթուղթն արգելափակված է",
};
const date = (at: number) =>
  new Date(at).toLocaleString("hy-AM", {
    timeZone: "Asia/Yerevan",
    dateStyle: "short",
    timeStyle: "short",
  });
const place = (r: ScanResult) =>
  [
    r.category,
    r.place?.row !== undefined && `Շարք ${r.place.row}`,
    r.place?.seat !== undefined && `Տեղ ${r.place.seat}`,
    r.place?.unit !== undefined && `Տոմս ${r.place.unit}`,
  ]
    .filter(Boolean)
    .join(" · ");
const err = (e: unknown) =>
  e instanceof Error ? e.message : "Ստուգումը չհաջողվեց։ Փորձեք կրկին։";

function EventGate({ event }: { event: Event }) {
  const stats = useQuery(() => store.gateStats(event.id), [event.id]);
  const log = useQuery(() => store.scanLog(event.id), [event.id]);
  const toast = useToast();
  const [result, setResult] = useState<ScanResult>();
  const [pinScan, setPinScan] = useState<string>();
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cameraVersion, setCameraVersion] = useState(0);
  const [full, setFull] = useState(false);
  const [now, setNow] = useState(Date.now());
  const locked = useRef(false),
    live = useRef(true),
    submitting = useRef(false);
  const resultFocus = useRef<HTMLDivElement>(null);
  const workspace = useRef<HTMLElement>(null);
  const open = scanningOpen(event, now);
  useEffect(() => {
    live.current = true;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      live.current = false;
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if ((result && !pinScan) || error) resultFocus.current?.focus();
  }, [result, pinScan, error]);
  useEffect(() => {
    if (!full) return;
    const previous = document.body.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    workspace.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      if (event.key === "Escape") {
        setFull(false);
        setCameraVersion((v) => v + 1);
        next();
      }
      if (event.key !== "Tab") return;
      const controls = [
        ...(workspace.current?.querySelectorAll<HTMLElement>(
          "button:not(:disabled), input:not(:disabled), [tabindex='0']",
        ) ?? []),
      ];
      const first = controls[0],
        last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", keydown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", keydown);
      previousFocus?.focus();
    };
  }, [full]);
  function next() {
    setResult(undefined);
    setPinScan(undefined);
    setPin("");
    setError("");
    locked.current = false;
  }
  function receive(r: ScanResult) {
    setResult(r);
    if (r.code !== "PIN_REQUIRED") scanFeedback(r.code === "GRANTED");
    if (r.code === "GRANTED")
      toast({
        message: "Տոմսն այրված է · Հուշանվերը տրված է",
        tone: "positive",
      });
  }
  async function scan(text: string) {
    if (locked.current || !open) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      const r = await store.verifyScan(event.id, text);
      if (!live.current) return;
      receive(r);
      setPinScan(r.code === "PIN_REQUIRED" ? r.id : undefined);
    } catch (e) {
      if (live.current) setError(err(e));
    } finally {
      if (live.current) setBusy(false);
    }
  }
  async function submitPin() {
    if (submitting.current || !pinScan || !/^\d{4}$/.test(pin) || !open) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const r = await store.submitPassPin(pinScan, pin);
      if (!live.current) return;
      receive(r);
      setPin("");
      if (r.code !== "PIN_INVALID") setPinScan(undefined);
    } catch (e) {
      if (live.current) setError(err(e));
    } finally {
      submitting.current = false;
      if (live.current) setBusy(false);
    }
  }
  const counter = (
    <div className="gate-count" aria-live="polite">
      <span>Ներսում</span>
      {stats.data ? (
        <strong>
          {stats.data.inside} <span>/ {stats.data.sold}</span>
        </strong>
      ) : stats.error ? (
        <Button variant="ghost" onClick={stats.refresh}>
          Կրկին փորձել
        </Button>
      ) : (
        <Skeleton width={100} height={32} />
      )}
    </div>
  );
  return (
    <>
      <div className="gate-context">
        <div>
          <StatusPill tone={open ? "positive" : "neutral"}>
            {open
              ? "Մուտքը բաց է"
              : event.cancelled
                ? "Չեղարկված"
                : now < event.startsAt - 10800000
                  ? "Մուտքը դեռ փակ է"
                  : "Մուտքը փակ է"}
          </StatusPill>
          <p>
            {event.venue} · {date(event.startsAt)}
          </p>
        </div>
      </div>
      <div className="gate-columns">
        <section
          ref={workspace}
          role={full ? "dialog" : undefined}
          aria-modal={full ? true : undefined}
          className={`gate-workspace${full ? " gate-workspace--full" : ""}`}
          aria-label="Մուտքի ստուգում"
        >
          {full && (
            <header className="gate-scan-header">
              <span>{event.title}</span>
              {counter}
              <Button
                variant="secondary"
                onClick={() => {
                  setFull(false);
                  setCameraVersion((v) => v + 1);
                  next();
                }}
              >
                Փակել
              </Button>
            </header>
          )}
          {!open && (
            <div className="gate-window">
              <h2>
                {event.cancelled
                  ? "Միջոցառումը չեղարկված է"
                  : now < event.startsAt - 10800000
                    ? "Մուտքը դեռ փակ է"
                    : "Մուտքը փակ է"}
              </h2>
              {!event.cancelled && (
                <p>
                  {now < event.startsAt - 10800000
                    ? "Կբացվի՝ " + date(event.startsAt - 10800000)
                    : "Փակվել է՝ " +
                      date(Math.min(event.endsAt, scanDayEnd(event)))}
                </p>
              )}
            </div>
          )}
          <QrScanner
            key={cameraVersion}
            paused={!open || busy || !!result || !!error}
            onScan={(text) => void scan(text)}
            onStart={() => {
              if (window.matchMedia("(max-width: 860px)").matches)
                setFull(true);
            }}
          />
          {(busy || result || error) && (
            <div
              className={`gate-verdict ui-crossfade ${result?.code === "GRANTED" ? "gate-verdict--yes" : ""}`}
              ref={resultFocus}
              tabIndex={-1}
              role="status"
              aria-live="polite"
            >
              {result && !pinScan && (
                <ResultMark success={result.code === "GRANTED"} />
              )}
              <h2>
                {busy
                  ? "Ստուգվում է…"
                  : error
                    ? "Ստուգումը չհաջողվեց"
                    : result && reasons[result.code]}
              </h2>
              {result?.guestName && <strong>{result.guestName}</strong>}
              {result && <p>{place(result)}</p>}
              {result?.code === "OTHER_DEVICE" && (
                <p>Այլ սարք · Պահանջվում է սերվերի ստուգում</p>
              )}
              {result?.code === "WINDOW" && (
                <p>Խնդրեք բացել գործող սկանավորման կոդը</p>
              )}
              {result?.code === "PASS_BLOCKED" && (
                <p>Մնացել է 0 փորձ · Վերաթողարկեք անցաթուղթը</p>
              )}
              {error && <p role="alert">{error}</p>}
              {!pinScan && (
                <StickyActionBar>
                  <Button loading={busy} onClick={next}>
                    Հաջորդը
                  </Button>
                </StickyActionBar>
              )}
            </div>
          )}
          {result && !pinScan && result.code !== "PIN_REQUIRED" && (
            <ResultFlash
              key={result.id}
              result={result.code === "GRANTED" ? "success" : "error"}
              message={reasons[result.code]}
            />
          )}
        </section>
        <aside className="gate-sidebar">
          {!full && counter}
          <section className="gate-history" aria-label="Սկանավորումների մատյան">
            <h2>Վերջին սկանավորումները</h2>
            {log.error ? (
              <EmptyState
                title={log.error.message}
                action={
                  <Button variant="secondary" onClick={log.refresh}>
                    Կրկին փորձել
                  </Button>
                }
              />
            ) : !log.data ? (
              <Skeleton height={120} />
            ) : !log.data.length ? (
              <EmptyState title="Դեռ սկանավորումներ չկան" />
            ) : (
              <List>
                {[...log.data].reverse().map((r) => (
                  <ListRow
                    key={r.id}
                    trailing={
                      <time dateTime={new Date(r.at).toISOString()}>
                        {new Date(r.at).toLocaleTimeString("hy-AM", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </time>
                    }
                  >
                    <span
                      className={r.code === "GRANTED" ? "gate-positive" : ""}
                    >
                      {reasons[r.code]}
                    </span>
                    <small>
                      {[r.guestName, place(r)].filter(Boolean).join(" · ")}
                    </small>
                  </ListRow>
                ))}
              </List>
            )}
          </section>
        </aside>
      </div>
      <BottomSheet
        open={!!pinScan}
        onClose={() => {
          if (!busy) next();
        }}
        title="Հյուրի PIN-ը"
        className="gate-pin-sheet"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitPin();
          }}
        >
          {result?.code === "PIN_INVALID" && (
            <ResultFlash
              key={result.id}
              result="error"
              message={reasons.PIN_INVALID}
            />
          )}
          <strong>{result?.guestName}</strong>
          <p>{result && place(result)}</p>
          <Field
            id="gate-pin"
            label="PIN · 4 թվանշան"
            hint={`Մնացել է ${result?.attemptsRemaining ?? 3} փորձ`}
            error={
              error ||
              (result?.code === "PIN_INVALID" ? reasons.PIN_INVALID : undefined)
            }
          >
            <Input
              autoFocus
              type="password"
              inputMode="numeric"
              autoComplete="off"
              value={pin}
              maxLength={4}
              onChange={(e) =>
                setPin(e.target.value.replace(/\D/g, "").slice(0, 4))
              }
              disabled={busy}
            />
          </Field>
          <div className="gate-keypad">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <Button
                key={n}
                variant="secondary"
                disabled={busy || pin.length === 4}
                onClick={() => setPin((p) => (p + n).slice(0, 4))}
              >
                {n}
              </Button>
            ))}
            <Button variant="ghost" disabled={busy} onClick={() => setPin("")}>
              Մաքրել
            </Button>
            <Button
              variant="secondary"
              disabled={busy || pin.length === 4}
              onClick={() => setPin((p) => (p + "0").slice(0, 4))}
            >
              0
            </Button>
            <Button
              variant="ghost"
              aria-label="Ջնջել վերջին թվանշանը"
              disabled={busy}
              onClick={() => setPin((p) => p.slice(0, -1))}
            >
              ⌫
            </Button>
          </div>
          <Button
            type="submit"
            loading={busy}
            disabled={pin.length !== 4 || !open}
          >
            Հաստատել PIN-ը
          </Button>
        </form>
      </BottomSheet>
    </>
  );
}
export default function GatePage() {
  const session = useSession();
  const events = useQuery(() => store.myGateEvents());
  const [selected, setSelected] = useState("");
  const event = events.data?.find((e) => e.id === selected) ?? events.data?.[0];
  return (
    <div className="gate-page">
      <PageHeader title="Մուտքի ստուգում" />
      {events.error ? (
        <EmptyState
          title={events.error.message}
          action={
            <Button variant="secondary" onClick={events.refresh}>
              Կրկին փորձել
            </Button>
          }
        />
      ) : events.loading ? (
        <div role="status" aria-label="Բեռնվում է">
          <Skeleton height={44} />
          <Skeleton height={320} />
        </div>
      ) : !event ? (
        <EmptyState title="Կցված միջոցառումներ չկան · Դիմեք կազմակերպչին" />
      ) : (
        <>
          <Field id="gate-event" label="Միջոցառում">
            <Select
              value={event.id}
              onChange={(e) => setSelected(e.target.value)}
            >
              {events.data?.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
            </Select>
          </Field>
          <EventGate key={`${session.data?.id}:${event.id}`} event={event} />
        </>
      )}
    </div>
  );
}
