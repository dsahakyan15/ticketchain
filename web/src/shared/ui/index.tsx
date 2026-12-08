import { X } from "lucide-react";
import {
  cloneElement,
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type {
  ButtonHTMLAttributes,
  CSSProperties,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactElement,
  ReactNode,
  SelectHTMLAttributes,
} from "react";

const cx = (...parts: (string | false | undefined)[]) =>
  parts.filter(Boolean).join(" ");
export type Tone = "neutral" | "positive" | "negative" | "warning" | "accent";
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  loading?: boolean;
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "secondary",
      loading,
      disabled,
      className,
      children,
      type = "button",
      ...props
    },
    ref,
  ) {
    return (
      <button
        {...props}
        ref={ref}
        type={type}
        className={cx("ui-button", `ui-button--${variant}`, className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
      >
        {loading && <span className="ui-spinner" aria-hidden="true" />}
        {children}
      </button>
    );
  },
);
export interface IconButtonProps extends ButtonProps {
  "aria-label": string;
}
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton({ className, ...props }, ref) {
    return (
      <Button
        {...props}
        ref={ref}
        className={cx("ui-icon-button", className)}
      />
    );
  },
);
export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(function Input({ className, ...props }, ref) {
  return <input {...props} ref={ref} className={cx("ui-input", className)} />;
});
export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className, ...props }, ref) {
  return <select {...props} ref={ref} className={cx("ui-input", className)} />;
});
export interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  children: ReactElement;
  id?: string;
}
/** Wrap exactly one Input or Select; Field supplies its id and accessible description. */
export function Field({
  label,
  hint,
  error,
  children,
  id: provided,
}: FieldProps) {
  const generated = useId(),
    id = provided ?? generated;
  const child = children as ReactElement<InputHTMLAttributes<HTMLInputElement>>;
  const description =
    [
      child.props["aria-describedby"],
      hint && `${id}-hint`,
      error && `${id}-error`,
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  return (
    <div className="ui-field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(child, {
        id,
        "aria-describedby": description,
        "aria-invalid": !!error || child.props["aria-invalid"],
      })}
      {hint && (
        <p id={`${id}-hint`} className="muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="ui-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
export interface Choice<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
}
export interface SegmentedControlProps<T extends string = string> {
  label: string;
  value: T;
  options: readonly Choice<T>[];
  onChange: (value: T) => void;
}
export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedControlProps<T>) {
  const name = useId();
  return (
    <fieldset className="ui-segmented">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name={name}
            checked={option.value === value}
            disabled={option.disabled}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
}
export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      {...props}
      className={cx("ui-badge", `ui-tone--${tone}`, className)}
    />
  );
}
export const StatusPill = Badge;
export interface PriceProps extends HTMLAttributes<HTMLSpanElement> {
  amount: number;
}
/** Final AMD total only. Currency is kept on the same line with a nonbreaking space. */
export function Price({ amount, className, ...props }: PriceProps) {
  return (
    <span {...props} className={cx("ui-price", className)}>
      {new Intl.NumberFormat("hy-AM", { maximumFractionDigits: 0 }).format(
        amount,
      )}
      {"\u00a0֏"}
    </span>
  );
}
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cx("ui-card", className)} />;
}
export function List({
  className,
  ...props
}: HTMLAttributes<HTMLUListElement>) {
  return <ul {...props} className={cx("ui-list", className)} />;
}
export interface ListRowProps extends HTMLAttributes<HTMLLIElement> {
  trailing?: ReactNode;
}
export function ListRow({
  trailing,
  children,
  className,
  ...props
}: ListRowProps) {
  return (
    <li {...props} className={cx("ui-list-row", className)}>
      <div>{children}</div>
      {trailing && <div className="ui-list-trailing">{trailing}</div>}
    </li>
  );
}
export interface TabsProps<T extends string = string>
  extends SegmentedControlProps<T> {
  children: (value: T) => ReactNode;
}
export function Tabs<T extends string>({
  label,
  value,
  options,
  onChange,
  children,
}: TabsProps<T>) {
  const id = useId(),
    root = useRef<HTMLDivElement>(null);
  return (
    <div>
      <div
        ref={root}
        role="tablist"
        aria-label={label}
        className="ui-tabs"
        onKeyDown={(event) => {
          const available = options.filter((o) => !o.disabled);
          const index = available.findIndex((o) => o.value === value);
          let next = index;
          if (event.key === "ArrowRight") next = (index + 1) % available.length;
          else if (event.key === "ArrowLeft")
            next = (index - 1 + available.length) % available.length;
          else if (event.key === "Home") next = 0;
          else if (event.key === "End") next = available.length - 1;
          else return;
          event.preventDefault();
          const option = available[next];
          if (!option) return;
          onChange(option.value);
          root.current
            ?.querySelector<HTMLButtonElement>(
              `[id="${CSS.escape(`${id}-${option.value}`)}"]`,
            )
            ?.focus();
        }}
      >
        {options.map((o) => (
          <button
            type="button"
            key={o.value}
            role="tab"
            id={`${id}-${o.value}`}
            aria-controls={`${id}-panel`}
            aria-selected={value === o.value}
            tabIndex={value === o.value ? 0 : -1}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-${value}`}
        tabIndex={0}
        key={value}
        className="ui-crossfade"
      >
        {children(value)}
      </div>
    </div>
  );
}
export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
}
/** Native modal provides focus containment, inert background, Escape and focus restoration. */
export function Dialog({
  open,
  onClose,
  title,
  children,
  className,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      el.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={cx("ui-dialog", className)}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const r = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < r.left ||
            event.clientX > r.right ||
            event.clientY < r.top ||
            event.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <header>
        <h2 id={id}>{title}</h2>
        <IconButton aria-label="Փակել" variant="ghost" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </IconButton>
      </header>
      {children}
    </dialog>
  );
}
export interface ConfirmDialogProps extends Omit<DialogProps, "children"> {
  consequences: ReactNode;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
  danger?: boolean;
  confirmDelay?: number;
}
export function ConfirmDialog({
  consequences,
  confirmLabel,
  onConfirm,
  danger = true,
  confirmDelay = 0,
  ...props
}: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [remaining, setRemaining] = useState(confirmDelay);
  const confirmAfter = useRef(Infinity);
  useEffect(() => {
    if (!props.open) {
      confirmAfter.current = Infinity;
      setRemaining(confirmDelay);
      return;
    }
    setError("");
    confirmAfter.current = Date.now() + confirmDelay * 1000;
    setRemaining(confirmDelay);
    if (!confirmDelay) return;
    const timer = window.setInterval(() => {
      setRemaining(
        Math.max(0, Math.ceil((confirmAfter.current - Date.now()) / 1000)),
      );
    }, 100);
    return () => window.clearInterval(timer);
  }, [props.open, confirmDelay]);
  return (
    <Dialog
      {...props}
      onClose={() => {
        if (!busy) props.onClose();
      }}
    >
      {typeof consequences === "string" ? <p>{consequences}</p> : consequences}
      {remaining > 0 && (
        <div className="ui-confirm-countdown" role="status" aria-live="polite">
          <p>Հաստատումը հասանելի կլինի {remaining} վայրկյանից։</p>
          <ProgressBar
            value={confirmDelay - remaining}
            max={confirmDelay}
            label="Հաստատման սպասում"
          />
        </div>
      )}
      {error && (
        <p className="ui-error" role="alert">
          {error}
        </p>
      )}
      <footer>
        <Button data-autofocus disabled={busy} onClick={props.onClose}>
          Չեղարկել
        </Button>
        <Button
          variant={danger ? "danger" : "primary"}
          loading={busy}
          disabled={remaining > 0}
          onClick={async () => {
            if (busy || Date.now() < confirmAfter.current) return;
            setBusy(true);
            setError("");
            try {
              await onConfirm();
              props.onClose();
            } catch (error) {
              setError(
                error instanceof Error
                  ? error.message
                  : "Գործողությունը չհաջողվեց։ Փորձեք կրկին։",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          {confirmLabel}
          {remaining > 0 ? ` (${remaining} վ)` : ""}
        </Button>
      </footer>
    </Dialog>
  );
}
export function BottomSheet(props: DialogProps) {
  return (
    <Dialog {...props} className={cx("ui-bottom-sheet", props.className)} />
  );
}
export function StickyActionBar({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx("ui-sticky-space", className)}>
      <div {...props} className="ui-sticky-action" />
    </div>
  );
}
export interface ToastMessage {
  message: string;
  tone?: "positive" | "negative" | "neutral";
  duration?: number;
}
type ToastEntry = ToastMessage & { id: number; count: number };
const ToastContext = createContext<((message: ToastMessage) => void) | null>(
  null,
);
const ToastListContext = createContext<{ items: ToastEntry[]; dismiss: (id: number) => void } | null>(null);
function Toast({ item, dismiss }: { item: ToastEntry; dismiss: (id: number) => void }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || item.duration === 0) return;
    const timer = setTimeout(() => dismiss(item.id), item.duration ?? 5000);
    return () => clearTimeout(timer);
  }, [item, paused, dismiss]);
  return (
    <div
      className={cx("ui-toast", `ui-tone--${item.tone ?? "neutral"}`)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
      }}
    >
      <p role={item.tone === "negative" ? "alert" : "status"}>{item.message}
        {item.count > 1 && <span className="ui-toast-count" aria-label={`${item.count} անգամ`}> ×{item.count}</span>}
      </p>
      <IconButton variant="ghost" aria-label="Փակել ծանուցումը" onClick={() => dismiss(item.id)}>
        <X size={17} aria-hidden="true" />
      </IconButton>
    </div>
  );
}
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastEntry[]>([]),
    next = useRef(0);
  const push = useCallback((item: ToastMessage) => {
    const entry = { ...item, tone: item.tone ?? "neutral", id: next.current++, count: 1 };
    setItems((old) => {
      const duplicate = old.find((t) => t.message === entry.message && t.tone === entry.tone);
      return duplicate
        ? old.map((t) => t === duplicate ? { ...t, count: t.count + 1 } : t)
        : [...old, entry];
    });
  }, []);
  const dismiss = useCallback((id: number) => {
    setItems(old => old.filter(item => item.id !== id));
  }, []);
  return (
    <ToastContext.Provider value={push}>
      <ToastListContext.Provider value={{ items, dismiss }}>{children}</ToastListContext.Provider>
    </ToastContext.Provider>
  );
}
export function ToastViewport() {
  const notices = useContext(ToastListContext);
  if (!notices?.items.length) return null;
  return (
    <section className="ui-toasts" aria-label="Ծանուցումներ">
      {notices.items.slice(0, 3).map(item => <Toast key={item.id} item={item} dismiss={notices.dismiss} />)}
    </section>
  );
}
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast requires ToastProvider");
  return context;
}
export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
}
export function Skeleton({
  width = "100%",
  height = 24,
  style,
  className,
  ...props
}: SkeletonProps) {
  return (
    <div
      {...props}
      aria-hidden="true"
      className={cx("ui-skeleton", className)}
      style={{ width, height, ...style }}
    />
  );
}
export interface EmptyStateProps {
  title: string;
  action?: ReactNode;
}
export function EmptyState({ title, action }: EmptyStateProps) {
  return (
    <div className="ui-empty">
      <p>{title}</p>
      {action}
    </div>
  );
}
export interface ProgressProps {
  value: number;
  max?: number;
  label: string;
  warning?: boolean;
}
const fraction = (value: number, max: number) =>
  Number.isFinite(value) && max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
export function ProgressBar({
  value,
  max = 100,
  label,
  warning,
}: ProgressProps) {
  const ratio = fraction(value, max);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max > 0 ? max : 100}
      aria-valuenow={ratio * (max > 0 ? max : 100)}
      className={cx("ui-progress", warning && "ui-progress--warning")}
    >
      <span style={{ transform: `scaleX(${ratio})` }} />
    </div>
  );
}
export interface ProgressRingProps extends ProgressProps {
  size?: number;
  children?: ReactNode;
  shape?: "circle" | "rounded-square";
}
export function ProgressRing({
  value,
  max = 100,
  label,
  warning,
  size = 80,
  children,
  shape = "circle",
}: ProgressRingProps) {
  const ratio = fraction(value, max);
  return (
    <div
      className={cx(
        "ui-ring",
        shape === "rounded-square" && "ui-ring--square",
        warning && "ui-progress--warning",
      )}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max > 0 ? max : 100}
      aria-valuenow={ratio * (max > 0 ? max : 100)}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {shape === "rounded-square" ? (
          <>
            <rect x="4" y="4" width="92" height="92" rx="8" />
            <path
              d="M50 4H88A8 8 0 0 1 96 12V88A8 8 0 0 1 88 96H12A8 8 0 0 1 4 88V12A8 8 0 0 1 12 4H50Z"
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={100 * (1 - ratio)}
            />
          </>
        ) : (
          <>
            <circle cx="50" cy="50" r="46" />
            <circle
              cx="50"
              cy="50"
              r="46"
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={100 * (1 - ratio)}
            />
          </>
        )}
      </svg>
      <span>{children}</span>
    </div>
  );
}
export function ResultMark({ success }: { success: boolean }) {
  return (
    <svg className="ui-result-mark" viewBox="0 0 48 48" aria-hidden="true">
      <path
        pathLength="1"
        d={success ? "M10 25l9 9L38 14" : "M13 13l22 22M35 13L13 35"}
      />
    </svg>
  );
}
export interface ResultFlashProps {
  result: "success" | "error" | null;
  message: string;
  onComplete?: () => void;
}
/** Remount (key by scan id) for consecutive equal results. One 600ms confirmation. */
export function ResultFlash({ result, message, onComplete }: ResultFlashProps) {
  const [visible, setVisible] = useState(!!result),
    callback = useRef(onComplete);
  callback.current = onComplete;
  useEffect(() => {
    setVisible(!!result);
    if (!result) return;
    const timer = setTimeout(() => {
      setVisible(false);
      callback.current?.();
    }, 600);
    return () => clearTimeout(timer);
  }, [result]);
  return visible && result ? (
    <div className={`ui-result-flash ui-result-flash--${result}`} role="status">
      <ResultMark success={result === "success"} />
      <p>{message}</p>
    </div>
  ) : null;
}
export interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  back?: ReactNode;
}
export function PageHeader({
  title,
  description,
  action,
  back,
}: PageHeaderProps) {
  return (
    <header className="ui-page-header">
      {back}
      <div className="ui-page-header-row">
        <div>
          <h1>{title}</h1>
          {description && <p className="muted">{description}</p>}
        </div>
        {action}
      </div>
    </header>
  );
}
