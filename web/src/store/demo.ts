import { seed } from "./seed";
import { purchase, settle } from "./local/purchase";
import { resale } from "./local/resale";
import type { Context } from "./local/core";

/** Starting positions for the local rehearsal. Use normal checkout so balances, mail and history agree. */
export function presentationSeed(now: number) {
  const state = seed(now);
  for (const user of state.users.filter((user) => user.demo)) {
    user.email = user.id + "@example.test";
  }
  const event = state.events.find((event) => event.id === "interstellar")!;
  if (now >= event.startsAt) {
    const duration = event.endsAt - event.startsAt;
    const localDay = Math.floor((now + 4 * 3600000) / 86400000);
    event.startsAt = (localDay + 9) * 86400000 + (15 * 60 + 30) * 60000;
    event.endsAt = event.startsAt + duration;
  }
  event.salesStart = Math.min(event.salesStart, now - 60000);
  const context: Context = { s: state, now: () => now - 2000, adminEmails: [] };
  const checkout = purchase(context);
  for (const [buyer, places] of [["aram", [9, 10, 11]], ["lilit", [8]]] as const) {
    state.sessionId = buyer;
    const hold = checkout.createHold({
      eventId: event.id,
      seats: places.map((seat) => ({ groupId: "standard", row: 2, seat })),
    });
    const transaction = checkout.pay(hold.id, { walletSignature: "demo" });
    settle(context, transaction);
    if (buyer === "lilit") {
      resale(context).listTicket(transaction.ticketIds[0], 4900);
    }
  }
  state.sessionId = null;
  return state;
}
