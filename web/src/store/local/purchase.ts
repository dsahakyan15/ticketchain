import type { Hold, HoldInput, PaymentOptions, Quote, Seat, Tx } from "../types";
import { MAX_TICKETS_PER_ORDER } from "@/entities/ticket/orderLimit";
import { amdToUsdc, applyDiscount, resale, salesOpen } from "@/domain";
import {
  address,
  allSeats,
  check,
  find,
  id,
  journal,
  me,
  requireProfile,
  activeWallet,
  sameSeat,
  nonemptyText,
  recordInput,
  seatIdentity,
  type Context,
} from "./core";
export function ownHold(c: Context, key: string) {
  const h = find(c.s.holds, key);
  check(h.userId === me(c).id, "FORBIDDEN");
  return h;
}
function checkNoPendingPayment(c: Context, holdId: string) {
  check(
    !c.s.txs.some((tx) => tx.holdId === holdId && tx.status === "Pending"),
    "PAYMENT_PENDING",
    "Վճարումն ընթացքում է։",
  );
}
/** Email transfers retain the organizer's recipient allowance. Purchases use the per-order limit. */
export function assertLimit(
  c: Context,
  userId: string,
  eventId: string,
  qty: number,
) {
  const e = find(c.s.events, eventId);
  const owned = c.s.tickets.filter(
    (t) => t.ownerId === userId && t.eventId === eventId && !t.refunded,
  ).length;
  const held = c.s.holds
    .filter(
      (h) =>
        h.userId === userId &&
        h.eventId === eventId &&
        h.status === "Active",
    )
    .reduce((n, h) => n + h.seats.length, 0);
  check(owned + held + qty <= e.limit, "LIMIT", "Տոմսերի լիմիտը գերազանցված է");
}
function checkOrderSize(quantity: number) {
  check(
    Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= MAX_TICKETS_PER_ORDER,
    "LIMIT",
    `Մեկ պատվերով կարող եք գնել առավելագույնը ${MAX_TICKETS_PER_ORDER} տոմս։`,
  );
}
function parsePaymentOptions(input: PaymentOptions): PaymentOptions {
  check(recordInput(input), "PAYMENT_INPUT");
  const { promoCode, souvenirId, walletSignature } = input;
  check(
    (promoCode == null || (typeof promoCode === "string" && promoCode.length <= 64)) &&
      (souvenirId == null || nonemptyText(souvenirId, 128)) &&
      (walletSignature == null || nonemptyText(walletSignature, 512)),
    "PAYMENT_INPUT",
  );
  return {
    promoCode: promoCode ?? undefined,
    souvenirId: souvenirId ?? undefined,
    walletSignature: walletSignature ?? undefined,
  };
}


export function makeQuote(
  c: Context,
  h: Hold,
  options: PaymentOptions = {},
): Quote {
  checkOrderSize(h.seats.length);
  options = parsePaymentOptions(options);
  const e = find(c.s.events, h.eventId);
  check(
    h.status === "Active" && h.expiresAt > c.now(),
    "HOLD_EXPIRED",
    "Ամրագրման ժամկետը լրացել է",
  );
  check(
    !e.hidden &&
      find(c.s.users, e.organizerId).roles.includes("organizer") &&
      salesOpen(e, c.now()),
    "SALES_CLOSED",
  );
  if (h.listingId) {
    check(!options.promoCode && !options.souvenirId, "DISCOUNT_RESALE");
    const l = find(c.s.listings, h.listingId);
    check(l.active, "LISTING_CLOSED");
    return {
      holdId: h.id,
      final: l.price,
      face: resale(l.price).seller,
      platform: resale(l.price).fee,
      fee: 0,
      discount: 0,
      usdc: amdToUsdc(l.price),
    };
  }
  check(
    !(options.promoCode && options.souvenirId),
    "DISCOUNT_STACK",
    "Զեղչերը չեն գումարվում",
  );
  let pct = 0,
    promoId: string | undefined;
  if (options.promoCode) {
    const p = c.s.promos.find(
      (p) =>
        p.eventId === e.id &&
        p.code === options.promoCode!.trim().toUpperCase(),
    );
    check(p && p.used + h.seats.length <= p.limit, "PROMO_INVALID");
    pct = p.pct;
    promoId = p.id;
  }
  if (options.souvenirId) {
    const s = find(c.s.souvenirs, options.souvenirId);
    check(
      s.ownerId === h.userId && s.organizerId === e.organizerId,
      "SOUVENIR",
    );
    pct = e.souvenirDiscount;
  }
  const q: Quote = {
    holdId: h.id,
    final: 0,
    face: 0,
    platform: 0,
    fee: 0,
    discount: 0,
    usdc: 0,
    promoId,
  };
  for (const s of h.seats) {
    const b = applyDiscount(find(e.groups, s.groupId).price, pct);
    check(b.face >= 0, "DISCOUNT");
    q.final += b.final;
    q.face += b.face;
    q.platform += b.platform;
    q.fee += b.fee;
    q.discount += b.discount;
  }
  q.usdc = amdToUsdc(q.final);
  return q;
}
export function beginPay(
  c: Context,
  key: string,
  options: PaymentOptions = {},
  listing = false,
) {
  const user = requireProfile(c);
  const h = ownHold(c, key);
  check(!!h.listingId === listing, "HOLD_KIND");
  checkNoPendingPayment(c, key);
  options = parsePaymentOptions(options);
  const q = makeQuote(c, h, options);
  check(
    user.balance + 1e-9 >= q.usdc,
    "BALANCE",
    "Բավարար միջոցներ չկան․ համալրեք հաշիվը և կրկին փորձեք",
  );
  const tx = journal(
    c,
    listing ? "Resale" : "Mint",
    h.userId,
    q.final,
    h.eventId,
  );
  Object.assign(tx, {
    status: "Pending",
    settlesAt: c.now() + 1500,
    holdId: h.id,
    options,
    quote: q,
    walletAddress: activeWallet(me(c)).address,
  });
  return tx;
}
export function settle(c: Context, tx: Tx) {
  const h = find(c.s.holds, tx.holdId!),
    e = find(c.s.events, h.eventId),
    u = find(c.s.users, tx.userId);
  try {
    check(
      u.name.trim() && u.email.trim(),
      "PROFILE_REQUIRED",
      "Լրացրեք ձեր անունը և էլ․ հասցեն",
    );
    const wallet = activeWallet(u);
    check(
      wallet.address === tx.walletAddress,
      "WALLET_CHANGED",
      "Դրամապանակը փոխվել է․ կրկնեք վճարումը",
    );
    const q = makeQuote(c, h, tx.options);
    check(u.balance + 1e-9 >= q.usdc, "BALANCE", "Բավարար միջոցներ չկան");
    check(
      wallet.embedded || !!tx.options?.walletSignature,
      "SIGNATURE",
      "Դրամապանակի ստորագրությունը բացակայում է",
    );
    if (h.listingId) {
      const l = find(c.s.listings, h.listingId),
        t = find(c.s.tickets, l.ticketId);
      check(
        l.active && t.status === "Listed" && t.ownerId === l.sellerId,
        "LISTING_CLOSED",
      );
      check(!c.s.passes.some((p) => p.ticketId === t.id && p.active), "FROZEN");
      c.s.payouts.push({
        id: id(),
        eventId: e.id,
        userId: l.sellerId,
        amount: resale(l.price).seller,
        status: "held",
      });
      l.active = false;
      Object.assign(t, {
        ownerId: u.id,
        ownerAddress: wallet.address,
        paid: l.price,
        emailToken: id(),
        admissionVersion: (t.admissionVersion ?? 0) + 1,
        status: "Active",
        boughtAt: c.now(),
      });
      tx.ticketIds = [t.id];
    } else {
      for (const place of h.seats) {
        check(
          !c.s.tickets.some(
            (t) =>
              t.eventId === e.id && !t.refunded && sameSeat(t.place, place),
          ),
          "SEAT_TAKEN",
        );
      }
      for (const place of h.seats) {
        const price = find(e.groups, place.groupId).price,
          t = {
            id: "TC-" + id(),
            eventId: e.id,
            ownerId: u.id,
            ownerAddress: wallet.address,
            place,
            status: "Active" as const,
            mint: address(),
            paid: 0,
            originalPrice: price,
            emailToken: id(),
            boughtAt: c.now(),
          }; // Allocate exact quoted per-seat prices, avoiding aggregate rounding.
        const pct = tx.options?.promoCode
          ? find(c.s.promos, q.promoId!).pct
          : tx.options?.souvenirId
            ? e.souvenirDiscount
            : 0;
        t.paid = applyDiscount(price, pct).final;
        c.s.tickets.push(t);
        tx.ticketIds.push(t.id);
      }
      c.s.payouts.push({
        id: id(),
        eventId: e.id,
        userId: e.organizerId,
        amount: q.face,
        status: "held",
      });
      if (q.promoId) find(c.s.promos, q.promoId).used += h.seats.length;
      e.firstSale = true;
    }
    u.balance -= q.usdc;
    h.status = "Paid";
    tx.status = "Success";
    tx.quote = q;
    for (const key of tx.ticketIds) {
      const t = find(c.s.tickets, key);
      c.s.mails.push({
        id: id(),
        userId: u.id,
        ticketId: key,
        subject: "Ձեր տոմսը · " + e.title,
        token: t.emailToken,
        read: false,
        createdAt: c.now(),
      });
    }
  } catch (err) {
    tx.status = "Fail";
    tx.error = err instanceof Error ? err.message : "Գործարքը ձախողվել է";
    h.status = "Released";
  }
}
export function purchase(c: Context) {
  return {
    createHold: (input: HoldInput) => {
      const user = requireProfile(c);
      check(recordInput(input) && nonemptyText(input.eventId, 128), "SELECTION");
      const event = find(c.s.events, input.eventId);
      check(
        !event.hidden &&
          find(c.s.users, event.organizerId).roles.includes("organizer") &&
          salesOpen(event, c.now()),
        "SALES_CLOSED",
      );
      check(
        !c.s.holds.some((hold) => hold.userId === user.id && hold.status === "Active"),
        "ACTIVE_HOLD",
      );
      const quantity = input.gaQty;
      const requested = input.seats;
      check((quantity == null) !== (requested == null), "SELECTION");
      const available = allSeats(event);
      const occupied = new Set(
        c.s.tickets.filter((ticket) => ticket.eventId === event.id && !ticket.refunded)
          .map((ticket) => seatIdentity(ticket.place)),
      );
      for (const hold of c.s.holds) {
        if (hold.eventId !== event.id || hold.status !== "Active") continue;
        for (const place of hold.seats) occupied.add(seatIdentity(place));
      }

      let seats: Seat[];
      if (quantity != null) {
        check(
          event.kind === "ga" && recordInput(quantity) &&
            nonemptyText(quantity.groupId, 128) &&
            Number.isSafeInteger(quantity.qty) && quantity.qty > 0,
          "QUANTITY",
        );
        checkOrderSize(quantity.qty);
        seats = available.filter(
          (seat) => seat.groupId === quantity.groupId && !occupied.has(seatIdentity(seat)),
        ).slice(0, quantity.qty);
        check(seats.length === quantity.qty, "CAPACITY");
      } else {
        check(event.kind === "seated" && Array.isArray(requested) && requested.length > 0, "SELECTION");
        checkOrderSize(requested.length);
        const places = new Map(available.map((place) => [seatIdentity(place), place]));
        seats = requested.map((seat) => {
          check(
            recordInput(seat) && nonemptyText(seat.groupId, 128) &&
              Number.isSafeInteger(seat.row) && Number.isSafeInteger(seat.seat) &&
              seat.unit === undefined,
            "SEAT",
          );
          const key = seatIdentity(seat);
          const place = places.get(key);
          check(place, "SEAT");
          check(!occupied.has(key), "SEAT_TAKEN", "Տեղն արդեն զբաղված է");
          places.delete(key);
          return place;
        });
      }

      const hold: Hold = {
        id: id(),
        userId: user.id,
        eventId: event.id,
        seats,
        expiresAt: c.now() + 600000,
        status: "Active",
      };
      c.s.holds.push(hold);
      return hold;
    },

    getHold: (key: string) => ownHold(c, key),
    releaseHold: (key: string) => {
      const h = ownHold(c, key);
      check(h.status !== "Paid", "HOLD_PAID");
      checkNoPendingPayment(c, key);
      h.status = "Released";
    },
    quote: (key: string, promoCode?: string, souvenirId?: string) =>
      makeQuote(c, ownHold(c, key), { promoCode, souvenirId }),
    pay: (key: string, options?: PaymentOptions) => beginPay(c, key, options),
  };
}
