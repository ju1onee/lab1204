import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const publishedFiles = new Set(['/', '/index.html', '/style.css', '/node_modules/p5/lib/p5.min.js']);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
};

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const publicDirectory = path.startsWith('/assets/') || path.startsWith('/src/');
    if (!publicDirectory && !publishedFiles.has(path)) throw new Error('File not found');
    if (path.includes('\\') || path.includes(':') || path.split('/').some((part) => part.startsWith('.'))) {
      throw new Error('File not found');
    }
    const file = resolve(root, path === '/' ? 'index.html' : '.' + path);
    if (!file.startsWith(resolve(root) + sep)) throw new Error('File not found');
    const info = await stat(file);
    if (!info.isFile()) throw new Error('File not found');
    res.setHeader('Content-Type', types[extname(file).toLowerCase()] || 'application/octet-stream');
    res.setHeader('Content-Length', info.size);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(Number(process.env.PORT || 3000), 'localhost', () => {
  console.log('2016 TIME SLIP  http://localhost:' + (process.env.PORT || 3000));
});
