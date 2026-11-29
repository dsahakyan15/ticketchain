import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import { disconnect } from "@/auth/wallet";
import { googleSignOut } from "@/auth/google";
import { Button, ConfirmDialog, useToast } from "@/components/ui";
import { clearDestination, rememberDestination } from "@/auth/flow";
export default function UserMenu() {
  const { data: user } = useSession();
  const { data: mail } = useQuery(() => store.inbox());
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLAnchorElement>(".user-dropdown a")?.focus();
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  if (!user)
    return (
      <Link className="btn primary" to="/login">
        Մուտք
      </Link>
    );
  const wallet =
    user.wallets.find((w) => w.address === user.activeWallet) ??
    user.wallets.find((w) => !w.embedded) ??
    user.wallets[0];
  return (
    <div className="user-menu" ref={root}>
      <Button
        ref={trigger}
        className="btn"
        aria-expanded={open}
        aria-controls="user-menu"
        onClick={() => setOpen(!open)}
      >
        <span className="user-name">
          {user.name ||
            (wallet
              ? `${wallet.address.slice(0, 4)}…${wallet.address.slice(-4)}`
              : "Հաշիվ")}
        </span>
        <span aria-hidden="true">▾</span>
      </Button>
      {open && (
        <div
          className="panel user-dropdown"
          id="user-menu"
          style={{ maxWidth: "calc(100vw - 32px)" }}
        >
          <p style={{ overflowWrap: "anywhere", marginBottom: 8 }}>
            {user.email || user.name}
          </p>
          <Link
            className="nav-item"
            to={user.needsOnboarding ? "/onboarding" : "/profile"}
            onClick={() => setOpen(false)}
          >
            Պրոֆիլ
          </Link>
          <Link
            className="nav-item"
            to={user.needsOnboarding ? "/onboarding" : "/inbox"}
            onClick={() => {
              if (user.needsOnboarding) rememberDestination("/inbox");
              setOpen(false);
            }}
          >
            Նամակներ{" "}
            <span className="count">
              {mail?.filter((m) => !m.read).length || 0}
            </span>
          </Link>
          <Button
            variant="ghost"
            className="nav-item"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await store.signOut();
                googleSignOut();
                setOpen(false);
                void disconnect().catch(() => {});
                clearDestination();
                toast({ message: "Դուք դուրս եք եկել։", tone: "positive" });
                navigate("/", { replace: true });
              } catch {
                setError("Ելքը չհաջողվեց․ փորձեք կրկին");
              } finally {
                setBusy(false);
              }
            }}
          >
            Ելք
          </Button>
          {error && <p role="alert">{error}</p>}
          <Button
            variant="ghost"
            className="nav-item reset"
            onClick={() => {
              setOpen(false);
              setResetOpen(true);
            }}
          >
            Վերականգնել դեմո տվյալները
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Վերականգնե՞լ տվյալները"
        consequences="Ձեր դեմո գնումները և փոփոխությունները կջնջվեն։ Սկզբնական տվյալները կվերականգնվեն։"
        confirmLabel="Վերականգնել"
        onConfirm={async () => {
          await store.resetDemo();
          clearDestination();
          googleSignOut();
          void disconnect().catch(() => {});
          navigate("/", { replace: true });
          toast({
            message: "Դեմո տվյալները վերականգնված են։",
            tone: "positive",
          });
        }}
      />
    </div>
  );
}
