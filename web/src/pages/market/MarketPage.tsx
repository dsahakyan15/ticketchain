import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import type { Event, Hold, Listing, User } from "@/store/types";
import { resale, salesOpen } from "@/domain";
import { amd, errorText, seatLabel } from "@/components/resale/presentation";
import ResaleCheckout from "./ResaleCheckout";
import "./market.css";

export default function MarketPage() {
  const session = useSession();
  const [eventId, setEventId] = useState("");
  const [mine, setMine] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [checkout, setCheckout] = useState<{
    hold: Hold;
    listing: Listing;
    event: Event;
    user: User;
  }>();
  const market = useQuery(async () => {
    const [listings, events] = await Promise.all([
      store.listMarket(),
      store.listEvents(),
    ]);
    return Promise.all(listings.map(async (listing) => ({
      listing,
      organizer: await store.getOrganizerName(events.find((e) => e.id === listing.eventId)!.organizerId),
      event: events.find((e) => e.id === listing.eventId)!,
    })));
  });
  useEffect(() => {
    const timer = setInterval(() => market.refresh(), 3000);
    return () => clearInterval(timer);
  }, []);
  async function buy(listing: Listing, event: Event) {
    if (busy || !session.data) return;
    setBusy(listing.id);
    setError("");
    try {
      const user = await store.getSession();
      if (!user) throw new Error("Գնելու համար մուտք գործեք։");
      const hold = await store.holdListing(listing.id);
      setCheckout({ hold, listing, event, user });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy("");
    }
  }
  const rows =
    market.data?.filter(
      ({ listing }) =>
        (!eventId || listing.eventId === eventId) &&
        (!mine || listing.sellerId === session.data?.id),
    ) ?? [];
  const events = [
    ...new Map(market.data?.map(({ event }) => [event.id, event])).values(),
  ];
  return (
    <>
      <div className="title-row">
        <div>
          <h1>Երկրորդային շուկա</h1>
          <p className="sub">
            Վաճառողը ստանում է 93 %-ը միջոցառման ավարտից հետո։ {rows.length}{" "}
            տոմս վաճառքում է։
          </p>
        </div>
        <Link className="btn" to="/tickets">
          Իմ տոմսերը
        </Link>
      </div>
      <div className="filters">
        <label htmlFor="market-event">Միջոցառում</label>
        <select
          id="market-event"
          className="input"
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
        >
          <option value="">Բոլոր միջոցառումները</option>
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.title}
            </option>
          ))}
        </select>
        <button
          className="btn"
          aria-pressed={mine}
          disabled={!session.data}
          onClick={() => setMine(!mine)}
        >
          Իմ հայտարարությունները
        </button>
      </div>
      <section className="panel" aria-label="Վաճառքի հայտարարություններ">
        {market.loading && (
          <p role="status">Հայտարարությունները բեռնվում են…</p>
        )}
        {market.error && (
          <p role="alert">
            {errorText(market.error)}{" "}
            <button className="btn" onClick={() => market.refresh()}>
              Կրկին փորձել
            </button>
          </p>
        )}
        {error && (
          <p role="alert" className="notice">
            {error}
          </p>
        )}
        {!market.loading && !rows.length && (
          <div className="empty">
            <p>
              {mine
                ? "Դուք վաճառքի ակտիվ հայտարարություն չունեք։"
                : "Այս պահին վաճառքի տոմսեր չկան։"}
            </p>
            <Link to="/tickets">Տոմս դնել վաճառքի</Link>
          </div>
        )}
        {!!rows.length && (
          <div className="table-wrap">
            <table className="market-table">
              <thead>
                <tr>
                  <th>Միջոցառում</th>
                  <th>Տեղ</th>
                  <th className="n">Գին</th>
                  <th className="n">Վաճառողը կստանա · 93 %</th>
                  <th className="n">Հարթակ · 7 %</th>
                  <th>Գործողություն</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ listing, event, organizer }) => {
                  const group = event.groups.find(
                    (g) => g.id === listing.place.groupId,
                  );
                  const own = listing.sellerId === session.data?.id;
                  const split = resale(listing.price);
                  return (
                    <tr key={listing.id}>
                      <td>
                        <Link to={`/events/${event.id}`}>
                          <b>{event.title}</b>
                          <span className="sub">{organizer}</span>
                        </Link>
                        <span className="sub">
                          {new Date(event.startsAt).toLocaleString("hy-AM", {
                            timeZone: "Asia/Yerevan",
                          })}
                        </span>
                        {own && <span className="pill">Դուք</span>}
                      </td>
                      <td>
                        {seatLabel(
                          listing.place,
                          group?.name ?? listing.place.groupId,
                        )}
                      </td>
                      <td className="n" data-label="Վերավաճառքի գին">
                        <b>{amd(listing.price)}</b>
                        <span className="sub">
                          Առաջնային վերջնական գին՝{" "}
                          {group ? amd(group.price) : "—"}
                        </span>
                      </td>
                      <td className="n" data-label="Վաճառողը կստանա · 93 %">
                        {amd(split.seller)}
                      </td>
                      <td className="n" data-label="Հարթակ · 7 %">
                        {amd(split.fee)}
                      </td>
                      <td>
                        {own ? (
                          <Link
                            className="btn"
                            to={`/tickets/${listing.ticketId}`}
                          >
                            Կառավարել
                          </Link>
                        ) : listing.held ? (
                          <span className="pill warn">Ամրագրված է</span>
                        ) : !session.data ? (
                          <Link className="btn" to="/login">
                            Մուտք գործել
                          </Link>
                        ) : (
                          <button
                            className="btn primary"
                            disabled={
                              !!busy ||
                              !!checkout ||
                              !salesOpen(event, Date.now())
                            }
                            onClick={() => void buy(listing, event)}
                          >
                            {busy === listing.id ? "Ամրագրվում է…" : "Գնել"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="faint">
        Գինը չի կարող գերազանցել առաջնային վերջնական գինը 10 000 ֏-ից ավելի։
        Հարթակը պահում է 7 %-ը՝ ներառյալ ցանցի վճարը։ Գնելուց հետո վաճառողի
        Email հղումը դառնում է անվավեր։ Վերավաճառքը փակվում է միջոցառման սկզբին։
      </p>
      {checkout && (
        <ResaleCheckout
          {...checkout}
          close={() => {
            setCheckout(undefined);
            market.refresh();
          }}
        />
      )}
    </>
  );
}
