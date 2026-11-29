import { useEffect, useState } from "react";
import { ProgressRing } from "@/components/ui";
export function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = window.setInterval(update, 100);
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
export const secondsRemaining = (now: number) => (15000 - (now % 15000)) / 1000;
export default function Countdown({ now }: { now: number }) {
  const left = secondsRemaining(now);
  return (
    <div className="r04-clock">
      <ProgressRing
        value={left}
        max={15}
        size={64}
        label="Մինչև QR-ի թարմացումը"
      >
        <b style={{ fontVariantNumeric: "tabular-nums" }}>
          {Math.ceil(left)} վ
        </b>
      </ProgressRing>
      <span>Մինչև կոդի թարմացումը</span>
    </div>
  );
}
