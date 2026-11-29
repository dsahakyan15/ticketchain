import { breakdown } from "@/domain/money";
import { allSeats } from "./local/core";
import type { State } from "./state";
const initial: State = {
  version: 1,
  seedInventory: true,
  sessionId: null,
  users: [
    {
      id: "aram",
      name: "Արամ Մելքոնյան",
      email: "aram.melkonyan@gmail.com",
      roles: ["participant"],
      wallets: [
        {
          address: "4fJp9QmZxRk2Lw8vTn3HcYd6sBaE1uGq7VjN5oKr2Wm",
          name: "Ներդրված դրամապանակ",
          embedded: true,
        },
      ],
      balance: 120,
      pendingPayout: 0,
      demo: true,
    },
    {
      id: "lilit",
      name: "Լիլիթ Հովհաննիսյան",
      email: "lilit.hovh@mail.ru",
      roles: ["participant"],
      wallets: [
        {
          address: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU3fQa",
          name: "Phantom",
          embedded: false,
        },
      ],
      balance: 120,
      pendingPayout: 0,
      demo: true,
    },
    {
      id: "yl",
      name: "Երևան Լայվ ՍՊԸ",
      email: "yl@ticketchain.demo",
      roles: ["participant", "organizer"],
      wallets: [
        {
          address: "4fJp9QmZxRk2Lw8vTn3HcYd6sBaE1uGq7VjN5oKr0",
          name: "Ներդրված դրամապանակ",
          embedded: true,
        },
      ],
      balance: 120,
      pendingPayout: 0,
      demo: true,
    },
    {
      id: "gor",
      name: "Գոռ Սարգսյան",
      email: "gor@ticketchain.demo",
      roles: ["participant", "controller"],
      wallets: [
        {
          address: "4fJp9QmZxRk2Lw8vTn3HcYd6sBaE1uGq7VjN5oKr1",
          name: "Ներդրված դրամապանակ",
          embedded: true,
        },
      ],
      balance: 120,
      pendingPayout: 0,
      demo: true,
    },
    {
      id: "admin",
      name: "Platform Admin",
      email: "admin@ticketchain.demo",
      roles: ["participant", "admin"],
      wallets: [
        {
          address: "4fJp9QmZxRk2Lw8vTn3HcYd6sBaE1uGq7VjN5oKr2",
          name: "Ներդրված դրամապանակ",
          embedded: true,
        },
      ],
      balance: 120,
      pendingPayout: 0,
      demo: true,
    },
  ],
  events: [
    {
      id: "khach123",
      organizerId: "yl",
      title: "Խաչատրյան 123. Գայանե և Սպարտակ",
      type: "Համերգ",
      city: "Երևան",
      venue: "Արամ Խաչատրյան համերգասրահ",
      kind: "seated",
      startsAt: 1798470000000,
      salesStart: 1793520000000,
      tone: "#c6f24e",
      description:
        "Հայաստանի պետական սիմֆոնիկ նվագախումբը նվագում է Արամ Խաչատրյանի «Գայանե» և «Սպարտակ» բալետների սյուիտները։ Տևողությունը՝ 2 ժամ ընդմիջումով։",
      limit: 4,
      souvenirDiscount: 0.15,
      groups: [
        {
          id: "vip",
          name: "VIP",
          rows: 4,
          seats: 20,
          price: 17000,
          resaleMin: 3000,
          supply: 80,
        },
        {
          id: "parter",
          name: "Պարտեր",
          rows: 8,
          seats: 24,
          price: 9000,
          supply: 192,
          resaleMin: 1100,
        },
        {
          id: "amfi",
          name: "Ամֆիթատրոն",
          rows: 6,
          seats: 24,
          price: 5000,
          supply: 144,
          resaleMin: 1100,
        },
      ],
      controllerIds: ["gor"],
      cancelled: false,
      firstSale: false,
      endsAt: 1798477200000,
    },
    {
      id: "jazz",
      organizerId: "yl",
      title: "Երևանյան ջազ գիշեր",
      type: "Համերգ",
      city: "Երևան",
      venue: "Կամերային երաժշտության տուն",
      kind: "ga",
      startsAt: 1799944200000,
      salesStart: 1793520000000,
      tone: "#c6f24e",
      description:
        "Չորս տրիո մեկ երեկոյում՝ ստանդարտներ և հայկական ժողովրդական մեղեդիներ ջազային մշակմամբ։",
      limit: 4,
      souvenirDiscount: 0.15,
      groups: [
        {
          id: "ga",
          name: "Ընդհանուր մուտք",
          supply: 220,
          price: 6000,
          resaleMin: 1100,
        },
      ],
      controllerIds: ["gor"],
      cancelled: false,
      firstSale: false,
      endsAt: 1799951400000,
    },
    {
      id: "derby",
      organizerId: "yl",
      title: "Արարատ-Արմենիա — Փյունիկ",
      type: "Սպորտ",
      city: "Երևան",
      venue: "Հանրապետական մարզադաշտ",
      kind: "ga",
      startsAt: 1797944400000,
      salesStart: 1793520000000,
      tone: "#c6f24e",
      description:
        "Բարձրագույն խմբի 15-րդ տուր։ Դարպասները բացվում են խաղից 90 րոպե առաջ։",
      limit: 2,
      souvenirDiscount: 0.15,
      groups: [
        {
          id: "west",
          name: "Արևմտյան տրիբունա",
          supply: 4000,
          price: 5000,
          resaleMin: 1100,
        },
        {
          id: "east",
          name: "Արևելյան տրիբունա",
          supply: 6000,
          price: 3000,
          resaleMin: 1100,
        },
      ],
      controllerIds: ["gor"],
      cancelled: false,
      firstSale: false,
      endsAt: 1797951600000,
    },
    {
      id: "hamlet",
      organizerId: "yl",
      title: "Համլետ",
      type: "Թատրոն",
      city: "Երևան",
      venue: "Սունդուկյանի անվան թատրոն",
      kind: "ga",
      startsAt: 1796482800000,
      salesStart: 1793520000000,
      tone: "#c6f24e",
      description:
        "Շեքսպիրի ողբերգությունը Վարդան Մկրտչյանի բեմադրությամբ, 3 ժամ 10 րոպե։",
      limit: 4,
      souvenirDiscount: 0.15,
      groups: [
        {
          id: "parter",
          name: "Պարտեր",
          supply: 300,
          price: 7000,
          resaleMin: 1100,
        },
        {
          id: "balcony",
          name: "Պատշգամբ",
          supply: 180,
          price: 4000,
          resaleMin: 1100,
        },
      ],
      controllerIds: ["gor"],
      cancelled: false,
      firstSale: false,
      endsAt: 1796490000000,
    },
    {
      id: "gyumri",
      organizerId: "yl",
      title: "Գյումրու ձմեռային երեկո",
      type: "Թատրոն",
      city: "Գյումրի",
      venue: "Վ. Աճեմյանի անվան դրամատիկական թատրոն",
      kind: "ga",
      startsAt: 1801317600000,
      salesStart: 1796889600000,
      tone: "#c6f24e",
      description:
        "Գյումրեցի դերասանների համերգային ներկայացում։ Վաճառքը կսկսվի կազմակերպչի KYC-ն հաստատելուց հետո։",
      limit: 4,
      souvenirDiscount: 0.15,
      groups: [
        {
          id: "ga",
          name: "Ընդհանուր մուտք",
          supply: 400,
          price: 3000,
          resaleMin: 1100,
        },
      ],
      controllerIds: ["gor"],
      cancelled: false,
      firstSale: false,
      endsAt: 1801324800000,
    },
    {
      id: "rock",
      organizerId: "yl",
      title: "Ձմեռային ռոք փառատոն",
      type: "Փառատոն",
      city: "Երևան",
      venue: "Կարեն Դեմիրճյանի անվան համալիր",
      kind: "ga",
      startsAt: 1797688800000,
      salesStart: 1793520000000,
      tone: "#c6f24e",
      description: "Ութ խումբ երկու բեմի վրա՝ 18:00-ից մինչև կեսգիշեր։",
      limit: 4,
      souvenirDiscount: 0.15,
      groups: [
        {
          id: "fan",
          name: "Fan zone",
          supply: 800,
          price: 20000,
          resaleMin: 1100,
        },
        {
          id: "ga",
          name: "Ընդհանուր մուտք",
          supply: 5200,
          price: 12000,
          resaleMin: 1100,
        },
      ],
      controllerIds: ["gor"],
      cancelled: false,
      firstSale: false,
      endsAt: 1797696000000,
    },
    {
      id: "oldfolk",
      organizerId: "yl",
      title: "Ազգային պարի երեկո",
      type: "Համերգ",
      city: "Երևան",
      venue: "Կամերային երաժշտության տուն",
      kind: "ga",
      startsAt: 1789398000000,
      salesStart: 1793520000000,
      tone: "#c6f24e",
      description:
        "Չորս տրիո մեկ երեկոյում՝ ստանդարտներ և հայկական ժողովրդական մեղեդիներ ջազային մշակմամբ։",
      limit: 4,
      souvenirDiscount: 0.15,
      groups: [
        {
          id: "ga",
          name: "Ընդհանուր մուտք",
          supply: 220,
          price: 6000,
          resaleMin: 1100,
        },
      ],
      controllerIds: ["gor"],
      cancelled: false,
      firstSale: true,
      endsAt: 1789405200000,
    },
  ],
  holds: [],
  tickets: [
    {
      id: "TC-HISTORY",
      eventId: "oldfolk",
      ownerId: "lilit",
      ownerAddress: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU3fQa",
      place: {
        groupId: "ga",
        unit: 1,
      },
      status: "Burned",
      mint: "9wFzT7yq6L8PNYzpvCvY61tSDywbJTeYPeGJcNdzxBQa",
      paid: 4000,
      originalPrice: 4000,
      emailToken: "history-only",
      boughtAt: 1788249600000,
    },
  ],
  listings: [],
  passes: [],
  souvenirs: [
    {
      id: "SV-HISTORY",
      ticketId: "TC-HISTORY",
      eventId: "oldfolk",
      ownerId: "lilit",
      organizerId: "yl",
      discount: 0.15,
      createdAt: 1789398000000,
    },
  ],
  promos: [],
  kyc: [],
  txs: [],
  mails: [],
  scans: [],
  payouts: [],
};
// Original MVP inventory, with the live walkthrough seat kept free.
const sold: Record<string, Record<string, number>> = {
  khach123: { vip: 61, parter: 158, amfi: 93 },
  jazz: { ga: 174 },
  derby: { west: 2310, east: 4185 },
  hamlet: { parter: 212, balcony: 64 },
  gyumri: { ga: 0 },
  rock: { fan: 523, ga: 1940 },
};
for (const [id, name, approved] of [
  ["jz", "Ջազ Արտ Հիմնադրամ", true],
  ["ff", "ՖուտԱրենա ՍՊԸ", true],
  ["gp", "Գյումրի Փրոդաքշն", false],
] as const) {
  initial.users.push({
    ...structuredClone(initial.users[2]),
    id,
    name,
    email: id + "@ticketchain.demo",
    roles: approved ? ["participant", "organizer"] : ["participant"],
    demo: false,
    wallets: [
      {
        address: "11111111111111111111111111111111" + id,
        name: "Ներդրված դրամապանակ",
        embedded: true,
      },
    ],
  });
  initial.kyc.push({
    id: "kyc-" + id,
    userId: id,
    organization: name,
    taxId: id === "gp" ? "04428319" : "12345678",
    status: approved ? "approved" : "pending",
    createdAt: 1793520000000,
  });
}
initial.events.find((e) => e.id === "jazz")!.organizerId = "jz";
initial.events.find((e) => e.id === "derby")!.organizerId = "ff";
initial.events.find((e) => e.id === "gyumri")!.organizerId = "gp";
initial.users.push({
  id: "seed-audience",
  name: "Հանդիսատես",
  email: "inventory@ticketchain.demo",
  roles: ["participant"],
  wallets: [
    {
      address: "11111111111111111111111111111111",
      name: "Inventory",
      embedded: true,
    },
  ],
  service: true,
  balance: 0,
  pendingPayout: 0,
});
for (const e of initial.events) {
  if (!sold[e.id]) continue;
  for (const g of e.groups) {
    let seats = allSeats(e).filter((s) => s.groupId === g.id);
    if (e.kind === "seated") {
      seats = seats.filter(
        (s) =>
          !(
            e.id === "khach123" &&
            g.id === "vip" &&
            s.row === 3 &&
            s.seat === 12
          ),
      );
      const hash = (s: (typeof seats)[number]) =>
        (s.row! * 7919 + s.seat! * 104729 + g.id.length * 31) % 997;
      seats.sort((a, b) => hash(a) - hash(b));
    }
    for (const [index, place] of seats.slice(0, sold[e.id][g.id]).entries()) {
      const id = "SEED-" + e.id + "-" + g.id + "-" + index;
      initial.tickets.push({
        id,
        eventId: e.id,
        ownerId: "seed-audience",
        ownerAddress: "11111111111111111111111111111111",
        place,
        status: "Active",
        mint: id,
        paid: g.price,
        originalPrice: g.price,
        emailToken: id,
        boughtAt: e.salesStart,
      });
    }
  }
  e.firstSale = initial.tickets.some((t) => t.eventId === e.id);
  const amount = e.groups.reduce(
    (n, g) => n + sold[e.id][g.id] * breakdown(g.price).face,
    0,
  );
  if (amount)
    initial.payouts.push({
      id: "seed-payout-" + e.id,
      eventId: e.id,
      userId: e.organizerId,
      amount,
      status: "held",
    });
}
for (const u of initial.users) {
  u.activeWallet = u.wallets[0].address;
  u.needsOnboarding = false;
}
export function seed(): State {
  return structuredClone(initial);
}
