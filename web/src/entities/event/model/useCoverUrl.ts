import { useEffect, useState } from "react";
import { isCoverId } from "./coverId";
import { readEventCover } from "./coverStorage";

export function useCoverUrl(coverId?: string | null, draftImage?: Blob) {
  const [image, setImage] = useState<{
    source: string | Blob;
    url: string;
  }>();
  const source = draftImage ?? coverId;

  useEffect(() => {
    if (!source || (typeof source === "string" && !isCoverId(source))) return;
    let live = true;
    let url: string | undefined;
    const blob =
      typeof source === "string"
        ? readEventCover(source)
        : Promise.resolve(source);

    void blob
      .then((value) => {
        if (!value || !live) return;
        url = URL.createObjectURL(value);
        setImage({ source, url });
      })
      .catch(() => {
        // The underlying cover belongs to a different browser or is unavailable.
        // EventArtwork will use the standard event art.
      });

    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [source]);

  return image?.source === source ? image?.url : undefined;
}
