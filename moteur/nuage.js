// Un nuage : des points posés sur des surfaces, rangés par groupes animables.
// Chaque point a une pose fermée et une pose ouverte, une couleur, et une
// « naissance » (0 à 1) qui décide quand il apparaît.
const CHAMPS = 16; // fermé xyz + normale, ouvert xyz + normale, rvb, naissance

export class Nuage {
  constructor() {
    this.donnees = new Float32Array(CHAMPS * 65536);
    this.nombre = 0;
    this.groupes = [];
  }

  /** Ouvre un groupe : tout ce qui est ajouté ensuite bougera ensemble. */
  groupe(reglages = {}) {
    const g = {
      debut: this.nombre, fin: this.nombre, pas: 0.022,
      pose: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], // matrice 3 × 4
      ouverture: 0, apparition: 1, eclat: 0, brillance: 0.15, lumiere: 0, ...reglages,
    };
    this.groupes.push(g);
    return g;
  }

  /**
   * Pose une surface. `forme(u, v, p)` remplit p : x y z (pose fermée),
   * X Y Z (pose ouverte, facultative), r v b, n (naissance), garder.
   */
  surface(nu, nv, forme, r = null) {
    nu = Math.max(3, Math.round(nu));
    nv = Math.max(3, Math.round(nv));
    const grille = new Float32Array(nu * nv * 10), gardes = new Uint8Array(nu * nv);
    const p = {};
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        p.X = p.Y = p.Z = null; p.n = 0; p.garder = true;
        forme(i / (nu - 1), j / (nv - 1), p);
        let { x, y, z } = p, X = p.X ?? x, Y = p.Y ?? y, Z = p.Z ?? z;
        if (r) {
          const o = r.origine, a = r.x, b = r.y, c = r.z;
          const [x0, y0, z0, X0, Y0, Z0] = [x, y, z, X, Y, Z];
          x = o[0] + a[0] * x0 + b[0] * y0 + c[0] * z0;
          y = o[1] + a[1] * x0 + b[1] * y0 + c[1] * z0;
          z = o[2] + a[2] * x0 + b[2] * y0 + c[2] * z0;
          X = o[0] + a[0] * X0 + b[0] * Y0 + c[0] * Z0;
          Y = o[1] + a[1] * X0 + b[1] * Y0 + c[1] * Z0;
          Z = o[2] + a[2] * X0 + b[2] * Y0 + c[2] * Z0;
        }
        const k = j * nu + i;
        grille.set([x, y, z, X, Y, Z, p.r, p.v, p.b, p.n], k * 10);
        gardes[k] = p.garder ? 1 : 0;
      }
    }
    this.#reserver(nu * nv);
    const d = this.donnees;
    const normale = (i, j, champ, sortie) => {
      const g = (a, b) => (b * nu + a) * 10 + champ;
      const a = g(Math.max(0, i - 1), j), b = g(Math.min(nu - 1, i + 1), j);
      const c = g(i, Math.max(0, j - 1)), e = g(i, Math.min(nv - 1, j + 1));
      const ux = grille[b] - grille[a], uy = grille[b + 1] - grille[a + 1], uz = grille[b + 2] - grille[a + 2];
      const vx = grille[e] - grille[c], vy = grille[e + 1] - grille[c + 1], vz = grille[e + 2] - grille[c + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      const l = Math.hypot(x, y, z) || 1;
      d[sortie] = x / l; d[sortie + 1] = y / l; d[sortie + 2] = z / l;
    };
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const k = j * nu + i;
        if (!gardes[k]) continue;
        const o = this.nombre++ * CHAMPS, q = k * 10;
        for (let c = 0; c < 3; c++) { d[o + c] = grille[q + c]; d[o + 6 + c] = grille[q + 3 + c]; }
        normale(i, j, 0, o + 3);
        normale(i, j, 3, o + 9);
        for (let c = 0; c < 4; c++) d[o + 12 + c] = grille[q + 6 + c];
      }
    }
    this.groupes.at(-1).fin = this.nombre;
  }

  /** Tube le long d'une courbe : tige, étamine, brin d'herbe. */
  tube(courbe, rayon, longueur, couleur, naissance = (t) => t, r = null) {
    const pas = this.groupes.at(-1).pas, e = 1e-3;
    const rMax = Math.max(rayon(0), rayon(0.5), rayon(1));
    this.surface(Math.max(6, (6.3 * rMax) / pas), longueur / pas, (u, t, p) => {
      const c = courbe(t), a = courbe(Math.max(0, t - e)), b = courbe(Math.min(1, t + e));
      let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      // Deux directions perpendiculaires à la courbe.
      let ax = dy, ay = -dx, az = 0; // d × z
      if (Math.abs(dz) > 0.95) { ax = 0; ay = dz; az = -dy; }
      const m = Math.hypot(ax, ay, az) || 1; ax /= m; ay /= m; az /= m;
      const bx = dy * az - dz * ay, by = dz * ax - dx * az, bz = dx * ay - dy * ax;
      const q = u * Math.PI * 2, C = Math.cos(q) * rayon(t), S = Math.sin(q) * rayon(t);
      p.x = c[0] + ax * C + bx * S; p.y = c[1] + ay * C + by * S; p.z = c[2] + az * C + bz * S;
      const k = couleur(t, u); p.r = k[0]; p.v = k[1]; p.b = k[2];
      p.n = naissance(t);
    }, r);
  }

  #reserver(n) {
    const besoin = (this.nombre + n) * CHAMPS;
    if (besoin <= this.donnees.length) return;
    const plus = new Float32Array(Math.max(besoin, this.donnees.length * 2));
    plus.set(this.donnees);
    this.donnees = plus;
  }
}

/** Agrandit un groupe autour d'un point, puis le décale. */
export function poser(groupe, base, taille = 1, decalage = [0, 0, 0]) {
  const m = groupe.pose;
  for (let l = 0; l < 3; l++) {
    for (let c = 0; c < 3; c++) m[l * 4 + c] = l === c ? taille : 0;
    m[l * 4 + 3] = base[l] * (1 - taille) + decalage[l];
  }
}
