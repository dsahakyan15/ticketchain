interface AxisOptions {
  labels: string[];
  height: number;
}

export interface BarOptions extends AxisOptions {
  values: number[];
  tickFormat: (value: number) => string;
  xAt: number[];
}

export interface LineOptions extends AxisOptions {
  series: { name: string; values: number[]; colour: string; dash?: boolean }[];
  format: (value: number) => string;
}

function svg<K extends keyof SVGElementTagNameMap>(
  parent: Element,
  tag: K,
  attrs: Record<string, string | number>,
) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs))
    node.setAttribute(key, String(value));
  parent.appendChild(node);
  return node;
}

function measure(parent: SVGSVGElement, label: string) {
  const text = svg(parent, "text", {
    "font-size": 12,
    "font-weight": 400,
    visibility: "hidden",
  });
  text.textContent = label;
  let width = 0;
  try {
    width = text.getComputedTextLength();
  } catch {
    // Hidden charts may not have font metrics yet.
  }
  text.remove();
  return width > 0 ? width : label.length * 12 * 0.56;
}

// Round ticks with a little headroom, even for periods without sales.
function ticks(min: number, max: number) {
  if (max === min) max = min + 1;
  const raw = (max - min) / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || 10 * mag;
  const lo = Math.floor(min / step) * step;
  let hi = Math.ceil(max / step) * step;
  if (hi <= max) hi += step;
  const out = [];
  for (let v = lo; v <= hi + step / 2; v += step) out.push(+v.toFixed(10));
  return out;
}

// Keep the dates evenly spaced. Prefer a step that includes the last date
// if that still fills most of the available label positions.
function dateIndices(labels: string[], span: number) {
  const n = labels.length;
  if (n <= 1) return n ? [0] : [];
  const longest = Math.max(...labels.map((label) => label.length));
  const cap = Math.max(2, Math.min(8, Math.floor(span / (longest * 7 + 18))));
  let step = Math.ceil(n / cap);
  for (let k = step; k < n; k++) {
    if (Math.ceil(n / k) < Math.max(3, Math.ceil(cap * 0.6))) break;
    if ((n - 1) % k === 0) {
      step = k;
      break;
    }
  }
  const indices = [];
  for (let i = 0; i < n; i += step) indices.push(i);
  return indices;
}

const top = 8;
const bottom = 26;

function axes(el: HTMLDivElement, options: BarOptions | LineOptions) {
  const { labels, height } = options;
  const bars = "values" in options;
  const values = bars ? options.values : options.series.flatMap((s) => s.values);
  const yt = ticks(bars ? 0 : Math.min(0, ...values), Math.max(...values));
  const tick = bars ? options.tickFormat : options.format;
  const width = Math.max(240, el.clientWidth || 600);
  el.replaceChildren();
  const canvas = svg(el, "svg", {
    viewBox: `0 0 ${width} ${height}`,
    width: "100%",
    height,
    role: "img",
    style: "display:block;overflow:visible;font-variant-numeric:tabular-nums",
  });
  const left = 12 + Math.max(...yt.map((v) => measure(canvas, tick(v))));
  const span = width - left;
  const band = span / labels.length;
  const x = bars
    ? (i: number) => left + band * i + band / 2
    : (i: number) => left + (i * span) / Math.max(1, labels.length - 1);
  const y = (v: number) =>
    top + (height - top - bottom) * (1 - (v - yt[0]) / (yt.at(-1)! - yt[0]));
  const g = svg(canvas, "g", {});
  const style = getComputedStyle(el);
  const colour = (name: string, fallback: string) =>
    style.getPropertyValue(name).trim() || fallback;
  const grid = colour("--grid", "#e8e8e8");
  const ink = colour("--axis-ink", "#6b6b6b");
  for (const v of yt) {
    const yy = y(v);
    svg(g, "line", {
      x1: left, x2: width, y1: yy, y2: yy,
      stroke: grid, "stroke-width": 1, "shape-rendering": "crispEdges",
    });
    svg(g, "text", {
      x: left - 8, y: yy + 4, "text-anchor": "end", "font-size": 12, fill: ink,
    }).textContent = tick(v);
  }
  const indices = bars ? options.xAt : dateIndices(labels, span);
  for (const i of indices) {
    if (i < 0 || i >= labels.length) continue;
    const label = labels[i];
    const size = measure(canvas, label);
    let offset = size / 2;
    if (!bars && i === 0) offset = 0;
    else if (!bars && i === labels.length - 1) offset = size;
    svg(g, "text", {
      x: Math.max(bars ? 0 : left, Math.min(width - size, x(i) - offset)),
      y: height - bottom + 18, "font-size": 12, fill: ink,
    }).textContent = label;
  }
  return { canvas, g, x, y, width, left, band, ink, colour };
}

export function drawBars(el: HTMLDivElement, options: BarOptions) {
  const { labels, values } = options;
  const { canvas, g, x, y, band, colour } = axes(el, options);
  const width = Math.max(2, band * 0.62);
  const fill = colour("--chart-1", "#2f6fdf");
  const { format } = new Intl.NumberFormat(document.documentElement.lang || "en", {
    maximumFractionDigits: 0,
  });
  values.forEach((value, i) => {
    const bar = svg(g, "rect", {
      x: x(i) - width / 2,
      y: y(value),
      width,
      height: Math.max(0, y(0) - y(value)),
      fill,
      "shape-rendering": "crispEdges",
    });
    svg(bar, "title", {}).textContent = `${labels[i]}: ${format(value)}`;
  });
  canvas.setAttribute(
    "aria-label",
    `${labels.length} bars from ${labels[0]} to ${labels.at(-1)}; highest ${format(Math.max(...values))}`,
  );
}

export function drawLines(el: HTMLDivElement, options: LineOptions) {
  const { labels, series, height, format } = options;
  const { canvas, g, x, y, width, left, ink, colour } = axes(el, options);
  for (const line of series) {
    const d = line.values.map((v, i) =>
      `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`,
    ).join("");
    svg(g, "path", {
      d, fill: "none", stroke: line.colour, "stroke-width": 2,
      "stroke-linejoin": "round", "stroke-linecap": "round",
    });
  }
  const last = series[0].values.at(-1);
  canvas.setAttribute(
    "aria-label",
    `${series.map((s) => s.name).join(", ")}, ${labels[0]} to ${labels.at(-1)}; latest ${last == null ? "no data" : format(last)}`,
  );

  // One transparent surface handles pointer events for all series.
  const rule = svg(g, "line", {
    y1: top, y2: height - bottom, stroke: ink, "stroke-width": 1, opacity: 0,
  });
  const dots = series.map((line) =>
    svg(g, "circle", {
      r: 3.5, fill: colour("--surface", "#fff"), stroke: line.colour,
      "stroke-width": 2, opacity: 0,
    }),
  );
  const hit = svg(canvas, "rect", {
    x: left, y: top, width: width - left, height: height - top - bottom,
    fill: "transparent",
  });
  const tip = document.createElement("div");
  tip.className = "chart-tip";
  el.append(tip);
  let shown: number | undefined;
  hit.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * width;
    const nearest = Math.round(((px - left) / (width - left)) * (labels.length - 1));
    const i = Math.max(0, Math.min(labels.length - 1, nearest));
    if (shown === i) return;
    shown = i;
    const pos = String(x(i));
    rule.setAttribute("x1", pos);
    rule.setAttribute("x2", pos);
    rule.setAttribute("opacity", "0.35");
    const date = document.createElement("div");
    date.textContent = labels[i];
    tip.replaceChildren(date);
    series.forEach((line, k) => {
      const value = line.values[i];
      dots[k].setAttribute("cx", pos);
      dots[k].setAttribute("cy", String(y(value)));
      dots[k].setAttribute("opacity", "1");
      const row = document.createElement("div");
      const amount = document.createElement("b");
      amount.textContent = format(value);
      row.append(amount, " " + line.name);
      tip.append(row);
    });
    const offset = Math.min((x(i) / width) * rect.width + 12, rect.width - tip.offsetWidth - 4);
    tip.style.left = `${Math.max(0, offset)}px`;
    tip.style.top = "0px";
    tip.style.opacity = "1";
  });
  hit.addEventListener("pointerleave", () => {
    shown = undefined;
    tip.style.opacity = "0";
    rule.setAttribute("opacity", "0");
    dots.forEach((d) => d.setAttribute("opacity", "0"));
  });
}
