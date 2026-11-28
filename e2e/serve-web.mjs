#!/usr/bin/env node
/**
 * Static server for the exported Expo web build with SPA fallback.
 * Expo Router uses client-side routes, so `/profile`, `/wallet-keys`, etc.
 * must return index.html instead of 404.
 */
import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(
  process.argv[2] ?? process.env.E2E_WEB_DIR ?? path.join(process.cwd(), 'e2e', 'web-build'),
);
const port = Number(process.env.WEB_PORT ?? 19006);

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json',
};

http
  .createServer((req, res) => {
    const url = decodeURIComponent((req.url ?? '/').split('?')[0]);
    const candidate = path.join(root, path.normalize(url).replace(/^(\.\.[/\\])+/, ''));
    const file =
      candidate.startsWith(root) && existsSync(candidate) && statSync(candidate).isFile()
        ? candidate
        : path.join(root, 'index.html');
    const ext = path.extname(file).toLowerCase();
    res.setHeader('content-type', types[ext] ?? 'application/octet-stream');
    res.setHeader('cache-control', 'no-store');
    createReadStream(file)
      .on('error', () => {
        res.statusCode = 500;
        res.end('web build not found');
      })
      .pipe(res);
  })
  .listen(port, '127.0.0.1', () => {
    console.log(`idif web e2e server: http://127.0.0.1:${port} (root ${root})`);
  });
