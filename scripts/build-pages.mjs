// Build the static GitHub Pages tree from graybox-mvp/public.
//
// The runtime server only reads files from public/, so the published site is a
// plain mirror of that directory with the research evidence folders and the
// ignored Genesis engine export left out. Paths stay identical to local
// preview: /final/studies/production-recollection/hud-world.html resolves the
// same way on 127.0.0.1:4350 and on the Pages URL.
//
//   node scripts/build-pages.mjs          # writes output/pages
//
// The one exception is the D032 evidence folder, which the review page links
// and displays; it is copied back after the generic exclusion.

import {cp, mkdir, readFile, readdir, rm, stat, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'graybox-mvp/public');
const output = path.join(root, 'output/pages');

// Directories that never belong on the public site: research evidence (heavy
// screenshots and recordings), the git-ignored Godot export and any local
// dependency folders.
const excludedNames = new Set(['evidence', 'genesis-engine', 'node_modules', '.DS_Store', 'editor']);
// The D032 review page shows its own evidence set, and compares three figures
// against the D031 evidence. Everything else marked evidence stays in the repo.
const reinstated = [
  'final/studies/production-recollection/evidence',
  'final/studies/production-world/evidence/E.png',
  'final/studies/production-world/evidence/F.png',
  'final/studies/production-world/evidence/Reference-Book.png',
];

await rm(output, {recursive: true, force: true});
await mkdir(output, {recursive: true});

await cp(source, output, {
  recursive: true,
  filter: src => {
    const rel = path.relative(source, src);
    if (!rel) return true;
    // Publish only the current line: the flight, the recollection studies and
    // the Three.js vendor they import. Older studies stay in the repository.
    const publishedPrefixes = [
      'final' + path.sep + 'studies' + path.sep + 'production-recollection',
      'final' + path.sep + 'studies' + path.sep + 'production-continuum',
      'final' + path.sep + 'studies' + path.sep + 'production-staging',
      'final' + path.sep + 'studies' + path.sep + 'production-bde',
      'final' + path.sep + 'studies' + path.sep + 'production-p01',
      'final' + path.sep + 'genealogy-config.js',
      'exhibition' + path.sep + 'vendor',
    ];
    if (!publishedPrefixes.some(prefix => rel === prefix || rel.startsWith(prefix + path.sep) || prefix.startsWith(rel + path.sep))) return false;
    return !rel.split(path.sep).some(part => excludedNames.has(part));
  },
});

// fs.cp creates the destination directory before filtering its children, so
// excluded folders can survive as empty shells.
async function pruneEmpty(directory) {
  let kept = 0;
  for (const entry of await readdir(directory, {withFileTypes: true})) {
    const full = path.join(directory, entry.name);
    if (!entry.isDirectory()) {
      kept += 1;
      continue;
    }
    const nested = await pruneEmpty(full);
    if (nested) kept += nested;
    else await rm(full, {recursive: true, force: true});
  }
  return kept;
}
await pruneEmpty(output);

for (const rel of reinstated) {
  await cp(path.join(source, rel), path.join(output, rel), {recursive: true});
}

await writeFile(path.join(output, '.nojekyll'), '');
const flightEntry = 'final/studies/production-recollection/hud-world.html';
const flightHtml = await readFile(path.join(source, flightEntry), 'utf8');
const rootHtml = flightHtml.replace('<head>', `<head>\n<base href="final/studies/production-recollection/">`);
await writeFile(path.join(output, 'index.html'), rootHtml);
await writeFile(path.join(output, '.nojekyll'), '');

async function measure(directory) {
  let bytes = 0;
  let files = 0;
  for (const entry of await readdir(directory, {withFileTypes: true})) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      const nested = await measure(full);
      bytes += nested.bytes;
      files += nested.files;
    } else {
      bytes += (await stat(full)).size;
      files += 1;
    }
  }
  return {bytes, files};
}

const {bytes, files} = await measure(output);
console.log(`pages build → ${path.relative(root, output)}`);
console.log(`${files} files, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
