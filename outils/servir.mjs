// Petit serveur local pour voir les œuvres : npm run voir
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, '');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4' };
const port = Number(process.env.PORT ?? 4173);
createServer(async (requete, reponse) => {
  try {
    const { pathname } = new URL(requete.url, 'http://localhost');
    const chemin = resolve(racine, `.${decodeURIComponent(pathname === '/' ? '/index.html' : pathname)}`);
    const type = TYPES[extname(chemin)];
    if (!chemin.startsWith(racine + sep) || !type) throw new Error('refusé');
    const contenu = await readFile(chemin);
    reponse.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }).end(contenu);
  } catch {
    reponse.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Introuvable');
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
