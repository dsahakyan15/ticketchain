# R01b — Дизайн-система, анимации, оболочка

Блокеры: нет. Параллельно с R01a. Блокирует R02–R08.

Прочитать: `docs/audit/2026-11-29-ux-audit.md` (весь, особенно 1–3), `.taste-skill/notes.md`, `.taste-skill/dark|light/direction.json`, `.agents/skills/design-taste-frontend/SKILL.md` и его `references/` (layout, type, colour, motion, tells, app-screens), текущие `web/src/styles/**`, `web/src/app/**`.

## Что сделать

- **Токены** в `src/styles/tokens.css`: цвета обеих тем, один шрифтовой стек (Inter + Noto Sans Armenian) для обеих тем, шкала отступов и радиусов, тени, `tabular-nums` для цифр, длительности и easing анимаций, `prefers-reduced-motion`. Тема меняет только цвета — подпись в сайдбаре больше не сдвигается.
- **Компоненты** в `src/components/ui/` (типизированные, без внешних UI-китов): Button (primary / secondary / ghost / danger, loading), IconButton, Field + Input + Select + SegmentedControl, Badge / StatusPill, Price (только итог, формат ֏ с неразрывным пробелом), Card, List / ListRow, Tabs, Dialog + ConfirmDialog (с текстом последствий), BottomSheet, StickyActionBar (нижняя панель главного действия на мобильном), Toast (провайдер + `useToast`), Skeleton, EmptyState, ProgressRing и ProgressBar (для QR и брони), ResultFlash (полноэкранная вспышка для сканера), PageHeader. Небольшая страница-витрина `/dev/ui` только в dev-режиме.
- **Анимации**: утилиты и CSS для fade/slide переходов страниц, раскрытия меню, появления тостов и шитов, scale при выборе, crossfade содержимого, анимированной галочки и креста.
- **Оболочка**: сайдбар без «Վերականգնել դեմո տվյալները» (переезжает в меню пользователя, с ConfirmDialog); один поиск (в топбаре на десктопе, на мобильном — иконка, которая раскрывает поле); топбар показывает **активный кошелёк** (поле из R01a, до его мержа — `wallets[0]`) и баланс в ֏ (USDC мелко); мобильная навигация — нижний таб-бар по ролям или выезжающее меню, аккуратная шапка на 360px; меню пользователя с анимацией. Если `user.needsOnboarding`, все защищённые маршруты ведут на `/onboarding` (страницу делает R02; здесь только маршрут-заглушка и редирект).
- Существующие страницы не переписывать, но они должны продолжать компилироваться и выглядеть не хуже.

## Владение файлами

`web/src/styles/**`, `web/src/components/ui/**`, `web/src/app/**`, `web/index.html`. Store не трогать.

## Готово, когда

typecheck, test, build проходят; оболочка проверена на 360/390/768/1280/1440 в обеих темах без горизонтального скролла; переключение темы ничего не сдвигает. В отчёте — список компонентов с пропсами и правила использования (его получат R02–R08).
