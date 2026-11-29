import { expect, it } from "vitest";
import { seed } from "@/store/seed";
import { events } from "@/store/local/events";
import type { Context } from "@/store/local/core";
it("quotes current-owner payments, excludes refunded tickets and requires ownership", () => {
  const s = seed();
  const e = s.events[0];
  s.sessionId = e.organizerId;
  const tickets = s.tickets.filter((t) => t.eventId === e.id);
  tickets[0].paid = 27900;
  tickets[1].refunded = true;
  const api = events({ s, now: Date.now, adminEmails: [] } as Context);
  const current = tickets.filter((t) => !t.refunded);
  expect(api.eventRefundSummary(e.id)).toEqual({
    count: current.length,
    amount: current.reduce((n, t) => n + t.paid, 0),
  });
  const quoted = api.eventRefundSummary(e.id);
  const balanceBefore = s.users.reduce((sum, u) => sum + u.balance, 0);
  api.cancelEvent(e.id);
  expect(api.eventRefundSummary(e.id)).toEqual({ count: 0, amount: 0 });
  expect(
    (s.users.reduce((sum, u) => sum + u.balance, 0) - balanceBefore) * 390,
  ).toBeCloseTo(quoted.amount);
  expect(
    s.mails.filter(
      (m) =>
        m.subject.includes("Չեղարկված է") &&
        current.some((t) => t.id === m.ticketId),
    ),
  ).toHaveLength(quoted.count);
  expect(
    s.mails.find(
      (m) => m.ticketId === tickets[0].id && m.subject.includes("Չեղարկված է"),
    ),
  ).toMatchObject({ userId: tickets[0].ownerId, token: "" });
  s.sessionId = "aram";
  expect(() => api.eventRefundSummary(e.id)).toThrow();
});
