import React, {useEffect, useMemo, useState} from 'react';

type Props = {
  /** Исходник DBML (передаётся remark-плагином) */
  code: string;
  /** Метаданные из заголовка блока: title="..." */
  meta?: string;
};

type DbmlField = {
  name: string;
  type: string;
  pk?: boolean;
  unique?: boolean;
  notNull?: boolean;
  increment?: boolean;
  note?: string;
  defaultValue?: string;
};

type DbmlTable = {
  name: string;
  note?: string;
  fields: DbmlField[];
};

type DbmlRef = {
  fromTable: string;
  fromFields: string[];
  toTable: string;
  toFields: string[];
};

type ParsedDbml = {
  tables: DbmlTable[];
  refs: DbmlRef[];
};

type Endpoint = {
  relation: string;
  tableName: string;
  fieldNames: string[];
};

/**
 * Парсит DBML на клиенте через @dbml/core (ленивая загрузка, чтобы не
 * раздувать основной бандл) и рисует ER-представление: карточки таблиц
 * и список связей. Это не графический редактор, но для документации
 * модели данных читается лучше, чем исходный DBML.
 */
async function parseDbml(code: string): Promise<ParsedDbml> {
  const {Parser} = await import('@dbml/core');
  const database = new Parser().parse(code, 'dbml');

  const tables: DbmlTable[] = (database.schemas ?? []).flatMap((schema) =>
    schema.tables.map((table) => ({
      name: table.name,
      note: table.note ?? undefined,
      fields: table.fields.map((field) => ({
        name: field.name,
        type: field.type?.type_name ?? 'unknown',
        pk: Boolean(field.pk),
        unique: Boolean(field.unique),
        notNull: Boolean(field.not_null),
        increment: Boolean(field.increment),
        note: field.note ?? undefined,
        defaultValue: field.dbdefault?.value,
      })),
    })),
  );

  const refs: DbmlRef[] = (database.schemas ?? []).flatMap((schema) =>
    schema.refs.map((ref) => {
      const endpoints = ref.endpoints as Endpoint[];
      const many = endpoints.find((endpoint) => endpoint.relation === '*');
      const from = many ?? endpoints[0];
      const to = endpoints.find((endpoint) => endpoint !== from) ?? endpoints[1];

      return {
        fromTable: from.tableName,
        fromFields: from.fieldNames,
        toTable: to.tableName,
        toFields: to.fieldNames,
      };
    }),
  );

  return {tables, refs};
}

function captionFromMeta(meta?: string): string | undefined {
  if (!meta) {
    return undefined;
  }

  const match = /(?:title|caption)\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+))/.exec(
    meta,
  );
  return match?.[1] ?? match?.[2] ?? match?.[3];
}

export default function Dbml({code, meta}: Props) {
  const [parsed, setParsed] = useState<ParsedDbml | null>(null);
  const [error, setError] = useState<string | null>(null);
  const caption = captionFromMeta(meta);
  const source = code.trim();

  useEffect(() => {
    let cancelled = false;
    setParsed(null);
    setError(null);

    parseDbml(source)
      .then((result) => {
        if (!cancelled) {
          setParsed(result);
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [source]);

  const foreignKeys = useMemo(() => {
    const keys = new Set<string>();
    parsed?.refs.forEach((ref) => {
      ref.fromFields.forEach((field) =>
        keys.add(`${ref.fromTable}.${field}`),
      );
    });
    return keys;
  }, [parsed]);

  return (
    <figure className="diagram diagram--dbml">
      {caption ? <figcaption>{caption}</figcaption> : null}

      {error ? (
        <div className="dbml-error">
          <strong>Не удалось разобрать DBML:</strong> {error}
        </div>
      ) : null}

      {!parsed && !error ? (
        <div className="dbml-loading">Разбор DBML…</div>
      ) : null}

      {parsed ? (
        <>
          <div className="dbml-grid">
            {parsed.tables.map((table) => (
              <div className="dbml-table" key={table.name}>
                <div className="dbml-table__header">{table.name}</div>
                {table.note ? (
                  <div className="dbml-table__note">{table.note}</div>
                ) : null}
                <table className="dbml-table__fields">
                  <tbody>
                    {table.fields.map((field) => (
                      <tr key={field.name}>
                        <td className="dbml-field__name">
                          {field.pk ? (
                            <span className="dbml-badge dbml-badge--pk" title="Первичный ключ">
                              PK
                            </span>
                          ) : null}
                          {foreignKeys.has(`${table.name}.${field.name}`) ? (
                            <span className="dbml-badge dbml-badge--fk" title="Внешний ключ">
                              FK
                            </span>
                          ) : null}
                          {field.name}
                        </td>
                        <td className="dbml-field__type">
                          {field.type}
                          {field.unique ? (
                            <span className="dbml-badge dbml-badge--unique" title="Уникальное">
                              U
                            </span>
                          ) : null}
                          {field.notNull ? (
                            <span className="dbml-badge dbml-badge--notnull" title="NOT NULL">
                              NN
                            </span>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>

          {parsed.refs.length > 0 ? (
            <div className="dbml-refs">
              <div className="dbml-refs__title">Связи</div>
              <ul>
                {parsed.refs.map((ref, index) => (
                  <li key={`${ref.fromTable}-${ref.toTable}-${index}`}>
                    <code>
                      {ref.fromTable}.{ref.fromFields.join(', ')}
                    </code>{' '}
                    → <code>
                      {ref.toTable}.{ref.toFields.join(', ')}
                    </code>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : null}

      <details className="diagram__source">
        <summary>Исходник DBML</summary>
        <pre>
          <code>{source}</code>
        </pre>
      </details>
    </figure>
  );
}
