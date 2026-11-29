import type { Event, TicketStatus } from "@/store/types";
export const hasStarted = (e: Event, now: number) => now >= e.startsAt;
export const hasEnded = (e: Event, now: number) => now >= e.endsAt;
export const salesOpen = (e: Event, now: number) =>
  !e.cancelled && now >= e.salesStart && !hasStarted(e, now);
// Event dates use Asia/Yerevan (UTC+04), including the end-of-day scan boundary.
export const scanDayEnd = (e: Event) =>
  Math.floor((e.startsAt + 4 * 3600000) / 86400000) * 86400000 +
  86400000 -
  4 * 3600000;
export const scanningOpen = (e: Event, now: number) =>
  !e.cancelled &&
  now >= e.startsAt - 3 * 3600000 &&
  now < Math.min(e.endsAt, scanDayEnd(e));
export const eventStatus = (e: Event, now: number) =>
  e.cancelled
    ? "Չեղարկված"
    : hasEnded(e, now)
      ? "Անցած"
      : hasStarted(e, now)
        ? "Ընթացքում"
        : now < e.salesStart
          ? "Վաճառքը կսկսվի"
          : "Վաճառքում";
export function canTransition(
  from: TicketStatus,
  to: TicketStatus,
  offline = false,
) {
  return (
    !offline &&
    ((from === "Active" && (to === "Listed" || to === "Burned")) ||
      (from === "Listed" && to === "Active"))
  );
}
