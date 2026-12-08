# Приёмка TicketChain для защиты

Ветка `codex/ticket-studio`. Исходное состояние зафиксировано коммитом `1329e70`. [Запущенная версия](http://127.0.0.1:4191/) использует локальные демо-аккаунты. Команды запуска и последовательность показа приведены в [README](README.md).

## Сверка с макетами

В комплекте `C:\Diploma\output\TicketChain-studio-02` есть карта страниц и 119 изображений экранов и состояний. До изменений открыли исходную версию и сопоставили маршруты с семью разделами комплекта. Финальная проверка состояла из проходов по сценариям и визуального сравнения выбранных состояний на десктопе и телефоне. Пиксельная идентичность всех 119 состояний не измерялась.

| Раздел макетов | Что было в исходной версии | Что доведено для показа |
| --- | --- | --- |
| Главная и афиша, 9 | Светлая полноэкранная композиция и бумажный билет уже были. Положение корешка зависело от каждого движения прокрутки. | Разрыв по перфорации, автоматический переход к описанию, кольца внутри билета. Поиск, пустая выдача, категории, английские названия и переход из киноколлекции к конкретному сеансу. |
| Событие, покупка и вторичный рынок, 23 | Постер, выбор мест, расчёт стоимости заказа, оплата, результат и рынок уже имели свои экраны. Старый лимит учитывал другие билеты пользователя. | Подписи и иконки даты и площадки, строки цен, 40 мест на заказ, раскрываемый состав большого заказа. У каждого лота собственные цена, место и адрес деталей. |
| Аккаунт и билеты, 41 | Профиль, QR, ссылки, основа перепродажи, передача и состояния приглашений уже работали. Одинаковые события повторялись в списке. | Группы по ID события с действиями для каждого места, история передач с отступами, продажа и снятие, просмотр купленного билета и переход к первичной продаже. |
| Организатор, контролёр, администратор, 31 | Существовали ролевые кабинеты, таблицы и многошаговая форма. Загрузки собственной обложки с локальным сохранением не хватало. | Загрузка, проверка, предпросмотр и публикация. Фокус при переходе между шагами на телефоне, иконки действий и названия архивных событий в журнале. |
| Доступ и почта, 8 | Вход, методы авторизации, демо-роли, меню, онбординг, входящие. | Локальный вход для защиты, ссылки из почты и принятие приглашения, согласованное отображение даты. |
| Системные, 4 | 403, 404, витрина и подтверждение сброса уже существовали. | Общие уведомления с очередью, счётчиком повторов и доступными кнопками закрытия. |
| Мобильные, 3 | Предусмотрены адаптивные карточки билета, перепродажи и передачи. | Пройдены формы и результаты на 390 px, включая кнопки, отступы и содержимое после перезагрузки. |

**Без отдельного статического макета** оформлены раскрытие 40 мест в заказе, повтор одного уведомления, загрузка и ошибка файла обложки, несколько мест в одной группе и фиолетовые кольца. Для них использованы компоненты и отступы соответствующих соседних экранов. Новый тайминг разрыва задан в последнем ТЗ.

## Результаты проверки

| Проверка | Действие и наблюдаемый результат |
| --- | --- |
| Главная | В Edge/Chromium при 90 px колесом билет оставался целым. После перехода порога и остановки ввода разрыв продолжался по таймеру 1,3 с и открывался блок о платформе. Возврат наверх не запускал повтор. Проверены последовательность дельт тачпада и touch-жесты при ширине 390 px. При reduced motion один экран со статичным билетом, без WebGL и разрыва. |
| Афиша | Шесть категорий, поиск и пустой результат. Dune: Part Three и Avengers: Doomsday открывают описание и страницу с доступной схемой мест. На собранной версии дополнительно открыты Interstellar, Swan Lake и Hans Zimmer Live, изображения загрузились с локального адреса. |
| 40/41 | Свободный вход на Hans Zimmer Live: после 39 нажатий «плюс» отображалось 40; кнопка добавления отключилась. Количество проверено в заказе и диалоге, после оплаты получены 40 уникальных ID. На схеме Interstellar выбраны 40 мест, остальные свободные места стали недоступны для выбора, в раскрытом заказе перечислены 40. |
| Повторная проверка при подтверждении | Попытка создать бронь на 41 вернула `LIMIT`. В отдельной браузерной фикстуре в сохранённую бронь записали 41 место. Открытие checkout показало ошибку, кнопка оплаты отключена, вызов подтверждения также вернул `LIMIT`. |
| Уведомления | Три одинаковых сообщения дали одну строку со счётчиком ×3. Из четырёх разных сообщений показаны три; после закрытия одного появилось четвёртое. Наблюдение за DOM зафиксировало максимум три. На 390 px уведомления помещались в экран. |
| Перепродажа | Арам выставил B9 за 5 500 ֏ и B10 за 6 900 ֏ на одно событие. Обе цены и оба места совпали в соответствующих деталях после обновления. Отдельное действие открыло страницу первичной продажи. После снятия B9 остался у Арама, лот исчез, прежний адрес лота показал недоступность. Лилит купила B10 по его цене, ID сохранился. |
| Email, QR и ссылка | Арам отправил B9 на `lilit@example.test`, скопировал ссылку и обновил страницу. Проверили ожидание, отзыв и исчезновение кнопки принятия. Лилит приняла новое приглашение из входящих. Билет с тем же ID появился у неё и исчез у Арама. QR загрузился по кнопке, новая скопированная ссылка открылась, прежняя перестала действовать. На 390 px измерены боковые отступы 18 px. |
| Событие организатора | На 1440 и 390 px пройдены форма, выбор JPG, предпросмотр, публикация, поиск в каталоге и страница события после обновления. SHA-256 сохранённой обложки совпал в предпросмотре, каталоге и деталях. Проверено отклонение файла свыше 5 МБ и неподдерживаемого содержимого. |
| Роли и навигация | Проверены экраны входа, права доступа, профиль, входящие, кабинеты, вкладки управления событием, журнал и детали записи, KYC, список ролей и 404. Для контролёра просмотрено состояние до открытия входа. |
| Сборки | `npm test` — 93 из 93 тестов. `npm run build:demo` и `npm run build` завершились успешно вместе с TypeScript. Собранный демо-клиент проверен в отдельной браузерной сессии: главная, пять событий, вход и группа билетов, без ошибок страницы, отсутствующих ресурсов и запросов к `/api/studio`. |

## Границы показа

- Телефон и тачпад проверены эмуляцией ввода в Chromium. Физические устройства, Safari и Firefox отдельно не проверялись.
- При запуске через `npm run demo` обмен между тестовыми аккаунтами работает в одном браузерном профиле на одном origin. Настоящая почтовая доставка, вход через внешние Google/кошелёк и работа камеры с физическим билетом в этом прогоне не проверялись. В исходном режиме с общей базой проверен ответ его существующего API. Новый прикладной сервер для защиты не добавлялся.
- Офлайн-пропуск, выпуск и проверка QR-подписей, PIN и обработка прохода сохранены. Повторная ручная проверка офлайн-пропуска исключена по просьбе владельца проекта.
- У загруженных через форму изображений браузерное хранение, о чём сообщает поле загрузки. Для учебных событий используются локальные иллюстрации и фотографии с атрибуцией в футере. Для Doctor Doom использована фотография косплея. Карточка с точным именем Hascinler в исходном каталоге отсутствовала; обновлена обложка существующей Hans Zimmer Live. Для React Bits предоставленной команды оказалось достаточно.

## Изменённые файлы

Пути относительно корня репозитория. Обозначения Git: A — добавлен, M — изменён, D — удалён, R — перенесён. Переносы показывают исходный и конечный пути.

<details>
<summary>Полный список путей</summary>

```text
M	web/.gitignore
M	web/README.md
M	web/index.html
M	web/package-lock.json
M	web/package.json
A	web/public/fonts/Inter-LICENSE.txt
A	web/public/fonts/NotoSansArmenian-LICENSE.txt
A	web/public/fonts/fonts.css
A	web/public/fonts/inter-latin-wght-normal.woff2
A	web/public/fonts/noto-sans-armenian-armenian-wght-normal.woff2
M	web/public/images/cinema/batman-poster.jpg
A	web/public/images/cinema/doom-poster.jpg
M	web/public/images/cinema/dune-poster.jpg
A	web/public/images/cinema/dune-three-poster.jpg
M	web/public/images/cinema/interstellar-poster.jpg
M	web/public/images/cinema/oppenheimer-poster.jpg
A	web/public/images/studio/cherry-orchard.jpg
M	web/public/images/studio/concert.jpg
A	web/public/images/studio/festival.jpg
M	web/public/images/studio/swan.jpg
A	web/public/licenses/react-bits.txt
M	web/src/app/Footer.tsx
M	web/src/app/Layout.tsx
M	web/src/app/UiShowcase.tsx
M	web/src/components/EventArtwork.tsx
M	web/src/components/SeatMap.tsx
M	web/src/components/payment/PaymentDialog.tsx
A	web/src/components/ui/index.ts
A	web/src/entities/event/index.ts
A	web/src/entities/event/model/coverId.ts
A	web/src/entities/event/model/coverStorage.ts
A	web/src/entities/event/model/limits.ts
A	web/src/entities/event/model/useCoverUrl.ts
A	web/src/entities/event/ui/EventArtwork.tsx
A	web/src/entities/ticket/index.ts
A	web/src/entities/ticket/model/grouping.test.ts
A	web/src/entities/ticket/model/grouping.ts
A	web/src/entities/ticket/model/presentation.ts
A	web/src/entities/ticket/orderLimit.ts
A	web/src/features/create-event/index.ts
A	web/src/features/create-event/model/prepareCover.ts
A	web/src/features/create-event/ui/EventCoverField.tsx
R080	web/src/pages/organizer/EventForm.tsx	web/src/features/create-event/ui/EventForm.tsx
A	web/src/features/resale/index.ts
R064	web/src/components/resale/presentation.ts	web/src/features/resale/model/presentation.ts
R097	web/src/components/resale/ListTicketPanel.tsx	web/src/features/resale/ui/ListTicketPanel.tsx
A	web/src/features/resale/ui/ListingDetails.tsx
A	web/src/features/resale/ui/ListingMenu.tsx
R096	web/src/pages/market/ResaleCheckout.tsx	web/src/features/resale/ui/ResaleCheckout.tsx
R081	web/src/pages/market/market.css	web/src/features/resale/ui/resale.css
M	web/src/pages/admin/DashboardPage.tsx
M	web/src/pages/admin/KycPage.tsx
M	web/src/pages/admin/UsersPage.tsx
M	web/src/pages/admin/admin.css
M	web/src/pages/admin/shared.tsx
M	web/src/pages/auth/InboxPage.tsx
M	web/src/pages/auth/LoginPage.tsx
M	web/src/pages/auth/ProfilePage.tsx
M	web/src/pages/auth/auth.css
M	web/src/pages/catalog/CatalogPage.tsx
M	web/src/pages/catalog/CheckoutPage.tsx
M	web/src/pages/catalog/CinemaCollection.tsx
M	web/src/pages/catalog/EventPage.tsx
M	web/src/pages/catalog/TicketTearHero.tsx
M	web/src/pages/catalog/cinema.ts
M	web/src/pages/catalog/shared.tsx
M	web/src/pages/catalog/studio-booking.css
A	web/src/pages/catalog/studio-program.css
D	web/src/pages/market/ListingMenu.tsx
M	web/src/pages/market/MarketPage.tsx
M	web/src/pages/market/studio-market.css
M	web/src/pages/organizer/EventPage.tsx
M	web/src/pages/organizer/NewEventPage.tsx
M	web/src/pages/organizer/organizer.css
M	web/src/pages/organizer/shared.tsx
M	web/src/pages/tickets/EmailTicketPage.tsx
M	web/src/pages/tickets/LiveQr.tsx
M	web/src/pages/tickets/SouvenirsPage.tsx
M	web/src/pages/tickets/TicketPage.tsx
M	web/src/pages/tickets/TicketsPage.tsx
M	web/src/pages/tickets/TransferHistory.tsx
M	web/src/pages/tickets/TransferInvitePage.tsx
M	web/src/pages/tickets/TransferPage.tsx
M	web/src/pages/tickets/account.css
M	web/src/pages/tickets/shared.tsx
M	web/src/pages/tickets/tickets.css
A	web/src/shared/lib/yerevanDate.ts
R081	web/src/components/ui/FilterPopover.tsx	web/src/shared/ui/FilterPopover.tsx
R098	web/src/components/ui/README.md	web/src/shared/ui/README.md
R100	web/src/components/ui/RoleSwitch.tsx	web/src/shared/ui/RoleSwitch.tsx
R091	web/src/components/ui/index.tsx	web/src/shared/ui/index.tsx
R100	web/src/components/ui/r09-controls.css	web/src/shared/ui/r09-controls.css
A	web/src/shared/ui/react-bits/LICENSE.md
A	web/src/shared/ui/react-bits/MagicRings.css
A	web/src/shared/ui/react-bits/MagicRings.d.ts
A	web/src/shared/ui/react-bits/MagicRings.jsx
A	web/src/shared/ui/react-bits/README.md
R096	web/src/styles/ui.css	web/src/shared/ui/ui.css
R100	web/src/components/ui/ui.test.tsx	web/src/shared/ui/ui.test.tsx
A	web/src/store/demo.ts
M	web/src/store/index.ts
M	web/src/store/local/events.ts
M	web/src/store/local/index.ts
M	web/src/store/local/purchase.ts
M	web/src/store/local/resale.ts
M	web/src/store/local/runtime-inputs.test.ts
M	web/src/store/local/store.test.ts
M	web/src/store/local/transfers.test.ts
M	web/src/store/seed.ts
M	web/src/store/shared.ts
M	web/src/store/types.ts
M	web/src/styles/cinema.css
M	web/src/styles/foundation.css
M	web/src/styles/studio.css
M	web/vite.config.ts
A	web/ACCEPTANCE.md
```

</details>
