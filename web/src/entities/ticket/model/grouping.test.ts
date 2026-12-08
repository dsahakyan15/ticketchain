import { expect, it } from "vitest";
import type { Event, Ticket } from "@/store/types";
import { groupTickets, type OwnedTicketRow } from "./grouping";

const screening = { id: "screening", title: "Interstellar", startsAt: 2000, endsAt: 3000 } as Event;
const encore = { ...screening, id: "encore", startsAt: 5000, endsAt: 6000 };
const seat = (id: string, event: Event, seatNumber: number, status: Ticket["status"] = "Active"): OwnedTicketRow => ({
  event,
  pass: null,
  ticket: {
    id,
    eventId: event.id,
    status,
    place: { groupId: "standard", row: 2, seat: seatNumber },
  } as Ticket,
});

it("groups distinct seats by event ID, including screenings with the same title", () => {
  const first = seat("one", screening, 10);
  const second = seat("two", screening, 11, "Listed");
  const other = seat("three", encore, 10);
  expect(groupTickets([first, other, second], "upcoming", 1000)).toEqual([
    { event: screening, rows: [first, second] },
    { event: encore, rows: [other] },
  ]);
});

it("separates used and refunded seats from an active seat in the same screening", () => {
  const active = seat("active", screening, 10);
  const used = seat("used", screening, 11, "Burned");
  const refunded = seat("refunded", screening, 12);
  refunded.ticket.refunded = true;
  expect(groupTickets([active, used, refunded], "past", 1000)).toEqual([
    { event: screening, rows: [used, refunded] },
  ]);
  expect(groupTickets([active, used, refunded], "upcoming", 1000)).toEqual([
    { event: screening, rows: [active] },
  ]);
});
