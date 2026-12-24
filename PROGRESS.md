# PROGRESS.md

> Рабочий журнал проекта. Источник требований: `Okoshko_TZ_v2.md`.
> Обновляется в конце каждого этапа. В новом чате загрузи в проект оба файла, и работа продолжится с нужного места.

## Текущий статус

**Текущий UI/UX-план: этап 21 — техническая проверка медиа продолжена; внешняя приёмка Android/iOS и реальные upload/replace/remove остаются отдельными задачами.** Этапы 19–20 реализованы; визуальные проходы PR #13–#16 в `main`. Последняя проверка `rapid-processor`: ACTIVE v6; production frontend alias `https://okoshko-mruz69.vercel.app`. В Supabase проверены ограничения bucket, ACL RPC и отказ в доступе для тестового не-владельца. В логах за последние 24 часа обнаружены 2 POST-запроса к `rapid-processor` со статусом 200; по логам нельзя подтвердить, что это были загрузки новостей/услуг. В удалённой Supabase migration history 9 записей; в `main` 8 SQL-файлов, PR #26 добавляет девятую аддитивную миграцию (пока не применена). Один исторический источник и базовый schema baseline всё ещё отсутствуют.

## Последняя работа по UI/UX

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
