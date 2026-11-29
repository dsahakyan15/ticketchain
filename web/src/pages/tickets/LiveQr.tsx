import QrImage from "@/components/QrImage";
import { useNow, secondsRemaining } from "@/components/Countdown";
import { ProgressRing } from "@/components/ui";
export default function LiveQr({ value }: { value: string }) {
  const left = secondsRemaining(useNow());
  return (
    <div className="r04-live">
      <div className="r04-qr-stage">
        <ProgressRing
          value={left}
          max={15}
          size={420}
          shape="rounded-square"
          label="Մինչև QR-ի թարմացումը"
        >
          <QrImage value={value} size={320} />
        </ProgressRing>
      </div>
      <p className="r04-clock">
        <b>{Math.ceil(left)} վ</b> · մինչև կոդի թարմացումը
      </p>
    </div>
  );
}
