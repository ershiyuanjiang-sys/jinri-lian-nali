import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , target, basePath, release] = process.argv;
if (!target || !/^\d+-[a-f0-9]{12}$/.test(release) || !/^(?:\/[\w.-]+)*\/?$/.test(basePath)) {
  throw Error('Usage: node stage-pages.mjs <directory> <base path> <run number>-<short SHA>');
}

const source = fileURLToPath(new URL('./docs/', import.meta.url));
const root = `${basePath.replace(/\/$/, '')}/`;
const assets = `${root}releases/${release}/`;
const versionFolder = join(target, 'releases', release);
await mkdir(versionFolder, { recursive: true });
// Root assets also keep previously cached, unversioned pages working.
await Promise.all([cp(source, target, { recursive: true }), cp(source, versionFolder, { recursive: true })]);

for (const filename of ['index.html', 'model-license.html']) {
  const original = await readFile(join(source, filename), 'utf8');
  const head = `<base href="${assets}">\n  <meta name="site-root" content="${root}">\n  <meta name="site-release" content="${release}">`;
  const checker = filename === 'index.html' ? `  <script type="module" src="${root}site-updates.js?v=${release}"></script>\n` : '';
  const html = original.replace('<meta charset="utf-8">', `$&\n  ${head}`).replace('</head>', `${checker}</head>`);
  await Promise.all([writeFile(join(target, filename), html), writeFile(join(versionFolder, filename), html)]);
}
await writeFile(join(target, 'version.json'), JSON.stringify({ release }));
