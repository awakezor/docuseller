/**
 * ЕДИНЫЙ ФАЙЛ КОНФИГУРАЦИИ ПОРТАЛА.
 *
 * Здесь задаётся:
 *   1. Метаданные сайта.
 *   2. Источники контента (git-репозитории сервисов или локальные каталоги).
 *   3. Иерархия ссылок в сайдбаре и навигации — она НЕ выводится из файловой системы,
 *      а описывается здесь явно.
 *   4. OpenAPI-спеки, которые рендерятся через Redoc.
 *
 * После изменения этого файла выполните `npm run sync` (или сразу `npm run dev`).
 */

export type SpecConfig = {
  /** Стабильный идентификатор спеки, используется в navigation */
  id: string;
  /** Подпись ссылки в сайдбаре */
  label: string;
  /** Маршрут страницы с документацией API */
  route: string;
  /** Путь к файлу спеки относительно корня портала (см. sync-content.ts) */
  spec: string;
};

export type ServiceSource = {
  /** Идентификатор сервиса: используется в путях docs/services/<id> и openapi/<id> */
  id: string;
  name: string;
  description: string;
  owner?: string;
  /** Технологический стек — выводится бейджами в каталоге сервисов */
  stack?: string[];
  /**
   * Git-URL репозитория сервиса или `local:<путь>` для локального каталога.
   * Пример: https://github.com/org/payments.git
   */
  repo: string;
  /** Ветка, тег или коммит */
  ref?: string;
  /** Каталог с markdown внутри репозитория (по умолчанию `docs`) */
  docsPath?: string;
  /** Каталог с OpenAPI-спеками внутри репозитория (по умолчанию `openapi`) */
  openapiPath?: string;
  /** id спеки из блока specs — ссылка «API» в каталоге сервисов */
  apiSpec?: string;
};

export type NavItem =
  | {label: string; doc: string}
  | {label: string; spec: string}
  | {label: string; href: string}
  | {label: string; items: NavItem[]; collapsed?: boolean};

export type PortalConfig = {
  site: {
    title: string;
    tagline: string;
    url: string;
    baseUrl: string;
    organizationName?: string;
    projectName?: string;
    githubUrl?: string;
  };
  sources: ServiceSource[];
  specs: SpecConfig[];
  navigation: NavItem[];
};

const config: PortalConfig = {
  site: {
    title: 'Docuseller',
    tagline: 'Единая точка входа в документацию сервисов',
    url: 'https://awakezor.github.io',
    baseUrl: '/docuseller/',
    organizationName: 'awakezor',
    projectName: 'docuseller',
    githubUrl: 'https://github.com/awakezor/docuseller',
  },

  /**
   * Источники контента.
   *
   * Для реального подключения замените `repo` на git-URL:
   *
   *   repo: 'https://github.com/example-org/payments.git',
   *   ref: 'main',
   *
   * Приватные репозитории: положите токен в переменную окружения GIT_TOKEN
   * (см. .env.example) — sync подставит его при клонировании.
   */
  sources: [
    {
      id: 'payments',
      name: 'Payments',
      description:
        'Приём платежей, проведение транзакций и работа с платёжными провайдерами.',
      owner: 'team-payments',
      stack: ['TypeScript', 'React', 'Vue', 'PostgreSQL'],
      repo: 'local:demo-sources/payments',
      docsPath: 'docs',
      openapiPath: 'openapi',
      apiSpec: 'payments-api',
    },
    {
      id: 'billing',
      name: 'Billing',
      description:
        'Биллинг, тарифы, начисления и сверка с бухгалтерским учётом.',
      owner: 'team-billing',
      stack: ['TypeScript', 'PostgreSQL', 'Kafka'],
      repo: 'local:demo-sources/billing',
      docsPath: 'docs',
      openapiPath: 'openapi',
      apiSpec: 'billing-api',
    },
  ],

  specs: [
    {
      id: 'payments-api',
      label: 'Payments API (v1)',
      route: '/api/payments',
      spec: 'openapi/payments/payments.v1.yaml',
    },
    {
      id: 'billing-api',
      label: 'Billing API (v1)',
      route: '/api/billing',
      spec: 'openapi/billing/billing.v1.yaml',
    },
  ],

  navigation: [
    {
      label: 'Начало работы',
      items: [
        {label: 'Как пользоваться порталом', doc: 'getting-started'},
        {label: 'Соглашения о контенте', doc: 'conventions'},
      ],
    },
    {
      label: 'Сервисы',
      collapsed: false,
      items: [
        {
          label: 'Payments',
          items: [
            {label: 'Обзор', doc: 'services/payments/index'},
            {
              label: 'Архитектура',
              items: [
                {
                  label: 'Компоненты и потоки',
                  doc: 'services/payments/architecture/overview',
                },
                {
                  label: 'Модель данных',
                  doc: 'services/payments/architecture/data-model',
                },
              ],
            },
            {
              label: 'Руководства',
              items: [
                {
                  label: 'Vue-виджет в документации',
                  doc: 'services/payments/guides/vue-island',
                },
                {
                  label: 'React-компонент в документации',
                  doc: 'services/payments/guides/react-component',
                },
              ],
            },
            {label: 'REST API', spec: 'payments-api'},
            {label: 'История изменений', doc: 'services/payments/changelog'},
          ],
        },
        {
          label: 'Billing',
          items: [
            {label: 'Обзор', doc: 'services/billing/index'},
            {
              label: 'Архитектура и данные',
              doc: 'services/billing/architecture',
            },
            {label: 'REST API', spec: 'billing-api'},
          ],
        },
      ],
    },
  ],
};

export default config;
