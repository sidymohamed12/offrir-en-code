// Petites fonctions partagées par toutes les œuvres.
export const TAU = Math.PI * 2;
export const OR = Math.PI * (3 - Math.sqrt(5)); // angle d'or

export const borner = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const melanger = (a, b, t) => a + (b - a) * t;
export const adoucir = (a, b, x) => {
  const t = borner((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const sortie = (t) => 1 - (1 - borner(t)) ** 3;
/** Arrivée avec un léger dépassement. */
export const ressort = (t) => {
  t = borner(t);
  return 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
};
export const cloche = (x, centre, largeur) => Math.exp(-(((x - centre) / largeur) ** 2));

/** Hasard reproductible : la même graine donne toujours la même œuvre. */
export function hasard(graine) {
  let a = graine >>> 0;
  const suivant = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  suivant.entre = (min, max) => min + (max - min) * suivant();
  return suivant;
}

/** '#rrggbb' vers [r, v, b] entre 0 et 1. */
export const teinte = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export const somme = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const fois = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const vectoriel = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const scalaire = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unite = (a) => fois(a, 1 / (Math.hypot(...a) || 1));

/** Repère dont l'axe Y suit `axe`, tourné de `tour` autour de lui. */
export function repere(origine, axe, tour = 0, taille = 1) {
  const y = unite(axe);
  const appui = Math.abs(y[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const x0 = unite(vectoriel(y, appui));
  const z0 = vectoriel(x0, y);
  const c = Math.cos(tour), s = Math.sin(tour);
  const x = somme(fois(x0, c), fois(z0, s));
  const z = somme(fois(z0, c), fois(x0, -s));
  return { origine, x: fois(x, taille), y: fois(y, taille), z: fois(z, taille) };
}
export const placer = (r, x, y, z) => [
  r.origine[0] + r.x[0] * x + r.y[0] * y + r.z[0] * z,
  r.origine[1] + r.x[1] * x + r.y[1] * y + r.z[1] * z,
  r.origine[2] + r.x[2] * x + r.y[2] * y + r.z[2] * z,
];

/** Courbe de Bézier cubique. */
export const bezier = (p, t) => {
  const u = 1 - t;
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1, 2].map((i) => k[0] * p[0][i] + k[1] * p[1][i] + k[2] * p[2][i] + k[3] * p[3][i]);
};

/** Courbe douce passant par des paires [position, valeur]. */
export function profil(noeuds) {
  return (x) => {
    let i = 1;
    while (i < noeuds.length - 1 && x > noeuds[i][0]) i++;
    const [x1, y1] = noeuds[i - 1], [x2, y2] = noeuds[i];
    const [x0, y0] = noeuds[i - 2] ?? noeuds[i - 1], [x3, y3] = noeuds[i + 1] ?? noeuds[i];
    const t = borner((x - x1) / (x2 - x1)), h = x2 - x1;
    const m1 = ((y2 - y0) / (x2 - x0)) * h, m2 = ((y3 - y1) / (x3 - x1)) * h;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y1 + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * y2 + (t3 - t2) * m2;
  };
}

/** Bruit doux entre 0 et 1. */
const grain = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export function bruit(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return melanger(
    melanger(grain(i, j), grain(i + 1, j), u),
    melanger(grain(i, j + 1), grain(i + 1, j + 1), u), v);
}

/** Suit une ligne dont l'inclinaison change : [distance à l'axe, hauteur, angle]. */
export function courbure(angles, longueur) {
  const points = [[0.03, 0, angles(0)]];
  for (let k = 1; k <= 60; k++) {
    const a = angles((k - 0.5) / 60), [r, h] = points[k - 1];
    points.push([r + (Math.sin(a) * longueur) / 60, h + (Math.cos(a) * longueur) / 60, a]);
  }
  return (s) => {
    const x = borner(s) * 60, i = Math.min(59, Math.floor(x)), f = x - i;
    return [0, 1, 2].map((c) => melanger(points[i][c], points[i + 1][c], f));
  };
}
