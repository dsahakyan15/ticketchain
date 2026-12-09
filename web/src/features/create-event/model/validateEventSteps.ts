import type { EventDraft } from "@/store/types";
import {
  MAX_EVENT_CAPACITY,
  MAX_GROUP_PRICE,
  MAX_TRANSFER_RECIPIENT_TICKETS,
} from "@/entities/event/model/limits";

type FieldErrors = Record<string, string>;

export function validateEventSteps(
  draft: EventDraft,
  { creating, locked, nowSales }: { creating: boolean; locked: boolean; nowSales: boolean },
  now: number,
): [FieldErrors, FieldErrors, FieldErrors] {
  const basic: FieldErrors = {};
  const seats: FieldErrors = {};
  const sale: FieldErrors = {};
  const required = "Լրացրեք դաշտը";

  if (!draft.title.trim()) basic.title = required;
  if (locked) return [basic, seats, sale];

  for (const key of ["venue", "city", "type"] as const) {
    if (!draft[key].trim()) basic[key] = required;
  }
  if (!Number.isFinite(draft.startsAt) || (creating && draft.startsAt <= now))
    basic.startsAt = "Ընտրեք ապագա ժամը";
  if (!Number.isFinite(draft.endsAt) || draft.endsAt <= draft.startsAt)
    basic.endsAt = "Ավարտը պետք է լինի սկզբից հետո";

  let capacity = 0;
  for (const group of draft.groups) {
    if (!group.name.trim()) seats[group.id + "name"] = required;
    const counts = draft.kind === "seated" ? (["rows", "seats"] as const) : (["supply"] as const);
    for (const field of counts) {
      const count = group[field];
      if (count == null || !Number.isSafeInteger(count) || count < 1)
        seats[group.id + field] = "Մուտքագրեք դրական ամբողջ թիվ";
    }
    capacity += group.supply;
    if (capacity > MAX_EVENT_CAPACITY) {
      const field = draft.kind === "seated" ? "seats" : "supply";
      seats[group.id + field] = "Ընդհանուր տարողությունը՝ առավելագույնը 20 000 տեղ։";
    }
    if (!Number.isSafeInteger(group.price) || group.price < 1100 || group.price > MAX_GROUP_PRICE)
      seats[group.id + "price"] = "Մուտքագրեք 1 100–100 000 000 ֏։";
    if (!Number.isSafeInteger(group.resaleMin) || group.resaleMin < 1100 || group.resaleMin > group.price + 10000)
      seats[group.id + "resaleMin"] = "1 100 ֏-ից մինչև գին + 10 000 ֏";
  }

  const salesStart = nowSales ? now : draft.salesStart;
  if (!Number.isFinite(salesStart) || salesStart > draft.startsAt)
    sale.salesStart = "Վաճառքը՝ ոչ ուշ, քան սկիզբը";
  if (!Number.isInteger(draft.limit) || draft.limit < 1 || draft.limit > MAX_TRANSFER_RECIPIENT_TICKETS)
    sale.limit = "Ընտրեք 1–" + MAX_TRANSFER_RECIPIENT_TICKETS + " տոմս";
  if (!Number.isFinite(draft.souvenirDiscount) || draft.souvenirDiscount < 0 || draft.souvenirDiscount > 0.9)
    sale.souvenirDiscount = "Ընտրեք 0–90%";

  return [basic, seats, sale];
}
