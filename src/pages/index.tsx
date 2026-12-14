import React from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';

import ServiceCatalog from '@site/src/components/ServiceCatalog';
import portal from '@site/portal.config';

const features = [
  {
    title: 'Контент из git',
    body: 'Документация сервисов не копируется руками: sync-скрипт забирает docs/ и openapi/ из репозиториев и фиксирует коммит в манифесте.',
  },
  {
    title: 'Иерархия в конфиге',
    body: 'Порядок и вложенность разделов описаны в portal.config.ts. Файловая структура может быть любой — портал покажет ровно то, что настроено.',
  },
  {
    title: 'Markdown + диаграммы',
    body: 'Обычный markdown, OpenAPI через Redoc, PlantUML и DBML из кодовых блоков, плюс интерактивные React- и Vue-островки.',
  },
];

export default function Home() {
  const firstSpec = portal.specs[0];

  return (
    <Layout title="Документация сервисов" description={portal.site.tagline}>
      <header className="portal-hero">
        <div className="container">
          <p className="portal-hero__eyebrow">Единая документация</p>
          <h1 className="portal-hero__title">{portal.site.title}</h1>
          <p className="portal-hero__tagline">
            {portal.site.tagline}. Markdown, OpenAPI, PlantUML, DBML и живые
            React/Vue-компоненты — в одном портале с полнотекстовым поиском.
          </p>
          <div className="portal-hero__actions">
            <Link className="button button--primary button--lg" to="/getting-started">
              Начать работу
            </Link>
            {firstSpec ? (
              <Link className="button button--outline button--lg" to={firstSpec.route}>
                Открыть API
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      <main className="container portal-main">
        <ServiceCatalog />

        <section className="portal-features">
          {features.map((feature) => (
            <article className="portal-feature" key={feature.title}>
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
            </article>
          ))}
        </section>

        <section className="portal-how">
          <div>
            <h2>Как добавить сервис</h2>
            <p>
              Добавьте источник и раздел в <code>portal.config.ts</code>, затем
              выполните <code>npm run sync</code>. Ссылки в сайдбаре появятся
              автоматически — конфиг является единственным источником правды.
            </p>
            <Link to="/conventions">Соглашения о контенте →</Link>
          </div>
          <pre className="portal-how__code">
            <code>{`sources: [
  {
    id: 'payments',
    repo: 'https://github.com/org/payments.git',
    ref: 'main',
    docsPath: 'docs',
    openapiPath: 'openapi',
  },
]`}</code>
          </pre>
        </section>
      </main>
    </Layout>
  );
}
