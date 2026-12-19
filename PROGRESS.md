# PROGRESS.md

> Рабочий журнал проекта. Источник требований: `Okoshko_TZ_v2.md`.
> Обновляется в конце каждого этапа. В новом чате загрузи в проект оба файла, и работа продолжится с нужного места.

## Текущий статус

**Текущий UI/UX-план: этап 21 — финальная приёмка и документация.** Реализация этапов 19–20 находится в `main`; актуальный Production deployment с commit `b3e5a325466fed139c5b1e634baefb48c7dac08c` — READY, alias `https://okoshko-xi.vercel.app` назначен. Документация сверена с текущим интерфейсом. Реальные проверки медиа внутри Telegram и сквозная приёмка Android/iOS ещё не выполнены; PDF и текст `/help` требуют отдельной синхронизации.

## Последняя работа по UI/UX

- PR #6: каркас навигации «Ещё» → «Настройки» и Telegram BackButton перенесён в `main`.
- PR #7: единый экран «Дизайн интерфейса», ColorPicker, FontSelect, цвет текста с контрастным fallback, обновлённый предпросмотр, QR-шаблоны, стальная палитра отчёта и сводка срока тарифа.
- PR #8: Stage 20 — загрузка изображений новостей и услуг, клиентские миниатюры и серверные медиа-операции; merged в `main`.
- PR #9: индекс плана, карта кода, документация Stage 20 и карточка Stage 21; merged в `main`.
- PR #10: обновление списка услуг после загрузки/удаления изображения; merged в `main`.
- Текущий Production deployment: `dpl_HmJmSGF7wPcLXxzemEDHDp9Xd9Zf` — READY, branch `main`, commit `b3e5a325466fed139c5b1e634baefb48c7dac08c`; alias `https://okoshko-xi.vercel.app`.
- Supabase migration `20261218124653_stage20_media_uploads` применена; `services.image_url` существует; бакет `slotly-media` public-read, ограничение 2 MiB и MIME JPEG/PNG/WebP подтверждены.
- Edge Function `rapid-processor` ACTIVE, version 4. Функции `media_prepare`, `media_attach`, `owner_service_image_set`, `client_act_public_business2` доступны только `service_role`; у SECURITY DEFINER задан фиксированный search_path.
- Supabase advisors выявили ранее существовавшие предупреждения по mutable search_path у 11 вспомогательных функций и extension `pg_net` в public; это отдельный security-hardening backlog, не ошибка Stage 20.
- Stage 21: проверены `Cabinet.jsx`, `Design.jsx`, `Settings.jsx`, `Share.jsx`, `NewsManage.jsx`, `Services.jsx`; меню и сценарии из `docs/Documentation.md` соответствуют коду. `OWNER_GUIDE.md` актуален для краткого старта, правка не требуется.
- Для PDF найден скрипт `docs/build/build.sh` (Pandoc + XeLaTeX); PDF ещё не пересобран. Обработчик `/help` в этом frontend-репозитории не найден, поэтому его текст нельзя считать проверенным без исходника Telegram-бота.
- PR #11: аудит документации Stage 21, проверка меню и фиксация актуального статуса; merged в `main`. Других открытых PR после merge нет.
- **Остаётся:** проверить upload/replace/remove для новости и услуги в Telegram, лимит 2 MiB и отказ для чужого business/target path; отдельно пройти Android/iOS навигацию, QR и предпросмотр. Без валидной Telegram-сессии владельца эти сценарии нельзя достоверно подтвердить только SQL-проверкой.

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
