import { useState } from "react";
import { Check } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { store, StoreError } from "@/store";
import { useQuery, useSession } from "@/store/react";
import type { Event, Hold, User } from "@/store/types";
import { useNow } from "@/components/Countdown";
import { moneyVisibility, salesOpen } from "@/domain";
import { money } from "@/entities/ticket";
import {
  errorText, ListingDetails, ListingMenu, ResaleCheckout, type MarketOffer,
} from "@/features/resale";
import {
  Badge, Button, Dialog, EmptyState, Field, List, ListRow, PageHeader, Price,
  SegmentedControl, Select, Skeleton, StickyActionBar,
} from "@/shared/ui";
import { EventArtwork } from "@/entities/event";
import "./studio-market.css";

type OfferRow = { listing: MarketOffer; event: Event };

function setMarketParams(current: URLSearchParams, changes: Record<string, string | undefined>) {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(changes)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  return next;
}

export default function MarketPage() {
  const session = useSession();
  const now = useNow();
  const [searchParams, setSearchParams] = useSearchParams();
  const eventId = searchParams.get("event") ?? "";
  const selected = searchParams.get("selected");
  const detailsId = searchParams.get("listing");
  const view: "all" | "mine" = searchParams.get("scope") === "mine" && session.data ? "mine" : "all";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checkout, setCheckout] = useState<OfferRow & { hold: Hold; user: User }>();
  const market = useQuery(async () => {
    const listings = await store.listMarket();
    const eventQueries = new Map(
      [...new Set(listings.map((listing) => listing.eventId))]
        .map((id) => [id, store.getEvent(id)]),
    );
    const offers = await Promise.all(listings.map(async (listing) => {
      try {
        const event = await eventQueries.get(listing.eventId)!;
        return { listing, event };
      } catch (error) {
        if (error instanceof StoreError && error.code === "NOT_FOUND") return null;
        throw error;
      }
    }));
    return offers.filter((offer) => offer !== null);
  });
  const offers = market.data?.filter(({ event }) => salesOpen(event, now)) ?? [];
  const rows = offers.filter(({ listing, event }) =>
    (!eventId || event.id === eventId) &&
    (view !== "mine" || listing.sellerId === session.data?.id),
  );
  const events = [...new Map(offers.map(({ event }) => [event.id, event])).values()];
  const details = offers.find(({ listing }) => listing.id === detailsId);
  const choice = rows.find(({ listing }) =>
    listing.id === selected && !listing.held && listing.sellerId !== session.data?.id,
  );

  function changeParams(next: Record<string, string | undefined>, replace = true) {
    setSearchParams((current) => setMarketParams(current, next), { replace, preventScrollReset: true });
  }

  function select(listingId: string) {
    changeParams({ selected: listingId, listing: undefined });
    setError("");
  }

  function backToOffer(path: "/login" | "/onboarding", id: string, label: string) {
    const query = setMarketParams(searchParams, { selected: id, listing: undefined });
    return <Link to={path} state={{ from: "/market?" + query.toString() }}>{label}</Link>;
  }

  async function buy() {
    const actor = session.data;
    if (!choice || busy || !actor || actor.needsOnboarding) return;
    setBusy(true);
    setError("");
    try {
      const user = await store.getSession();
      if (!user || user.id !== actor.id)
        throw new Error("Հաշիվը փոխվել է։ Կրկին փորձեք։");
      const hold = await store.holdListing(choice.listing.id);
      setCheckout({ hold, ...choice, user });
    } catch (failure) {
      setError(errorText(failure));
      market.refresh();
    } finally {
      setBusy(false);
    }
  }

  function clearFilters() {
    changeParams({ event: undefined, selected: undefined, listing: undefined, scope: undefined });
    setError("");
  }

  return (
    <div className="resale-market studio-market">
      <PageHeader
        title="Երկրորդային շուկա"
        description={market.data && !market.error ? rows.length + " տոմս վաճառքում" : undefined}
        action={<Link to="/tickets">Իմ տոմսերը</Link>}
      />
      <div className="resale-filters">
        <Field label="Միջոցառում">
          <Select
            value={eventId}
            onChange={(event) => {
              changeParams({ event: event.target.value, selected: undefined, listing: undefined });
              setError("");
            }}
          >
            <option value="">Բոլոր միջոցառումները</option>
            {eventId && !events.some((event) => event.id === eventId) && (
              <option value={eventId}>Ընտրված միջոցառումը</option>
            )}
            {events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}
          </Select>
        </Field>
        {session.data && (
          <SegmentedControl
            label="Հայտարարություններ"
            value={view}
            onChange={(value) => changeParams({
              scope: value === "mine" ? "mine" : undefined,
              selected: undefined,
              listing: undefined,
            })}
            options={[{ value: "all", label: "Բոլորը" }, { value: "mine", label: "Իմը" }]}
          />
        )}
      </div>
      {market.loading && (
        <div role="status" aria-label="Տոմսերը բեռնվում են" className="resale-stack">
          {[1, 2, 3].map((key) => <Skeleton key={key} height={100} />)}
        </div>
      )}
      {market.error && (
        <div role="alert">
          <p>{errorText(market.error)}</p>
          <Button onClick={market.refresh}>Կրկին փորձել</Button>
        </div>
      )}
      {!market.loading && !market.error && !rows.length && (
        <EmptyState
          title={view === "mine"
            ? "Վաճառքի հայտարարություն չունեք։"
            : "Այս պահին վաճառքի տոմսեր չկան։"}
          action={eventId || view === "mine"
            ? <Button onClick={clearFilters}>Ցույց տալ բոլորը</Button>
            : <Link to="/">Գտնել միջոցառում</Link>}
        />
      )}
      {rows.length > 0 && (
        <List className="resale-list">
          {rows.map(({ listing, event }) => {
            const own = listing.sellerId === session.data?.id;
            const group = event.groups.find((group) => group.id === listing.place.groupId);
            const difference = listing.price - (group?.price ?? listing.price);
            const comparison = difference === 0
              ? "Առաջնային գնով"
              : `${money(Math.abs(difference))} ${difference < 0 ? "ցածր" : "բարձր"} առաջնայինից`;
            return (
              <ListRow
                key={listing.id}
                data-listing-id={listing.id}
                className={selected === listing.id ? "resale-row is-selected" : "resale-row"}
                trailing={
                  <div className="resale-trailing">
                    <div className="resale-price">
                      {moneyVisibility("participant").finalPrice && <Price amount={listing.price} />}
                      <span>{comparison}</span>
                    </div>
                    {own ? (
                      <Link className="resale-manage-link" to={"/tickets/" + encodeURIComponent(listing.ticketId)}>
                        Կառավարել
                      </Link>
                    ) : listing.held ? (
                      <Badge tone="warning">Ամրագրված է</Badge>
                    ) : !session.data ? (
                      backToOffer("/login", listing.id, "Մուտք գործել")
                    ) : session.data.needsOnboarding ? (
                      backToOffer("/onboarding", listing.id, "Լրացնել տվյալները")
                    ) : (
                      <Button
                        variant="secondary"
                        aria-pressed={selected === listing.id}
                        disabled={busy || !!checkout}
                        onClick={() => select(listing.id)}
                      >
                        {selected === listing.id && <Check size={18} aria-hidden="true" />}
                        {selected === listing.id ? "Ընտրված է" : "Ընտրել"}
                      </Button>
                    )}
                  </div>
                }
              >
                <div className="resale-artwork"><EventArtwork event={event} /></div>
                <ListingMenu
                  listing={listing}
                  event={event}
                  own={own}
                  onDetails={() => changeParams({ listing: listing.id }, false)}
                />
              </ListRow>
            );
          })}
        </List>
      )}
      {error && <p role="alert">{error}</p>}
      {choice && session.data && !session.data.needsOnboarding && !checkout && (
        <StickyActionBar>
          <Price amount={choice.listing.price} />
          <Button variant="primary" loading={busy} onClick={() => void buy()}>
            Գնել տոմսը
          </Button>
        </StickyActionBar>
      )}
      {details && !checkout && (
        <ListingDetails
          key={details.listing.id}
          {...details}
          own={details.listing.sellerId === session.data?.id}
          onClose={() => changeParams({ listing: undefined })}
          onSelect={
            session.data &&
            !session.data.needsOnboarding &&
            details.listing.sellerId !== session.data.id &&
            !details.listing.held &&
            !busy
              ? () => {
                  changeParams({
                    selected: details.listing.id,
                    event: eventId && eventId !== details.event.id ? details.event.id : eventId,
                    scope: undefined,
                    listing: undefined,
                  });
                  setError("");
                }
              : undefined
          }
        />
      )}
      {detailsId && !details && !market.loading && !market.error && !checkout && (
        <Dialog
          className="studio-listing-dialog"
          open
          title="Հայտարարությունն այլևս հասանելի չէ"
          onClose={() => changeParams({ listing: undefined })}
        >
          <p>Ընտրեք վաճառքում գտնվող մեկ այլ տոմս։</p>
          <footer><Button onClick={() => changeParams({ listing: undefined })}>Փակել</Button></footer>
        </Dialog>
      )}
      {checkout && (
        <ResaleCheckout
          {...checkout}
          close={() => {
            setCheckout(undefined);
            changeParams({ selected: undefined });
            market.refresh();
          }}
        />
      )}
    </div>
  );
}
