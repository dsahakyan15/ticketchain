import { useState } from "react";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import type { User } from "@/store/types";
import WalletPicker from "@/features/auth/ui/WalletPicker";
import { connectVerifiedWallet } from "@/features/auth/model/sharedIdentity";
import { disconnect } from "@/features/auth/model/wallet";
import { Button, ConfirmDialog, EmptyState, Field, List, ListRow, Select, StatusPill, useToast } from "@/shared/ui";

export default function ProfileWallets({ user }: { user: User }) {
  const tickets = useQuery(() => store.myTickets(), [user.id]);
  const [picker, setPicker] = useState(false);
  const [unlink, setUnlink] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const active = user.activeWallet || user.wallets[0]?.address;
  const toast = useToast();

  async function selectWallet(address: string) {
    setBusy(true);
    setError("");
    try {
      await store.setActiveWallet(address);
      toast({ message: "Ակտիվ դրամապանակը փոխված է։", tone: "positive" });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Փորձեք կրկին։");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="profile-panel">
      {!user.wallets.length ? (
        <EmptyState title="Դրամապանակ չկա" />
      ) : (
        <>
          <Field label="Ակտիվ դրամապանակ">
            <Select
              value={active}
              disabled={busy}
              onChange={(e) => void selectWallet(e.target.value)}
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
      {error && (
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
    </section>
  );
}
