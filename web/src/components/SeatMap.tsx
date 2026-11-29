import type { Event, Seat, SeatAvailability } from "@/store/types";
const key = (s: Seat) => `${s.groupId}:${s.row}:${s.seat}`;
const labels = {
  free: "Ազատ",
  sold: "Վաճառված",
  held: "Ամրագրված",
  heldByMe: "Իմ ամրագրումը",
  selected: "Ձեր ընտրածը",
};
const colors = {
  free: "var(--seat-free)",
  sold: "var(--seat-taken)",
  held: "var(--muted)",
  heldByMe: "var(--accent)",
  selected: "var(--accent)",
};
export default function SeatMap({
  event,
  seats,
  selected,
  limit,
  disabled,
  onToggle,
}: {
  event: Event;
  seats: SeatAvailability[];
  selected: Seat[];
  limit: number;
  disabled?: boolean;
  onToggle: (s: Seat) => void;
}) {
  const selectedKeys = new Set(selected.map(key));
  return (
    <>
      <div className="panel" style={{ textAlign: "center", marginBottom: 16 }}>
        Բեմ
      </div>
      <div style={{ overflow: "auto", maxHeight: 520 }}>
        {event.groups.map((g) => (
          <section key={g.id} aria-label={g.name} style={{ marginBottom: 24 }}>
            <h3>{g.name}</h3>
            {Array.from({ length: g.rows ?? 0 }, (_, r) => (
              <div
                key={r}
                style={{
                  display: "flex",
                  gap: 5,
                  marginTop: 5,
                  width: "max-content",
                }}
              >
                <span
                  className="muted"
                  style={{ width: 28, alignSelf: "center" }}
                >
                  {r + 1}
                </span>
                {seats
                  .filter((s) => s.groupId === g.id && s.row === r + 1)
                  .map((s) => {
                    const chosen = selectedKeys.has(key(s));
                    const status = chosen ? "selected" : s.status;
                    const label = `${g.name}, ${s.row} շարք, ${s.seat} տեղ · ${labels[status]}`;
                    return (
                      <button
                        key={key(s)}
                        type="button"
                        className="btn seat"
                        aria-label={label}
                        title={label}
                        aria-pressed={chosen}
                        disabled={
                          disabled ||
                          s.status !== "free" ||
                          (!chosen && selected.length >= limit)
                        }
                        onClick={() => onToggle(s)}
                        style={{
                          width: 32,
                          height: 36,
                          minWidth: 32,
                          padding: 0,
                          background: colors[status],
                          color: chosen ? "var(--ground)" : "var(--text)",
                          border: "1px solid var(--control)",
                        }}
                      >
                        {s.seat}
                      </button>
                    );
                  })}
              </div>
            ))}
          </section>
        ))}
      </div>
      <div className="legend">
        {Object.entries(labels).map(([status, label]) => (
          <span key={status}>
            <i
              style={{
                background: colors[status as keyof typeof colors],
                outline: "1px solid var(--control)",
              }}
            />
            {label}
          </span>
        ))}
      </div>
    </>
  );
}
