# SLOTLY — PROJECT CONTEXT

> Снимок для загрузки в ChatGPT Project → Sources. Подготовлен: 24.12.2026.
> Репозиторий: https://github.com/mruz69/Okoshko
> Ветка: `main` · HEAD на момент подготовки: `63fe6e2d5a533e9ba73d68b08a426da22ac527df`
>
> Этот файл — компактная точка входа. При расхождениях сверяй канонические документы по ссылкам ниже и проверяй их актуальность относительно HEAD. Не считай этот снимок автоматически обновляемым.

## 1. Как работать с проектом

Обязательные правила из [AGENTS.md](https://github.com/mruz69/Okoshko/blob/main/AGENTS.md):

1. Перед задачей изучить `PROGRESS.md`, `code_map.md` и только релевантный план/исходники.
2. Не делать полный обход GitHub/Supabase без необходимости. Использовать Code Map и точечно открывать нужные файлы.
3. Если пользователь загрузил актуальные документы в Sources и их достаточно, использовать их вместо повторного исследования GitHub.
4. Делать небольшие тематические изменения, сохранять существующие API/SQL/RPC-контракты.
5. После логического этапа проверить diff, запустить релевантные тесты и production build; честно указать, что не проверено вручную.
6. Обновлять `PROGRESS.md` и `docs/WORK_QUEUE.md`; `code_map.md` — только при архитектурных изменениях.
7. Не ставить задаче статус `ACCEPTED` без явной пользовательской приёмки.

Статусы: `TODO`, `IN_PROGRESS`, `FIXED`, `VERIFIED`, `ACCEPTED`, `BLOCKED`, `WONT_DO`.

## 2. Канонические документы

- [AGENTS.md — правила работы](https://github.com/mruz69/Okoshko/blob/main/AGENTS.md)
- [PROGRESS.md — журнал и текущий статус](https://github.com/mruz69/Okoshko/blob/main/PROGRESS.md)
- [code_map.md — расширенная карта кода](https://github.com/mruz69/Okoshko/blob/main/code_map.md)  
  Важно: `docs/CODE_MAP.md` — старая сокращённая карта; использовать корневой `/code_map.md`.
- [docs/WORK_QUEUE.md — очередь задач](https://github.com/mruz69/Okoshko/blob/main/docs/WORK_QUEUE.md)
- [docs/PLAN_INDEX.md — индекс этапов](https://github.com/mruz69/Okoshko/blob/main/docs/PLAN_INDEX.md)

## 3. Текущее состояние на 24.12.2026

По `PROGRESS.md`:

- Текущий UI/UX-план: **этап 21**. Техническая проверка медиа продолжена; внешняя приёмка Android/iOS и реальные upload/replace/remove остаются отдельными задачами.
- Этапы 19–20 реализованы; визуальные проходы PR #13–#16 находятся в `main`.
- Последняя зафиксированная версия `rapid-processor`: ACTIVE v6.
- Production frontend alias: https://okoshko-mruz69.vercel.app
- Проверены ограничения Storage bucket, ACL RPC и отказ доступа тестовому не-владельцу.
- В логах за последние 24 часа найдены два POST-запроса к `rapid-processor` со статусом 200; по этим логам нельзя доказать, что это были реальные загрузки медиа.
- В удалённой Supabase migration history 9 записей; в Git 8 SQL-файлов. Базовый schema baseline и один исторический SQL-источник всё ещё отсутствуют.
- Реальные сценарии загрузки/замены/удаления медиа нужно проверить вручную в Telegram.
- Production runtime logs ранее вернули 403, поэтому отсутствие новых runtime errors не подтверждено.

### Последние технические изменения, отражённые в журнале

- В `rapid-processor` усилена проверка пути при удалении старого медиа: origin текущего Supabase-проекта, точный public Storage prefix, ожидаемая глубина пути; encoded slash/backslash и лишние сегменты отклоняются. Развёрнута ACTIVE v6.
- QR-генератор в `frontend/src/cabinet/Share.jsx`: Canvas preview, PNG export через `toBlob`, HMAC-проверка Telegram initData и проверка владельца на `qr-export`, скачивание через Telegram `WebApp.downloadFile`, брендовые шаблоны и редактируемый слоган.
- Клиентские hooks выделены для доступных слотов, переноса и создания записи; owner bootstrap вынесен в `cabinet/useCabinetBootstrap.js`.
- CI: `npm test` и `npm run build` проходят для зафиксированных в PROGRESS commit/run. Последний упомянутый production deployment — READY для commit `12bceecaae909eb637e287dfdb880ddb9f487ee1`. Это не означает ручную приёмку в Telegram.

## 4. Архитектурная карта

Стек: React 18, Vite 5, Tailwind 3.4, Telegram Mini App SDK, Supabase JS.

### Frontend

- `frontend/src/main.jsx` — точка входа; инициализация темы и выбор клиентского/owner приложения.
- `frontend/src/App.jsx` — клиентский Mini App, навигация и booking flow.
- `frontend/src/screens/` — Home, ProfileHeader, Catalog, Slots, Confirm, MyBookings, News, Reviews и другие клиентские экраны.
- `frontend/src/hooks/` — bootstrap, bookings, news, slot availability, reschedule, booking submit.
- `frontend/src/cabinet/Cabinet.jsx` — активный owner shell.
- `frontend/src/cabinet/` — onboarding, wizard, bookings, schedule, services, clients, reports, news/reviews management, QR Share, settings, plans, design/theme, templates, media.
- `frontend/src/lib/runtimeConfig.js` — единый runtime config Supabase и timeout helpers.
- `frontend/src/lib/api.js` — клиентский API transport.
- `frontend/src/lib/brand.js`, `accent.js`, `theme.js` — темы и бренд.
- `frontend/src/index.css` — общие client/owner стили и токены.
- Корневой `/Cabinet.jsx` — старый альтернативный файл; активный кабинет находится в `frontend/src/cabinet/Cabinet.jsx`.

### Сервер и данные

Edge Functions в `supabase/functions/`:
- `dynamic-processor` — клиентский API → `client_api`.
- `bright-worker` — owner API → `owner_api`.
- `rapid-processor` — media и QR export.
- `rapid-responder` — Telegram bot webhook.
- `super-api` — notification worker.

В Git есть восемь SQL migration files, в удалённой истории Supabase — девять записей. Не хватает baseline, создающего основные таблицы/RPC, и исходника исторической миграции `20261217141750_harden_definer_search_path_and_storage_writes`. Не создавать фиктивный baseline и не переигрывать миграции на production. Сначала получить точный schema dump, сверить history и хэши.

Важно: Git push сам по себе не развёртывает Supabase Edge Functions. Изменения функций требуют отдельного deploy. Сборка Vite не подтверждает корректность runtime, Telegram iOS/Android или серверных контрактов.

## 5. Открытая очередь задач

Источник: [docs/WORK_QUEUE.md](https://github.com/mruz69/Okoshko/blob/main/docs/WORK_QUEUE.md). Все задачи ниже на момент снимка имеют статус TODO, если не указано иное.

| ID | Приоритет | Область | Задача |
|---|---|---|---|
| SLOT-001 | P1 | Записи | Проверить правило доступности отмены/переноса |
| SLOT-002 | P1 | Onboarding | Проверить валидацию шагов мастера, особенно графика |
| SLOT-003 | P1 | Бизнес | Безопасное удаление бизнеса и связанных данных |
| SLOT-004 | P1 | Тарифы | Показывать лимиты при добавлении бизнеса |
| SLOT-005 | P1 | Уведомления | Проверить редактирование параметров шаблонов |
| SLOT-006 | P1 | Новости | Подтверждение успешной публикации |
| SLOT-007 | P1 | Документация | Исправить открытие документации в приложении |
| SLOT-008 | P1 | Уведомления | Проверить уведомления после переноса/отмены |
| SLOT-009 | P1 | Дизайн | Большой и компактный предпросмотр шрифтов |
| SLOT-010 | P1 | Клиентский UI | Расположение обложки/шапки и брендовые надписи |
| SLOT-011 | P1 | Темы | Цвета кнопок, графиков и нижней панели |
| SLOT-012 | P2 | Локализация | Исправить ключ `more.plan` |
| SLOT-013 | P2 | Навигация | Монохромные SVG-иконки и нижняя панель |
| SLOT-014 | P1 | QR | Шаблон QR с цветом бренда |
| SLOT-015 | P1 | QR | «Поделиться» и отправка QR в Telegram |
| SLOT-016 | P1 | QR | Сохранение QR на Android/iOS |
| SLOT-017 | P2 | Оплата | Проверить `/paysupport` и `/refund` |
| SLOT-018 | P3 | Оплата | Исследовать оплату картой и автопродление Pro; сейчас продление ручное |
| SLOT-019 | P2 | Рассылки | Спроектировать/реализовать рассылки |
| SLOT-020 | P2 | Настройки | Управление типами уведомлений |
| SLOT-021 | P2 | Локализация | Мультиязычность и автоопределение языка |
| SLOT-022 | P2 | Юридическое | Политика персональных данных |

Перед реализацией сверять формулировки и критерии с исходным заполненным QA HTML и комментариями пользователя. Пользователь сообщил, что все скриншоты у него есть; запрашивать конкретный скриншот только когда он нужен для текущей задачи.

Отложено/не входит в ближайший объём: email/Instagram/VK/SMS рассылки; посуточная аренда (отдельное приложение); web-widget вне Telegram; лист ожидания; групповые и повторяющиеся записи; предоплата; Business тариф; удаление `dev_*` и `demo-slotly`.

## 6. Риски и ограничения

- Нет воспроизводимой полной схемы production БД из Git.
- Не все API/RPC контракты покрыты интеграционными тестами.
- Owner и client i18n неоднородны; фактически подключён русский язык.
- Глобальный CSS содержит client и owner темы вместе.
- Корневой `Cabinet.jsx` может быть принят за актуальный по ошибке.
- Внешняя приёмка Telegram Android/iOS и реальные media flows не завершены.
- READY deployment и зелёный build не равны ручной приёмке.

## 7. Что просить у пользователя

Не останавливать работу ради необязательных согласований. Начинать с задач, которые можно выполнить по коду. Запрашивать скриншоты, видео, решение по продуктовой логике или доступ только при реальной необходимости; вопрос задавать конкретно и один за раз.

## 8. Секреты и приватность

Не включать в этот файл и не запрашивать в чате Bot Token, Supabase service/secret key, пароли БД, персональные данные клиентов или иные секреты. В frontend допускаются только публичные build-time значения `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY`.

---

## Обновление этого файла

Обновлять этот контекст после каждого крупного этапа, заметного рефакторинга или по запросу пользователя. В заголовке фиксировать дату и точный HEAD commit. Содержимое сверять с `AGENTS.md`, `PROGRESS.md`, `code_map.md` и `docs/WORK_QUEUE.md`. После обновления файла сообщать пользователю, что именно изменилось, и давать ссылку на raw-файл для загрузки в Sources.
