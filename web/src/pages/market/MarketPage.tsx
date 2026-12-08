import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import type { Event, Hold, Listing, Seat, User } from "@/store/types";
import { moneyVisibility, salesOpen } from "@/domain";
import { amd, errorText } from "@/components/resale/presentation";
import {
  Badge,
  Button,
  EmptyState,
  Field,
  List,
  ListRow,
  PageHeader,
  Price,
  SegmentedControl,
  Select,
  Skeleton,
  StickyActionBar,
} from "@/components/ui";
import ResaleCheckout from "./ResaleCheckout";
import ListingMenu from "./ListingMenu";
import EventArtwork from "@/components/EventArtwork";
import "./market.css";
import "./studio-market.css";

export default function MarketPage() {
  const session = useSession();
  const [searchParams, setSearchParams] = useSearchParams();
  const eventId = searchParams.get("event") ?? "";
  function setEventId(next: string) {
    setSearchParams((params) => {
      const updated = new URLSearchParams(params);
      if (next) updated.set("event", next);
      else updated.delete("event");
      return updated;
    }, { replace: true });
  }
  const [view, setView] = useState("all");
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const [checkout, setCheckout] = useState<{
    hold: Hold;
    listing: Listing & { place: Seat };
    event: Event;
    user: User;
  }>();
  const market = useQuery(async () => {
    const [listings, events] = await Promise.all([
      store.listMarket(),
      store.listEvents(),
    ]);
    return listings.flatMap((listing) => {
      const event = events.find((e) => e.id === listing.eventId);
      return event ? [{ listing, event }] : [];
    });
  });
  const tickets = useQuery(
    () => (session.data ? store.myTickets() : Promise.resolve([])),
    [session.data?.id],
  );
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const rows =
    market.data?.filter(
      ({ listing, event }) =>
        salesOpen(event, now) &&
        (!eventId || event.id === eventId) &&
        (view !== "mine" || listing.sellerId === session.data?.id),
    ) ?? [];
  const events = [
    ...new Map(market.data?.map(({ event }) => [event.id, event])).values(),
  ];
  function blocked(event: Event) {
    return (
      (tickets.data?.filter((t) => t.eventId === event.id && !t.refunded)
        .length ?? 0) >= event.limit
    );
  }
  const choice = rows.find(
    ({ listing, event }) =>
      listing.id === selected &&
      !listing.held &&
      listing.sellerId !== session.data?.id &&
      !blocked(event),
  );
  async function buy() {
    if (!choice || busy || !session.data || session.data.needsOnboarding)
      return;
    setBusy(true);
    setError("");
    try {
      const user = await store.getSession();
      if (!user || user.id !== session.data.id)
        throw new Error("Հաշիվը փոխվել է։ Կրկին փորձեք։");
      const hold = await store.holdListing(choice.listing.id);
      setCheckout({ hold, ...choice, user });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="resale-market studio-market">
      <PageHeader
        title="Երկրորդային շուկա"
        description={`${rows.length} տոմս վաճառքում`}
        action={<Link to="/tickets">Իմ տոմսերը</Link>}
      />
      <div className="resale-filters">
        <Field label="Միջոցառում">
          <Select
            value={eventId}
            onChange={(e) => {
              setEventId(e.target.value);
              setSelected("");
              setError("");
            }}
          >
            <option value="">Բոլոր միջոցառումները</option>
            {eventId && !events.some((e) => e.id === eventId) && (
              <option value={eventId}>Ընտրված միջոցառումը</option>
            )}
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </Select>
        </Field>
        {session.data && (
          <SegmentedControl
            label="Հայտարարություններ"
            value={view}
            onChange={(v) => {
              setView(v);
              setSelected("");
            }}
            options={[
              { value: "all", label: "Բոլորը" },
              { value: "mine", label: "Իմը" },
            ]}
          />
        )}
      </div>
      {market.loading && (
        <div
          role="status"
          aria-label="Տոմսերը բեռնվում են"
          className="resale-stack"
        >
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} height={100} />
          ))}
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
          title={
            view === "mine"
              ? "Վաճառքի հայտարարություն չունեք։"
              : "Այս պահին վաճառքի տոմսեր չկան։"
          }
          action={
            eventId || view === "mine" ? (
              <Button
                onClick={() => {
                  setEventId("");
                  setView("all");
                }}
              >
                Ցույց տալ բոլորը
              </Button>
            ) : (
              <Link to="/">Գտնել միջոցառում</Link>
            )
          }
        />
      )}
      <List className="resale-list">
        {rows.map(({ listing, event }) => {
          const group = event.groups.find(
            (g) => g.id === listing.place.groupId,
          );
          const own = listing.sellerId === session.data?.id;
          const difference = listing.price - (group?.price ?? listing.price);
          const comparison =
            difference === 0
              ? "Առաջնային գնով"
              : `${amd(Math.abs(difference))} ${difference < 0 ? "ցածր" : "բարձր"} առաջնայինից`;
          return (
            <ListRow
              key={listing.id}
              onClick={(event) => {
                if (
                  (event.target as Element).closest(
                    "button, a, dialog, [popover]",
                  )
                )
                  return;
                event.currentTarget
                  .querySelector<HTMLButtonElement>(".resale-ticket-trigger")
                  ?.click();
              }}
              className={
                selected === listing.id
                  ? "resale-row is-selected"
                  : "resale-row"
              }
              trailing={
                <div className="resale-trailing">
                  <div className="resale-price">
                    {moneyVisibility("participant").finalPrice && (
                      <Price amount={listing.price} />
                    )}
                    <span>{comparison}</span>
                  </div>
                  {own ? (
                    <Link to={`/tickets/${listing.ticketId}`}>Կառավարել</Link>
                  ) : listing.held ? (
                    <Badge tone="warning">Ամրագրված է</Badge>
                  ) : !session.data ? (
                    <Link to="/login" state={{ from: "/market" }}>
                      Մուտք գործել
                    </Link>
                  ) : session.data.needsOnboarding ? (
                    <Link to="/onboarding" state={{ from: "/market" }}>
                      Լրացնել տվյալները
                    </Link>
                  ) : blocked(event) ? (
                    <Badge>Լիմիտը լրացած է</Badge>
                  ) : (
                    <Button
                      variant="secondary"
                      aria-pressed={selected === listing.id}
                      disabled={
                        busy || !!checkout || tickets.loading || !!tickets.error
                      }
                      onClick={() => {
                        setSelected(listing.id);
                        setError("");
                      }}
                    >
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
                onSelect={
                  !own &&
                  !listing.held &&
                  session.data &&
                  !session.data.needsOnboarding &&
                  !blocked(event) &&
                  !busy &&
                  !checkout &&
                  !tickets.loading &&
                  !tickets.error
                    ? () => {
                        setSelected(listing.id);
                        setError("");
                      }
                    : undefined
                }
              />
            </ListRow>
          );
        })}
      </List>
      {tickets.error && (
        <p role="alert">
          {errorText(tickets.error)}{" "}
          <Button onClick={tickets.refresh}>Կրկին փորձել</Button>
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {choice && !checkout && (
        <StickyActionBar>
          <Price amount={choice.listing.price} />
          <Button variant="primary" loading={busy} onClick={() => void buy()}>
            Գնել տոմսը
          </Button>
        </StickyActionBar>
      )}
      {checkout && (
        <ResaleCheckout
          {...checkout}
          close={() => {
            setCheckout(undefined);
            setSelected("");
            market.refresh();
          }}
        />
      )}
    </div>
  );
}
