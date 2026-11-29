import { useState } from "react";
import type { Event, Seat, SeatAvailability } from "@/store/types";
import { Button } from "@/components/ui";
import "./SeatMap.css";
const key = (s: Seat) => `${s.groupId}:${s.row}:${s.seat}`;
const labels = {
  free: "Ազատ",
  sold: "Վաճառված",
  held: "Ամրագրված",
  heldByMe: "Իմ ամրագրումը",
  selected: "Ձեր ընտրածը",
};
const symbols = {
  free: "",
  sold: "×",
  held: "…",
  heldByMe: "◆",
  selected: (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="m5 12 4 4L19 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  ),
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
  const [zoom, setZoom] = useState(1);
  const selectedKeys = new Set(selected.map(key));
  return (
    <div className="r03-seatmap">
      <div className="r03-map-tools">
        <span className="muted">Շարժեք սխեման՝ տեղերը տեսնելու համար</span>
        <div>
          <Button
            aria-label="Փոքրացնել սխեման"
            disabled={zoom <= 1}
            onClick={() => setZoom((z) => z - 0.25)}
          >
            −
          </Button>
          <span>{Math.round(zoom * 100)}%</span>
          <Button
            aria-label="Մեծացնել սխեման"
            disabled={zoom >= 1.5}
            onClick={() => setZoom((z) => z + 0.25)}
          >
            +
          </Button>
        </div>
      </div>
      <div className="r03-stage">Բեմ</div>
      <div
        className="r03-map-viewport"
        tabIndex={0}
        role="region"
        aria-label="Դահլիճի շարժվող սխեմա"
      >
        <div
          className="r03-map-canvas"
          style={{ "--seat-size": `${44 * zoom}px` } as React.CSSProperties}
        >
          {event.groups.map((g) => (
            <section key={g.id} aria-label={g.name}>
              <h3>{g.name}</h3>
              {Array.from({ length: g.rows ?? 0 }, (_, r) => (
                <div className="r03-seat-row" key={r}>
                  <span className="r03-row-number">{r + 1}</span>
                  {seats
                    .filter((s) => s.groupId === g.id && s.row === r + 1)
                    .map((s) => {
                      const chosen = selectedKeys.has(key(s));
                      const status = chosen ? "selected" : s.status;
                      const label = `${g.name}, ${s.row} շարք, ${s.seat} տեղ · ${labels[status]}`;
                      return (
                        <Button
                          key={key(s)}
                          className={`r03-seat r03-seat-${status}`}
                          aria-label={label}
                          title={label}
                          aria-pressed={chosen}
                          disabled={
                            disabled ||
                            s.status !== "free" ||
                            (!chosen && selected.length >= limit)
                          }
                          onClick={() => onToggle(s)}
                        >
                          {symbols[status] || s.seat}
                        </Button>
                      );
                    })}
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
      <div className="r03-legend">
        {Object.entries(labels).map(([status, label]) => (
          <span key={status}>
            <i aria-hidden="true" className={`r03-seat-${status}`}>
              {symbols[status as keyof typeof symbols] || "○"}
            </i>
            {label}
          </span>
        ))}
      </div>
      {selected.length >= limit && (
        <p className="muted" role="status">
          Տոմսերի լիմիտը՝ {limit}։
        </p>
      )}
    </div>
  );
}
