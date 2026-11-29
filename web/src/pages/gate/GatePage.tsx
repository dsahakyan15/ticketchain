import { useEffect, useRef, useState } from "react";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import type { Event, ScanResult } from "@/store/types";
import { scanningOpen, scanDayEnd } from "@/domain";
import QrScanner from "@/components/scanner/QrScanner";

const date = (at: number) =>
  new Date(at).toLocaleString("hy-AM", { timeZone: "Asia/Yerevan" });
const message = (r: ScanResult) =>
  r.code === "BURNED" ? "Տոմսն արդեն այրված է" : r.message;
const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : "Ստուգումը չհաջողվեց։ Փորձեք կրկին։";
function place(r: ScanResult) {
  return [
    r.category,
    r.place?.row !== undefined && `Շարք ${r.place.row}`,
    r.place?.seat !== undefined && `Տեղ ${r.place.seat}`,
    r.place?.unit !== undefined && `Տոմս ${r.place.unit}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

function EventGate({ event }: { event: Event }) {
  const stats = useQuery(() => store.gateStats(event.id), [event.id]);
  const log = useQuery(() => store.scanLog(event.id), [event.id]);
  const [result, setResult] = useState<ScanResult>();
  const [pinScan, setPinScan] = useState<string>();
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const locked = useRef(false);
  const live = useRef(true);
  const resultFocus = useRef<HTMLDivElement>(null);
  useEffect(() => {
    live.current = true;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      live.current = false;
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if (result || error) resultFocus.current?.focus();
  }, [result, error]);
  const open = scanningOpen(event, now);
  async function scan(text: string) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      const r = await store.verifyScan(event.id, text);
      if (!live.current) return;
      setResult(r);
      setPinScan(r.code === "PIN_REQUIRED" ? r.id : undefined);
    } catch (e) {
      if (live.current) setError(errorMessage(e));
    } finally {
      if (live.current) setBusy(false);
    }
  }
  async function submitPin() {
    if (busy || !pinScan || !/^\d{4}$/.test(pin)) return;
    setBusy(true);
    setError("");
    try {
      const r = await store.submitPassPin(pinScan, pin);
      if (!live.current) return;
      setResult(r);
      setPin("");
      if (r.code !== "PIN_INVALID") setPinScan(undefined);
    } catch (e) {
      if (live.current) setError(errorMessage(e));
    } finally {
      if (live.current) setBusy(false);
    }
  }
  return (
    <>
      <p className="sub">
        {event.venue} · {date(event.startsAt)}
      </p>
      <p className="gate-event">
        <span className={`pill ${open ? "pos" : "neg"}`}>
          {open ? "Մուտքը բաց է" : "Մուտքը փակ է"}
        </span>{" "}
        {date(event.startsAt - 3 * 3600000)} —{" "}
        {date(Math.min(event.endsAt, scanDayEnd(event)))}
      </p>
      <div className="scan-layout">
        <section aria-label="QR ստուգում">
          <QrScanner
            paused={busy || !!result || !!error}
            onScan={(text) => void scan(text)}
          />
          {(busy || result || error) && (
            <div className="gate-result" ref={resultFocus} tabIndex={-1}>
              <div
                className={`verdict ${result?.code === "GRANTED" ? "granted" : result && !["PIN_REQUIRED", "OTHER_DEVICE"].includes(result.code) ? "denied" : "verifying"}`}
                role="status"
                aria-live="polite"
              >
                <h2>
                  {busy
                    ? "Ստուգվում է…"
                    : result
                      ? result.code === "OTHER_DEVICE"
                        ? "Այլ սարքի տոմս"
                        : message(result)
                      : "Ստուգումը չհաջողվեց"}
                </h2>
                {result?.code === "OTHER_DEVICE" && <p>{result.message}</p>}
                {result?.guestName && <p className="who">{result.guestName}</p>}
                {result && <p>{place(result)}</p>}
                {result?.code === "GRANTED" && (
                  <p>Տոմսն այրված է։ Հուշանվեր NFT-ն տրվել է սեփականատիրոջը։</p>
                )}
                {result?.code === "WINDOW" && (
                  <p>Էկրանի նկարը հնացած է։ Խնդրեք բացել ընթացիկ QR կոդը։</p>
                )}
                {result?.code === "OTHER_DEVICE" && (
                  <p>
                    Այլ սարք․ մուտքը հաստատված չէ։ Անհրաժեշտ է սերվերի ստուգում։
                  </p>
                )}
                {result?.code === "PASS_BLOCKED" && (
                  <p>Մնացել է 0 փորձ։ Անցաթուղթն արգելափակված է։</p>
                )}
                {error && <p role="alert">{error}</p>}
                {pinScan && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void submitPin();
                    }}
                  >
                    <label htmlFor="gate-pin">Հյուրի PIN-ը՝ 4 թվանշան</label>
                    <input
                      id="gate-pin"
                      className="input"
                      type="password"
                      inputMode="numeric"
                      pattern="[0-9]{4}"
                      maxLength={4}
                      autoComplete="off"
                      value={pin}
                      onChange={(e) =>
                        setPin(e.target.value.replace(/\D/g, "").slice(0, 4))
                      }
                      disabled={busy}
                      required
                      aria-describedby="gate-attempts"
                    />
                    <p id="gate-attempts">
                      Մնացել է {result?.attemptsRemaining ?? "—"} փորձ
                    </p>
                    <button
                      className="btn primary"
                      disabled={busy || pin.length !== 4}
                    >
                      Հաստատել PIN-ը
                    </button>
                  </form>
                )}
              </div>
              <div className="scan-acts">
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() => {
                    setResult(undefined);
                    setPinScan(undefined);
                    setPin("");
                    setError("");
                    locked.current = false;
                  }}
                >
                  Հաջորդը
                </button>
              </div>
            </div>
          )}
        </section>
        <div className="panel-stack">
          <section className="panel doors">
            <header>
              <h2>Դահլիճում</h2>
            </header>
            {stats.error ? (
              <p role="alert">
                {stats.error.message}
                <button className="btn" onClick={stats.refresh}>
                  Կրկին փորձել
                </button>
              </p>
            ) : stats.data ? (
              <>
                <p>
                  ներսում է{" "}
                  <b>
                    {stats.data.inside} / {stats.data.sold}
                  </b>
                </p>
                <div className="fill">
                  <i
                    style={{
                      width: `${stats.data.sold ? Math.min(100, (stats.data.inside / stats.data.sold) * 100) : 0}%`,
                    }}
                  />
                </div>
                <p className="faint">
                  {Math.max(0, stats.data.sold - stats.data.inside)} հոգի դեռ չի
                  եկել
                </p>
              </>
            ) : (
              <p>Բեռնվում է…</p>
            )}
          </section>
          <section className="panel">
            <header>
              <h2>Սկանավորումների մատյան</h2>
            </header>
            {log.error ? (
              <p role="alert">
                {log.error.message}
                <button className="btn" onClick={log.refresh}>
                  Կրկին փորձել
                </button>
              </p>
            ) : !log.data ? (
              <p>Բեռնվում է…</p>
            ) : !log.data.length ? (
              <p className="muted">Դեռ սկանավորումներ չկան։</p>
            ) : (
              <div className="rows gate-log">
                {[...log.data].reverse().map((r) => (
                  <div className="row" key={r.id}>
                    <time
                      className="mono-id"
                      dateTime={new Date(r.at).toISOString()}
                    >
                      {new Date(r.at).toLocaleTimeString("hy-AM", {
                        timeZone: "Asia/Yerevan",
                      })}
                    </time>
                    <span className="gate-log-message">
                      {message(r)}
                      <span className="sub faint">
                        {[r.guestName, r.ticketId, place(r)]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    <span
                      className={`pill ${r.code === "GRANTED" ? "pos" : ["PIN_REQUIRED", "OTHER_DEVICE"].includes(r.code) ? "" : "neg"}`}
                    >
                      {r.code === "GRANTED"
                        ? "Թույլատրված"
                        : r.code === "PIN_REQUIRED"
                          ? "PIN"
                          : r.code === "OTHER_DEVICE"
                            ? "Ստուգում"
                            : "Մերժված"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

export default function GatePage() {
  const session = useSession();
  const events = useQuery(() => store.myGateEvents());
  const [selected, setSelected] = useState("");
  const event = events.data?.find((e) => e.id === selected) ?? events.data?.[0];
  return (
    <>
      <div className="title-row">
        <div>
          <h1>Մուտքի ստուգում</h1>
          <p className="sub">Հսկիչ՝ {session.data?.name}</p>
        </div>
      </div>
      {events.error ? (
        <p role="alert">
          {events.error.message}
          <button className="btn" onClick={events.refresh}>
            Կրկին փորձել
          </button>
        </p>
      ) : events.loading ? (
        <p>Բեռնվում է…</p>
      ) : !event ? (
        <section className="panel">
          <h2>Կցված միջոցառումներ չկան</h2>
          <p>Դիմեք Կազմակերպչին՝ միջոցառմանը կցվելու համար։</p>
        </section>
      ) : (
        <>
          <div className="field gate-event">
            <label htmlFor="gate-event">Միջոցառում</label>
            <select
              id="gate-event"
              className="input"
              value={event.id}
              onChange={(e) => setSelected(e.target.value)}
            >
              {events.data?.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
            </select>
          </div>
          <EventGate key={`${session.data?.id}:${event.id}`} event={event} />
        </>
      )}
    </>
  );
}
