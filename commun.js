// Ce que l'accueil et le catalogue partagent : le peintre, les vues animées,
// les timbres, la pause et la lecture du code.
import { OEUVRES } from './oeuvres/catalogue.js';
import { LARGEUR, HAUTEUR_SCENE, colorer } from './moteur/composition.js';

export const DEPOT = 'https://github.com/sidymohamed12/offrir-en-code';
export const $ = (s, dans = document) => dans.querySelector(s);
export const calme = matchMedia('(prefers-reduced-motion: reduce)');

// — Le peintre —
const peintre = new Worker(new URL('./peintre.js', import.meta.url), { type: 'module' });
const attentes = new Map();
let numero = 0;
export function demander(commande, transferts = []) {
  return new Promise((ok, echec) => {
    attentes.set(++numero, { ok, echec });
    peintre.postMessage({ id: numero, ...commande }, transferts);
  });
}
peintre.onmessage = ({ data }) => {
  const { ok, echec } = attentes.get(data.id);
  attentes.delete(data.id);
  if (data.erreur) echec(new Error(data.erreur)); else ok(data);
};
peintre.onerror = () => {
  for (const { echec } of attentes.values()) echec(new Error('peintre'));
  attentes.clear();
};

export const element = (nom, proprietes = {}, ...enfants) => {
  const e = Object.assign(document.createElement(nom), proprietes);
  e.append(...enfants);
  return e;
};
export const COEUR = 'M16 29C5 20 2 15 2 10a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 5-3 10-14 19z';
export const trouver = (nom) => OEUVRES.find((o) => o.nom === nom);
export const colorerFond = (e, o) => { for (const c of ['fond', 'encre', 'geant']) e.style.setProperty(`--${c}`, o[c]); };

/** Un envol de cœurs, pour accompagner un geste réussi. */
export function envoler(x, y, dans = document.body) {
  if (calme.matches) return;
  for (let k = 0; k < 16; k++) {
    const e = element('span', { className: 'envol' });
    e.innerHTML = `<svg viewBox="0 0 32 32"><path fill="${['#d3002f', '#ff86a8', '#ffffff', '#ffc2d3'][k % 4]}" d="${COEUR}"/></svg>`;
    e.style.left = `${x}px`;
    e.style.top = `${y}px`;
    dans.append(e);
    const a = (k / 16) * Math.PI * 2 + Math.random() * 0.4, d = 70 + Math.random() * 130, taille = 0.6 + Math.random() * 1.1;
    e.animate([{ transform: 'scale(0)' }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d - 40}px) scale(${taille})`, opacity: 1, offset: 0.45 },
      { transform: `translate(${Math.cos(a) * d * 1.15}px, ${Math.sin(a) * d + 90}px) scale(${taille * 0.7}) rotate(${(Math.random() - 0.5) * 90}deg)`, opacity: 0 }],
    { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).finished.finally(() => e.remove());
  }
}

// — Le regard et la pause —
export let enPause = calme.matches;
const pointeur = { x: 0, y: 0 }, regard = { x: 0, y: 0 };
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  addEventListener('pointermove', (e) => { pointeur.x = e.clientX / innerWidth - 0.5; pointeur.y = e.clientY / innerHeight - 0.5; }, { passive: true });
}
const boutonPause = $('#pause');
function mettreEnPause(oui) {
  enPause = oui;
  boutonPause.classList.toggle('arret', oui);
  boutonPause.setAttribute('aria-label', oui ? 'Reprendre les animations' : 'Mettre les animations en pause');
  boutonPause.title = boutonPause.getAttribute('aria-label');
}
boutonPause.addEventListener('click', () => mettreEnPause(!enPause));
mettreEnPause(enPause);

export function panne() {
  if ($('.panne')) return;
  const p = element('p', { className: 'panne' }, 'Le bouquet n’a pas pu être dessiné. Vérifiez la connexion, puis ',
    element('a', { href: '', textContent: 'rechargez la page' }), '.');
  p.setAttribute('role', 'alert');
  document.body.append(p);
}

/** Appelle `peindre(ecart)` 30 fois par seconde, sans jamais empiler deux images. */
export function animer(peindre, aChaqueImage = () => {}) {
  let avant = 0, occupe = false;
  requestAnimationFrame(async function image(instant) {
    requestAnimationFrame(image);
    aChaqueImage();
    if (occupe || document.hidden || instant - avant < 31) return;
    const ecart = Math.min(0.1, (instant - avant) / 1000);
    avant = instant;
    occupe = true;
    regard.x += (pointeur.x - regard.x) * 0.12;
    regard.y += (pointeur.y - regard.y) * 0.12;
    try {
      await peindre(ecart);
    } catch {
      panne();
      return; // « occupe » reste vrai : on ne redemande pas en boucle.
    }
    occupe = false;
  });
}

// — Une vue : un cadre où vit une œuvre —
export class Vue {
  constructor(toile) {
    this.toile = toile;
    this.pinceau = toile.getContext('2d');
    this.oeuvre = null;
    this.tampon = null;
  }

  montrer(oeuvre) {
    Object.assign(this, { oeuvre, t: calme.matches ? 7 : 0, duree: 15, peint: false });
    this.toile.setAttribute('aria-label', `${oeuvre.titre}. ${oeuvre.phrase}`);
  }

  async peindre(ecart) {
    const { oeuvre } = this;
    if (enPause && this.peint) return;
    if (this.peint) this.avancer(ecart);
    const { tampon, duree } = await demander({ type: 'scene', nom: oeuvre.nom, t: this.t, lueur: oeuvre.lueur, tampon: this.tampon,
      regard: calme.matches ? { tour: 0, plongee: 0 } : { tour: regard.x * -0.8, plongee: regard.y * 0.3 } }, this.tampon ? [this.tampon] : []);
    this.tampon = tampon;
    if (oeuvre !== this.oeuvre) return; // l'œuvre a changé pendant le calcul
    this.pinceau.putImageData(new ImageData(new Uint8ClampedArray(tampon), LARGEUR, HAUTEUR_SCENE), 0, 0);
    Object.assign(this, { duree, peint: true });
    this.toile.classList.remove('change');
  }

  avancer(ecart) {
    this.t += ecart;
    if (this.oeuvre.reprise !== undefined) {
      if (this.t >= this.duree) this.t += this.oeuvre.reprise - this.duree;
      return;
    }
    // Sans boucle parfaite, l'œuvre s'efface puis repousse.
    this.toile.classList.toggle('fondu', this.t > this.duree - 0.25);
    if (this.t >= this.duree) this.t = 0;
  }
}

// — Les timbres —
/** Un timbre-poste : `hote` est un bouton (studio) ou un lien (catalogue). */
export function faireTimbre(o, k, hote) {
  const papier = element('span', { className: 'papier' }, element('span', { className: 'couleur' }));
  hote.className = 'timbre';
  hote.append(element('span', { className: 'objet' }, papier,
    element('img', { src: `apercus/${o.nom}.webp`, alt: '', width: 640, height: 697, loading: 'lazy' }), element('span', { className: 'titre', textContent: o.titre })));
  hote.style.setProperty('--pose', `${[-3, 2, -1.5, 3][k % 4]}deg`);
  hote.style.setProperty('--fond', o.fond);
  hote.style.setProperty('--encre-timbre', o.encre);
  hote.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || calme.matches) return;
    const r = hote.getBoundingClientRect();
    hote.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 26}deg`);
    hote.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -22}deg`);
  });
  hote.addEventListener('pointerleave', () => { hote.style.removeProperty('--rx'); hote.style.removeProperty('--ry'); });
  return hote;
}
export function boutonLire(o) {
  const lire = element('button', { type: 'button', className: 'lien', textContent: 'Lire le code' });
  lire.setAttribute('aria-label', `Lire le code : ${o.titre}`);
  lire.addEventListener('click', () => ouvrirLecture(o.nom));
  return lire;
}

// — La lecture du code —
export const lecture = $('#lecture');
const copier = $('#copier');
let codeLu = '';
export async function ouvrirLecture(nom) {
  const o = OEUVRES.find((x) => x.nom === nom), zone = $('code', lecture);
  $('#lecture-titre').textContent = o.titre;
  $('#source').href = `${DEPOT}/blob/main/oeuvres/${nom}/oeuvre.js`;
  copier.textContent = 'Copier le code';
  copier.disabled = true;
  codeLu = '';
  zone.textContent = 'Chargement du code…';
  lecture.showModal();
  try {
    const reponse = await fetch(`./oeuvres/${nom}/oeuvre.js`);
    if (!reponse.ok) throw new Error(reponse.status);
    codeLu = await reponse.text();
    const morceaux = document.createDocumentFragment();
    for (const ligne of codeLu.split('\n')) {
      let fin = 0;
      for (const m of colorer(ligne, 0).morceaux) {
        morceaux.append(ligne.slice(fin, m.debut), m.genre === 'texte' ? m.texte : element('span', { className: `c-${m.genre}`, textContent: m.texte }));
        fin = m.debut + m.texte.length;
      }
      morceaux.append(`${ligne.slice(fin)}\n`);
    }
    zone.replaceChildren(morceaux);
    $('pre', lecture).scrollTop = 0;
    copier.disabled = false;
  } catch {
    zone.textContent = 'Le code n’a pas pu être chargé. Fermez cette fenêtre, puis réessayez.';
  }
}
copier.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(codeLu);
    copier.textContent = 'Code copié';
  } catch {
    copier.textContent = 'Copie refusée par le navigateur';
  }
});

/** Un clic à côté de la fenêtre la ferme. */
export const fermerDehors = (d, permis = () => true) => d.addEventListener('click', (e) => { if (e.target === d && permis()) d.close(); });
fermerDehors(lecture);
