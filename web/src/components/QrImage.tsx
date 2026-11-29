export interface QrImageProps {
  value: string;
  size?: number;
  alt?: string;
}
/** T04 supplies the QR renderer. */
export default function QrImage({
  size = 256,
  alt = "Տոմսի QR",
}: QrImageProps) {
  return (
    <div role="img" aria-label={alt} style={{ width: size, height: size }} />
  );
}
