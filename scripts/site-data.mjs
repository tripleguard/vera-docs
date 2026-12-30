// Stable anchors are shared by the two independently written guides.
export const sections = [
  'overview', 'requirements', 'install', 'first-start', 'model', 'voice', 'settings',
  'mini-vera', 'chat', 'workspace', 'browser', 'memory', 'automation', 'privacy', 'troubleshooting',
];

export const versions = { source: '1.1.3', release: '1.1.2' };
export const groups = [[0, 4], [4, 7], [7, 13], [13, 15]];

export const labels = {
  ru: {
    description: 'Пользовательская документация Vera для Windows: установка, первый запуск, настройка локальной модели и голоса, мини-Вера и решение проблем.',
    page_title: 'Руководство пользователя · Vera', skip: 'Перейти к руководству', docs_short: 'Документация',
    docs_title: 'Документация', docs_compact: 'Док.', install_cta: 'Установка', site_menu: 'Меню сайта', mobile_nav: 'Мобильная навигация',
    main_nav: 'Основная навигация', features: 'Возможности', privacy: 'Приватность', language: 'Язык документации',
    sidebar_heading: 'Руководство пользователя', contents: 'Оглавление', guide_file: 'Исходник руководства',
    eyebrow: 'Пользовательский гид', heading: 'Руководство по Вере',
    lead: 'От первого запуска до повседневных задач: подключите модель, выберите голос и познакомьтесь с мини-Верой на рабочем столе.',
    quick_start: 'Быстрые переходы', quick: ['Установить Веру', 'Настроить модель', 'Включить голос'],
    search: 'Поиск по руководству', results: 'Результаты поиска', versions_title: 'О версиях',
    version_note: 'Руководство описывает сборку из исходников на Rust. Установщик в опубликованном релизе относится к предыдущей версии: интерфейс и возможности отличаются.',
    source_version: 'Исходники', release_version: 'Опубликованный релиз', links: 'Полезные ссылки',
    app_source: 'Код приложения', top: 'Наверх', open_image: 'Открыть скриншот в полном размере',
    group: ['С чего начать', 'Настроить Веру', 'Использовать', 'Справка'],
    short: ['Знакомство', 'Системные требования', 'Установка', 'Первый запуск', 'Модель', 'Голос и микрофон', 'Настройки', 'Мини-Вера', 'Чат', 'Рабочая папка', 'Браузер', 'Память', 'Автоматизация', 'Приватность', 'Решение проблем'],
    keywords: { requirements:'система оборудование память видеокарта', install:'установка установить скачать установщик сборка', 'first-start':'первый запуск настройка старт', model:'модели модель gguf llama.cpp ollama lm studio', voice:'микрофон голос звук громкость supertonic', 'mini-vera':'чиби виджет анимации музыка танец лупа панель задач', chat:'переписка чат', workspace:'файлы папки каталог', automation:'напоминания расписание регулярные задачи', troubleshooting:'ошибка ошибки неполадки не работает помощь' },
  },
  en: {
    description: 'Vera’s Windows user guide: install the app, connect a local model, set up voice, meet mini-Vera, and troubleshoot common problems.',
    page_title: 'User guide · Vera', skip: 'Skip to the guide', docs_short: 'Docs',
    docs_title: 'Documentation', docs_compact: 'Docs', install_cta: 'Installation', site_menu: 'Site menu', mobile_nav: 'Mobile navigation',
    main_nav: 'Main navigation', features: 'Features', privacy: 'Privacy', language: 'Documentation language',
    sidebar_heading: 'User guide', contents: 'On this page', guide_file: 'Guide source',
    eyebrow: 'User guide', heading: 'The Vera handbook',
    lead: 'From your first launch to everyday tasks: connect a model, choose a voice, and get to know mini-Vera on your desktop.',
    quick_start: 'Jump to a guide', quick: ['Install Vera', 'Set up a model', 'Enable voice'],
    search: 'Search the guide', results: 'Search results', versions_title: 'About these versions',
    version_note: 'This guide covers the Rust source build. The installer in the published release is for an earlier version; its interface and features differ.',
    source_version: 'Source build', release_version: 'Published release', links: 'Useful links',
    app_source: 'Application source', top: 'Back to top', open_image: 'Open the full-size screenshot',
    group: ['Get started', 'Configure Vera', 'Use Vera', 'Reference'],
    short: ['Overview', 'System requirements', 'Installation', 'First launch', 'Model', 'Voice & microphone', 'Settings', 'Mini-Vera', 'Chat', 'Workspace', 'Browser', 'Memory', 'Automation', 'Privacy', 'Troubleshooting'],
    keywords: { requirements:'hardware system memory graphics gpu', install:'install installation download installer setup build', 'first-start':'first launch setup startup', model:'model models gguf llama.cpp ollama lm studio', voice:'microphone voice sound output volume supertonic', 'mini-vera':'chibi widget avatar animations music dance magnifier taskbar', workspace:'files folders workspace directory', automation:'reminders schedule scheduled tasks', troubleshooting:'error errors problems not working help' },
  },
};

// Keep common bookmarks to the earlier README mirror useful, without re-publishing it.
export const legacy = {
  overview: ['о-проекте', 'возможности', 'благодарности'],
  requirements: ['системные-требования'],
  install: ['установка-и-запуск', 'шаг-1-клонирование', 'установка-через-exe', 'шаг-2-зависимости', 'шаг-3-бинарные-модели', 'запуск-через-viteelectron'],
  'first-start': ['запуск', 'графический-интерфейс-gui'],
  model: ['внешние-llm-серверы'], settings: ['конфигурация', 'системные-настройки-и-питание'],
  'mini-vera': ['музыка-и-медиа'],
  chat: ['полный-справочник-команд', 'приложения-и-окна', 'корзина-диспетчер-задач-и-утилиты', 'telegram-режим'],
  workspace: ['skills', 'инструменты-tools', 'файлы-и-папки', 'чтение-и-аналитика-документов-readdocument', 'офисные-инструменты-и-презентации', 'интерпретатор-python-codeinterpreter'],
  browser: ['как-работает-веб-поиск', 'веб-поиск-погода-и-курсы-валют'],
  memory: ['архитектура-памяти', 'хранение', 'категории-фактов', 'гибридный-поиск', 'закрепление-фактов', 'лимиты', 'память-и-контекст'],
  automation: ['периодические-задачи-и-напоминания', 'запланированный-запуск-приложений'],
  troubleshooting: ['устранение-неполадок', 'faq', 'тестирование', 'запуск-отдельного-модуля', 'что-не-покрыто-out-of-scope', 'лицензии-и-ссылки'],
};
