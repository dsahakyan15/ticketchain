// TicketChain: демо-данные первого этапа. Все суммы в драмах (AMD); итоги считаются из строк, а не вписываются.
// Сценарий совпадает с текстом курсовой: Арам покупает VIP, 3-й ряд, 12-е место за 17 000 ֏, перепродаёт Лилит за 20 000 ֏.
(() => {
  const USDC_RATE = 390; // 1 mock-USDC = 390 ֏
  const PLATFORM = 0.10;
  // перепродажа: цена от минимума категории (организатор, не ниже 1 100 ֏) до первичной финальной цены + 10 000 ֏;
  // платформа берёт 7 % (network fee внутри), организатор с перепродажи ничего не получает
  const RESALE_FEE = 0.07, RESALE_MIN = 1100, RESALE_MARKUP = 10000, LIMIT_MAX = 4;

  // округление вверх до 2 значащих цифр, а если это добавляет больше 5 % — до 3 (раздел «Խնդրի դրվածք»)
  function roundUp(v, digits) {
    const mag = 10 ** (Math.floor(Math.log10(v)) - digits + 1);
    return Math.ceil(v / mag) * mag;
  }
  function finalFromFace(face) {
    const raw = face + Math.round(face * PLATFORM);
    let fin = roundUp(raw, 2);
    if ((fin - raw) / raw > 0.05) fin = roundUp(raw, 3);
    return fin;
  }
  // организатор выбирает круглую финальную цену, номинал подбирается так, чтобы service fee был минимальным
  function faceFromFinal(fin) {
    let face = Math.floor(fin / (1 + PLATFORM) / 50) * 50;
    while (finalFromFace(face + 50) === fin) face += 50;
    return face;
  }
  function breakdown(fin) {
    const face = faceFromFinal(fin), platform = Math.round(face * PLATFORM);
    return { face, platform, fee: fin - face - platform, final: fin };
  }
  function discounted(fin, pct) { return Math.ceil(fin * (1 - pct) / 100) * 100; }
  function resale(price) {
    const fee = Math.round(price * RESALE_FEE);
    return { fee, seller: price - fee };
  }
  function resaleRange(g) { return { min: Math.max(g.resaleMin || RESALE_MIN, RESALE_MIN), max: g.price + RESALE_MARKUP }; }

  const b = breakdown(17000);
  console.assert(b.face === 15450 && b.platform === 1545 && b.fee === 5, 'VIP breakdown как в табл. 2.2', b);
  console.assert(discounted(17000, 0.15) === 14500, 'скидка 15 %');
  const r = resale(20000);
  console.assert(r.seller === 18600 && r.fee === 1400, 'перепродажа как в табл. 2.2', r);

  const organizers = [
    { id: 'yl', name: 'Երևան Լայվ ՍՊԸ', kyc: 'approved', since: '2026-03-12' },
    { id: 'jz', name: 'Ջազ Արտ Հիմնադրամ', kyc: 'approved', since: '2026-05-02' },
    { id: 'gp', name: 'Գյումրի Փրոդաքշն', kyc: 'pending', since: '2026-11-02' },
    { id: 'ff', name: 'ՖուտԱրենա ՍՊԸ', kyc: 'approved', since: '2026-06-20' },
  ];

  // seated: схема зала (зоны рядами), ga: категории без мест
  const events = [
    { id: 'khach123', title: 'Խաչատրյան 123. Գայանե և Սպարտակ', type: 'Համերգ', city: 'Երևան',
      venue: 'Արամ Խաչատրյան համերգասրահ', date: '2026-11-28', time: '19:00', org: 'yl', kind: 'seated',
      limit: 4, tone: '#c6f24e',
      zones: [
        { id: 'vip', name: 'VIP', rows: 4, seats: 20, price: 17000, resaleMin: 3000 },
        { id: 'parter', name: 'Պարտեր', rows: 8, seats: 24, price: 9000 },
        { id: 'amfi', name: 'Ամֆիթատրոն', rows: 6, seats: 24, price: 5000 },
      ],
      about: 'Հայաստանի պետական սիմֆոնիկ նվագախումբը նվագում է Արամ Խաչատրյանի «Գայանե» և «Սպարտակ» բալետների սյուիտները։ Տևողությունը՝ 2 ժամ ընդմիջումով։' },
    { id: 'jazz', title: 'Երևանյան ջազ գիշեր', type: 'Համերգ', city: 'Երևան',
      venue: 'Կամերային երաժշտության տուն', date: '2026-11-14', time: '20:30', org: 'jz', kind: 'ga',
      limit: 4,
      cats: [{ id: 'ga', name: 'Ընդհանուր մուտք', supply: 220, price: 6000 }],
      about: 'Չորս տրիո մեկ երեկոյում՝ ստանդարտներ և հայկական ժողովրդական մեղեդիներ ջազային մշակմամբ։' },
    { id: 'derby', title: 'Արարատ-Արմենիա — Փյունիկ', type: 'Սպորտ', city: 'Երևան',
      venue: 'Հանրապետական մարզադաշտ', date: '2026-11-22', time: '17:00', org: 'ff', kind: 'ga',
      limit: 2,
      cats: [{ id: 'west', name: 'Արևմտյան տրիբունա', supply: 4000, price: 5000 },
             { id: 'east', name: 'Արևելյան տրիբունա', supply: 6000, price: 3000 }],
      about: 'Բարձրագույն խմբի 15-րդ տուր։ Դարպասները բացվում են խաղից 90 րոպե առաջ։' },
    { id: 'hamlet', title: 'Համլետ', type: 'Թատրոն', city: 'Երևան',
      venue: 'Սունդուկյանի անվան թատրոն', date: '2026-12-05', time: '19:00', org: 'yl', kind: 'ga',
      limit: 4,
      cats: [{ id: 'parter', name: 'Պարտեր', supply: 300, price: 7000 },
             { id: 'balcony', name: 'Պատշգամբ', supply: 180, price: 4000 }],
      about: 'Շեքսպիրի ողբերգությունը Վարդան Մկրտչյանի բեմադրությամբ, 3 ժամ 10 րոպե։' },
    { id: 'gyumri', title: 'Գյումրու ձմեռային երեկո', type: 'Թատրոն', city: 'Գյումրի',
      venue: 'Վ. Աճեմյանի անվան դրամատիկական թատրոն', date: '2026-11-30', time: '18:00', org: 'gp', kind: 'ga',
      limit: 4,
      cats: [{ id: 'ga', name: 'Ընդհանուր մուտք', supply: 400, price: 3000 }],
      about: 'Գյումրեցի դերասանների համերգային ներկայացում։ Վաճառքը կսկսվի կազմակերպչի KYC-ն հաստատելուց հետո։' },
    { id: 'rock', title: 'Ձմեռային ռոք փառատոն', type: 'Փառատոն', city: 'Երևան',
      venue: 'Կարեն Դեմիրճյանի անվան համալիր', date: '2026-12-19', time: '18:00', org: 'yl', kind: 'ga',
      limit: 4,
      cats: [{ id: 'fan', name: 'Fan zone', supply: 800, price: 20000 },
             { id: 'ga', name: 'Ընդհանուր մուտք', supply: 5200, price: 12000 }],
      about: 'Ութ խումբ երկու բեմի վրա՝ 18:00-ից մինչև կեսգիշեր։' },
  ];

  // продажи: для seated задаём проданные места явно, чтобы схема и цифры совпадали
  const sold = {
    khach123: { vip: 61, parter: 158, amfi: 93 },
    jazz: { ga: 174 }, derby: { west: 2310, east: 4185 }, hamlet: { parter: 212, balcony: 64 },
    gyumri: { ga: 0 }, rock: { fan: 523, ga: 1940 },
  };

  for (const e of events) {
    const groups = e.kind === 'seated' ? e.zones.map((z) => ({ ...z, supply: z.rows * z.seats })) : e.cats;
    e.groups = groups.map((g) => ({ ...g, sold: sold[e.id][g.id] }));
    e.capacity = e.groups.reduce((s, g) => s + g.supply, 0);
    e.soldTotal = e.groups.reduce((s, g) => s + g.sold, 0);
    e.fromPrice = Math.min(...e.groups.map((g) => g.price));
    e.revenue = e.groups.reduce((s, g) => s + g.sold * g.price, 0);
    console.assert(e.groups.every((g) => g.sold <= g.supply), 'sold <= supply', e.id);
    console.assert(e.limit >= 1 && e.limit <= LIMIT_MAX, 'лимит организатора не больше 4', e.id);
  }

  // детерминированная схема проданных мест: место занято, если его хэш попадает в долю проданных
  function seatTaken(eventId, zoneId, row, seat) {
    const e = events.find((x) => x.id === eventId), z = e.groups.find((g) => g.id === zoneId);
    if (eventId === 'khach123' && zoneId === 'vip' && row === 3 && seat === 12) return true; // место Арама
    const all = [];
    for (let r1 = 1; r1 <= z.rows; r1++) for (let s1 = 1; s1 <= z.seats; s1++) all.push([r1, s1]);
    const h = ([r1, s1]) => ((r1 * 7919 + s1 * 104729 + zoneId.length * 31) % 997);
    const ranked = all.filter(([r1, s1]) => !(eventId === 'khach123' && zoneId === 'vip' && r1 === 3 && s1 === 12))
      .sort((a, b) => h(a) - h(b)).slice(0, z.sold - (zoneId === 'vip' ? 1 : 0));
    return ranked.some(([r1, s1]) => r1 === row && s1 === seat);
  }

  const users = {
    aram: { id: 'aram', name: 'Արամ Մելքոնյան', email: 'aram.melkonyan@gmail.com', login: 'google',
            wallet: '4fJp9QmZxRk2Lw8vTn3HcYd6sBaE1uGq7VjN5oKr2Wm', balance: 0 },
    lilit: { id: 'lilit', name: 'Լիլիթ Հովհաննիսյան', email: 'lilit.hovh@mail.ru', login: 'phantom',
             wallet: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU3fQa', balance: 120 },
  };

  const tickets = [
    { id: 'TC-7Q3M', event: 'khach123', group: 'vip', row: 3, seat: 12, owner: 'lilit', status: 'Active',
      mint: '9wFz…hT4k', bought: '2026-10-12', price: 20000, from: 'resale' },
    { id: 'TC-2K8D', event: 'jazz', group: 'ga', owner: 'lilit', status: 'Active', mint: '3bRp…Lw9e',
      bought: '2026-10-30', price: 6000, from: 'primary' },
    { id: 'TC-5N1X', event: 'derby', group: 'west', owner: 'lilit', status: 'Listed', mint: '6tYc…aQ2m',
      bought: '2026-10-21', price: 5000, from: 'primary', listPrice: 6500 },
    { id: 'TC-0H6V', event: 'oldfolk', group: 'ga', owner: 'lilit', status: 'Burned', mint: 'Fq8n…Zx1c',
      bought: '2026-09-02', price: 4000, from: 'primary' },
  ];

  const souvenirs = [
    { id: 'SV-118', title: 'Ազգային պարի երեկո', date: '2026-09-14', venue: 'Օպերայի և բալետի թատրոն',
      perk: '15 % զեղչ «Երևան Լայվ»-ի հաջորդ միջոցառման համար', org: 'yl' },
  ];

  const listings = [
    { id: 'L-301', event: 'khach123', group: 'parter', row: 6, seat: 9, seller: 'Ս. Գ.', listed: '2026-11-03 21:40', price: 11000 },
    { id: 'L-302', event: 'rock', group: 'fan', seller: 'Ա. Մ.', listed: '2026-11-03 18:12', price: 26000 },
    { id: 'L-303', event: 'derby', group: 'west', seller: 'Լ. Հ.', listed: '2026-11-02 10:05', mine: true, price: 6500, ticket: 'TC-5N1X' },
    { id: 'L-304', event: 'hamlet', group: 'parter', seller: 'Կ. Ս.', listed: '2026-11-01 16:30', price: 7000 },
    { id: 'L-305', event: 'jazz', group: 'ga', seller: 'Տ. Վ.', listed: '2026-10-31 12:48', price: 8000 },
  ];

  for (const l of listings) {
    const e = events.find((x) => x.id === l.event), g = e.groups.find((x) => x.id === l.group), rr = resaleRange(g);
    console.assert(l.price >= rr.min && l.price <= rr.max, 'цена листинга в допустимом диапазоне', l.id);
  }

  const promos = [
    { code: 'IDRAM10', partner: 'Idram', pct: 0.10, used: 38, limit: 200 },
    { code: 'UCOM5', partner: 'Ucom', pct: 0.05, used: 112, limit: 300 },
  ];

  // продажи «Խաչատրյան 123» по дням (последние 14 дней), сумма равна soldTotal
  const salesDays = ['22.10', '23.10', '24.10', '25.10', '26.10', '27.10', '28.10', '29.10', '30.10', '31.10', '01.11', '02.11', '03.11', '04.11'];
  const salesByDay = [41, 18, 12, 9, 22, 14, 11, 8, 27, 35, 19, 31, 46, 19];
  const k = events.find((e) => e.id === 'khach123');
  console.assert(salesByDay.reduce((s, v) => s + v, 0) === k.soldTotal, 'продажи по дням = soldTotal');

  // доход платформы за 14 дней по источникам, ֏
  const revenueDays = salesDays;
  const revenuePrimary = [61200, 28400, 19800, 16100, 37500, 22900, 18300, 14700, 44800, 58100, 31600, 52400, 76900, 30200];
  const resaleCount = 41; // 7 % с перепродаж по ~17 000 ֏ = 1 190 ֏ за каждую
  const revenueResale = [5950, 2380, 0, 1190, 3570, 2380, 1190, 0, 4760, 7140, 3570, 5950, 8330, 2380];
  console.assert(revenueResale.reduce((s, v) => s + v, 0) === resaleCount * 1190, 'перепродажи = 41 × 1 190');
  const revenueFees = [205, 90, 60, 45, 110, 70, 55, 40, 135, 175, 95, 155, 230, 95];

  const txlog = [
    { at: '04.11 00:41', kind: 'Mint', who: '7xKX…3fQa', what: 'TC-2K8D · Երևանյան ջազ գիշեր', amount: 6000, sig: '5hG2…Kq9P' },
    { at: '03.11 23:58', kind: 'Burn', who: 'Հսկիչ Գ. Ս.', what: 'TC-0H6V · Ազգային պարի երեկո', amount: 0, sig: '2mXc…Yt7A' },
    { at: '03.11 22:14', kind: 'Resale', who: '7xKX…3fQa', what: 'TC-7Q3M · VIP, 3 շ., 12 տ.', amount: 20000, sig: '4wLp…Bn3D' },
    { at: '03.11 21:40', kind: 'List', who: 'Ս. Գ.', what: 'Պարտեր, 6 շ., 9 տ.', amount: 11000, sig: '3Qe8…Vr5L' },
    { at: '03.11 19:02', kind: 'Refund', who: 'Համակարգ', what: 'Չեղարկված. Աշնան ֆոլկ', amount: -4000, sig: '6Tn1…Hc2W' },
  ];

  const kyc = [
    { org: 'Գյումրի Փրոդաքշն', taxId: '04428319', sent: '02.11.2026', docs: 3 },
    { org: 'Արտ Սթեյջ ՍՊԸ', taxId: '02261547', sent: '03.11.2026', docs: 2 },
  ];

  const platformUsers = [
    { name: 'Լիլիթ Հովհաննիսյան', email: 'l•••@mail.ru', login: 'Phantom', tickets: 3 },
    { name: 'Արամ Մելքոնյան', email: 'a•••@gmail.com', login: 'Google', tickets: 0 },
    { name: 'Սոնա Գրիգորյան', email: 's•••@gmail.com', login: 'Google', tickets: 2 },
    { name: 'Կարեն Սաֆարյան', email: 'k•••@yandex.ru', login: 'Phantom', tickets: 5 },
  ];

  window.TC = {
    USDC_RATE, PLATFORM, RESALE_FEE, RESALE_MIN, RESALE_MARKUP, LIMIT_MAX, resaleCount, organizers, events, users, tickets, souvenirs, listings, promos,
    salesDays, salesByDay, revenueDays, revenuePrimary, revenueResale, revenueFees, txlog, kyc, platformUsers,
    breakdown, discounted, resale, resaleRange, finalFromFace, faceFromFinal, seatTaken,
    pastEvents: { oldfolk: { title: 'Ազգային պարի երեկո', venue: 'Օպերայի և բալետի թատրոն', date: '2026-09-14', time: '19:00' } },
  };
})();
