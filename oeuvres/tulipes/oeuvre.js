// Bouquet de tulipes : papier kraft, ruban rose et pluie de pétales.
import { Nuage, poser } from '../../moteur/nuage.js';
import { COLONNES, LIGNES } from '../../moteur/scene.js';
import {
  TAU, OR, adoucir, bezier, borner, bruit, cloche, hasard, melanger, placer, profil, repere, ressort, sortie, teinte, unite,
} from '../../moteur/maths.js';

const ROSE = teinte('#f04c5e'), PALE = teinte('#ffdccb'), CARMIN = teinte('#c41f3e');
const VERT = teinte('#3f7a2c'), TENDRE = teinte('#8fb64a');
const KRAFT = teinte('#dcb780'), PLI = teinte('#8d6238'), RUBAN = teinte('#e87f86');
const LIEN = [0, -1.02, 0]; // là où le bouquet est noué
const NOMBRE = 22, PAS = 0.021;

const alea = hasard(12);
const nuage = new Nuage();
// Le cornet de papier : son rayon selon la hauteur, au-dessus du lien.
const evase = profil([[0, 0.2], [0.12, 0.27], [0.45, 0.72], [0.8, 1.25], [1, 1.47]]);
/** Ramène un point à l'intérieur du cornet, pour qu'aucune tige ne le perce. */
const contenir = (q) => {
  const libre = 0.8 * evase(borner((q[1] - LIEN[1]) / 2.4)), k = Math.min(1, libre / (Math.hypot(q[0], q[2] / 0.86) || 1));
  return [q[0] * k, q[1], q[2] * k];
};
const teinter = (p, a, b, t, k = 1) => {
  p.r = melanger(a[0], b[0], t) * k; p.v = melanger(a[1], b[1], t) * k; p.b = melanger(a[2], b[2], t) * k;
};

// — Une tulipe : six pétales en coupe, trois dehors, trois dedans —
const galbe = profil([[0, 0.03], [0.16, 0.27], [0.42, 0.4], [0.75, 0.355], [1, 0.2]]);
function tulipe(r) {
  for (let k = 0; k < 6; k++) {
    const dehors = k % 2 === 0, onde = alea.entre(0, TAU), ecart = alea.entre(-0.03, 0.05), haut = alea.entre(1.02, 1.14);
    nuage.surface(0.95 * r.t / PAS, 1.35 * r.t / PAS, (i, s, p) => {
      const u = i * 2 - 1;
      const largeur = Math.sin(Math.PI * (0.1 + 0.9 * s ** 0.85)) ** 0.55;
      const angle = (k * TAU) / 6 + u * largeur * 1.08;
      const nervure = 0.02 * cloche(u, 0, 0.12) * Math.sin(Math.PI * s);
      const rayon = (galbe(s) + ecart * s * s) * (dehors ? 1.06 : 0.93) - 0.05 * u * u * s + nervure
        + 0.012 * Math.sin(u * 7 + onde) * s ** 4;
      p.x = rayon * Math.sin(angle); p.z = rayon * Math.cos(angle);
      p.y = haut * s * (1 - 0.1 * u * u * s) - 0.06 * s ** 6;
      const flamme = 0.62 + 0.13 * Math.sin(13 * s + onde) + 0.07 * Math.sin(31 * s + onde * 2) - 0.3 * adoucir(0.55, 1, s);
      const bord = adoucir(flamme - 0.2, flamme + 0.32, Math.abs(u));
      const strie = 0.5 + 0.5 * Math.cos(u * 34 + 3 * Math.sin(5 * s + onde));
      teinter(p, ROSE, PALE, borner(bord * 0.9 + 0.12 * strie * s));
      const coeur = cloche(u, 0, 0.34) * adoucir(1, 0.35, s) * 0.55;
      p.r = melanger(p.r, CARMIN[0], coeur); p.v = melanger(p.v, CARMIN[1], coeur); p.b = melanger(p.b, CARMIN[2], coeur);
      const base = adoucir(0.14, 0, s);
      p.r = melanger(p.r, 0.93, base); p.v = melanger(p.v, 0.88, base); p.b = melanger(p.b, 0.6, base);
      if (!dehors) { p.r *= 0.86; p.v *= 0.78; p.b *= 0.8; }
    }, r);
  }
}

// — Les fleurs, réparties en dôme selon l'angle d'or —
const fleurs = [];
for (let k = 0; k < NOMBRE; k++) {
  const q = (k + 0.4) / NOMBRE, pente = Math.acos(1 - 0.98 * q), a = k * OR + 0.5;
  const dir = [Math.sin(pente) * Math.sin(a), Math.cos(pente), Math.sin(pente) * Math.cos(a)];
  const base = [dir[0] * 0.88, 0.04 + dir[1] * 0.9, dir[2] * 0.72];
  const axe = unite([dir[0] * 0.42, 1, dir[2] * 0.42 + 0.12]);
  const groupe = nuage.groupe({ pas: PAS, brillance: 0.12 });
  const r = repere(base, axe, alea.entre(0, TAU), 0.7 * alea.entre(0.93, 1.07));
  r.t = 0.7;
  tulipe(r);
  const pied = [dir[0] * 0.12, LIEN[1], dir[2] * 0.12];
  nuage.tube((t) => contenir(bezier([pied, [pied[0], -0.5, pied[2]], [base[0] * 0.8, base[1] - 0.5, base[2] * 0.8], base], t)),
    () => 0.032, 1.3, (t, u) => VERT.map((c, i) => melanger(c, TENDRE[i], 0.35 + 0.35 * Math.sin(u * TAU))));
  fleurs.push({ groupe, base, retard: 1.0 + k * 0.1 });
}

// — Feuilles longues, glissées entre les tiges —
const feuilles = [];
for (let k = 0; k < 15; k++) {
  const a = (k * TAU) / 15 + alea.entre(-0.2, 0.2), portee = alea.entre(0.35, 0.62), haut = alea.entre(0.1, 0.55);
  const groupe = nuage.groupe({ pas: PAS });
  const c = [[0.1 * Math.sin(a), -1, 0.1 * Math.cos(a)], [0.2 * Math.sin(a), -0.5, 0.2 * Math.cos(a)],
    [portee * 0.8 * Math.sin(a), -0.2, portee * 0.8 * Math.cos(a)], [portee * Math.sin(a), haut, portee * Math.cos(a)]];
  nuage.surface(12, 80, (i, t, p) => {
    const u = i * 2 - 1, o = contenir(bezier(c, t)), l = 0.11 * Math.sin(Math.PI * t ** 0.7) ** 0.8;
    p.x = o[0] + Math.cos(a) * u * l; p.z = o[2] - Math.sin(a) * u * l + 0.05 * u * u; p.y = o[1];
    teinter(p, VERT, TENDRE, 0.25 + 0.4 * cloche(u, 0, 0.2) + 0.15 * Math.sin(u * 20));
    p.n = t;
  });
  feuilles.push(groupe);
}

// — Gypsophile : de petites grappes claires entre les tulipes —
const brins = nuage.groupe({ pas: 0.02, eclat: 0.6 });
for (let k = 0; k < 13; k++) {
  const a = k * OR * 1.7, d = alea.entre(0.35, 1.0), tete = [d * Math.sin(a), 1.78 - d * 0.62 + alea.entre(-0.1, 0.12), d * 0.75 * Math.cos(a)];
  for (let f = 0; f < 11; f++) {
    const c = [tete[0] + alea.entre(-0.14, 0.14), tete[1] + alea.entre(-0.16, 0.16), tete[2] + alea.entre(-0.12, 0.12)];
    const clair = alea() < 0.6 ? teinte('#fff0c8') : TENDRE;
    nuage.surface(4, 4, (u, v, p) => {
      p.x = c[0] + (u - 0.5) * 0.045; p.y = c[1] + (v - 0.5) * 0.055; p.z = c[2] + 0.04; [p.r, p.v, p.b] = clair; p.n = k / 13;
    });
    nuage.tube((t) => [melanger(tete[0], c[0], t), melanger(tete[1] - 0.35, c[1], t), melanger(tete[2], c[2], t)], () => 0.006, 0.4, () => VERT, () => k / 13);
  }
}

// — Le papier : deux feuilles en cornet, ouvertes devant —
const papier = nuage.groupe({ pas: PAS, brillance: 0.05 });
for (const [couche, ecart, baisse] of [[0, 0, 0], [1, 0.05, 0.13], [2, 0.09, 0.2]]) {
  nuage.surface(6.6 / PAS, 2.5 / PAS, (i, v, p) => {
    const a = (i * 2 - 1) * Math.PI, face = Math.sin(Math.abs(a) / 2);
    const sommet = melanger(-0.2, 1.36, face ** 1.15) - baisse * (1 - face * 0.6) + 0.02 * Math.sin(a * 5 + couche);
    const y = melanger(LIEN[1], sommet, v), h = borner((y - LIEN[1]) / 2.4);
    const pli = Math.sin(a * 15 + couche + 2 * Math.sin(a * 3)), serre = adoucir(0.55, 0, h);
    const r = evase(h) + ecart * h + 0.02 * pli * serre + 0.05 * adoucir(0.94, 1, v);
    p.x = r * Math.sin(a) * 1.02; p.z = r * Math.cos(a) * 0.86; p.y = y;
    const fibre = 0.1 * (bruit(a * 26, y * 30) - 0.5);
    teinter(p, KRAFT, PLI, borner(0.12 + 0.42 * serre * (0.5 - 0.5 * pli) + 0.5 * cloche(v, 0.95, 0.018) + fibre));
    p.n = h * 0.9 + 0.05 * bruit(a * 6, 3);
  });
}
// Le bas du cornet, froncé sous le ruban.
nuage.surface(3 / PAS, 1 / PAS, (i, v, p) => {
  const a = i * TAU, pli = Math.sin(a * 13 + Math.sin(a * 4));
  const r = 0.2 + 0.25 * Math.sin(v * 1.9) + 0.022 * pli * (0.4 + v);
  p.x = r * Math.sin(a); p.z = r * Math.cos(a) * 0.9; p.y = LIEN[1] - v * 0.84 + 0.02 * pli * v;
  teinter(p, KRAFT, PLI, 0.12 + 0.5 * (0.5 - 0.5 * pli)); p.n = 0.2 * (1 - v);
});

// — Le ruban : une ceinture, deux boucles, deux pans —
const ruban = nuage.groupe({ pas: 0.018, brillance: 0.22 });
const bande = (courbe, largeur, longueur, debut, fin) => nuage.surface(largeur / 0.018, longueur / 0.018, (i, t, p) => {
  const c = courbe(t), u = i - 0.5;
  p.x = c[0]; p.y = c[1] + u * largeur * (c[3] ?? 1); p.z = c[2] + 0.02 * Math.cos(u * 6);
  teinter(p, RUBAN, CARMIN, 0.35 * Math.abs(u) * 2 * Math.abs(Math.sin(t * 9)), 0.92 + 0.12 * Math.sin(t * 14));
  p.n = melanger(debut, fin, t);
});
bande((t) => [0.27 * Math.sin(t * TAU), LIEN[1], 0.25 * Math.cos(t * TAU)], 0.13, 1.6, 0, 0.3);
for (const c of [-1, 1]) {
  bande((t) => {
    const a = t * TAU, l = Math.sin(a / 2);
    return [c * 0.52 * l ** 0.8, LIEN[1] + 0.02 + 0.11 * Math.sin(a) + 0.05 * l, 0.31 + 0.1 * Math.cos(a) * l, 1 + 0.25 * l];
  }, 0.12, 1.3, 0.3, 0.7);
  nuage.surface(8, 60, (i, t, p) => {
    const u = i - 0.5, x = c * (0.04 + 0.34 * t ** 0.85 + 0.03 * Math.sin(t * 7));
    p.x = x + u * 0.13; p.y = LIEN[1] - 0.02 - t * 0.98 + c * u * 0.05 - (t > 0.94 ? Math.abs(u) * 0.08 : 0);
    p.z = 0.32 + 0.16 * Math.sin(t * 2.6);
    teinter(p, RUBAN, CARMIN, 0.18 + 0.18 * Math.sin(t * 10 + u * 4)); p.n = 0.7 + 0.3 * t;
  });
}
nuage.surface(12, 12, (i, v, p) => {
  const a = i * TAU, b = v * Math.PI;
  p.x = 0.085 * Math.sin(b) * Math.sin(a); p.z = 0.35 + 0.05 * Math.sin(b) * Math.cos(a); p.y = LIEN[1] + 0.075 * Math.cos(b);
  teinter(p, RUBAN, CARMIN, 0.2); p.n = 0.3;
});

// — Pétales au vent —
const volants = Array.from({ length: 44 }, () => {
  const groupe = nuage.groupe({ pas: 0.02 });
  const clair = alea.entre(0, 0.45);
  nuage.surface(6, 6, (i, j, p) => {
    const u = i * 2 - 1, v = j * 2 - 1;
    p.x = u * 0.05; p.y = v * 0.045; p.z = 0.02 * u * u;
    p.garder = u * u + v * v < 1.3;
    teinter(p, ROSE, PALE, 0.3 + clair); p.n = 0;
  });
  return { groupe, a: alea.entre(0, TAU), r: alea.entre(1.05, 2.3), y: alea(), v: Math.round(alea.entre(1, 2.4)), tour: alea.entre(1, 3) };
});
const etoiles = Array.from({ length: 46 }, () => ({ x: alea() * 1080, y: alea() * 1176, p: alea() * TAU, n: 1 + Math.floor(alea() * 3) }));

const INTRO = 4, BOUCLE = 11;

export default {
  titre: 'Bouquet de tulipes',
  signature: 'offrir en code',
  duree: INTRO + BOUCLE,
  frappe: 52,
  debutCode: 24,

  dessiner(scene, t) {
    const phase = (TAU * (t - INTRO)) / BOUCLE, eclairage = adoucir(1, 5, t);
    scene.camera({ tour: 0.26 * Math.sin(phase), plongee: 0.13, distance: 8.5, zoom: 1.03, cible: [0, -0.13, 0], centre: [540, 588] });

    // Rayons de lumière chauds venus d'en haut à gauche.
    scene.vider((i, j, c, k) => {
      const x = i / COLONNES, y = j / LIGNES, travers = x * 0.82 - y * 0.5 + 0.02 * Math.sin(phase);
      const rai = 0.6 * cloche(travers, 0.02, 0.05) + 0.45 * cloche(travers, 0.2, 0.09) + 0.35 * cloche(travers, 0.42, 0.06);
      const l = eclairage * (0.34 * rai * (1.05 - y) + 0.13 * Math.exp(-((x - 0.5) ** 2 * 7 + (y - 0.5) ** 2 * 5)));
      c[k] = l * 1.05; c[k + 1] = l * 0.68; c[k + 2] = l * 0.36;
    });
    for (const e of etoiles) {
      const k = Math.max(0, Math.sin(phase * e.n + e.p)) ** 6 * 0.55 * eclairage;
      scene.etoile(e.x, e.y, k, [1, 0.9, 0.8]);
    }

    papier.apparition = 1.05 * sortie(t / 1.7);
    for (const g of feuilles) g.apparition = 1.05 * sortie((t - 0.7) / 1.3);
    for (const { groupe, base, retard } of fleurs) {
      const q = (t - retard) / 0.9;
      groupe.apparition = q > 0 ? 1 : 0;
      const souffle = 0.012 * Math.sin(phase * 2 + base[0] * 3) * eclairage;
      poser(groupe, LIEN, melanger(1.25, 1, sortie(q)), [souffle, 2.4 * (1 - ressort(q)), souffle]);
    }
    brins.apparition = 1.1 * adoucir(2.4, 3.6, t);
    ruban.apparition = 1.02 * adoucir(2.7, 4, t);

    // Les pétales tourbillonnent au début, puis descendent en boucle.
    const elan = 3.2 * Math.exp(-t * 0.75);
    for (const v of volants) {
      const chute = (((v.y - (v.v * (t - INTRO)) / BOUCLE) % 1) + 1) % 1;
      const a = v.a + 0.35 * Math.sin(phase + v.a) + elan, s = Math.sin(phase * v.tour + v.a), c = Math.cos(phase * v.tour + v.a);
      const x = v.r * Math.sin(a), y = melanger(-2.35, 2.35, chute), z = v.r * Math.cos(a) * 0.7;
      v.groupe.pose = [c, -0.5 * s, 0, x, 0.5 * s, c, 0.3, y, s, 0, 0.8, z];
      v.groupe.apparition = t > 0.15 + v.y * 0.9 ? 1 : 0;
    }

    scene.dessiner(nuage, { soleil: [-0.62, 0.62, 0.62], ambiance: 0.27, force: 0.82 });
    scene.ombrer(0.82, 0.5);
    scene.luire(0.2, 0.62, 4);
  },
};
