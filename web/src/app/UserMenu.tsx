import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import { disconnect } from "@/auth/wallet";
import { googleSignOut } from "@/auth/google";
import { ConfirmDialog, useToast } from "@/components/ui";
export default function UserMenu() {
  const { data: user } = useSession();
  const { data: mail } = useQuery(() => store.inbox());
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const toast = useToast();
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
  return (
    <div className="user-menu" ref={root}>
      <button
        ref={trigger}
        className="btn"
        aria-expanded={open}
        aria-controls="user-menu"
        onClick={() => setOpen(!open)}
      >
        <span className="user-name">{user.name}</span>
        <span aria-hidden="true">▾</span>
      </button>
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
            to="/profile"
            onClick={() => setOpen(false)}
          >
            Պրոֆիլ
          </Link>
          <Link className="nav-item" to="/inbox" onClick={() => setOpen(false)}>
            Նամակներ{" "}
            <span className="count">
              {mail?.filter((m) => !m.read).length || 0}
            </span>
          </Link>
          <button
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
              } catch {
                setError("Ելքը չհաջողվեց․ փորձեք կրկին");
              } finally {
                setBusy(false);
              }
            }}
          >
            Ելք
          </button>
          {error && <p role="alert">{error}</p>}
          <button
            className="nav-item reset"
            onClick={() => {
              setOpen(false);
              setResetOpen(true);
            }}
          >
            Վերականգնել դեմո տվյալները
          </button>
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
          toast({
            message: "Դեմո տվյալները վերականգնված են։",
            tone: "positive",
          });
        }}
      />
    </div>
  );
}
