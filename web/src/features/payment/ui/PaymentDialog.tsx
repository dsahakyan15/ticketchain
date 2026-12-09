import { useRef, useState } from "react";
import { confirmPayment } from "@/features/auth/model/wallet";
import { usdcToAmd } from "@/domain/money";
import { store } from "@/store";
import { useSession } from "@/store/react";
import type { Quote, Tx } from "@/store/types";
import { Button, Dialog, Price } from "@/shared/ui";
import "./payment.css";

export default function PaymentDialog({
  quote,
  userId,
  quantity = 1,
  promoCode,
  souvenirId,
  resale = false,
  onPaid,
  onClose,
}: {
  quote: Quote;
  userId: string;
  quantity?: number;
  promoCode?: string;
  souvenirId?: string;
  resale?: boolean;
  onPaid: (tx: Tx) => void;
  onClose: () => void;
}) {
  const session = useSession();
  const user = session.data;
  const [busy, setBusy] = useState(false);
  const [toppingUp, setToppingUp] = useState(false);
  const [error, setError] = useState("");
  const locked = useRef(false);
  const shortfall = Math.max(0, quote.usdc - (user?.balance ?? 0));
  const insufficient = shortfall > 1e-9;
  const wallet =
    user?.wallets.find((w) => w.address === user.activeWallet) ??
    user?.wallets.find((w) => !w.embedded) ??
    user?.wallets[0];
  async function pay() {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      const current = await store.getSession();
      if (!current || current.id !== userId)
        throw new Error("Հաշիվը փոխվել է։ Փակեք վճարումը և կրկին փորձեք։");
      const fresh = await store.quote(quote.holdId, promoCode, souvenirId);
      if (fresh.final !== quote.final)
        throw new Error("Գինը փոխվել է։ Փակեք վճարումը և ստուգեք գումարը։");
      if (current.balance + 1e-9 < fresh.usdc)
        throw new Error("Բավարար միջոցներ չկան․ համալրեք հաշիվը։");
      const walletSignature = await confirmPayment(
        current,
        `TicketChain · Փորձնական վճարում · ${quote.holdId} · ${fresh.final} AMD · ${fresh.usdc.toFixed(6)} USDC · Իրական գումար չի գանձվում`,
      );
      const after = await store.getSession();
      if (
        after?.id !== current.id ||
        after.activeWallet !== current.activeWallet
      )
        throw new Error("Հաշիվը կամ դրամապանակը փոխվել է։ Կրկին փորձեք։");
      const options = { promoCode, souvenirId, walletSignature };
      const transaction = resale
        ? await store.payListing(quote.holdId, options)
        : await store.pay(quote.holdId, options);
      onPaid(transaction);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Վճարումը չի կատարվել։ Կրկին փորձեք։",
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      title="Հաստատել վճարումը"
      className="studio-payment-dialog"
      onClose={() => {
        if (!locked.current) onClose();
      }}
    >
      <div className="payment-content">
        <p className="payment-notice">
          Փորձնական վճարում։ Իրական գումար չի գանձվում։
        </p>
        <dl className="payment-summary">
          {quantity > 1 && <div><dt>Տոմսերի քանակ</dt><dd>{quantity}</dd></div>}
          <div>
            <dt>Վճարման գումար</dt>
            <dd>
              <Price amount={quote.final} />
            </dd>
          </div>
          <div>
            <dt>TicketChain փորձնական հաշիվ</dt>
            <dd>
              {user ? (
                <Price amount={usdcToAmd(user.balance)} />
              ) : (
                "Բեռնվում է…"
              )}
            </dd>
          </div>
        </dl>
        {wallet && !wallet.embedded && !user?.demo && (
          <p>
            Հաստատելուց հետո {wallet.name}-ում կբացվի ստորագրության հարցում։
            Ընտրեք Solana հաշիվը։
          </p>
        )}
        {insufficient && user && (
          <div className="payment-shortfall" role="status">
            <strong>Հաշվի միջոցները բավարար չեն</strong>
            <p>
              Պակասում է <Price amount={usdcToAmd(shortfall)} />։ Տեղերը կմնան
              ամրագրված մինչև ժամանակի ավարտը։
            </p>
            <Button
              variant="secondary"
              loading={toppingUp}
              disabled={busy}
              onClick={async () => {
                if (locked.current) return;
                locked.current = true;
                setToppingUp(true);
                setError("");
                try {
                  const current = await store.getSession();
                  if (current?.id !== userId)
                    throw new Error("Հաշիվը փոխվել է։ Կրկին փորձեք։");
                  const fresh = await store.quote(
                    quote.holdId,
                    promoCode,
                    souvenirId,
                  );
                  const missing = Math.max(0, fresh.usdc - current.balance);
                  if (missing > 1e-9) await store.topUp(missing);
                } catch (error) {
                  setError(
                    error instanceof Error
                      ? error.message
                      : "Համալրումը չհաջողվեց։",
                  );
                } finally {
                  locked.current = false;
                  setToppingUp(false);
                }
              }}
            >
              Համալրել պակասող գումարը
            </Button>
          </div>
        )}
        {(error || session.error) && (
          <p className="payment-error" role="alert">
            {error || session.error?.message}
          </p>
        )}
        <footer className="payment-actions">
          <Button disabled={busy || toppingUp} onClick={onClose}>
            Չեղարկել
          </Button>
          <Button
            variant="primary"
            loading={busy}
            disabled={
              !user ||
              user.id !== userId ||
              insufficient ||
              toppingUp ||
              !!session.error
            }
            onClick={() => void pay()}
          >
            Վճարել <Price amount={quote.final} />
          </Button>
        </footer>
      </div>
    </Dialog>
  );
}
