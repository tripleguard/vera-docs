# Vera Docs

Отдельный статический сайт с документацией Vera для GitHub Pages.

## Файлы

- `index.html` — автоматически сгенерированная главная страница документации
- `styles.css` — оформление сайта
- `script.js` — навигация, поиск и кнопки копирования для кодовых блоков
- `vera.svg` — логотип
- `templates/docs.html` — общая HTML-оболочка документации
- `readme.html` — совместимый адрес автоматически сгенерированной документации
- `upstream-readme.md` — последняя синхронизированная копия README из `tripleguard/Vera`

## Публикация через GitHub Pages

1. В `Settings -> Pages` выберите `Deploy from a branch`.
2. Укажите branch `main` и папку `/ (root)`.
3. После публикации добавьте custom domain `docs.agentvera.ru`, когда DNS будет готов.

## Синхронизация README

Workflow `.github/workflows/sync-readme.yml` раз в час и вручную запускает
`scripts/sync-readme.mjs`: он подтягивает актуальный README из `tripleguard/Vera`,
сохраняет `upstream-readme.md` и заново генерирует `index.html` и `readme.html`.
Навигация, текст, таблицы, списки и примеры команд формируются непосредственно
из заголовков и содержимого README. Разделы вида `## Новое в версии X.Y.Z`
автоматически выносятся из основного текста в раскрывающийся список версий.
