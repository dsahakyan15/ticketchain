import { useEffect, useRef, useState } from "react";
import type { Event, Seat, SeatAvailability } from "@/store/types";
import { Minus, Plus } from "lucide-react";
import { Button, Price, Select } from "@/components/ui";
import { eventSeatRow } from "./eventSeatRow";
import "./SeatMap.css";
const key = (s: Seat) => `${s.groupId}:${s.row}:${s.seat}`;
const labels = {
  free: "Ազատ",
  sold: "Վաճառված",
  held: "Ամրագրված",
  heldByMe: "Իմ ամրագրումը",
  selected: "Ձեր ընտրածը",
};
const colors = ["var(--accent)", "var(--chart-2)", "var(--warning)"];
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
  const [width, setWidth] = useState(320);
  const viewport = useRef<HTMLDivElement>(null);
  const pinch = useRef<{ distance: number; zoom: number }>();
  const [groupId, setGroupId] = useState(event.groups[0]?.id);
  const [row, setRow] = useState(1);
  const [seat, setSeat] = useState(1);
  const group = event.groups.find((g) => g.id === groupId) || event.groups[0];
  const candidate = seats.find(
    (s) => s.groupId === group?.id && s.row === row && s.seat === seat,
  );
  const selectedKeys = new Set(selected.map(key));
  const columns = Math.max(1, ...event.groups.map((g) => g.seats || 0));
  const maxPitch = event.id === "interstellar" ? 50 : 36;
  const pitch = Math.min(maxPitch, (width - 40) / columns) * zoom;
  const canToggle = (s: SeatAvailability) =>
    !disabled &&
    s.status === "free" &&
    (selectedKeys.has(key(s)) || selected.length < limit);
  useEffect(() => {
    const node = viewport.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(node);
    const preventNativePinch = (e: TouchEvent) => {
      if (e.touches.length === 2) e.preventDefault();
    };
    node.addEventListener("touchmove", preventNativePinch, { passive: false });
    return () => {
      observer.disconnect();
      node.removeEventListener("touchmove", preventNativePinch);
    };
  }, []);
  return (
    <div className="r03-seatmap">
      <div className="r03-map-tools">
        <Button
          variant="ghost"
          onClick={() => setZoom(1)}
          aria-label="Տեղավորել լայնքով"
        >
          Տեղավորել
        </Button>
        <div>
          <Button
            aria-label="Փոքրացնել սխեման"
            disabled={zoom <= 1}
            onClick={() => setZoom((z) => Math.max(1, z - 0.5))}
          >
            <Minus size={18} aria-hidden="true" />
          </Button>
          <span>{Math.round(zoom * 100)}%</span>
          <Button
            aria-label="Մեծացնել սխեման"
            disabled={zoom >= 4}
            onClick={() => setZoom((z) => Math.min(4, z + 0.5))}
          >
            <Plus size={18} aria-hidden="true" />
          </Button>
        </div>
      </div>
      <details className="r09-seat-finder">
        <summary>Ընտրել շարքով և տեղով</summary>
        <div className="r09-seat-fields">
          <label>
            Գոտի
            <Select
              aria-label="Գոտի"
              value={group.id}
              onChange={(e) => {
                setGroupId(e.target.value);
                setRow(1);
                setSeat(1);
              }}
            >
              {event.groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          </label>
          <label>
            Շարք
            <Select
              aria-label="Շարք"
              value={row}
              onChange={(e) => setRow(+e.target.value)}
            >
              {Array.from({ length: group.rows || 0 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {eventSeatRow(event.id, i + 1)}
                </option>
              ))}
            </Select>
          </label>
          <label>
            Տեղ
            <Select
              aria-label="Տեղ"
              value={seat}
              onChange={(e) => setSeat(+e.target.value)}
            >
              {Array.from({ length: group.seats || 0 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </Select>
          </label>
          <Button
            disabled={!candidate || !canToggle(candidate)}
            onClick={() => {
              if (candidate) onToggle(candidate);
            }}
          >
            {candidate && selectedKeys.has(key(candidate)) ? "Հանել" : "Ընտրել"}
          </Button>
        </div>
        {candidate && (
          <p role="status">
            {group.name}, {eventSeatRow(event.id, row)} շարք, {seat} տեղ ·{" "}
            {
              labels[
                selectedKeys.has(key(candidate)) ? "selected" : candidate.status
              ]
            }
          </p>
        )}
      </details>
      <div className="r03-stage">{event.type === "Կինո" ? "Էկրան" : "Բեմ"}</div>
      <div
        ref={viewport}
        className="r03-map-viewport"
        tabIndex={0}
        role="region"
        aria-label="Դահլիճի շարժվող սխեմա"
        onTouchStart={(e) => {
          if (e.touches.length === 2)
            pinch.current = {
              distance: Math.hypot(
                e.touches[0].clientX - e.touches[1].clientX,
                e.touches[0].clientY - e.touches[1].clientY,
              ),
              zoom,
            };
        }}
        onTouchMove={(e) => {
          if (e.touches.length === 2 && pinch.current) {
            const distance = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY,
            );
            setZoom(
              Math.max(
                1,
                Math.min(
                  4,
                  (pinch.current.zoom * distance) / pinch.current.distance,
                ),
              ),
            );
          }
        }}
        onTouchEnd={() => {
          pinch.current = undefined;
        }}
      >
        <div
          className="r03-map-canvas"
          style={{ "--seat-pitch": `${pitch}px` } as React.CSSProperties}
        >
          {event.groups.map((g, index) => (
            <section
              key={g.id}
              aria-label={g.name}
              style={
                {
                  "--zone-color": colors[index % colors.length],
                } as React.CSSProperties
              }
            >
              <header className="r09-zone-heading">
                <h3>{g.name}</h3>
                <Price amount={g.price || 0} />
                <span>
                  {
                    seats.filter(
                      (s) => s.groupId === g.id && s.status === "free",
                    ).length
                  }{" "}
                  ազատ
                </span>
              </header>
              {event.id === "interstellar" && (
                <div className="r03-seat-row studio-seat-columns" aria-hidden="true">
                  <span className="r03-row-number" />
                  {Array.from({ length: g.seats || 0 }, (_, i) => <span key={i}>{i + 1}</span>)}
                </div>
              )}
              {Array.from({ length: g.rows || 0 }, (_, r) => (
                <div className="r03-seat-row" key={r}>
                  <span className="r03-row-number">{eventSeatRow(event.id, r + 1)}</span>
                  {seats
                    .filter((s) => s.groupId === g.id && s.row === r + 1)
                    .map((s) => {
                      const chosen = selectedKeys.has(key(s)),
                        status = chosen ? "selected" : s.status;
                      const label = `${g.name}, ${eventSeatRow(event.id, r + 1)} շարք, ${s.seat} տեղ · ${labels[status]}`;
                      return (
                        <Button
                          key={key(s)}
                          className={`r03-seat r03-seat-${status}`}
                          aria-label={label}
                          title={label}
                          aria-pressed={chosen}
                          disabled={!canToggle(s)}
                          onClick={() => onToggle(s)}
                        >
                          <span>{s.seat}</span>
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
            <i aria-hidden="true" className={`r03-seat-${status}`} />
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
