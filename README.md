# Docuseller

Портал технической документации сервисов на **Docusaurus 3**: markdown,
OpenAPI (Redoc), PlantUML, DBML, живые React- и Vue-компоненты, локальный
полнотекстовый поиск. Контент забирается из git-репозиториев сервисов,
иерархия ссылок задаётся одним конфигурационным файлом.

## Быстрый старт

```bash
npm install
npm run dev          # sync контента + dev-сервер на http://localhost:3000/docuseller/
```

Production-сборка и локальный просмотр:

```bash
npm run build        # sync + валидация конфига + сборка в build/
npm run serve        # раздать build/ на http://localhost:3000/docuseller/
```

Требуется Node.js 20+.

## Что внутри

| Требование | Реализация |
| --- | --- |
| Агрегация из git | `scripts/sync-content.ts` клонирует репозитории и копирует `docs/` + `openapi/` |
| Иерархия ссылок в конфиге | `portal.config.ts` → `navigation` → `sidebars.ts` |
| Поиск по порталу | `@easyops-cn/docusaurus-search-local`, индекс собирается при сборке, внешних сервисов не требует |
| Markdown | MDX с подсветкой синтаксиса, admonitions, TOC |
| OpenAPI | Redocusaurus + Redoc, спеки из репозиториев |
| PlantUML | блок ` ```plantuml ` → SVG с PlantUML-сервера |
| DBML (dbdiagram) | блок ` ```dbml ` → ER-карточки таблиц и связей |
| React | обычные TSX-компоненты в MDX |
| Vue | Vue 3 SFC через `vue-loader` и `<VueIsland />` |
| TypeScript | конфиг, скрипты и компоненты на TS, `npm run typecheck` |

## Структура

```text
docuseller/
├── portal.config.ts          # ← единая точка настройки: источники, спеки, иерархия
├── docusaurus.config.ts      # тема, плагины, поиск, PlantUML-сервер
├── sidebars.ts               # преобразует navigation из portal.config.ts в сайдбар
├── scripts/
│   ├── sync-content.ts       # git clone → docs/services/<id>, openapi/<id>, манифест
│   └── validate.ts           # проверка ссылок навигации и наличия спек
├── plugins/
│   ├── remark-diagrams.mjs   # ```plantuml / ```dbml → React-компоненты
│   └── vue-webpack.cjs       # vue-loader + TypeScript в SFC
├── docs/                     # документация самого портала (getting-started, conventions)
├── demo-sources/             # демо-«репозитории» сервисов payments и billing
├── src/
│   ├── components/           # PlantUml, Dbml, VueIsland, ReactDemo, ServiceCatalog
│   ├── vue/                  # Vue-компоненты, реестр островков
│   ├── theme/                # MDXComponents, Redoc-обёртка
│   └── pages/index.tsx       # главная: каталог сервисов
├── openapi/<id>/             # ← генерируется sync
├── docs/services/<id>/       # ← генерируется sync
└── src/generated/manifest.json  # ← генерируется sync (коммиты, даты, счётчики)
```

`docs/services/` и `openapi/<id>/` в git не хранятся — это артефакты
синхронизации.

## Конфигурация портала

Всё описано в `portal.config.ts`:

```ts
sources: [
  {
    id: 'payments',
    name: 'Payments',
    description: 'Приём платежей',
    repo: 'https://github.com/org/payments.git',
    ref: 'main',
    docsPath: 'docs',
    openapiPath: 'openapi',
    apiSpec: 'payments-api',
  },
],
specs: [
  {
    id: 'payments-api',
    label: 'Payments API (v1)',
    route: '/api/payments',
    spec: 'openapi/payments/payments.v1.yaml',
  },
],
navigation: [
  {
    label: 'Сервисы',
    items: [
      {
        label: 'Payments',
        items: [
          {label: 'Обзор', doc: 'services/payments/index'},
          {label: 'REST API', spec: 'payments-api'},
        ],
      },
    ],
  },
],
```

- `doc` — doc id Docusaurus (путь файла в `docs/` без расширения).
- `spec` — id из блока `specs`, сайдбар получит ссылку на маршрут Redoc.
- `href` — внешняя ссылка.
- `items` — вложенная категория.

Файловая структура `docs/` на иерархию не влияет. `npm run validate`
проверяет, что все `doc`/`spec` существуют, а также предупреждает о
документах, которые не добавлены в навигацию.

## Синхронизация контента

```bash
npm run sync                     # все источники
npm run sync -- --only=payments  # один источник
PORTAL_SKIP_SYNC=1 npm run build # собрать из уже скачанного
```

Для каждого источника:

1. `git clone --depth 1 --single-branch --branch <ref>`;
2. `docsPath` → `docs/services/<id>/`;
3. `openapiPath` → `openapi/<id>/`;
4. метаданные (commit, дата, количество файлов) → `src/generated/manifest.json`.

Для локальной разработки источник может быть каталогом:
`repo: 'local:demo-sources/payments'`. Демо в репозитории использует именно
локальные источники, поэтому сборка работает без сети.

**Приватные репозитории.** Положите токен в `GIT_TOKEN` (или `GITHUB_TOKEN`).
Он подставляется в HTTPS-URL только на время клонирования, не попадает в
манифест и логи. В CI задайте секрет `GIT_TOKEN`.

**CI.** Если источник недоступен, локальная сборка продолжается с
предупреждением и последним успешно скачанным контентом, а в CI
(`CI=true` или `PORTAL_STRICT_SYNC=1`) сборка падает. Контент источника
заменяется атомарно: неудачный `git clone` не стирает предыдущую версию.

## Диаграммы

PlantUML рендерится на сервере PlantUML (`customFields.plantumlServer`):

```bash
# по умолчанию публичный сервер
PLANTUML_SERVER=https://www.plantuml.com/plantuml/svg/ npm run build

# офлайн-вариант
docker run -d -p 8080:8080 plantuml/plantuml-server:jetty
PLANTUML_SERVER=http://localhost:8080/plantuml/svg/ npm run dev
```

DBML разбирается на клиенте через `@dbml/core` (ленивая загрузка) и
рендерится как карточки таблиц с PK/FK-бейджами и списком связей.

## React и Vue

React-компонент достаточно положить в `src/components/` и импортировать в
`.mdx`:

```mdx
import ReactDemo from '@site/src/components/ReactDemo';

<ReactDemo initial={3} />
```

Vue SFC лежит в `src/vue/`, регистрируется в `src/vue/registry.ts` и
используется через островок:

```mdx
<VueIsland name="counter" props={{start: 3, step: 2}} />
```

Vue монтируется только в браузере (`BrowserOnly`), SSR отдаёт заглушку.
Поддержка `.vue` и TypeScript в SFC включена локальным webpack-плагином.

## Поиск

Индекс (`build/search-index.json`) собирается при сборке: заголовки, текст,
хлебные крошки. Поиск работает в браузере через Web Worker, без Algolia и
внешних вызовов. Языки: русский и английский.

Страницы Redoc индексируются средствами самого Redoc, а не локальным
поиском.

## Деплой

Портал — статический сайт: `npm run build` → содержимое `build/` можно
раздать любым HTTP-сервером (nginx, S3, GitHub Pages).

Для GitHub Pages в репозитории есть workflow
`.github/workflows/deploy.yml` (сборка по push в `main`, по расписанию и
вручную). Сайт уже настроен на `https://awakezor.github.io/docuseller/`:
`site.url` и `site.baseUrl` заданы в `portal.config.ts`, а Pages должен быть
включён с источником «GitHub Actions» в настройках репозитория.

## Что осталось за рамками MVP

- проверка актуальности ссылок между репозиториями и версионирование документации;
- кэширование клонированных репозиториев между сборками;
- авторизация и приватный доступ к порталу;
- рендеринг PlantUML без внешнего сервера (локальный jar/сервер уже
  поддерживается через `PLANTUML_SERVER`);
- AsyncAPI/GraphQL-схемы;
- полнотекстовый поиск по OpenAPI-страницам.
