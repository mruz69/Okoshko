# Slotly — code map и технический аудит

> Рабочая карта `mruz69/Okoshko`: base `main` commit `845f10230f3dfd20a3b4b53902b8aaaf4904d2e5`; рабочая ветка `fix/client-brand-font-applies-to-headings` содержит стек PR #25–#36 и PR #38–#42 (26.12.2026).
 > Документ описывает фактическое содержимое Git и сверенные снимки Supabase Edge Functions. Production-конфигурация и удалённая БД всё ещё содержат зависимости, которые не воспроизводятся из Git.
> Обновлять после каждого существенного изменения архитектуры. Подробный перечень файлов важнее краткого README.

## 1. Карта верхнего уровня

```
/
├── frontend/                 React 18 + Vite 5 + Tailwind 3 Mini App
│   ├── src/
│   │   ├── main.jsx           Точка входа, выбор клиентского/owner приложения
│   │   ├── App.jsx             Клиентский сценарий записи и вкладки
│   │   ├── screens/            Клиентские экраны
│   │   ├── cabinet/            Кабинет владельца и его экраны
│   │   ├── components/         Общие UI-компоненты
│   │   ├── hooks/              Клиентские lifecycle/data hooks
│   │   ├── lib/                API, Supabase, бренд, темы, форматирование
│   │   ├── i18n/               Словари и термины клиентской части
│   │   └── index.css           Глобальные стили и дизайн-токены
│   ├── public/                 Статические ресурсы и копия документации
│   └── package.json            Зависимости и команды Vite
├── supabase/
│   ├── migrations/             Восемь SQL-миграций в main; PR #26, #30 и #38 добавляют три pending миграции; девять записей в удалённой истории
│   └── functions/              Шесть Edge Functions: client API, owner API, media, QR export, bot и notifications worker
├── docs/                       Документация, планы, PDF и скрипт сборки
├── Cabinet.jsx                 Устаревший/неподключённый корневой дубль кабинета
├── PROGRESS.md                 Журнал работ и ручной приёмки
└── README.md                   Краткое описание проекта
```

## 2. Запуск и маршрутизация приложения

- `frontend/src/main.jsx` — вызывает `initTheme()`, лениво импортирует `cabinet/Cabinet.jsx`, выбирает кабинет по Telegram `start_param === 'cabinet'` или query-параметру `?cabinet`; иначе запускает клиентский `App`.
- `frontend/src/App.jsx` — клиентский Mini App и композиционный слой. Читает стартовые параметры, собирает экраны и управляет вкладками/booking flow; на клиентской главной Shell снимает внешние отступы для full-bleed cover (PR #35).
- `frontend/src/hooks/useClientBootstrap.js` — Telegram ready/expand, bootstrap, загрузка business theme и extra data; cleanup игнорирует устаревшие ответы.
- `frontend/src/hooks/useClientBookings.js` — загрузка истории записей; request-id и cleanup блокируют устаревшие ответы после повторной загрузки/смены вкладки.
- `frontend/src/hooks/useClientNews.js` — загрузка новостей с cleanup устаревшего ответа.
- `frontend/src/hooks/useClientSlotAvailability.js` — загрузка слотов для записи и переноса; независимые request-id не дают старому ответу перезаписать более новый результат.
- `frontend/src/hooks/useClientReschedule.js` — перенос записи: подтверждение, вызов API, обработка конфликтов слота и обновление истории.
- `frontend/src/hooks/useClientBookingSubmit.js` — создание записи: запрос write access, вызов API, обработка конфликта слота, очистка выбора и переход к результату; наружу отдаёт сброс ошибки для повторного выбора слота.
- `frontend/src/cabinet/Cabinet.jsx` — owner-приложение. Собирает вкладки, мастера первичной настройки и раздел «Ещё» с вложенным стеком экранов.
- `frontend/src/cabinet/useCabinetBootstrap.js` — Telegram lifecycle, owner bootstrap, onboarding state, terminology/theme sync; защита от устаревших ответов при быстром переключении бизнеса.
- `frontend/index.html` — HTML shell.
- `frontend/vite.config.js`, `tailwind.config.js`, `postcss.config.js` — сборка и CSS pipeline.

### Потоки входа

1. Клиент: Telegram Mini App → `main.jsx` → `App.jsx` → `api()` → Supabase Edge Function → SQL RPC.
2. Владелец: Telegram Mini App со startapp `cabinet` → `main.jsx` → `cabinet/Cabinet.jsx` → `ownerApi()` → серверная функция владельца → `owner_api`/SQL RPC.
3. Медиа: экран владельца → `mediaApi.js` (подготовка файла на устройстве) → `rapid-processor` → проверка Telegram initData и прав владельца → Supabase Storage → SQL attach RPC.
4. Клиентская тема: bootstrap/public business → `brand.js` → CSS custom properties; выбранная тема кэшируется локально для быстрого первого рендера.

## 3. Клиентская часть — `frontend/src/screens/`

| Файл | Ответственность |
|---|---|
| `Home.jsx` | Главная страница бизнеса, сводная информация и переходы; beauty-specific tagline удалён (PR #35) |
| `ProfileHeader.jsx` | Обложка/логотип, название, контакты и действия связи; cover использует full-bleed контейнер Home (PR #35) |
| `Catalog.jsx` | Список услуг, выбор услуг, изображения и переход к записи |
| `Slots.jsx` | Выбор доступных дат/времени и повторная загрузка слотов |
| `Confirm.jsx` | Форма подтверждения записи и экран успешного результата |
| `MyBookings.jsx` | История и список записей клиента; кнопка отмены учитывает серверное поле `can_cancel` (PR #26) |
| `Status.jsx` | Информационный/служебный экран |
| `News.jsx` | Публичные новости бизнеса |
| `Reviews.jsx` | Публичные отзывы |
| `ReviewForm.jsx` | Создание/отправка отзыва |

## 4. Кабинет владельца — `frontend/src/cabinet/`

### Основные экраны и рабочие процессы

| Файл | Ответственность |
|---|---|
| `Cabinet.jsx` | Корневой owner shell, вкладки, загрузка контекста, вложенная навигация «Ещё»; перед мастером проверяет лимит бизнеса (PR #31); документация открывается отдельным settings view (PR #36) |
| `businessLimit.js`, `businessLimit.test.js` | Чистая проверка лимита создания бизнесов и Node unit-тесты (PR #31) |
| `Onboarding.jsx` | Первичное создание/настройка бизнеса |
| `Wizard.jsx` | Многошаговый мастер настройки; шаг графика проверяет активные дни и интервалы перед продолжением (PR #30) |
| `Bookings.jsx`, `BookingSheet.jsx` | Список записей и детальная карточка/действия |
| `Schedule.jsx` | Расписание, рабочие дни, блокировки и генерация доступности |
| `Services.jsx` | CRUD услуг, активность, изображения |
| `Clients.jsx` | Список и карточки клиентов |
| `Report.jsx`, `ReportCharts.jsx`, `ReportExpenses.jsx` | Метрики, графики и расходы; столбчатая и кольцевая диаграммы используют динамические owner theme color tokens (PR #32) |
| `NewsManage.jsx` | CRUD новостей и изображений; success feedback различает публикацию и сохранение черновика (PR #29) |
| `ReviewsManage.jsx` | Модерация/управление отзывами |
| `Share.jsx` | QR-постеры с фонами/слоганом, Canvas PNG, Telegram `downloadFile` и системный file-share; fallback открывает Telegram share chooser со ссылкой; QR placeholder нейтрален по отрасли (PR #33/#35) |
| `Settings.jsx` | Основные настройки, валюта и правила записи |
| `ProfileEdit.jsx`, `AboutEdit.jsx` | Контакты и описание бизнеса |
| `Plan.jsx` | Тариф и ограничения |
| `Integrations.jsx` | Интеграции |
| `Templates.jsx` | Шаблоны; шесть переменных вставляются кнопками, но placeholders остаются редактируемыми в textarea (SLOT-005) |
| `DocumentationViewer.jsx`, `docLink.js` | Встроенный same-origin PDF viewer в настройках, внешнее открытие и скачивание документации (PR #36) |
| `Appearance.jsx` | Внешний вид кабинета владельца (не клиентская тема) |
| `Design.jsx`, `BrandTheme.jsx`, `BrandPreview.jsx` | Клиентский бренд, дизайн и предпросмотр; компактный и полный предпросмотры синхронизируют surface/ink tokens с выбранным светлым/тёмным режимом; цены и текст карточек используют контрастный цвет (SLOT-009, PR #39/#40) |
| `ColorPicker.jsx`, `FontSelect.jsx`, `FontPicker.jsx` | Выбор цвета и шрифта |
| `MediaEditor.jsx` | UI редактора изображений |
| `backNav.js` | Telegram BackButton для вложенной owner-навигации |
| `themeSync.js` | Сохранение/восстановление темы кабинета и применение цветовых CSS-токенов для светлой/тёмной темы (PR #32) |
| `ownerThemeTokens.js`, `ownerThemeTokens.test.js` | Генерация и unit-тесты акцентных цветов кнопок, нижней панели и графиков (PR #32) |
| `config.js` | Имя owner Edge Function и username бота |
| `lib.js` | Owner API, ошибки, форматирование, ссылки и Telegram URL; `t.me/share/url` направляется через `WebApp.openTelegramLink` (PR #33) |
| `telegramShare.js`, `telegramShare.test.js` | Построение и unit-тесты Telegram share URL для ссылки записи (PR #33) |
| `mediaApi.js` | Клиентская подготовка и отправка/удаление изображений |
| `ui.jsx` | Общие элементы UI owner-кабинета |
| `frontend/src/components/Icon.jsx` | Монохромные SVG-иконки на `currentColor`, активный цвет управляется CSS/theme state |
| `ru.js`, `*Text.js` | Тексты и локальные словари кабинета |

## 5. Общие компоненты, библиотеки и стили

### UI
- `frontend/src/components/Icon.jsx` — набор/обёртка иконок.
- `frontend/src/components/Tabs.jsx` — нижняя навигация клиента.
- `frontend/src/components/ui.jsx` — Notice, Spinner, Button, BackLink и клиентские ошибки.
- `frontend/src/index.css` — глобальные правила, токены Slotly, client/owner темы, адаптивность и переопределения визуальной системы; PR #28 исправляет double-escaped dark-mode selector `.bg-slate-50/80`; PR #32 связывает primary buttons, owner navigation и charts с динамическими theme tokens; PR #41/#42 разделяют CSS текстовых полей и нативных checkbox/radio/range, задают нативный вид переключателям с акцентом темы; PR #42 применяет выбранный клиентский font token к заголовкам.

### Библиотеки
- `lib/runtimeConfig.js` — единый источник Supabase URL/anon key, безопасное построение URL Edge Function и fetch с ограничением времени.
- `lib/api.js` — HTTP helper клиентских действий (`dynamic-processor`), проверка JSON-контракта и ограничение времени запроса.
- `lib/supabase.js` — условное создание Supabase JS клиента из общего runtime config.
- `lib/brand.js` — нормализация и применение клиентской темы, шрифты, радиусы, контраст, cache.
- `lib/accent.js` — палитры, генерация оттенков и расчёт контраста.
- `lib/theme.js` — Telegram/system theme initialization.
- `lib/safeUrl.js` — allowlist/проверка внешних URL.
- `lib/format.js` — даты, slug и форматирование.
- `lib/startParams.js` — чистый разбор Telegram start_param для business slug и review deep link; покрыт `startParams.test.js`.
- `hooks/useClientBootstrap.js` — lifecycle загрузки клиента и применения business theme.

### Интернационализация
- `i18n/index.js` — выбор словаря и подстановка бизнес-терминов.
- `i18n/ru.js`, `home.js`, `news.js`, `reviews.js`, `profile.js`, `contacts.js`, `phone.js`, `reschedule.js`, `terms.js` — клиентские строки/терминология.
- На текущем срезе подключён только словарь `ru`; другие языки архитектурно не подключены.

## 6. Supabase и серверная сторона

### Edge Functions в Git
- `dynamic-processor/index.ts` — клиентский API. Снимок активной Supabase версии 7: Telegram initData HMAC, затем один RPC `client_api`.
- `bright-worker/index.ts` — owner API. Исходник активной версии 3 восстановлен из Supabase и затем исправлен в Git; текущая версия 4 задеплоена. Проверяет Telegram initData и вызывает `owner_api`.
- `rapid-processor/index.ts` — загрузка/удаление media и QR export; Supabase ACTIVE v6 (22.12.2026), включая усиленную проверку пути при удалении старого объекта.
- `rapid-responder/index.ts` — Telegram bot webhook; снимок активной версии 13 восстановлен из Supabase. PR #34 adds delivery confirmation for `/paysupport` and strict `/refund` parsing; PR #38 calls service-only `admin_refund_stars_subscription` only after Telegram confirms a refund. Deploy pending.
- `super-api/index.ts` — notification worker; снимок активной версии 7 восстановлен из Supabase.

**Важно:** восстановленные файлы — снимки развернутых функций, а не доказательство того, что их SQL/RPC зависимости полностью воспроизводимы из Git. После изменений исходников Edge Functions нужно явно деплоить соответствующую функцию; Git push сам по себе не обновляет Supabase.

### Telegram Stars refund synchronization (PR #38)
- `subscriptions.external_id` stores `telegram_payment_charge_id` and has a unique partial index for `provider='stars'`.
- `activate_subscription()` locks the business before inserting the Stars subscription. The refund RPC follows the same business-then-subscription lock order to avoid a refund/payment deadlock.
- After Telegram confirms `refundStarPayment`, `rapid-responder` calls service-role-only `admin_refund_stars_subscription(p_charge_id)`.
- The RPC marks the matching Stars row `cancelled`. If it was current, it restores the latest other unexpired subscription (including an earlier period extended by a later purchase); if none remains, it switches the business to Free. Refunding an older superseded charge leaves the newer entitlement intact.
- If Telegram reports `CHARGE_ALREADY_REFUNDED`, the bot retries DB synchronization safely. If synchronization fails after Telegram refund, it alerts the admin and does not claim that access was revoked.
- Node unit tests for `paymentOps` pass 5/5 locally. Migration and Edge Function deployment are pending; Deno check and test-DB validation are still required before production.

### Notification preferences / templates (live DB audit)
- `notification_templates.is_enabled` exists and `claim_due_notifications_base()` checks it when selecting message bodies.
- `owner_templates_list()` does not return `is_enabled`; `owner_template_save()` always writes `is_enabled=true`, so owners cannot manage this flag through the current UI/API.
- `claim_due_notifications_base()` filters `is_enabled` before preferring a business-specific template over the global template. A disabled business override can therefore be skipped in favor of the enabled global row; proper opt-out requires explicit disabled-override handling and marking pending outbox messages skipped.
- `Templates.jsx` offers six insertion chips but still permits manual placeholder editing in the textarea; `delay` is allowed by backend validation but not offered as a chip. Screenshot is needed before changing the editor interaction.

### Business deletion (live DB audit)
- No `business_delete` or business-archive RPC exists in the repository or live public SQL function list.
- `businesses` has 16 child-table foreign keys with `ON DELETE CASCADE`, including bookings, clients, reviews, notification outbox, notification templates, and subscriptions.
- Storage buckets (`slotly-media`, `slotly-qr-private`) are outside the relational cascade; deleting a business row alone would leave storage objects orphaned.
- A direct delete would erase payment/subscription history along with customer data. Implement only after choosing archive vs permanent erasure, payment-audit retention, and storage cleanup behavior. No production rows were changed.

### Payments / refunds (live DB audit)
- `supabase/functions/rapid-responder/paymentOps.js` and `.test.js` (PR #34) parse admin refund arguments; the edge handler only acknowledges `/paysupport` after Telegram confirms admin delivery.
- `pay_invoice_info`, `pay_my_businesses`, and `activate_subscription` are `SECURITY DEFINER`; `activate_subscription` locks the business row and uses a unique Stars charge index for idempotency.
- `effective_plan()` derives access from `businesses.plan` and `plan_expires_at`, not `subscriptions.status`. Therefore changing a subscription row to `cancelled` alone does not revoke Pro.
- PR #38 replaces the manual entitlement step: after Telegram confirms `refundStarPayment`, the bot invokes the service-role-only refund RPC. The migration and function deployment remain pending.
- `/paysupport` sends the issue to the admin but does not check Telegram's `{ok:true}` result before acknowledging the user.
- Read-only production counts: two Stars subscription rows are `cancelled` while their `current_period_end` is still in the future; two businesses have unexpired Pro. Their relationship to any historical refunds cannot be inferred safely. No rows were changed.

### Notification delivery (live DB audit)
- `booking_events_notify` trigger calls `trg_booking_events_notify()` after inserts into `booking_events`; it queues owner/client messages for booking cancellation and rescheduling.
- `super-api/index.ts` claims due notifications and sends Telegram messages; the live `slotly-notifications` cron runs every minute. Production outbox showed successful cancellation/reschedule deliveries in the last 30 days; older `no_channel` skips are expected when a client has no Telegram write permission.

### SQL миграции
В `main` представлены восемь миграций; PR #26, #30 и #38 добавляют три новые аддитивные миграции (будущие 9-я–11-я в Git; все ещё не применены к production):
- `20261217141826_move_btree_gist_to_extensions_schema.sql` — восстановленный источник перемещения `btree_gist` в `extensions`.
- `20261218123334_add_brand_text_color.sql` — хранение/валидация цвета текста темы бренда.
- `20261218124940_stage20_media_uploads.sql` — `services.image_url`, media prepare/attach RPC, owner action и публичный каталог; timestamp выровнен с удалённой историей.
- `20261219122154_client_service_image_urls.sql` — расширение публичного payload изображениями услуг.
- `20261220135440_set_search_path_on_helper_functions.sql` — фиксированный search_path для 11 helper-функций.
- `20261220135644_move_notification_worker_secret_to_vault.sql` — перенос секрета cron worker из SQL-команды в Supabase Vault.
- `20261220135714_reinstall_pg_net_in_extensions_schema.sql` — переустановка pg_net 0.20.4 с регистрацией extension в `extensions`.
- `20261224100000_client_cancel_availability.sql` (PR #26) — добавляет `can_cancel` в `my_bookings` по той же политике, что и `change_booking_status`; pending deployment.
- `20261224103000_onboarding_requires_work_day.sql` (PR #30) — серверная защита от завершения onboarding без активного рабочего дня; pending deployment.

В удалённой Supabase БД применено девять миграций. История содержит также `20261217141750_harden_definer_search_path_and_storage_writes`, исходный SQL которой пока не восстановлен в Git.

**Пробел воспроизводимости остаётся:** базовая миграция, создающая таблицы, роли и основные RPC (`owner_api`, `client_api`, `get_public_business`, `owner_ctx` и др.), отсутствует. Источник одной исторической security/storage migration тоже ещё не восстановлен. Полностью воспроизвести production БД из одного репозитория пока нельзя. Не создавать фиктивный baseline и не переигрывать миграции на рабочей БД; сначала получить точный schema dump и сверить миграционные хэши. Текущий read-only каталоговый снимок и подтверждённые ACL/RLS факты записаны в `docs/SCHEMA_REPRODUCIBILITY_AUDIT.md`.

## 7. Документация и автоматизация

- `README.md` — краткое описание, стек, деплой и секреты.
- `PROGRESS.md` — журнал изменений, состояние этапов и ручной приёмки.
- `docs/CODE_MAP.md` — предыдущая краткая карта; этот файл `/code_map.md` является расширенной актуальной картой.
- `docs/Documentation.md`, `OWNER_GUIDE.md` — пользовательская документация.
- `docs/PLAN_INDEX.md`, `PLAN_STAGE_20.md`, `PLAN_STAGE_21.md` — планы и критерии приёмки.
- `docs/build/build.sh`, `header.tex`, workflow `.github/workflows/docs-pdf.yml` — генерация PDF.
- `.github/workflows/frontend-build.yml` — тесты и production build на push в main и pull request.

## 8. Конфигурация и команды

В `frontend/package.json` доступны:
- `npm run dev` — локальный Vite dev server.
- `npm run build` — production build.
- `npm run preview` — локальный просмотр production build.

Доступен `npm test` на встроенном Node test runner; `lint`, `typecheck` и проверка форматирования пока отсутствуют. Проект — JavaScript/JSX без TypeScript в frontend.

Переменные сборки:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Секреты Telegram Bot Token и Supabase service/secret key не должны попадать в frontend env или bundle.

## 9. Найденные архитектурные долги и риски

Ниже — наблюдения по исходникам Git, а не утверждение, что каждый пункт уже вызывает production-инцидент.

### P0 — сначала установить достоверный серверный контракт
1. **Исходники серверных API восстановлены, аудит продолжается.** `dynamic-processor`, `bright-worker`, `rapid-processor`, `rapid-responder` и `super-api` представлены в Git; снимки функций восстановлены из активных версий Supabase. Проверены основные RPC entry points, ACL и security-definer поверхность; полные контрактные тесты ещё нужны.
2. **Нет baseline и одной исторической миграции.** В Git восстановлена миграция `btree_gist`, timestamp media migration выровнен; но baseline и исходник `harden_definer_search_path_and_storage_writes` отсутствуют.
3. **Дублируется знание о серверном контракте.** Frontend API, owner API, media Edge Function и SQL RPC пока формируют разные транспортные уровни. Нужен единый описанный контракт actions, payload, response и ошибок.

### P1 — структура и поддерживаемость
4. **Два owner entry-компонента.** Корневой `/Cabinet.jsx` — старый альтернативный кабинет; активная точка входа импортирует `frontend/src/cabinet/Cabinet.jsx`. Старый файл легко принять за актуальный и случайно исправлять не тот код. После проверки ссылок/истории удалить или явно архивировать.
5. **Слишком крупные orchestration-компоненты (рефакторинг продолжается).** Bootstrap, стартовые параметры, история записей, новости и получение доступных слотов вынесены в отдельные hooks/modules. В `App.jsx` остаются отмена записи и навигация; submit и reschedule выделены в отдельные hooks. загрузка контекста owner вынесена в `cabinet/useCabinetBootstrap.js`, но маршрутизация и меню пока остаются в `Cabinet.jsx`. Следом выделить клиентские booking actions и owner shell только с сохранением API-контрактов.
6. **Разделённые API клиенты (частично исправлено).** `api.js` возвращает объект с `status/ok/error`, `ownerApi()` бросает `ApiError`, `mediaCall()` бросает обычный `Error`. Общий config, timeout helper и JSON validation уже используются всеми тремя клиентами; полная унификация error contract отложена до завершения контрактных тестов.
7. **Конфигурация (частично исправлено).** Supabase URL/key и построение URL функций централизованы в `lib/runtimeConfig.js`; жёсткий production fallback из `mediaApi.js` удалён. Имена функций и bot username пока остаются в доменных config-файлах.
8. **i18n неоднородна.** Клиент использует вложенные словари, owner — отдельный плоский `ru.js` и набор `*Text.js`; locale фактически только ru. Нужно унифицировать ключи, fallback и проверки полноты переводов.
9. **Много ответственности в глобальном CSS.** `index.css` содержит client и owner стили/темы вместе. Следующий шаг — выделить tokens/base/components и удалить устаревшие/переопределённые правила после анализа каскада.
10. **Бизнес-логика и представление тесно связаны.** Форматирование дат/денег, Telegram SDK и API используются непосредственно из экранов; вынести доменные функции и side effects в отдельные слои.

### P2 — качество и гигиена репозитория
11. **Тестовая база (частично исправлено).** Добавлены `node:test` тесты дат, группировки слотов, корзины, plural, slug и Telegram start/review deep links; CI запускает их на push в main и PR. Lint/typecheck и интеграционные тесты booking/media пока отсутствуют.
12. **Подозрительные остатки/имена файлов.** Неверно названный `frontend/.env.example.` уже удалён, корректный `frontend/.env.example` добавлен. Ещё требуют проверки `frontend/src/screens/Test` и `docs/build/Test` (пустые placeholders), `docs.zip` (дубликат документации) и старый корневой `Cabinet.jsx`.
13. **Потенциально опасные fallback/ошибки (исправлено частично).** `todayIn()` теперь формирует дату по timezone через `formatToParts`, а при неверной зоне использует локальную календарную дату устройства вместо UTC. Клиентский API проверяет форму JSON-ответа; все Edge Function запросы ограничены по времени (20 секунд, media — 60 секунд). Нужны тесты API контрактов с сервером.
14. **StrictMode и side effects (исправлено частично).** Bootstrap effect клиента теперь игнорирует устаревшие ответы после cleanup; сами read-only запросы при dev StrictMode всё ещё могут повториться. Нужна проверка идемпотентности других эффектов.
15. **Сборка не равна функциональной приёмке.** Vite build подтверждает компиляцию, но не Telegram iOS/Android, корректность серверных контрактов, реальную загрузку файлов и календарные edge cases.

## 9.1. Выполненные исправления текущего аудита
- `runtimeConfig.js` централизует Supabase URL/key и ограничивает время Edge Function запросов; клиентский API валидирует JSON response.
- `todayIn()` больше не использует UTC как fallback для бизнес-даты; bootstrap effect игнорирует устаревшие ответы.
- У 11 helper-функций зафиксирован `search_path`; после проверки Supabase Advisor перестал показывать `function_search_path_mutable`.
- Снимок каталога 22.12: 31 таблица `public`, у всех включён RLS; публичных views нет. В `public` обнаружено 164 функции, из них 143 `SECURITY DEFINER`; для всех 143 задан `search_path`, `anon` и `authenticated` не имеют EXECUTE, 137 доступны `service_role`.
- `pg_net` 0.20.4 переустановлен с регистрацией в `extensions` по официальной процедуре Supabase. Очередь запросов перед миграцией была пуста; краткоживущая таблица ответов была пересоздана.
- Секрет scheduled notification worker сохранён в Supabase Vault; cron-команда читает `vault.decrypted_secrets`, inline-секрета в `cron.job.command` больше нет. Последний cron run завершился `succeeded`.
- 12 таблиц с RLS без policies проверены: у `anon`, `authenticated` и `service_role` нет прямого SELECT grant. Это deny-by-default таблицы, используемые через ограниченные server-side RPC; advisory уровня info не трактуется как открытый доступ.
- На последней проверке `get_issues` вернул ноль warning/critical issues.

## 10. План безопасного рефакторинга

Порядок специально выбран так, чтобы сначала обеспечить наблюдаемость и тесты, а не переписывать всё сразу.

1. **Сверка runtime и исходников (P0, частично выполнено):** исходники всех пяти активных Edge Functions представлены в Git; проверены RPC entry points, ACL/security-definer surface и часть helper-функций. Секрет уведомлений вынесен в Vault, cron run проверен. Остаётся восстановить исходник исторической security/storage migration и проверить bot/worker runtime контракты.
2. **Воспроизводимость БД:** восемь миграций представлены в main; две новые аддитивные миграции подготовлены в PR #26 и PR #30, но отсутствуют baseline и одна историческая migration source. Получить точный schema dump, сравнить с history/hash и только затем добавить воспроизводимую baseline/forward chain.
3. **Тестовая основа:** базовый `node:test` и CI test/build уже добавлены; расширить покрытие timezone, API wrappers и критических booking/media flows, затем добавить ESLint и статические проверки.
4. **Единый транспорт:** унифицировать fetch, auth initData, timeout/abort, JSON parsing, error mapping, observability; сохранить совместимость ответов.
5. **Разделение клиентского App (начато):** bootstrap hook и парсер Telegram start params вынесены; далее выделить booking flow, bookings/reschedule, news/reviews; оставить App композиционным слоем.
6. **Разделение owner shell:** отделить навигацию/route stack, bootstrap/context, plan summary, feature access и экранные компоненты.
7. **Унификация конфигурации и i18n:** один env/config модуль; общий формат словарей и проверка отсутствующих ключей.
8. **CSS cleanup:** инвентаризация токенов, дублей и переопределений; затем поэтапное разделение client/owner CSS.
9. **Чистка дерева:** удалить/переименовать orphan artifacts после проверки ссылок и истории, обновить README и карту кода.
10. **Ручная регрессия:** Telegram Android/iOS, client booking/cancel/reschedule, owner CRUD, plan gating, media upload/replace/remove, deep links, timezones.

### Правила проведения рефакторинга
- Маленькие тематические изменения; один понятный commit на логическую задачу.
- Не менять схему/SQL/RPC без проверки всех зависимостей и migration history.
- Не удалять старые файлы только по подозрению на неиспользуемость — сначала проверить импорты, deployment и историю.
- Сохранять текущий production API contract до готовности обеих сторон к совместному релизу.
- После каждого шага: build + тесты + проверка diff; затем production deploy и отдельная ручная проверка Telegram, если затронут runtime UX.
- Не считать READY-деплой доказательством ручной проверки приложения.

## 11. Чего эта карта не утверждает

- Она не является полной картой удалённой Supabase БД: исходный baseline и одна историческая security/storage migration отсутствуют в Git.
- В репозитории есть `rapid-responder` webhook, но отдельный исходник/деплой Telegram bot service не найден.
- Она не подтверждает все production env values и runtime поведение; проверены только перечисленные в разделе 9.1 факты.
- Все подозрения из раздела 9 нужно превращать в конкретные задачи после проверки, а не исправлять массовыми заменами.

## 12. Точка актуальности

- Repository: `mruz69/Okoshko`
- Branch: `fix/client-brand-font-applies-to-headings` (PR #42 stacked on PR #41; PR #41 stacked on PR #40; PR #40 stacked on PR #39; PR #39 stacked on PR #38; PR #38 stacked on PR #36; PR #25–#36 remain open)
- Code state commit: `0c9e2a42c71768a1e7cb03472291e4c075c0242b` (native control appearance + client font inheritance/preview token).
- Audited paths: весь Git tree; выборочно прочитаны entry points, API clients, core owner/client components, все пять активных Edge Functions, миграции, удалённая migration history, SQL helper/API functions, ACL/RLS и Supabase Advisors.
