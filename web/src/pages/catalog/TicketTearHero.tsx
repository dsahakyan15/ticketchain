import { useEffect, useRef } from "react";

const artwork = "/images/studio/printed-ticket.jpg";
const width = 1178,
  height = 402,
  seam = 888;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};

// Both edges are cut from the same sheet. The matching fibres only become visible
// behind the moving tear front, and the printed dots stay registered below it.
function pieces(image: HTMLImageElement) {
  const cuts = Array.from({ length: 102 }, (_, i) => [
    seam + Math.sin(i * 2.7) * 1.65 + Math.sin(i * 0.91),
    (i * height) / 101,
  ]);
  return [false, true].map((stub) => {
    const sheet = document.createElement("canvas");
    sheet.width = width;
    sheet.height = height;
    const ctx = sheet.getContext("2d")!;
    ctx.beginPath();
    ctx.moveTo(stub ? width : 0, 0);
    cuts.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(stub ? width : 0, height);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(image, 0, 0, width, height);
    ctx.globalCompositeOperation = "destination-out";
    for (const y of [0, height]) {
      ctx.beginPath();
      ctx.arc(seam, y, 17, 0, Math.PI * 2);
      ctx.fill();
    }
    return sheet;
  });
}

export default function TicketTearHero() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const scene = root.current!,
      surface = canvas.current!;
    const ctx = surface.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const image = new Image();
    let sheets: HTMLCanvasElement[] | undefined;
    let request = 0,
      disposed = false;
    function draw() {
      request = 0;
      if (!sheets || !ctx) return;
      const box = scene.getBoundingClientRect();
      const vw = surface.clientWidth,
        vh = surface.clientHeight;
      if (box.bottom < 0 || box.top > vh) return;
      const p = reduced.matches
        ? 0
        : clamp(-box.top / Math.max(1, box.height - vh));
      scene.dataset.progress = p.toFixed(3);
      const dpr = Math.min(devicePixelRatio || 1, 2);
      if (
        surface.width !== Math.round(vw * dpr) ||
        surface.height !== Math.round(vh * dpr)
      ) {
        surface.width = Math.round(vw * dpr);
        surface.height = Math.round(vh * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      const scale = Math.min(
        (vw * (vw < 650 ? 0.88 : 0.77)) / width,
        1.12,
        (vh * 0.6) / height,
      );
      const motion = vw < 650 ? 0.52 : 0.9;
      const tear = ease((p - 0.035) / 0.62);
      const release = ease((p - 0.59) / 0.41);
      const x = (vw - width * scale) / 2,
        y = (vh - height * scale) / 2;
      ctx.translate(x - release * 34 * scale, y - p * vh * 0.14);
      ctx.scale(scale, scale);
      ctx.drawImage(sheets[0], 0, 0);
      // Warp only the separated rows of the stub. Rows below the front stay
      // attached; after detachment the whole stub follows one rigid transform.
      ctx.translate(
        release * motion * Math.min(120, (vw * 0.1) / scale),
        release * 124,
      );
      ctx.translate(seam, height);
      ctx.rotate(release * motion * 0.205);
      ctx.translate(-seam, -height);
      if (tear === 0 || release === 1) {
        ctx.drawImage(sheets[1], 0, 0);
        scene.classList.add("ticket-painted");
        return;
      }
      const start = seam - 5,
        stubWidth = width - start;
      for (let row = 0; row < height; row += 2) {
        const gap = Math.max(0, tear - row / height);
        const bend = gap * (1 - release);
        const band = Math.min(2, height - row);
        ctx.save();
        ctx.translate(102 * motion * bend, 7 * bend);
        ctx.translate(seam, row);
        ctx.transform(1, 0.12 * bend, 0, 1, 0, 0);
        ctx.translate(-seam, -row);
        ctx.drawImage(
          sheets[1],
          start,
          row,
          stubWidth,
          band,
          start,
          row,
          stubWidth,
          band + 0.35,
        );
        ctx.restore();
      }
      scene.classList.add("ticket-painted");
    }
    function schedule() {
      if (!request && !disposed) request = requestAnimationFrame(draw);
    }
    image.onload = () => {
      if (!disposed) {
        sheets = pieces(image);
        schedule();
      }
    };
    image.src = artwork;
    const observer = new ResizeObserver(schedule);
    observer.observe(surface);
    window.addEventListener("scroll", schedule, { passive: true });
    reduced.addEventListener("change", schedule);
    return () => {
      disposed = true;
      cancelAnimationFrame(request);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, []);
  return (
    <section
      ref={root}
      className="studio-intro"
      id="ticket-tear"
      aria-label="Interstellar · Cinema Moscow"
    >
      <div className="studio-stage">
        <div aria-hidden="true" className="studio-light" />
        <img
          className="ticket-fallback"
          src={artwork}
          alt="Interstellar · Cinema Moscow · 18.12.2026 · 19:30 · Շարք B, տեղ 12"
          fetchPriority="high"
        />
        <canvas ref={canvas} aria-hidden="true" />
        <a className="studio-skip" href="#all-events">
          Դեպի միջոցառումներ ↓
        </a>
      </div>
    </section>
  );
}
