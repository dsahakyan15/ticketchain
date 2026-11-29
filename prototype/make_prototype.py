"""TicketChain: кликабельный PDF-прототип экранов (по образцу music_licensing_screens_v2.pdf).

Каждая страница PDF — один экран или состояние. Пункты меню, кнопки, строки таблиц и коды S1…S21
ведут на соответствующие страницы (внутренние ссылки PDF). Данные совпадают с mvp/data.js.

Запуск:  python3 prototype/make_prototype.py            → светлая тема (для печати)
         python3 prototype/make_prototype.py dark       → тёмная тема, как MVP Саакяна
"""
import hashlib
import html
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
THEME = "dark" if sys.argv[1:] == ["dark"] else "light"
TOPIC = "Թեմա 6 | UI/UX նախագիծ"

# ---------------------------------------------------------------- данные (как в mvp/data.js)
USDC_RATE = 390
LILIT = {"name": "Լիլիթ Հովհաննիսյան", "email": "lilit.hovh@mail.ru", "addr": "7xKX...3fQa", "bal": 120.0}
ARAM = {"name": "Արամ Մելքոնյան", "email": "aram.melkonyan@gmail.com", "addr": "4fJp...r2Wm", "bal": 0.0}
EVENTS = [  # id, title, venue, city, date, time, sold %, left, from, on sale
    ("jazz", "Երևանյան ջազ գիշեր", "Կամերային երաժշտության տուն", "Երևան", (14, "նոյ"), "20:30", 79, 46, 6000, True),
    ("derby", "Արարատ-Արմենիա — Փյունիկ", "Հանրապետական մարզադաշտ", "Երևան", (22, "նոյ"), "17:00", 65, 3505, 3000, True),
    ("khach123", "Խաչատրյան 123. Գայանե և Սպարտակ", "Արամ Խաչատրյան համերգասրահ", "Երևան", (28, "նոյ"), "19:00", 75, 104, 5000, True),
    ("gyumri", "Գյումրու ձմեռային երեկո", "Վ. Աճեմյանի անվան թատրոն", "Գյումրի", (30, "նոյ"), "18:00", 0, 400, 3000, False),
    ("hamlet", "Համլետ", "Սունդուկյանի անվան թատրոն", "Երևան", (5, "դեկ"), "19:00", 58, 204, 4000, True),
    ("rock", "Ձմեռային ռոք փառատոն", "Կարեն Դեմիրճյանի անվան համալիր", "Երևան", (19, "դեկ"), "18:00", 41, 3537, 12000, True),
]
ZONES = [("vip", "VIP", 4, 20, 17000, 61), ("parter", "Պարտեր", 8, 24, 9000, 158), ("amfi", "Ամֆիթատրոն", 6, 24, 5000, 93)]
SALES_DAYS = ["22.10", "23.10", "24.10", "25.10", "26.10", "27.10", "28.10", "29.10", "30.10", "31.10", "01.11", "02.11", "03.11", "04.11"]
SALES = [41, 18, 12, 9, 22, 14, 11, 8, 27, 35, 19, 31, 46, 19]
REV = [a + b + c for a, b, c in zip(
    [61200, 28400, 19800, 16100, 37500, 22900, 18300, 14700, 44800, 58100, 31600, 52400, 76900, 30200],
    [5950, 2380, 0, 1190, 3570, 2380, 1190, 0, 4760, 7140, 3570, 5950, 8330, 2380],
    [205, 90, 60, 45, 110, 70, 55, 40, 135, 175, 95, 155, 230, 95])]


def seat_taken(z, r, s):
    """Порт T.seatTaken из mvp/data.js: детерминированная схема проданных мест."""
    if z == "vip" and r == 3 and s == 12:
        return True  # место Арама, сейчас у Лилит
    _, _, rows, seats, _, sold = next(x for x in ZONES if x[0] == z)
    allp = [(a, b) for a in range(1, rows + 1) for b in range(1, seats + 1) if not (z == "vip" and a == 3 and b == 12)]
    allp.sort(key=lambda p: (p[0] * 7919 + p[1] * 104729 + len(z) * 31) % 997)
    return (r, s) in allp[: sold - (1 if z == "vip" else 0)]


PICK_ROW = 2
PICK_SEAT = next(s for s in range(1, 21) if not seat_taken("vip", PICK_ROW, s))
PLACE = f"VIP, {PICK_ROW} շարք, {PICK_SEAT} տեղ"


def amd(v):
    return f"{'−' if v < 0 else ''}{abs(v):,}".replace(",", " ") + " ֏"


PRICE, DISC = 17000, 14500            # VIP и цена со скидкой 15 % за сувенирный NFT
PAY_USDC = DISC / USDC_RATE           # 37.18
BAL_AFTER = LILIT["bal"] - PAY_USDC   # 82.82
assert f"{PAY_USDC:.2f}" == "37.18" and f"{BAL_AFTER:.2f}" == "82.82"

esc = html.escape


# ---------------------------------------------------------------- примитивы
def a(href, inner, cls="btn"):
    return f'<a class="{cls}" href="#{href}">{inner}</a>'


def btn(label, href, kind=""):
    return a(href, esc(label), f"btn {kind}".strip())


def pill(text, kind=""):
    return f'<span class="pill {kind}">{esc(text)}</span>'


def kv(rows, cls="kv"):
    return f'<div class="{cls}">' + "".join(f"<div><span>{k}</span><b>{v}</b></div>" for k, v in rows) + "</div>"


def scode(code):
    return a(code.lower(), code, "scode")


def qr_svg(payload, size=132):
    n = 29
    m = [[None] * n for _ in range(n)]
    for r0, c0 in ((0, 0), (0, n - 7), (n - 7, 0)):
        for r in range(-1, 8):
            for c in range(-1, 8):
                rr, cc = r0 + r, c0 + c
                if 0 <= rr < n and 0 <= cc < n:
                    ring = max(abs(r - 3), abs(c - 3))
                    m[rr][cc] = 0 <= r <= 6 and 0 <= c <= 6 and ring != 2
    for i in range(8, n - 8):
        m[6][i] = m[i][6] = i % 2 == 0
    bits = "".join(f"{b:08b}" for b in hashlib.sha256(payload.encode()).digest() * 4)
    k = 0
    for r in range(n):
        for c in range(n):
            if m[r][c] is None:
                m[r][c] = bits[k % len(bits)] == "1"
                k += 1
    cells = "".join(f'<rect x="{c}" y="{r}" width="1" height="1"/>' for r in range(n) for c in range(n) if m[r][c])
    return (f'<svg class="qr" viewBox="-2 -2 {n + 4} {n + 4}" width="{size}" height="{size}">'
            f'<rect x="-2" y="-2" width="{n + 4}" height="{n + 4}" fill="#fff"/><g fill="#000">{cells}</g></svg>')


def bars_svg(labels, values, w=520, h=150, fmt=str):
    top = max(values)
    bw = w / len(values)
    out = []
    for i, (lab, v) in enumerate(zip(labels, values)):
        bh = (h - 34) * v / top
        x = i * bw + bw * 0.18
        cls = "bar hi" if i == len(values) - 1 else "bar"
        out.append(f'<rect class="{cls}" x="{x:.1f}" y="{h - 18 - bh:.1f}" width="{bw * 0.64:.1f}" height="{bh:.1f}" rx="2"/>')
        if i % 2 == 1 or i == len(values) - 1:
            out.append(f'<text x="{x + bw * 0.32:.1f}" y="{h - 4}" text-anchor="middle">{lab}</text>')
    i = len(values) - 1
    x = i * bw + bw * 0.5
    out.append(f'<text class="val" x="{x:.1f}" y="{h - 22 - (h - 34) * values[-1] / top:.1f}" text-anchor="middle">{fmt(values[-1])}</text>')
    for f in (0.5, 1.0):
        y = h - 18 - (h - 34) * f
        out.insert(0, f'<line class="grid" x1="0" x2="{w}" y1="{y:.1f}" y2="{y:.1f}"/>')
    return f'<svg class="chart" viewBox="0 0 {w} {h}" preserveAspectRatio="none">{"".join(out)}</svg>'


def hall_svg(pick=True):
    s_, g, pad = 18, 5, 100
    W = pad * 2 + 24 * (s_ + g)
    y, out = 54, []
    out.append(f'<rect x="{W / 2 - 160}" y="8" width="320" height="26" rx="6" class="stage"/>'
               f'<text x="{W / 2}" y="26" text-anchor="middle">Բեմ</text>')
    for zid, name, rows, seats, _, _ in ZONES:
        out.append(f'<text x="{pad - 14}" y="{y + 13}" text-anchor="end">{name}</text>')
        for r in range(1, rows + 1):
            x0 = pad + (24 - seats) * (s_ + g) / 2
            for s in range(1, seats + 1):
                sel = pick and zid == "vip" and r == PICK_ROW and s == PICK_SEAT
                cls = "seat sel" if sel else "seat taken" if seat_taken(zid, r, s) else "seat"
                out.append(f'<rect class="{cls}" x="{x0 + (s - 1) * (s_ + g)}" y="{y}" width="{s_}" height="{s_}" rx="4"/>')
            if r in (1, rows):
                out.append(f'<text x="{W - pad + 12}" y="{y + 13}">{r}</text>')
            y += s_ + g
        y += 18
    return f'<svg class="hall" viewBox="0 0 {W} {y}">{"".join(out)}</svg>'


LOGO = ('<svg class="mark" viewBox="0 0 28 28"><path d="M3 7h22v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6z" class="mk"/>'
        '<path d="M11 7v14" class="mk-cut" stroke-width="1.6" stroke-dasharray="2 2"/></svg>')

ROLES = {
    "participant": ("Մասնակից", [("s1", "Կատալոգ"), ("s4", "Իմ տոմսերը"), ("s6", "Երկրորդային շուկա")]),
    "organizer": ("Կազմակերպիչ", [("s8", "Վահանակ"), ("s9", "Նոր միջոցառում"), ("s1", "Կատալոգ")]),
    "controller": ("Հսկիչ", [("s10", "Սկաներ")]),
    "admin": ("Platform Admin", [("s11", "CRM"), ("s1", "Կատալոգ")]),
    "guest": ("Հյուր", [("s1", "Կատալոգ"), ("s4", "Իմ տոմսերը"), ("s6", "Երկրորդային շուկա")]),
}
ROLE_HOME = [("participant", "s1"), ("organizer", "s8"), ("controller", "s10"), ("admin", "s11")]


def wallet(kind, bal=None):
    if kind == "out":
        return f'<div class="wallet">{btn("Sign in with Google", "s12")}{btn("Connect Wallet", "s12", "primary")}</div>'
    who = {
        "lilit": (LILIT["addr"], f"{LILIT['bal'] if bal is None else bal:.2f} mock-USDC"),
        "aram": (ARAM["addr"] + " · Google", f"{0 if bal is None else bal:.2f} mock-USDC"),
        "org": ("Երևան Լայվ ՍՊԸ", "KYC հաստատված"),
        "ctrl": ("Գոռ Սարգսյան", "մուտք 2"),
        "admin": ("Platform Admin", "ticketchain.am"),
    }[kind]
    faucet = btn("Faucet +50", "s12", "ghost sm") if kind in ("lilit", "aram") else ""
    return f'<div class="wallet">{faucet}<div class="addr"><b>{who[0]}</b><span>{who[1]}</span></div></div>'


PAGES = []


def page(pid, code, title, body, *, role="participant", active=None, wal="lilit", bal=None,
         caption="", dim=False, shell=True):
    """Один экран. code — S-номер в заголовке страницы, active — пункт меню."""
    rlabel, nav = ROLES[role]
    tabs = "".join(
        f'<a class="rtab{" on" if r == role else ""}" href="#{h}">{ROLES[r][0]}</a>' for r, h in ROLE_HOME)
    head = (f'<header class="app-head"><div class="brand">{LOGO}<div><b>TicketChain</b>'
            f'<span>{rlabel} | Solana Devnet, ուսումնական դեմո</span></div></div>'
            f'<nav class="roles">{tabs}</nav>{wallet(wal, bal)}</header>')
    side = "".join(f'<a class="nav{" on" if h == active else ""}" href="#{h}">{t}</a>' for h, t in nav)
    side = (f'<aside class="side"><div class="glabel">{rlabel}</div>{side}<div class="grow"></div>'
            f'<div class="glabel small">Ուսումնական տվյալներ</div>{btn("Էկրանների քարտեզ", "s0", "block")}</aside>')
    inner = f'{head}<div class="body{" dim" if dim else ""}">{side}<main class="content">{body}</main></div>' if shell \
        else f'<div class="body bare"><main class="content">{body}</main></div>'
    PAGES.append(f'''<section class="page" id="{pid}">
  <div class="ptitle"><b>{f"<span>{code}</span>" if code else ""}{esc(title)}</b><span>{TOPIC}</span></div>
  <div class="frame">{inner}</div>
  <p class="caption">{caption}</p>
  <div class="pnum">{len(PAGES)}</div>
</section>''')


def h1(title, sub=""):
    return f'<div class="h1"><h1>{title}</h1>{f"<p>{sub}</p>" if sub else ""}</div>'


def card(inner, cls=""):
    return f'<section class="card {cls}">{inner}</section>'


# ---------------------------------------------------------------- 0. структура сайта
def structure():
    sections = [
        ("Հանրային մաս", "Միջոցառումների որոնում, դահլիճի սխեմա և email հղմամբ QR էջ՝ առանց մուտքի։",
         [("S1", "Կատալոգ"), ("S2", "Միջոցառման էջ"), ("S7", "Email հղման էջ")]),
        ("Մասնակցի բաժին", "Գնում Phantom-ով կամ Google հաշվով, տոմսեր, QR և վերավաճառք։",
         [("S3", "Վճարման պատուհան"), ("S4", "Իմ տոմսերը"), ("S5", "QR տոմս"), ("S6", "Երկրորդային շուկա"),
          ("S22", "Վերավաճառքի գին")]),
        ("Կազմակերպչի բաժին", "Վաճառքի վիճակագրություն, պրոմոկոդեր և նոր միջոցառման ստեղծում։",
         [("S8", "Կազմակերպչի վահանակ"), ("S9", "Նոր միջոցառում")]),
        ("Հսկիչի բաժին", "QR կոդի ստուգում մուտքի մոտ և տոմսի այրում։",
         [("S10", "Մուտքի ստուգում"), ("S17", "Access Granted"), ("S18", "Access Denied")]),
        ("Platform Admin", "Եկամուտներ, գործարքների մատյան և KYC հայտերի հաստատում։",
         [("S11", "Platform Admin CRM")]),
    ]
    rows = "".join(
        f'<div class="srow"><div><h3>{t}</h3><p>{d}</p></div><div class="slinks">'
        + "".join(f'<a href="#{c.lower()}"><i>{c}</i>{n}</a>' for c, n in items) + "</div></div>"
        for t, d, items in sections)
    body = h1("Կայքի կառուցվածքը", "Հանրային էջերը և չորս դերերի աշխատանքային բաժինները։") + f'''
      <div class="shead"><span>Բաժին և նշանակություն</span><span>Էջեր և գործառույթներ</span></div>{rows}
      <div class="common"><h3>Ընդհանուր գործիքներ և վիճակներ</h3>
        <p>Մուտք և դրամապանակ ({scode("S12")}), Phantom ստորագրում ({scode("S13")}), վճարման արդյունքներ
        ({scode("S14")}–{scode("S16")}), անվավեր email հղում ({scode("S19")}), բջջային տեսք ({scode("S20")}),
        դատարկ ցանկ և փակ վաճառք ({scode("S21")})։</p></div>'''
    page("map", "", "Կայքի կառուցվածքը", body, role="guest", wal="out", caption=(
        '<b>Մասնակցի ուղին.</b> Կատալոգ → Միջոցառում → Վճարում → Phantom → Pending → Success → QR տոմս<br>'
        '<b>Հսկիչի ուղին.</b> Սկաներ → Verifying → Access Granted → տոմսն այրվում է, հուշանվեր NFT<br>'
        '<b>Վերավաճառքի ուղին.</b> Իմ տոմսերը → Վերավաճառել → գին միջակայքում, QR-ը սառեցված է → Երկրորդային շուկա → հին email հղումն անվավեր է'))


# ---------------------------------------------------------------- S0. карта экранов
def screen_map():
    cols = [
        ("Հիմնական էջեր", [("S1", "Կատալոգ"), ("S2", "Միջոցառման էջ և սխեմա"), ("S3", "Վճարման պատուհան"),
                           ("S4", "Իմ տոմսերը"), ("S5", "QR տոմս"), ("S6", "Երկրորդային շուկա"), ("S7", "Email հղման էջ")]),
        ("Դերեր և վճարում", [("S8", "Կազմակերպչի վահանակ"), ("S9", "Նոր միջոցառում"), ("S10", "Մուտքի ստուգում"),
                             ("S11", "Platform Admin CRM"), ("S12", "Մուտք և դրամապանակ"), ("S13", "Phantom ստորագրում"),
                             ("S14", "Գործարքը Pending է")]),
        ("Արդյունքներ և այլ վիճակներ", [("S15", "Գնումը հաջողվեց"), ("S16", "Գնումը չկատարվեց"), ("S17", "Access Granted"),
                                         ("S18", "Access Denied"), ("S19", "Անվավեր email հղում"), ("S20", "Բջջային տեսք"),
                                         ("S21", "Դատարկ ցանկ և փակ վաճառք"), ("S22", "Վերավաճառքի գին, սառեցված QR")]),
    ]
    grid = "".join(f'<div><h3>{t}</h3>' + "".join(
        f'<a class="tile" href="#{c.lower()}"><i>{c}</i>{n}</a>' for c, n in items) + "</div>" for t, items in cols)
    body = h1("Էկրանների քարտեզ", "Ընտրիր էջը կամ բացիր գործողության վիճակների օրինակները։") + f'''
      <div class="mapgrid">{grid}</div>
      <div class="mapfoot"><b class="big">17 000 = 15 450 + 1 545 + 5 ֏</b>
        <span class="acc">վերավաճառք. 20 000 = 18 600 + 1 400</span>{btn("Կայքի կառուցվածքը", "map")}</div>'''
    page("s0", "S0", "Էկրանների քարտեզ", body, caption=(
        "Բոլոր հղումները բացում են PDF-ի համապատասխան էջը։ Սա սեղմելի դիզայնի փաստաթուղթ է. դաշտերը չեն խմբագրվում, "
        "վճարումներ չեն կատարվում։ Գների բաշխվածքը՝ անվանական գին, հարթակի 10 % և service fee։"))


# ---------------------------------------------------------------- S1. каталог
def catalog():
    rows = ""
    for eid, title, venue, city, (d, mo), tm, pct, left, frm, on in EVENTS:
        href = "s2" if eid == "khach123" else "s21" if eid == "gyumri" else "s2"
        rows += f'''<a class="erow" href="#{href}"><div class="dtile"><b>{d}</b><span>{mo}</span></div>
          <div><b>{esc(title)}</b><span>{esc(venue)} · {city} · {tm}</span></div>
          <div class="fillc"><div class="fl"><span>{f"Վաճառված {pct} %" if on else "Վաճառքը փակ է"}</span><span>{left:,} մնաց</span></div>
          <div class="fill"><i style="width:{pct}%"></i></div></div>
          <div class="pfrom"><b>{amd(frm)}</b><span>{"սկսած" if on else "շուտով"}</span></div></a>'''.replace(",", " ")
    body = h1("Միջոցառումներ Հայաստանում", "6 միջոցառում նոյեմբեր–դեկտեմբեր ամիսներին, տոմսերը NFT են Solana ցանցում։") + f'''
      <div class="filters"><span class="chip on">Բոլոր քաղաքները</span><span class="chip">Երևան</span><span class="chip">Գյումրի</span>
        <span class="sp"></span><span class="chip on">Բոլորը</span><span class="chip">Համերգ</span><span class="chip">Թատրոն</span><span class="chip">Սպորտ</span></div>
      <div class="g-cat">{card(f'<h2>Մոտակա միջոցառումները <small>6 արդյունք · ըստ ամսաթվի</small></h2>{rows}', "flush")}
        <div class="stack">{card('<h2>Արագ սպառվում են</h2>' + "".join(
            f'<a class="lrow" href="#s2"><span>{t}</span><span class="m">{p} %</span></a>' for t, p in
            (("Երևանյան ջազ գիշեր", 79), ("Խաչատրյան 123", 75), ("Արարատ-Արմենիա — Փյունիկ", 65), ("Համլետ", 58))))}
          {card('<h2>Ինչպես է աշխատում</h2><div class="lrow">Մուտք Phantom-ով կամ Google հաշվով</div>'
                '<div class="lrow">Տոմսը ձեր անունով NFT է, QR-ը թարմանում է 15 վ-ը մեկ</div>'
                '<div class="lrow">Վերավաճառք՝ մինչև սկզբնական գին + 10 000 ֏, դուք ստանում եք 93 %-ը</div>')}
          {btn("Չկան արդյունքներ / փակ վաճառք", "s21", "block")}</div></div>'''
    page("s1", "S1", "Կատալոգ", body, active="s1", caption=(
        "Միջոցառման ընտրությունը բացում է S2-ը։ «Գյումրու ձմեռային երեկո»-ն տանում է S21՝ կազմակերպչի KYC-ն դեռ "
        "հաստատված չէ։ Ֆիլտրերը նախատեսված են ըստ քաղաքի և միջոցառման տեսակի։"))


# ---------------------------------------------------------------- S2. страница мероприятия
def event():
    body = f'''<a class="back" href="#s1">← Կատալոգ</a>''' + h1(
        "Խաչատրյան 123. Գայանե և Սպարտակ",
        "<b>28 նոյեմբերի, շաբաթ, 19:00</b> · Արամ Խաչատրյան համերգասրահ, Երևան · կազմակերպիչ՝ Երևան Լայվ ՍՊԸ") + f'''
      <div class="g-ev">{card(f"""<h2>Ընտրեք տեղը սխեմայից <small>104 ազատ 416-ից</small></h2>{hall_svg()}
          <div class="legend"><span><i class="lf"></i>Ազատ</span><span><i class="lt"></i>Զբաղված</span><span><i class="ls"></i>Ձեր ընտրածը</span></div>""")}
        <div class="stack">{card(f"""<h2>Ձեր տոմսը</h2><b class="place">{PLACE}</b>
          {kv([("Կազմակերպչի անվանական գին", amd(15450)), ("Հարթակի 10 % հավելում", amd(1545)),
               ("Service fee (ներառում է network fee-ն)", amd(5))])}
          <div class="total"><span>Ընդամենը</span><b>{amd(PRICE)}</b></div>
          {btn("Գնել", "s3", "primary block")}
          <p class="faint">Մեկ օգտատիրոջը՝ առավելագույնը 4 տոմս։ Վերավաճառքը փակվում է միջոցառման սկզբին։</p>""")}
          {card("<h2>Գներ</h2>" + "".join(f'<div class="lrow"><span>{n}</span><span class="m">{s} ազատ</span><b>{amd(p)}</b></div>'
                for n, s, p in (("VIP", 19, 17000), ("Պարտեր", 34, 9000), ("Ամֆիթատրոն", 51, 5000))))}</div></div>'''
    page("s2", "S2", "Միջոցառման էջ", body, active="s1", caption=(
        f"Ազատ տեղի ընտրությունից հետո երևում է գնի բաշխվածքը՝ 15 450 + 1 545 + 5 = 17 000 ֏։ «Գնել»-ը բացում է "
        f"S3 վճարման պատուհանը։ GA միջոցառումներում սխեմայի փոխարեն ընտրվում է կատեգորիան և քանակը։"))


# ---------------------------------------------------------------- S3. оплата
def checkout_card(state="review"):
    pay = btn(f"Վճարել {amd(DISC)}", "s13", "primary block") if state == "review" else \
        '<span class="btn block disabled">Սպասում ենք ստորագրությանը…</span>'
    return f'''<div class="dlg-head"><h2>Վճարում</h2>{a("s2", "✕", "x")}</div>
      <p class="muted">Խաչատրյան 123 · {PLACE}</p>
      <div class="choice"><a class="on" href="#s13"><b>Phantom</b><small>{LILIT["addr"]}</small></a>
        <a href="#s15"><b>Google</b><small>ներդրված դրամապանակ, fee-ն վճարում է հարթակը</small></a></div>
      <label class="perk"><span class="cb">✓</span>Ձեր դրամապանակում կա «Ազգային պարի երեկո» հուշանվեր NFT-ն. 15 % զեղչ կազմակերպչից</label>
      <div class="promo"><span class="input">Գործընկերոջ պրոմոկոդ</span><span class="btn">Կիրառել</span></div>
      {kv([("Տոմսի գին", amd(PRICE)), ("Հուշանվերի զեղչ 15 %", amd(DISC - PRICE))])}
      <div class="total"><span>Վճարելու եք</span><b>{amd(DISC)}</b></div>
      {kv([("mock-USDC համարժեք", f"{PAY_USDC:.2f}")], "kv faint")}{pay}'''


def checkout():
    body = f'<div class="center">{card(checkout_card(), "dialog")}</div>'
    page("s3", "S3", "Վճարման պատուհան", body, active="s1", dim=True, caption=(
        "Պատուհանը բացվում է միջոցառման էջի վրա։ Phantom-ով վճարումը բացում է S13 ստորագրումը, Google հաշվով "
        "վճարումն առանց ստորագրման անցնում է արդյունքին։ Հուշանվեր NFT-ի զեղչը 17 000-ը դարձնում է 14 500 ֏։"))


# ---------------------------------------------------------------- S4. мои билеты
def tickets():
    rows = [
        ("28", "նոյ", "Խաչատրյան 123. Գայանե և Սպարտակ", f"{PLACE} · Արամ Խաչատրյան համերգասրահ", "TC-8R4F · NFT 8kVd…Qe2r", "Active", "pos", "s5"),
        ("28", "նոյ", "Խաչատրյան 123. Գայանե և Սպարտակ", "VIP, 3 շարք, 12 տեղ · վերավաճառքից", "TC-7Q3M · NFT 9wFz…hT4k", "Active", "pos", "s5"),
        ("14", "նոյ", "Երևանյան ջազ գիշեր", "Ընդհանուր մուտք · Կամերային երաժշտության տուն", "TC-2K8D · NFT 3bRp…Lw9e", "Active", "pos", "s5"),
        ("22", "նոյ", "Արարատ-Արմենիա — Փյունիկ", "Արևմտյան տրիբունա · Հանրապետական մարզադաշտ", "TC-5N1X · NFT 6tYc…aQ2m", "Listed", "warn", "s6"),
        ("14", "սեպ", "Ազգային պարի երեկո", "Ընդհանուր մուտք · Օպերայի և բալետի թատրոն", "TC-0H6V · NFT Fq8n…Zx1c", "Burned", "", None),
    ]
    out = ""
    for d, mo, t, sub, idl, st, k, href in rows:
        acts = (btn("Ցույց տալ QR", href, "primary sm") + btn("Վերավաճառել", "s22", "sm")) if st == "Active" else \
            (f'<span class="m">Վաճառքում՝ 6 500 ֏</span>{btn("Հանել", "s4", "sm")}' if st == "Listed" else
             '<span class="faint">Այրված է մուտքի մոտ</span>')
        out += f'''<div class="trow{" burned" if st == "Burned" else ""}"><div class="dtile"><b>{d}</b><span>{mo}</span></div>
          <div><b>{t}</b><span>{sub}</span><small>{idl}</small></div>{pill(st, k)}<div class="acts">{acts}</div></div>'''
    body = f'<div class="h1row">{h1("Իմ տոմսերը", "3 գործող տոմս · մոտակա՝ <b>Երևանյան ջազ գիշեր</b>, 14 նոյեմբերի, 20:30")}{btn("Երկրորդային շուկա", "s6")}</div>' + f'''
      {card(f"<h2>Տոմսեր <small>5 ընդհանուր</small></h2>{out}", "flush")}
      <div class="g2">{card('<h2>Հուշանվեր NFT-ներ</h2><div class="souv"><div class="medal">14.09<small>2026</small></div><div><b>Ազգային պարի երեկո</b>'
                            '<span class="m">Օպերայի և բալետի թատրոն</span><small class="faint">15 % զեղչ «Երևան Լայվ»-ի հաջորդ միջոցառման համար</small></div></div>')}
        {card(f'<h2>Email</h2><p class="m">QR էջի հղումները ուղարկվում են <b>{LILIT["email"]}</b> հասցեին։ '
              f'Վաճառքի դրված տոմսի QR կոդը սառեցվում է ({scode("S22")}), իսկ վերավաճառքից հետո հին հղումն անվավեր է դառնում ({scode("S19")})։</p>')}</div>'''
    page("s4", "S4", "Իմ տոմսերը", body, active="s4", bal=BAL_AFTER, caption=(
        "Գործող տոմսը բացում է S5 QR էջը, «Վերավաճառել»-ը՝ գնի ձևը (S22)։ Listed տոմսի QR-ը սառեցված է, և մուտքը հնարավոր չէ, "
        "Burned տոմսը սկանավորվել է մուտքի մոտ, և դրա փոխարեն ստացվել է հուշանվեր NFT։"))


# ---------------------------------------------------------------- S5. QR
def qr_details(t="TC-8R4F", place_=PLACE, owner=LILIT["name"]):
    return kv([("Միջոցառում", "Խաչատրյան 123. Գայանե և Սպարտակ"), ("Ամսաթիվ", "28 նոյեմբերի, շաբաթ, 19:00"),
               ("Վայր", "Արամ Խաչատրյան համերգասրահ"), ("Տեղ", place_), ("Սեփականատեր", owner),
               ("Տոմս", f"{t} · NFT 8kVd…Qe2r"), ("Կարգավիճակ", pill("Active", "pos"))], "kv dl")


def qr_block():
    return f'''<div class="qrcard">{qr_svg("TC-8R4F|khach123|118142688", 176)}
      <div class="countdown"><svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="11" class="ring0"/>
      <circle cx="14" cy="14" r="11" class="ring1" stroke-dasharray="69.1" stroke-dashoffset="27.6"/></svg>
      <span>Կոդը կթարմանա <b>9 վ</b> հետո · պատուհան №118142688</span></div></div>'''


def qr():
    body = f'<a class="back" href="#s4">← Իմ տոմսերը</a>' + h1(
        "QR տոմս", "Ցույց տվեք այս էկրանը մուտքի մոտ։ Էկրանի նկարը չի աշխատի. կոդը փոխվում է 15 վայրկյանը մեկ։") + f'''
      <div class="g-qr">{card(qr_block(), "qrpanel")}
        <div class="stack">{card("<h2>Տոմսի տվյալները</h2>" + qr_details())}
          {card(f'<h2>Նույն կոդը email-ում</h2><p class="m">Հղումը՝ {a("s7", "ticketchain.am/#/t/tc-8r4f-a91f", "mono link")}։ '
                'Այն բացում է նույն կոդը առանց մուտքի, սառեցվում է, երբ տոմսը դրված է վաճառքի, և անվավեր է դառնում վերավաճառքից հետո։</p>')}
          <div class="row2">{btn("Հսկիչի կողմից. սկանավորում", "s10")}{btn("Բջջային տեսք", "s20")}</div></div></div>'''
    page("s5", "S5", "QR տոմս", body, active="s4", bal=BAL_AFTER, caption=(
        "QR-ը կառուցվում է տոմսից և 15 վայրկյանանոց պատուհանի համարից, ստորագրվում է հարթակի ed25519 բանալիով։ "
        "Email հղումը (S7) ցույց է տալիս նույն կոդը առանց դրամապանակի։ Ստուգումը հսկիչի կողմից՝ S10։"))


# ---------------------------------------------------------------- S6. вторичный рынок
def market():
    # цена продавца, первичная финальная цена категории (потолок = + 10 000 ֏), минимум категории
    rows = [("Խաչատրյան 123", "28 նոյ, 19:00", "Պարտեր, 6 շ., 9 տ.", "Ս. Գ.", "03.11 21:40", 11000, 9000, 1100, False),
            ("Ձմեռային ռոք փառատոն", "19 դեկ, 18:00", "Fan zone", "Ա. Մ.", "03.11 18:12", 26000, 20000, 1100, False),
            ("Արարատ-Արմենիա — Փյունիկ", "22 նոյ, 17:00", "Արևմտյան տրիբունա", "Լ. Հ.", "02.11 10:05", 6500, 5000, 1100, True),
            ("Համլետ", "5 դեկ, 19:00", "Պարտեր", "Կ. Ս.", "01.11 16:30", 7000, 7000, 1100, False),
            ("Երևանյան ջազ գիշեր", "14 նոյ, 20:30", "Ընդհանուր մուտք", "Տ. Վ.", "31.10 12:48", 8000, 6000, 1100, False)]
    for _, _, _, _, _, pr, base, lo, _ in rows:
        assert lo <= pr <= base + 10000
    fee = lambda v: round(v * 0.07)
    tr = "".join(f'''<tr><td><b>{e}</b><small>{d}</small></td><td>{p}</td><td>{s}{" " + pill("Դուք") if mine else ""}</td>
        <td class="m n">{at}</td><td class="n"><b>{amd(pr)}</b><small class="nw">{amd(lo)[:-2]}–{amd(base + 10000)}</small></td><td class="n">{amd(pr - fee(pr))}</td><td class="n m">{amd(fee(pr))}</td>
        <td class="n">{btn("Կառավարել", "s4", "sm") if mine else btn("Գնել", "s3", "primary sm")}</td></tr>'''
                 for e, d, p, s, at, pr, base, lo, mine in rows)
    body = h1("Երկրորդային շուկա", "Վաճառողը նշանակում է գինը թույլատրելի միջակայքում և ստանում 93 %-ը. 5 տոմս վաճառքում է։") + card(
        f'''<table><thead><tr><th>Միջոցառում</th><th>Տեղ</th><th>Վաճառող</th><th class="n">Դրված է</th><th class="n">Գին</th>
        <th class="n">Վաճառողը կստանա</th><th class="n">Resale fee 7 %</th><th></th></tr></thead><tbody>{tr}</tbody></table>''', "flush") + f'''
      <div class="g3">{card(f"<h2>VIP 20 000 ֏ վերավաճառքի բաշխում</h2>" + kv([("Թույլատրելի միջակայք", "3 000–27 000 ֏"), ("Վաճառողին, 93 %", amd(18600)), ("Հարթակին, Resale fee 7 %", amd(1400)), ("Կազմակերպչին", amd(0))]))}
        {card('<h2>Կանոններ</h2><p class="m">Գինը՝ կազմակերպչի նվազագույնից մինչև վերջնական գին + 10 000 ֏։ '
              f'Վաճառողը գումարը ստանում է միջոցառումից հետո, նրա email հղումն անվավեր է դառնում ({scode("S19")})։</p>')}</div>'''
    page("s6", "S6", "Երկրորդային շուկա", body, active="s6", bal=BAL_AFTER, caption=(
        "«Գնել»-ը բացում է նույն վճարման պատուհանը (S3)։ Սեփական հայտարարությունը կառավարվում է «Իմ տոմսերը» էջից (S4)։ "
        "Հարթակը պահում է 7 % Resale fee (network fee-ն ներառված է), կազմակերպիչը վերավաճառքից բաժին չի ստանում։"))


# ---------------------------------------------------------------- S7. страница по email-ссылке
def mail_page():
    body = f'''<div class="mailshell"><div class="mailbar">{LOGO}<b>TicketChain</b><span class="m">ticketchain.am/#/t/tc-8r4f-a91f</span></div>
      <div class="g-mail">{card(qr_block(), "qrpanel")}{card("<h2>Տոմսի տվյալները</h2>" + qr_details())}</div>
      <div class="row2">{btn("Բացել հավելվածում", "s5")}{btn("Վաճառքում. սառեցված", "s22")}{btn("Վերավաճառքից հետո", "s19")}</div></div>'''
    page("s7", "S7", "Email հղման էջ", body, shell=False, caption=(
        "Էջը բացվում է նամակի հղմամբ՝ առանց մուտքի և դրամապանակի, ունի սեփական նվազագույն կաղապար։ "
        "Տոմսը վաճառքի դնելիս կոդը սառեցվում է (S22), իսկ սեփականատերը փոխվելիս հղումն անվավեր է դառնում և ցույց է տալիս S19-ը։"))


# ---------------------------------------------------------------- S8. организатор
def organizer():
    kpis = [("Վաճառված տոմսեր", "312<small>/ 416</small>", "75 % · 19 այսօր"), ("Ձեր եկամուտը (անվանական)", amd(2648650), "առանց հարթակի 10 %-ի և fee-ի"),
            ("Վերավաճառված տոմսեր", "3", "fee-ն ստանում է հարթակը"), ("Վերավաճառքում հիմա", "1", "Պարտեր, 6 շարք")]
    zones = "".join(f'<div class="zfill"><div class="fl"><span>{n} · {amd(p)}</span><span>{s} / {r * c}</span></div>'
                    f'<div class="fill"><i style="width:{s / (r * c) * 100:.0f}%"></i></div></div>' for _, n, r, c, p, s in ZONES)
    body = f'<div class="h1row">{h1("Խաչատրյան 123. Գայանե և Սպարտակ", "Երևան Լայվ ՍՊԸ · " + pill("KYC հաստատված", "pos") + " · 28 նոյեմբերի, 19:00")}' \
           f'<div class="row2">{btn("Չեղարկել միջոցառումը", "s8")}{btn("Նոր միջոցառում", "s9", "primary")}</div></div>' + \
           '<div class="kpis">' + "".join(f'<div class="kpi"><span>{l}</span><b>{v}</b><small>{d}</small></div>' for l, v, d in kpis) + "</div>" + f'''
      <div class="g-org">{card(f"<h2>Վաճառք ըստ օրերի <small>վերջին 14 օր, տոմս</small></h2>{bars_svg(SALES_DAYS, SALES)}")}
        {card(f"<h2>Ըստ գոտիների</h2>{zones}")}
        {card('<h2>Պրոմոկոդեր</h2><table><tbody><tr><td><b>IDRAM10</b></td><td>Idram</td><td class="n">10 %</td><td class="n">38 / 200</td></tr>'
              '<tr><td><b>UCOM5</b></td><td>Ucom</td><td class="n">5 %</td><td class="n">112 / 300</td></tr>'
              '<tr><td><b>Հուշանվեր NFT</b></td><td>նախորդ մասնակիցներ</td><td class="n">15 %</td><td class="n">27</td></tr></tbody></table>')}
        {card(kv([("Լիմիտ", "4 տոմս մեկ օգտատիրոջը (մինչև 4)"), ("Վերավաճառքի գին", "VIP՝ 3 000–27 000 ֏<br>Պարտեր՝ 1 100–19 000 ֏<br>Ամֆիթատրոն՝ 1 100–15 000 ֏"),
                  ("Վերավաճառքը", "փակվում է միջոցառման սկզբին"),
                  ("Չեղարկման դեպքում", "գումարը վերադարձվում է ավտոմատ")], "kv dl"))}</div>'''
    page("s8", "S8", "Կազմակերպչի վահանակ", body, role="organizer", active="s8", wal="org", caption=(
        "Կազմակերպիչը տեսնում է միայն իր միջոցառումները։ Եկամուտը ցույց է տրվում անվանական գնով՝ առանց հարթակի 10 %-ի։ "
        "«Նոր միջոցառում»-ը բացում է S9-ը։ Չեղարկումից հետո 312 տոմսի գումարը վերադարձվում է գնորդներին։"))


# ---------------------------------------------------------------- S9. новое мероприятие
def new_event():
    zrows = "".join(f'<div class="zedit"><span class="input">{n}</span><span class="input n">{q}</span><span class="input n">{amd(v)}</span><b class="n">{amd(f)}</b><span class="input n">{amd(m)}</span></div>'
                    for n, q, v, f, m in (("VIP", 80, 17000, 15450, 3000), ("Պարտեր", 192, 9000, 8150, 1100), ("Ամֆիթատրոն", 144, 5000, 4500, 1100)))
    body = f'<a class="back" href="#s8">← Վահանակ</a><div class="h1row">{h1("Նոր միջոցառում", "Տոմսերը mint են արվում Metaplex Core-ով, երբ գնորդը վճարում է։")}' \
           f'<div class="row2">{btn("Պահել սևագիր", "s9")}{btn("Հրապարակել", "s1", "primary")}</div></div>' + f'''
      <div class="g-new">{card(f"""<h2>Տվյալներ</h2><div class="form">
          <label class="wide">Անվանում<span class="input">Ամանորյա գալա համերգ</span></label>
          <label>Վայր<span class="input">Արամ Խաչատրյան համերգասրահ</span></label>
          <label>Ամսաթիվ և ժամ<span class="input">27.12.2026 · 19:00</span></label>
          <label>Տեղերի տեսակ<span class="seg"><i class="on">Դահլիճի սխեմա</i><i>GA կատեգորիաներ</i></span></label>
          <label>Գինը մուտքագրում եմ որպես<span class="seg"><i class="on">Վերջնական գին</i><i>Անվանական գին</i></span></label>
          <div class="wide"><div class="zedit head"><span>Գոտի</span><span>Քանակ</span><span>Վերջնական գին</span><span class="n">Անվանական</span><span>Վերավաճառքի մին.</span></div>{zrows}</div>
          <label>Լիմիտ<span class="input">4</span><small>1-ից 4 տոմս, ավելին հարթակը թույլ չի տալիս</small></label>
          <label>Վերավաճառք<span class="input">բաց է մինչև միջոցառման սկիզբը</span><small>մին.՝ առնվազն 1 100 ֏, մաքս.՝ վերջնական գին + 10 000 ֏</small></label></div>""")}
        <div class="stack">{card("<h2>Գնի հաշվարկ · VIP</h2>" + kv([("Անվանական գին (ձերը)", amd(15450)), ("Հարթակի 10 %", amd(1545)),
                                                                  ("Service fee և կլորացում", amd(5))]) + f'<div class="total"><span>Գնորդը կվճարի</span><b>{amd(17000)}</b></div>'
                                 + kv([("Վերավաճառքի միջակայք", "3 000–27 000 ֏")]) +
                                 '<p class="faint">Վերջնական գինը կլորացվում է վեր մինչև 2 նշանակալից թիվ, իսկ եթե դա ավելացնում է 5 %-ից ավելի՝ մինչև 3։</p>')}
          {card("<h2>Ընդամենը</h2>" + kv([("Տեղեր", "416"), ("Առավելագույն եկամուտ", amd(80 * 15450 + 192 * 8150 + 144 * 4500))]))}
          <div class="notice">KYC-ն հաստատված է. հրապարակելուց հետո միջոցառումը կհայտնվի կատալոգում (S1)։</div></div></div>'''
    page("s9", "S9", "Նոր միջոցառում", body, role="organizer", active="s9", wal="org", caption=(
        "Կազմակերպիչը կարող է մուտքագրել վերջնական կամ անվանական գինը. մյուսը հաշվարկվում է ավտոմատ։ Յուրաքանչյուր գոտու համար "
        "նա նշում է վերավաճառքի նվազագույն գինը, իսկ վերին սահմանը հարթակի կանոնն է։ "
        "Հրապարակումը ստեղծում է Metaplex Core collection և միջոցառումը ավելացնում կատալոգին (S1)։"))


# ---------------------------------------------------------------- S10/S17/S18. сканер
RECENT = [("19:42:10", "Ս. Գրիգորյան", "Պարտեր, 4 շ., 7 տ.", True), ("19:41:52", "Կ. Սաֆարյան", "VIP, 1 շ., 15 տ.", True),
          ("19:41:30", "—", "already used · Ամֆի, 2 շ., 3 տ.", False), ("19:41:05", "Ա. Հակոբյան", "Պարտեր, 7 շ., 18 տ.", True)]


def scanner_side(inside=187):
    rec = "".join(f'<div class="lrow"><span class="mono">{t}</span><span class="fx">{w}<small>{p}</small></span>'
                  f'{pill("Granted", "pos") if ok else pill("Denied", "neg")}</div>' for t, w, p, ok in RECENT)
    return f'''<div class="stack">{card(f'<h2>Դահլիճում <small>վաճառված 312 տոմսից</small></h2><b class="bignum">{inside}</b> <span class="m">/ 312 ներսում</span>'
                                       f'<div class="fill"><i style="width:{inside / 312 * 100:.0f}%"></i></div><p class="faint">{312 - inside} հոգի դեռ չի եկել · սկիզբը 19:00</p>')}
      {card(f"<h2>Վերջին սկանավորումները</h2>{rec}")}
      {card('<h2>Ինչ է ստուգվում</h2><div class="lrow">Հարթակի ed25519 ստորագրությունը</div><div class="lrow">Պատուհանի համարը՝ ընթացիկ կամ նախորդ</div>'
            '<div class="lrow">Տոմսը Active է, սեփականատերը համընկնում է</div>')}</div>'''


def scanner_page(pid, code, title, verdict, caption, inside=187):
    acts = f'{btn("Սկանավորել Լիլիթի QR-ը", "s17", "primary")}{btn("Սկանավորել էկրանի նկարը", "s18")}{btn("Այրված տոմս", "s18")}'
    if verdict:
        acts += btn("Հաջորդը", "s10", "ghost")
    body = h1("Մուտքի ստուգում", "<b>Խաչատրյան 123</b> · Արամ Խաչատրյան համերգասրահ · մուտք 2, հսկիչ՝ Գոռ Սարգսյան") + f'''
      <div class="g-scan"><div><div class="viewfinder"><div class="frame-c"></div>{qr_svg("TC-7Q3M|khach123|2", 150)}
          <p class="hint">Պահեք QR կոդը շրջանակի մեջ</p>{verdict}</div><div class="row2 wrap">{acts}</div></div>{scanner_side(inside)}</div>'''
    page(pid, code, title, body, role="controller", active="s10", wal="ctrl", caption=caption)


def scanner():
    scanner_page("s10", "S10", "Մուտքի ստուգում", "", (
        "Հսկիչը սկանավորում է մասնակցի էկրանի QR-ը։ Հաջող ստուգումը բացում է S17-ը, էկրանի նկարը կամ արդեն այրված "
        "տոմսը՝ S18-ը։ Ստուգման ընթացքում ցույց է տրվում «Verifying NFT Ownership on-chain...»։"))
    scanner_page("s17", "S17", "Access Granted", f'''<div class="verdict ok"><h2>Access Granted</h2><p class="who">{LILIT["name"]}</p>
        <p>VIP, 3 շարք, 12 տեղ</p><p>Տոմսը այրվեց, հուշանվեր NFT-ն ուղարկվեց</p></div>''', (
        "Ստուգումից հետո NFT տոմսն այրվում է (Burned), և մասնակցի դրամապանակ է ուղարկվում հուշանվեր NFT։ "
        "Դահլիճում գտնվողների թիվն աճում է 188-ի։ «Հաջորդը» վերադարձնում է S10։"), inside=188)


def denied():
    body = h1("Մուտքը մերժված է", "Յուրաքանչյուր քարտ մերժման առանձին պատճառ է։ Բոլոր դեպքերում տոմսը չի այրվում։") + '<div class="g3">' + "".join(
        card(f'''{pill("Access Denied", "neg")}<h3>{t}</h3><span class="m">{s}</span><p>{d}</p>{btn(bl, bh, "block")}''', "state")
        for t, s, d, bl, bh in (
            ("expired QR", "TC-7Q3M · VIP, 3 շ., 12 տ.", "Կոդը ստեղծվել է 2 պատուհան առաջ. սա էկրանի նկար է։ Մասնակիցը պետք է բացի կենդանի QR էջը։", "Բացել QR էջը", "s5"),
            ("already used", "TC-0H6V · Ամֆի, 2 շ., 3 տ.", "Տոմսն արդեն այրված է այս միջոցառման մուտքի մոտ։ Կրկնակի մուտքը հնարավոր չէ։", "Հաջորդը", "s10"),
            ("listed / wrong owner", "TC-5N1X · Արևմտյան տրիբունա", "Տոմսը վաճառքում է կամ փոխանցվել է այլ անձի. ստորագրությունը չի համընկնում սեփականատիրոջ հետ։", "Երկրորդային շուկա", "s6"))) + "</div>"
    page("s18", "S18", "Access Denied", body, role="controller", active="s10", wal="ctrl", caption=(
        "Մերժման պատճառը ցույց է տրվում կարմիր վահանակով և գրանցվում «Վերջին սկանավորումներ»-ում։ "
        "Մասնակցի դրամապանակում ոչինչ չի փոխվում։"))


# ---------------------------------------------------------------- S11. админ
def admin():
    total = sum(REV)
    prim, res, fees = 512900, 48790, 1560    # = суммы рядов REV; перепродажи: 41 × 7 % от ~17 000 ֏
    assert prim + res + fees == total
    kpis = [("Եկամուտ, 14 օր", amd(total), "22.10–04.11"), ("Առաջնային վաճառքի 10 %", amd(prim), f"{round(prim / total * 100)} % եկամտի"),
            ("Վերավաճառքի 7 %", amd(res), "41 վերավաճառք"), ("Service fee մնացորդ", amd(fees), "network fee-ից հետո")]
    tx = [("04.11 00:41", "Mint", "7xKX…3fQa", "TC-2K8D · ջազ գիշեր", 6000), ("03.11 23:58", "Burn", "Հսկիչ Գ. Ս.", "TC-0H6V · պարի երեկո", 0),
          ("03.11 22:14", "Resale", "7xKX…3fQa", "TC-7Q3M · VIP, 3 շ., 12 տ.", 20000), ("03.11 19:02", "Refund", "Համակարգ", "Չեղարկված. Աշնան ֆոլկ", -4000)]
    trs = "".join(f'<tr><td class="mono">{t}</td><td><b>{k}</b></td><td>{w}</td><td>{x}</td><td class="n">{amd(v) if v else "—"}</td></tr>' for t, k, w, x, v in tx)
    body = f'<div class="h1row">{h1("Platform Admin CRM", "Այսօր՝ {amd(REV[-1])}, երեկ՝ {amd(REV[-2])} · <b>2 KYC հայտ</b> սպասում է հաստատման")}<span class="stamp">Թարմացված է 01:12</span></div>' + \
           '<div class="kpis">' + "".join(f'<div class="kpi"><span>{l}</span><b>{v}</b><small>{d}</small></div>' for l, v, d in kpis) + "</div>" + f'''
      <div class="g-adm"><div class="stack">{card(f"<h2>Եկամուտ ըստ օրերի <small>֏, բոլոր աղբյուրները</small></h2>{bars_svg(SALES_DAYS, REV, h=120, fmt=amd)}")}
          {card(f'<h2>Գործարքների մատյան</h2><table><tbody>{trs}</tbody></table>', "flush")}</div>
        <div class="stack">{card(f"""<h2>KYC հայտեր <small>2 սպասում է</small></h2>
            <div class="lrow"><a class="fx" href="#s21"><b>Գյումրի Փրոդաքշն</b><small>ՀՎՀՀ 04428319 · 02.11.2026 · 3 փաստաթուղթ</small></a>{btn("Հաստատել", "s1", "sm")}</div>
            <div class="lrow"><span class="fx"><b>Արտ Սթեյջ ՍՊԸ</b><small>ՀՎՀՀ 02261547 · 03.11.2026 · 2 փաստաթուղթ</small></span>{btn("Հաստատել", "s11", "sm")}</div>""")}
          {card("<h2>Կազմակերպիչներ</h2>" + "".join(f'<div class="lrow"><span class="fx">{n}<small>{c} միջոցառում</small></span>{pill(*p)}</div>' for n, c, p in (
              ("Երևան Լայվ ՍՊԸ", 3, ("KYC հաստատված", "pos")), ("Ջազ Արտ Հիմնադրամ", 1, ("KYC հաստատված", "pos")),
              ("Գյումրի Փրոդաքշն", 1, ("KYC սպասում է", "warn")), ("ՖուտԱրենա ՍՊԸ", 1, ("KYC հաստատված", "pos")))))}</div></div>'''
    page("s11", "S11", "Platform Admin CRM", body, role="admin", active="s11", wal="admin", caption=(
        "Հաշվարկներն արվում են գործարքների մատյանից, օրական գումարների հանրագումարը հավասար է 14 օրվա եկամտին։ "
        "KYC հաստատումից հետո «Գյումրի Փրոդաքշն»-ի միջոցառումը (S21) վաճառքի է դրվում կատալոգում (S1)։"))


# ---------------------------------------------------------------- S12–S16. вход и состояния оплаты
def login():
    body = h1("Մուտք և դրամապանակ", "Դրամապանակի երկու վիճակները։ Իրական ցանցի գումարներ չեն օգտագործվում, Devnet mock-USDC։") + f'''
      <div class="g2 tall">{card(f"""<h2>Մուտքից առաջ</h2><b class="big">Ընտրեք մուտքի եղանակը</b>
          <div class="choice col"><a href="#s1"><b>Connect Wallet</b><small>Phantom · Solana դրամապանակ</small></a>
          <a href="#s21"><b>Sign in with Google</b><small>ներդրված դրամապանակ, network fee-ն վճարում է հարթակը</small></a></div>
          <p class="m">Կատալոգն ու միջոցառման էջերը հասանելի են առանց մուտքի։</p>{btn("Շարունակել առանց մուտքի", "s1", "block")}""", "state")}
        {card(f"""<h2>Մուտքից հետո</h2>{pill("Միացված է", "pos")}
          {kv([("Հասցե", LILIT["addr"]), ("Մուտքի եղանակ", "Phantom"), ("Email", LILIT["email"]), ("Հաշվեկշիռ", "120.00 mock-USDC")])}
          <p class="m">Faucet-ը ավելացնում է 50.00 mock-USDC։ 14 500 ֏ տոմսի համար անհրաժեշտ է 37.18 mock-USDC։</p>
          {btn("Faucet +50 mock-USDC", "s3", "primary block")}{btn("Ելք", "s12", "block")}""", "state")}</div>'''
    page("s12", "S12", "Մուտք և դրամապանակ", body, wal="out", caption=(
        "Ձախում մուտքից առաջ վիճակն է, աջում՝ միանալուց հետո։ Phantom-ը միանում է Լիլիթի հաշվով (120.00 mock-USDC), "
        "Google մուտքը ստեղծում է ներդրված դրամապանակ Արամի համար (0.00, տես S21)։ Faucet-ից հետո բացվում է S3-ը։"))


def phantom():
    body = f'''<div class="center two">{card(checkout_card("sign"), "dialog")}
      <div class="phantom"><header><span class="phlogo"></span><b>Phantom</b><span>Devnet</span></header>
        <div class="pbody"><div class="site"><span>ticketchain.am</span><span>Approve transaction</span></div>
          <div class="amt">−{PAY_USDC:.2f} mock-USDC</div>
          {kv([("Ստացող", "TicketChain escrow"), ("Ստանում եք", "1 NFT · Խաչատրյան 123"), ("Network fee", "0.000005 SOL"), ("Դրամապանակ", LILIT["addr"])], "kv ph")}</div>
        <div class="pacts">{a("s16", "Reject", "p-rej")}{a("s14", "Approve", "p-ok")}</div></div></div>'''
    page("s13", "S13", "Phantom ստորագրում", body, active="s1", dim=True, caption=(
        "Approve-ը տանում է Pending վիճակի (S14), Reject-ը՝ Failed (S16)։ Ստորագրությանը սպասելը դեռ գործարքի Pending "
        "վիճակը չէ. մինչև հաստատումը հաշվեկշիռը չի փոխվում, «Վճարել» կոճակն անջատված է։"))


def pending():
    body = h1("Գործարքը Pending է", "Ստորագրությունը ստացված է։ Գործարքն ուղարկված է Solana ցանց։") + f'''
      <div class="center col">{card(f"""{pill("Pending", "warn")}<h2 class="big">Խաչատրյան 123 · {PLACE}</h2>
          {kv([("Գումար", f"{amd(DISC)} · {PAY_USDC:.2f} mock-USDC"), ("Ընթացիկ հաշվեկշիռ", "120.00 mock-USDC")])}
          <ul class="steps"><li class="done">Ստորագրությունը ստացված է</li><li>Վճարի և տոմսի գրանցում</li><li>Email հղման ուղարկում</li></ul>
          <span class="btn block disabled">Մի փակեք պատուհանը…</span>""", "wide")}
        <div class="row2 even">{btn("Դիտել հաջող ավարտի օրինակը", "s15")}{btn("Դիտել Failed օրինակը", "s16")}</div></div>'''
    page("s14", "S14", "Գործարքը Pending է", body, active="s1", caption=(
        "Գումարը դեռ չի գանձվել. տոմսը կստեղծվի հաջող ավարտից հետո։ Կրկնակի գնումը և պատուհանի փակումը "
        "ժամանակավորապես անհասանելի են։ Հաշվեկշիռը և տոմսերը փոխվում են միայն Success-ի դեպքում։"))


def success():
    body = h1("Գնումը հաջողվեց", "Վճարը, բաշխումը և NFT տոմսը գրանցվել են մեկ գործարքով։") + f'''
      <div class="center col">{card(f"""{pill("Success", "pos")}<h2 class="big">Տոմսը ձերն է · TC-8R4F</h2>
          {kv([("Վճարված է", f"{amd(DISC)} · {PAY_USDC:.2f} mock-USDC"), ("Կազմակերպչին (անվանական − 15 %)", amd(12950)),
               ("Հարթակին", amd(1545)), ("Ձեր մնացորդը", f"{BAL_AFTER:.2f} mock-USDC"), ("NFT", "Metaplex Core · 8kVd…Qe2r"),
               ("QR էջի հղումն ուղարկված է", LILIT["email"])])}""", "wide")}
        <div class="row2 even">{btn("Իմ տոմսերը", "s4", "primary")}{btn("Ցույց տալ QR", "s5")}{btn("Email հղում", "s7")}</div></div>'''
    page("s15", "S15", "Գնումը հաջողվեց", body, active="s1", bal=BAL_AFTER, caption=(
        "Միևնույն գործարքը պահում է վճարը, բաժինների բաշխումը և NFT տոմսի mint-ը։ Զեղչը կրում է կազմակերպիչը, "
        "հարթակի 10 %-ը չի փոքրանում։ Հաջորդ քայլերը բացում են S4, S5 և S7։"))


def failed():
    body = h1("Գնումը չկատարվեց", "Յուրաքանչյուր քարտ ձախողման առանձին օրինակ է։ Բոլոր դեպքերում գումար չի գանձվում։") + '<div class="g3">' + "".join(
        card(f'''{pill("Failed", "neg")}<h3>{t}</h3><span class="m">Հաշվեկշիռ</span><b class="bal">{b}</b><p>{d}</p>{btn(bl, bh, "block")}''', "state")
        for t, b, d, bl, bh in (
            ("Անբավարար հաշվեկշիռ", "20.00 mock-USDC", "Պետք է 37.18, կա 20.00։ Ավելացրեք փորձնական միավորներ Faucet-ով և կրկնեք։", "Faucet +50 և կրկին", "s3"),
            ("Ստորագրությունը մերժվեց", "120.00 mock-USDC", "Հարցումը մերժվել է Phantom-ում։ Գումարը չի գանձվել, տոմս չի ստեղծվել։", "Նոր ստորագրում", "s13"),
            ("Լիմիտը գերազանցված է", "120.00 mock-USDC", "Մեկ օգտատիրոջը՝ առավելագույնը 4 տոմս այս միջոցառման համար։", "Իմ տոմսերը", "s4"))) + "</div>"
    page("s16", "S16", "Գնումը չկատարվեց", body, active="s1", caption=(
        "Պատճառները տարբեր են. անբավարար գումարի դեպքում հասանելի է Faucet-ը, մերժման դեպքում՝ նոր ստորագրումը, "
        "լիմիտի դեպքում՝ առկա տոմսերի դիտումը։ Այս սիմուլյացիայում վճար չի գանձվում։"))


# ---------------------------------------------------------------- S19–S21
def invalid_link():
    body = f'''<div class="mailshell"><div class="mailbar">{LOGO}<b>TicketChain</b><span class="m">ticketchain.am/#/t/tc-7q3m-a91f</span></div>
      {card(f"""<h2 class="big">Այս հղումն այլևս վավեր չէ</h2>
        <p>Տոմսը վերավաճառվել է երկրորդային շուկայում 20 000 ֏-ով, և նոր սեփականատերը ստացել է իր հղումը։ Ձեր 18 600 ֏-ը (93 %) կփոխանցվի դրամապանակին միջոցառման ավարտից հետո։</p>
        <div class="statebox bad"><b>Հին հղում</b><span>TC-7Q3M · VIP, 3 շարք, 12 տեղ · Խաչատրյան 123</span></div>
        <div class="row2">{btn("Դիտել այլ միջոցառումներ", "s1", "primary")}{btn("Երկրորդային շուկա", "s6")}</div>""", "narrow")}</div>'''
    page("s19", "S19", "Անվավեր email հղում", body, shell=False, caption=(
        "Արամի հին հղումը TC-7Q3M տոմսի համար դադարում է գործել, երբ տոմսն անցնում է Լիլիթին։ "
        "Վերավաճառքից 18 600 ֏-ը (93 %) նախկին սեփականատերը ստանում է միջոցառման ավարտից հետո, 1 400 ֏ Resale fee-ն մնում է հարթակին։"))


# ---------------------------------------------------------------- S22. цена перепродажи и замороженный QR
def resale_listing():
    form = card(f'''<h2>Վերավաճառել · TC-7Q3M</h2><b class="place">VIP, 3 շարք, 12 տեղ · Խաչատրյան 123</b>
      <div class="form"><label class="wide">Վերավաճառքի գին<span class="input n">20 000 ֏</span><small>Թույլատրելի է 3 000–27 000 ֏ (կազմակերպչի նվազագույն գին – վերջնական գին + 10 000 ֏)</small></label></div>
      {kv([("Նոր գնորդը կվճարի", amd(20000)), ("Resale fee 7 %, հարթակին", amd(-1400)), ("Կազմակերպչին", amd(0))])}
      <div class="total"><span>Դուք կստանաք (93 %)</span><b>{amd(18600)}</b></div>
      <p class="faint">Գումարը փոխանցվում է միջոցառման ավարտից հետո։ Վերավաճառքը փակվում է միջոցառման սկզբին։</p>
      <div class="row2">{btn("Դնել վաճառքի", "s6", "primary")}{btn("Չեղարկել", "s4")}</div>''')
    frozen = card(f'''<h2>QR տոմս · Listed</h2>
      <div class="statebox warn"><b>QR կոդը սառեցված է</b><span>Տոմսը վաճառքում է 20 000 ֏-ով։ Մինչև վաճառքից հանելը կոդը չի ցուցադրվում ո՛չ կայքում, ո՛չ email հղմամբ, ուստի հղումն ունեցողը չի կարող մուտք գործել։</span></div>
      {kv([("Տոմս", "TC-7Q3M · NFT 9wFz…hT4k"), ("Email հղում", "ticketchain.am/#/t/tc-7q3m-a91f"), ("Կարգավիճակ", pill("Listed", "warn"))])}
      <div class="row2">{btn("Հանել վաճառքից", "s4")}{btn("Վաճառվելուց հետո", "s19")}</div>''')
    body = f'<a class="back" href="#s4">← Իմ տոմսերը</a>' + h1(
        "Վերավաճառքի գին", "Արամը տոմսը դնում է վաճառքի. գինը սահմանափակված է, իսկ QR կոդը սառեցվում է։") + f'<div class="g2">{form}{frozen}</div>'
    page("s22", "S22", "Վերավաճառքի գին, սառեցված QR", body, active="s4", wal="lilit", caption=(
        "Գինը, որը դուրս է միջակայքից, չի ընդունվում։ Հաստատելուց հետո տոմսը դառնում է Listed և հայտնվում է շուկայում (S6). "
        "նույն պահից QR էջը (S5) և email հղումը (S7) ցույց են տալիս սառեցված վիճակը։ Վաճառքից հանելիս կոդը կրկին հասանելի է։"))


def mobile():
    phone = lambda inner: f'<div class="phone"><div class="pbar"><span>Մենյու</span><b>{LILIT["addr"]}<small>{BAL_AFTER:.2f} mock-USDC</small></b></div>{inner}</div>'
    body = h1("Բջջային տեսք", "Միջոցառման ընտրությունը և QR տոմսը 390 px լայնության օրինակներով։") + f'''
      <div class="phones">{phone(f"""<h2 class="big">Խաչատրյան 123</h2><span class="m">28 նոյ, 19:00 · Արամ Խաչատրյան համերգասրահ</span>
          {hall_svg()}<b class="place">{PLACE}</b><div class="total"><span>Ընդամենը</span><b>{amd(PRICE)}</b></div>{btn("Գնել", "s3", "primary block")}""")}
        {phone(f"""<h2 class="big">QR տոմս</h2>{qr_block()}<b class="place">{PLACE}</b>{pill("Active", "pos")}{btn("Բացել QR էջը", "s5", "primary block")}""")}</div>'''
    page("s20", "S20", "Բջջային տեսք", body, active="s1", bal=BAL_AFTER, caption=(
        "390 px լայնության համար նավիգացիան բացվում է «Մենյու» կոճակով, քարտերը դասավորվում են մեկ սյունակով, "
        "իսկ հիմնական կոճակները ունեն առնվազն 44 px բարձրություն։ Մուտքի մոտ QR-ը ցույց է տրվում հենց հեռախոսից։"))


def empty():
    body = h1("Դատարկ ցանկ և փակ վաճառք", "Երկու տարբերակներ նույն դասավորության մեջ։") + f'''
      <div class="g2 tall">{card(f"""<h2>Իմ տոմսերը</h2><b class="huge">0 տոմս</b>
          <p>Դեռ տոմս չունեք։ Ընտրեք միջոցառում կատալոգից։ Google մուտքով ստեղծված դրամապանակի հաշվեկշիռը 0.00 mock-USDC է։</p>
          {btn("Բացել կատալոգը", "s1", "primary block")}{btn("Faucet +50", "s12", "block")}""", "state")}
        {card(f"""<h2>Գյումրու ձմեռային երեկո</h2>{pill("KYC սպասում է", "warn")}
          {kv([("Կազմակերպիչ", "Գյումրի Փրոդաքշն"), ("Ամսաթիվ", "30 նոյեմբերի, 18:00"), ("Ընդհանուր մուտք", "400 տոմս · 3 000 ֏")])}
          <p class="m">Գյումրեցի դերասանների համերգային ներկայացում։ Վաճառքը կսկսվի կազմակերպչի KYC-ն հաստատելուց հետո։</p>
          <span class="btn block disabled">Վաճառքը կսկսվի KYC-ից հետո</span>{btn("KYC հայտը Admin-ի մոտ", "s11", "block")}""", "state")}</div>'''
    page("s21", "S21", "Դատարկ ցանկ և փակ վաճառք", body, active="s4", wal="aram", caption=(
        "Դատարկ տոմսերի ցանկը տանում է կատալոգ։ Չհաստատված կազմակերպչի միջոցառումը երևում է կատալոգում, բայց "
        "«Գնել» կոճակն անջատված է, մինչև Platform Admin-ը չհաստատի KYC հայտը (S11)։"))


# ---------------------------------------------------------------- стили
LIGHT = """--ground:#fbf7f8;--surface:#fff;--raised:#f5eef1;--border:#ede4e8;--rule:#f4eef1;--control:#d8cdd2;
--text:#111827;--muted:#5f6672;--faint:#7a7a7a;--accent:#b8336a;--soft:#fdf2f7;--track:#f8dbe8;--accent-ink:#6b1d3e;
--primary:#1f2023;--on-primary:#fff;--pos-bg:#dcfce7;--pos:#14532d;--neg-bg:#ffedea;--neg:#831c1e;--warn-bg:#fff4e0;--warn:#92400e;
--seat-free:#f8dbe8;--seat-taken:#ece6e9;--paper:#ffffff;--paper-ink:#555;--dim:rgba(30,20,25,.10);"""
DARK = """--ground:#000;--surface:#111;--raised:#2a2a2a;--border:#232323;--rule:#1d1d1d;--control:#444;
--text:#fff;--muted:#b4b4b4;--faint:#949494;--accent:#c6f24e;--soft:#222a10;--track:#2a2f1c;--accent-ink:#c6f24e;
--primary:#fff;--on-primary:#000;--pos-bg:#222a10;--pos:#c6f24e;--neg-bg:#2c1a20;--neg:#e5566f;--warn-bg:#2b2414;--warn:#e5a93b;
--seat-free:#3a3a3a;--seat-taken:#161616;--paper:#0a0a0a;--paper-ink:#aaa;--dim:rgba(255,255,255,.04);"""

CSS = """
@page{size:297mm 210mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
:root{%s}
html,body{background:var(--paper);color:var(--text);font:11.5px/1.4 "Noto Sans","Noto Sans Armenian","DejaVu Sans",sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
a{color:inherit;text-decoration:none}
.page{width:297mm;height:210mm;padding:18px 26px 0;position:relative;overflow:hidden;page-break-after:always;break-after:page;display:flex;flex-direction:column}
.ptitle{display:flex;justify-content:space-between;align-items:baseline;height:30px}
.ptitle b{font-size:15px}.ptitle b span{margin-right:10px}.ptitle>span{color:var(--paper-ink);font-size:10px}
.frame{flex:none;height:648px;border:1px solid var(--border);border-radius:10px;background:var(--ground);display:flex;flex-direction:column;overflow:hidden}
.caption{color:var(--paper-ink);font-size:10.5px;margin-top:10px;line-height:1.5;max-width:1000px}
.pnum{position:absolute;right:26px;bottom:12px;color:var(--paper-ink);font-size:10px}
.app-head{height:58px;display:flex;align-items:center;gap:16px;padding:0 22px;border-bottom:1px solid var(--border);flex:none}
.brand{display:flex;align-items:center;gap:10px}.brand b{display:block;font-size:14px}.brand span{color:var(--muted);font-size:10px}
.mark{width:28px;height:28px}.mk{fill:var(--accent)}.mk-cut{stroke:var(--ground);fill:none}
.roles{margin-left:auto;display:flex;gap:2px;background:var(--raised);border-radius:7px;padding:3px}
.rtab{padding:4px 10px;border-radius:5px;color:var(--muted);font-size:10.5px}.rtab.on{background:var(--surface);color:var(--text);font-weight:600;box-shadow:0 0 0 1px var(--border)}
.wallet{display:flex;align-items:center;gap:8px;min-width:190px;justify-content:flex-end}
.addr{text-align:right}.addr b{display:block;font-size:12px}.addr span{color:var(--muted);font-size:10px}
.body{flex:1;display:flex;min-height:0;position:relative}
.body.dim .content{background:var(--dim)}.body.dim .side{opacity:.55}
.side{width:178px;flex:none;padding:16px 12px;display:flex;flex-direction:column;gap:3px}
.glabel{color:var(--faint);font-size:10px;margin:0 8px 6px;text-transform:none}.glabel.small{margin-bottom:8px}
.nav{padding:8px 10px;border-radius:6px;color:var(--muted)}.nav.on{background:var(--soft);color:var(--accent-ink);font-weight:600}
.grow{flex:1}
.content{flex:1;padding:16px 24px 16px 14px;min-width:0;display:flex;flex-direction:column;gap:10px;overflow:hidden}
.body.bare .content{padding:20px 40px}
.h1 h1{font-size:21px;line-height:1.2}.h1 p{color:var(--muted);font-size:11px;margin-top:3px}
.h1row{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.back{color:var(--muted);font-size:10.5px;margin-bottom:-6px}
.card{background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:12px 14px;min-width:0}
.card.flush{padding:10px 14px 4px}
.card h2{font-size:12.5px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.card h2 small{color:var(--muted);font-weight:400;font-size:10px}
.card h3{font-size:15px;margin:10px 0 8px}
.stack{display:flex;flex-direction:column;gap:10px;min-width:0}
.btn{display:inline-flex;align-items:center;justify-content:center;height:30px;padding:0 14px;border:1px solid var(--control);border-radius:6px;background:var(--surface);font-size:11px;white-space:nowrap;color:var(--text)}
.btn.primary{background:var(--primary);border-color:var(--primary);color:var(--on-primary);font-weight:600}
.btn.ghost{background:transparent}.btn.sm{height:26px;padding:0 10px;font-size:10.5px}
.btn.block{display:flex;width:100%%;margin-top:8px}
.btn.disabled{background:var(--raised);border-color:var(--raised);color:var(--faint)}
.row2{display:flex;gap:8px;align-items:center}.row2.wrap{flex-wrap:wrap;margin-top:10px}.row2.even>*{flex:1}
.pill{align-self:flex-start;display:inline-block;padding:2px 9px;border-radius:5px;font-size:10px;background:var(--raised);color:var(--muted);white-space:nowrap}
.pill.pos{background:var(--pos-bg);color:var(--pos)}.pill.neg{background:var(--neg-bg);color:var(--neg)}.pill.warn{background:var(--warn-bg);color:var(--warn)}
.m{color:var(--muted)}.faint{color:var(--faint);font-size:10px;margin-top:8px}.n{text-align:right}.mono{font-family:"DejaVu Sans Mono",monospace;font-size:10px}
.link{color:var(--accent);text-decoration:underline}
.kv>div{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px solid var(--rule)}
.kv>div:last-child{border-bottom:0}.kv span{color:var(--muted)}.kv b{text-align:right;font-weight:600}
.kv.faint>div{border:0;padding:2px 0}.kv.faint b,.kv.faint span{color:var(--faint);font-weight:400}
.total{display:flex;justify-content:space-between;padding:8px 0 2px;border-top:1px solid var(--border);margin-top:4px;font-size:13px}
.lrow{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--rule)}.lrow:last-child{border-bottom:0}
.lrow>span:first-child{flex:1}.lrow .fx{flex:1;display:flex;flex-direction:column}.lrow small,.fx small{color:var(--faint);font-size:9.5px}
.scode{color:var(--accent);font-weight:600}
/* structure */
.shead{display:grid;grid-template-columns:300px 1fr;color:var(--muted);font-size:10px;margin-top:4px}
.srow{display:grid;grid-template-columns:300px 1fr;padding:9px 0;border-bottom:1px solid var(--border)}
.srow h3{font-size:13px}.srow p{color:var(--muted);font-size:10.5px;max-width:260px}
.slinks{display:grid;grid-template-columns:1fr 1fr;gap:4px 20px;align-content:start}
.slinks a,.tile{display:flex;gap:12px;align-items:center}.slinks i,.tile i{font-style:normal;color:var(--accent);width:28px}
.common{margin-top:6px}.common h3{font-size:13px;margin-bottom:4px}.common p{color:var(--muted)}
/* map */
.mapgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}.mapgrid h3{font-size:12.5px;margin-bottom:8px}
.tile{background:var(--surface);border:1px solid var(--border);border-radius:7px;padding:9px 12px;margin-bottom:7px}
.mapfoot{display:flex;align-items:center;gap:22px;margin-top:auto}.mapfoot .big{font-size:18px;flex:1}.acc{color:var(--accent);font-size:13px}
/* catalog */
.filters{display:flex;gap:6px;align-items:center}.sp{flex:1}
.chip{padding:4px 11px;border:1px solid var(--control);border-radius:6px;font-size:10.5px;color:var(--muted)}.chip.on{background:var(--soft);border-color:var(--track);color:var(--accent-ink);font-weight:600}
.g-cat{display:grid;grid-template-columns:1fr 250px;gap:12px;min-height:0}
.erow{display:grid;grid-template-columns:38px 1fr 150px 90px;gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid var(--rule)}
.erow:last-child{border:0}.erow b{display:block}.erow span{color:var(--muted);font-size:10px}
.dtile{width:38px;height:40px;border-radius:6px;background:var(--soft);display:flex;flex-direction:column;align-items:center;justify-content:center}
.dtile b{font-size:14px;line-height:1;color:var(--accent-ink)}.dtile span{font-size:9px;color:var(--accent)}
.fl{display:flex;justify-content:space-between;font-size:9.5px;color:var(--muted);margin-bottom:3px}
.fill{height:5px;border-radius:3px;background:var(--track);overflow:hidden;margin-top:4px}.fill i{display:block;height:100%%;background:var(--accent)}
.pfrom{text-align:right}.pfrom b{font-size:12px}
/* event */
.g-ev{display:grid;grid-template-columns:1fr 300px;gap:12px;min-height:0}
.hall{width:100%%;height:auto;max-height:350px}.hall text{font-size:13px;fill:var(--muted)}.stage{fill:var(--raised)}
.seat{fill:var(--seat-free)}.seat.taken{fill:var(--seat-taken)}.seat.sel{fill:var(--accent)}
.legend{display:flex;gap:16px;color:var(--muted);font-size:10px;margin-top:6px}.legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.lf{background:var(--seat-free)}.lt{background:var(--seat-taken);outline:1px solid var(--control)}.ls{background:var(--accent)}
.place{display:block;font-size:13px;margin:2px 0 6px}
/* checkout dialog */
.center{flex:1;display:flex;align-items:center;justify-content:center;gap:22px}.center.col{flex-direction:column;gap:12px}
.card.dialog{width:430px;box-shadow:0 10px 30px rgba(0,0,0,.12);padding:16px 20px}.card.wide{width:620px;padding:18px 22px}
.dlg-head{display:flex;justify-content:space-between}.dlg-head h2{font-size:16px}.x{color:var(--muted);font-size:14px}
.choice{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}.choice.col{grid-template-columns:1fr;margin:14px 0}
.choice a{border:1px solid var(--control);border-radius:7px;padding:8px 10px}.choice a.on{border-color:var(--accent);background:var(--soft)}
.choice b{display:block}.choice small{color:var(--muted);font-size:9.5px}
.perk{display:flex;gap:8px;align-items:flex-start;font-size:10.5px;margin-bottom:8px}
.cb{flex:none;width:14px;height:14px;border:1px solid var(--accent);border-radius:3px;background:var(--accent);color:#fff;font-size:10px;line-height:13px;text-align:center}
.promo{display:flex;gap:8px;margin-bottom:6px}.promo .input{flex:1}
.input{display:flex;align-items:center;height:30px;padding:0 10px;border:1px solid var(--control);border-radius:6px;background:var(--surface);color:var(--muted);font-size:11px;font-weight:400}
.input.n{justify-content:flex-end}
/* phantom */
.phantom{width:300px;background:#1c1c1e;color:#fff;border-radius:14px;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,.3)}
.phantom header{display:flex;gap:8px;align-items:center;padding:12px 14px;border-bottom:1px solid #2c2c2e}.phantom header span:last-child{margin-left:auto;color:#a1a1a6;font-size:10px}
.phlogo{width:20px;height:20px;border-radius:6px;background:#ab9ff2}
.pbody{padding:14px}.site{display:flex;justify-content:space-between;color:#a1a1a6;font-size:10px}
.amt{font-size:22px;font-weight:700;margin:14px 0}.kv.ph span{color:#a1a1a6}.kv.ph>div{border-color:#2c2c2e}
.pacts{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 14px}
.pacts a{height:34px;border-radius:17px;display:flex;align-items:center;justify-content:center;font-weight:600}
.p-rej{background:#2c2c2e}.p-ok{background:#ab9ff2;color:#1c1c1e}
/* tickets */
.trow{display:grid;grid-template-columns:38px 1fr 64px 250px;gap:12px;align-items:center;padding:7px 0;border-bottom:1px solid var(--rule)}
.trow:last-child{border:0}.trow b,.trow span,.trow small{display:block}.trow span{color:var(--muted);font-size:10px}.trow small{color:var(--faint);font-size:9.5px}
.trow.burned{opacity:.6}.acts{display:flex;gap:6px;justify-content:flex-end;align-items:center}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:12px}.g2.tall{flex:1}.g2.tall .card{display:flex;flex-direction:column}
.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;flex:1}
.souv{display:flex;gap:12px;align-items:center}.souv b,.souv span,.souv small{display:block}
.medal{width:54px;height:54px;border-radius:50%%;background:var(--soft);border:2px solid var(--track);display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:700;color:var(--accent-ink)}
.medal small{font-size:8px;font-weight:400}
/* qr */
.g-qr{display:grid;grid-template-columns:330px 1fr;gap:12px;min-height:0}
.qrpanel{display:flex;align-items:center;justify-content:center}
.qrcard{display:flex;flex-direction:column;align-items:center;gap:14px}
.qrcard .qr{border-radius:8px;padding:6px;background:#fff;border:1px solid var(--border);width:200px;height:200px}
.countdown{display:flex;align-items:center;gap:8px;color:var(--muted);font-size:10.5px}.countdown svg{width:24px;height:24px;transform:rotate(-90deg)}
.ring0{fill:none;stroke:var(--raised);stroke-width:3}.ring1{fill:none;stroke:var(--accent);stroke-width:3}
.kv.dl>div{padding:4px 0}
.mailshell{max-width:780px;margin:0 auto;width:100%%;display:flex;flex-direction:column;gap:12px}
.mailbar{display:flex;gap:10px;align-items:center}.mailbar .m{margin-left:auto;font-size:10px}
.g-mail{display:grid;grid-template-columns:300px 1fr;gap:12px}
.card.narrow{padding:22px 26px}.card.narrow p{margin:10px 0}
/* market */
table{width:100%%;border-collapse:collapse}th{color:var(--muted);font-weight:400;font-size:10px;text-align:left;padding:4px 6px 6px;border-bottom:1px solid var(--border)}
td{padding:6px;border-bottom:1px solid var(--rule);vertical-align:middle}tr:last-child td{border:0}td small{display:block;color:var(--faint);font-size:9.5px}
th.n,td.n{text-align:right}
/* organizer/admin */
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.kpi{background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:10px 12px}
.kpi span{color:var(--muted);font-size:10px}.kpi b{display:block;font-size:17px;margin:2px 0}.kpi b small{font-size:11px;color:var(--muted);font-weight:400;margin-left:4px}.kpi>small{color:var(--faint);font-size:9.5px}
.g-org{display:grid;grid-template-columns:1.6fr 1fr;gap:10px}
.chart{width:100%%;height:120px}.bar{fill:var(--track)}.bar.hi{fill:var(--accent)}.chart text{font-size:9px;fill:var(--muted)}.chart text.val{fill:var(--text);font-weight:600}
.grid{stroke:var(--rule)}
.zfill{margin-bottom:9px}.zfill .fl span:first-child{color:var(--text)}
.g-adm{display:grid;grid-template-columns:1.5fr 1fr;gap:10px;min-height:0}
.stamp{color:var(--faint);font-size:10px}
/* new */
.g-new{display:grid;grid-template-columns:1fr 280px;gap:12px}
.form{display:grid;grid-template-columns:1fr 1fr;gap:8px 14px}.form label{display:flex;flex-direction:column;gap:3px;color:var(--muted);font-size:10px}
.form .wide{grid-column:1/-1}.form small{color:var(--faint);font-size:9.5px}
.seg{display:flex;background:var(--raised);border-radius:6px;padding:3px;gap:2px}.seg i{flex:1;font-style:normal;text-align:center;padding:4px;border-radius:4px;color:var(--muted)}
.seg i.on{background:var(--surface);color:var(--text);font-weight:600;box-shadow:0 0 0 1px var(--border)}
.zedit{display:grid;grid-template-columns:1.3fr .6fr 1fr .9fr 1fr;gap:8px;align-items:center;margin-bottom:5px}.zedit.head{color:var(--faint);font-size:9.5px}
.notice{background:var(--pos-bg);color:var(--pos);border-radius:8px;padding:10px 12px;font-size:10.5px}
/* scanner */
.g-scan{display:grid;grid-template-columns:1fr 300px;gap:12px;min-height:0}
.viewfinder{height:330px;border-radius:10px;background:#0b0b0c;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden}
.viewfinder .qr{border-radius:6px}
.frame-c{position:absolute;width:200px;height:200px;border:3px solid rgba(255,255,255,.75);border-radius:16px}
.hint{position:absolute;bottom:12px;color:#bbb;font-size:10.5px}
.verdict{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-align:center}
.verdict.ok{background:rgba(36,123,80,.94);color:#fff}.verdict h2{font-size:26px}.verdict .who{font-size:15px;font-weight:600}
.bignum{font-size:24px}
.card.state{display:flex;flex-direction:column}.card.state p{margin:10px 0;flex:1}.card.state .btn{margin-top:auto}
.bal{font-size:14px}.big{font-size:16px}.huge{font-size:30px;margin:8px 0}
.steps{list-style:none;margin:10px 0}.steps li{padding:4px 0 4px 20px;position:relative;color:var(--muted)}
.steps li::before{content:"";position:absolute;left:2px;top:8px;width:9px;height:9px;border-radius:50%%;border:1.5px solid var(--control)}
.steps li.done{color:var(--text)}.steps li.done::before{background:var(--accent);border-color:var(--accent)}
h2.big{font-size:17px;margin:10px 0 8px}
.statebox{border-radius:8px;padding:10px 12px;margin-bottom:12px}.statebox.bad{background:var(--neg-bg);color:var(--neg)}.statebox.warn{background:var(--warn-bg);color:var(--warn)}.nw{white-space:nowrap}.statebox b,.statebox span{display:block}
/* mobile */
.phones{display:flex;gap:46px;justify-content:center;flex:1}
.phone{width:260px;border:1px solid var(--control);border-radius:22px;background:var(--surface);padding:12px 16px;display:flex;flex-direction:column;gap:6px;overflow:hidden}
.pbar{display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:8px;border-bottom:1px solid var(--rule);font-size:10.5px}
.pbar b{text-align:right;font-size:10.5px}.pbar small{display:block;color:var(--muted);font-weight:400;font-size:9px}
.phone .hall{max-height:150px}.phone .qrcard .qr{width:150px;height:150px}.phone .btn.block{margin-top:auto;height:40px}
"""


def build():
    structure(); screen_map(); catalog(); event(); checkout(); tickets(); qr(); market(); mail_page()
    organizer(); new_event(); scanner(); admin(); login(); phantom(); pending(); success(); failed()
    # S17/S18 логически принадлежат сканеру, но идут по номерам
    denied(); invalid_link(); mobile(); empty(); resale_listing()
    order = ["map", "s0"] + [f"s{i}" for i in range(1, 23)]
    by_id = {p.split('id="')[1].split('"')[0]: p for p in PAGES}
    missing = set(order) - set(by_id)
    assert not missing, missing
    # перенумеровать страницы в порядке S-кодов
    pages = []
    for n, pid in enumerate(order, 1):
        p = by_id[pid]
        head, _, tail = p.rpartition('<div class="pnum">')
        pages.append(f'{head}<div class="pnum">{n}</div>\n</section>')
    # все ссылки ведут на существующие страницы
    import re
    for h in set(re.findall(r'href="#([\w-]+)"', "".join(pages))):
        assert h in by_id, f"битая ссылка #{h}"
    css = CSS % (LIGHT if THEME == "light" else DARK)
    doc = f'<!doctype html><html lang="hy"><head><meta charset="utf-8"><title>TicketChain · էկրանների քարտեզ</title><style>{css}</style></head><body>{"".join(pages)}</body></html>'
    suffix = "" if THEME == "light" else "_dark"
    html_path = os.path.join(HERE, f"TicketChain_screens{suffix}.html")
    pdf_path = os.path.join(ROOT, f"TicketChain_screens{suffix}.pdf")
    with open(html_path, "w", encoding="utf-8") as f:
        f.write(doc)
    subprocess.run(["google-chrome", "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                    f"--print-to-pdf={pdf_path}", "file://" + html_path], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(pdf_path, len(pages), "pages")


if __name__ == "__main__":
    build()
