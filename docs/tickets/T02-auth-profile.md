# T02 — Вход, профиль, KYC հայտ, Նամակներ

Блокеры: T01. Параллельно с T03–T08.

Прочитать: `docs/spec/frontend.md` (разделы 4, 5, 7, 9), `GLOSSARY.md`, `web/src/store/types.ts`, экраны входа и профиля в `mvp/app.js`.

## Что сделать

- `src/auth/google.ts`: Google Identity Services (скрипт `https://accounts.google.com/gsi/client`), если задан `VITE_GOOGLE_CLIENT_ID`; декодирование JWT (email, name, picture). Без Client ID — модальное окно «email + имя».
- `src/auth/wallet.ts`: Wallet Standard (`@wallet-standard/app`, `getWallets()`), только кошельки с `solana:` chains и `standard:connect`; Phantom и MetaMask в списке, если установлены; если ни одного — понятное сообщение со ссылками на установку. `connect`, `disconnect`, `signMessage` через `solana:signMessage`. `confirmPayment(user, text)`: для внешнего кошелька настоящая подпись, для встроенного — имитация.
- `/login`: «Մուտք Google-ով», «Միացնել դրամապանակ» (Phantom / MetaMask), блок демо-аккаунтов.
- `/profile`: email, имя, способ входа, встроенный кошелёк и привязанные внешние (привязать / отвязать), баланс mock-USDC и ֏, пополнение, «սպասում է վճարման» (удержанные выплаты по мероприятиям), подача **KYC հայտ** (название организации, ՀՎՀՀ, контакт, описание) и её статус.
- `/inbox` «Նամակներ»: список писем, непрочитанные, письмо о покупке со ссылкой на `/t/:token`.
- `UserMenu` в топбаре уже есть из T01 — доработать только его содержимое, если нужно.

## Владение файлами

`src/auth/**`, `src/pages/auth/**`, `src/pages/profile/**`, `src/pages/inbox/**`, `src/app/UserMenu.tsx`.

## Чек-лист

- Без Client ID: вход с введённым email показывает этот email в меню и профиле; создаётся встроенный кошелёк.
- С установленным Phantom: подключение показывает реальный адрес; привязка к Google-аккаунту работает.
- Пополнение меняет баланс в топбаре. KYC հայտ попадает в store (админская страница — T08).
- typecheck, test, build проходят.
