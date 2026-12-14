/**
 * Валидация конфигурации портала до сборки.
 *
 * Проверяет, что все doc-идентификаторы и OpenAPI-спеки, упомянутые
 * в portal.config.ts, реально существуют после синхронизации.
 * Запускается автоматически перед `npm run build`.
 */

import {readdir, stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import portal, {type NavItem} from '../portal.config';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOCS_DIR = path.join(ROOT, 'docs');

const errors: string[] = [];
const warnings: string[] = [];

async function pathExists(target: string): Promise<boolean> {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

async function collectDocIds(dir: string, base = ''): Promise<string[]> {
  if (!(await pathExists(dir))) {
    return [];
  }

  const ids: string[] = [];

  for (const entry of await readdir(dir, {withFileTypes: true})) {
    // _partials и _draft.md — служебные файлы MDX, у них нет doc id
    if (entry.name.startsWith('_') || entry.name.startsWith('.')) {
      continue;
    }

    const relative = base ? `${base}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      ids.push(...(await collectDocIds(path.join(dir, entry.name), relative)));
    } else if (/\.mdx?$/.test(entry.name)) {
      ids.push(relative.replace(/\.mdx?$/, ''));
    }
  }

  return ids;
}

function collectReferencedDocs(items: NavItem[], bucket: Set<string>) {
  for (const item of items) {
    if ('doc' in item) {
      bucket.add(item.doc);
    } else if ('items' in item) {
      collectReferencedDocs(item.items, bucket);
    }
  }
}

async function main() {
  const docIds = new Set(await collectDocIds(DOCS_DIR));
  const referencedDocs = new Set<string>();
  collectReferencedDocs(portal.navigation, referencedDocs);

  for (const docId of referencedDocs) {
    if (!docIds.has(docId)) {
      errors.push(
        `navigation ссылается на несуществующий документ "${docId}" ` +
          `(ожидался файл docs/${docId}.md или docs/${docId}.mdx)`,
      );
    }
  }

  const specIds = new Set(portal.specs.map((spec) => spec.id));

  for (const spec of portal.specs) {
    const specPath = path.join(ROOT, spec.spec);
    if (!(await pathExists(specPath))) {
      errors.push(
        `спека "${spec.id}" не найдена: ${spec.spec} ` +
          '(проверьте openapiPath у источника и блок specs)',
      );
    }
  }

  for (const source of portal.sources) {
    if (source.apiSpec && !specIds.has(source.apiSpec)) {
      errors.push(
        `источник "${source.id}" ссылается на неизвестную спеку "${source.apiSpec}"`,
      );
    }
  }

  const unreferenced = [...docIds].filter(
    (docId) => !referencedDocs.has(docId),
  );
  for (const docId of unreferenced) {
    warnings.push(`документ не добавлен в navigation: docs/${docId}.md`);
  }

  for (const message of warnings) {
    // eslint-disable-next-line no-console
    console.warn(`⚠️  ${message}`);
  }

  if (errors.length > 0) {
    // eslint-disable-next-line no-console
    console.error(`\n❌ Валидация конфигурации не пройдена (${errors.length}):`);
    for (const message of errors) {
      // eslint-disable-next-line no-console
      console.error(`   • ${message}`);
    }
    process.exit(1);
  }

  // eslint-disable-next-line no-console
  console.log(
    `✅ Конфигурация валидна: ${referencedDocs.size} документов, ` +
      `${portal.specs.length} OpenAPI-спек, ${portal.sources.length} источников`,
  );
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
