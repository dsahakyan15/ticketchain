import { useEffect, useState } from "react";
import QRCode from "qrcode";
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
          setResult({ value, src });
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
  if (failed === value)
    return <p role="alert">QR կոդը հնարավոր չէ ցուցադրել</p>;
  if (result?.value !== value) return <p role="status">QR կոդը բեռնվում է…</p>;
  return (
    <img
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
  );
}
