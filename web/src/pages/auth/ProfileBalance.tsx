import { useState } from "react";
import { Link } from "react-router-dom";
import { amdToUsdc, usdcToAmd } from "@/domain/money";
import { store } from "@/store";
import type { User } from "@/store/types";
import { Button, EmptyState, Field, Input, List, ListRow, Price, useToast } from "@/shared/ui";

export default function ProfileBalance({ user }: { user: User }) {
  const [amount, setAmount] = useState("10000");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();

  async function topUp() {
    setBusy(true);
    setError("");
    try {
      await store.topUp(amdToUsdc(Number(amount)));
      toast({ message: "Մնացորդը համալրված է։", tone: "positive" });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Համալրումը չհաջողվեց։");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="profile-balance">
      <section className="profile-panel">
        <h2>Մնացորդը</h2>
        <Price className="auth-metric" amount={usdcToAmd(user.balance)} />
        <p className="auth-meta">Փորձնական մնացորդ։ Իրական գումար չի գանձվում։</p>
      </section>
      <form
        id="top-up"
        className="auth-form profile-panel"
        onSubmit={(e) => {
          e.preventDefault();
          if (
            !Number.isSafeInteger(Number(amount)) ||
            Number(amount) <= 0
          ) {
            setError("Մուտքագրեք դրական ամբողջ գումար։");
            return;
          }
          void topUp();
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
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
      </form>
      <section className="profile-panel">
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
    </div>
  );
}
