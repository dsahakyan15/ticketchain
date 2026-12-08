import { hashPin, signQr, windowIndex } from "@/domain";
import {
  check,
  requireProfile,
  find,
  id,
  me,
  nonemptyText,
  ownedTicket,
  type Context,
} from "./core";
import type { PublicTicketView, Ticket, TicketView } from "../types";
import { checkNotTransferring, pendingTransfer } from "./transfers";
export function qr(c: Context, t: Ticket) {
  const event = find(c.s.events, t.eventId);
  check(
    !t.refunded &&
      t.status === "Active" &&
      !event.cancelled &&
      c.now() < event.endsAt,
    "TICKET_STATE",
    "Տոմսի QR-ը սառեցված է",
  );
  check(
    !c.s.passes.some((p) => p.ticketId === t.id && p.active),
    "FROZEN",
    "Օֆլայն անցաթուղթը սառեցրել է տոմսը",
  );
  return signQr("TC1", {
    t: t.id,
    o: t.ownerAddress,
    w: windowIndex(c.now()),
    e: t.eventId,
    v: t.admissionVersion,
  }, c.qrKeys?.privateKey);
}
export function tickets(c: Context) {
  const emailTicket = (token: string) => {
    const t = nonemptyText(token, 128) && c.s.tickets.find((t) => t.emailToken === token);
    check(t, "EMAIL_TOKEN", "Հղումն այլևս վավեր չէ");
    return t;
  };
  const view = (ticket: Ticket, owner = false): TicketView => {
    const event = find(c.s.events, ticket.eventId);
    const p = c.s.passes.find((p) => p.ticketId === ticket.id && p.active);
    return {
      ticket,
      event,
      pass: p
        ? { active: p.active, blocked: p.blocked, guestName: p.guestName }
        : null,
      ...(owner && { transfer: pendingTransfer(c, ticket.id) }),
      usedAt: c.s.souvenirs.find((s) => s.ticketId === ticket.id)?.createdAt,
      qr:
        ticket.status === "Active" &&
        !ticket.refunded &&
        !event.cancelled &&
        c.now() < event.endsAt &&
        !p
          ? qr(c, ticket)
          : undefined,
    };
  };
  return {
    getTicketView: (key: string) => view(ownedTicket(c, key), true),
    getTicketViewByEmailToken: (token: string): PublicTicketView => {
      const { ticket, event, pass, usedAt, qr } = view(emailTicket(token));
      return {
        ticket: {
          id: ticket.id,
          place: ticket.place,
          status: ticket.status,
          paid: ticket.paid,
          refunded: ticket.refunded,
        },
        event: {
          id: event.id,
          type: event.type,
          kind: event.kind,
          title: event.title,
          venue: event.venue,
          startsAt: event.startsAt,
          endsAt: event.endsAt,
          cancelled: event.cancelled,
          groups: event.groups,
        },
        pass,
        usedAt,
        qr,
      };
    },
    myTickets: () => c.s.tickets.filter((t) => t.ownerId === me(c).id),
    getTicket: (key: string) => ownedTicket(c, key),
    getQrPayload: (key: string) => qr(c, ownedTicket(c, key)),
    getTicketByEmailToken: emailTicket,
    getQrPayloadByEmailToken: (token: string) => qr(c, emailTicket(token)),
    mySouvenirs: () => c.s.souvenirs.filter((s) => s.ownerId === me(c).id),
    issueOfflinePass: (key: string, guestName: string, pin: string) => {
      requireProfile(c);
      const t = ownedTicket(c, key),
        e = find(c.s.events, t.eventId);
      check(
        t.status === "Active" &&
          !t.refunded &&
          !e.cancelled &&
          c.now() < e.endsAt,
        "TICKET_STATE",
      );
      check(
        nonemptyText(guestName, 120) && typeof pin === "string" && /^\d{4}$/.test(pin),
        "PASS_INPUT",
        "Մուտքագրեք հյուրի անունը և 4-նիշ PIN",
      );
      checkNotTransferring(c, key);
      const old = c.s.passes.find((p) => p.ticketId === key);
      check(!old?.active || old.blocked, "PASS_ACTIVE");
      const issueNo = (old?.issueNo || 0) + 1,
        salt = id();
      const pass = {
        ticketId: key,
        guestName: guestName.trim(),
        issueNo,
        salt,
        pinHash: hashPin(pin, salt),
        attempts: 0,
        active: true,
        blocked: false,
        qrText: signQr("TCP1", {
          t: key,
          g: guestName.trim(),
          n: issueNo,
          e: t.eventId,
        }, c.qrKeys?.privateKey),
      };
      c.s.passes = c.s.passes.filter((p) => p.ticketId !== key);
      c.s.passes.push(pass);
      return pass;
    },
    revokeOfflinePass: (key: string) => {
      requireProfile(c);
      ownedTicket(c, key);
      const p = c.s.passes.find((p) => p.ticketId === key);
      if (p) p.active = false;
    },
    getOfflinePass: (key: string) => {
      ownedTicket(c, key);
      return c.s.passes.find((p) => p.ticketId === key) || null;
    },
    inbox: () => c.s.mails.filter((m) => m.userId === me(c).id),
    markRead: (key: string) => {
      const m = find(c.s.mails, key);
      check(m.userId === me(c).id, "FORBIDDEN");
      m.read = true;
    },
  };
}
