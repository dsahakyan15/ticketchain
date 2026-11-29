import { useEffect, useState } from "react";
import { windowIndex } from "@/domain";
export function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = window.setInterval(update, 250);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return now;
}
export default function Countdown({ now }: { now: number }) {
  const left = 15 - (Math.floor(now / 1000) % 15);
  const circumference = 2 * Math.PI * 11;
  return (
    <div className="countdown" style={{ maxWidth: "100%", textAlign: "left" }}>
      <svg viewBox="0 0 28 28" aria-hidden="true" style={{ flexShrink: 0 }}>
        <circle
          cx="14"
          cy="14"
          r="11"
          fill="none"
          stroke="var(--raised)"
          strokeWidth="3"
        />
        <circle
          cx="14"
          cy="14"
          r="11"
          fill="none"
          stroke="var(--chart-1)"
          strokeWidth="3"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - left / 15)}
        />
      </svg>
      <span style={{ whiteSpace: "normal" }}>
        Կոդը կթարմանա <b>{left} վ</b> հետո · պատուհան №{windowIndex(now)}
      </span>
    </div>
  );
}
