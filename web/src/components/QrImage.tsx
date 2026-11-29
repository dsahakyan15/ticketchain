import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Skeleton } from "@/components/ui";
export interface QrImageProps {
  value: string;
  size?: number;
  alt?: string;
}
export default function QrImage({
  value,
  size = 320,
  alt = "Տոմսի QR",
}: QrImageProps) {
  const [result, setResult] = useState<{ value: string; src: string }>();
  const [failed, setFailed] = useState<string>();
  const [previous, setPrevious] = useState<string>();
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(value, {
      width: Math.max(size, 640),
      margin: 4,
      errorCorrectionLevel: "M",
      color: { dark: "#000000", light: "#ffffff" },
    }).then(
      (src) => {
        if (live) {
          setResult((old) => {
            setPrevious(old?.src);
            return { value, src };
          });
          setFailed(undefined);
        }
      },
      () => {
        if (live) setFailed(value);
      },
    );
    return () => {
      live = false;
    };
  }, [value, size]);
  useEffect(() => {
    if (!previous) return;
    const timer = window.setTimeout(() => setPrevious(undefined), 200);
    return () => window.clearTimeout(timer);
  }, [previous]);
  if (failed === value)
    return <p role="alert">QR կոդը հնարավոր չէ ցուցադրել</p>;
  if (!result)
    return (
      <Skeleton width="100%" height={size} aria-label="QR կոդը բեռնվում է" />
    );
  return (
    <div className="r04-code" style={{ maxWidth: size, margin: "auto" }}>
      <img
        key={result.value}
        className="ui-crossfade"
        src={result.src}
        width={size}
        height={size}
        alt={alt}
        style={{
          display: "block",
          width: "100%",
          maxWidth: size,
          height: "auto",
          margin: "auto",
        }}
      />
      {previous && (
        <img
          className="r04-code-old"
          src={previous}
          alt=""
          aria-hidden="true"
        />
      )}
    </div>
  );
}
