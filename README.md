# Slotly

Онлайн-запись для малого бизнеса в Telegram: клиентский Mini App и кабинет владельца. Клиент выбирает услуги и время, владелец управляет расписанием, услугами, клиентами и контентом.

## Карта проекта

- `code_map.md` — актуальная расширенная карта репозитория, потоки данных и технический аудит с приоритетами рефакторинга.
- `PROGRESS.md` — журнал изменений и статус ручной приёмки.
- `docs/Documentation.md`, `docs/OWNER_GUIDE.md` — пользовательская документация.
- `docs/SCHEMA_REPRODUCIBILITY_AUDIT.md` — read-only снимок production schema, ACL/RLS и пробелов migration history.
- `docs/PLAN_INDEX.md` — индекс этапов и критериев приёмки.

Основной код:

```
frontend/                  React 18 + Vite 5 + Tailwind 3 Mini App
  src/App.jsx               Клиентский сценарий
  src/cabinet/              Кабинет владельца
  src/screens/              Клиентские экраны
  src/lib/                  API, бренд, темы и утилиты
supabase/migrations/       SQL-миграции, представленные в Git
supabase/functions/        Edge Functions, представленные в Git
docs/                      Документация, планы и PDF
```

В Git представлены пять Edge Functions: `dynamic-processor`, `bright-worker`, `rapid-processor`, `rapid-responder` и `super-api`. Часть исходников восстановлена из активных версий Supabase. Базовая схема БД не представлена полностью: одна историческая security/storage migration и исходный baseline отсутствуют в Git. Timestamp media migration выровнен с удалённой историей; семь миграций теперь представлены в репозитории. Перед DDL или повторным деплоем функций сверяй `code_map.md`.

## Локальная разработка

Из каталога `frontend`:

- `npm install`
- `npm run dev` — локальный сервер Vite.
- `npm run build` — production-сборка.
- `npm test` — тесты чистых функций на встроенном Node test runner.
- `npm run preview` — просмотр production-сборки.

Переменные окружения frontend:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Шаблон: `frontend/.env.example`.

## Деплой Vercel

- Root Directory: `frontend`
- Framework: Vite
- Коммиты в `main` запускают production deployment через подключённый Git workflow. GitHub Actions отдельно запускает `npm test` и `npm run build` на изменениях frontend.

## Безопасность

В браузере допустимы только публичные параметры Supabase: URL и anon/publishable key. Telegram Bot Token, Supabase service-role/secret keys и другие серверные секреты хранятся только в секретах серверной среды и не должны попадать в Git или frontend bundle.
