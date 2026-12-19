# Slotly — карта кода

Карта основных файлов фронтенда и связанных функций. Обновлять вместе с крупными UI/UX-этапами.

## Кабинет владельца

- `frontend/src/cabinet/Cabinet.jsx` — корневой кабинет, вкладки, раздел «Ещё», вложенная навигация и сводка тарифа.
- `frontend/src/cabinet/backNav.js` — связка вложенных экранов с системной кнопкой Telegram BackButton.
- `frontend/src/cabinet/Design.jsx` — единое рабочее пространство дизайна.
- `frontend/src/cabinet/Appearance.jsx` — режим и цветовая схема самого кабинета.
- `frontend/src/cabinet/BrandTheme.jsx` — клиентская тема бизнеса, режим, акцент, цвет текста, радиусы, шрифт, эмодзи и предпросмотр.
- `frontend/src/cabinet/ColorPicker.jsx` — нижняя панель выбора цвета, палитра, HEX и ползунки.
- `frontend/src/cabinet/FontSelect.jsx` — компактный выбор гарнитуры с образцами.
- `frontend/src/cabinet/BrandPreview.jsx` — полноэкранный предпросмотр клиентской страницы.
- `frontend/src/cabinet/Share.jsx` — копирование и отправка ссылки, локальная генерация QR и шаблоны.
- `frontend/src/cabinet/Settings.jsx` — основное название/валюта/правила записи.
- `frontend/src/cabinet/ProfileEdit.jsx` — контактные данные бизнеса.
- `frontend/src/cabinet/AboutEdit.jsx` — текст «О нас».
- `frontend/src/cabinet/Plan.jsx` и `planLifeText.js` — тариф и срок действия.
- `frontend/src/cabinet/NewsManage.jsx` — управление новостями и загрузка изображений.
- `frontend/src/cabinet/Services.jsx` — управление услугами, загрузка изображений и предпросмотр миниатюр.
- `frontend/src/cabinet/mediaApi.js` и `mediaText.js` — подготовка и отправка медиа, пользовательские ошибки загрузки.
- `frontend/src/cabinet/Report.jsx`, `ReportCharts.jsx`, `ReportExpenses.jsx` — отчёт, графики и расходы.
- Owner UI visual system: общие классы `.slotly-owner-screen` в `frontend/src/index.css` применяются на экранах записей, расписания, услуг, клиентов, отчётов, новостей и отзывов; поведение экранов и API остаются в соответствующих компонентах.

## Клиентская часть

- `frontend/src/App.jsx` — загрузка Mini App, клиентские вкладки и сценарий записи.
- `frontend/src/screens/Home.jsx` — главная клиентская страница.
- `frontend/src/screens/ProfileHeader.jsx` — единая шапка бизнеса и контактные действия.
- `frontend/src/screens/Catalog.jsx` — каталог услуг и клиентские миниатюры.
- `frontend/src/screens/News.jsx` — клиентские новости.
- `frontend/src/components/Tabs.jsx` — монохромная нижняя панель вкладок на SVG-иконках.

## Общие библиотеки

- `frontend/src/lib/brand.js` — нормализация темы, шрифты, применение клиентского бренда и контраст текста.
- `frontend/src/lib/accent.js` — палитры, генерация оттенков и расчёт контраста.
- `frontend/src/lib/theme.js` — режим светлой/тёмной темы и цвета Telegram WebApp.
- `frontend/src/lib/safeUrl.js` — безопасная проверка внешних URL и изображений.
- `frontend/src/lib/format.js` — форматирование валюты и дат.

## База данных

- `supabase/migrations/` — миграции, которые должны храниться в Git вместе с изменениями схемы.
- `supabase/functions/rapid-processor/index.ts` — Edge Function для безопасной загрузки и удаления медиа; проверяет Telegram initData и связывает файл с бизнесом.
- `supabase/migrations/20261218123334_add_brand_text_color.sql` — ключ цвета текста темы бренда и серверная проверка значения.
- `supabase/migrations/20261218124653_stage20_media_uploads.sql` — колонка image_url, безопасные media RPC и расширение клиентского каталога.

## Документация и планы

- `docs/Documentation.md` — полная инструкция владельца и клиента.
- `docs/OWNER_GUIDE.md` — краткий старт владельца.
- `docs/PLAN_INDEX.md` — индекс текущего UI/UX-плана.
- `docs/PLAN_STAGE_20.md` — реализация и оставшаяся приёмка загрузки медиа.
- `docs/PLAN_STAGE_21.md` — следующая приёмка, документация и подготовка запуска.
- `PROGRESS.md` — журнал статуса проекта.
