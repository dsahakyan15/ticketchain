import { useEffect, useState } from "react";
import {
  connect,
  listSolanaWallets,
  subscribeWallets,
  type SolanaWallet,
} from "./wallet";
import AuthDialog from "./AuthDialog";
import { Button, EmptyState, Skeleton } from "@/components/ui";
export default function WalletPicker({
  close,
  onConnect,
}: {
  close: () => void;
  onConnect: (address: string, name: string) => Promise<unknown>;
}) {
  const [wallets, setWallets] = useState<SolanaWallet[]>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    const refresh = () => {
      void listSolanaWallets()
        .then((w) => {
          if (live) {
            setWallets(w);
            setError("");
          }
        })
        .catch(() => {
          if (live) setError("Դրամապանակների ցանկը չի բեռնվել");
        });
    };
    refresh();
    const off = subscribeWallets(refresh);
    return () => {
      live = false;
      off();
    };
  }, [retry]);
  return (
    <AuthDialog
      title="Միացնել դրամապանակ"
      close={() => {
        if (!busy) close();
      }}
    >
      <div className="auth-form">
        {!wallets && !error && (
          <div role="status" aria-label="Բեռնվում է">
            <Skeleton height={100} />
          </div>
        )}
        {wallets?.length === 0 && (
          <>
            <EmptyState title="Solana դրամապանակ չի գտնվել" />
            <div className="auth-actions">
              <a
                href="https://phantom.com/download"
                target="_blank"
                rel="noreferrer"
              >
                Տեղադրել Phantom
              </a>
              <a
                href="https://metamask.io/download"
                target="_blank"
                rel="noreferrer"
              >
                Տեղադրել MetaMask
              </a>
            </div>
          </>
        )}
        {wallets?.map((w) => (
          <Button
            variant="secondary"
            loading={busy}
            key={w.name}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                const r = await connect(w.name);
                await onConnect(r.address, r.walletName);
                close();
              } catch (e) {
                setError(
                  e instanceof Error
                    ? e.message
                    : "Դրամապանակը չմիացվեց․ փորձեք կրկին։",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            {w.name}
          </Button>
        ))}
        {busy && <span role="status">Հաստատեք դրամապանակում…</span>}
        {error && (
          <p role="alert" className="auth-error">
            {error}
          </p>
        )}
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => setRetry((n) => n + 1)}
        >
          Թարմացնել ցանկը
        </Button>
      </div>
    </AuthDialog>
  );
}
