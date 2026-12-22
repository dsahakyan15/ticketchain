import { useLayoutEffect, useRef } from "react";
import { drawBars, drawLines, type BarOptions, type LineOptions } from "./engine";
import "./charts.css";

interface ChartProps<T> {
  options: T;
  label: string;
}

// SVG axes depend on both the container width and the loaded font metrics.
function useChart<T>(draw: (el: HTMLDivElement, options: T) => void, options: T) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    let active = true;
    const render = () => {
      if (active) draw(el, options);
    };
    render();
    let width = el.clientWidth;
    const observer = "ResizeObserver" in window
      ? new ResizeObserver(() => {
          if (Math.abs(el.clientWidth - width) > 4) {
            width = el.clientWidth;
            render();
          }
        })
      : undefined;
    observer?.observe(el);
    document.fonts?.ready.then(render);
    document.fonts?.addEventListener?.("loadingdone", render, { once: true });
    return () => {
      active = false;
      observer?.disconnect();
      document.fonts?.removeEventListener?.("loadingdone", render);
      el.replaceChildren();
    };
  }, [draw, options]);
  return ref;
}

export function BarChart({ options, label }: ChartProps<BarOptions>) {
  const ref = useChart(drawBars, options);
  return <div ref={ref} role="img" aria-label={label} />;
}

export function LineChart({ options, label }: ChartProps<LineOptions>) {
  const ref = useChart(drawLines, options);
  return (
    <>
      <div>
        <ul className="chart-legend">
          {options.series.map(({ name, colour, dash }) => (
            <li key={name}>
              <svg width="16" height="12" aria-hidden="true">
                <line
                  x1="0" x2="16" y1="6" y2="6"
                  stroke={colour}
                  strokeWidth="2"
                  strokeDasharray={dash ? "4 3" : undefined}
                />
              </svg>
              {name}
            </li>
          ))}
        </ul>
      </div>
      <div ref={ref} role="img" aria-label={label} style={{ position: "relative" }} />
    </>
  );
}
