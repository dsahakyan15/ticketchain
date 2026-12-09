import { Armchair, ArrowUpRight, CalendarDays, ChevronDown, Ticket } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/shared/ui";
import { EventArtwork } from "@/entities/event";
import { date, place } from "@/entities/ticket";
import type { Event } from "@/store/types";
import type { MarketOffer } from "../model/presentation";

export default function ListingMenu({
  listing,
  event,
  own,
  onDetails,
}: {
  listing: MarketOffer;
  event: Event;
  own: boolean;
  onDetails: () => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const seat = place(listing, event);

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
      left: Math.max(16, Math.min(anchor.left, window.innerWidth - rect.width - 16)),
      top: Math.max(16, anchor.bottom + rect.height + 8 <= window.innerHeight - 16
        ? anchor.bottom + 8
        : anchor.top - rect.height - 8),
    });
    const items = node.querySelectorAll<HTMLElement>('[role="menuitem"]');
    items[last ? items.length - 1 : 0]?.focus({ preventScroll: true });
  }

  function close(restoreFocus = false) {
    menu.current?.hidePopover();
    if (restoreFocus) trigger.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="resale-ticket-trigger"
        aria-label={`${event.title} · ${seat} · Տոմսի ընտրանքներ`}
        aria-haspopup="menu"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => {
          if (menu.current?.matches(":popover-open")) close();
          else open();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            open(event.key === "ArrowUp");
          }
        }}
      >
        <span className="resale-artwork"><EventArtwork event={event} /></span>
        <span className="resale-identity">
          <span className="resale-ticket-heading">
            <strong>{event.title}</strong>
            <ChevronDown size={16} aria-hidden="true" />
          </span>
          <span>{event.venue}</span>
          <span className="resale-offer-meta">
            <span><CalendarDays size={17} aria-hidden="true" />{date(event.startsAt)}</span>
            <span><Armchair size={17} aria-hidden="true" />{seat}</span>
          </span>
          {own && <Badge>Ձեր հայտարարությունը</Badge>}
        </span>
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
          const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')];
          const current = items.indexOf(document.activeElement as HTMLElement);
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            const next = event.key === "Home" ? 0
              : event.key === "End" ? items.length - 1
              : (current + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
            items[next]?.focus();
          } else if (event.key === "Escape") {
            event.preventDefault();
            close(true);
          } else if (event.key === "Tab") {
            close(true);
          }
        }}
      >
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            close(true);
            onDetails();
          }}
        >
          <span><Ticket size={18} aria-hidden="true" />Տոմսի տվյալները</span>
          <small>Այս հայտարարության գինը և տեղը</small>
        </button>
        <Link
          role="menuitem"
          to={"/events/" + encodeURIComponent(event.id)}
          onClick={() => close()}
        >
          <span><ArrowUpRight size={18} aria-hidden="true" />Միջոցառման էջը</span>
          <small>Գնել նոր տոմս անմիջապես կազմակերպչից</small>
        </Link>
      </div>
    </>
  );
}
