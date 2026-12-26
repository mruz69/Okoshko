# PROGRESS.md

> Рабочий журнал проекта. Источник требований: `Okoshko_TZ_v2.md`.
> Обновляется в конце каждого этапа. В новом чате загрузи в проект оба файла, и работа продолжится с нужного места.

## Текущий статус

**Текущий UI/UX-план: этап 21 — техническая проверка медиа продолжена; внешняя приёмка Android/iOS и реальные upload/replace/remove остаются отдельными задачами.** Этапы 19–20 реализованы; визуальные проходы PR #13–#16 в `main`. Последняя проверка `rapid-processor`: ACTIVE v6; production frontend alias `https://okoshko-mruz69.vercel.app`. В Supabase проверены ограничения bucket, ACL RPC и отказ в доступе для тестового не-владельца. В логах за последние 24 часа обнаружены 2 POST-запроса к `rapid-processor` со статусом 200; по логам нельзя подтвердить, что это были загрузки новостей/услуг. В удалённой Supabase migration history 9 записей; в `main` 8 SQL-файлов. PR #26, PR #30 и PR #37 добавляют три новые аддитивные миграции (будущие 9-я–11-я в Git; все ещё не применены). Один исторический источник и базовый schema baseline всё ещё отсутствуют.

## Последняя работа по UI/UX

- 26.12.2026: security review PR #37 / SLOT-020: production default privileges for public functions include EXECUTE to `anon` and `authenticated`. In migration `20261224110000_notification_template_preferences.sql` explicitly revoked those roles and PUBLIC from new SECURITY DEFINER functions `owner_template_toggle`/`owner_act_template_toggle`; EXECUTE granted only to `service_role`. SQL migration still pending isolated validation and production approval.



- 24.12.2026: SLOT-017 — уточнён путь синхронизации возврата. `activate_subscription` сохраняет `telegram_payment_charge_id` в `subscriptions.external_id`, помечает предыдущую активную подписку `expired` и продлевает `businesses.plan_expires_at`. `effective_plan()` читает именно `businesses.plan/plan_expires_at`, поэтому смены `subscriptions.status` недостаточно. Безопасный refund RPC должен найти платёж по `provider='stars' + external_id`, идемпотентно пометить его `refunded`, и если это текущая активная подписка — восстановить последнюю ещё действующую не возвращённую Stars-подписку либо перевести бизнес на Free. Исторический возврат не должен снимать более поздний Pro. Production не менялся; реализация и deploy требуют отдельного теста.


- 24.12.2026: SLOT-020 — добавлены переключатели включения/отключения каждого из пяти редактируемых Telegram-шаблонов. Новое действие `template_toggle` создаёт business override при необходимости, сохраняет Free-лимит одного собственного шаблона, а редактирование текста больше не включает выключенный шаблон автоматически. В `claim_due_notifications_base` выбор business override теперь происходит до проверки `is_enabled`: отключённый override возвращает пустое тело, и worker помечает сообщение `skipped: template_disabled`, не подставляя global fallback. Миграция `20261224110000_notification_template_preferences.sql` подготовлена в PR #37, в production не применялась; SQL-тест на отдельной БД не выполнен: создание Supabase test branch требует отдельного подтверждения стоимости. GitHub Actions run для latest head не появился; Vercel Preview READY только для UI-коммита `8ef14fc`, более поздние коммиты ограничены `build-rate-limit`.


- 24.12.2026: SLOT-013 — проверен активный owner bottom nav: все `Icon.jsx` SVG используют `stroke="currentColor"` без цветных заливок, неактивные элементы наследуют нейтральный цвет, активный элемент наследует динамический `--owner-accent` (PR #32). Дополнительный код не потребовался; GitHub Actions run #75 и Vercel Preview READY, остаётся визуальная проверка light/dark в Telegram.


- 24.12.2026: SLOT-005 — проверен текущий редактор шаблонов: есть 6 кнопок-переменных, но поле текста позволяет вручную менять/вводить placeholders; `delay` разрешён backend-валидатором, но не представлен кнопкой выбора. Изменения не вносил до сверки с нужным скриншотом, который пользователь обещал для этой формы.

- 24.12.2026: SLOT-020 — read-only аудит настроек уведомлений: в `notification_templates` уже есть `is_enabled`, но `owner_templates_list` не возвращает его, `owner_template_save` принудительно ставит `true`, а `claim_due_notifications_base` отфильтровывает disabled до выбора business override и может упасть обратно на global template. Для корректных переключателей нужно изменить SQL выбор шаблона/skip-поведение и определить список безопасно отключаемых типов; production не менялся.


- 24.12.2026: SLOT-003 — проведён read-only аудит удаления бизнеса. В Git и production SQL нет `business_delete`/archive RPC. Удаление строки `businesses` каскадно затронет 16 связанных таблиц, включая bookings, clients, reviews, notification outbox и subscriptions; объекты в Storage в этот FK cascade не входят и останутся без отдельной очистки. Поэтому простое `DELETE` потеряет историю платежей и оставит media objects. Нужна отдельная безопасная схема (архив/полное удаление, сохранение платёжного аудита, очистка Storage); никаких данных не меняли.


- 24.12.2026: SLOT-007 — пункт «Документация» в настройках кабинета теперь открывает встроенный просмотр того же `frontend/public/Documentation.pdf` через same-origin iframe; добавлены отдельные действия «Открыть отдельно» и «Скачать PDF», а системная кнопка Telegram «Назад» возвращает в настройки. PR #36; GitHub Actions run #80 (`npm test` + `npm run build`) success. Vercel Preview не создан из-за build-rate-limit; встроенный PDF нужно проверить на Android/iOS в Telegram.


- 24.12.2026: SLOT-010 — клиентская главная теперь открывается edge-to-edge: внешние отступы Shell сняты только на вкладке «Главная», поэтому обложка доходит до верхнего края и краёв экрана, а остальные экраны сохраняют прежние отступы. Удалены жёстко заданные `SLOTLY · BEAUTY & CARE` и «Красота. Забота. Результат.»; QR placeholder заменён на нейтральный «Выберите удобное время». Изменения в PR #35; GitHub Actions run #79 (`npm test` + `npm run build`) success. Vercel Preview не создан из-за build-rate-limit; ручная проверка в Telegram остаётся.


- 24.12.2026: SLOT-017 — частично укреплён обработчик платежной поддержки: `/paysupport` теперь подтверждает передачу только после `{ok:true}` от Telegram и сообщает пользователю, если доставка админу не состоялась; `/refund` валидирует формат и числовой Telegram ID до вызова `refundStarPayment`, а после успешного возврата явно предупреждает администратора, что Pro пока нужно отключить вручную. Unit-тесты парсера команды: 3/3 passed. Изменения Edge Function в PR #34; Supabase deploy не выполнялся. Автоматическая синхронизация refund → Free всё ещё требует отдельной SQL/RPC реализации и тестовой БД.


- 24.12.2026: SLOT-017 — проведён read-only аудит `/paysupport` и `/refund` в `rapid-responder` и production SQL. Подтверждено: `refundStarPayment` вызывается корректным методом, charge ID защищён уникальным индексом; однако после успешного возврата Edge Function не синхронизирует `businesses.plan/plan_expires_at`, а прямо просит администратора вручную снимать Pro. `effective_plan()` не учитывает `subscriptions.status`, поэтому одного статуса `cancelled` недостаточно для отключения доступа. Дополнительно `/paysupport` подтверждает передачу обращения, не проверяя `ok` ответа Telegram при отправке админу. В production — 2 Stars-записи со статусом `cancelled` и будущим `current_period_end`; это не позволяет определить, были ли они возвратами или обычной отменой, поэтому автоматическую корректировку данных не делали. Требуется отдельное безопасное решение по атомарной синхронизации возврата и доступа; production не менялся.


- 24.12.2026: SLOT-015 — исправлен fallback действия «Поделиться» в QR-шторке: если WebView не умеет передать PNG через системный share API, вместо автоматического скачивания открывается Telegram share chooser со ссылкой на запись; отдельная кнопка отправляет ссылку в Telegram, а сохранение PNG остаётся отдельным действием. `openUrl()` теперь открывает `t.me/share/url` внутри Telegram через `WebApp.openTelegramLink`. Добавлены unit-тесты сборки share URL. PR #33; GitHub Actions run #77 (`npm test` + `npm run build`) success; Vercel Preview READY. Реальную отправку PNG и поведение Android/iOS ещё нужно проверить на устройствах.


- 24.12.2026: SLOT-011 — исправлено применение выбранной цветовой схемы кабинета: первичные кнопки и активное состояние нижней панели используют выбранный акцент; фон нижней панели получает лёгкий оттенок; столбчатая диаграмма и сегменты диаграммы статусов используют палитру выбранного цвета отдельно для светлой и тёмной темы. Цветовые токены вычисляются из готовой схемы или пользовательского HEX и применяются при восстановлении/синхронизации темы. Добавлены unit-тесты палитры. PR #32; GitHub Actions run #75 (`npm test` + `npm run build`) success; Vercel Preview READY; ручная визуальная проверка остаётся.


- 24.12.2026: SLOT-004 — ограничение на три бизнеса теперь проверяется сразу при нажатии «Добавить бизнес» в разделе «Ещё»: мастер создания не открывается, а Telegram показывает понятное сообщение о лимите. Серверная проверка `create_business` остаётся обязательной и не заменяется клиентской. Добавлены unit-тесты проверки лимита. Изменения готовятся в PR #31; CI и Preview ожидаются.


- 24.12.2026: SLOT-002 — обнаружен сценарий, когда владелец выключает все дни недели: шаг мастера пропускает проверку, а сервер завершает onboarding даже при пустом расписании. Добавлена клиентская проверка активного дня/корректности времени и серверная защита `work_days_required` в аддитивной миграции `20261224103000_onboarding_requires_work_day.sql`; добавлены unit-тесты для валидатора недели. PR #30; Vercel Preview READY; GitHub Actions run #72 (`npm test` + `npm run build`) — success; unit-тесты валидатора недели локально на Node 22: 4/4 passed. SQL migration ждёт тестовой БД и не применялась к production.

- 24.12.2026: SLOT-008 — проверен production-поток уведомлений после отмены и переноса. Триггер `booking_events_notify` создаёт outbox-сообщения для клиентских и owner-сценариев; шаблоны Telegram включены; cron `slotly-notifications` активен каждую минуту. За последние 30 дней в outbox есть успешные отправки по всем четырём видам событий (owner/client cancel/reschedule); два старых события были `skipped: no_channel`, т.е. у клиента не было разрешённого канала Telegram. Код не менялся — проверено фактическое поведение production.

- 24.12.2026: SLOT-006 — подтверждение сохранения новости теперь различает опубликованную новость («Новость опубликована.») и черновик («Черновик сохранён.»), вместо общего сообщения «Новость сохранена.». Изменения в PR #29; Vercel Preview READY, Vite build успешно завершился. GitHub Actions run #72 на объединённой ветке PR #25–#30 (`npm test` + `npm run build`) — success; ручная проверка в Telegram остаётся.

- 24.12.2026: SLOT-023 — устранён источник CSS warning в production build: в dark-mode selector для `.bg-slate-50/80` было две обратные косые черты вместо одной, из-за чего CSS parser воспринимал `/` как неожиданный токен. Исправлен один escape в `frontend/src/index.css`; PR #28; Vercel Preview READY, Vite build completed and the previous CSS syntax warning is absent; combined GitHub Actions run #72 also succeeded.

- 24.12.2026: SLOT-012 — исправлен источник подписи тарифа в верхней части раздела «Ещё»: вместо `tm()` из отдельного словаря `moreText.js` используется `t()` из основного словаря кабинета, где ключ `more.plan` действительно определён. Изменение в PR #27; Vercel Preview READY (Vite build success). GitHub Actions run #72 на объединённой ветке PR #25–#30 (`npm test` + `npm run build`) — success; ручная проверка подписи в Telegram ещё не выполнена.

- 24.12.2026: SLOT-001 — добавлено поле `can_cancel` в ответ `my_bookings`, вычисляемое по той же временной границе и feature gate, что и серверный `change_booking_status`; клиентский экран скрывает отмену, когда сервер сообщает `can_cancel=false`. Добавлена аддитивная миграция `20261224100000_client_cancel_availability.sql`. Изменения в PR #26; Vercel Preview build прошёл успешно. GitHub Actions run #72 на объединённой ветке PR #25–#30 (`npm test` + `npm run build`) — success; SQL-миграция не применялась к production и требует отдельной проверки на тестовой БД. Ручное воспроизведение в Telegram остаётся.

- 24.12.2026: по заполненному QA HTML подтверждена проблема SLOT-014: шаблон QR «Цвет бренда» менял только внешний фон, но сами модули QR оставались чёрными. В ветке `fix/qr-brand-template-color` цвет фирменного QR применён к модулям на белой карточке; используется уже нормализованный контрастный `brandAccentHex`. GitHub Actions run #57 и объединённый run #72 (`npm test` + `npm run build`) и Vercel Preview завершились успешно; ручная проверка PNG/сканирования на устройстве остаётся. Первичная диагностика SLOT-001 показала, что `can_reschedule=false` может означать отсутствие мастера или некорректные услуги, а не только временное окно политики. В PR #26 добавлен отдельный `can_cancel`, не связанный с этими условиями; серверная проверка `too_late_to_cancel` сохранена.

- 22.12.2026: в `rapid-processor` усилена проверка пути при удалении старого медиа: URL должен иметь origin текущего Supabase-проекта, точный public Storage prefix и ожидаемую глубину пути; encoded slash/backslash и лишние сегменты отклоняются. Edge Function развернута как ACTIVE v6. Проверены live bucket limits (`slotly-media`: public, 2 MiB, JPEG/PNG/WebP; `slotly-qr-private`: private, 2 MiB, PNG), отсутствие Storage write policies, запрет EXECUTE для anon/authenticated на media RPC и отказ `media_prepare`/`owner_service_image_set` для тестового не-владельца. Supabase Advisors: warning/critical findings отсутствуют. Реальные загрузка/замена/удаление изображений ещё требуют проверки в Telegram.

- 22.12.2026: переработан QR-генератор в `cabinet/Share.jsx`: canvas preview вместо SVG data URL, PNG export через `toBlob`; файл предварительно отправляется в `qr-export` endpoint с HMAC-проверкой initData и проверкой владельца через `owner_ctx(p_tg, p_b)`, затем скачивается через нативный Telegram `WebApp.downloadFile` по HTTPS URL, шаблоны с фоновыми композициями, центрированием логотипа и редактируемым слоганом. QR сохраняет чистую белую тихую зону; декоративный фон не заходит под модули. Логотип загружается как CORS-enabled image, а при ошибке показывается понятное предупреждение. Commits: `22418c1`, `bfe4520`, `b7a4607`, `5053c4f`, `4003bda`, `ae0afc8`, `5b54b64`.

- 22.12.2026: загрузка доступных слотов вынесена в `useClientSlotAvailability` с защитой от устаревших ответов; перенос записи вынесен в `useClientReschedule` (подтверждение, API, конфликты, обновление истории). Коммиты: `6b3054f`, `ff88f7a`, `f70f080`, `aa7b55d`, `fa9d3af`, `e13f6cb`; submit hook: `cf6ccff`, `7cd7959`. Дополнительно owner bootstrap/context вынесен из `Cabinet.jsx` в `cabinet/useCabinetBootstrap.js`, включая существующую защиту от stale responses при переключении бизнеса. Коммиты owner-hook: `e601a05`, `90e1a57`, `80aed79`. Последний подтверждённый Production deployment для `12bceec` READY; новый submit-hook commit ожидает сборки. CI run #35 для commit `12bceec` завершился success (`npm test` + `npm run build`); CI run #34 для owner-hook и #31 для reschedule-hook также success.

- PR #6–#12: навигация, единый дизайн, медиа, документация и автоматическая сборка PDF — merged в `main`.
- PR #13: первый визуальный проход клиентских экранов — главная, каталог, вкладки.
- PR #14: визуальный проход записи, подтверждения, истории записей, отзывов и новостей.
- PR #15: визуальное обновление кабинета владельца и рабочего пространства дизайна.
- PR #16: единая визуальная система кабинета — записи, расписание, услуги, клиенты, отчёты, новости и отзывы.
- Последний Production deployment: `dpl_DAp5fX9iA2G1QEfdA5bBwCof6Eds` — READY, branch `main`, commit `12bceecaae909eb637e287dfdb880ddb9f487ee1`; alias `https://okoshko-mruz69.vercel.app`.
- Vercel Preview для PR #16: READY; визуальные изменения PR #16 перенесены в `main`.
- PDF документации: GitHub Actions run `50470858118` завершился успешно; шаги установки toolchain, генерации PDF и commit PDF — success. Текущий `frontend/public/Documentation.pdf` присутствует в репозитории.
- Supabase migration history: 9 production-записей; в `main` представлены 8 SQL-файлов. PR #26 добавляет девятую аддитивную миграцию `20261224100000_client_cancel_availability.sql`, пока не применённую. Edge Functions: пять активных функций проверены ранее; полный источник бота `/help` отсутствует.
- Supabase security: Advisor warnings по mutable search_path и `pg_net` устранены. По каталогу 31/31 таблиц `public` имеют RLS; 143 `SECURITY DEFINER` функций имеют фиксированный `search_path`, EXECUTE отсутствует у `anon`/`authenticated`.
- Последняя проверка GitHub: открытых PR нет. Production runtime-log API вернул 403 Forbidden, поэтому отсутствие новых runtime errors подтвердить не удалось.
- **Этап 21 — техническая часть закрыта. Внешняя приёмка остаётся:** Android/iOS; upload/replace/remove новости и услуги; негативные тесты размера/MIME/владельца/target path; сверка `/help` (исходника бота в доступных репозиториях нет); повторная проверка runtime logs при восстановлении доступа.


## Данные проекта (без секретов)

| Параметр | Значение |
|---|---|
| Название продукта | **Slotly** |
| Username бота | `slotlyby_bot` |
| Отображаемое имя бота | Окошко (поменять на Slotly через BotFather → `/setname`, по желанию) |
| Supabase project ref | `aocwziwslltvqcnvphdr` |
| Supabase Project URL | `https://aocwziwslltvqcnvphdr.supabase.co` |
| Регион Supabase | Frankfurt (eu-central-1) |
| GitHub-репозиторий | `mruz69/Okoshko` (внутреннее имя — okoshko) |
| Хостинг фронтенда | Vercel, план Hobby, Root Directory `frontend` |
| Загрузка файлов | с телефона (GitHub: Add file → Create new file, путь с папками в имени файла) |
| Ссылка на Mini App | `https://t.me/slotlyby_bot/app?startapp=<business_slug>` |

## Секреты (хранятся только у владельца, в чат не отправляются)

- `BOT_TOKEN` (BotFather)
- пароль БД Supabase
- `secret` / `service_role` ключ Supabase

Во фронтенд попадают только `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY` (в качестве значения подходит publishable-ключ).

## Этапы MVP

| Этап | Название | Статус |
|---|---|---|
| 0 | Подготовка аккаунтов | ✅ Готово |
| 1 | Каркас репозитория | 🔄 Файлы выданы, ждём деплоя |
| 2 | База данных | ⏳ |
| 3 | Серверное ядро | ⏳ |
| 4 | Бот и напоминания | ⏳ |
| 5 | Клиентская часть | ⏳ |
| 6 | Кабинет владельца | ⏳ |
| 7 | Настройки, шаблоны, заглушки, тарифы | ⏳ |
| 8 | Приёмка и запуск | ⏳ |

## Принятые решения

- Процесс бесшовный: этап закрывается, когда получены нужные данные или подтверждён результат. Фразы «этап принят» и «давай дальше» не нужны.
- Название продукта: Slotly (вопрос 7 из ТЗ закрыт). Внутреннее имя репозитория остаётся `okoshko`, переименование необязательно.
- Стек фронтенда: React 18, Vite 5, Tailwind 3.4, `@twa-dev/sdk` 8.0.2, `@supabase/supabase-js` 2.
- Hobby-план Vercel рассчитан на некоммерческое использование. Вопрос перехода на Pro решаем на этапе 8, до первых платных подписок.
- Второй Telegram-аккаунт для проверки со стороны клиента понадобится на этапе 5.

## Заметки на будущее

- Этап 3: Supabase использует новые API-ключи (publishable/secret). Схему выдачи собственного JWT в `auth-telegram` проверить по актуальной документации Supabase до написания кода.
- Security backlog: разобрать 11 предупреждений mutable search_path и перенос `pg_net` из public; перед исправлением проверить зависимости и текущие вызовы.

## Открытые вопросы (раздел 11 ТЗ)

Пока не заданы, действует вариант из ТЗ по умолчанию.

| # | Вопрос | Вариант по умолчанию | Когда нужно решение |
|---|---|---|---|
| 1 | Сценарий email | Письма клиентам и владельцу, затем `.ics` | Этап 9 |
| 2 | Instagram | Фаза A в MVP, API на этапе 10 | Этап 7 |
| 3 | VK | Только заглушка | Этап 7 |
| 4 | Приоритеты таблицы 7.2 | Как в колонке «Предложение» | Этап 7 |
| 5 | Лимиты Free | 1 специалист / 10 услуг / 100 записей в месяц | Этап 2 |
| 6 | Рынок и языки | Русский, все строки через i18n | Этап 5 |
| 7 | Название | ✅ Slotly | — |
