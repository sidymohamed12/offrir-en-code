// Fabrique une vidéo ou une image, sans navigateur.
//   node outils/rendre.mjs tulipes                    → apercus/tulipes.mp4
//   node outils/rendre.mjs tulipes --image 6          → apercus/tulipes.png (à 6 s)
//   node outils/rendre.mjs tulipes --detoure 7        → apercus/tulipes.webp (fond transparent)
//   node outils/rendre.mjs tulipes --titre "pour Awa" --sortie awa.mp4
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { parseArgs } from 'node:util';
import { Scene } from '../moteur/scene.js';
import { Composition, Detourage, LARGEUR, HAUTEUR, HAUTEUR_SCENE } from '../moteur/composition.js';

const { values: v, positionals: [nom] } = parseArgs({
  allowPositionals: true,
  options: { image: { type: 'string' }, detoure: { type: 'string' }, titre: { type: 'string' }, sortie: { type: 'string' }, ips: { type: 'string', default: '30' } },
});
const chemin = new URL(`../oeuvres/${nom}/oeuvre.js`, import.meta.url);
if (!/^[a-z0-9-]+$/.test(nom ?? '') || !existsSync(chemin)) {
  console.error('Œuvre inconnue. Exemple : npm run rendre -- tulipes');
  process.exit(1);
}
const { default: oeuvre } = await import(chemin);
const scene = new Scene();
if (v.detoure !== undefined) {
  scene.vitrine = true;
  oeuvre.dessiner(scene, Number(v.detoure));
  const image = new Detourage(await readFile(chemin, 'utf8')).composer(scene, new Uint8ClampedArray(LARGEUR * HAUTEUR_SCENE * 4), false);
  const cible = v.sortie ?? `apercus/${nom}.webp`;
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${LARGEUR}x${HAUTEUR_SCENE}`, '-i', '-',
    '-vf', 'scale=640:-2', '-frames:v', '1', '-c:v', 'libwebp', '-quality', '82', cible], { input: Buffer.from(image), stdio: ['pipe', 'inherit', 'inherit'] });
  if (r.status === 0) console.log(cible);
  process.exit(r.status ?? 1);
}
const page = new Composition({ code: await readFile(chemin, 'utf8'), titre: v.titre ?? oeuvre.signature, debut: oeuvre.debutCode });
page.enGrand = v.titre !== undefined;
const ips = Number(v.ips), fixe = v.image !== undefined;
const sortie = v.sortie ?? `apercus/${nom}.${fixe ? 'png' : 'mp4'}`;
const total = fixe ? 1 : Math.round(oeuvre.duree * ips);
const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-blocksize', String(LARGEUR * HAUTEUR * 4), '-pix_fmt', 'rgba', '-s', `${LARGEUR}x${HAUTEUR}`, '-r', String(ips), '-i', '-',
  ...(fixe ? ['-frames:v', '1'] : ['-c:v', 'libx264', '-crf', '20', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']), sortie],
{ stdio: ['pipe', 'inherit', 'inherit'] });
ff.on('error', () => { console.error('ffmpeg est introuvable : installez-le pour exporter.'); process.exit(1); });
const fini = once(ff, 'close');
for (let i = 0; i < total; i++) {
  const t = fixe ? Number(v.image) : i / ips;
  oeuvre.dessiner(scene, t);
  if (!ff.stdin.write(Buffer.from(page.composer(scene, t * oeuvre.frappe)))) await once(ff.stdin, 'drain');
}
ff.stdin.end();
const [codeRetour] = await fini;
if (codeRetour) process.exit(codeRetour);
console.log(sortie);
