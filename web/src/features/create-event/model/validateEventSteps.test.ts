import { expect, it } from "vitest";
import type { EventDraft } from "@/store/types";
import { validateEventSteps } from "./validateEventSteps";

const group = { id: "floor", name: "Floor", supply: 15000, price: 5000, resaleMin: 1100 };
const draft: EventDraft = {
  title: "Rehearsal", type: "Concert", city: "Yerevan", venue: "Hall",
  kind: "ga", startsAt: 2000, endsAt: 3000, salesStart: 1000,
  tone: "#245342", description: "", limit: 40, souvenirDiscount: 0,
  groups: [group],
};
const options = { creating: true, locked: false, nowSales: true };

it("checks a start time again at publication and identifies the basics step", () => {
  expect(validateEventSteps(draft, options, 1999)[0]).toEqual({});
  expect(validateEventSteps(draft, options, 2000)[0]).toHaveProperty("startsAt");
});

it("reports the category taking total capacity beyond the venue limit", () => {
  const balcony = { ...group, id: "balcony", supply: 5000 };
  const event = { ...draft, groups: [group, balcony] };
  expect(validateEventSteps(event, options, 1000)[1]).toEqual({});
  balcony.supply += 1;
  expect(validateEventSteps(event, options, 1000)[1]).toHaveProperty("balconysupply");
});
