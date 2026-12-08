import { eventSeatRow } from "@/components/eventSeatRow";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Badge, Button, Dialog, Price } from "@/components/ui";
import { seatLabel } from "@/components/resale/presentation";
import type { Event, Listing, Seat } from "@/store/types";

const months = [
  "հունվար",
  "փետրվար",
  "մարտ",
  "ապրիլ",
  "մայիս",
  "հունիս",
  "հուլիս",
  "օգոստոս",
  "սեպտեմբեր",
  "հոկտեմբեր",
  "նոյեմբեր",
  "դեկտեմբեր",
];

export default function ListingMenu({
  listing,
  event,
  own,
  onSelect,
}: {
  listing: Listing & { place: Seat; held: boolean };
  event: Event;
  own: boolean;
  onSelect?: () => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [details, setDetails] = useState(false);
  const detailsWereOpen = useRef(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const group = event.groups.find((g) => g.id === listing.place.groupId);
  // Keep Armenian dates even in browsers without Armenian locale data.
  const startsAt = new Date(event.startsAt + 4 * 3600000);
  const date = `${startsAt.getUTCDate()} ${months[startsAt.getUTCMonth()]} ${startsAt.getUTCFullYear()}`;
  const time = `${String(startsAt.getUTCHours()).padStart(2, "0")}:${String(startsAt.getUTCMinutes()).padStart(2, "0")}`;
  useEffect(() => {
    if (!details && detailsWereOpen.current)
      trigger.current?.focus({ preventScroll: true });
    detailsWereOpen.current = details;
  }, [details]);
  useEffect(() => {
    const node = menu.current;
    if (!node) return;
    const sync = () => setExpanded(node.matches(":popover-open"));
    node.addEventListener("toggle", sync);
    return () => node.removeEventListener("toggle", sync);
  }, []);
  useEffect(() => {
    if (!expanded) return;
    const close = () => menu.current?.hidePopover();
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [expanded]);
  function open(last = false) {
    const node = menu.current;
    const button = trigger.current;
    if (!node || !button) return;
    node.showPopover();
    const anchor = button.getBoundingClientRect();
    const rect = node.getBoundingClientRect();
    setPosition({
      left: Math.max(
        16,
        Math.min(anchor.left, window.innerWidth - rect.width - 16),
      ),
      top: Math.max(
        16,
        anchor.bottom + rect.height + 8 <= window.innerHeight - 16
          ? anchor.bottom + 8
          : anchor.top - rect.height - 8,
      ),
    });
    const items = node.querySelectorAll<HTMLElement>('[role="menuitem"]');
    items[last ? items.length - 1 : 0]?.focus({ preventScroll: true });
  }
  function closeDetails() {
    setDetails(false);
  }
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="resale-identity resale-ticket-trigger"
        aria-label={`${event.title} · ${seatLabel(listing.place, group?.name ?? listing.place.groupId, event.id)} · Տոմսի ընտրանքներ`}
        aria-haspopup="menu"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => {
          if (menu.current?.matches(":popover-open"))
            menu.current.hidePopover();
          else open();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            open(event.key === "ArrowUp");
          }
        }}
      >
        <span className="resale-ticket-heading">
          <strong>{event.title}</strong>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
        <span>
          {seatLabel(listing.place, group?.name ?? listing.place.groupId, event.id)}
        </span>
        <span className="resale-meta">
          {date}, {time} · {event.venue}
        </span>
        {own && <Badge>Ձեր հայտարարությունը</Badge>}
      </button>
      <div
        id={id}
        ref={menu}
        {...{ popover: "auto" }}
        role="menu"
        aria-label="Տոմսի ընտրանքներ"
        className="resale-ticket-menu studio-listing-popover"
        style={position}
        onKeyDown={(event) => {
          const items = [
            ...event.currentTarget.querySelectorAll<HTMLElement>(
              '[role="menuitem"]',
            ),
          ];
          const current = items.indexOf(document.activeElement as HTMLElement);
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            const next =
              event.key === "Home"
                ? 0
                : event.key === "End"
                  ? items.length - 1
                  : (current +
                      (event.key === "ArrowDown" ? 1 : -1) +
                      items.length) %
                    items.length;
            items[next]?.focus();
          } else if (event.key === "Escape") {
            event.preventDefault();
            menu.current?.hidePopover();
            trigger.current?.focus({ preventScroll: true });
          } else if (event.key === "Tab") {
            menu.current?.hidePopover();
            trigger.current?.focus({ preventScroll: true });
          }
        }}
      >
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            menu.current?.hidePopover();
            setDetails(true);
          }}
        >
          <span>Տոմսի տվյալները</span>
          <small>Վերավաճառքի գին, շարք, տեղ և ամսաթիվ</small>
        </button>
        <Link
          role="menuitem"
          to={`/events/${event.id}`}
          onClick={() => menu.current?.hidePopover()}
        >
          <span>Միջոցառման էջը</span>
          <small>Գնել նոր տոմս անմիջապես կազմակերպչից</small>
        </Link>
      </div>
      <Dialog open={details} onClose={closeDetails} title="Վերավաճառվող տոմս" className="studio-listing-dialog">
        <div className="resale-ticket-details">
          <p className="resale-ticket-event">{event.title}</p>
          <div className="resale-ticket-price">
            <span>Վերավաճառքի գին</span>
            <Price amount={listing.price} />
          </div>
          <dl>
            <dt>Կատեգորիա</dt>
            <dd>{group?.name ?? listing.place.groupId}</dd>
            {listing.place.row !== undefined && (
              <>
                <dt>Շարք</dt>
                <dd>{eventSeatRow(event.id, listing.place.row)}</dd>
              </>
            )}
            {listing.place.seat !== undefined ? (
              <>
                <dt>Տեղ</dt>
                <dd>{listing.place.seat}</dd>
              </>
            ) : (
              <>
                <dt>Մուտք</dt>
                <dd>Ընդհանուր մուտք</dd>
              </>
            )}
            <dt>Ամսաթիվ</dt>
            <dd>{date}</dd>
            <dt>Ժամ</dt>
            <dd>
              {time} <span className="resale-meta">Երևանի ժամանակով</span>
            </dd>
            <dt>Վայր</dt>
            <dd>
              {event.venue}, {event.city}
            </dd>
            <dt>Կարգավիճակ</dt>
            <dd className={listing.held ? undefined : "studio-listing-available"}>
              {listing.held ? "Ամրագրված է մասնակցի կողմից" : "Վաճառքում է"}
            </dd>
          </dl>
          <footer>
            <Button onClick={closeDetails}>Փակել</Button>
            {onSelect && !listing.held && (
              <Button
                variant="primary"
                onClick={() => {
                  onSelect();
                  closeDetails();
                }}
              >
                Ընտրել այս տոմսը
              </Button>
            )}
          </footer>
        </div>
      </Dialog>
    </>
  );
}
