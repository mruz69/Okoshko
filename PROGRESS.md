# PROGRESS.md

> Рабочий журнал проекта. Источник требований: `Okoshko_TZ_v2.md`.
> Обновляется в конце каждого этапа. В новом чате загрузи в проект оба файла, и работа продолжится с нужного места.

## Текущий статус

**Текущий UI/UX-план: этап 21 — техническая проверка медиа продолжена; внешняя приёмка Android/iOS и реальные upload/replace/remove остаются отдельными задачами.** Этапы 19–20 реализованы; визуальные проходы PR #13–#16 в `main`. Последняя проверка `rapid-processor`: ACTIVE v6; production frontend alias `https://okoshko-mruz69.vercel.app`. В Supabase проверены ограничения bucket, ACL RPC и отказ в доступе для тестового не-владельца. В логах за последние 24 часа обнаружены 2 POST-запроса к `rapid-processor` со статусом 200; по логам нельзя подтвердить, что это были загрузки новостей/услуг. В удалённой Supabase migration history 10 записей после применения `20261226082426_client_cancel_availability`; базовый schema baseline всё ещё отсутствует.

## Последняя работа по UI/UX

- 26.12.2026: SLOT-017 — собрана независимая от старых stacked PR ветка поверх актуальной `main`. `/paysupport` теперь подтверждает обращение только после успешной доставки админу; `/refund` валидирует аргументы, повторно синхронизирует тариф после ответа Telegram `already refunded` и вызывает service-role-only RPC. SQL-логика не считает `status='cancelled'` доказательством возврата: entitlement меняется только если тариф/срок бизнеса всё ещё объясняется возвращаемой подпиской; более позднее ручное продление или другая подписка сохраняются. Добавлены 8 Node unit-тестов (локально 8/8), включая корректный текст при повторной синхронизации возврата. SQL/Deno integration недоступны; production migration и Edge Function не развёрнуты.


- 26.12.2026: PR #48 объединён в `main` (commit `a31c99826e754d35b864919e4c92c76ee6f54591`). Редактор шаблонов теперь предлагает все семь переменных, разрешённых сервером, включая `{delay}` («Минуты опоздания»). Добавлены 3 unit-теста; GitHub Actions run #99 (`npm test` + `npm run build`) — success; Vercel Preview — READY. Production deployment `dpl_5cFXmFB6YAuqzvQQqBaPLZLJrQ6r` — READY.


- 26.12.2026: production audit уведомлений (SLOT-008): активный cron `slotly-notifications` выполняется каждую минуту; в `notification_outbox` за последние 14 дней подтверждены успешные отправки `booking_cancelled_by_owner` (2), `booking_rescheduled` (1), `client_rescheduled_self` (2), `owner_rescheduled` (2). Отменённые reminder jobs относятся к уже неактивным/прошедшим записям. Настоящие новые сообщения о записи также отправлялись 26.12. Триггеры и worker подтверждены; функциональная задача закрыта, ручная проверка Telegram остаётся.


- 26.12.2026: PR #47 объединён в `main` (commit `c41610af6d1a91b7862dcfea7ff2f5d830671cf3`). Исправлена несогласованность отмены: production `change_booking_status` запрещает позднюю отмену при включённом Pro cancel policy; `my_bookings` возвращает `can_cancel`, UI скрывает кнопку при `false`. 26.12.2026 пользователь разрешил production migration; применена как `20261226082426_client_cancel_availability`. Проверка: функция содержит `can_cancel` и сохраняет `can_reschedule`, `SECURITY DEFINER`, `search_path`; вызов с неизвестным Telegram ID вернул `[]`; anon/authenticated EXECUTE не предоставлен. Security advisor после изменения не показал новых критических findings.

- 26.12.2026: PR #46 объединён в `main` (commit `84ea5e6a6091b457ed19ed8979ccb8847e1abccb`). QR-шаблон «Цвет бренда» теперь строит фоновые ленты и контур карточки из выбранного фирменного цвета, а модули QR используют этот цвет. CI run #95 (`npm test` + `npm run build`) — success; Vercel Preview и Production deployment `dpl_AH5bm44qu8PUeHUsVJLvWAdhsR3q` — READY. Нужна ручная проверка PNG scan на Android/iOS.


- 26.12.2026: PR #45 объединён в `main` (commit `4ad9a65e3017bb33bf41fed63b54d1710056acfd`). В мастере регистрации шаг 6 теперь валидирует график до перехода на шаг 7: нужен хотя бы один рабочий день, корректные интервалы работы и перерыва; ошибка показывается на текущем шаге. Добавлены 4 unit-теста. GitHub Actions run #93 (`npm test` + `npm run build`) — success; Vercel Preview — READY; Production deployment `dpl_ESYB2nzsVtALrFFhPxbkRm8N5Vk5` — READY (`https://okoshko-xi.vercel.app`). SQL/Edge Function guard не включён, так как миграция требует проверки на staging.


- 26.12.2026: PR #44 объединён в `main` (commit `b2c59faef5f7c2f779d05b07c3eb77242c8378c9`); полноэкранный `BrandPreview` больше не вызывает глобальный `setForcedMode`. Vercel Production deployment `dpl_YjQ8M1AaqpNUqeYo4UNHniTzrt4M` — READY. Пользователь подтвердил визуально: «Огонь».


- 26.12.2026: PR #43 объединён в `main` (commit `a3e367dd9b7c461e68a0b19380b4dfa25a21ed23`). В production frontend вошёл отдельный UI-only пакет: cover/бренд, QR и Telegram share fallback, theme accents/charts, localization/news feedback, business limit UI, in-app PDF viewer, light/dark brand preview, native owner controls и client font inheritance. GitHub Actions run #89 (`npm test` + `npm run build`) — success; Vercel Preview — READY. Production deployment запущен; Telegram Android/iOS manual QA ещё не выполнена. SQL migrations и Supabase Edge Functions не менялись.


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
- Supabase migration history: 8 записей (`20261217141750` … `20261220135714`); в Git представлены 7 migration files. Edge Functions: пять активных функций проверены ранее; полный источник бота `/help` отсутствует.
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
