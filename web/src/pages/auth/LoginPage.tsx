import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import type { Profile, User } from "@/store/types";
import { hasGoogleClientId, renderGoogleButton } from "@/auth/google";
import AuthDialog from "@/auth/AuthDialog";
import WalletPicker from "@/auth/WalletPicker";
const roles = {
  participant: "Մասնակից",
  organizer: "Կազմակերպիչ",
  controller: "Հսկիչ",
  admin: "Platform Admin",
};
export default function LoginPage() {
  const { data: accounts, error: accountsError } = useQuery(() =>
    store.listDemoAccounts(),
  );
  const { data: user } = useSession();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<"google" | "wallet" | null>(null);
  const googleButton = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const done = (u: User) => {
    const from = location.state?.from;
    const destination =
      typeof from === "string" &&
      from.startsWith("/") &&
      !from.startsWith("//") &&
      from !== "/login"
        ? from
        : u.roles.includes("admin")
          ? "/admin"
          : u.roles.includes("organizer")
            ? "/organizer"
            : u.roles.includes("controller")
              ? "/gate"
              : "/profile";
    navigate(destination, { replace: true });
  };
  const login = async (action: () => Promise<User>) => {
    setBusy(true);
    setError("");
    try {
      done(await action());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Մուտքը չհաջողվեց");
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (hasGoogleClientId && googleButton.current) {
      void renderGoogleButton(
        googleButton.current,
        (p: Profile) => {
          void login(() => store.signInWithGoogle(p));
        },
        (e) => setError(e.message),
      ).catch((e: Error) => setError(e.message));
    }
  }, []);
  return (
    <div className="panel-stack">
      <div className="title-row">
        <div>
          <h1>Մուտք</h1>
          <p className="sub">
            Մուտք գործեք՝ տոմսերը և դրամապանակը կառավարելու համար։
          </p>
        </div>
      </div>
      {user && (
        <p>
          Դուք մուտք եք գործել որպես {user.name}։{" "}
          <Link to="/profile">Բացել պրոֆիլը</Link>
        </p>
      )}
      <section className="panel">
        <h2>Մուտքի եղանակ</h2>
        <div className="login-choice">
          {hasGoogleClientId ? (
            <div ref={googleButton} aria-label="Մուտք Google-ով" />
          ) : (
            <button disabled={busy} onClick={() => setModal("google")}>
              <b>Մուտք Google-ով</b>
              <small>Ներդրված դրամապանակ</small>
            </button>
          )}
          <button disabled={busy} onClick={() => setModal("wallet")}>
            <b>Միացնել դրամապանակ</b>
            <small>Phantom / MetaMask · Solana</small>
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {busy && <p role="status">Մուտք է կատարվում…</p>}
      </section>
      <section className="panel">
        <h2>Դեմո հաշիվներ</h2>
        <p className="sub">Փորձարկեք հարթակը տարբեր դերերով։</p>
        {accountsError && <p role="alert">{accountsError.message}</p>}
        <div className="rows">
          {accounts?.map((u) => (
            <div className="row" key={u.id} style={{ flexWrap: "wrap" }}>
              <span
                style={{
                  flex: "1 1 200px",
                  minWidth: 0,
                  overflowWrap: "anywhere",
                }}
              >
                <b>{u.name}</b>
                <span className="sub">
                  {u.email} · {u.roles.map((r) => roles[r]).join(", ")}
                </span>
              </span>
              <button
                className="btn"
                disabled={busy}
                onClick={() => {
                  void login(() => store.signInAsDemo(u.id));
                }}
              >
                Մուտք՝ {u.name}
              </button>
            </div>
          ))}
        </div>
      </section>
      {modal === "wallet" && (
        <WalletPicker
          close={() => setModal(null)}
          onConnect={async (address, name) => {
            done(await store.signInWithWallet(address, name));
          }}
        />
      )}
      {modal === "google" && (
        <AuthDialog title="Մուտք Google-ով" close={() => setModal(null)}>
          <p className="sub">Դեմո մուտք․ մուտքագրեք ձեր էլ․ հասցեն և անունը։</p>
          <form
            className="form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              void login(() =>
                store.signInWithGoogle({
                  email: String(form.get("email")).trim(),
                  name: String(form.get("name")).trim(),
                }),
              );
            }}
          >
            <div className="field wide">
              <label htmlFor="login-email">Էլ․ հասցե</label>
              <input
                autoFocus
                className="input"
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </div>
            <div className="field wide">
              <label htmlFor="login-name">Անուն Ազգանուն</label>
              <input
                className="input"
                id="login-name"
                name="name"
                autoComplete="name"
                required
                pattern=".*\S.*"
              />
            </div>
            {error && (
              <p className="wide" role="alert">
                {error}
              </p>
            )}
            <button className="btn primary wide" disabled={busy}>
              Մուտք գործել
            </button>
          </form>
        </AuthDialog>
      )}
    </div>
  );
}
