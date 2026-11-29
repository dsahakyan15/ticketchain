import { useState, type FormEvent } from "react";
import QRCode from "qrcode";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import type { Event, Ticket } from "@/store/types";
import QrImage from "@/components/QrImage";
import { date, message, place } from "./shared";

export default function OfflinePassPanel({
  ticket,
  event,
  now,
}: {
  ticket: Ticket;
  event: Event;
  now: number;
}) {
  const query = useQuery(() => store.getOfflinePass(ticket.id), [ticket.id]);
  const [guest, setGuest] = useState("");
  const [pin, setPin] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pass = query.data;
  const available =
    ticket.status === "Active" &&
    !ticket.refunded &&
    !event.cancelled &&
    now < event.endsAt;
  async function issue(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!guest.trim() || !/^\d{4}$/.test(pin) || pin !== confirmation) {
      setError("Մուտքագրեք հյուրի անունը և երկու անգամ նույն 4-նիշ PIN-ը");
      return;
    }
    setBusy(true);
    try {
      await store.issueOfflinePass(ticket.id, guest, pin);
      setPin("");
      setConfirmation("");
      query.refresh();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function revoke() {
    setBusy(true);
    setError("");
    try {
      await store.revokeOfflinePass(ticket.id);
      query.refresh();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function download() {
    if (!pass) return;
    setBusy(true);
    setError("");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1000;
      canvas.height = 1320;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("PNG-ն հնարավոր չէ ստեղծել");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#000000";
      ctx.textAlign = "center";
      const line = (text: string, y: number, size = 28) => {
        ctx.font = size + "px sans-serif";
        ctx.fillText(text, 500, y, 920);
      };
      await document.fonts.ready;
      line("TicketChain · Օֆլայն անցաթուղթ", 65, 36);
      line(pass.guestName, 120, 36);
      line(event.title, 175);
      line(date(event.startsAt) + " · " + event.venue, 220, 24);
      const qr = document.createElement("canvas");
      await QRCode.toCanvas(qr, pass.qrText, {
        width: 880,
        margin: 4,
        errorCorrectionLevel: "M",
      });
      ctx.drawImage(qr, 60, 250);
      line(place(ticket, event), 1170);
      line(ticket.id + " · թողարկում №" + pass.issueNo, 1220, 24);
      line("PIN-ը հայտնեք Հսկիչին առանձին", 1270, 24);
      const a = document.createElement("a");
      a.download = ticket.id + "-pass-" + pass.issueNo + ".png";
      a.href = canvas.toDataURL("image/png");
      a.click();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <header>
        <h2>Օֆլայն անցաթուղթ</h2>
      </header>
      <p className="muted">
        Հյուրն այս QR-ով կարող է մուտք գործել առանց ինտերնետի։ PIN-ը հայտնեք
        նրան առանձին․ այն պետք է ասի Հսկիչին։ NFT-ի սեփականատերը չի փոխվում։
      </p>
      {query.loading && <p role="status">Բեռնվում է…</p>}
      {query.error && <p role="alert">{query.error.message}</p>}
      {pass && (
        <div className="state-box">
          <b>
            {pass.active
              ? pass.blocked
                ? "Օֆլայն անցաթուղթն արգելափակված է"
                : "Օֆլայն անցաթուղթ ակտիվ է"
              : "Անցաթուղթը հետ է կանչված"}
          </b>
          <span>
            {pass.guestName} · թողարկում №{pass.issueNo}
          </span>
          {pass.blocked && <span>3 սխալ PIN․ թողարկեք նոր անցաթուղթ։</span>}
        </div>
      )}
      {pass?.active && available && !pass.blocked && (
        <>
          <div className="qr-box" style={{ maxWidth: "100%" }}>
            <QrImage
              value={pass.qrText}
              alt={"Օֆլայն անցաթուղթ՝ " + pass.guestName}
            />
          </div>
          <p>{pass.guestName}</p>
          <button className="btn" disabled={busy} onClick={download}>
            Ներբեռնել PNG
          </button>
        </>
      )}
      {pass?.active && (
        <button className="btn" disabled={busy} onClick={revoke}>
          Հետ կանչել անցաթուղթը
        </button>
      )}
      {available &&
        (!pass?.active || pass.blocked) &&
        !query.loading &&
        !query.error && (
          <form
            onSubmit={issue}
            className="panel-stack"
            style={{ marginTop: 16 }}
          >
            <label className="field">
              Հյուրի անունը
              <input
                className="input"
                required
                maxLength={100}
                value={guest}
                onChange={(e) => setGuest(e.target.value)}
              />
            </label>
            <label className="field">
              PIN (4 թվանշան)
              <input
                className="input"
                type="password"
                inputMode="numeric"
                pattern="[0-9]{4}"
                maxLength={4}
                required
                autoComplete="new-password"
                aria-describedby="pin-hint"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
              />
            </label>
            <p className="hint" id="pin-hint">
              օրինակ՝ հյուրի ծննդյան տարին
            </p>
            <label className="field">
              Կրկնել PIN-ը
              <input
                className="input"
                type="password"
                inputMode="numeric"
                pattern="[0-9]{4}"
                maxLength={4}
                required
                autoComplete="new-password"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
              />
            </label>
            <p className="muted">
              Անցաթուղթն ակտիվ լինելու ընթացքում սովորական QR-ը, Email հղումը և
              վերավաճառքը սառեցված են։
            </p>
            <button className="btn primary" disabled={busy} type="submit">
              {pass?.blocked ? "Թողարկել նոր անցաթուղթ" : "Թողարկել անցաթուղթ"}
            </button>
          </form>
        )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
