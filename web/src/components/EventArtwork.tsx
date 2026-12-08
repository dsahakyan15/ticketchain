import type { Event } from "@/store/types";

const images = {
  interstellar: "/images/studio/interstellar.jpg",
  interstellarPoster: "/images/studio/interstellar-poster.jpg",
  swan: "/images/studio/swan.jpg",
  concert: "/images/studio/concert.jpg",
  hamlet: "/images/studio/hamlet.jpg",
  dune: "/images/studio/dune.jpg",
  orchestra: "/images/great-amber-concert-hall-liepaja-symphony-orchestra.jpg",
  rock: "/images/live-rock-concert-featuring-musicians-playing-electric.jpg",
  jazz: "/images/american-jazz-music-concert-featuring-the-ari.jpg",
  theatre: "/images/orchestra-hall-interior.jpg",
  stadium: "/images/20240107-night-view-of-hongkou-football-stadium.jpg",
};

export function eventImage(event: Pick<Event, "id" | "type">, variant?: "poster") {
  if (event.id === "interstellar")
    return variant === "poster" ? images.interstellarPoster : images.interstellar;
  if (event.id === "dune-part-two") return images.dune;
  if (event.id === "swan-lake") return images.swan;
  if (event.id === "hans-zimmer-live") return images.concert;
  if (event.id === "hamlet") return images.hamlet;
  if (event.id === "rock") return images.rock;
  if (event.id === "jazz") return images.jazz;
  if (event.id === "derby" || event.type === "Սպորտ") return images.stadium;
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
}: {
  event: Pick<Event, "id" | "type">;
  className?: string;
  eager?: boolean;
  variant?: "poster";
}) {
  return (
    <img
      className={`event-artwork ${className}`}
      src={eventImage(event, variant)}
      alt=""
      loading={eager ? "eager" : "lazy"}
      decoding="async"
    />
  );
}
