import {
  hashPin,
  parseQr,
  scanningOpen,
  windowIndex,
  type DynamicPayload,
  type PassPayload,
} from "@/domain";
import type { ScanCode, ScanResult, Ticket } from "../types";
import { check, find, id, journal, me, stats, type Context } from "./core";
const messages: Record<ScanCode, string> = {
  GRANTED: "Մուտքը թույլատրված է",
  PIN_REQUIRED: "Մուտքագրեք հյուրի PIN-ը",
  FORMAT: "QR-ի ձևաչափը սխալ է",
  SIGNATURE: "Ստորագրությունն անվավեր է",
  WINDOW: "QR պատուհանը հնացած է",
  EVENT: "Այլ միջոցառման տոմս է",
  FORBIDDEN: "Միջոցառումը ձեզ կցված չէ",
  CLOSED: "Մուտքը փակ է",
  OTHER_DEVICE:
    "Ստորագրությունը վավեր է, պատուհանը ընթացիկ է. սեփականատիրոջ ստուգումը կպահանջի սերվեր",
  OWNER: "Սեփականատերը չի համընկնում",
  LISTED: "Տոմսը վաճառքի է հանված",
  BURNED: "Տոմսն արդեն սեղմված է",
  FROZEN: "Տոմսը սառեցված է",
  PASS_REVOKED: "Անցաթուղթը հետ է կանչված",
  PIN_INVALID: "PIN-ը սխալ է",
  PASS_BLOCKED: "Անցաթուղթն արգելափակված է",
};
function record(
  c: Context,
  eventId: string,
  code: ScanCode,
  ticketId?: string,
  extra: Partial<ScanResult> = {},
): ScanResult {
  // Only disclose admission details for a ticket verified for this gate.
  const ticket = ["GRANTED", "PIN_REQUIRED", "PIN_INVALID", "PASS_BLOCKED"].includes(code)
    ? c.s.tickets.find((t) => t.id === ticketId && t.eventId === eventId)
    : undefined;
  const event = c.s.events.find((e) => e.id === eventId);
  const pass = ticket && c.s.passes.find((p) => p.ticketId === ticket.id);
  const r = {
    id: id(),
    eventId,
    controllerId: me(c).id,
    code,
    message: messages[code],
    ticketId,
    at: c.now(),
    ...(ticket && {
      place: { ...ticket.place },
      category: event?.groups.find((g) => g.id === ticket.place.groupId)?.name,
    }),
    ...(pass && {
      guestName: pass.guestName,
      attemptsRemaining: Math.max(0, 3 - pass.attempts),
    }),
    ...extra,
  };
  const controller = me(c);
  if (event?.controllerIds.includes(controller.id)) c.s.scans.push(r);
  return r;
}
function gateEvent(c: Context, key: string) {
  const u = me(c, "controller"),
    e = find(c.s.events, key);
  check(e.controllerIds.includes(u.id), "FORBIDDEN");
  return e;
}
function burn(c: Context, t: Ticket) {
  t.status = "Burned";
  const e = find(c.s.events, t.eventId);
  c.s.passes
    .filter((p) => p.ticketId === t.id)
    .forEach((p) => (p.active = false));
  c.s.souvenirs.push({
    id: id(),
    ticketId: t.id,
    eventId: e.id,
    ownerId: t.ownerId,
    organizerId: e.organizerId,
    discount: e.souvenirDiscount,
    createdAt: c.now(),
  });
  const tx = journal(c, "Burn", me(c).id, 0, e.id);
  tx.ticketIds = [t.id];
}
export function gate(c: Context) {
  return {
    myGateEvents: () => {
      const u = me(c, "controller");
      return c.s.events.filter((e) => e.controllerIds.includes(u.id));
    },
    verifyScan: (eventId: string, text: string) => {
      me(c, "controller");
      let parsed: ReturnType<typeof parseQr>;
      if (typeof text !== "string" || text.length > 4096)
        return record(c, eventId, "FORMAT");
      try {
        parsed = parseQr(text, c.qrKeys?.publicKey);
      } catch {
        return record(c, eventId, "FORMAT");
      }
      if (!parsed.valid) return record(c, eventId, "SIGNATURE");
      const p = parsed.payload;
      if (
        parsed.prefix === "TC1" &&
        ![windowIndex(c.now()), windowIndex(c.now()) - 1].includes(
          (p as DynamicPayload).w,
        )
      )
        return record(c, eventId, "WINDOW", p.t);
      if (p.e !== eventId) return record(c, eventId, "EVENT", p.t);
      const e = c.s.events.find((e) => e.id === eventId);
      if (!e || !e.controllerIds.includes(me(c).id))
        return record(c, eventId, "FORBIDDEN", p.t);
      if (!scanningOpen(e, c.now())) return record(c, eventId, "CLOSED", p.t);
      const t = c.s.tickets.find((t) => t.id === p.t);
      if (!t) return record(c, eventId, "OTHER_DEVICE", p.t);
      if (t.eventId !== eventId) return record(c, eventId, "EVENT", t.id);
      if (t.refunded) return record(c, eventId, "CLOSED", t.id);
      if (t.status === "Burned") return record(c, eventId, "BURNED", t.id);
      if (t.status === "Listed") return record(c, eventId, "LISTED", t.id);
      const pass = c.s.passes.find((x) => x.ticketId === t.id);
      if (parsed.prefix === "TCP1") {
        const pp = p as PassPayload;
        if (!pass?.active || pass.issueNo !== pp.n || pass.guestName !== pp.g)
          return record(c, eventId, "PASS_REVOKED", t.id);
        if (pass.blocked) return record(c, eventId, "PASS_BLOCKED", t.id);
        return record(c, eventId, "PIN_REQUIRED", t.id, {
          guestName: pp.g,
          issueNo: pp.n,
        });
      }
      const dynamic = p as DynamicPayload;
      if (
        t.ownerAddress !== dynamic.o ||
        (t.admissionVersion ?? 0) !== (dynamic.v ?? 0)
      )
        return record(c, eventId, "OWNER", t.id);
      if (pass?.active) return record(c, eventId, "FROZEN", t.id);
      burn(c, t);
      return record(c, eventId, "GRANTED", t.id);
    },
    submitPassPin: (scanId: string, pin: string) => {
      const scan = find(c.s.scans, scanId),
        e = gateEvent(c, scan.eventId);
      check(
        scan.controllerId === me(c).id && scan.code === "PIN_REQUIRED",
        "SCAN",
      );
      if (!scanningOpen(e, c.now()))
        return record(c, e.id, "CLOSED", scan.ticketId);
      const t = find(c.s.tickets, scan.ticketId!),
        p = c.s.passes.find((p) => p.ticketId === t.id);
      if (t.status === "Burned") return record(c, e.id, "BURNED", t.id);
      if (!p?.active || p.issueNo !== scan.issueNo)
        return record(c, e.id, "PASS_REVOKED", t.id);
      if (p.blocked) return record(c, e.id, "PASS_BLOCKED", t.id);
      check(typeof pin === "string" && /^\d{4}$/.test(pin), "PASS_INPUT");
      if (hashPin(pin, p.salt) !== p.pinHash) {
        p.attempts++;
        if (p.attempts >= 3) p.blocked = true;
        return record(
          c,
          e.id,
          p.blocked ? "PASS_BLOCKED" : "PIN_INVALID",
          t.id,
        );
      }
      burn(c, t);
      return record(c, e.id, "GRANTED", t.id);
    },
    gateStats: (key: string) => stats(c, [gateEvent(c, key)]),
    scanLog: (key: string) => {
      gateEvent(c, key);
      return c.s.scans.filter((s) => s.eventId === key);
    },
  };
}
