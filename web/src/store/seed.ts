import { breakdown } from "@/domain/money";
import { allSeats } from "./local/core";
import type { State } from "./state";
import type { Event } from "./types";

const studioTitles = {
  khach123: ["Խաչատրյան 123. Գայանե և Սպարտակ", "Khachaturian 123: Gayane and Spartacus", "Արամ Խաչատրյան համերգասրահ", "Aram Khachaturian Concert Hall"],
  jazz: ["Երևանյան ջազ գիշեր", "Yerevan Jazz Night", "Կամերային երաժշտության տուն", "Komitas Chamber Music House"],
  derby: ["Արարատ-Արմենիա — Փյունիկ", "Ararat-Armenia vs. Pyunik", "Հանրապետական մարզադաշտ", "Republican Stadium"],
  hamlet: ["Համլետ", "Hamlet", "Սունդուկյանի անվան թատրոն", "Sundukyan Theatre"],
  gyumri: ["Գյումրու ձմեռային երեկո", "Winter Evening in Gyumri", "Վ. Աճեմյանի անվան դրամատիկական թատրոն", "Vardan Achemyan Drama Theatre"],
  rock: ["Ձմեռային ռոք փառատոն", "Winter Rock Festival", "Կարեն Դեմիրճյանի անվան համալիր", "Karen Demirchyan Complex"],
  oldfolk: ["Ազգային պարի երեկո", "Armenian Folk Dance Evening", "Կամերային երաժշտության տուն", "Komitas Chamber Music House"],
} as const;

const studioDefaults = {
  organizerId: "yl",
  city: "Երևան",
  salesStart: Date.parse("2026-12-01T09:00:00+04:00"),
  tone: "#245342",
  souvenirDiscount: 0.15,
  controllerIds: ["gor"],
  cancelled: false,
  firstSale: false,
};

const cinemaZones: Event["groups"] = [
  { id: "standard", name: "Ստանդարտ", rows: 5, seats: 12, supply: 60, price: 5000, resaleMin: 1100 },
];
const theatreZones: Event["groups"] = [
  { id: "parter", name: "Պարտեր", rows: 7, seats: 14, supply: 98, price: 7000, resaleMin: 1100 },
  { id: "balcony", name: "Պատշգամբ", rows: 4, seats: 12, supply: 48, price: 4000, resaleMin: 1100 },
];

const studioEvents: Event[] = [
  {
    ...studioDefaults,
    id: "interstellar",
    title: "Interstellar",
    type: "Կինո",
    venue: "Cinema Moscow",
    kind: "seated",
    startsAt: Date.parse("2026-12-18T19:30:00+04:00"),
    endsAt: Date.parse("2026-12-18T22:20:00+04:00"),
    description: "Քրիստոֆեր Նոլանի գիտաֆանտաստիկ ֆիլմը։ Կուպերն ու հետազոտողների խումբը հեռանում են Երկրից՝ մարդկության համար նոր տուն գտնելու հույսով։",
    groups: cinemaZones,
  },
  {
    ...studioDefaults,
    id: "swan-lake",
    title: "Swan Lake",
    type: "Բալետ",
    venue: "Armenian National Opera and Ballet Theatre",
    kind: "seated",
    startsAt: Date.parse("2027-01-24T19:00:00+04:00"),
    endsAt: Date.parse("2027-01-24T21:30:00+04:00"),
    description: "Չայկովսկու դասական բալետը՝ չորս գործողությամբ։",
    groups: [{ id: "parter", name: "Պարտեր", rows: 7, seats: 16, supply: 112, price: 8500, resaleMin: 1100 }],
  },
  {
    ...studioDefaults,
    id: "hans-zimmer-live",
    title: "Hans Zimmer Live",
    type: "Համերգ",
    venue: "Karen Demirchyan Complex",
    kind: "ga",
    startsAt: Date.parse("2026-12-20T20:00:00+04:00"),
    endsAt: Date.parse("2026-12-20T22:30:00+04:00"),
    description: "Հանս Ցիմերի երաժշտությունը կինոյից՝ կենդանի նվագախմբի կատարմամբ։",
    groups: [
      { id: "ga", name: "Ընդհանուր մուտք", supply: 160, price: 5000, resaleMin: 1100 },
      { id: "front", name: "Առջևի գոտի", supply: 40, price: 7500, resaleMin: 1100 },
    ],
  },
  {
    ...studioDefaults,
    id: "dune-part-three",
    title: "Dune: Part Three",
    type: "Կինո",
    venue: "Cinema Moscow",
    kind: "seated",
    startsAt: Date.parse("2026-12-19T17:00:00+04:00"),
    endsAt: Date.parse("2026-12-19T19:45:00+04:00"),
    description: "Դենիս Վիլնյովի եռագրության եզրափակիչ մասը՝ Փոլ Ատրեյդեսի ընտրությունների հետևանքների մասին։",
    groups: cinemaZones,
  },
  {
    ...studioDefaults,
    id: "avengers-doomsday",
    title: "Avengers: Doomsday",
    type: "Կինո",
    venue: "Cinema Moscow",
    kind: "seated",
    startsAt: Date.parse("2026-12-20T18:00:00+04:00"),
    endsAt: Date.parse("2026-12-20T21:00:00+04:00"),
    description: "Տարբեր տիեզերքների հերոսները միավորվում են, երբ Doctor Doom-ը վտանգի տակ է դնում նրանց աշխարհները։",
    groups: cinemaZones,
  },

  {
    ...studioDefaults,
    id: "dune-part-two",
    title: "Dune: Part Two",
    type: "Կինո",
    venue: "Cinema Moscow",
    kind: "seated",
    startsAt: Date.parse("2026-12-19T19:30:00+04:00"),
    endsAt: Date.parse("2026-12-19T22:20:00+04:00"),
    description: "Փոլ Ատրեյդեսը միանում է Չանիին և ֆրեմեններին, երբ Արրակիսի պայքարը նոր ընթացք է ստանում։",
    groups: cinemaZones,
  },
  {
    ...studioDefaults,
    id: "oppenheimer",
    title: "Oppenheimer",
    type: "Կինո",
    venue: "Cinema Moscow",
    kind: "seated",
    startsAt: Date.parse("2027-01-06T18:30:00+04:00"),
    endsAt: Date.parse("2027-01-06T21:40:00+04:00"),
    description: "Ռոբերտ Օպենհայմերի պատմությունը՝ գիտական հայտնագործությունների և դրանց հետևանքների սահմանագծում։",
    groups: cinemaZones,
  },
  {
    ...studioDefaults,
    id: "the-batman",
    title: "The Batman",
    type: "Կինո",
    venue: "Cinema Moscow",
    kind: "seated",
    startsAt: Date.parse("2027-01-08T20:00:00+04:00"),
    endsAt: Date.parse("2027-01-08T23:05:00+04:00"),
    description: "Գոթեմի մութ փողոցներում Բեթմենը հետևում է առեղծվածային հանցագործի թողած հուշումներին։",
    groups: cinemaZones,
  },
  {
    ...studioDefaults,
    id: "hamlet-studio",
    title: "Hamlet",
    type: "Թատրոն",
    venue: "Sundukyan Theatre",
    kind: "seated",
    startsAt: Date.parse("2026-12-22T19:00:00+04:00"),
    endsAt: Date.parse("2026-12-22T22:10:00+04:00"),
    description: "Շեքսպիրի ողբերգությունը Դանիայի արքայազնի ընտրության, կասկածի և պատասխանատվության մասին։",
    groups: theatreZones,
  },
  {
    ...studioDefaults,
    id: "the-cherry-orchard",
    title: "The Cherry Orchard",
    type: "Թատրոն",
    venue: "Sundukyan Theatre",
    kind: "seated",
    startsAt: Date.parse("2026-12-29T19:00:00+04:00"),
    endsAt: Date.parse("2026-12-29T21:30:00+04:00"),
    description: "Չեխովի վերջին պիեսը ընտանիքի, անցյալի և կորցնելու վտանգի առաջ կանգնած բալի այգու մասին։",
    groups: theatreZones,
  },
  {
    ...studioDefaults,
    id: "yerevan-music-festival",
    title: "Yerevan Music Festival",
    type: "Փառատոն",
    venue: "Karen Demirchyan Complex",
    kind: "ga",
    startsAt: Date.parse("2027-01-16T17:00:00+04:00"),
    endsAt: Date.parse("2027-01-16T23:00:00+04:00"),
    description: "Երևանյան երաժշտական երեկո՝ կենդանի բեմերով և տարբեր ժանրերի կատարումներով։",
    groups: [{ id: "ga", name: "Ընդհանուր մուտք", supply: 450, price: 6000, resaleMin: 1100 }],
  },
  {
    ...studioDefaults,
    id: "armenia-georgia",
    title: "Armenia vs. Georgia",
    type: "Սպորտ",
    venue: "Republican Stadium",
    kind: "ga",
    startsAt: Date.parse("2027-02-07T19:00:00+04:00"),
    endsAt: Date.parse("2027-02-07T21:00:00+04:00"),
    description: "Ֆուտբոլային հանդիպման օրինակ՝ մարզադաշտի երկու տրիբունաների տոմսերով։",
    groups: [
      { id: "west", name: "Արևմտյան տրիբունա", supply: 400, price: 4500, resaleMin: 1100 },
      { id: "east", name: "Արևելյան տրիբունա", supply: 600, price: 3500, resaleMin: 1100 },
    ],
  },
  {
    ...studioDefaults,
    id: "vivaldi-the-four-seasons",
    title: "Vivaldi: The Four Seasons",
    type: "Համերգ",
    venue: "Aram Khachaturian Concert Hall",
    kind: "seated",
    startsAt: Date.parse("2027-02-13T19:30:00+04:00"),
    endsAt: Date.parse("2027-02-13T21:15:00+04:00"),
    description: "Վիվալդիի չորս ջութակի կոնցերտները՝ կամերային նվագախմբի կատարմամբ։",
    groups: theatreZones,
  },

];

function freshStudioEvents(now: number, rehearsal: boolean): Event[] {
  // A fresh rehearsal needs the entire programme, including its opening film.
  const needsNewDates = rehearsal
    ? studioEvents[0].startsAt <= now
    : studioEvents.every((event) => event.startsAt <= now);
  if (!needsNewDates && !rehearsal) return studioEvents;

  const day = 86400000;
  const yerevanOffset = 4 * 3600000;
  const today = Math.floor((now + yerevanOffset) / day) * day - yerevanOffset;
  const firstShow = studioEvents[0].startsAt;
  const originalDay = Math.floor((firstShow + yerevanOffset) / day) * day - yerevanOffset;
  const shift = needsNewDates ? today + 9 * day - originalDay : 0;

  return studioEvents.map((event) => ({
    ...event,
    salesStart: rehearsal ? Math.min(now - 60000, event.salesStart + shift) : today,
    startsAt: event.startsAt + shift,
    endsAt: event.endsAt + shift,
  }));
}

// Only the built-in accounts have placeholder addresses. Keep custom profiles
// and invitations to other users intact when reopening an existing store.
function updateSeedEmails(state: State) {
  for (const { id, email } of initial.users) {
    if (!email.endsWith("@eventra.demo")) continue;
    const previous = email.replace("@eventra.demo", "@ticketchain.demo");
    const user = state.users.find((u) => u.id === id);
    if (user?.email !== previous || user.emailVerified || user.googleSubject) continue;
    if (state.users.some((u) => u.email.toLowerCase() === email)) continue;
    user.email = email;
    for (const transfer of state.transfers) {
      if (transfer.email === previous && (!transfer.recipientId || transfer.recipientId === id))
        transfer.email = email;
    }
  }
}

export function mergeStudioSeedEvents(state: State, now = Date.now(), { rehearsal = false } = {}): void {
  updateSeedEmails(state);
  const demoAdmin = state.users.find(({ id, demo }) => id === "admin" && demo);
  if (demoAdmin?.name === "Platform Admin") demoAdmin.name = "Հարթակի կառավարիչ";
  for (const event of state.events) {
    const names = studioTitles[event.id as keyof typeof studioTitles];
    if (names && event.title === names[0]) event.title = names[1];
    if (names && event.venue === names[2]) event.venue = names[3];
  }
  for (const event of freshStudioEvents(now, rehearsal)) {
    if (!state.events.some(({ id }) => id === event.id))
      state.events.push(structuredClone(event));
  }
}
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
      balance: 85.5,
      pendingPayout: 0,
      demo: true,
    },
    {
      id: "yl",
      name: "Երևան Լայվ ՍՊԸ",
      email: "yl@eventra.demo",
      roles: ["participant", "organizer"],
      wallets: [
        {
          address: "4fJp9QmZxRk2Lw8vTn3HcYd6sBaE1uGq7VjN5oKr0",
          name: "Ներդրված դրամապանակ",
          embedded: true,
        },
      ],
      balance: 0,
      pendingPayout: 0,
      demo: true,
    },
    {
      id: "gor",
      name: "Գոռ Սարգսյան",
      email: "gor@eventra.demo",
      roles: ["participant", "controller"],
      wallets: [
        {
          address: "4fJp9QmZxRk2Lw8vTn3HcYd6sBaE1uGq7VjN5oKr1",
          name: "Ներդրված դրամապանակ",
          embedded: true,
        },
      ],
      balance: 0,
      pendingPayout: 0,
      demo: true,
    },
    {
      id: "admin",
      name: "Հարթակի կառավարիչ",
      email: "admin@eventra.demo",
      roles: ["participant", "admin"],
      wallets: [
        {
          address: "4fJp9QmZxRk2Lw8vTn3HcYd6sBaE1uGq7VjN5oKr2",
          name: "Ներդրված դրամապանակ",
          embedded: true,
        },
      ],
      balance: 0,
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
  roleRequests: [],
  txs: [],
  mails: [],
  transfers: [],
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
    email: id + "@eventra.demo",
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
  email: "inventory@eventra.demo",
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
export function seed(now = Date.now(), options = { rehearsal: false }): State {
  const state = structuredClone(initial);
  mergeStudioSeedEvents(state, now, options);
  return state;
}
