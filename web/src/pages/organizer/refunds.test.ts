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
  s.sessionId = "aram";
  expect(() => api.eventRefundSummary(e.id)).toThrow();
});
