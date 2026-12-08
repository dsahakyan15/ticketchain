import { normalizeTransferEmail, transferEmailError } from "@/domain/transfer";
import type { Event, Ticket, TicketTransfer, User } from "../types";
import {
  activeWallet,
  check,
  find,
  id,
  me,
  ownedTicket,
  requireProfile,
  type Context,
} from "./core";
import { assertLimit } from "./purchase";

const inviteLifetime = 24 * 60 * 60 * 1_000;

export function pendingTransfer(c: Context, ticketId: string) {
  return c.s.transfers.find(
    (transfer) => transfer.ticketId === ticketId && transfer.status === "pending",
  );
}

export function checkNotTransferring(c: Context, ticketId: string) {
  check(
    !pendingTransfer(c, ticketId),
    "TRANSFER_PENDING",
    "Տոմսն ունի փոխանցման սպասող հրավեր։",
  );
}

function eligible(c: Context, ticket: Ticket, event: Event) {
  return (
    ticket.status === "Active" &&
    !ticket.refunded &&
    !event.cancelled &&
    c.now() < event.startsAt &&
    !c.s.passes.some((pass) => pass.ticketId === ticket.id && pass.active)
  );
}

export function expireTransfers(c: Context) {
  for (const transfer of c.s.transfers) {
    if (transfer.status !== "pending") continue;
    const ticket = c.s.tickets.find((t) => t.id === transfer.ticketId);
    const event = c.s.events.find((e) => e.id === transfer.eventId);
    if (
      c.now() >= transfer.expiresAt ||
      !ticket ||
      !event ||
      ticket.ownerId !== transfer.senderId ||
      !eligible(c, ticket, event)
    ) {
      transfer.status = "expired";
      transfer.resolvedAt = c.now();
    }
  }
}

function recipient(transfer: TicketTransfer, user: User) {
  return transfer.recipientId
    ? transfer.recipientId === user.id
    : normalizeTransferEmail(user.email) === transfer.email;
}

function viewer(transfer: TicketTransfer, user: User) {
  return transfer.senderId === user.id || recipient(transfer, user);
}

function checkPending(transfer: TicketTransfer) {
  check(
    transfer.status === "pending",
    "TRANSFER_CLOSED",
    "Այս հրավերն այլևս ակտիվ չէ։",
  );
}

export function transfers(c: Context) {
  const resolveAsRecipient = (key: string, status: "accepted" | "declined") => {
    const user = requireProfile(c);
    const transfer = find(c.s.transfers, key);
    check(
      user.id !== transfer.senderId && recipient(transfer, user),
      "FORBIDDEN",
      "Այս հրավերը հասանելի է միայն ստացողի հաշվին։",
    );
    checkPending(transfer);

    if (status === "accepted") {
      const ticket = find(c.s.tickets, transfer.ticketId);
      const event = find(c.s.events, transfer.eventId);
      check(
        ticket.ownerId === transfer.senderId && eligible(c, ticket, event),
        "TRANSFER_UNAVAILABLE",
        "Այս տոմսն այլևս հնարավոր չէ փոխանցել։",
      );
      assertLimit(c, user.id, event.id, 1);

      const ownerAddress = activeWallet(user).address;
      const emailToken = id();
      const mail = {
        id: id(),
        userId: user.id,
        ticketId: ticket.id,
        subject: "Տոմսն ավելացվել է ձեր հաշվին․ " + event.title,
        token: emailToken,
        read: false,
        createdAt: c.now(),
      };
      ticket.ownerId = user.id;
      ticket.ownerAddress = ownerAddress;
      ticket.emailToken = emailToken;
      ticket.admissionVersion = (ticket.admissionVersion ?? 0) + 1;
      c.s.mails.push(mail);
    }

    transfer.recipientId = user.id;
    transfer.status = status;
    transfer.resolvedAt = c.now();
    return transfer;
  };

  return {
    inviteTransfer: (ticketId: string, email: string) => {
      const sender = requireProfile(c);
      const ticket = ownedTicket(c, ticketId);
      const error = transferEmailError(email, sender.email);
      check(!error, "TRANSFER_EMAIL", error);
      const event = find(c.s.events, ticket.eventId);
      checkNotTransferring(c, ticketId);
      check(
        eligible(c, ticket, event),
        "TRANSFER_UNAVAILABLE",
        "Այս տոմսը հնարավոր չէ փոխանցել։",
      );
      const createdAt = c.now();
      const transfer: TicketTransfer = {
        id: id(),
        ticketId,
        eventId: event.id,
        senderId: sender.id,
        senderName: sender.name,
        email: normalizeTransferEmail(email),
        createdAt,
        expiresAt: Math.min(createdAt + inviteLifetime, event.startsAt),
        status: "pending",
        delivery: "demo",
        eventTitle: event.title,
        eventVenue: event.venue,
        eventStartsAt: event.startsAt,
        seat: { ...ticket.place },
      };
      c.s.transfers.push(transfer);
      return transfer;
    },
    getTransfer: (key: string) => {
      const user = me(c);
      const transfer = find(c.s.transfers, key);
      check(viewer(transfer, user), "FORBIDDEN", "Այս հրավերը հասանելի չէ այս հաշվին։");
      return transfer;
    },
    listTransfers: () => {
      const user = me(c);
      return c.s.transfers
        .filter((transfer) => viewer(transfer, user))
        .sort((left, right) => right.createdAt - left.createdAt);
    },
    acceptTransfer: (key: string) => resolveAsRecipient(key, "accepted"),
    declineTransfer: (key: string) => resolveAsRecipient(key, "declined"),
    revokeTransfer: (key: string) => {
      const user = requireProfile(c);
      const transfer = find(c.s.transfers, key);
      check(transfer.senderId === user.id, "FORBIDDEN");
      checkPending(transfer);
      transfer.status = "revoked";
      transfer.resolvedAt = c.now();
      return transfer;
    },
  };
}
