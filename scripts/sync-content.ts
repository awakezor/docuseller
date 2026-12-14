/**
 * Синхронизация контента портала из git-репозиториев сервисов.
 *
 * Запуск:
 *   npm run sync                     — синхронизировать все источники
 *   npm run sync -- --only=payments  — только один источник
 *   PORTAL_SKIP_SYNC=1 npm run build — собрать из уже скачанного контента
 *
 * Что делает скрипт для каждого источника из portal.config.ts:
 *   1. Клонирует репозиторий (--depth 1, нужная ветка) во временный каталог.
 *   2. Копирует docsPath  -> docs/services/<source.id>/
 *   3. Копирует openapiPath -> openapi/<source.id>/
 *   4. Пишет метаданные синхронизации в src/generated/manifest.json
 *
 * Для приватных репозиториев достаточно задать GIT_TOKEN (или GITHUB_TOKEN):
 * токен подставляется в https-URL только на время клонирования и не попадает
 * в манифест и логи.
 */

import {execFileSync} from 'node:child_process';
import {
  cp,
  mkdir,
  mkdtemp,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import portal, {type ServiceSource} from '../portal.config';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOCS_OUT = path.join(ROOT, 'docs', 'services');
const OPENAPI_OUT = path.join(ROOT, 'openapi');
const MANIFEST_PATH = path.join(ROOT, 'src', 'generated', 'manifest.json');

const IGNORED = /(^|[/\\])(\.git|node_modules|\.DS_Store)([/\\]|$)/;

type ManifestSource = {
  id: string;
  name: string;
  repo: string;
  ref: string;
  commit: string | null;
  commitDate: string | null;
  docsPath: string;
  openapiPath: string;
  docsFiles: number;
  specFiles: number;
  error?: string;
};

type Manifest = {
  generatedAt: string;
  sources: ManifestSource[];
};

function log(message: string) {
  // eslint-disable-next-line no-console
  console.log(message);
}

async function pathExists(target: string): Promise<boolean> {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

async function countFiles(target: string, extensions: string[]): Promise<number> {
  if (!(await pathExists(target))) {
    return 0;
  }

  let count = 0;

  for (const entry of await readdir(target, {withFileTypes: true})) {
    if (IGNORED.test(entry.name)) {
      continue;
    }

    const fullPath = path.join(target, entry.name);

    if (entry.isDirectory()) {
      count += await countFiles(fullPath, extensions);
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      count += 1;
    }
  }

  return count;
}

function withToken(repoUrl: string): string {
  const token = process.env.GIT_TOKEN ?? process.env.GITHUB_TOKEN;

  if (!token || !/^https?:\/\//i.test(repoUrl)) {
    return repoUrl;
  }

  const url = new URL(repoUrl);
  url.username = 'x-access-token';
  url.password = token;
  return url.toString();
}

async function copyDirectory(sourceDir: string, destDir: string) {
  await rm(destDir, {recursive: true, force: true});
  await mkdir(path.dirname(destDir), {recursive: true});
  await cp(sourceDir, destDir, {
    recursive: true,
    filter: (sourcePath) => !IGNORED.test(sourcePath),
  });
}

/**
 * Копирует контент в промежуточный каталог и подменяет целевой только после
 * успешного копирования. Если источник недоступен, прошлая версия документации
 * остаётся на месте — сборка не остаётся без контента.
 */
async function replaceDirectory(sourceDir: string, destDir: string) {
  const staging = `${destDir}.syncing`;
  await copyDirectory(sourceDir, staging);

  try {
    await rm(destDir, {recursive: true, force: true});
    await rename(staging, destDir);
  } catch (error) {
    await rm(staging, {recursive: true, force: true});
    throw error;
  }
}

async function syncFromGit(source: ServiceSource): Promise<{
  dir: string;
  commit: string;
  commitDate: string;
  cleanup: () => Promise<void>;
}> {
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), `portal-${source.id}-`));
  const args = ['clone', '--depth', '1', '--single-branch', '--quiet'];

  if (source.ref) {
    args.push('--branch', source.ref);
  }

  args.push(withToken(source.repo), tmpDir);

  try {
    execFileSync('git', args, {
      stdio: ['ignore', 'ignore', 'pipe'],
      env: {
        ...process.env,
        // Не даём git ждать ввода пароля в CI
        GIT_TERMINAL_PROMPT: '0',
      },
    });
  } catch (error) {
    await rm(tmpDir, {recursive: true, force: true});
    const stderr = (error as {stderr?: Buffer}).stderr?.toString().trim();
    throw new Error(
      `git clone ${source.repo}${source.ref ? `#${source.ref}` : ''} не удался${
        stderr ? `: ${stderr.split('\n').pop()}` : ''
      }`,
    );
  }

  const git = (...gitArgs: string[]) =>
    execFileSync('git', gitArgs, {cwd: tmpDir}).toString().trim();

  return {
    dir: tmpDir,
    commit: git('rev-parse', 'HEAD'),
    commitDate: git('log', '-1', '--format=%cI'),
    cleanup: () => rm(tmpDir, {recursive: true, force: true}),
  };
}

async function syncSource(source: ServiceSource): Promise<ManifestSource> {
  const docsPath = source.docsPath ?? 'docs';
  const openapiPath = source.openapiPath ?? 'openapi';
  const destDocs = path.join(DOCS_OUT, source.id);
  const destSpecs = path.join(OPENAPI_OUT, source.id);

  const entry: ManifestSource = {
    id: source.id,
    name: source.name,
    repo: source.repo,
    ref: source.ref ?? 'default',
    commit: null,
    commitDate: null,
    docsPath,
    openapiPath,
    docsFiles: 0,
    specFiles: 0,
  };

  // Старый контент не удаляем заранее: если источник недоступен, останется
  // последняя успешная версия (см. replaceDirectory).
  let baseDir: string;
  let cleanup: (() => Promise<void>) | undefined;

  if (source.repo.startsWith('local:')) {
    baseDir = path.resolve(ROOT, source.repo.slice('local:'.length));
    if (!(await pathExists(baseDir))) {
      throw new Error(`локальный источник не найден: ${baseDir}`);
    }
    entry.commit = 'local';
    entry.commitDate = null;
  } else {
    const cloned = await syncFromGit(source);
    baseDir = cloned.dir;
    cleanup = cloned.cleanup;
    entry.commit = cloned.commit;
    entry.commitDate = cloned.commitDate;
  }

  try {
    const docsSource = path.join(baseDir, docsPath);
    const specsSource = path.join(baseDir, openapiPath);

    if (await pathExists(docsSource)) {
      await replaceDirectory(docsSource, destDocs);
      entry.docsFiles = await countFiles(destDocs, ['.md', '.mdx']);
    } else {
      // В репозитории больше нет каталога с документацией — убираем устаревший
      await rm(destDocs, {recursive: true, force: true});
    }

    if (await pathExists(specsSource)) {
      await replaceDirectory(specsSource, destSpecs);
      entry.specFiles = await countFiles(destSpecs, ['.yaml', '.yml', '.json']);
    } else {
      await rm(destSpecs, {recursive: true, force: true});
    }
  } finally {
    await cleanup?.();
  }

  return entry;
}

async function cleanStaleOutputs(
  baseDir: string,
  activeIds: string[],
  label: string,
) {
  if (!(await pathExists(baseDir))) {
    return;
  }

  for (const entry of await readdir(baseDir, {withFileTypes: true})) {
    const isStaging = entry.name.endsWith('.syncing');

    // Удаляем только каталоги источников, которых больше нет в конфиге;
    // статические файлы/каталоги пользователя не трогаем.
    if (
      entry.isDirectory() &&
      (isStaging || !activeIds.includes(entry.name))
    ) {
      await rm(path.join(baseDir, entry.name), {
        recursive: true,
        force: true,
      });
      log(`  🧹 удалён устаревший каталог ${label}/${entry.name}`);
    }
  }
}

async function main() {
  if (process.env.PORTAL_SKIP_SYNC === '1') {
    log('⏭  PORTAL_SKIP_SYNC=1 — синхронизация пропущена');
    return;
  }

  const onlyArg = process.argv.find((arg) => arg.startsWith('--only='));
  const only = onlyArg?.split('=')[1];
  const sources = only
    ? portal.sources.filter((source) => source.id === only)
    : portal.sources;

  if (only && sources.length === 0) {
    throw new Error(`Источник "${only}" не найден в portal.config.ts`);
  }

  log(`🔄 Синхронизация контента (${sources.length} источник(ов))`);

  await mkdir(DOCS_OUT, {recursive: true});
  await mkdir(OPENAPI_OUT, {recursive: true});
  await mkdir(path.dirname(MANIFEST_PATH), {recursive: true});

  const manifest: Manifest = {
    generatedAt: new Date().toISOString(),
    sources: [],
  };
  let failed = 0;

  for (const source of sources) {
    try {
      const entry = await syncSource(source);
      manifest.sources.push(entry);
      log(
        `  ✅ ${source.name.padEnd(16)} docs: ${String(entry.docsFiles).padStart(3)}` +
          `  specs: ${entry.specFiles}` +
          (entry.commit && entry.commit !== 'local'
            ? `  @ ${entry.commit.slice(0, 7)}`
            : ''),
      );
    } catch (error) {
      failed += 1;
      const message = error instanceof Error ? error.message : String(error);
      manifest.sources.push({
        id: source.id,
        name: source.name,
        repo: source.repo,
        ref: source.ref ?? 'default',
        commit: null,
        commitDate: null,
        docsPath: source.docsPath ?? 'docs',
        openapiPath: source.openapiPath ?? 'openapi',
        docsFiles: 0,
        specFiles: 0,
        error: message,
      });
      // eslint-disable-next-line no-console
      console.error(`  ❌ ${source.name}: ${message}`);
    }
  }

  await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);

  if (!only) {
    const activeIds = portal.sources.map((source) => source.id);
    await cleanStaleOutputs(DOCS_OUT, activeIds, 'docs/services');
    await cleanStaleOutputs(OPENAPI_OUT, activeIds, 'openapi');
  }

  if (failed > 0) {
    // Не валим локальную разработку из-за недоступного источника,
    // но в CI (PORTAL_STRICT_SYNC=1) это должно быть ошибкой.
    if (process.env.PORTAL_STRICT_SYNC === '1' || process.env.CI) {
      process.exitCode = 1;
      // eslint-disable-next-line no-console
      console.error(`\n${failed} источник(ов) не синхронизировано`);
    } else {
      log(`\n⚠️  ${failed} источник(ов) не синхронизировано (сборка продолжится)`);
    }
  } else {
    log('✨ Готово');
  }
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
