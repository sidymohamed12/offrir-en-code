// Transforme la police en deux petites images de caractères, stockées dans
// moteur/police.js. À relancer seulement si l'on change de police (demande ffmpeg).
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const signes =
  Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('') + 'éèêëàâçùûüîïôöœÉÈÀÇ«»’…°';
const dossier = mkdtempSync(join(tmpdir(), 'police-'));
const fichier = join(dossier, 'signes.txt');
// Une espace entre chaque signe empêche les ligatures (<=, => …).
writeFileSync(fichier, [...signes].join(' '));

function planche(taille, largeur, hauteur, haut) {
  const l = largeur * (signes.length * 2 - 1);
  const gris = execFileSync('ffmpeg', [
    '-v', 'error', '-f', 'lavfi', '-i', `color=black:s=${l}x${hauteur}`,
    '-vf', `drawtext=fontfile=polices/JetBrainsMono-Regular.ttf:textfile=${fichier}:expansion=none:fontsize=${taille}:fontcolor=white:x=0:y=${haut}:y_align=font`,
    '-frames:v', '1', '-pix_fmt', 'gray', '-f', 'rawvideo', '-',
  ]);
  const serre = Buffer.alloc(largeur * signes.length * hauteur);
  for (let y = 0; y < hauteur; y++) for (let k = 0; k < signes.length; k++)
    gris.copy(serre, (y * signes.length + k) * largeur, y * l + k * 2 * largeur, y * l + (k * 2 + 1) * largeur);
  return { largeur, hauteur, donnees: serre.toString('base64') };
}

writeFileSync('moteur/police.js', `// Fichier généré par outils/generer-police.mjs : ne pas modifier à la main.
// JetBrains Mono, licence SIL OFL 1.1 (polices/JetBrainsMono-OFL.txt).
export const SIGNES = ${JSON.stringify(signes)};
export const PETITE = ${JSON.stringify(planche(10, 6, 8, -2))};
export const GRANDE = ${JSON.stringify(planche(20, 12, 28, 1))};
`);
