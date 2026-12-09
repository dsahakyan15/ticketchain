import { ChevronDown, LogIn, Wallet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import type { User } from "@/store/types";
import { hasGoogleClientId, renderGoogleButton } from "@/features/auth/model/google";
import { connectVerifiedWallet, requestGoogleChallenge, signInWithCredential } from "@/features/auth/model/sharedIdentity";
import { isHosted } from "@/store/shared";
import {
  clearDestination,
  destination,
  rememberDestination,
} from "@/features/auth/model/flow";
import AuthDialog from "@/features/auth/ui/AuthDialog";
import WalletPicker from "@/features/auth/ui/WalletPicker";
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
} from "@/shared/ui";
import "@/shared/styles/workspaces.css";
import "./auth.css";
const roles = {
  participant: "Մասնակից",
  organizer: "Կազմակերպիչ",
  controller: "Հսկիչ",
  admin: "Ադմինիստրատոր",
};
export default function LoginPage() {
  const [hosted, setHosted] = useState<boolean>();
  const accounts = useQuery(() => hosted === false ? store.listDemoAccounts() : Promise.resolve([]), [hosted]);
  const { data: user } = useSession();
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
  useEffect(() => {
    let active = true;
    void isHosted().then(
      (remote) => { if (active) setHosted(remote); },
      () => { if (active) setError("Մուտքը հասանելի չէ։ Կրկին փորձեք։"); },
    );
    return () => { active = false; };
  }, []);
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
    if (modal !== "google" || !hasGoogleClientId || !google.current || hosted === undefined) return;
    const target = google.current;
    let active = true;
    void (async () => {
      const challenge = hosted ? await requestGoogleChallenge() : undefined;
      if (!active) return;
      await renderGoogleButton(
        target,
        (credential) => {
          if (active) void login(() => signInWithCredential(credential, challenge?.challengeId));
        },
        (failure) => { if (active) setError(failure.message); },
        challenge?.nonce,
      );
    })().catch((failure: Error) => {
      if (active) setError(failure.message);
    });
    return () => { active = false; };
  }, [hosted, modal]);
  return (
    <div className="auth-page auth-narrow auth-access auth-login">
      <PageHeader title="Մուտք" description="Ձեր տոմսերը՝ մեկ տեղում։" />
      {user ? (
        <div className="auth-form auth-session-actions">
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
          <div className="auth-form auth-providers">
            <Button
              variant="secondary"
              disabled={busy || hosted === undefined || (hosted && !hasGoogleClientId)}
              onClick={() => {
                setError("");
                setModal("google");
              }}
            >
              <LogIn size={21} aria-hidden="true" />
              Մուտք Google-ով
            </Button>
            <Button
              variant="secondary"
              disabled={busy || hosted === undefined}
              onClick={() => {
                setError("");
                setModal("wallet");
              }}
            >
              <Wallet size={21} aria-hidden="true" />
              Միացնել դրամապանակ
            </Button>
          </div>
          {hosted === false && <section className="auth-demo">
            <Button
              variant="ghost"
              aria-expanded={demo}
              onClick={() => setDemo(!demo)}
            >
              Դեմո մուտք{" "}
              <ChevronDown className="auth-demo-chevron" size={18} aria-hidden="true" />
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
          </section>}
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
            done(await connectVerifiedWallet("signInWithWallet", address, name))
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
          ) : hosted === false ? (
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
          ) : null}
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
