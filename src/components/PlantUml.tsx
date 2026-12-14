import React, {useMemo} from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import plantumlEncoder from 'plantuml-encoder';

type Props = {
  /** Исходник диаграммы (передаётся remark-плагином) */
  code: string;
  /** Метаданные из заголовка блока: title="..." или caption="..." */
  meta?: string;
};

function extractCaption(meta?: string): string | undefined {
  if (!meta) {
    return undefined;
  }

  const match = /(?:title|caption)\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+))/.exec(
    meta,
  );
  return match?.[1] ?? match?.[2] ?? match?.[3];
}

/**
 * Рендерит PlantUML-диаграмму в SVG через PlantUML-сервер (см. customFields.plantumlServer).
 * Для офлайн-режима поднимите локальный сервер и задайте PLANTUML_SERVER.
 */
export default function PlantUml({code, meta}: Props) {
  const {siteConfig} = useDocusaurusContext();
  const server =
    (siteConfig.customFields?.plantumlServer as string | undefined) ??
    'https://www.plantuml.com/plantuml/svg/';

  const source = code.trim();
  const caption = extractCaption(meta);
  const url = useMemo(
    () => `${server.replace(/\/?$/, '/')}${plantumlEncoder.encode(source)}`,
    [server, source],
  );

  return (
    <figure className="diagram diagram--plantuml">
      <a
        className="diagram__link"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        title="Открыть диаграмму в новой вкладке">
        <img
          className="diagram__image"
          src={url}
          alt={caption ?? 'PlantUML-диаграмма'}
          loading="lazy"
        />
      </a>
      {caption ? <figcaption>{caption}</figcaption> : null}
      <details className="diagram__source">
        <summary>Исходник PlantUML</summary>
        <pre>
          <code>{source}</code>
        </pre>
      </details>
    </figure>
  );
}
