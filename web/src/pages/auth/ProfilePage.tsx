import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import { amdToUsdc, usdcToAmd } from "@/domain/money";
import { moneyVisibility } from "@/domain/moneyVisibility";
import WalletPicker from "@/auth/WalletPicker";
import { disconnect } from "@/auth/wallet";
import { connectVerifiedWallet } from "@/auth/sharedIdentity";
import {
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Field,
  Input,
  List,
  ListRow,
  PageHeader,
  Price,
  Select,
  Skeleton,
  StatusPill,
  useToast,
} from "@/components/ui";
import "./auth.css";
import "../tickets/account.css";
const statusText = {
  pending: "Սպասում է դիտարկման",
  approved: "Հաստատված է",
  rejected: "Մերժված է",
};
export default function ProfilePage() {
  const { data: user, error: sessionError } = useSession(),
    applications = useQuery(() => store.listKycApplications()),
    tickets = useQuery(() => store.myTickets());
  const [picker, setPicker] = useState(false),
    [kyc, setKyc] = useState(false),
    [unlink, setUnlink] = useState<string>(),
    [amount, setAmount] = useState("10000"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [kycActionError, setKycActionError] = useState(""),
    [errorScope, setErrorScope] = useState("balance");
  const toast = useToast();
  const act = async (
    action: () => Promise<unknown>,
    message: string,
    scope = "balance",
  ) => {
    setBusy(true);
    setErrorScope(scope);
    setError("");
    try {
      await action();
      toast({ message, tone: "positive" });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Գործողությունը չհաջողվեց";
      setError(msg);
      toast({ message: msg, tone: "negative" });
    } finally {
      setBusy(false);
    }
  };
  if (sessionError) return <p role="alert">{sessionError.message}</p>;
  if (!user)
    return (
      <div role="status" aria-label="Բեռնվում է">
        <Skeleton height={240} />
      </div>
    );
  const latest = applications.data
      ?.filter((a) => a.userId === user.id)
      .sort((a, b) => b.createdAt - a.createdAt)[0],
    approved = user.roles.includes("organizer"),
    pending = latest?.status === "pending";
  const active = user.activeWallet || user.wallets[0]?.address,
    money = moneyVisibility("participant");
  return (
    <div className="auth-page auth-profile">
      <PageHeader title="Պրոֆիլ" />
      <div className="account-profile-identity">
        <span className="account-profile-avatar" aria-hidden="true">
          {user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
        </span>
        <div>
          <strong>{user.name}</strong>
          <span>{user.email}</span>
        </div>
        <Link className="account-button" to="/tickets">
          Իմ տոմսերը <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <div className="auth-grid">
        <div className="auth-column">
          <section aria-labelledby="balance-title">
            <h2 id="balance-title">TicketChain հաշիվ</h2>
            <p className="auth-meta">
              Փորձնական մնացորդ։ Իրական գումար չի գանձվում։
            </p>
            {money.finalPrice && (
              <Price className="auth-metric" amount={usdcToAmd(user.balance)} />
            )}
            <form
              id="top-up"
              className="auth-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (
                  !Number.isSafeInteger(Number(amount)) ||
                  Number(amount) <= 0
                ) {
                  setErrorScope("balance");
                  setError("Մուտքագրեք դրական ամբողջ գումար։");
                  return;
                }
                void act(
                  () => store.topUp(amdToUsdc(Number(amount))),
                  "Մնացորդը համալրված է։",
                );
              }}
            >
              <div className="auth-actions">
                {[5000, 10000, 20000].map((n) => (
                  <Button
                    key={n}
                    variant="secondary"
                    aria-pressed={amount === String(n)}
                    disabled={busy}
                    onClick={() => setAmount(String(n))}
                  >
                    <Price amount={n} />
                  </Button>
                ))}
              </div>
              <Field label="Համալրման գումարը՝ ֏" hint="Փորձնական միջոցներ">
                <Input
                  name="amount"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="1000000000"
                  step="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </Field>
              <Button variant="primary" type="submit" loading={busy}>
                Համալրել հաշիվը
              </Button>
              {error && errorScope === "balance" && (
                <p className="auth-error" role="alert">
                  {error}
                </p>
              )}
            </form>
          </section>
          <section>
            <h2>Սպասում է վճարման</h2>
            <Price
              className="auth-metric"
              amount={usdcToAmd(user.pendingPayout)}
            />
            {!user.pendingPayouts?.length ? (
              <EmptyState title="Սպասվող վճարումներ չկան" />
            ) : (
              <>
                <span className="auth-meta">
                  Հասանելի կլինի միջոցառման ավարտից հետո։
                </span>
                <List>
                  {user.pendingPayouts.map((p) => (
                    <ListRow
                      key={p.eventId}
                      trailing={<Price amount={usdcToAmd(p.usdc)} />}
                    >
                      <Link to={"/events/" + encodeURIComponent(p.eventId)}>
                        {p.eventTitle}
                      </Link>
                    </ListRow>
                  ))}
                </List>
              </>
            )}
          </section>
          <section>
            <h2>Հաշվի տվյալներ</h2>
            <div className="auth-break">
              <b>{user.name}</b>
              <span className="auth-meta">{user.email}</span>
              {user.demo && <span className="auth-meta">Դեմո հաշիվ</span>}
            </div>
          </section>
        </div>
        <div className="auth-column">
          <section>
            <h2>Դրամապանակներ</h2>
            {!user.wallets.length ? (
              <EmptyState title="Դրամապանակ չկա" />
            ) : (
              <>
                <Field label="Ակտիվ դրամապանակ">
                  <Select
                    value={active}
                    disabled={busy}
                    onChange={(e) =>
                      void act(
                        () => store.setActiveWallet(e.target.value),
                        "Ակտիվ դրամապանակը փոխված է։",
                        "wallet",
                      )
                    }
                  >
                    {user.wallets.map((w) => (
                      <option key={w.address} value={w.address}>
                        {w.name} · {w.address.slice(0, 6)}…{w.address.slice(-4)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <List>
                  {user.wallets.map((w) => {
                    const reason =
                      user.wallets.length === 1
                        ? "Վերջին դրամապանակը հեռացնել հնարավոր չէ։"
                        : tickets.error
                          ? "Տոմսերը չեն բեռնվել․ կրկին փորձեք։"
                          : !tickets.data
                            ? "Ստուգվում են տոմսերը։"
                            : tickets.data.some(
                                  (t) =>
                                    t.ownerAddress === w.address && !t.refunded,
                                )
                              ? "Այս հասցեին տոմսեր կան․ հեռացնել հնարավոր չէ։"
                              : "";
                    return (
                      <ListRow key={w.address}>
                        <div className="auth-break">
                          <b>{w.embedded ? "Ներդրված դրամապանակ" : w.name}</b>
                          {w.address === active && (
                            <StatusPill tone="positive">Ակտիվ</StatusPill>
                          )}
                          <span className="auth-meta auth-break">
                            {w.address}
                          </span>
                          {!w.embedded && (
                            <>
                              <Button
                                variant="ghost"
                                disabled={busy || !!reason}
                                onClick={() => setUnlink(w.address)}
                              >
                                Անջատել կապը
                              </Button>
                              {reason && (
                                <span className="auth-meta">{reason}</span>
                              )}
                            </>
                          )}
                        </div>
                      </ListRow>
                    );
                  })}
                </List>
              </>
            )}
            {tickets.error && (
              <Button variant="ghost" onClick={tickets.refresh}>
                Կրկին ստուգել տոմսերը
              </Button>
            )}
            {error && errorScope === "wallet" && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setPicker(true)}
            >
              Կապել դրամապանակ
            </Button>
          </section>
        </div>
      </div>
      <footer className="auth-organizer-footer">
        <details>
          <summary>
            Միջոցառումների կազմակերպում{pending ? " · Հայտը դիտարկվում է" : ""}
          </summary>
          <section>
            <h2>Դառնալ Կազմակերպիչ</h2>
            <p className="auth-meta">
              Ձեր միջոցառումները հրապարակելու և տոմսեր վաճառելու համար
              ներկայացրեք KYC հայտ։
            </p>
            {applications.loading ? (
              <div role="status" aria-label="Բեռնվում է">
                <Skeleton height={80} />
              </div>
            ) : applications.error ? (
              <>
                <p role="alert">{applications.error.message}</p>
                <Button onClick={applications.refresh}>Կրկին փորձել</Button>
              </>
            ) : (
              <>
                {approved ? (
                  <>
                    <StatusPill tone="positive">Կազմակերպիչ</StatusPill>
                    <Link to="/organizer">Բացել Կազմակերպիչ բաժինը</Link>
                  </>
                ) : (
                  <>
                    {latest && (
                      <div className="ui-crossfade">
                        <b>{latest.organization}</b>
                        <StatusPill
                          tone={
                            pending
                              ? "warning"
                              : latest.status === "rejected"
                                ? "negative"
                                : "positive"
                          }
                        >
                          {statusText[latest.status]}
                        </StatusPill>
                        {latest.note && <p>{latest.note}</p>}
                      </div>
                    )}
                    {!pending && (
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setKycActionError("");
                          setKyc(true);
                        }}
                      >
                        {latest
                          ? "Ներկայացնել նոր KYC հայտ"
                          : "Ներկայացնել KYC հայտ"}
                      </Button>
                    )}
                  </>
                )}
              </>
            )}
          </section>
        </details>
      </footer>
      {picker && (
        <WalletPicker
          close={() => setPicker(false)}
          onConnect={async (address, name) => {
            if (user.wallets.some((w) => w.address === address))
              await store.setActiveWallet(address);
            else await connectVerifiedWallet("linkWallet", address, name);
            toast({ message: "Դրամապանակը կապված է։", tone: "positive" });
          }}
        />
      )}
      <ConfirmDialog
        open={!!unlink}
        onClose={() => setUnlink(undefined)}
        title="Անջատե՞լ դրամապանակը"
        consequences="Այս հասցեով մուտքն այլևս հասանելի չի լինի։ Եթե այն ակտիվ է, կընտրվի մյուս դրամապանակը։"
        confirmLabel="Անջատել կապը"
        onConfirm={async () => {
          if (!unlink) return;
          await store.unlinkWallet(unlink);
          void disconnect(unlink).catch(() => {});
          toast({ message: "Դրամապանակն անջատված է։", tone: "positive" });
        }}
      />
      <Dialog
        open={kyc && !pending && !approved}
        onClose={() => {
          if (!busy) setKyc(false);
        }}
        title="KYC հայտ"
      >
        <form
          className="auth-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setBusy(true);
            setKycActionError("");
            try {
              await store.submitKyc({
                organization: String(f.get("organization")).trim(),
                taxId: String(f.get("taxId")).trim(),
                contact: String(f.get("contact")).trim(),
                description: String(f.get("description")).trim(),
              });
              setKyc(false);
              toast({ message: "KYC հայտը ներկայացված է։", tone: "positive" });
            } catch (e) {
              setKycActionError(
                e instanceof Error ? e.message : "Փորձեք կրկին",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="Կազմակերպության անուն">
            <Input name="organization" required pattern=".*\S.*" autoFocus />
          </Field>
          <Field label="ՀՎՀՀ" hint="8 թվանշան">
            <Input
              name="taxId"
              inputMode="numeric"
              pattern="[0-9]{8}"
              maxLength={8}
              required
            />
          </Field>
          <Field label="Կոնտակտային տվյալներ">
            <Input
              name="contact"
              defaultValue={user.email}
              required
              pattern=".*\S.*"
            />
          </Field>
          <Field label="Գործունեության նկարագրություն">
            <Input name="description" required pattern=".*\S.*" />
          </Field>
          {kycActionError && (
            <p role="alert" className="auth-error">
              {kycActionError}
            </p>
          )}
          <Button variant="primary" type="submit" loading={busy}>
            Ներկայացնել KYC հայտ
          </Button>
        </form>
      </Dialog>
    </div>
  );
}
