const letteredRows = ["A", "B", "C", "D", "E"];

/** The demo cinema plan labels rows without changing numeric inventory positions. */
export function eventSeatRow(eventId: string | undefined, row: number): string {
  return eventId === "interstellar" ? letteredRows[row - 1] ?? String(row) : String(row);
}
