# TicketChain shared UI — R01b

Import named components and exported prop types from `@/components/ui`.
No UI kit or runtime dependency was added. `/dev/ui` is an interactive development-only reference.
The application router installs `ToastProvider`; do not nest another provider in pages.

## Composition rules

One primary action per screen. Secondary actions use `secondary` or `ghost`.
Cards represent objects (events and tickets); forms, lists, filters and page sections sit on the canvas.
Use Armenian labels, one short hint when needed, and a final AMD total for participants.
Keep errors beside the failed field or action. Use a toast for completed actions.
Native HTML attributes, event handlers and className are forwarded where the table says “native”.

| Component | Props | Usage |
| --- | --- | --- |
| `Button` | native button, `variant?: primary / secondary / ghost / danger`, `loading?: boolean` | Defaults to `type="button"`; explicitly set `submit` in forms. Loading disables repeated actions and keeps the label. Ref forwarded. |
| `IconButton` | Button props, required `aria-label` | 44px square; use a 20px SVG or glyph, with a specific Armenian accessible name. Ref forwarded. |
| `Field` | `label`, `children`, `id?`, `hint?`, `error?` | Exactly one Input or Select. Generates/assigns id, label, describedby and invalid state. Pass a stable id here rather than on its child. |
| `Input`, `Select` | native input/select props | Full-width 44px controls; refs forwarded. Options are ordinary option children. |
| `SegmentedControl<T>` | `label`, `value`, `options: {value,label,disabled?}[]`, `onChange(value)` | Controlled native radio group; arrows work natively. Use for mutually exclusive filters. |
| `Badge`, `StatusPill` | native span, `tone?: neutral / positive / negative / warning / accent` | One textual state per object. Never convey state through color alone. |
| `Price` | native span, `amount: number` | AMD only, final amount, rounded to whole dram; NBSP before ֏. Convert USDC through domain `usdcToAmd` before passing. No fees or percentage breakdown. |
| `Card` | native div | Object surface only. No nested cards. |
| `List` | native ul | Direct ListRow children. Flat surface. |
| `ListRow` | native li, `trailing?: ReactNode` | Main identity in children, amount/state/action trailing; keep trailing content short enough for 360px. Use actual links/buttons for actions. |
| `Tabs<T>` | SegmentedControl props plus `children(value): ReactNode` | Controlled tab + panel composition. Arrow keys, Home/End and roving tabindex included. Disabled tabs are skipped. Panel changes reset child state. |
| `Dialog` | `open`, `onClose`, `title`, `children`, `className?` | Native modal: focus containment, inert background, Escape, backdrop dismissal and focus restoration. Trigger with an actual button. Controlled open state is required. |
| `ConfirmDialog` | Dialog props except children, `consequences`, `confirmLabel`, `onConfirm(): void / Promise<void>`, `danger?: boolean` | Required for destructive actions. State the concrete consequence. Cancel receives initial focus. Promise rejection keeps the dialog open with retryable error. While busy dismissal is blocked. |
| `BottomSheet` | Dialog props | Same semantics as Dialog, anchored to the lower edge with a safe-area inset. |
| `StickyActionBar` | native div | One price/selection summary and one primary action. Fixed below 861px; inline above. Reserves space at its DOM position; place it last after content. |
| `ToastProvider`, `useToast()` | provider children; hook returns `(message: ToastMessage) => void` | `{message, tone?: positive / negative / neutral, duration?: number}`. Default 5000ms, 0 persists. Dismiss button; pauses while hovered or focused; max four visible. Never put a critical required decision only in a toast. |
| `Skeleton` | native div, `width?`, `height?` | Match eventual content dimensions. Decorative; wrap a group in a labeled `role="status"` container. No shimmer. |
| `EmptyState` | `title`, `action?: ReactNode` | One phrase and at most one button/link. |
| `ProgressBar` | `value`, `max?` (100), `label`, `warning?` | Controlled remaining time or capacity. Values clamp to bounds; caller owns the clock. Set warning in last minute of a hold. |
| `ProgressRing` | ProgressBar props, `size?` (80), `children?` | Numeric seconds in children, e.g. `value={seconds} max={15}`. Does not generate or validate QR data. |
| `ResultMark` | `success: boolean` | Animated check/cross; decorative. Pair with text. |
| `ResultFlash` | `result: success / error / null`, `message`, `onComplete?` | 600ms scanner confirmation. Key by scan id so repeated equal results replay. Always retain the result in the scanner's normal content after the flash. |
| `PageHeader` | `title`, `description?`, `action?`, `back?` | One h1 per page; optional one-line description, one action, a real back link. |

```tsx
const toast = useToast();
<PageHeader title="Իմ տոմսերը" />
<Field label="Հյուրի անունը" error={error}>
  <Input value={name} onChange={e => setName(e.target.value)} />
</Field>
<StickyActionBar>
  <Price amount={totalAmd} />
  <Button variant="primary" loading={busy} onClick={buy}>Գնել տոմսը</Button>
</StickyActionBar>
// In buy, after a successful mutation:
toast({ message: 'Տոմսը հաստատված է։', tone: 'positive' });
```

## Tokens and motion

`styles/tokens.css` owns both palettes and all shared dimensions. Inter with Noto Sans Armenian fallback
is identical in both themes. Sizes: 12px secondary, 14px body, 18px section, 24px metric/mobile title,
28px desktop title. All figures are tabular. Spacing: 4/8/12/16/24/32/48px; 240px sidebar,
32px desktop and 16px mobile gutters; 8px objects, 6px controls, 44px targets.
Dark retains true black, #111 surfaces, white primary and lime data. Light retains #fbf7f8 ground,
white surfaces and raspberry #b8336a. Control boundaries are strengthened for visibility.
Themes change colors and native color-scheme only.

CSS utilities: `ui-page-enter` for route arrival (installed by Layout), `ui-crossfade` for keyed content
arrival. Menus/toasts/dialogs enter over 200ms, sheets 250ms, press/selection 150ms with ease-out.
Progress follows controlled values; result paths draw and the scanner flash lasts 600ms.
Reduced motion removes all animations and transitions while retaining data updates and timed dismissal.

## Integration boundaries

Shell reads an optional `activeWallet` address (or wallet object), falling back to wallets[0]; empty wallets
are safe. Missing `needsOnboarding` is false. Protected routes redirect to `/onboarding` when true.
R02 must replace `app/OnboardingPlaceholder.tsx` with its required profile form; it deliberately cannot
complete onboarding. Role links continue to derive from `user.roles`; locked role editing belongs to R01a/R08.
The shell owns search. A narrow compatibility selector hides the legacy catalog search label until R03
removes it; remove that selector as part of the catalog rewrite. Search submits to `/?q=…`.
Reset demo data lives at the bottom of the signed-in user disclosure and requires confirmation.

The seven page tickets still own their copy, data display and use of the new components. Existing page
forms and routes are retained; this ticket does not remove their fee breakdowns, change inventory or
implement the actual QR/payment/scanner flows.
