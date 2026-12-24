// L'image finale (1080 × 1920) : en haut la scène, dont chaque case est un
// caractère du programme ; en bas, ce même programme en train de s'écrire.
import { SIGNES, PETITE, GRANDE } from './police.js';
import { COLONNES, LIGNES, CASE_L, CASE_H } from './scene.js';

export const LARGEUR = 1080, HAUTEUR = 1920, HAUTEUR_SCENE = LIGNES * CASE_H;
const BAS = HAUTEUR_SCENE, MARGE = 132, HAUT_CODE = 1262, INTERLIGNE = 29, VISIBLES = 20, SIGNES_LIGNE = 75;
const FOND = [5, 4, 5];
const ENCRES = { texte: [222, 218, 214], mot: [236, 112, 128], nombre: [226, 180, 122], note: [112, 104, 108], numero: [74, 68, 72] };
const MOTS = /^(const|let|for|of|in|if|else|return|import|from|export|function|new|while|class|true|false|null)$/;

const decoder = ({ largeur, hauteur, donnees }) => {
  const brut = atob(donnees), gris = new Uint8Array(brut.length);
  for (let i = 0; i < brut.length; i++) gris[i] = brut.charCodeAt(i);
  return { largeur, hauteur, gris, rang: largeur * SIGNES.length };
};
const petite = decoder(PETITE), grande = decoder(GRANDE);
const index = new Map([...SIGNES].map((s, i) => [s, i]));

export class Composition {
  /** `code` : le programme affiché. `titre` : la ligne de signature. */
  constructor({ code, titre, debut = 0 }) {
    this.image = new Uint8ClampedArray(LARGEUR * HAUTEUR * 4);
    this.titre = titre;
    this.enGrand = false; // une dédicace s'écrit deux fois plus grand que la signature
    this.lignes = mettreEnPage(code);
    this.depart = Math.max(8, this.lignes.findIndex((l) => l.numero >= debut));
    this.motifs = choisirMotifs(code);
  }

  composer(scene, frappe) {
    this.#cases(scene.couleur);
    this.#panneau(frappe);
    return this.image;
  }

  #cases(C) {
    const { image, motifs } = this, { gris, rang } = petite;
    for (let j = 0; j < LIGNES; j++) for (let i = 0; i < COLONNES; i++) {
      const q = j * COLONNES + i, g = motifs[q] * CASE_L;
      const r = C[q * 3] * 255, v = C[q * 3 + 1] * 255, b = C[q * 3 + 2] * 255;
      for (let y = 0; y < CASE_H; y++) {
        let o = ((j * CASE_H + y) * LARGEUR + i * CASE_L) * 4;
        // Joint sombre entre les rangs, façon broderie de perles.
        const base = y === CASE_H - 1 ? 0.46 : 0.72;
        for (let x = 0; x < CASE_L; x++, o += 4) {
          const k = base + (gris[y * rang + g + x] / 255) * 0.62 - (x === CASE_L - 1 ? 0.12 : 0);
          image[o] = r * k + FOND[0]; image[o + 1] = v * k + FOND[1]; image[o + 2] = b * k + FOND[2]; image[o + 3] = 255;
        }
      }
    }
  }

  #panneau(frappe) {
    const { image, lignes, depart } = this;
    for (let o = BAS * LARGEUR * 4; o < image.length; o += 4) {
      image[o] = FOND[0]; image[o + 1] = FOND[1]; image[o + 2] = FOND[2]; image[o + 3] = 255;
    }
    const double = this.enGrand && this.titre.length <= 40;
    this.#ecrire(this.titre, 56, double ? 1190 : 1196, double ? [255, 194, 211] : [236, 232, 228], 1, double ? 2 : 1);
    let ligne = depart, reste = Math.floor(frappe);
    while (reste > lignes[ligne % lignes.length].texte.length) reste -= lignes[ligne++ % lignes.length].texte.length + 1;
    for (let k = 0; k < VISIBLES; k++) {
      const n = ligne - VISIBLES + 1 + k;
      if (n < 0) continue;
      const l = lignes[n % lignes.length], y = HAUT_CODE + k * INTERLIGNE;
      const clarte = k < 3 ? 0.25 + k * 0.25 : 1;
      if (l.numero !== null) this.#ecrire(String(l.numero).padStart(3), 62, y, ENCRES.numero, clarte);
      const fin = n === ligne ? reste : l.texte.length;
      for (const m of l.morceaux) if (m.debut < fin)
        this.#ecrire(m.texte.slice(0, fin - m.debut), MARGE + m.debut * 12, y, ENCRES[m.genre], clarte);
      if (n === ligne) this.#curseur(MARGE + fin * 12, y);
    }
  }

  #curseur(x, y) {
    for (let j = 3; j < 25; j++) for (let i = 0; i < 9; i++) {
      const o = ((y + j) * LARGEUR + x + i) * 4;
      this.image[o] = this.image[o + 1] = this.image[o + 2] = 225;
    }
  }

  #ecrire(texte, x, y, encre, clarte, k = 1) {
    const { image } = this, { gris, rang, largeur, hauteur } = grande;
    for (const s of texte) {
      const g = (index.get(s) ?? 0) * largeur;
      if (g) for (let j = 0; j < hauteur * k; j++) for (let i = 0; i < largeur * k; i++) {
        const a = (gris[Math.floor(j / k) * rang + g + Math.floor(i / k)] / 255) * clarte;
        if (a === 0 || x + i >= LARGEUR) continue;
        const o = ((y + j) * LARGEUR + x + i) * 4;
        for (let c = 0; c < 3; c++) image[o + c] += (encre[c] - image[o + c]) * a;
      }
      x += largeur * k;
    }
  }
}

/**
 * La scène seule, détourée : les cases vides deviennent transparentes.
 * `lueur` garde la lumière du fond (fumée, étincelles) en semi-transparence.
 */
export class Detourage {
  constructor(code) {
    this.motifs = choisirMotifs(code);
  }

  composer(scene, image, lueur) {
    const { motifs } = this, { gris, rang } = petite, C = scene.couleur, P = scene.profondeur;
    for (let j = 0; j < LIGNES; j++) for (let i = 0; i < COLONNES; i++) {
      const q = j * COLONNES + i, g = motifs[q] * CASE_L;
      let r = C[q * 3], v = C[q * 3 + 1], b = C[q * 3 + 2], a = 1;
      if (P[q] > 1e8) {
        a = lueur ? Math.min(1, Math.max(0, Math.max(r, v, b) - 0.035) * 1.3) : 0;
        if (a > 0) { const m = Math.max(r, v, b); r /= m; v /= m; b /= m; }
      } else {
        // Sur un fond clair, l'œuvre a besoin de plus de lumière que sur du noir.
        r = r ** 0.78 * 1.06; v = v ** 0.78 * 1.06; b = b ** 0.78 * 1.06;
      }
      for (let y = 0; y < CASE_H; y++) {
        let o = ((j * CASE_H + y) * LARGEUR + i * CASE_L) * 4;
        const base = y === CASE_H - 1 ? 0.6 : 0.84;
        for (let x = 0; x < CASE_L; x++, o += 4) {
          const k = (base + (gris[y * rang + g + x] / 255) * 0.5 - (x === CASE_L - 1 ? 0.12 : 0)) * 255;
          image[o] = r * k; image[o + 1] = v * k; image[o + 2] = b * k; image[o + 3] = a * 255;
        }
      }
    }
    return image;
  }
}

/** Attribue à chaque case un caractère du programme, une fois pour toutes. */
export function choisirMotifs(code) {
  const suite = code.replace(/\s+/g, ''), motifs = new Uint16Array(COLONNES * LIGNES);
  for (let k = 0; k < motifs.length; k++) motifs[k] = index.get(suite[k % suite.length]) ?? 3;
  return motifs;
}

/** Coupe les lignes trop longues et repère mots-clés, nombres et commentaires. */
function mettreEnPage(code) {
  const sortie = [];
  code.split('\n').forEach((brut, i) => {
    let texte = brut.replace(/\t/g, '  '), numero = i + 1;
    if (!texte.trim()) return;
    const retrait = ' '.repeat(Math.min(24, texte.search(/\S/) + 4));
    while (texte.length > SIGNES_LIGNE) {
      let c = texte.lastIndexOf(' ', SIGNES_LIGNE);
      if (c <= retrait.length) c = SIGNES_LIGNE;
      sortie.push(colorer(texte.slice(0, c), numero));
      texte = retrait + texte.slice(c).trimStart();
      numero = null;
    }
    sortie.push(colorer(texte, numero));
  });
  return sortie;
}

export function colorer(texte, numero) {
  const morceaux = [];
  for (const m of texte.matchAll(/\/\/.*|[A-Za-zÀ-ÿ_$][\wÀ-ÿ$]*|\d[\d.]*|\s+|[^\s\w]/g)) {
    const s = m[0];
    if (!s.trim()) continue;
    const genre = s.startsWith('//') ? 'note' : MOTS.test(s) ? 'mot' : /^\d/.test(s) ? 'nombre' : 'texte';
    morceaux.push({ debut: m.index, texte: s, genre });
  }
  return { texte, numero, morceaux };
}
