import type { Event } from "@/store/types";
import { useCoverUrl } from "../model/useCoverUrl";

const images = {
  interstellar: "/images/studio/interstellar.jpg",
  interstellarPoster: "/images/studio/interstellar-poster.jpg",
  swan: "/images/studio/swan.jpg",
  concert: "/images/studio/concert.jpg",
  hamlet: "/images/studio/hamlet.jpg",
  dune: "/images/studio/dune.jpg",
  dunePoster: "/images/cinema/dune-poster.jpg",
  duneThree: "/images/cinema/dune-three-poster.jpg",
  doom: "/images/cinema/doom-poster.jpg",
  oppenheimer: "/images/cinema/oppenheimer-poster.jpg",
  batman: "/images/cinema/batman-poster.jpg",
  cherryOrchard: "/images/studio/cherry-orchard.jpg",
  festival: "/images/studio/festival.jpg",
  orchestra: "/images/great-amber-concert-hall-liepaja-symphony-orchestra.jpg",
  rock: "/images/live-rock-concert-featuring-musicians-playing-electric.jpg",
  jazz: "/images/american-jazz-music-concert-featuring-the-ari.jpg",
  theatre: "/images/orchestra-hall-interior.jpg",
  stadium: "/images/20240107-night-view-of-hongkou-football-stadium.jpg",
};

export function eventImage(
  event: Pick<Event, "id" | "type">,
  variant?: "poster",
) {
  if (event.id === "interstellar")
    return variant === "poster"
      ? images.interstellarPoster
      : images.interstellar;
  if (event.id === "dune-part-three") return images.duneThree;
  if (event.id === "avengers-doomsday") return images.doom;
  if (event.id === "dune-part-two")
    return variant === "poster" ? images.dunePoster : images.dune;
  if (event.id === "oppenheimer") return images.oppenheimer;
  if (event.id === "the-batman") return images.batman;
  if (event.id === "the-cherry-orchard") return images.cherryOrchard;
  if (event.id === "yerevan-music-festival") return images.festival;
  if (event.id === "swan-lake") return images.swan;
  if (event.id === "hans-zimmer-live") return images.concert;
  if (event.id === "hamlet" || event.id === "hamlet-studio")
    return images.hamlet;
  if (event.id === "rock") return images.rock;
  if (event.id === "jazz") return images.jazz;
  if (
    event.id === "derby" ||
    event.id === "armenia-georgia" ||
    event.type === "Սպորտ"
  )
    return images.stadium;
  if (
    ["hamlet", "gyumri", "oldfolk"].includes(event.id) ||
    event.type === "Թատրոն"
  )
    return images.theatre;
  return images.orchestra;
}

/** Atmosphere photography for demo events; source credits are in the footer. */
export default function EventArtwork({
  event,
  className = "",
  eager = false,
  variant,
  draftImage,
  alt = "",
}: {
  event: Pick<Event, "id" | "type" | "coverId">;
  className?: string;
  eager?: boolean;
  variant?: "poster";
  draftImage?: Blob;
  alt?: string;
}) {
  const coverUrl = useCoverUrl(event.coverId, draftImage);
  return (
    <img
      className={`event-artwork ${className}`}
      src={coverUrl ?? eventImage(event, variant)}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
    />
  );
}
