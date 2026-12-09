import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import { disconnect } from "@/features/auth/model/wallet";
import { googleSignOut } from "@/features/auth/model/google";
import { Button, ConfirmDialog, useToast } from "@/shared/ui";
import { clearDestination, rememberDestination } from "@/features/auth/model/flow";
import ThemeToggle from "@/features/theme-toggle/ui/ThemeToggle";
import "@/shared/styles/system-ui.css";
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
  const displayName = user.name.trim() || user.email || "Հաշիվ";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toLocaleUpperCase("hy");
  const unread = mail?.filter((message) => !message.read).length || 0;
  const accountLinks = [
    ["/profile", "Հաշիվ"],
    ["/tickets", "Իմ տոմսերը"],
    ["/inbox", "Նամակներ"],
    ["/souvenirs", "Իմ հուշանվերները"],
  ];
  return (
    <div className="user-menu" ref={root}>
      <Button
        ref={trigger}
        className="btn"
        aria-label="Հաշվի ընտրացանկ"
        aria-expanded={open}
        aria-controls="user-menu"
        onClick={() => setOpen(!open)}
      >
        <span className="user-avatar" aria-hidden="true">
          {initials}
        </span>
      </Button>
      {open && (
        <div
          className="panel user-dropdown"
          id="user-menu"
          style={{ maxWidth: "calc(100vw - 32px)" }}
        >
          <p className="user-menu-name">
            {displayName}
            {user.email && user.email !== displayName && (
              <span>{user.email}</span>
            )}
          </p>
          <div className="user-menu-nav">
            {user.roles.includes("organizer") && (
              <Link
                className="nav-item"
                to="/organizer"
                onClick={() => setOpen(false)}
              >
                Կազմակերպչի վահանակ
              </Link>
            )}
            {user.roles.includes("controller") && (
              <Link
                className="nav-item"
                to="/gate"
                onClick={() => setOpen(false)}
              >
                Մուտքի ստուգում
              </Link>
            )}
            {user.roles.includes("admin") && (
              <Link
                className="nav-item"
                to="/admin"
                onClick={() => setOpen(false)}
              >
                Կառավարում
              </Link>
            )}
            {accountLinks.map(([to, label]) => (
              <Link
                className="nav-item"
                key={to}
                to={user.needsOnboarding ? "/onboarding" : to}
                onClick={() => {
                  if (user.needsOnboarding) rememberDestination(to);
                  setOpen(false);
                }}
              >
                {label}
                {to === "/inbox" && unread > 0 && (
                  <span className="user-unread">{unread}</span>
                )}
              </Link>
            ))}
          </div>
          <div className="user-menu-options">
            <ThemeToggle />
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
        </div>
      )}
      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Վերականգնե՞լ դեմո տվյալները"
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
