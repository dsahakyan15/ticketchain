import { useState } from "react";
import { connect, findBrandWallet, walletBrands, type WalletBrand } from "../model/wallet";
import AuthDialog from "./AuthDialog";
import { Button } from "@/shared/ui";

type Problem =
  | { kind: "missing"; brand: WalletBrand; install: string }
  | { kind: "error"; message: string };

export default function WalletPicker({
  close,
  onConnect,
}: {
  close: () => void;
  onConnect: (address: string, name: string) => Promise<unknown>;
}) {
  const [busy, setBusy] = useState<WalletBrand>(),
    [problem, setProblem] = useState<Problem>();
  async function choose(brand: WalletBrand, install: string) {
    setProblem(undefined);
    // Check only the chosen extension, at the moment of the click: wallets
    // register asynchronously and either one may be absent.
    const name = findBrandWallet(brand);
    if (!name) {
      setProblem({ kind: "missing", brand, install });
      return;
    }
    setBusy(brand);
    try {
      const r = await connect(name);
      await onConnect(r.address, r.walletName);
      close();
    } catch (e) {
      setProblem({
        kind: "error",
        message:
          e instanceof Error ? e.message : "Դրամապանակը չմիացվեց․ փորձեք կրկին։",
      });
    } finally {
      setBusy(undefined);
    }
  }
  return (
    <AuthDialog
      title="Միացնել դրամապանակ"
      close={() => {
        if (!busy) close();
      }}
    >
      <div className="auth-form wallet-picker">
        {walletBrands.map(({ name, install }) => (
          <Button
            variant="secondary"
            key={name}
            loading={busy === name}
            disabled={!!busy}
            onClick={() => void choose(name, install)}
          >
            {name}
          </Button>
        ))}
        {busy && <span role="status">Հաստատեք {busy}-ում…</span>}
        {problem?.kind === "missing" && (
          <p role="alert" className="auth-error wallet-missing">
            {problem.brand}-ը տեղադրված չէ այս դիտարկիչում։{" "}
            <a href={problem.install} target="_blank" rel="noreferrer">
              Տեղադրել {problem.brand}
            </a>
            ։ Տեղադրելուց հետո թարմացրեք էջը։
          </p>
        )}
        {problem?.kind === "error" && (
          <p role="alert" className="auth-error">
            {problem.message}
          </p>
        )}
      </div>
    </AuthDialog>
  );
}
