import { useEffect, useState, type FormEvent } from "react";
import QRCode from "qrcode";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import type { Event, Ticket } from "@/store/types";
import QrImage from "@/components/QrImage";
import {
  Button,
  Dialog,
  ConfirmDialog,
  Field,
  Input,
  useToast,
  ProgressBar,
} from "@/components/ui";
import {
  date,
  message,
  place,
  ticketCode,
  LoadingTicket,
  ReadError,
} from "./shared";
export default function OfflinePassPanel({
  ticket,
  event,
  now,
}: {
  ticket: Ticket;
  event: Event;
  now: number;
}) {
  const query = useQuery(() => store.getOfflinePass(ticket.id), [ticket.id]),
    toast = useToast();
  const [open, setOpen] = useState(false),
    [step, setStep] = useState(0),
    [guest, setGuest] = useState(""),
    [pin, setPin] = useState(""),
    [confirmation, setConfirmation] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState(false),
    [showPassQr, setShowPassQr] = useState(false);
  const pass = query.data,
    available =
      ticket.status === "Active" &&
      !ticket.refunded &&
      !event.cancelled &&
      now < event.endsAt;
  useEffect(() => {
    if (pass?.blocked || !pass?.active) {
      setStep(0);
      setPin("");
      setConfirmation("");
      setError("");
    }
  }, [pass?.active, pass?.blocked]);
  function close() {
    if (busy) return;
    setOpen(false);
    setShowPassQr(false);
    setPin("");
    setConfirmation("");
    setError("");
    setStep(0);
  }
  async function advance(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (step === 0) {
      if (!guest.trim()) {
        setError("Մուտքագրեք հյուրի անունը");
        return;
      }
      setStep(1);
      return;
    }
    if (step === 1) {
      if (!/^\d{4}$/.test(pin) || pin !== confirmation) {
        setError("Մուտքագրեք երկու անգամ նույն 4-նիշ PIN-ը");
        return;
      }
      setStep(2);
      return;
    }
    setBusy(true);
    try {
      await store.issueOfflinePass(ticket.id, guest.trim(), pin);
      setPin("");
      setConfirmation("");
      setStep(3);
      query.refresh();
      toast({ message: "Անցաթուղթը թողարկված է", tone: "positive" });
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function revoke() {
    await store.revokeOfflinePass(ticket.id);
    query.refresh();
    toast({ message: "Անցաթուղթը հետ է կանչված", tone: "positive" });
    close();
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
      // Fixed black ink / white paper is required for camera-readable exported QR.
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 1000, 1320);
      ctx.fillStyle = "#000000";
      ctx.textAlign = "center";
      await document.fonts.ready;
      const line = (text: string, y: number, size = 28) => {
        ctx.font = size + "px " + getComputedStyle(document.body).fontFamily;
        ctx.fillText(text, 500, y, 920);
      };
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
      line(ticketCode(ticket.id) + " · թողարկում №" + pass.issueNo, 1220, 24);
      line("PIN-ը հայտնեք Հսկիչին առանձին", 1270, 24);
      const a = document.createElement("a");
      a.download = ticket.id + "-pass-" + pass.issueNo + ".png";
      a.href = canvas.toDataURL("image/png");
      a.click();
      toast({ message: "PNG-ն պատրաստ է", tone: "positive" });
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  if (!available) return null;
  return (
    <>
      <Button
        onClick={() => {
          setOpen(true);
          setStep(pass?.active && !pass.blocked ? 3 : 0);
        }}
      >
        Օֆլայն անցաթուղթ
      </Button>
      <Dialog className="account-dialog" open={open} onClose={close} title="Հյուրի օֆլայն անցաթուղթ">
        <div className="r04-stack">
          {query.error ? (
            <ReadError error={query.error} retry={query.refresh} />
          ) : query.loading ? (
            <LoadingTicket />
          ) : (
            <>
              {pass?.active && pass.blocked && (
                <div role="status">
                  <h3>Անցաթուղթն արգելափակված է</h3>
                  <p>3 սխալ PIN․ թողարկեք նոր անցաթուղթ։</p>
                </div>
              )}
              {pass?.active && !pass.blocked ? (
                <>
                  <div className="r04-pass-print">
                    <h2>{pass.guestName}</h2>
                    <p>{event.title}</p>
                    <p>
                      {date(event.startsAt)} · {event.venue}
                    </p>
                    <div className={showPassQr ? "account-offline-qr" : "account-offline-qr is-hidden"}>
                      <QrImage
                        value={pass.qrText}
                        alt={"Օֆլայն անցաթուղթ՝ " + pass.guestName}
                      />
                    </div>
                    <p>{place(ticket, event)}</p>
                    <p>
                      {ticket.id} · թողարկում №{pass.issueNo}
                    </p>
                    <p>PIN-ը հայտնեք Հսկիչին առանձին</p>
                  </div>
                  <div className="r04-actions">
                    <Button variant="primary" loading={busy} onClick={download}>
                      Ներբեռնել PNG
                    </Button>
                    <Button onClick={() => setShowPassQr(!showPassQr)}>
                      {showPassQr ? "Թաքցնել QR-ը" : "Ցույց տալ մուտքի QR-ը"}
                    </Button>
                    <Button onClick={() => window.print()}>Տպել</Button>
                    <Button variant="danger" onClick={() => setConfirm(true)}>
                      Հետ կանչել
                    </Button>
                  </div>
                </>
              ) : (
                <form className="r04-form" onSubmit={advance} noValidate>
                  <ProgressBar
                    value={step + 1}
                    max={3}
                    label="Անցաթղթի թողարկման քայլ"
                  />
                  <p className="r04-meta">Քայլ {Math.min(step + 1, 3)} / 3</p>
                  {step === 0 ? (
                    <Field label="Հյուրի անունը" error={error}>
                      <Input
                        value={guest}
                        maxLength={80}
                        autoComplete="name"
                        onChange={(e) => setGuest(e.target.value)}
                      />
                    </Field>
                  ) : step === 1 ? (
                    <>
                      <Field
                        label="PIN · 4 թվանշան"
                        hint="օրինակ՝ հյուրի ծննդյան տարին"
                        error={error}
                      >
                        <Input
                          type="password"
                          inputMode="numeric"
                          autoComplete="new-password"
                          maxLength={4}
                          value={pin}
                          onChange={(e) => setPin(e.target.value)}
                        />
                      </Field>
                      <Field label="Կրկնել PIN-ը">
                        <Input
                          type="password"
                          inputMode="numeric"
                          autoComplete="new-password"
                          maxLength={4}
                          value={confirmation}
                          onChange={(e) => setConfirmation(e.target.value)}
                        />
                      </Field>
                    </>
                  ) : (
                    <>
                      <h3>{guest}</h3>
                      <ul>
                        <li>Սովորական QR-ը և Email հղումը կսառեցվեն։</li>
                        <li>Վերավաճառքը կփակվի մինչև հետկանչը։</li>
                        <li>PIN-ը հյուրին հայտնեք առանձին։</li>
                        {pass?.blocked && (
                          <li>Հին անցաթուղթը կդադարի գործել։</li>
                        )}
                      </ul>
                      {error && (
                        <p className="r04-error" role="alert">
                          {error}
                        </p>
                      )}
                    </>
                  )}
                  <div className="r04-actions">
                    {step > 0 && (
                      <Button
                        disabled={busy}
                        onClick={() => {
                          setStep(step - 1);
                          setError("");
                        }}
                      >
                        Հետ
                      </Button>
                    )}
                    <Button variant="primary" type="submit" loading={busy}>
                      {step < 2
                        ? "Շարունակել"
                        : pass?.blocked
                          ? "Թողարկել նոր անցաթուղթ"
                          : "Թողարկել անցաթուղթ"}
                    </Button>
                  </div>
                </form>
              )}
              {error && pass?.active && !pass.blocked && (
                <p role="alert" className="r04-error">
                  {error}
                </p>
              )}
            </>
          )}
        </div>
      </Dialog>
      <ConfirmDialog
        className="account-dialog"
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Հետ կանչե՞լ անցաթուղթը"
        consequences="Հին QR-ն այլևս չի գործի։ Տոմսի սովորական QR-ը, Email հղումը և վերավաճառքը կրկին հասանելի կլինեն։"
        confirmLabel="Հետ կանչել"
        danger
        onConfirm={revoke}
      />
    </>
  );
}
