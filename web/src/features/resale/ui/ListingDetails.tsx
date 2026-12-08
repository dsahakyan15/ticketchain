import { Link } from "react-router-dom";
import { Button, Dialog, Price } from "@/shared/ui";
import { eventSeatRow } from "@/components/eventSeatRow";
import type { Event } from "@/store/types";
import type { MarketOffer } from "../model/presentation";

const months = [
  "հունվար", "փետրվար", "մարտ", "ապրիլ", "մայիս", "հունիս",
  "հուլիս", "օգոստոս", "սեպտեմբեր", "հոկտեմբեր", "նոյեմբեր", "դեկտեմբեր",
];

export default function ListingDetails({
  listing,
  event,
  own,
  onClose,
  onSelect,
}: {
  listing: MarketOffer;
  event: Event;
  own: boolean;
  onClose: () => void;
  onSelect?: () => void;
}) {
  const { place } = listing;
  const group = event.groups.find((group) => group.id === place.groupId);
  const starts = new Date(event.startsAt + 4 * 3600000);
  const calendarDate = `${starts.getUTCDate()} ${months[starts.getUTCMonth()]} ${starts.getUTCFullYear()}`;
  const clockTime = `${String(starts.getUTCHours()).padStart(2, "0")}:${String(starts.getUTCMinutes()).padStart(2, "0")}`;
  return (
    <Dialog open onClose={onClose} title="Վերավաճառվող տոմս" className="studio-listing-dialog">
      <div className="resale-ticket-details">
        <p className="resale-ticket-event">{event.title}</p>
        <div className="resale-ticket-price">
          <span>Վերավաճառքի գին</span>
          <Price amount={listing.price} />
        </div>
        <dl>
          <dt>Կատեգորիա</dt>
          <dd>{group?.name ?? place.groupId}</dd>
          {place.row !== undefined && place.seat !== undefined ? (
            <>
              <dt>Շարք</dt>
              <dd>{eventSeatRow(event.id, place.row)}</dd>
              <dt>Տեղ</dt>
              <dd>{place.seat}</dd>
            </>
          ) : (
            <>
              <dt>Մուտք</dt>
              <dd>Ընդհանուր մուտք{place.unit === undefined ? "" : " · №" + place.unit}</dd>
            </>
          )}
          <dt>Ամսաթիվ</dt>
          <dd>{calendarDate}</dd>
          <dt>Ժամ</dt>
          <dd>{clockTime}</dd>
          <dt>Վայր</dt>
          <dd>{event.venue}, {event.city}</dd>
          <dt>Կարգավիճակ</dt>
          <dd className={listing.held ? undefined : "studio-listing-available"}>
            {listing.held ? "Ամրագրված է մասնակցի կողմից" : "Վաճառքում է"}
          </dd>
        </dl>
        <footer>
          <Button onClick={onClose}>Փակել</Button>
          {own ? (
            <Link className="resale-manage-link" to={"/tickets/" + encodeURIComponent(listing.ticketId)}>
              Կառավարել հայտարարությունը
            </Link>
          ) : onSelect && (
            <Button variant="primary" onClick={onSelect}>Ընտրել այս տոմսը</Button>
          )}
        </footer>
      </div>
    </Dialog>
  );
}
