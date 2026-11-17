// Lys lumineux : deux fleurs et un bouton faits de lumière, dans la fumée rose.
import { Nuage, poser } from '../../moteur/nuage.js';
import { COLONNES, LIGNES } from '../../moteur/scene.js';
import {
  TAU, adoucir, bezier, cloche, courbure, hasard, melanger, repere, sortie, teinte,
} from '../../moteur/maths.js';

const ROSE = teinte('#d272a4'), PROFOND = teinte('#a54079'), BORD = teinte('#ffd9f2'), MAUVE = teinte('#b06ad0');
const GORGE = teinte('#efe6bd'), SAUGE = teinte('#8fa56c'), MOUSSE = teinte('#485f3c'), OCRE = teinte('#dcbf8c');
const PAS = 0.018, INTRO = 4, BOUCLE = 11;

const alea = hasard(7);
const nuage = new Nuage();
const peindre = (p, c, k = 1) => { p.r = c[0] * k; p.v = c[1] * k; p.b = c[2] * k; };
const fondre = (p, c, t) => { p.r += (c[0] - p.r) * t; p.v += (c[1] - p.v) * t; p.b += (c[2] - p.b) * t; };

const ferme = courbure((s) => melanger(0.34, -0.2, s), 1.12);

/** Six pétales : une pose en bouton, une pose épanouie. */
function lys(r, taille, evasement, avecCoeur = true) {
  for (let k = 0; k < 6; k++) {
    const large = k % 2 ? 0.47 : 0.36, phi = (k * TAU) / 6 + alea.entre(-0.08, 0.08), onde = alea() * TAU;
    const ouvert = courbure((s) => melanger(0.3, evasement + (k % 2 ? 0 : 0.18), s ** 1.25), k % 2 ? 1.2 : 1.27);
    nuage.surface((1.05 * large * 2 * taille) / PAS + 8, (1.3 * taille) / PAS, (i, s, p) => {
      const u = i * 2 - 1, l = large * Math.sin(Math.PI * (0.04 + 0.96 * s ** 0.82)) ** 0.8;
      const pose = (courbe, etale, creux) => {
        const [rayon, haut, a] = courbe(s);
        const leve = creux * u * u * l + etale * 0.05 * Math.sin(s * 15 + onde + u * 2) * u * u * s;
        const loin = rayon - leve * Math.cos(a), travers = u * l * melanger(0.62, 1, etale);
        return [loin * Math.sin(phi) + travers * Math.cos(phi), haut + leve * Math.sin(a), loin * Math.cos(phi) - travers * Math.sin(phi)];
      };
      [p.x, p.y, p.z] = pose(ferme, 0, 0.5);
      [p.X, p.Y, p.Z] = pose(ouvert, 1, 0.32);
      const a = Math.abs(u);
      peindre(p, PROFOND, 1);
      fondre(p, ROSE, adoucir(0, 0.9, a) * 0.8 + 0.15 * Math.sin(s * 20 + onde) * 0.4);
      const nervures = (0.5 + 0.5 * Math.cos(u * 22 + 2.4 * s * Math.sign(u))) ** 9;
      fondre(p, MAUVE, 0.85 * nervures * adoucir(0.1, 0.35, s) * adoucir(1, 0.7, s));
      fondre(p, BORD, 0.55 * cloche(u, 0, 0.05) * adoucir(0.95, 0.4, s));
      fondre(p, GORGE, 0.95 * adoucir(0.72, 0.12, s + 0.3 * a));
      const lisere = Math.max(adoucir(0.92, 1, a) * adoucir(0.05, 0.3, s), adoucir(0.98, 1, s));
      fondre(p, BORD, lisere * 0.85);
      const k2 = 0.82 + 0.5 * lisere + 0.3 * adoucir(0.45, 0.1, s); p.r *= k2; p.v *= k2; p.b *= k2;
      p.n = s;
    }, r);
  }
  if (!avecCoeur) return;
  for (let k = 0; k < 7; k++) {
    const phi = (k * TAU) / 6 + 0.5, d = k === 6 ? 0.1 : 0.3, h = k === 6 ? 0.98 : 0.8;
    const bout = [d * Math.sin(phi), h, d * Math.cos(phi)];
    nuage.tube((t) => [bout[0] * t ** 1.6, h * t, bout[2] * t ** 1.6], () => 0.009, 0.8 * taille, () => GORGE, (t) => 0.3 + 0.5 * t, r);
    nuage.tube((t) => [bout[0] + (t - 0.5) * 0.11 * Math.cos(phi), h + 0.02, bout[2] - (t - 0.5) * 0.11 * Math.sin(phi)],
      (t) => 0.02 * Math.sin(Math.PI * melanger(0.1, 0.9, t)), 0.2, () => (k === 6 ? MAUVE : OCRE), () => 0.85, r);
  }
}

// — Trois fleurs, chacune avec son heure —
const fleur = (base, axe, tour, taille, evasement, debut, max = 1) => {
  const groupe = nuage.groupe({ pas: PAS, lumiere: 0.55, brillance: 0.1, eclat: 0.7 });
  lys(repere(base, axe, tour, taille), taille, evasement, max > 0.5);
  return { groupe, base, debut, max };
};
const fleurs = [
  fleur([0.17, 0.72, 0], [-0.02, 0.7, 0.72], 0.15, 1.02, 1.75, 1.9),
  fleur([-0.5, -0.42, 0.12], [-0.3, 0.5, 0.82], 0.55, 1.1, 1.72, 1.2),
  fleur([0.62, -0.55, 0.05], [0.3, 1, 0.1], 0.3, 1.04, 1.4, 1.5, 0.04),
];

// — Tiges, feuilles et herbes, toutes issues du même pied —
const verdure = nuage.groupe({ pas: PAS, lumiere: 0.5, eclat: 0.5 });
const PIED = [0.28, -2.35, 0];
const vert = (t, u) => MOUSSE.map((c, i) => melanger(c, SAUGE[i], 0.45 + 0.55 * Math.sin(u * TAU) ** 2) * 1.05);
for (const [fin, coude] of [[[0.17, 0.74, -0.02], [0.24, -0.4, 0]], [[-0.48, -0.4, 0.08], [0.12, -1.1, 0]], [[0.62, -0.53, 0.04], [0.36, -1.3, 0]]])
  nuage.tube((t) => bezier([PIED, [0.27, -1.7, 0], coude, fin], t), (t) => 0.036 - 0.01 * t, 3.2, vert);
for (const [fin, coude, l] of [
  [[1.2, 0.5, 0.1], [0.7, 0.2, 0.1], 0.09], [[-0.72, -1.05, 0.25], [-0.2, -1.5, 0.2], 0.12], [[-0.5, -1.5, 0.3], [0, -1.8, 0.2], 0.1],
  [[1.0, -1.1, 0.2], [0.6, -1.6, 0.2], 0.1], [[0.05, -0.9, 0.2], [0.1, -1.5, 0.2], 0.08], [[0.95, -0.75, -0.1], [0.5, -1.2, 0], 0.08],
]) {
  const depart = fin[1] > 0 ? [0.21, -0.15, 0.02] : PIED;
  nuage.surface(16, 130, (i, t, p) => {
    const u = i * 2 - 1, c = bezier([depart, melanger3(depart, coude, 0.6), coude, fin], t), m = l * Math.sin(Math.PI * t ** 0.8) ** 0.8 + 0.004;
    p.x = c[0] + u * m * 0.6; p.y = c[1] - u * m * 0.85; p.z = c[2] + 0.08 * Math.abs(u) * m;
    peindre(p, MOUSSE, 1.05); fondre(p, SAUGE, Math.max(adoucir(0.6, 1, Math.abs(u)), cloche(u, 0, 0.12)));
    p.n = fin[1] > 0 ? 0.6 + 0.4 * t : 0.7 * t;
  });
}
function melanger3(a, b, t) { return a.map((x, i) => melanger(x, b[i], t)); }
for (let k = 0; k < 44; k++) {
  const x = alea.entre(-1.15, 1.35), h = alea.entre(-1.4, 0.5) - Math.abs(x) * 0.35, z = alea.entre(-0.5, 0.1);
  const c = k % 9 === 0 ? ROSE.map((v) => v * 0.5) : SAUGE.map((v) => v * alea.entre(0.25, 0.6));
  nuage.tube((t) => bezier([PIED, [0.3 + x * 0.1, -1.7, z * 0.3], [0.28 + x * 0.35, h - 0.5, z], [0.28 + x, h, z]], t), () => 0.002, 2.2, () => c, (t) => 0.1 + 0.9 * t);
}

const etoiles = Array.from({ length: 70 }, () => ({ x: alea() * 1080, y: 60 + alea() * 1100, p: alea() * TAU, n: 1 + Math.floor(alea() * 4) }));

/** Fumée : des lignes de niveau pliées par des ondes, qui reviennent à leur départ. */
function fumee(x, y, phase, force, c, k) {
  const a = x + 0.16 * Math.sin(y * 8.2 + phase) + 0.07 * Math.sin(y * 17 - x * 9 + 2 * phase);
  const b = y + 0.13 * Math.sin(x * 9.1 - phase) + 0.06 * Math.sin(x * 19 + y * 8 + phase);
  const champ = Math.sin(a * 9.4 + 1.7 * Math.sin(b * 4.2 + phase)) + Math.sin(b * 9.8 - 1.4 * Math.cos(a * 5 - phase));
  const voile = adoucir(-0.1, 1.5, champ), fil = Math.exp(-(((champ - 0.32) / 0.09) ** 2)) + 0.7 * Math.exp(-(((champ - 1.15) / 0.06) ** 2));
  const autour = Math.exp(-((x - 0.5) ** 2) * 5 - (y - 0.45) ** 2 * 2.4), l = force * autour * (0.4 * voile + 0.55 * fil * (0.4 + 0.6 * voile));
  c[k] = l * 0.95 + 0.015; c[k + 1] = l * 0.42 + 0.008; c[k + 2] = l * 0.66 + 0.014;
}

export default {
  titre: 'Lys lumineux',
  signature: 'offrir en code',
  duree: INTRO + BOUCLE,
  frappe: 52,
  debutCode: 34,

  dessiner(scene, t) {
    const phase = (TAU * (t - INTRO)) / BOUCLE;
    scene.camera({ tour: 0.2 * Math.sin(phase + 0.9), plongee: 0.02, distance: 8, zoom: 1.06, cible: [0.02, -0.12, 0] });
    const voile = adoucir(0.8, 4.2, t);
    scene.vider((i, j, c, k) => fumee(i / COLONNES, j / LIGNES, phase, voile, c, k));

    verdure.apparition = 1.05 * sortie((t - 0.1) / 2.6);
    fleurs.forEach(({ groupe, base, debut, max }, k) => {
      const q = (t - debut) / 1.9;
      groupe.apparition = q > 0 ? 1.2 * adoucir(0, 0.45, q) : 0;
      groupe.ouverture = max * adoucir(0.2, 1, q) + 0.025 * Math.sin(phase * 2 + k * 2) * adoucir(1, 1.4, q) * max;
      poser(groupe, base, melanger(0.35, 1, sortie(q)));
    });

    scene.dessiner(nuage, { soleil: [-0.3, 0.6, 0.75], ambiance: 0.3, force: 0.6 });
    scene.ombrer(0.55, 0.4);

    // Un reflet balaie les fleurs, et des étoiles s'allument tour à tour.
    const passage = ((((phase / TAU) * 2) % 1) + 1) % 1, P = scene.profondeur, C = scene.couleur;
    for (let j = 0, q = 0; j < LIGNES; j++) for (let i = 0; i < COLONNES; i++, q++) {
      if (P[q] > 1e8) continue;
      const grain = ((q * 7919) % 13 === 0 ? 0.35 : 0) + ((q * 104729) % 7) * 0.02;
      const l = 0.92 + grain + 0.3 * cloche((i / COLONNES + j / LIGNES) / 2, melanger(-0.2, 1.2, passage), 0.09);
      C[q * 3] *= l; C[q * 3 + 1] *= l; C[q * 3 + 2] *= l;
    }
    for (const e of etoiles) scene.etoile(e.x, e.y, voile * 0.85 * Math.max(0, Math.sin(phase * e.n + e.p)) ** 10, [1, 0.88, 0.96]);
    scene.luire(0.8, 0.26, 6);
  },
};
