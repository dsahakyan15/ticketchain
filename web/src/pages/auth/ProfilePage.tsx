import { useState } from "react";
import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import { usdcToAmd } from "@/domain/money";
import WalletPicker from "@/auth/WalletPicker";
import { disconnect } from "@/auth/wallet";
const statusText = {
  pending: "Սպասում է դիտարկման",
  approved: "Հաստատված է",
  rejected: "Մերժված է",
};
export default function ProfilePage() {
  const { data: user, error: sessionError } = useSession();
  const { data: applications, error: kycError } = useQuery(() =>
    store.listKycApplications(),
  );
  const [picker, setPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const act = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(success);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Գործողությունը չհաջողվեց");
    } finally {
      setBusy(false);
    }
  };
  if (!user)
    return (
      <p role={sessionError ? "alert" : "status"}>
        {sessionError?.message || "Բեռնվում է…"}
      </p>
    );
  const mine = applications
    ?.filter((a) => a.userId === user.id)
    .sort((a, b) => b.createdAt - a.createdAt);
  const pending = mine?.some((a) => a.status === "pending");
  const approved = user.roles.includes("organizer");
  return (
    <div className="panel-stack">
      <div className="title-row">
        <div>
          <h1>Պրոֆիլ</h1>
          <p className="sub">Հաշիվ, դրամապանակներ և KYC հայտ</p>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <section className="panel">
        <h2>Հաշվի տվյալներ</h2>
        <dl className="kv-list">
          <dt>Անուն</dt>
          <dd>{user.name}</dd>
          <dt>Էլ․ հասցե</dt>
          <dd style={{ overflowWrap: "anywhere" }}>
            {user.email || "Նշված չէ"}
          </dd>
          <dt>Մուտքի եղանակ</dt>
          <dd>
            {user.demo
              ? "Դեմո հաշիվ"
              : user.email
                ? "Google"
                : "Solana դրամապանակ"}
          </dd>
        </dl>
      </section>
      <section className="panel">
        <h2>Դրամապանակներ</h2>
        <div className="rows">
          {user.wallets.map((w) => (
            <div className="row" key={w.address} style={{ flexWrap: "wrap" }}>
              <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                <b>{w.embedded ? "Ներդրված դրամապանակ" : w.name}</b>
                <span className="sub" style={{ overflowWrap: "anywhere" }}>
                  {w.address}
                </span>
              </div>
              {!w.embedded && (
                <>
                  <button
                    className="btn"
                    disabled={busy}
                    onClick={() => setPicker(true)}
                  >
                    Միացնել
                  </button>
                  <button
                    className="btn"
                    disabled={busy || user.wallets.length === 1}
                    onClick={() => {
                      void act(async () => {
                        await store.unlinkWallet(w.address);
                        await disconnect(w.address);
                      }, "Դրամապանակն անջատված է");
                    }}
                  >
                    Անջատել կապը
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
        <button className="btn" disabled={busy} onClick={() => setPicker(true)}>
          Կապել արտաքին դրամապանակ
        </button>
        <p className="sub">
          Վերջին դրամապանակի կամ տոմսին կապված հասցեի կապը չի կարող հեռացվել։
        </p>
      </section>
      <section className="panel">
        <h2>Մնացորդ</h2>
        <dl className="kv-list">
          <dt>Հասանելի է</dt>
          <dd>
            {user.balance.toFixed(2)} mock-USDC ·{" "}
            {usdcToAmd(user.balance).toLocaleString("hy-AM")} ֏
          </dd>
          <dt>Սպասում է վճարման</dt>
          <dd>
            {user.pendingPayout.toFixed(2)} mock-USDC ·{" "}
            {usdcToAmd(user.pendingPayout).toLocaleString("hy-AM")} ֏
          </dd>
        </dl>
        <div className="rows">
          {user.pendingPayouts?.map((p) => (
            <div className="row" key={p.eventId} style={{ flexWrap: "wrap" }}>
              <Link to={"/events/" + encodeURIComponent(p.eventId)}>
                {p.eventTitle}
              </Link>
              <span>
                {p.usdc.toFixed(2)} mock-USDC ·{" "}
                {usdcToAmd(p.usdc).toLocaleString("hy-AM")} ֏
              </span>
            </div>
          ))}
        </div>
        <p className="sub">
          Պահված վճարումները հասանելի կդառնան միջոցառման ավարտից հետո։
        </p>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            const amount = Number(new FormData(e.currentTarget).get("amount"));
            void act(() => store.topUp(amount), "Մնացորդը համալրված է");
          }}
        >
          <div className="field">
            <label htmlFor="top-up">Համալրում՝ mock-USDC</label>
            <input
              className="input"
              id="top-up"
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              defaultValue="50"
              required
            />
          </div>
          <button
            className="btn primary"
            disabled={busy}
            style={{ alignSelf: "end" }}
          >
            Համալրել
          </button>
        </form>
        <p className="sub">Փորձնական միջոցներ · 1 mock-USDC = 390 ֏</p>
      </section>
      <section className="panel">
        <h2>KYC հայտ</h2>
        {kycError && <p role="alert">{kycError.message}</p>}
        {mine?.map((a) => (
          <div className="row" key={a.id}>
            <div>
              <b>
                {a.organization} · {statusText[a.status]}
              </b>
              <span className="sub" style={{ display: "block" }}>
                ՀՎՀՀ {a.taxId} ·{" "}
                {new Date(a.createdAt).toLocaleDateString("hy-AM")}
              </span>
              {a.note && <p>{a.note}</p>}
            </div>
          </div>
        ))}
        {approved ? (
          <p>Ձեզ տրամադրված է Կազմակերպիչ դերը։</p>
        ) : pending ? (
          <p>Ձեր KYC հայտը դիտարկում է Platform Admin-ը։</p>
        ) : (
          <form
            className="form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void act(
                () =>
                  store.submitKyc({
                    organization: String(f.get("organization")).trim(),
                    taxId: String(f.get("taxId")).trim(),
                    contact: String(f.get("contact")).trim(),
                    description: String(f.get("description")).trim(),
                  }),
                "KYC հայտը ներկայացված է",
              );
            }}
          >
            <p className="wide sub">
              Կազմակերպիչ դերը ստանալու համար ներկայացրեք կազմակերպության
              տվյալները։
            </p>
            <div className="field">
              <label htmlFor="kyc-org">Կազմակերպության անուն</label>
              <input
                className="input"
                id="kyc-org"
                name="organization"
                required
                pattern=".*\S.*"
              />
            </div>
            <div className="field">
              <label htmlFor="kyc-tax">ՀՎՀՀ · 8 թվանշան</label>
              <input
                className="input"
                id="kyc-tax"
                name="taxId"
                inputMode="numeric"
                pattern="[0-9]{8}"
                maxLength={8}
                required
              />
            </div>
            <div className="field wide">
              <label htmlFor="kyc-contact">Կոնտակտային տվյալներ</label>
              <input
                className="input"
                id="kyc-contact"
                name="contact"
                defaultValue={user.email}
                required
                pattern=".*\S.*"
              />
            </div>
            <div className="field wide">
              <label htmlFor="kyc-description">
                Գործունեության նկարագրություն
              </label>
              <textarea
                className="input"
                id="kyc-description"
                name="description"
                rows={3}
                required
              />
            </div>
            <button
              className="btn primary wide"
              disabled={busy || !applications}
            >
              Ներկայացնել KYC հայտ
            </button>
          </form>
        )}
      </section>
      {picker && (
        <WalletPicker
          close={() => setPicker(false)}
          onConnect={async (address, name) => {
            if (!user.wallets.some((w) => w.address === address))
              await store.linkWallet(address, name);
            setNotice("Դրամապանակը միացված է");
          }}
        />
      )}
    </div>
  );
}
