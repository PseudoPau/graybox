import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';

const sha = data => crypto.createHash('sha256').update(data).digest('hex');

export function sparkMaterial(directory, chapterId) {
  if (!/^chapter-0[1-8]$/.test(chapterId || '')) throw new Error('Select one chapter-01 through chapter-08.');
  const root = fs.realpathSync(directory);
  const raw = fs.readFileSync(path.join(root, 'manifest.json'));
  const manifest = JSON.parse(raw);
  if (manifest.schema !== 'spark-export-v1' || manifest.collection !== 'graybox') throw new Error('Unsupported Spark export.');
  const read = name => {
    if (typeof name !== 'string' || path.isAbsolute(name) || name.split('/').includes('..') || /[\\:]/.test(name)) throw new Error('Unsafe Spark path.');
    const file = fs.realpathSync(path.join(root, name));
    if (!file.startsWith(root + path.sep)) throw new Error('Spark file escapes export.');
    const data = fs.readFileSync(file);
    if (!manifest.files || sha(data) !== manifest.files[name]) throw new Error('Spark checksum mismatch: ' + name);
    return data.toString('utf8');
  };
  const reader = JSON.parse(read('content.json'));
  if (reader.schema !== 'spark-reader-v1' || reader.collection !== 'graybox') throw new Error('Unsupported reader contract.');
  const chapter = reader.chapters.find(chapter => chapter.id === chapterId);
  const number = chapterId.slice(-2);
  const files = Object.keys(manifest.files).filter(name => name.startsWith('writings/' + number + '-') && name.endsWith('.md'));
  if (!chapter || files.length !== 1) throw new Error('Missing or ambiguous chapter.');
  const text = read(files[0]);
  if (text.length > 30000) throw new Error('Selected article exceeds Studio material limit.');
  const source = `Spark / graybox / ${chapterId}; https://github.com/PseudoPau/Spark; export sha256:${sha(raw)}; article sha256:${manifest.files[files[0]]}`;
  return {title: chapter.title, text, source};
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    if (process.argv.length !== 4) throw new Error('Usage: node scripts/spark-material.mjs EXPORT_DIRECTORY chapter-04');
    process.stdout.write(JSON.stringify(sparkMaterial(process.argv[2], process.argv[3]), null, 2) + '\n');
  } catch (error) { process.stderr.write(error.message + '\n'); process.exitCode = 1; }
}
