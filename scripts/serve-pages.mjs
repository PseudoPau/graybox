// Serve the built site from output/pages so it can be tried exactly as it will
// be published: no dev middleware, only the files the build wrote.
//
//   node scripts/build-pages.mjs && node scripts/serve-pages.mjs
//
// GRAYBOX_PAGES_PORT changes the port (default 4351).

import http from 'node:http';
import {createReadStream, statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'output/pages');
const port = Number(process.env.GRAYBOX_PAGES_PORT || 4351);
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.mp4': 'video/mp4',
};

http.createServer((req, res) => {
  let pathname = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = path.join(root, pathname);
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end('forbidden'); return; }
  try {
    const info = statSync(file);
    if (!info.isFile()) throw new Error('not a file');
    res.writeHead(200, {
      'Content-Type': types[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'}).end('not found');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Graybox build · http://127.0.0.1:${port}/`);
  console.log('Entry: 航行视野 → final/studies/production-recollection/hud-world.html');
});
