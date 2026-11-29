import { useEffect, useState } from "react";
import {
  connect,
  listSolanaWallets,
  subscribeWallets,
  type SolanaWallet,
} from "./wallet";
import AuthDialog from "./AuthDialog";
export default function WalletPicker({
  close,
  onConnect,
}: {
  close: () => void;
  onConnect: (address: string, name: string) => Promise<unknown>;
}) {
  const [wallets, setWallets] = useState<SolanaWallet[]>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    const refresh = () => {
      void listSolanaWallets()
        .then((w) => {
          if (live) setWallets(w);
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
  }, []);
  return (
    <AuthDialog title="Միացնել դրամապանակ" close={close}>
      <p className="sub">Ընտրեք Solana դրամապանակը։</p>
      {!wallets && <p role="status">Բեռնվում է…</p>}
      {wallets?.length === 0 && (
        <p>
          Solana դրամապանակ չի գտնվել։ Տեղադրեք{" "}
          <a
            href="https://phantom.com/download"
            target="_blank"
            rel="noreferrer"
          >
            Phantom
          </a>{" "}
          կամ{" "}
          <a
            href="https://metamask.io/download"
            target="_blank"
            rel="noreferrer"
          >
            MetaMask
          </a>
          , միացրեք Solana հաշիվը և թարմացրեք էջը։
        </p>
      )}
      <div className="rows">
        {wallets?.map((w) => (
          <button
            className="btn"
            disabled={busy}
            key={w.name}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                const result = await connect(w.name);
                await onConnect(result.address, result.walletName);
                close();
              } catch {
                setError(
                  "Դրամապանակը չմիացվեց։ Հաստատեք հարցումը և ստուգեք՝ հաշիվն արդեն կապված չէ այլ պրոֆիլի հետ։",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            {w.name}
          </button>
        ))}
      </div>
      {busy && <p role="status">Հաստատեք դրամապանակում…</p>}
      {error && <p role="alert">{error}</p>}
    </AuthDialog>
  );
}
