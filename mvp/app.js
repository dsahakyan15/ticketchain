// TicketChain MVP: hash-роутер, состояние в localStorage, симуляция покупки, QR и сканера.
// Параметры для скриншотов: ?theme=dark|light &role=participant|organizer|controller|admin
//   &demo=sign|pending|success|failed|granted|denied|verifying|invalid|sell  &login=out
(() => {
  const T = window.TC;
  const Q = new URLSearchParams(location.search);
  const DEMO = Q.get('demo');
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nf = new Intl.NumberFormat('hy-AM', { maximumFractionDigits: 0 });
  const amd = (v) => `${v < 0 ? '−' : ''}${nf.format(Math.abs(v)).replace(/ |,/g, ' ')} ֏`;
  const amdRange = (a, b) => `${amd(a).slice(0, -2)}–${amd(b)}`;
  const usdc = (v) => (v / T.USDC_RATE).toFixed(2);
  const MONTHS = ['հնվ', 'փտվ', 'մրտ', 'ապր', 'մյս', 'հնս', 'հլս', 'օգս', 'սեպ', 'հոկ', 'նոյ', 'դեկ'];
  const MONTHS_FULL = ['հունվարի', 'փետրվարի', 'մարտի', 'ապրիլի', 'մայիսի', 'հունիսի', 'հուլիսի', 'օգոստոսի', 'սեպտեմբերի', 'հոկտեմբերի', 'նոյեմբերի', 'դեկտեմբերի'];
  const WEEKDAYS = ['կիրակի', 'երկուշաբթի', 'երեքշաբթի', 'չորեքշաբթի', 'հինգշաբթի', 'ուրբաթ', 'շաբաթ'];
  const dParts = (iso) => { const [y, m, d] = iso.split('-').map(Number); return { y, m, d, wd: new Date(Date.UTC(y, m - 1, d)).getUTCDay() }; };
  const longDate = (iso, time) => { const p = dParts(iso); return `${p.d} ${MONTHS_FULL[p.m - 1]}, ${WEEKDAYS[p.wd]}${time ? `, ${time}` : ''}`; };
  const shortAddr = (a) => `${a.slice(0, 4)}...${a.slice(-4)}`;
  const ev = (id) => T.events.find((e) => e.id === id) || (T.pastEvents[id] && { id, ...T.pastEvents[id], groups: [{ id: 'ga', name: 'Ընդհանուր մուտք' }] });
  const org = (id) => T.organizers.find((o) => o.id === id);
  const grp = (e, gid) => e.groups.find((g) => g.id === gid);
  const place = (t) => { const e = ev(t.event), g = grp(e, t.group); return t.row ? `${g.name}, ${t.row} շարք, ${t.seat} տեղ` : g.name; };

  // ---------- state ----------
  const KEY = 'tc-state-v2';
  const fresh = () => ({
    role: 'participant', user: 'lilit', loggedIn: true, balance: T.users.lilit.balance,
    tickets: JSON.parse(JSON.stringify(T.tickets)), listings: JSON.parse(JSON.stringify(T.listings)),
    inside: { khach123: 0 }, scans: [], kyc: T.kyc.map((k) => ({ ...k, status: 'pending' })),
    draft: { title: 'Նոր տարվա գալա համերգ', venue: 'Արամ Խաչատրյան համերգասրահ', date: '2026-12-30', time: '20:00',
             kind: 'seated', mode: 'final', limit: 4,
             zones: [{ name: 'VIP', qty: 80, value: 17000, rmin: 3000 }, { name: 'Պարտեր', qty: 192, value: 9000, rmin: 1100 }, { name: 'Ամֆիթատրոն', qty: 144, value: 5000, rmin: 1100 }] },
  });
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { S = fresh(); }
  if (DEMO || Q.has('role') || Q.has('login')) S = fresh(); // скриншоты всегда с чистых данных
  if (Q.get('role')) S.role = Q.get('role');
  if (Q.get('login') === 'out') S.loggedIn = false;
  const save = () => { if (!DEMO) localStorage.setItem(KEY, JSON.stringify(S)); };
  const me = () => T.users[S.user];

  // ---------- roles and nav ----------
  const ICON = {
    catalog: '<path d="M3 4h10M3 8h10M3 12h6"/>',
    tickets: '<path d="M2 5h12v2a1.5 1.5 0 0 0 0 3v2H2v-2a1.5 1.5 0 0 0 0-3z"/>',
    market: '<path d="M3 6h10l-1 7H4zM6 6V4.5a2 2 0 0 1 4 0V6"/>',
    dash: '<path d="M3 13V8M8 13V3M13 13V6"/>',
    plus: '<path d="M8 3v10M3 8h10"/>',
    scan: '<path d="M2 5V2h3M11 2h3v3M14 11v3h-3M5 14H2v-3M5 8h6"/>',
    crm: '<path d="M2 3h12v8H2zM5 14h6"/>',
  };
  const icon = (k) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
  const ROLES = {
    participant: { label: 'Մասնակից', home: '#/catalog', nav: [['#/catalog', 'Կատալոգ', 'catalog'], ['#/tickets', 'Իմ տոմսերը', 'tickets'], ['#/market', 'Երկրորդային շուկա', 'market']] },
    organizer: { label: 'Կազմակերպիչ', home: '#/organizer', nav: [['#/organizer', 'Վահանակ', 'dash'], ['#/organizer/new', 'Նոր միջոցառում', 'plus'], ['#/catalog', 'Կատալոգ', 'catalog']] },
    controller: { label: 'Հսկիչ', home: '#/scanner', nav: [['#/scanner', 'Սկաներ', 'scan']] },
    admin: { label: 'Platform Admin', home: '#/admin', nav: [['#/admin', 'CRM', 'crm'], ['#/catalog', 'Կատալոգ', 'catalog']] },
  };

  function renderNav(path) {
    const r = ROLES[S.role];
    const queue = S.role === 'admin' ? S.kyc.filter((k) => k.status === 'pending').length : 0;
    $('#nav').innerHTML = `<div class="group-label">${r.label}</div>` + r.nav.map(([href, label, ic]) => {
      const cur = path === href.slice(1) || (href === '#/catalog' && path.startsWith('/event')) || (href === '#/tickets' && path.startsWith('/ticket/'));
      const count = href === '#/admin' && queue ? `<span class="count">KYC ${queue}</span>` : '';
      return `<a class="nav-item" href="${href}"${cur ? ' aria-current="page"' : ''}>${icon(ic)}<span>${label}</span>${count}</a>`;
    }).join('');
  }

  function renderTop() {
    const u = me();
    const roleSel = `<label class="role"><span>Դեր</span><select class="input" id="roleSel" aria-label="Դեր">${Object.entries(ROLES).map(([k, r]) => `<option value="${k}"${k === S.role ? ' selected' : ''}>${r.label}</option>`).join('')}</select></label>`;
    const wallet = S.loggedIn
      ? `<div class="wallet"><button class="btn ghost faucet" id="faucet" type="button">Faucet +50</button>
           <div class="addr"><b>${shortAddr(u.wallet)}</b><span>${S.balance.toFixed(2)} mock-USDC</span></div>
           <button class="btn" id="logout" type="button">Ելք</button></div>`
      : `<div class="wallet"><button class="btn" id="google" type="button">Sign in with Google</button><button class="btn primary" id="connect" type="button">Connect Wallet</button></div>`;
    $('#topbar').innerHTML = `<button class="btn menu-toggle" id="menuBtn" aria-label="Մենյու" type="button"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M3 4h10M3 8h10M3 12h10"/></svg></button>
      <input class="input search" id="search" type="search" placeholder="Որոնել միջոցառում կամ վայր" aria-label="Որոնում">
      <span class="spacer"></span>${roleSel}<span class="divider" aria-hidden="true"></span>${wallet}`;
    $('#roleSel').onchange = (e) => { S.role = e.target.value; save(); location.hash = ROLES[S.role].home; renderTop(); };
    $('#search').oninput = (e) => { filters.q = e.target.value; if (!location.hash.startsWith('#/catalog')) location.hash = '#/catalog'; else route(); };
    $('#search').value = filters.q;
    $('#menuBtn').onclick = () => $('#sidebar').classList.toggle('open');
    const login = (who) => { S.user = who; S.loggedIn = true; S.balance = T.users[who].balance; save(); renderTop(); route(); };
    if (S.loggedIn) {
      $('#faucet').onclick = () => { S.balance += 50; save(); renderTop(); };
      $('#logout').onclick = () => { S.loggedIn = false; save(); renderTop(); route(); };
    } else {
      $('#google').onclick = () => login('aram');
      $('#connect').onclick = () => login('lilit');
    }
  }

  // ---------- shared bits ----------
  const dateTile = (iso) => { const p = dParts(iso); return `<div class="date-tile" aria-hidden="true"><b>${p.d}</b><span>${MONTHS[p.m - 1]}</span></div>`; };
  const pill = (status) => {
    const cls = { Active: 'pos', Listed: 'warn', Burned: '', approved: 'pos', pending: 'warn', rejected: 'neg' }[status] ?? '';
    const label = { approved: 'KYC հաստատված', pending: 'KYC սպասում է', rejected: 'Մերժված' }[status] || status;
    return `<span class="pill ${cls}">${label}</span>`;
  };

  // ---------- catalogue ----------
  const filters = { q: '', city: 'all', type: 'all' };
  function viewCatalog() {
    const list = T.events.filter((e) => (filters.city === 'all' || e.city === filters.city) && (filters.type === 'all' || e.type === filters.type)
      && (!filters.q || (e.title + e.venue).toLowerCase().includes(filters.q.toLowerCase())))
      .sort((a, b) => a.date.localeCompare(b.date));
    const chips = (key, vals) => vals.map(([v, l]) => `<button class="chip" data-f="${key}" data-v="${v}" aria-pressed="${filters[key] === v}" type="button">${l}</button>`).join('');
    const soon = [...T.events].filter((e) => e.org !== 'gp').sort((a, b) => (b.soldTotal / b.capacity) - (a.soldTotal / a.capacity)).slice(0, 4);
    return `
      <div class="title-row"><div><h1>Միջոցառումներ Հայաստանում</h1>
        <p class="sub">${T.events.length} միջոցառում նոյեմբեր–դեկտեմբեր ամիսներին, տոմսերը NFT են Solana ցանցում</p></div></div>
      <div class="filters"><div class="filter-chips">${chips('city', [['all', 'Բոլոր քաղաքները'], ['Երևան', 'Երևան'], ['Գյումրի', 'Գյումրի']])}</div>
        <span class="spacer"></span><div class="filter-chips">${chips('type', [['all', 'Բոլորը'], ['Համերգ', 'Համերգ'], ['Թատրոն', 'Թատրոն'], ['Սպորտ', 'Սպորտ'], ['Փառատոն', 'Փառատոն']])}</div></div>
      <div class="catalog">
        <section class="panel" aria-label="Միջոցառումների ցանկ">
          <header><h2>Մոտակա միջոցառումները</h2><span class="meta">${list.length} արդյունք · ըստ ամսաթվի</span></header>
          <div>${list.map((e) => {
            const pct = Math.round(e.soldTotal / e.capacity * 100), onSale = org(e.org).kyc === 'approved';
            return `<a class="event-row" href="#/event/${e.id}">${dateTile(e.date)}
              <div><div class="ev-title">${esc(e.title)}</div><div class="ev-meta">${esc(e.venue)} · ${e.city} · ${e.time}</div></div>
              <div class="fill-col"><div class="fill-label"><span>${onSale ? `Վաճառված ${pct} %` : 'Վաճառքը փակ է'}</span><span>${nf.format(e.capacity - e.soldTotal)} մնաց</span></div><div class="fill"><i style="width:${pct}%"></i></div></div>
              <div class="price-from"><b>${amd(e.fromPrice)}</b><span>${onSale ? 'սկսած' : 'շուտով'}</span></div></a>`;
          }).join('') || '<div class="empty">Այս ֆիլտրերով միջոցառում չկա։ Փոխեք քաղաքը կամ տեսակը։</div>'}</div>
        </section>
        <div class="panel-stack">
          <section class="panel side-list"><header><h2>Արագ սպառվում են</h2></header>
            <div class="rows">${soon.map((e) => `<a class="row" href="#/event/${e.id}"><span>${esc(e.title)}</span><span class="n muted">${Math.round(e.soldTotal / e.capacity * 100)} %</span></a>`).join('')}</div></section>
          <section class="panel"><header><h2>Ինչպես է աշխատում</h2></header>
            <div class="rows">
              <div class="row">Մուտք Phantom դրամապանակով կամ Google հաշվով</div>
              <div class="row">Տոմսը ձեր անունով NFT է, QR կոդը թարմանում է 15 վայրկյանը մեկ</div>
              <div class="row">Վերավաճառքը՝ մինչև սկզբնական գին + 10 000 ֏, դուք ստանում եք 93 %-ը</div>
            </div></section>
        </div>
      </div>`;
  }
  function bindCatalog() {
    document.querySelectorAll('.chip').forEach((b) => b.onclick = () => { filters[b.dataset.f] = b.dataset.v; route(); });
  }

  // ---------- event page ----------
  const pick = { event: null, group: null, row: null, seat: null, qty: 1 };
  function hallSvg(e) {
    const S_ = 18, G = 5, pad = 100; let y = 54, out = '';
    const maxSeats = Math.max(...e.groups.map((z) => z.seats));
    const W = pad * 2 + maxSeats * (S_ + G);
    out += `<rect x="${W / 2 - 160}" y="8" width="320" height="26" rx="6" fill="var(--raised)"/><text x="${W / 2}" y="26" text-anchor="middle">Բեմ</text>`;
    for (const z of e.groups) {
      out += `<text x="${pad - 14}" y="${y + 13}" text-anchor="end">${z.name}</text>`;
      for (let r = 1; r <= z.rows; r++) {
        const x0 = pad + (maxSeats - z.seats) * (S_ + G) / 2;
        for (let s = 1; s <= z.seats; s++) {
          const taken = T.seatTaken(e.id, z.id, r, s);
          const sel = pick.event === e.id && pick.group === z.id && pick.row === r && pick.seat === s;
          const fill = sel ? 'var(--accent)' : taken ? 'var(--seat-taken)' : 'var(--seat-free)';
          out += `<rect class="seat${taken ? ' taken' : ''}" data-z="${z.id}" data-r="${r}" data-s="${s}" x="${x0 + (s - 1) * (S_ + G)}" y="${y}" width="${S_}" height="${S_}" rx="4" fill="${fill}"><title>${z.name}, ${r} շարք, ${s} տեղ${taken ? ' · զբաղված' : ` · ${amd(z.price)}`}</title></rect>`;
        }
        if (r === 1 || r === z.rows) out += `<text x="${W - pad + 12}" y="${y + 13}">${r}</text>`;
        y += S_ + G;
      }
      y += 18;
    }
    return `<svg class="hall" viewBox="0 0 ${W} ${y}" role="img" aria-label="Դահլիճի սխեմա">${out}</svg>`;
  }
  function viewEvent(id) {
    const e = ev(id); if (!e || !e.capacity) return notFound();
    if (pick.event !== id) Object.assign(pick, { event: id, group: e.kind === 'ga' ? e.groups[0].id : null, row: null, seat: null, qty: 1 });
    if (DEMO && id === 'khach123' && !pick.seat) Object.assign(pick, { group: 'vip', row: 2, seat: 8 });
    const o = org(e.org), onSale = o.kyc === 'approved';
    const g = pick.group && grp(e, pick.group);
    const ready = onSale && g && (e.kind === 'ga' || pick.seat);
    const qty = e.kind === 'ga' ? pick.qty : 1;
    const b = g ? T.breakdown(g.price) : null;
    const pickBlock = e.kind === 'seated'
      ? `${hallSvg(e)}<div class="legend"><span><i style="background:var(--seat-free)"></i>Ազատ</span><span><i style="background:var(--seat-taken);outline:1px solid var(--control)"></i>Զբաղված</span><span><i style="background:var(--accent)"></i>Ձեր ընտրածը</span></div>`
      : `<div class="cat-pick">${e.groups.map((c) => `<button type="button" data-cat="${c.id}" aria-pressed="${pick.group === c.id}"><span><b>${c.name}</b><br><span class="muted">${nf.format(c.supply - c.sold)} տոմս մնաց ${c.supply}-ից</span></span><b class="n">${amd(c.price)}</b></button>`).join('')}</div>`;
    return `
      <a class="back" href="#/catalog">← Կատալոգ</a>
      <div class="title-row"><div><h1>${esc(e.title)}</h1>
        <p class="sub"><b>${longDate(e.date, e.time)}</b> · ${esc(e.venue)}, ${e.city} · կազմակերպիչ՝ ${esc(o.name)}</p></div></div>
      <div class="event-layout">
        <section class="panel"><header><h2>${e.kind === 'seated' ? 'Ընտրեք տեղը սխեմայից' : 'Ընտրեք կատեգորիան'}</h2><span class="meta">${nf.format(e.capacity - e.soldTotal)} ազատ ${nf.format(e.capacity)}-ից</span></header>${pickBlock}</section>
        <div class="panel-stack">
          <section class="panel"><header><h2>Ձեր տոմսը</h2></header>
            ${g ? `<div>${e.kind === 'seated' ? (pick.seat ? `<b>${g.name}, ${pick.row} շարք, ${pick.seat} տեղ</b>` : `<span class="muted">Սեղմեք ազատ տեղի վրա</span>`) : `<b>${g.name}</b> <span class="qty"><button class="btn" id="qMinus" type="button" aria-label="Պակասեցնել">−</button><span class="n">${qty}</span><button class="btn" id="qPlus" type="button" aria-label="Ավելացնել">+</button></span>`}</div>
              <div class="price-lines">
                <div><span class="muted">Կազմակերպչի անվանական գին</span><span>${amd(b.face * qty)}</span></div>
                <div><span class="muted">Հարթակի 10 % հավելում</span><span>${amd(b.platform * qty)}</span></div>
                <div><span class="muted">Service fee (ներառում է network fee-ն)</span><span>${amd(b.fee * qty)}</span></div>
                <div class="total"><span>Ընդամենը</span><span>${amd(b.final * qty)}</span></div>
              </div>` : '<p class="muted">Ընտրեք տեղը սխեմայից, և այստեղ կերևա գնի բաշխվածքը։</p>'}
            <button class="btn primary block" id="buy" type="button"${ready ? '' : ' disabled'}>${onSale ? 'Գնել' : 'Վաճառքը կսկսվի KYC-ից հետո'}</button>
            <p class="faint" style="margin-top:10px">Մեկ օգտատիրոջը՝ առավելագույնը ${e.limit} տոմս։ Վերավաճառքը փակվում է միջոցառման սկզբին։</p>
          </section>
          <section class="panel zone-list"><header><h2>Գներ</h2></header>
            <div class="rows">${e.groups.map((z) => `<div class="row"><span>${z.name}</span><span class="muted n">${nf.format(z.supply - z.sold)} ազատ</span><b class="n">${amd(z.price)}</b></div>`).join('')}</div></section>
          <section class="panel"><header><h2>Միջոցառման մասին</h2></header><p>${esc(e.about)}</p></section>
        </div>
      </div>`;
  }
  function bindEvent(id) {
    document.querySelectorAll('.seat:not(.taken)').forEach((r) => r.onclick = () => { Object.assign(pick, { group: r.dataset.z, row: +r.dataset.r, seat: +r.dataset.s }); route(); });
    document.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => { pick.group = b.dataset.cat; pick.qty = 1; route(); });
    const e = ev(id);
    if ($('#qMinus')) { $('#qMinus').onclick = () => { pick.qty = Math.max(1, pick.qty - 1); route(); }; $('#qPlus').onclick = () => { pick.qty = Math.min(e.limit, pick.qty + 1); route(); }; }
    $('#buy').onclick = () => { location.hash = `#/checkout/${id}`; };
  }

  // ---------- checkout (dialog over the event page) ----------
  const co = { step: 'review', method: null, promo: '', perk: true, reason: '', listing: null };
  function checkoutDialog(id) {
    const e = ev(id), g = grp(e, pick.group); if (!g) return '';
    const qty = e.kind === 'ga' ? pick.qty : 1;
    const L = co.listing && S.listings.find((x) => x.id === co.listing); // покупка на перепродаже: цена продавца, без скидок организатора
    const base = L ? L.price : g.price;
    const hasPerk = !L && T.souvenirs.some((s) => s.org === e.org);
    const promo = !L && T.promos.find((p) => p.code === co.promo.trim().toUpperCase());
    const pct = promo ? promo.pct : hasPerk && co.perk ? 0.15 : 0;
    const each = pct ? T.discounted(base, pct) : base, total = each * qty;
    const method = co.method || (S.loggedIn ? me().login : null);
    const where = e.kind === 'seated' ? `${g.name}, ${pick.row} շարք, ${pick.seat} տեղ` : `${g.name} × ${qty}`;
    const head = `<button class="btn ghost close" id="coClose" type="button" aria-label="Փակել"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button><h2>Վճարում</h2><p class="muted">${esc(e.title)} · ${where}</p>`;
    let body = '';
    if (co.step === 'review' || co.step === 'sign') {
      body = `
        <div class="login-choice" role="group" aria-label="Մուտքի եղանակ">
          <button type="button" data-m="phantom" aria-pressed="${method === 'phantom'}"><b>Phantom</b><small>${S.loggedIn && me().login === 'phantom' ? shortAddr(me().wallet) : 'Solana դրամապանակ'}</small></button>
          <button type="button" data-m="google" aria-pressed="${method === 'google'}"><b>Google</b><small>ներդրված դրամապանակ, fee-ն վճարում է հարթակը</small></button>
        </div>
        ${hasPerk ? `<label class="perk"><input type="checkbox" id="perk"${co.perk && !promo ? ' checked' : ''}> <span>Ձեր դրամապանակում կա «${esc(T.souvenirs[0].title)}» հուշանվեր NFT-ն. 15 % զեղչ կազմակերպչից</span></label>` : ''}
        ${L ? '' : `<div class="promo"><input class="input" id="promo" placeholder="Գործընկերոջ պրոմոկոդ" value="${esc(co.promo)}" aria-label="Պրոմոկոդ"><button class="btn" id="promoApply" type="button">Կիրառել</button></div>`}
        <div class="price-lines">
          <div><span class="muted">${L ? `Վերավաճառքի գին (${esc(L.seller)})` : 'Տոմսի գին'}</span><span>${amd(base * qty)}</span></div>
          ${pct ? `<div><span class="muted">${promo ? `Պրոմոկոդ ${promo.code}, ${promo.pct * 100} %` : 'Հուշանվերի զեղչ 15 %'}</span><span>${amd(total - base * qty)}</span></div>` : ''}
          <div class="total"><span>Վճարելու եք</span><span>${amd(total)}</span></div>
          <div><span class="faint">mock-USDC համարժեք</span><span class="faint">${usdc(total)}</span></div>
        </div>
        <button class="btn primary block" id="pay" type="button"${co.step === 'sign' ? ' disabled' : ''}>${co.step === 'sign' ? 'Սպասում ենք ստորագրությանը…' : `Վճարել ${amd(total)}`}</button>`;
    } else if (co.step === 'pending') {
      body = `<div class="state-box"><b>Pending</b><span class="muted">Գործարքը ուղարկված է Solana ցանց, սպասում ենք հաստատմանը</span>
        <ul class="steps"><li>Ստորագրությունը ստացված է</li><li class="wait">Վճարի և տոմսի գրանցում</li><li class="wait">Email հղման ուղարկում</li></ul></div>
        <button class="btn primary block" disabled type="button">Մի փակեք պատուհանը…</button>`;
    } else if (co.step === 'success') {
      body = `<div class="state-box ok"><b>Success. Տոմսը ձերն է</b><span class="muted">TC-8R4F · ${where} · վճարված ${amd(total)}</span>
        <ul class="steps"><li>Վճարը գրանցված է</li><li>NFT տոմսը mint է արված ձեր դրամապանակում</li><li>QR էջի հղումն ուղարկված է ${esc(me().email)}</li></ul></div>
        <div class="login-choice"><a class="btn" href="#/tickets">Իմ տոմսերը</a><a class="btn primary" href="#/ticket/TC-8R4F">Ցույց տալ QR</a></div>`;
    } else if (co.step === 'failed') {
      body = `<div class="state-box bad"><b>Failed</b><span class="muted">${esc(co.reason)}</span><span class="muted">Հաշվեկշիռը չի փոխվել։</span></div>
        <div class="login-choice"><button class="btn" id="coBack" type="button">Վերադառնալ</button><button class="btn primary" id="coFaucet" type="button">Faucet +50 և կրկին</button></div>`;
    }
    const phantom = co.step === 'sign' ? `
      <div class="phantom" role="dialog" aria-label="Phantom ստորագրում">
        <header><span class="ph" aria-hidden="true"></span><b>Phantom</b><span style="margin-left:auto;color:#a1a1a6">Devnet</span></header>
        <div class="body">
          <div class="site"><span>ticketchain.am</span><span>Approve transaction</span></div>
          <div class="amt">−${usdc(total)} mock-USDC</div>
          <div class="kv"><span>Ստացող</span><span>TicketChain escrow</span></div>
          <div class="kv"><span>Ստանում եք</span><span>1 NFT · ${esc(e.title.slice(0, 22))}…</span></div>
          <div class="kv"><span>Network fee</span><span>0.000005 SOL</span></div>
          <div class="kv"><span>Դրամապանակ</span><span>${shortAddr(T.users.lilit.wallet)}</span></div>
        </div>
        <div class="acts"><button class="rej" id="phReject" type="button">Reject</button><button class="ok" id="phApprove" type="button">Approve</button></div>
      </div>` : '';
    return `<div class="scrim"><div class="dialog" role="dialog" aria-modal="true" aria-label="Վճարում">${head}${body}</div></div>${phantom}`;
  }
  function bindCheckout(id) {
    const close = () => { location.hash = `#/event/${id}`; };
    const rerender = () => { $('#overlay').innerHTML = checkoutDialog(id); bindCheckout(id); };
    $('#coClose').onclick = close;
    document.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => { co.method = b.dataset.m; rerender(); });
    if ($('#perk')) $('#perk').onchange = (e) => { co.perk = e.target.checked; rerender(); };
    if ($('#promoApply')) $('#promoApply').onclick = () => { co.promo = $('#promo').value; rerender(); };
    const e = ev(id), g = grp(e, pick.group), qty = e.kind === 'ga' ? pick.qty : 1;
    const L = co.listing && S.listings.find((x) => x.id === co.listing);
    const finish = () => {
      const total = L ? L.price : (co.perk ? T.discounted(g.price, 0.15) : g.price) * qty;
      const owned = S.tickets.filter((t) => t.event === id && t.owner === S.user && t.status !== 'Burned').length;
      if (owned + qty > e.limit) { co.step = 'failed'; co.reason = `Լիմիտը գերազանցված է. մեկ օգտատիրոջը՝ ${e.limit} տոմս`; return rerender(); }
      if (S.balance < total / T.USDC_RATE) { co.step = 'failed'; co.reason = `Անբավարար հաշվեկշիռ. պետք է ${usdc(total)}, կա ${S.balance.toFixed(2)} mock-USDC`; return rerender(); }
      co.step = 'pending'; rerender();
      setTimeout(() => {
        S.balance -= total / T.USDC_RATE;
        S.tickets.unshift({ id: 'TC-8R4F', event: id, group: g.id, row: pick.row, seat: pick.seat, owner: S.user, status: 'Active', mint: '8kVd…Qe2r', bought: '2026-11-04', price: total / qty, from: L ? 'resale' : 'primary' });
        if (L) S.listings = S.listings.filter((x) => x.id !== L.id);
        save(); co.step = 'success'; rerender(); renderTop();
      }, 1400);
    };
    if ($('#pay')) $('#pay').onclick = () => {
      if (!S.loggedIn) { S.loggedIn = true; S.user = co.method === 'google' ? 'aram' : 'lilit'; S.balance = T.users[S.user].balance; renderTop(); }
      if ((co.method || me().login) === 'phantom') { co.step = 'sign'; rerender(); } else finish();
    };
    if ($('#phApprove')) { $('#phApprove').onclick = finish; $('#phReject').onclick = () => { co.step = 'failed'; co.reason = 'Ստորագրությունը մերժվել է Phantom-ում'; rerender(); }; }
    if ($('#coBack')) $('#coBack').onclick = () => { co.step = 'review'; rerender(); };
    if ($('#coFaucet')) $('#coFaucet').onclick = () => { S.balance += 50; save(); renderTop(); co.step = 'review'; rerender(); };
  }

  // ---------- my tickets ----------
  function viewTickets() {
    if (!S.loggedIn) return loginNeeded('Ձեր տոմսերը տեսնելու համար մուտք գործեք');
    const mine = S.tickets.filter((t) => t.owner === S.user);
    const order = { Active: 0, Listed: 1, Burned: 2 };
    mine.sort((a, b) => order[a.status] - order[b.status]);
    const active = mine.filter((t) => t.status === 'Active').length;
    const next = mine.filter((t) => t.status === 'Active').map((t) => ev(t.event)).sort((a, b) => a.date.localeCompare(b.date))[0];
    return `
      <div class="title-row"><div><h1>Իմ տոմսերը</h1>
        <p class="sub">${active} գործող տոմս${next ? ` · մոտական՝ <b>${esc(next.title)}</b>, ${longDate(next.date, next.time)}` : ''}</p></div>
        <div class="actions"><a class="btn" href="#/market">Երկրորդային շուկա</a></div></div>
      <div class="org-grid">
        <section class="panel span-12"><header><h2>Տոմսեր</h2><span class="meta">${mine.length} ընդհանուր</span></header>
          <div>${mine.map((t) => { const e = ev(t.event); return `
            <div class="ticket${t.status === 'Burned' ? ' burned' : ''}">${dateTile(e.date)}
              <div><div class="ev-title">${esc(e.title)}</div><div class="ev-meta">${place(t)} · ${esc(e.venue)}</div><div class="faint">${t.id} · NFT ${t.mint} · ${longDate(e.date, e.time)}</div></div>
              <div>${pill(t.status)}</div>
              <div class="acts">${t.status === 'Active' ? `<a class="btn primary" href="#/ticket/${t.id}">Ցույց տալ QR</a><button class="btn" data-sell="${t.id}" type="button"${selling === t.id ? ' aria-pressed="true"' : ''}>Վերավաճառել</button>`
                : t.status === 'Listed' ? `<span class="muted">Վաճառքում՝ ${amd(t.listPrice)}</span><button class="btn" data-unlist="${t.id}" type="button">Հանել</button>` : '<span class="faint">Այրված է մուտքի մոտ</span>'}</div>
              ${selling === t.id ? sellForm(t, e) : ''}
            </div>`; }).join('') || '<div class="empty">Դեռ տոմս չունեք։ <a class="card-link" href="#/catalog">Կատալոգ</a></div>'}</div></section>
        <section class="panel span-6"><header><h2>Հուշանվեր NFT-ներ</h2></header>
            ${T.souvenirs.map((s) => `<div class="souvenir"><div class="medal">${dParts(s.date).d}.${String(dParts(s.date).m).padStart(2, '0') /* taste-skill-ignore: a date */}<small>${dParts(s.date).y}</small></div>
              <div><b>${esc(s.title)}</b><div class="muted">${esc(s.venue)}</div><div class="faint" style="margin-top:6px">${esc(s.perk)}</div></div></div>`).join('')}</section>
          <section class="panel span-6"><header><h2>Email</h2></header>
            <p class="muted">QR էջի հղումները ուղարկվում են <b style="color:var(--text)">${esc(me().email)}</b> հասցեին։ Վաճառքի դրված տոմսի QR կոդը սառեցվում է և կայքում, և հղմամբ, իսկ վերավաճառքից հետո հին հղումն անվավեր է դառնում։</p></section>
      </div>`;
  }
  // форма цены перепродажи: диапазон от минимума категории до первичной финальной цены + 10 000 ֏
  let selling = DEMO === 'sell' ? 'TC-2K8D' : null, sellErr = '';
  function sellForm(t, e) {
    const g = grp(e, t.group), rr = T.resaleRange(g), r = T.resale(g.price);
    return `<div class="sell-form">
      <label for="sellPrice">Վերավաճառքի գին, ֏</label>
      <input class="input n" id="sellPrice" value="${g.price}" inputmode="numeric" aria-describedby="sellHint">
      <button class="btn primary" id="sellOk" type="button">Դնել վաճառքի</button><button class="btn" id="sellCancel" type="button">Չեղարկել</button>
      <span class="hint${sellErr ? ' err' : ''}" id="sellHint">${sellErr || `Թույլատրելի է ${amdRange(rr.min, rr.max)}։ ${amd(g.price)}-ով վաճառելիս կստանաք ${amd(r.seller)} (93 %) միջոցառման ավարտից հետո։ Վաճառքում QR կոդը սառեցվում է։`}</span></div>`;
  }
  function bindTickets() {
    document.querySelectorAll('[data-sell]').forEach((b) => b.onclick = () => { selling = selling === b.dataset.sell ? null : b.dataset.sell; sellErr = ''; route(); });
    if ($('#sellCancel')) $('#sellCancel').onclick = () => { selling = null; sellErr = ''; route(); };
    if ($('#sellOk')) $('#sellOk').onclick = () => {
      const t = S.tickets.find((x) => x.id === selling), rr = T.resaleRange(grp(ev(t.event), t.group));
      const v = parseInt($('#sellPrice').value.replace(/\D/g, ''), 10);
      if (!(v >= rr.min && v <= rr.max)) { sellErr = `Գինը պետք է լինի ${amd(rr.min)}-ից ${amd(rr.max)}`; return route(); }
      t.status = 'Listed'; t.listPrice = v;
      S.listings.unshift({ id: 'L-' + t.id, event: t.event, group: t.group, row: t.row, seat: t.seat, seller: 'Լ. Հ.', listed: '2026-11-04 01:10', mine: true, ticket: t.id, price: v });
      selling = null; sellErr = ''; save(); route();
    };
    document.querySelectorAll('[data-unlist]').forEach((b) => b.onclick = () => {
      const t = S.tickets.find((x) => x.id === b.dataset.unlist); t.status = 'Active'; delete t.listPrice;
      S.listings = S.listings.filter((l) => l.ticket !== t.id); save(); route();
    });
  }

  // ---------- QR ----------
  let qrTimer = null;
  const WINDOW = 15;
  const serverNow = () => (DEMO ? Date.UTC(2026, 10, 4, 1, 12, 6) : Date.now());
  function qrBlock(t) {
    const now = serverNow(), win = Math.floor(now / 1000 / WINDOW), left = WINDOW - Math.floor(now / 1000) % WINDOW;
    const fg = '#000';
    const c = 2 * Math.PI * 11;
    return `<div class="qr-box">${QR.svg(`${t.id}|${t.event}|${win}`, { fg })}</div>
      <div class="countdown" aria-live="polite"><svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="11" fill="none" stroke="var(--raised)" stroke-width="3"/><circle cx="14" cy="14" r="11" fill="none" stroke="var(--chart-1)" stroke-width="3" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - left / WINDOW)}"/></svg>
        <span>Կոդը կթարմանա <b style="color:var(--text)">${left} վ</b> հետո · պատուհան №${win}</span></div>`;
  }
  // Listed: код не показывается ни на сайте, ни по email-ссылке, пока владелец не снимет билет с продажи
  function frozenBlock(t) {
    return `<div class="state-box warn"><b>QR կոդը սառեցված է</b>
      <span class="muted">Տոմսը վաճառքում է ${amd(t.listPrice)}-ով։ Մինչև վաճառքից հանելը կոդը չի ցուցադրվում ո՛չ կայքում, ո՛չ email հղմամբ, ուստի հղումն ունեցողը չի կարող մուտք գործել։</span></div>`;
  }
  function qrDetails(t, e) {
    const o = T.users[t.owner];
    return `<dl class="kv-list">
      <dt>Միջոցառում</dt><dd><b>${esc(e.title)}</b></dd>
      <dt>Ամսաթիվ</dt><dd>${longDate(e.date, e.time)}</dd>
      <dt>Վայր</dt><dd>${esc(e.venue)}</dd>
      <dt>Տեղ</dt><dd>${place(t)}</dd>
      <dt>Սեփականատեր</dt><dd>${esc(o.name)}</dd>
      <dt>Տոմս</dt><dd><span class="mono-id">${t.id}</span> · NFT ${t.mint}</dd>
      <dt>Կարգավիճակ</dt><dd>${pill(t.status)}</dd></dl>`;
  }
  function viewQr(id) {
    const t = S.tickets.find((x) => x.id === id); if (!t) return notFound();
    const e = ev(t.event);
    return `<a class="back" href="#/tickets">← Իմ տոմսերը</a>
      <div class="title-row"><div><h1>QR տոմս</h1><p class="sub">Ցույց տվեք այս էկրանը մուտքի մոտ։ Էկրանի նկարը չի աշխատի. կոդը փոխվում է 15 վայրկյանը մեկ։</p></div></div>
      <div class="qr-layout">
        <section class="panel qr-card" id="qrLive">${t.status === 'Listed' ? frozenBlock(t) : qrBlock(t)}</section>
        <div class="panel-stack">
          <section class="panel"><header><h2>Տոմսի տվյալները</h2></header>${qrDetails(t, e)}</section>
          <section class="panel"><header><h2>Նույն կոդը email-ում</h2></header>
            <p class="muted">Հղումը՝ <span class="mono-id">ticketchain.am/#/t/${t.id.toLowerCase()}-a91f</span>։ Այն բացում է այս նույն կոդը առանց մուտքի, սառեցվում է, երբ տոմսը դրված է վաճառքի, և անվավեր է դառնում վերավաճառքից հետո։</p></section>
        </div>
      </div>`;
  }
  function startQr(t) {
    clearInterval(qrTimer);
    if (DEMO) return;
    qrTimer = setInterval(() => { const el = $('#qrLive'); if (!el) return clearInterval(qrTimer); el.innerHTML = qrBlock(t); }, 1000);
  }
  // email link: открывается без входа, своя минимальная оболочка
  function viewMail(token) {
    const id = token.split('-').slice(0, 2).join('-').toUpperCase();
    const t = S.tickets.find((x) => x.id === id);
    const invalid = DEMO === 'invalid' || !t || t.status === 'Burned';
    const brand = `<div class="brand"><svg class="mark" viewBox="0 0 28 28" aria-hidden="true"><path d="M3 7h22v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6z" fill="var(--mark)"/></svg><span>TicketChain</span></div>`;
    if (invalid) {
      return `<div class="mail-shell">${brand}<section class="panel"><header><h2>Այս հղումն այլևս վավեր չէ</h2></header>
        <p>Տոմսը վերավաճառվել է երկրորդային շուկայում 20 000 ֏-ով, և նոր սեփականատերը ստացել է իր հղումը։ Ձեր 18 600 ֏-ը (93 %) կփոխանցվի դրամապանակին միջոցառման ավարտից հետո։</p>
        <div class="state-box bad"><b>Հին հղում</b><span class="muted">TC-7Q3M · VIP, 3 շարք, 12 տեղ · Խաչատրյան 123</span></div>
        <a class="btn" href="#/catalog">Դիտել այլ միջոցառումներ</a></section></div>`;
    }
    const e = ev(t.event);
    return `<div class="mail-shell">${brand}<section class="panel qr-card" id="qrLive">${t.status === 'Listed' ? frozenBlock(t) : qrBlock(t)}</section>
      <section class="panel" style="margin-top:var(--gap)">${qrDetails(t, e)}</section></div>`;
  }

  // ---------- resale market ----------
  function viewMarket() {
    const rows = S.listings.map((l) => { const e = ev(l.event), g = grp(e, l.group); return { l, e, g, r: T.resale(l.price), rr: T.resaleRange(g) }; });
    return `
      <div class="title-row"><div><h1>Երկրորդային շուկա</h1>
        <p class="sub">Վաճառողը նշանակում է գինը թույլատրելի միջակայքում և ստանում 93 %-ը. ${rows.length} տոմս վաճառքում է</p></div></div>
      <section class="panel">
        <div class="table-wrap"><table>
          <thead><tr><th>Միջոցառում</th><th>Տեղ</th><th>Վաճառող</th><th>Դրված է</th><th class="n">Գին</th><th class="n">Վաճառողը կստանա</th><th class="n">Resale fee 7 %</th><th></th></tr></thead>
          <tbody>${rows.map(({ l, e, g, r, rr }) => `<tr>
            <td><b>${esc(e.title)}</b><span class="sub">${longDate(e.date, e.time)}</span></td>
            <td>${l.row ? `${g.name}, ${l.row} շ., ${l.seat} տ.` : g.name}</td>
            <td>${l.seller}${l.mine ? ' <span class="pill">Դուք</span>' : ''}</td>
            <td class="muted n">${l.listed.slice(8, 10)}.${l.listed.slice(5, 7)} ${l.listed.slice(11)}</td>
            <td class="n"><b>${amd(l.price)}</b><span class="sub">${amdRange(rr.min, rr.max)}</span></td><td class="n">${amd(r.seller)}</td><td class="n muted">${amd(r.fee)}</td>
            <td class="n">${l.mine ? '<a class="btn" href="#/tickets">Կառավարել</a>' : `<button class="btn primary" data-buy="${l.id}" type="button">Գնել</button>`}</td></tr>`).join('')}</tbody>
        </table></div>
      </section>
      <p class="faint" style="margin-top:12px">Գինը չի կարող գերազանցել սկզբնական վերջնական գինը 10 000 ֏-ից ավելի։ Հարթակը պահում է 7 %-ը (network fee-ն ներառված է), կազմակերպիչը վերավաճառքից բաժին չի ստանում, իսկ վաճառողը գումարը ստանում է միջոցառման ավարտից հետո։ Գնելուց հետո տոմսը փոխանցվում է ձեր անունով, վաճառողի email հղումը դառնում է անվավեր։ Վերավաճառքը փակվում է միջոցառման սկզբին։</p>`;
  }
  function bindMarket() {
    document.querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => {
      const l = S.listings.find((x) => x.id === b.dataset.buy);
      Object.assign(pick, { event: l.event, group: l.group, row: l.row || null, seat: l.seat || null, qty: 1 });
      co.step = 'review'; co.perk = false; co.listing = l.id; location.hash = `#/checkout/${l.event}`;
    });
  }

  // ---------- organizer ----------
  function viewOrganizer() {
    const o = org('yl'), mine = T.events.filter((e) => e.org === 'yl');
    const e = mine[0], pct = Math.round(e.soldTotal / e.capacity * 100);
    const faceRevenue = e.groups.reduce((s, g) => s + g.sold * T.breakdown(g.price).face, 0);
    return `
      <div class="title-row"><div><h1>${esc(e.title)}</h1>
        <p class="sub">${esc(o.name)} · <span class="kyc-ok">${pill(o.kyc)}</span> · ${longDate(e.date, e.time)}, ${esc(e.venue)}</p></div>
        <div class="actions"><button class="btn" id="cancelEv" type="button">Չեղարկել միջոցառումը</button><a class="btn primary" href="#/organizer/new">Նոր միջոցառում</a></div></div>
      <div class="kpis">
        <div class="kpi"><div class="kpi-label">Վաճառված տոմսեր</div><div class="kpi-value num">${e.soldTotal}<small>/ ${e.capacity}</small></div><div class="delta">${pct} % · ${T.salesByDay.at(-1)} այսօր</div></div>
        <div class="kpi"><div class="kpi-label">Ձեր եկամուտը (անվանական)</div><div class="kpi-value num">${amd(faceRevenue)}</div><div class="delta">առանց հարթակի 10 %-ի և fee-ի</div></div>
        <div class="kpi"><div class="kpi-label">Վերավաճառված տոմսեր</div><div class="kpi-value num">3</div><div class="delta">fee-ն ստանում է հարթակը</div></div>
        <div class="kpi"><div class="kpi-label">Վերավաճառքում հիմա</div><div class="kpi-value num">1</div><div class="delta">Պարտեր, 6 շարք</div></div>
      </div>
      <div class="org-grid">
        <section class="panel span-8"><header><h2>Վաճառք ըստ օրերի</h2><span class="meta">վերջին 14 օր, տոմս</span></header><div class="chart" id="salesChart"></div></section>
        <section class="panel span-4"><header><h2>Ըստ գոտիների</h2></header>
          <div class="rows">${e.groups.map((g) => `<div class="row zone-fill"><div style="flex:1"><div class="fill-label"><span style="color:var(--text)">${g.name} · ${amd(g.price)}</span><span>${g.sold} / ${g.supply}</span></div><div class="fill"><i style="width:${g.sold / g.supply * 100}%"></i></div></div></div>`).join('')}</div>
          <p class="faint" style="margin-top:12px">Ամենաշատ ազատ տեղերը՝ ${e.groups.reduce((a, g) => (g.supply - g.sold > a.supply - a.sold ? g : a)).name} գոտում</p></section>
        <section class="panel span-7"><header><h2>Պրոմոկոդեր</h2><button class="btn" type="button">Ավելացնել</button></header>
          <table><thead><tr><th>Կոդ</th><th>Գործընկեր</th><th class="n">Զեղչ</th><th class="n">Օգտագործված</th></tr></thead>
          <tbody>${T.promos.map((p) => `<tr><td><b>${p.code}</b></td><td>${p.partner}</td><td class="n">${p.pct * 100} %</td><td class="n">${p.used} <span class="muted">/ ${p.limit}</span></td></tr>`).join('')}
            <tr><td><b>Հուշանվեր NFT</b></td><td>«Ազգային պարի երեկո»-ի մասնակիցներ</td><td class="n">15 %</td><td class="n">27 <span class="muted">/ —</span></td></tr></tbody></table></section>
        <section class="panel span-5"><header><h2>Կանոններ</h2></header>
          <dl class="kv-list"><dt>Լիմիտ</dt><dd>${e.limit} տոմս մեկ օգտատիրոջը (հարթակը թույլ է տալիս մինչև ${T.LIMIT_MAX})</dd>
          <dt>Վերավաճառքի գին</dt><dd>${e.groups.map((g) => { const rr = T.resaleRange(g); return `${g.name}՝ ${amdRange(rr.min, rr.max)}`; }).join('<br>')}</dd>
          <dt>Վերավաճառքը</dt><dd>փակվում է միջոցառման սկզբին</dd><dt>Չեղարկման դեպքում</dt><dd>գումարը վերադարձվում է ավտոմատ</dd></dl></section>
      </div>`;
  }
  function bindOrganizer() {
    const e = T.events[0];
    Charts.bars($('#salesChart'), { labels: T.salesDays, values: T.salesByDay, highlight: T.salesByDay.length - 1, height: 220 });
        $('#cancelEv').onclick = () => alert('Սիմուլյացիա. չեղարկումից հետո 312 տոմսի գումարը կվերադարձվի գնորդներին։');
  }

  function viewNew() {
    const d = S.draft;
    const calc = d.zones.map((z) => {
      const b = d.mode === 'final' ? T.breakdown(z.value) : (() => { const fin = T.finalFromFace(z.value); return { face: z.value, platform: Math.round(z.value * T.PLATFORM), fee: fin - z.value - Math.round(z.value * T.PLATFORM), final: fin }; })();
      return { ...z, b };
    });
    const first = calc[0].b;
    return `
      <a class="back" href="#/organizer">← Վահանակ</a>
      <div class="title-row"><div><h1>Նոր միջոցառում</h1><p class="sub">Տոմսերը mint են արվում Metaplex Core-ով, երբ գնորդը վճարում է</p></div>
        <div class="actions"><button class="btn" type="button">Պահել սևագիր</button><button class="btn primary" id="publish" type="button">Հրապարակել</button></div></div>
      <div class="org-grid">
        <section class="panel span-8"><header><h2>Տվյալներ</h2></header>
          <div class="form-grid">
            <div class="field wide"><label for="fTitle">Անվանում</label><input class="input" id="fTitle" value="${esc(d.title)}"></div>
            <div class="field"><label for="fVenue">Վայր</label><input class="input" id="fVenue" value="${esc(d.venue)}"></div>
            <div class="field"><label for="fDate">Ամսաթիվ և ժամ</label><div style="display:flex;gap:8px"><input class="input" id="fDate" type="date" value="${d.date}" style="flex:1"><input class="input" type="time" value="${d.time}" style="width:110px"></div></div>
            <div class="field"><label>Տեղերի տեսակ</label><div class="segmented" role="group"><button type="button" data-kind="seated" aria-pressed="${d.kind === 'seated'}">Դահլիճի սխեմա</button><button type="button" data-kind="ga" aria-pressed="${d.kind === 'ga'}">GA կատեգորիաներ</button></div></div>
            <div class="field"><label>Գինը մուտքագրում եմ որպես</label><div class="segmented" role="group"><button type="button" data-mode="final" aria-pressed="${d.mode === 'final'}">Վերջնական գին</button><button type="button" data-mode="face" aria-pressed="${d.mode === 'face'}">Անվանական գին</button></div></div>
            <div class="field wide"><label>Գոտիներ</label>
              <div class="zone-edit head"><span>Անվանում</span><span>Քանակ</span><span>${d.mode === 'final' ? 'Վերջնական գին, ֏' : 'Անվանական գին, ֏'}</span><span class="n">${d.mode === 'final' ? 'Անվանական' : 'Գնորդը կվճարի'}</span><span>Վերավաճառքի մին., ֏</span></div>
              ${calc.map((z, i) => `<div class="zone-edit"><input class="input" value="${esc(z.name)}" aria-label="Գոտու անվանում"><input class="input n" value="${z.qty}" aria-label="Քանակ"><input class="input n" data-zone="${i}" value="${z.value}" inputmode="numeric" aria-label="Գին"><span class="n"><b>${amd(d.mode === 'final' ? z.b.face : z.b.final)}</b></span><input class="input n" data-rmin="${i}" value="${z.rmin}" inputmode="numeric" aria-label="Վերավաճառքի նվազագույն գին"></div>`).join('')}
              <span class="hint">Վերավաճառքի նվազագույն գինը՝ առնվազն ${amd(T.RESALE_MIN)}։ Առավելագույնը հարթակն է սահմանում՝ վերջնական գին + ${amd(T.RESALE_MARKUP)}։ Վերավաճառքից կազմակերպիչը բաժին չի ստանում։</span>
            </div>
            <div class="field"><label for="fLimit">Լիմիտ մեկ օգտատիրոջ համար</label><input class="input" id="fLimit" value="${d.limit}" aria-describedby="hLimit"><span class="hint" id="hLimit">1-ից ${T.LIMIT_MAX} տոմս, ավելին հարթակը թույլ չի տալիս</span></div>
            <div class="field"><label>Վերավաճառք</label><div class="input" style="color:var(--muted)">բաց է մինչև միջոցառման սկիզբը</div></div>
          </div></section>
        <div class="panel-stack span-4">
          <section class="panel"><header><h2>Գնի հաշվարկ · ${esc(calc[0].name)}</h2></header>
            <div class="calc-lines">
              <div><span class="muted">Անվանական գին (ձերը)</span><span>${amd(first.face)}</span></div>
              <div><span class="muted">Հարթակի 10 %</span><span>${amd(first.platform)}</span></div>
              <div><span class="muted">Service fee և կլորացում</span><span>${amd(first.fee)}</span></div>
              <div class="total"><span>Գնորդը կվճարի</span><span>${amd(first.final)}</span></div>
              <div><span class="muted">Վերավաճառքի միջակայք</span><span>${amdRange(Math.max(calc[0].rmin, T.RESALE_MIN), first.final + T.RESALE_MARKUP)}</span></div>
            </div>
            <p class="faint" style="margin-top:12px">Վերջնական գինը կլորացվում է վեր մինչև 2 նշանակալից թիվ, իսկ եթե դա ավելացնում է 5 %-ից ավելի՝ մինչև 3։</p></section>
          <section class="panel"><header><h2>Ընդամենը</h2></header>
            <div class="calc-lines"><div><span class="muted">Տեղեր</span><span>${calc.reduce((s, z) => s + Number(z.qty), 0)}</span></div>
            <div><span class="muted">Առավելագույն եկամուտ</span><span>${amd(calc.reduce((s, z) => s + z.qty * z.b.face, 0))}</span></div></div></section>
          <div class="notice">KYC-ն հաստատված է. հրապարակելուց հետո միջոցառումը կհայտնվի կատալոգում։</div>
        </div>
      </div>`;
  }
  function bindNew() {
    document.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => {
      const d = S.draft, to = b.dataset.mode; if (d.mode === to) return;
      d.zones.forEach((z) => { z.value = to === 'face' ? T.breakdown(z.value).face : T.finalFromFace(z.value); });
      d.mode = to; save(); route();
    });
    document.querySelectorAll('[data-kind]').forEach((b) => b.onclick = () => { S.draft.kind = b.dataset.kind; save(); route(); });
    document.querySelectorAll('[data-zone]').forEach((inp) => inp.onchange = () => { const v = parseInt(inp.value.replace(/\D/g, ''), 10); if (v > 0) { S.draft.zones[+inp.dataset.zone].value = v; save(); route(); } });
    document.querySelectorAll('[data-rmin]').forEach((inp) => inp.onchange = () => { const v = parseInt(inp.value.replace(/\D/g, ''), 10); S.draft.zones[+inp.dataset.rmin].rmin = Math.max(v || 0, T.RESALE_MIN); save(); route(); });
    $('#fLimit').onchange = () => { const v = parseInt($('#fLimit').value, 10); S.draft.limit = Math.min(Math.max(v || 1, 1), T.LIMIT_MAX); save(); route(); };
    $('#publish').onclick = () => alert('Սիմուլյացիա. միջոցառումը հրապարակված է, Metaplex Core collection-ը ստեղծված է։');
  }

  // ---------- scanner ----------
  const scan = { state: 'idle', reason: '' };
  function viewScanner() {
    const e = ev('khach123'), t = S.tickets.find((x) => x.id === 'TC-7Q3M');
    const insideNow = 187 + (S.inside.khach123 || 0);
    const st = DEMO && ['granted', 'denied', 'verifying'].includes(DEMO) && scan.state === 'idle' ? DEMO : scan.state;
    if (DEMO === 'denied' && !scan.reason) scan.reason = 'expired QR. կոդը ստեղծվել է 2 պատուհան առաջ (էկրանի նկար)';
    const verdict = st === 'verifying' ? `<div class="verdict verifying"><h2>Verifying...</h2><p>Verifying NFT Ownership on-chain...</p></div>`
      : st === 'granted' ? `<div class="verdict granted"><h2>Access Granted</h2><p class="who">${esc(T.users.lilit.name)}</p><p>${place(t)}</p><p>Տոմսը այրվեց, հուշանվեր NFT-ն ուղարկվեց</p></div>`
      : st === 'denied' ? `<div class="verdict denied"><h2>Access Denied</h2><p class="who">${esc(scan.reason)}</p><p>TC-7Q3M · ${place(t)}</p></div>` : '';
    const recent = [
      { at: '19:42:10', who: 'Ս. Գրիգորյան', where: 'Պարտեր, 4 շ., 7 տ.', ok: true },
      { at: '19:41:52', who: 'Կ. Սաֆարյան', where: 'VIP, 1 շ., 15 տ.', ok: true },
      { at: '19:41:30', who: '—', where: 'already used · Ամֆի, 2 շ., 3 տ.', ok: false },
      { at: '19:41:05', who: 'Ա. Հակոբյան', where: 'Պարտեր, 7 շ., 18 տ.', ok: true },
    ];
    return `
      <div class="title-row"><div><h1>Մուտքի ստուգում</h1><p class="sub"><b>${esc(e.title)}</b> · ${esc(e.venue)} · մուտք 2, հսկիչ՝ Գոռ Սարգսյան</p></div></div>
      <div class="scan-layout">
        <section>
          <div class="viewfinder" aria-live="assertive">
            <div class="frame"></div><div class="phone-qr">${QR.svg(`TC-7Q3M|khach123|${st === 'denied' ? 1 : 2}`)}</div>
            <p class="hint">Պահեք QR կոդը շրջանակի մեջ</p>${verdict}
          </div>
          <div class="scan-acts">
            <button class="btn primary" id="scanOk" type="button">Սկանավորել Լիլիթի QR-ը</button>
            <button class="btn" id="scanOld" type="button">Սկանավորել էկրանի նկարը</button>
            <button class="btn" id="scanUsed" type="button">Սկանավորել այրված տոմս</button>
            ${st !== 'idle' ? '<button class="btn ghost" id="scanNext" type="button">Հաջորդը</button>' : ''}
          </div>
        </section>
        <div class="panel-stack">
          <section class="panel doors"><header><h2>Դահլիճում</h2><span class="meta">վաճառված ${e.soldTotal} տոմսից</span></header>
            <b>${insideNow}</b> <span class="muted">/ ${e.soldTotal} ներսում</span><div class="fill"><i style="width:${insideNow / e.soldTotal * 100}%"></i></div>
            <p class="faint" style="margin-top:8px">${e.soldTotal - insideNow} հոգի դեռ չի եկել · սկիզբը 19:00</p></section>
          <section class="panel"><header><h2>Վերջին սկանավորումները</h2></header>
            <div class="rows">${recent.map((r) => `<div class="row"><span class="mono-id">${r.at}</span><span style="flex:1">${r.who}<span class="sub faint">${r.where}</span></span>${r.ok ? '<span class="pill pos">Granted</span>' : '<span class="pill neg">Denied</span>'}</div>`).join('')}</div></section>
          <section class="panel"><header><h2>Ինչ է ստուգվում</h2></header>
            <div class="rows"><div class="row">Հարթակի ed25519 ստորագրությունը</div><div class="row">Պատուհանի համարը՝ ընթացիկ կամ նախորդ</div><div class="row">Տոմսը Active է, սեփականատերը համընկնում է</div></div></section>
        </div>
      </div>`;
  }
  function bindScanner() {
    const go = (result, reason) => {
      scan.state = 'verifying'; route();
      setTimeout(() => {
        scan.state = result; scan.reason = reason || '';
        if (result === 'granted') { const t = S.tickets.find((x) => x.id === 'TC-7Q3M'); if (t.status === 'Active') { t.status = 'Burned'; S.inside.khach123 = (S.inside.khach123 || 0) + 1; save(); } else { scan.state = 'denied'; scan.reason = 'already used. տոմսն արդեն այրված է'; } }
        route();
      }, 1000);
    };
    $('#scanOk').onclick = () => go('granted');
    $('#scanOld').onclick = () => go('denied', 'expired QR. կոդը ստեղծվել է 2 պատուհան առաջ (էկրանի նկար)');
    $('#scanUsed').onclick = () => go('denied', 'already used. տոմսն արդեն այրված է');
    if ($('#scanNext')) $('#scanNext').onclick = () => { scan.state = 'idle'; route(); };
  }

  // ---------- admin CRM ----------
  function viewAdmin() {
    const sum = (a) => a.reduce((s, v) => s + v, 0);
    const prim = sum(T.revenuePrimary), res = sum(T.revenueResale), fees = sum(T.revenueFees), total = prim + res + fees;
    const today = T.revenuePrimary.at(-1) + T.revenueResale.at(-1) + T.revenueFees.at(-1);
    const yest = T.revenuePrimary.at(-2) + T.revenueResale.at(-2) + T.revenueFees.at(-2);
    const daily = T.revenueDays.map((_, i) => T.revenuePrimary[i] + T.revenueResale[i] + T.revenueFees[i]);
    console.assert(sum(daily) === total, 'день = сумма источников');
    const pending = S.kyc.filter((k) => k.status === 'pending');
    return `
      <div class="title-row"><div><h1>Platform Admin CRM</h1>
        <p class="sub">Այսօր՝ ${amd(today)}, երեկ՝ ${amd(yest)} · <b>${pending.length} KYC հայտ</b> սպասում է հաստատման</p></div>
        <div class="actions"><span class="stamp">Թարմացված է 01:12</span></div></div>
      <div class="kpis">
        <div class="kpi"><div class="kpi-label">Եկամուտ, 14 օր</div><div class="kpi-value num">${amd(total)}</div><div class="delta">22.10–04.11</div></div>
        <div class="kpi"><div class="kpi-label">Առաջնային վաճառքի 10 %</div><div class="kpi-value num">${amd(prim)}</div><div class="delta">${Math.round(prim / total * 100)} % եկամտի</div></div>
        <div class="kpi"><div class="kpi-label">Վերավաճառքի 7 %</div><div class="kpi-value num">${amd(res)}</div><div class="delta">${T.resaleCount} վերավաճառք</div></div>
        <div class="kpi"><div class="kpi-label">Service fee մնացորդ</div><div class="kpi-value num">${amd(fees)}</div><div class="delta">network fee-ից հետո</div></div>
      </div>
      <div class="admin-grid">
        <div class="panel-stack">
          <section class="panel"><header><h2>Եկամուտ ըստ օրերի</h2><span class="meta">֏, բոլոր աղբյուրները</span></header><div class="chart" id="revChart"></div></section>
          <section class="panel"><header><h2>Գործարքների մատյան</h2><a class="card-link" href="#/admin">Ամբողջը</a></header>
            <table><thead><tr><th>Ժամ</th><th>Տեսակ</th><th>Ով</th><th>Ինչ</th><th class="n">Գումար</th><th>Signature</th></tr></thead>
            <tbody>${T.txlog.map((x) => `<tr><td class="mono-id">${x.at}</td><td class="kind">${x.kind}</td><td>${x.who}</td><td>${esc(x.what)}</td><td class="n">${x.amount ? amd(x.amount) : '<span class="faint">—</span>'}</td><td class="mono-id">${x.sig}</td></tr>`).join('')}</tbody></table></section>
        </div>
        <div class="panel-stack">
          <section class="panel"><header><h2>KYC հայտեր</h2><span class="meta">${pending.length} սպասում է</span></header>
            <div class="rows">${S.kyc.map((k, i) => `<div class="row"><span style="flex:1"><b>${esc(k.org)}</b><span class="sub faint">ՀՎՀՀ ${k.taxId} · ${k.sent} · ${k.docs} փաստաթուղթ</span></span>${k.status === 'pending' ? `<button class="btn" data-kyc="${i}" type="button">Հաստատել</button>` : pill('approved')}</div>`).join('')}</div></section>
          <section class="panel"><header><h2>Կազմակերպիչներ</h2></header>
            <div class="rows">${T.organizers.map((o) => { const n = T.events.filter((e) => e.org === o.id).length; return `<div class="row"><span style="flex:1">${esc(o.name)}<span class="sub faint">${n} միջոցառում</span></span>${pill(o.kyc)}</div>`; }).join('')}</div></section>
          <section class="panel"><header><h2>Օգտատերեր</h2><span class="meta">email-ը մասամբ թաքցված է</span></header>
            <div class="rows">${T.platformUsers.map((u) => `<div class="row"><span style="flex:1">${esc(u.name)}<span class="sub faint">${u.email} · ${u.login}</span></span><span class="n muted">${u.tickets} տոմս</span></div>`).join('')}</div></section>
        </div>
      </div>`;
  }
  function bindAdmin() {
    const daily = T.revenueDays.map((_, i) => T.revenuePrimary[i] + T.revenueResale[i] + T.revenueFees[i]);
    Charts.bars($('#revChart'), { labels: T.revenueDays, values: daily, highlight: daily.length - 1, height: 230, format: (v) => amd(v), tickFormat: (v) => nf.format(v).replace(/\u00a0|,/g, ' ') });
    document.querySelectorAll('[data-kyc]').forEach((b) => b.onclick = () => { S.kyc[+b.dataset.kyc].status = 'approved'; save(); route(); });
  }

  // ---------- misc views ----------
  function loginNeeded(msg) {
    return `<div class="title-row"><div><h1>Մուտք</h1><p class="sub">${msg}</p></div></div>
      <section class="panel" style="max-width:520px"><div class="login-choice"><button type="button" onclick="document.getElementById('connect').click()"><b>Connect Wallet</b><small>Phantom</small></button><button type="button" onclick="document.getElementById('google').click()"><b>Sign in with Google</b><small>ներդրված դրամապանակ</small></button></div></section>`;
  }
  function notFound() { return `<div class="title-row"><div><h1>Էջը չի գտնվել</h1><p class="sub"><a class="card-link" href="#/catalog">Կատալոգ</a></p></div></div>`; }

  // ---------- router ----------
  function route() {
    clearInterval(qrTimer);
    const path = (location.hash || '#/catalog').slice(1);
    const [, a, b, c] = path.split('/');
    const mail = a === 't';
    $('#app').classList.toggle('bare', mail);
    document.body.classList.toggle('bare', mail);
    $('#sidebar').classList.remove('open');
    renderNav(path);
    let html = '', bind = () => {};
    $('#overlay').innerHTML = '';
    if (a === 'catalog' || !a) { html = viewCatalog(); bind = bindCatalog; }
    else if (a === 'event') { html = viewEvent(b); bind = () => bindEvent(b); }
    else if (a === 'checkout') {
      if (!pick.group || pick.event !== b) { pick.event = null; html = viewEvent(b); }
      else html = viewEvent(b);
      bind = () => {
        bindEvent(b);
        if (DEMO && co.step === 'review' && ['sign', 'pending', 'success', 'failed'].includes(DEMO)) {
          co.step = DEMO; co.reason = 'Անբավարար հաշվեկշիռ. պետք է 37.18, կա 20.00 mock-USDC';
        }
        $('#overlay').innerHTML = checkoutDialog(b); bindCheckout(b);
      };
    }
    else if (a === 'tickets') { html = viewTickets(); bind = bindTickets; }
    else if (a === 'ticket') { html = viewQr(b); bind = () => { const t = S.tickets.find((x) => x.id === b); if (t && t.status === 'Active') startQr(t); }; }
    else if (a === 't') { html = viewMail(b); bind = () => { const t = S.tickets.find((x) => x.id === b.split('-').slice(0, 2).join('-').toUpperCase()); if (t && t.status === 'Active') startQr(t); }; }
    else if (a === 'market') { html = viewMarket(); bind = bindMarket; }
    else if (a === 'organizer' && b === 'new') { html = viewNew(); bind = bindNew; }
    else if (a === 'organizer') { html = viewOrganizer(); bind = bindOrganizer; }
    else if (a === 'scanner') { html = viewScanner(); bind = bindScanner; }
    else if (a === 'admin') { html = viewAdmin(); bind = bindAdmin; }
    else html = notFound();
    if (a !== 'checkout') { co.step = 'review'; co.method = null; co.promo = ''; co.perk = true; co.listing = null; }
    $('#view').innerHTML = html;
    bind();
    void c;
  }

  // ---------- theme + boot ----------
  const sw = $('#themeSwitch');
  sw.checked = document.documentElement.dataset.theme === 'dark';
  sw.onchange = () => { const t = sw.checked ? 'dark' : 'light'; document.documentElement.dataset.theme = t; localStorage.setItem('tc-theme', t); route(); };
  $('#resetDemo').onclick = () => { localStorage.removeItem(KEY); S = fresh(); renderTop(); route(); };
  if (DEMO === 'failed') S.balance = 20;
  renderTop();
  window.addEventListener('hashchange', route);
  route();
})();
