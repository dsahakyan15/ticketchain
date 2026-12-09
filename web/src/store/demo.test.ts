import { expect, it } from "vitest";
import { presentationSeed } from "./demo";
import { mergeStudioSeedEvents } from "./seed";

it("keeps the full defence programme bookable on a fresh rehearsal after the original opening night", () => {
  const now = Date.parse("2027-01-02T12:00:00+04:00");
  const state = presentationSeed(now);
  const shows = ["interstellar", "hans-zimmer-live", "dune-part-three", "avengers-doomsday"]
    .map(id => state.events.find(event => event.id === id)!);
  for (const show of shows) {
    expect(show.salesStart).toBeLessThan(now);
    expect(show.startsAt).toBeGreaterThan(now);
  }
  expect(state.tickets.filter(ticket => ticket.eventId === "interstellar" && ticket.ownerId === "aram")).toHaveLength(3);
  const startTimes = shows.map(show => show.startsAt);
  mergeStudioSeedEvents(state, Date.parse("2027-03-01T12:00:00+04:00"));
  expect(shows.map(show => state.events.find(event => event.id === show.id)?.startsAt)).toEqual(startTimes);
});
