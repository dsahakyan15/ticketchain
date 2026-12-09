import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";

const MagicRings = lazy(() => import("@/shared/ui/react-bits/MagicRings.jsx"));

const artwork = "/images/studio/printed-ticket.jpg";
const width = 1178,
  height = 402,
  seam = 888;
const tearComplete = 0.68;
const tearDuration = 950;
const mendDuration = 650;
// Start the page flip while the stub is still falling, so the gesture feels immediate.
const advanceAt = 0.72;
const gestureThreshold = 6;
const scrollKeys = new Set(["ArrowDown", "PageDown", " ", "Spacebar"]);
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
  const [effectsEnabled, setEffectsEnabled] = useState(false);
  const [dark, setDark] = useState(
    () => document.documentElement.dataset.theme === "dark",
  );
  useEffect(() => {
    const html = document.documentElement;
    const observer = new MutationObserver(() =>
      setDark(html.dataset.theme === "dark"),
    );
    observer.observe(html, { attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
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
    // Progress runs 0 -> 1 while tearing and back to 0 when the visitor returns.
    let progress = 0,
      target = 0,
      lastTime: number | undefined;
    let advanced = true;
    let locked = false;
    let unlockTimer = 0;
    let touchY: number | undefined;
    let lastScroll = window.scrollY;
    let skippingToSection = false;
    const atTop = () => scene.getBoundingClientRect().top >= -2;
    const canTear = () =>
      !reduced.matches && !locked && target === 0 && atTop();
    function syncAnchor() {
      const anchor = document.getElementById(location.hash.slice(1));
      skippingToSection = !!anchor && !scene.contains(anchor);
    }
    function unlock() {
      locked = false;
      clearTimeout(unlockTimer);
      window.removeEventListener("scrollend", unlock);
    }
    function startTear() {
      target = 1;
      advanced = false;
      locked = true;
      schedule();
    }
    function advance() {
      advanced = true;
      const about = document.getElementById("platform");
      if (!about) return unlock();
      const mast = document.querySelector<HTMLElement>(".studio-mast");
      const top =
        about.getBoundingClientRect().top - (mast?.offsetHeight ?? 0);
      if (top <= 2) return unlock();
      window.addEventListener("scrollend", unlock);
      unlockTimer = window.setTimeout(unlock, 1100);
      window.scrollTo({ top: window.scrollY + top, behavior: "smooth" });
    }
    function onWheel(event: WheelEvent) {
      if (locked) return event.preventDefault();
      if (event.deltaY > 0 && canTear()) {
        event.preventDefault();
        startTear();
      }
    }
    function onTouchStart(event: TouchEvent) {
      touchY = event.touches[0]?.clientY;
    }
    function onTouchMove(event: TouchEvent) {
      if (locked) return event.preventDefault();
      const y = event.touches[0]?.clientY;
      if (touchY === undefined || y === undefined || !canTear()) return;
      if (touchY - y > 0) event.preventDefault();
      if (touchY - y > gestureThreshold) startTear();
    }
    function onKey(event: KeyboardEvent) {
      if (!scrollKeys.has(event.key) || event.shiftKey || event.altKey) return;
      const el = event.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, button, [contenteditable]")) return;
      if (locked) return event.preventDefault();
      if (canTear()) {
        event.preventDefault();
        startTear();
      }
    }
    function onScroll() {
      const scroll = window.scrollY;
      const down = scroll - lastScroll;
      lastScroll = scroll;
      if (down < 0) skippingToSection = false;
      if (reduced.matches || locked) return;
      // The scrollbar cannot be intercepted: a small drag still starts the flip.
      if (
        down > 0 && target === 0 && !skippingToSection &&
        scroll - down <= 2 && scroll < scene.offsetHeight * 0.5
      ) {
        startTear();
        return;
      }
      // Coming back to the first section mends the ticket for the next flip.
      if (target === 1 && advanced && atTop()) {
        target = 0;
        schedule();
      }
    }
    function draw(time: number) {
      request = 0;
      if (!sheets || !ctx) return;
      if (reduced.matches) {
        progress = target = 0;
        lastTime = undefined;
      } else if (progress !== target) {
        const step = lastTime === undefined ? 0 : time - lastTime;
        progress =
          target > progress
            ? Math.min(target, progress + step / tearDuration)
            : Math.max(target, progress - step / mendDuration);
        lastTime = progress === target ? undefined : time;
        if (progress !== target) schedule();
      }
      if (!advanced && progress >= advanceAt) advance();
      const p = progress;
      scene.dataset.progress = p.toFixed(3);
      scene.dataset.ticketPhase =
        p === 0 && target === 0 ? "intact"
          : p < tearComplete ? (target ? "tearing" : "mending") : "detached";
      const box = scene.getBoundingClientRect();
      const vw = surface.clientWidth,
        vh = surface.clientHeight;
      if (box.bottom < 0 || box.top > vh) return;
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
      const tear = ease(p / tearComplete);
      const release = ease((p - tearComplete) / (1 - tearComplete));
      const x = (vw - width * scale) / 2,
        y = (vh - height * scale) / 2;
      const bodyX = x - release * 34 * scale;
      const bodyY = y - p * vh * 0.14;
      ctx.translate(bodyX, bodyY);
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
    syncAnchor();
    const active = { passive: false } as const;
    window.addEventListener("hashchange", syncAnchor);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, active);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, active);
    window.addEventListener("keydown", onKey);
    function updateMotionPreference() {
      if (reduced.matches) unlock();
      setEffectsEnabled(!reduced.matches);
      schedule();
    }
    updateMotionPreference();
    reduced.addEventListener("change", updateMotionPreference);
    return () => {
      disposed = true;
      cancelAnimationFrame(request);
      unlock();
      observer.disconnect();
      window.removeEventListener("hashchange", syncAnchor);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
      reduced.removeEventListener("change", updateMotionPreference);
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
        <div className="ticket-ring-layer" aria-hidden="true">
          {effectsEnabled && (
            <Suspense fallback={null}>
              <MagicRings
                // The shader is compiled per theme, so remount on a theme switch.
                key={dark ? "dark" : "light"}
                color={dark ? "#8f5cff" : "#783cff"}
                colorTwo="#da79ff"
                theme={dark ? "dark" : "light"}
                ringCount={4}
                speed={0.42}
                lineThickness={4.2}
                glow={1.4}
                baseRadius={0.34}
                radiusStep={0.17}
                expansion={0.1}
                tilt={23}
                opacity={1}
                clickBurst={false}
                intro={false}
                maxDevicePixelRatio={1.25}
              />
            </Suspense>
          )}
        </div>
        <img
          className="ticket-fallback"
          src={artwork}
          alt="Interstellar · Cinema Moscow · 18.12.2026 · 19:30 · Շարք B, տեղ 12"
          loading="eager"
        />
        <canvas ref={canvas} className="ticket-tear-canvas" aria-hidden="true" />
        <a className="studio-skip" href="#all-events">
          Դեպի միջոցառումներ <ArrowDown size={17} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
