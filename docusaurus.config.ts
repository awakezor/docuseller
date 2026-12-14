import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import type * as Redocusaurus from 'redocusaurus';
import {themes as prismThemes} from 'prism-react-renderer';

import portal from './portal.config';
import remarkDiagrams from './plugins/remark-diagrams.mjs';

const config: Config = {
  title: portal.site.title,
  tagline: portal.site.tagline,
  favicon: 'img/favicon.svg',

  url: portal.site.url,
  baseUrl: portal.site.baseUrl,
  organizationName: portal.site.organizationName,
  projectName: portal.site.projectName,
  trailingSlash: false,

  onBrokenLinks: 'throw',
  onBrokenAnchors: 'warn',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  i18n: {
    defaultLocale: 'ru',
    locales: ['ru'],
  },

  presets: [
    [
      'classic',
      {
        docs: {
          // Документация — корень портала: /services/payments/...
          routeBasePath: '/',
          // Иерархия задаётся в portal.config.ts, а не файловой системой
          sidebarPath: './sidebars.ts',
          // ```plantuml и ```dbml превращаются в React-компоненты
          remarkPlugins: [remarkDiagrams],
          breadcrumbs: true,
          showLastUpdateTime: false,
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
        sitemap: {
          changefreq: 'weekly',
          priority: 0.5,
        },
      } satisfies Preset.Options,
    ],
    [
      'redocusaurus',
      {
        specs: portal.specs.map((spec) => ({
          id: spec.id,
          spec: spec.spec,
          route: spec.route,
        })),
        theme: {
          primaryColor: '#0f0f0f',
          primaryColorDark: '#a6ed00',
        },
      },
    ] satisfies Redocusaurus.PresetEntry,
  ],

  plugins: [
    // Поддержка Vue SFC (.vue) в webpack-сборке
    './plugins/vue-webpack.cjs',
    [
      '@easyops-cn/docusaurus-search-local',
      {
        hashed: true,
        language: ['ru', 'en'],
        docsRouteBasePath: '/',
        // Блога на портале нет — не индексируем blog/
        indexBlog: false,
        highlightSearchTermsOnTargetPage: true,
        explicitSearchResultPath: true,
        searchBarShortcutHint: true,
      },
    ],
  ],

  themeConfig: {
    image: 'img/social-card.svg',
    colorMode: {
      defaultMode: 'light',
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: portal.site.title,
      logo: {
        alt: portal.site.title,
        src: 'img/logo.svg',
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'main',
          position: 'left',
          label: 'Документация',
        },
        {
          label: 'API',
          position: 'left',
          items: portal.specs.map((spec) => ({
            label: spec.label,
            to: spec.route,
          })),
        },
        {
          to: '/',
          label: 'Сервисы',
          position: 'left',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Документация',
          items: [
            {label: 'Начало работы', to: '/getting-started'},
            {label: 'Соглашения', to: '/conventions'},
          ],
        },
        {
          title: 'API',
          items: portal.specs.map((spec) => ({
            label: spec.label,
            to: spec.route,
          })),
        },
        {
          title: 'Ссылки',
          items: [
            ...(portal.site.githubUrl
              ? [{label: 'GitHub', href: portal.site.githubUrl}]
              : []),
            {label: 'Docusaurus', href: 'https://docusaurus.io'},
          ],
        },
      ],
      copyright: `© ${new Date().getFullYear()} Docuseller. Собрано на Docusaurus.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['bash', 'json', 'yaml', 'sql', 'typescript', 'diff'],
    },
  } satisfies Preset.ThemeConfig,

  customFields: {
    /**
     * Сервер PlantUML для рендеринга диаграмм.
     * Для полностью офлайн-режима поднимите локальный сервер:
     *   docker run -d -p 8080:8080 plantuml/plantuml-server:jetty
     * и задайте PLANTUML_SERVER=http://localhost:8080/plantuml/svg/
     */
    plantumlServer:
      process.env.PLANTUML_SERVER ?? 'https://www.plantuml.com/plantuml/svg/',
  },
};

export default config;
