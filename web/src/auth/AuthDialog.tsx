import { useEffect, useRef, type ReactNode } from "react";
export default function AuthDialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const previous = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => {
      dialog.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="panel"
      aria-labelledby="auth-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      style={{
        width: "min(520px, calc(100% - 32px))",
        color: "var(--text)",
        background: "var(--surface)",
      }}
    >
      <div className="title-row">
        <h2 id="auth-dialog-title">{title}</h2>
        <button className="btn" onClick={close} aria-label="Փակել">
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
