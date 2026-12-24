// Un cœur qui bat : il s'assemble case par case, puis chaque battement
// envoie une pluie de petits cœurs.
import { Nuage } from '../../moteur/nuage.js';
import { COLONNES, LIGNES } from '../../moteur/scene.js';
import { TAU, adoucir, bruit, cloche, hasard, melanger, sortie, teinte } from '../../moteur/maths.js';

const CERISE = teinte('#e3052f'), GRENAT = teinte('#7d0424'), ROSE = teinte('#ff5f8d'), PALE = teinte('#ffd0de');
const PAS = 0.022, INTRO = 3, BOUCLE = 12, BATTEMENTS = 10;

const alea = hasard(14);
const nuage = new Nuage();
const teinter = (p, a, b, t) => { p.r = melanger(a[0], b[0], t); p.v = melanger(a[1], b[1], t); p.b = melanger(a[2], b[2], t); };

/** La courbe classique du cœur, ramenée à une largeur d'environ 2. */
const contour = (a) => [
  Math.sin(a) ** 3 * 1.06,
  (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15.6 + 0.12,
];

/** Gonfle le contour : deux faces bombées qui se rejoignent au bord. */
function coeur(taille, pas, epaisseur, peindre) {
  for (const face of [-1, 1]) {
    nuage.surface((6.6 * taille) / pas, (1.7 * taille) / pas, (i, v, p) => {
      const a = i * TAU, [x, y] = contour(a), q = v * (Math.PI / 2), s = Math.sin(q);
      // Le creux du haut descend vers l'avant, comme un pli.
      const pli = 0.13 * cloche(x * s, 0, 0.24) * adoucir(-0.2, 0.75, y * s);
      p.x = x * s * taille; p.y = y * s * taille;
      p.z = face * (epaisseur * Math.cos(q) ** 0.85 * (1 + 0.25 * y * s) - pli * Math.cos(q)) * taille;
      peindre(p, x * s, y * s, s);
    });
  }
}

const grand = nuage.groupe({ pas: PAS, brillance: 0.75, eclat: 1 });
coeur(1.5, PAS, 0.62, (p, x, y, s) => {
  teinter(p, CERISE, GRENAT, 0.75 * adoucir(0.72, 1, s) + 0.18 * bruit(x * 9 + 20, y * 9 + 20));
  const nacre = 0.45 * cloche(x + 0.45, 0, 0.32) * cloche(y - 0.42, 0, 0.3);
  p.r = melanger(p.r, ROSE[0], nacre); p.v = melanger(p.v, ROSE[1], nacre); p.b = melanger(p.b, ROSE[2], nacre);
  // Il se remplit de bas en haut, avec un bord irrégulier.
  p.n = Math.min(1, Math.max(0, (y + 1) / 2.05 * 0.85 + 0.15 * bruit(x * 7 + 9, y * 7 + 9)));
});

const envols = Array.from({ length: 46 }, (_, k) => {
  const groupe = nuage.groupe({ pas: 0.02, brillance: 0.3, lumiere: 0.5 });
  const fond = k % 3 === 0 ? PALE : k % 3 === 1 ? ROSE : CERISE;
  coeur(alea.entre(0.075, 0.17), 0.02, 0.6, (p) => { [p.r, p.v, p.b] = fond; p.n = 0; });
  return { groupe, angle: alea.entre(-1.25, 1.25), portee: alea.entre(1.5, 2.5), depart: Math.floor(alea() * BATTEMENTS), vie: alea.entre(3.2, 5.5), z: alea.entre(-0.9, 1.1), tour: alea.entre(-2, 2) };
});

/** Deux coups rapprochés, puis le repos. */
const battre = (x) => cloche(x, 0.1, 0.065) + 0.62 * cloche(x, 0.33, 0.075);

export default {
  titre: 'Cœur battant',
  signature: 'offrir en code',
  duree: INTRO + BOUCLE,
  frappe: 52,
  debutCode: 34,

  dessiner(scene, t) {
    const phase = (TAU * (t - INTRO)) / BOUCLE, vie = adoucir(1.8, INTRO, t);
    const rythme = BOUCLE / BATTEMENTS, pouls = vie * battre((((t - INTRO) / rythme) % 1 + 1) % 1);
    scene.camera({ tour: 0.34 * Math.sin(phase), plongee: 0.1, distance: 8, cible: [0, 0, 0], centre: [540, 600] });
    scene.vider((i, j, c, k) => {
      const l = (0.16 + 0.12 * pouls) * vie * Math.exp(-((i / COLONNES - 0.5) ** 2 * 7 + (j / LIGNES - 0.5) ** 2 * 6));
      c[k] = l + 0.02; c[k + 1] = l * 0.08 + 0.004; c[k + 2] = l * 0.3 + 0.01;
    });

    const e = 1 + 0.085 * pouls;
    grand.pose = [e * 1.02, 0, 0, 0, 0, e, 0, 0, 0, 0, e * (1 + 0.1 * pouls), 0];
    grand.apparition = 1.2 * sortie(t / 2.3);

    for (const c of envols) {
      // Chaque petit cœur part sur un battement et revient à la boucle suivante.
      const age = (((t - INTRO - c.depart * rythme) % BOUCLE) + BOUCLE) % BOUCLE, q = age / c.vie;
      c.groupe.apparition = q < 1 && t > INTRO - 1 ? 1 : 0;
      if (q >= 1) continue;
      const loin = c.portee * sortie(q * 1.3), taille = adoucir(0, 0.12, q) * adoucir(1, 0.75, q) + 1e-4;
      const a = c.angle + 0.12 * Math.sin(age * 1.7 + c.tour), r = c.tour * Math.sin(age * 0.9), C = Math.cos(r) * taille, S = Math.sin(r) * taille;
      c.groupe.pose = [C, 0, S, Math.sin(a) * loin * 1.05, 0, taille, 0, Math.cos(a) * loin * 0.8 + 0.5 * q, -S, 0, C, c.z];
    }

    scene.dessiner(nuage, { soleil: [-0.5, 0.7, 0.75], ambiance: 0.34, force: 0.72, face: 0.16 });
    scene.ombrer(0.35, 0.6);
    scene.luire(0.3, 0.6, 5);
  },
};
