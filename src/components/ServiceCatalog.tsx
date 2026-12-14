import React from 'react';
import Link from '@docusaurus/Link';

import portal, {type NavItem, type ServiceSource} from '@site/portal.config';
import manifest from '@site/src/generated/manifest.json';

type ManifestSource = {
  id: string;
  commit: string | null;
  commitDate: string | null;
  docsFiles: number;
  specFiles: number;
  ref: string;
  error?: string;
};

const manifestSources = (manifest as {sources: ManifestSource[]}).sources;

function docRoute(docId: string): string {
  return `/${docId.replace(/\/index$/, '')}`;
}

function collectDocs(items: NavItem[], bucket: string[] = []): string[] {
  for (const item of items) {
    if ('doc' in item) {
      bucket.push(item.doc);
    } else if ('items' in item) {
      collectDocs(item.items, bucket);
    }
  }
  return bucket;
}

function firstDocFor(source: ServiceSource): string | undefined {
  const docs = collectDocs(portal.navigation).filter((docId) =>
    docId.startsWith(`services/${source.id}/`),
  );

  return (
    docs.find((docId) => docId === `services/${source.id}/index`) ?? docs[0]
  );
}

function formatSyncDate(value: string | null): string {
  if (!value) {
    return '—';
  }

  return new Date(value).toLocaleDateString('ru-RU', {timeZone: 'UTC'});
}

function ServiceCard({source}: {source: ServiceSource}) {
  const doc = firstDocFor(source);
  const spec = portal.specs.find((item) => item.id === source.apiSpec);
  const sync = manifestSources.find((item) => item.id === source.id);

  return (
    <article className="service-card">
      <div className="service-card__head">
        <h3 className="service-card__title">{source.name}</h3>
        {sync?.error ? (
          <span className="service-card__status service-card__status--error">
            не синхронизирован
          </span>
        ) : (
          <span className="service-card__status">ok</span>
        )}
      </div>

      <p className="service-card__description">{source.description}</p>

      {source.stack?.length ? (
        <div className="service-card__stack">
          {source.stack.map((tech) => (
            <span className="tech-badge" key={tech}>
              {tech}
            </span>
          ))}
        </div>
      ) : null}

      <div className="service-card__links">
        {doc ? (
          <Link className="service-card__link" to={docRoute(doc)}>
            Документация
          </Link>
        ) : null}
        {spec ? (
          <Link className="service-card__link" to={spec.route}>
            API
          </Link>
        ) : null}
        <Link
          className="service-card__link service-card__link--muted"
          to={source.repo.startsWith('local:') ? '/conventions' : source.repo}>
          {source.repo.startsWith('local:') ? 'Источник' : 'Репозиторий'}
        </Link>
      </div>

      <dl className="service-card__meta">
        {source.owner ? (
          <div>
            <dt>Владелец</dt>
            <dd>{source.owner}</dd>
          </div>
        ) : null}
        <div>
          <dt>Синхронизация</dt>
          <dd>
            {sync
              ? `${sync.docsFiles} док. · ${sync.specFiles} спек · ${
                  sync.commit && sync.commit !== 'local'
                    ? sync.commit.slice(0, 7)
                    : 'local'
                }`
              : 'ещё не выполнялась'}
          </dd>
        </div>
      </dl>
    </article>
  );
}

/**
 * Каталог сервисов. Полностью выводится из portal.config.ts
 * и manifest.json, который создаёт scripts/sync-content.ts.
 */
export default function ServiceCatalog() {
  const syncDate = formatSyncDate(
    (manifest as {generatedAt: string}).generatedAt,
  );

  return (
    <section className="service-catalog">
      <div className="service-catalog__head">
        <h2>Сервисы</h2>
        <span className="service-catalog__sync">
          Контент синхронизирован: {syncDate}
        </span>
      </div>

      <div className="service-grid">
        {portal.sources.map((source) => (
          <ServiceCard key={source.id} source={source} />
        ))}
      </div>
    </section>
  );
}
