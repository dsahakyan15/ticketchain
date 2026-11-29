import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import type { User } from "@/store/types";
import { hasGoogleClientId, renderGoogleButton } from "@/auth/google";
import {
  clearDestination,
  destination,
  rememberDestination,
} from "@/auth/flow";
import AuthDialog from "@/auth/AuthDialog";
import WalletPicker from "@/auth/WalletPicker";
import {
  Button,
  Field,
  Input,
  List,
  ListRow,
  PageHeader,
  Skeleton,
  EmptyState,
  useToast,
} from "@/components/ui";
import "./auth.css";
const roles = {
  participant: "Մասնակից",
  organizer: "Կազմակերպիչ",
  controller: "Հսկիչ",
  admin: "Platform Admin",
};
export default function LoginPage() {
  const accounts = useQuery(() => store.listDemoAccounts()),
    { data: user } = useSession();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [demo, setDemo] = useState(false),
    [modal, setModal] = useState<"google" | "wallet" | null>(null);
  const google = useRef<HTMLDivElement>(null),
    navigate = useNavigate(),
    location = useLocation(),
    toast = useToast();
  useEffect(() => {
    rememberDestination(location.state?.from);
  }, [location.state]);
  const done = (u: User) => {
    const to = destination(u, location.state?.from);
    toast({ message: "Մուտքը հաջողվեց։", tone: "positive" });
    if (u.needsOnboarding) {
      rememberDestination(to);
      navigate("/onboarding", { replace: true });
    } else {
      clearDestination();
      navigate(to, { replace: true });
    }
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
    if (modal === "google" && hasGoogleClientId && google.current)
      void renderGoogleButton(
        google.current,
        (p) => {
          void login(() => store.signInWithGoogle(p));
        },
        (e) => setError(e.message),
      ).catch((e) => setError(e.message));
  }, [modal]);
  return (
    <div className="auth-page auth-narrow">
      <PageHeader title="Մուտք" description="Ձեր տոմսերը՝ մեկ տեղում։" />
      {user ? (
        <div className="auth-form">
          <Button variant="primary" onClick={() => done(user)}>
            Շարունակել
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await store.signOut();
              } catch (e) {
                setError(e instanceof Error ? e.message : "Մուտքը չհաջողվեց");
              } finally {
                setBusy(false);
              }
            }}
          >
            Մուտք այլ հաշվով
          </Button>
        </div>
      ) : (
        <>
          <div className="auth-form">
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => {
                setError("");
                setModal("google");
              }}
            >
              Մուտք Google-ով
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => {
                setError("");
                setModal("wallet");
              }}
            >
              Միացնել դրամապանակ
            </Button>
          </div>
          <hr // taste-skill-ignore: ticket explicitly requires a divider between providers and demo
            style={{
              width: "100%",
              border: 0,
              borderTop: "1px solid var(--border)",
              margin: 0,
            }}
          />
          <section>
            <Button
              variant="ghost"
              aria-expanded={demo}
              onClick={() => setDemo(!demo)}
            >
              Դեմո մուտք {demo ? "−" : "+"}
            </Button>
            {demo && (
              <div className="ui-crossfade">
                {accounts.loading ? (
                  <div role="status" aria-label="Բեռնվում է">
                    <Skeleton height={160} />
                  </div>
                ) : accounts.error ? (
                  <>
                    <p role="alert">{accounts.error.message}</p>
                    <Button onClick={accounts.refresh}>Կրկին փորձել</Button>
                  </>
                ) : !accounts.data?.length ? (
                  <EmptyState title="Դեմո հաշիվներ չկան" />
                ) : (
                  <List>
                    {accounts.data.map((u) => (
                      <ListRow
                        key={u.id}
                        trailing={
                          <Button
                            variant="ghost"
                            disabled={busy}
                            onClick={() =>
                              void login(() => store.signInAsDemo(u.id))
                            }
                          >
                            Մուտք
                          </Button>
                        }
                      >
                        <b>{u.name}</b>
                        <span className="auth-meta">
                          {u.roles.map((r) => roles[r]).join(" · ")}
                        </span>
                      </ListRow>
                    ))}
                  </List>
                )}
              </div>
            )}
          </section>
        </>
      )}
      {error && !modal && (
        <p role="alert" className="auth-error">
          {error}
        </p>
      )}
      {modal === "wallet" && (
        <WalletPicker
          close={() => setModal(null)}
          onConnect={async (address, name) =>
            done(await store.signInWithWallet(address, name))
          }
        />
      )}
      {modal === "google" && (
        <AuthDialog
          title="Մուտք Google-ով"
          close={() => {
            if (!busy) setModal(null);
          }}
        >
          {hasGoogleClientId ? (
            <div ref={google} />
          ) : (
            <form
              className="auth-form"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void login(() =>
                  store.signInWithGoogle({
                    name: String(f.get("name")).trim(),
                    email: String(f.get("email")).trim(),
                  }),
                );
              }}
            >
              <span className="auth-meta">
                Դեմո մուտք · Google-ը միացված չէ
              </span>
              <Field label="Անուն Ազգանուն">
                <Input
                  name="name"
                  autoComplete="name"
                  required
                  pattern=".*\S.*"
                  autoFocus
                />
              </Field>
              <Field label="Էլ․ հասցե">
                <Input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </Field>
              <Button variant="primary" type="submit" loading={busy}>
                Մուտք գործել
              </Button>
            </form>
          )}
          {error && (
            <p role="alert" className="auth-error">
              {error}
            </p>
          )}
        </AuthDialog>
      )}
    </div>
  );
}
