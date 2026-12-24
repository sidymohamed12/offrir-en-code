// La scène : une grille de 180 × 147 cases. On y projette les nuages de points,
// on garde le plus proche, puis on ajoute ombres de contact et lueur.
export const COLONNES = 180, LIGNES = 147, CASE_L = 6, CASE_H = 8;
const TOTAL = COLONNES * LIGNES;

export class Scene {
  constructor() {
    this.couleur = new Float32Array(TOTAL * 3);
    this.halo = new Float32Array(TOTAL * 3);
    this.tampon = new Float32Array(TOTAL * 3);
    this.profondeur = new Float32Array(TOTAL);
    // Réglages de la page : un léger changement d'angle, et le mode vitrine (sans gros plan).
    this.regard = { tour: 0, plongee: 0 };
    this.vitrine = false;
    this.camera({});
  }

  camera({ tour = 0, plongee = 0, distance = 9, zoom = 1, cible = [0, 0, 0], centre = [540, 588] }) {
    tour += this.regard.tour;
    plongee += this.regard.plongee;
    // Sur la page, on recule un peu : rien ne doit toucher le bord du cadre.
    if (this.vitrine) zoom *= 0.92;
    const c = Math.cos(tour), s = Math.sin(tour), C = Math.cos(plongee), S = Math.sin(plongee);
    // Lignes : droite, haut, vers l'œil.
    this.vue = [c, 0, -s, -s * S, C, -c * S, s * C, S, c * C];
    Object.assign(this, { distance, focale: 270 * distance * zoom, cible, centre });
  }

  vider(fond) {
    this.profondeur.fill(1e9);
    for (let j = 0, k = 0; j < LIGNES; j++)
      for (let i = 0; i < COLONNES; i++, k += 3) fond(i, j, this.couleur, k);
  }

  /** Position écran d'un point : [x, y, profondeur, échelle], ou null derrière l'œil. */
  projeter(x, y, z) {
    const v = this.vue, o = this.cible;
    x -= o[0]; y -= o[1]; z -= o[2];
    const d = this.distance - (v[6] * x + v[7] * y + v[8] * z);
    if (d < 0.2) return null;
    const f = this.focale / d;
    return [this.centre[0] + f * (v[0] * x + v[1] * y + v[2] * z),
      this.centre[1] - f * (v[3] * x + v[4] * y + v[5] * z), d, f];
  }

  dessiner(nuage, { soleil = [-0.45, 0.65, 0.62], ambiance = 0.36, force = 0.8, face = 0.2 } = {}) {
    const D = nuage.donnees, V = this.vue, coul = this.couleur, prof = this.profondeur;
    const [cx, cy, cz] = this.cible, [ex, ey] = this.centre, { distance, focale } = this;
    const ls = Math.hypot(...soleil), lx = soleil[0] / ls, ly = soleil[1] / ls, lz = soleil[2] / ls;
    const hl = Math.hypot(lx, ly, lz + 1), hx = lx / hl, hy = ly / hl, hz = (lz + 1) / hl;
    for (const g of nuage.groupes) {
      if (g.apparition <= 0) continue;
      const M = g.pose, m = g.ouverture, a = 1 - m;
      const taille = Math.hypot(M[0], M[4], M[8]) || 1e-6;
      // Matrice groupe → vue, calculée une fois par groupe.
      const T = new Float64Array(12);
      for (let l = 0; l < 3; l++) for (let c = 0; c < 4; c++) {
        T[l * 4 + c] = V[l * 3] * M[c] + V[l * 3 + 1] * M[4 + c] + V[l * 3 + 2] * M[8 + c]
          - (c === 3 ? V[l * 3] * cx + V[l * 3 + 1] * cy + V[l * 3 + 2] * cz : 0);
      }
      for (let k = g.debut, o = k * 16; k < g.fin; k++, o += 16) {
        const age = g.apparition - D[o + 15];
        if (age < 0) continue;
        const x = D[o] * a + D[o + 6] * m, y = D[o + 1] * a + D[o + 7] * m, z = D[o + 2] * a + D[o + 8] * m;
        const d = distance - (T[8] * x + T[9] * y + T[10] * z + T[11]);
        if (d < 0.3) continue;
        const f = focale / d;
        const px = ex + f * (T[0] * x + T[1] * y + T[2] * z + T[3]);
        const py = ey - f * (T[4] * x + T[5] * y + T[6] * z + T[7]);
        // Un point couvre plusieurs cases quand la caméra s'approche.
        const e = Math.max(0, f * g.pas * taille * 0.62 - 2);
        const i0 = Math.max(0, Math.floor((px - e) / CASE_L)), i1 = Math.min(COLONNES - 1, Math.floor((px + e) / CASE_L));
        const j0 = Math.max(0, Math.floor((py - e) / CASE_H)), j1 = Math.min(LIGNES - 1, Math.floor((py + e) / CASE_H));
        let pret = false, r, v, b;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const q = j * COLONNES + i;
          if (d >= prof[q]) continue;
          if (!pret) {
            pret = true;
            const nx = D[o + 3] * a + D[o + 9] * m, ny = D[o + 4] * a + D[o + 10] * m, nz = D[o + 5] * a + D[o + 11] * m;
            let X = T[0] * nx + T[1] * ny + T[2] * nz, Y = T[4] * nx + T[5] * ny + T[6] * nz, Z = T[8] * nx + T[9] * ny + T[10] * nz;
            const n = (Z < 0 ? -1 : 1) / (Math.hypot(X, Y, Z) || 1);
            X *= n; Y *= n; Z *= n;
            const jour = Math.max(0, (X * lx + Y * ly + Z * lz + 0.25) / 1.25);
            const reflet = g.brillance * Math.max(0, X * hx + Y * hy + Z * hz) ** 24;
            const l = g.lumiere + (1 - g.lumiere) * (ambiance + force * jour + face * Z);
            r = D[o + 12] * l + reflet; v = D[o + 13] * l + reflet; b = D[o + 14] * l + reflet;
            if (g.eclat > 0 && age < 0.16) {
              const w = g.eclat * (1 - age / 0.16);
              r += (0.95 - r) * w; v += (0.88 - v) * w; b += (0.95 - b) * w;
            }
          }
          prof[q] = d;
          coul[q * 3] = r; coul[q * 3 + 1] = v; coul[q * 3 + 2] = b;
        }
      }
    }
  }

  /** Ombres de contact : une case s'assombrit si ses voisines sont devant elle. */
  ombrer(force = 0.8, portee = 0.5) {
    const P = this.profondeur, C = this.couleur;
    const voisins = [];
    for (const [rayon, poids] of [[1, 1], [2.5, 1], [5, 0.8], [9, 0.5]])
      for (let k = 0; k < 8; k++) {
        const q = (k * Math.PI) / 4 + rayon;
        // Ce qui est au-dessus (vers la lumière) fait davantage d'ombre.
        voisins.push([Math.round(Math.cos(q) * rayon * 1.15), Math.round(Math.sin(q) * rayon * 0.86), poids * (1 - 0.4 * Math.sin(q))]);
      }
    const max = voisins.reduce((s, v) => s + v[2], 0) * 0.55;
    for (let j = 0; j < LIGNES; j++) for (let i = 0; i < COLONNES; i++) {
      const q = j * COLONNES + i, d = P[q];
      if (d > 1e8) continue;
      let s = 0;
      for (const [x, y, w] of voisins) {
        const I = i + x, J = j + y;
        if (I < 0 || J < 0 || I >= COLONNES || J >= LIGNES) continue;
        const e = d - P[J * COLONNES + I];
        if (e > 0.035) s += w * Math.min(1, (e - 0.035) * 9) * (e > portee ? Math.max(0, 1 - (e - portee) / portee) : 1);
      }
      const l = 1 - force * Math.min(1, s / max);
      C[q * 3] *= l; C[q * 3 + 1] *= l * (0.94 + 0.06 * l); C[q * 3 + 2] *= l;
    }
  }

  /** Ajoute de la lumière dans la case située en (x, y) pixels. */
  etincelle(x, y, r, v, b, d = -1) {
    const i = Math.floor(x / CASE_L), j = Math.floor(y / CASE_H);
    if (i < 0 || j < 0 || i >= COLONNES || j >= LIGNES) return;
    const q = j * COLONNES + i;
    if (d > this.profondeur[q]) return;
    this.couleur[q * 3] += r; this.couleur[q * 3 + 1] += v; this.couleur[q * 3 + 2] += b;
  }

  /** Petite étoile en croix. */
  etoile(x, y, k, c = [1, 1, 1], d = -1) {
    if (k < 0.02) return;
    for (const [a, b, w] of [[0, 0, 1], [1, 0, 0.4], [-1, 0, 0.4], [0, 1, 0.4], [0, -1, 0.4]])
      this.etincelle(x + a * CASE_L, y + b * CASE_H, c[0] * k * w, c[1] * k * w, c[2] * k * w, d);
  }

  /** Lueur : les zones claires débordent sur leurs voisines. */
  luire(force = 0.4, seuil = 0.5, rayon = 4) {
    const C = this.couleur, A = this.halo, B = this.tampon;
    for (let k = 0; k < C.length; k++) A[k] = Math.max(0, C[k] - seuil);
    for (let passe = 0; passe < 2; passe++) {
      flouter(A, B, COLONNES, LIGNES, 3, COLONNES * 3, rayon);
      flouter(B, A, LIGNES, COLONNES, COLONNES * 3, 3, Math.max(1, Math.round(rayon * 0.75)));
    }
    for (let k = 0; k < C.length; k++) C[k] += A[k] * force;
  }
}

function flouter(de, vers, n, m, pas, saut, r) {
  const k = 1 / (2 * r + 1);
  for (let j = 0; j < m; j++) for (let c = 0; c < 3; c++) {
    const o = j * saut + c;
    let s = 0;
    for (let i = 0; i <= r; i++) s += de[o + i * pas];
    for (let i = 0; i < n; i++) {
      vers[o + i * pas] = s * k;
      if (i + r + 1 < n) s += de[o + (i + r + 1) * pas];
      if (i - r >= 0) s -= de[o + (i - r) * pas];
    }
  }
}
