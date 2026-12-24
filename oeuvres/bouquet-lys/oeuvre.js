// Grand bouquet : un papillon sème la poussière d'où naissent lys et roses.
import { Nuage } from '../../moteur/nuage.js';
import {
  TAU, OR, adoucir, bezier, borner, bruit, cloche, courbure, hasard, melanger, repere, scalaire, somme, fois, sortie, teinte, unite,
} from '../../moteur/maths.js';

const FUCHSIA = teinte('#d81f7c'), POURPRE = teinte('#8f0f4c'), BLANC = teinte('#fff0f6'), ROSE_LYS = teinte('#f27db4');
const ROSES = [['#f0929a', '#a83f52'], ['#e67f8c', '#93344a'], ['#f3dcae', '#a5814c']].map((c) => c.map(teinte));
const PAPIER = teinte('#efa9bd'), OMBRE = teinte('#b5627e'), SATIN = teinte('#fbeee6');
const VERT = teinte('#2f6b35'), TENDRE = teinte('#7cae55'), ANTHERE = teinte('#c9560f'), FILET = teinte('#e3ecb4');
const AZUR = teinte('#1f8df0'), NUIT = teinte('#0b1a4a'), CIEL = teinte('#8fdcff');
const COEUR = [0, 0.3, 0], LIEN = -1.12, PAS = 0.02, INTRO = 4.4, BOUCLE = 10.6;

const alea = hasard(31);
const nuage = new Nuage();
const peindre = (p, c, k = 1) => { p.r = c[0] * k; p.v = c[1] * k; p.b = c[2] * k; };
const fondre = (p, c, t) => { p.r += (c[0] - p.r) * t; p.v += (c[1] - p.v) * t; p.b += (c[2] - p.b) * t; };

// — Un lys oriental : bord blanc, cœur fuchsia, taches et étamines rousses —
const ferme = courbure((s) => melanger(0.4, -0.15, s), 0.95);
function lys(r, taille, pas) {
  for (let k = 0; k < 6; k++) {
    const large = k % 2 ? 0.37 : 0.28, phi = (k * TAU) / 6, onde = alea() * TAU, z = k % 2 ? 0.02 : 0;
    const ouvert = courbure((s) => melanger(0.75, 1.85 + 0.15 * Math.sin(onde), s ** 1.5), k % 2 ? 1.08 : 1.14);
    const taches = Array.from({ length: 26 }, () => [alea.entre(-0.62, 0.62), alea.entre(0.18, 0.66)]);
    nuage.surface((2.1 * large * taille) / pas + 6, (1.15 * taille) / pas, (i, s, p) => {
      const u = i * 2 - 1, a = Math.abs(u), l = large * Math.sin(Math.PI * (0.05 + 0.95 * s ** 0.86)) ** 0.75;
      const pose = (courbe, e) => {
        const [rayon, h, q] = courbe(s), leve = 0.3 * u * u * l + e * 0.045 * Math.sin(s * 14 + onde + u) * u * u - e * 0.03 * cloche(u, 0, 0.15);
        const loin = rayon - leve * Math.cos(q), t = u * l;
        return [loin * Math.sin(phi) + t * Math.cos(phi), h + leve * Math.sin(q) + z, loin * Math.cos(phi) - t * Math.sin(phi)];
      };
      [p.x, p.y, p.z] = pose(ferme, 0);
      [p.X, p.Y, p.Z] = pose(ouvert, 1);
      peindre(p, FUCHSIA);
      fondre(p, POURPRE, 0.45 * cloche(u, 0, 0.13) * adoucir(1, 0.4, s));
      fondre(p, ROSE_LYS, adoucir(0.42, 0.72, a + 0.35 * s ** 3));
      fondre(p, BLANC, adoucir(0.62, 0.9, a + 0.3 * s ** 4));
      fondre(p, TENDRE, 0.5 * adoucir(0.14, 0, s));
      let tache = 0;
      for (const [U, S] of taches) tache = Math.max(tache, adoucir(0.034, 0.016, Math.hypot((u - U) * l, s - S)));
      fondre(p, POURPRE, tache * 0.8);
      p.n = s;
    }, r);
  }
  for (let k = 0; k < 7; k++) {
    const pistil = k === 6, phi = (k * TAU) / 6 + 0.4, d = pistil ? 0.06 : 0.33, h = pistil ? 0.66 : 0.55;
    const C = Math.cos(phi), S = Math.sin(phi);
    nuage.tube((t) => [d * S * t ** 1.5, h * t, d * C * t ** 1.5], () => 0.016, 0.62 * taille, () => FILET, (t) => 0.4 + 0.4 * t, r);
    nuage.tube((t) => [d * S + (t - 0.5) * 0.17 * C, h + 0.015, d * C - (t - 0.5) * 0.17 * S],
      (t) => (pistil ? 0.045 : 0.036) * Math.sin(Math.PI * melanger(0.12, 0.88, t)) ** 0.7, (pistil ? 0.12 : 0.2) * taille,
      () => (pistil ? teinte('#a85a86') : ANTHERE), () => 0.85, r);
  }
}

// — Une rose : dix-huit pétales enroulés du cœur vers le bord —
function rose(r, taille, clair, fonce) {
  for (let k = 0; k < 18; k++) {
    const q = k / 17, rayon = 0.05 + 0.4 * q ** 0.85, haut = 0.5 - 0.1 * q, tour = k * OR, ouvre = melanger(2.2, 0.95, q), onde = alea() * TAU;
    nuage.surface((2 * ouvre * rayon * taille) / PAS + 5, (0.62 * taille) / PAS, (i, s, p) => {
      const u = i * 2 - 1, bord = 1 - 0.22 * u ** 4;
      const loin = rayon * (0.35 + 0.65 * Math.sin(s * 1.5)) + 0.16 * q * adoucir(0.68, 1, s) + 0.012 * Math.sin(u * 6 + onde) * s;
      const a = tour + u * ouvre;
      p.x = loin * Math.sin(a); p.z = loin * Math.cos(a);
      p.y = haut * s * bord - 0.1 * q * adoucir(0.75, 1, s) - 0.1 * q;
      peindre(p, fonce); fondre(p, clair, adoucir(0.45, 0.97, s) * (0.8 + 0.2 * q));
      p.n = s * 0.8 + 0.2 * q;
    }, r);
  }
}

// — Le dôme : dix lys d'abord, des roses dans les vides, puis des feuilles —
const direction = (haut, tour) => [Math.cos(haut) * Math.sin(tour), Math.sin(haut), Math.cos(haut) * Math.cos(tour)];
const AXES = [[0.72, 0.1], [0.12, -0.42], [0.2, 0.75], [0.8, 1.75], [0.72, -1.35], [0.1, 1.75], [0.05, -1.45], [0.9, 3], [0.25, 2.75], [0.2, -2.5]]
  .map(([h, t]) => direction(h, t));
const fleurs = [];
AXES.forEach((axe, k) => {
  const groupe = nuage.groupe({ pas: 0.0165, brillance: 0.22, eclat: 0.9 });
  lys(repere(somme(COEUR, fois(axe, 0.98)), axe, k * 1.3 + 0.4, 0.66), 0.66, 0.0165);
  fleurs.push({ groupe, axe, estLys: true });
});
let nb = 0;
for (let k = 0; k < 52; k++) {
  const y = 1 - (k + 0.5) / 52 * 1.02, a = k * OR, R = Math.sqrt(Math.max(0, 1 - y * y)), axe = unite([R * Math.sin(a), y, R * Math.cos(a)]);
  if (AXES.some((l) => scalaire(l, axe) > 0.94)) continue;
  const groupe = nuage.groupe({ pas: PAS, brillance: 0.06, eclat: 0.9, lumiere: 0.35 });
  const [clair, fonce] = ROSES[nb++ % 3];
  rose(repere(somme(COEUR, fois(axe, 0.86)), axe, a, 0.74), 0.74, clair, fonce);
  fleurs.push({ groupe, axe });
}
for (let k = 0; k < 54; k++) {
  const y = alea.entre(-0.05, 0.98), a = k * OR * 1.37, R = Math.sqrt(1 - y * y), axe = [R * Math.sin(a), y, R * Math.cos(a)];
  const groupe = nuage.groupe({ pas: PAS, brillance: 0.12, eclat: 0.9 });
  const r = repere(somme(COEUR, fois(axe, 0.88)), somme(axe, [alea.entre(-0.7, 0.7), alea.entre(-0.3, 0.7), alea.entre(-0.7, 0.7)]), alea() * TAU, 0.42);
  nuage.surface(16, 28, (i, s, p) => {
    const u = i * 2 - 1, l = 0.26 * Math.sin(Math.PI * s ** 0.8);
    p.x = u * l; p.y = s; p.z = 0.25 * u * u * l + 0.12 * Math.sin(s * 3);
    peindre(p, VERT); fondre(p, TENDRE, 0.5 * cloche(u, 0, 0.1) + 0.2 * Math.max(0, Math.sin(s * 26 - Math.abs(u) * 5))); p.n = s;
  }, r);
  fleurs.push({ groupe, axe });
}

// — Le papier rose, en étoile, noué d'un ruban de satin —
const papier = nuage.groupe({ pas: PAS, brillance: 0.06, eclat: 0.7, lumiere: 0.38 });
for (const [couche, pointes, tour, plus] of [[0, 7, 0.3, 0], [1, 6, 0.9, 0.07]]) {
  nuage.surface(9.5 / PAS, 2.35 / PAS, (i, v, p) => {
    const a = i * TAU, pointe = (0.5 + 0.5 * Math.cos(a * pointes + tour * 6)) ** 1.6;
    const haut = v * (0.84 + 0.2 * pointe), pli = Math.sin(a * 17 + 2 * Math.sin(a * 4 + couche));
    const rayon = 0.17 + 1.2 * haut ** 1.08 + plus * haut + 0.026 * pli * (1.15 - haut) + 0.03 * Math.sin(a * pointes * 2) * haut;
    p.x = rayon * Math.sin(a); p.z = rayon * Math.cos(a); p.y = LIEN + 1.62 * haut - couche * 0.05;
    peindre(p, PAPIER); fondre(p, OMBRE, borner(0.12 + 0.3 * (0.5 - 0.5 * pli) * (1.15 - haut) + 0.15 * (bruit(a * 9, haut * 6) - 0.5)));
    fondre(p, BLANC, 0.75 * adoucir(0.968, 0.985, v)); p.n = 0.25 + 0.75 * haut * 0.96;
  });
}
nuage.surface(3.4 / PAS, 1 / PAS, (i, v, p) => {
  const a = i * TAU, pli = Math.sin(a * 12 + Math.sin(a * 5));
  const rayon = 0.17 + 0.3 * Math.sin(v * 1.75) + 0.02 * pli * (0.3 + v);
  p.x = rayon * Math.sin(a); p.z = rayon * Math.cos(a); p.y = LIEN - v * (0.68 + 0.07 * Math.sin(a * 9));
  peindre(p, PAPIER); fondre(p, OMBRE, 0.1 + 0.3 * (0.5 - 0.5 * pli)); p.n = 0.24 * (1 - v);
});
const satin = nuage.groupe({ pas: PAS, brillance: 0.3, eclat: 0.5 });
const bande = (courbe, l, longueur, de, a) => nuage.surface(l / PAS + 3, longueur / PAS, (i, t, p) => {
  const c = courbe(t); p.x = c[0]; p.y = c[1] + (i - 0.5) * l; p.z = c[2] + 0.02 * Math.cos(i * 6);
  peindre(p, SATIN, 0.88 + 0.12 * Math.sin(t * 17 + i * 3)); p.n = melanger(de, a, t);
});
bande((t) => [0.215 * Math.sin(t * TAU), LIEN, 0.215 * Math.cos(t * TAU)], 0.12, 1.4, 0, 0.3);
for (const c of [-1, 1]) {
  bande((t) => { const l = Math.sin(t * Math.PI); return [c * 0.42 * l, LIEN + 0.1 * l + 0.09 * Math.sin(t * TAU), 0.27 + 0.09 * Math.cos(t * TAU)]; }, 0.11, 1, 0.3, 0.7);
  nuage.surface(7, 34, (i, t, p) => {
    p.x = c * (0.03 + 0.2 * t) + (i - 0.5) * 0.11; p.y = LIEN - 0.6 * t; p.z = 0.29 + 0.24 * Math.sin(t * 1.9);
    peindre(p, SATIN, 0.95 + 0.1 * Math.sin(t * 9)); p.n = 0.7 + 0.3 * t;
  });
}

// — Le papillon : quatre ailes et un corps —
const ailes = [-1, 1].map((c) => {
  const groupe = nuage.groupe({ pas: 0.013, lumiere: 0.55, brillance: 0.25 });
  for (const [angle, portee, ouvre] of [[0.62, 0.42, 0.62], [-0.72, 0.3, 0.6]]) {
    nuage.surface(38, 38, (i, s, p) => {
      const u = i * 2 - 1, a = angle + u * ouvre, contour = portee * (1 - 0.25 * u * u + 0.05 * Math.cos(u * 9)), d = s * contour;
      p.x = c * d * Math.cos(a); p.y = d * Math.sin(a); p.z = 0;
      peindre(p, AZUR); fondre(p, CIEL, 0.7 * cloche(s, 0.5, 0.2) * cloche(u, 0, 0.6));
      fondre(p, NUIT, Math.max(adoucir(0.8, 0.9, s), 0.65 * (0.5 + 0.5 * Math.cos(u * 14)) ** 14));
      fondre(p, BLANC, s > 0.9 && s < 0.97 && Math.cos(u * 22) > 0.6 ? 0.8 : 0);
    });
  }
  return groupe;
});
const corps = nuage.groupe({ pas: 0.013 });
nuage.tube((t) => [0, melanger(-0.15, 0.15, t), 0], (t) => 0.026 * Math.sin(Math.PI * melanger(0.08, 0.92, t)), 0.3, () => teinte('#4a3426'));

/** Trajet du papillon : il monte en spirale, se pose à l'écart, puis revient. */
const clef = (t) => {
  const i = [[-1.75, 0.95, 0.6], [-1.3, -0.4, 1.2], [0.1, -1.0, 1.4], [1.1, 0.3, 1.3], [0.5, 1.35, 1.3], [-0.95, 1.6, 1.1], [-0.1, 1.75, 1.0],
    [0.75, 1.75, 0.9], [1.5, 2.1, 0.8], [2.6, 2.7, 0.6], [2.9, 2.9, 0.4], [-3, 2.6, 0.4], [-2.3, 2.1, 0.8], [-1.35, 1.75, 1], [-0.6, 1.6, 1.15], [0.1, 1.62, 1.2]];
  const x = borner(t / 15) * (i.length - 1), k = Math.min(i.length - 2, Math.floor(x)), f = x - k;
  const [a, b, c, d] = [i[Math.max(0, k - 1)], i[k], i[k + 1], i[Math.min(i.length - 1, k + 2)]];
  return [0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f ** 3));
};
const vol = (t) => somme(clef(t), [0.05 * Math.sin(t * 5), 0.07 * Math.sin(t * 7.3), 0]);
const poussiere = Array.from({ length: 5200 }, () => ({ ne: 5 * alea() ** 0.9, vie: alea.entre(0.5, 1.7),
  v: [alea.entre(-1, 1) * alea(), alea.entre(-1, 1) * alea(), alea.entre(-1, 1) * alea()], k: alea.entre(0.2, 0.75) }));

export default {
  titre: 'Bouquet au papillon',
  signature: 'offrir en code',
  duree: INTRO + BOUCLE,
  frappe: 52,
  debutCode: 44,

  dessiner(scene, t) {
    const zoom = scene.vitrine ? 0 : adoucir(6.2, 8.4, t) * adoucir(12.4, 10.3, t);
    const tour = -0.75 * (1 - sortie(t / 5)) + 0.5 * Math.sin((t - 4.5) * 0.42) * (1 - 0.7 * zoom);
    scene.camera({ tour, plongee: 0.24 + 0.12 * zoom, distance: 8.5, zoom: 1.04 + 0.95 * zoom,
      cible: [0, melanger(-0.06, 0.85, zoom), melanger(0, 0.5, zoom)] });
    scene.vider((i, j, c, k) => { c[k] = 0.012; c[k + 1] = 0.01; c[k + 2] = 0.012; });

    papier.apparition = 1.2 * adoucir(0.7, 3, t);
    satin.apparition = 1.2 * adoucir(1.6, 2.7, t);
    for (const { groupe, axe, estLys } of fleurs) {
      const q = t - 2.3 - 0.9 * (axe[1] + 0.2) - 0.25 * axe[0];
      groupe.apparition = 1.2 * adoucir(0, 0.9, q);
      if (estLys) groupe.ouverture = sortie((q - 0.2) / 1.3) + 0.012 * Math.sin(t * 2 + axe[0] * 5);
    }

    const ou = vol(t), avant = vol(Math.max(0, t - 0.08)), battement = 0.25 + 0.85 * Math.abs(Math.sin(t * 8.5));
    const penche = borner((ou[0] - avant[0]) * -3, -0.7, 0.7), C = Math.cos(penche), S = Math.sin(penche);
    ailes.forEach((g, k) => {
      const c = Math.cos(battement), s = Math.sin(battement) * (k ? 1 : -1);
      // Battement autour du corps, inclinaison en vol, puis position.
      g.pose = [C * c, -S, 0, ou[0], S * c, C, 0, ou[1], s, 0.35, 1, ou[2]];
    });
    corps.pose = [C, -S, 0, ou[0], S, C, 0, ou[1], 0, 0.35, 1, ou[2]];

    scene.dessiner(nuage, { soleil: [-0.42, 0.72, 0.62], ambiance: 0.3, force: 0.68, face: 0.34 });
    scene.ombrer(0.86, 0.5);

    for (const g of poussiere) {
      const age = t - g.ne;
      if (age < 0 || age > g.vie) continue;
      const o = vol(g.ne), e = Math.sqrt(age) * 0.62;
      const q = scene.projeter(o[0] + g.v[0] * e, o[1] + g.v[1] * e - 0.22 * age * age, o[2] + g.v[2] * e);
      if (!q) continue;
      const k = g.k * (1 - age / g.vie);
      scene.etincelle(q[0], q[1], k * 0.72, k * 0.86, k, q[2]);
    }
    scene.luire(0.2, 0.62, 3);
  },
};
