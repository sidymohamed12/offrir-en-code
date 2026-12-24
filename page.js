// La page : elle fait vivre chaque œuvre dans son chapitre, ouvre l'atelier
// (dédicace et vidéo) et la lecture du code. Les images viennent de peintre.js.
import { OEUVRES } from './oeuvres/catalogue.js';
import { LARGEUR, HAUTEUR, HAUTEUR_SCENE, colorer } from './moteur/composition.js';
import { COLONNES, LIGNES, CASE_L, CASE_H } from './moteur/scene.js';
import { encoder } from './moteur/mp4.js';

const DEPOT = 'https://github.com/sidymohamed12/offrir-en-code';
const $ = (s, dans = document) => dans.querySelector(s);
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const borner = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
document.documentElement.classList.add('anime');

// — Le peintre —
const peintre = new Worker(new URL('./peintre.js', import.meta.url), { type: 'module' });
const attentes = new Map();
let numero = 0;
function demander(commande, transferts = []) {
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

// — Les chapitres —
const element = (nom, proprietes = {}, ...enfants) => {
  const e = Object.assign(document.createElement(nom), proprietes);
  e.append(...enfants);
  return e;
};
for (const o of OEUVRES.slice(1)) {
  const offrir = element('button', { type: 'button', className: 'bouton', textContent: 'Offrir ce bouquet' });
  offrir.dataset.offrir = o.nom;
  const lire = element('button', { type: 'button', className: 'lien', textContent: 'Lire le code' });
  lire.dataset.lire = o.nom;
  const toile = element('canvas', { width: LARGEUR, height: HAUTEUR_SCENE });
  toile.setAttribute('role', 'img');
  toile.setAttribute('aria-label', `${o.titre}. ${o.phrase}`);
  const mots = o.titre.split(' '), coupe = 1;
  const titre = element('h2', {}, ...[mots.slice(0, coupe), mots.slice(coupe)].flatMap((m) => [
    element('span', { className: 'ligne' }, element('span', { textContent: m.join(' ') })), ' ']));
  const section = element('section', { className: 'chapitre', id: o.nom }, toile,
    element('div', { className: 'recit' }, titre, element('p', { textContent: o.phrase }), element('div', { className: 'actions' }, offrir, lire)));
  section.dataset.oeuvre = o.nom;
  section.style.setProperty('--fond', o.fond);
  section.style.setProperty('--encre', o.encre);
  // Sur fond sombre ou rouge, le bouton s'inverse.
  if (o.encre !== '#4a0016') {
    section.style.setProperty('--action', '#ffffff');
    section.style.setProperty('--sur-action', '#a80026');
    section.style.setProperty('--action-fonce', '#ffc2d3');
  }
  $('#chapitres').append(section);
}

const chapitres = [...document.querySelectorAll('[data-oeuvre]')].map((section) => {
  const toile = $('canvas', section);
  return { section, toile, pinceau: toile.getContext('2d'), oeuvre: OEUVRES.find((o) => o.nom === section.dataset.oeuvre), t: 0, duree: 15, tampon: null, peint: false };
});
new IntersectionObserver((vues) => vues.forEach((v) => v.isIntersecting && v.target.classList.add('vu')), { threshold: 0.25 })
  .observe(chapitres[0].section);
const guetteur = new IntersectionObserver((vues) => vues.forEach((v) => v.isIntersecting && v.target.classList.add('vu')), { rootMargin: '0px 0px -30%' });
chapitres.slice(1).forEach((c) => guetteur.observe(c.section));

let enPause = calme.matches, avant = 0, occupe = false, fenetre = null;
const pointeur = { x: 0, y: 0 }, regard = { x: 0, y: 0 };
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  addEventListener('pointermove', (e) => { pointeur.x = e.clientX / innerWidth - 0.5; pointeur.y = e.clientY / innerHeight - 0.5; }, { passive: true });
}

/** Le chapitre le plus visible à l'écran, avec sa position de défilement (−1 à 1). */
function chapitreActif() {
  let meilleur = null, max = 60;
  for (const c of chapitres) {
    const r = c.toile.getBoundingClientRect(), visible = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    if (visible > max) { max = visible; meilleur = c; c.position = borner((r.top + r.height / 2 - innerHeight / 2) / innerHeight, -1, 1); }
  }
  return meilleur;
}

async function peindreChapitre(c) {
  const { nom, lueur } = c.oeuvre, bouge = !calme.matches;
  regard.x += (pointeur.x - regard.x) * 0.12;
  regard.y += (pointeur.y - regard.y) * 0.12;
  const angle = bouge ? { tour: regard.x * -0.7 + (c === chapitres[0] ? 0 : c.position * 0.75), plongee: regard.y * 0.3 } : { tour: 0, plongee: 0 };
  const { tampon, duree } = await demander({ type: 'scene', nom, t: c.t, regard: angle, lueur, tampon: c.tampon }, c.tampon ? [c.tampon] : []);
  c.pinceau.putImageData(new ImageData(new Uint8ClampedArray(tampon), LARGEUR, HAUTEUR_SCENE), 0, 0);
  Object.assign(c, { tampon, duree, peint: true });
}

function avancer(c, ecart) {
  c.t += ecart;
  if (c.oeuvre.reprise !== undefined) {
    if (c.t >= c.duree) c.t += c.oeuvre.reprise - c.duree;
    return;
  }
  // Sans boucle parfaite, l'œuvre s'efface puis repousse.
  c.toile.classList.toggle('fondu', c.t > c.duree - 0.5);
  if (c.t >= c.duree) c.t = 0;
}

async function image(instant) {
  requestAnimationFrame(image);
  dessinerLoupe();
  if (occupe || document.hidden || instant - avant < 31) return;
  const ecart = Math.min(0.1, (instant - avant) / 1000);
  avant = instant;
  occupe = true;
  try {
    if (fenetre) await fenetre(ecart);
    else {
      const c = chapitreActif();
      if (c && (!enPause || !c.peint)) {
        if (enPause) c.t = 7; else if (c.peint) avancer(c, ecart);
        await peindreChapitre(c);
      }
    }
  } catch {
    panne();
    return; // « occupe » reste vrai : on ne redemande pas en boucle.
  }
  occupe = false;
}

function panne() {
  if ($('.panne')) return;
  const p = element('p', { className: 'panne' }, 'Le bouquet n’a pas pu être dessiné. Vérifiez la connexion, puis ',
    element('a', { href: '', textContent: 'rechargez la page' }), '.');
  p.setAttribute('role', 'alert');
  document.body.append(p);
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

// — Le grand zoom dans le cœur —
const loupe = $('#loupe'), verre = loupe.getContext('2d'), etapes = [...document.querySelectorAll('[data-etape]')];
let cases = null, dernier = '';
new IntersectionObserver(async ([v], o) => {
  if (!v.isIntersecting) return;
  o.disconnect();
  try {
    cases = await demander({ type: 'cases', nom: 'coeur', t: 1.95 });
    await document.fonts.load('20px "JetBrains Mono"');
  } catch { panne(); }
}, { rootMargin: '150% 0px' }).observe($('#procede'));

function dessinerLoupe() {
  if (!cases) return;
  const r = $('#procede').getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const avancee = calme.matches ? 1 : borner(-r.top / (r.height - innerHeight)), l = loupe.clientWidth, h = loupe.clientHeight;
  const cle = `${avancee.toFixed(4)}|${l}|${h}`;
  if (cle === dernier) return;
  dernier = cle;
  const ici = avancee < 0.3 ? 0 : avancee < 0.68 ? 1 : 2;
  etapes.forEach((e, k) => e.classList.toggle('ici', k === ici));

  const dpr = Math.min(devicePixelRatio, 2);
  if (loupe.width !== Math.round(l * dpr) || loupe.height !== Math.round(h * dpr)) { loupe.width = Math.round(l * dpr); loupe.height = Math.round(h * dpr); }
  verre.setTransform(dpr, 0, 0, dpr, 0, 0);
  verre.clearRect(0, 0, l, h);
  const base = Math.min(h / HAUTEUR_SCENE, l / LARGEUR) * 1.02;
  const zoom = base * (3.4 / base) ** borner((avancee - 0.06) / 0.86);
  // Le regard glisse du centre du cœur vers son reflet, à l'écart du texte.
  const q = borner(avancee * 1.4), cx = 540 + (430 - 540) * q, cy = 580 + (380 - 580) * q;
  // Sur un écran étroit, la carte occupe le bas : le cœur se place au-dessus.
  const ox = l / 2 - cx * zoom, oy = h * (l < 760 ? 0.27 : 0.5) - cy * zoom, L = CASE_L * zoom, H = CASE_H * zoom;
  const i0 = Math.max(0, Math.floor(-ox / L)), i1 = Math.min(COLONNES - 1, Math.floor((l - ox) / L));
  const j0 = Math.max(0, Math.floor(-oy / H)), j1 = Math.min(LIGNES - 1, Math.floor((h - oy) / H));
  const lisible = borner((H - 7) / 9), joint = H > 5 ? Math.min(1, H * 0.06) : 0;
  verre.font = `${H * 0.86}px "JetBrains Mono", monospace`;
  verre.textAlign = 'center';
  verre.textBaseline = 'middle';
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = j * COLONNES + i;
    if (!cases.pleines[k]) continue;
    const c = [0, 1, 2].map((n) => cases.couleur[k * 3 + n] ** 0.78 * 270), x = ox + i * L, y = oy + j * H, f = 1 - 0.38 * lisible;
    verre.fillStyle = `rgb(${c[0] * f} ${c[1] * f} ${c[2] * f})`;
    verre.fillRect(x, y, L - joint + (joint ? 0 : 0.6), H - joint + (joint ? 0 : 0.6));
    if (lisible > 0) {
      verre.fillStyle = `rgb(${c[0] * 1.2 + 70} ${c[1] * 1.2 + 70} ${c[2] * 1.2 + 70} / ${lisible})`;
      verre.fillText(cases.signes[k], x + L / 2, y + H / 2);
    }
  }
}

// — L'atelier : dédicace et vidéo —
const atelier = $('#atelier'), film = $('canvas', atelier), pellicule = film.getContext('2d', { alpha: false });
const champ = $('#dedicace'), etat = $('#etat'), barre = $('progress', atelier), telecharger = $('#telecharger');
let choisie = null, tempsFilm = 0, dureeFilm = 15, enCours = null;

async function peindreFilm(t) {
  const { tampon, duree } = await demander({ type: 'film', nom: choisie.nom, t, titre: champ.value.trim() });
  dureeFilm = duree;
  pellicule.putImageData(new ImageData(new Uint8ClampedArray(tampon), LARGEUR, HAUTEUR), 0, 0);
}
function ouvrirAtelier(nom) {
  choisie = OEUVRES.find((o) => o.nom === nom);
  $('#atelier-titre').textContent = choisie.titre;
  etat.textContent = '';
  // On commence sur l'œuvre déjà fleurie : la dédicace se lit tout de suite.
  tempsFilm = 5;
  let titrePeint = null;
  pellicule.clearRect(0, 0, LARGEUR, HAUTEUR);
  fenetre = async (ecart) => {
    if (enCours) return;
    if (!enPause) tempsFilm = (tempsFilm + ecart) % dureeFilm;
    else if (titrePeint === champ.value) return;
    titrePeint = champ.value;
    await peindreFilm(tempsFilm);
  };
  atelier.showModal();
}
atelier.addEventListener('close', () => { if (enCours) enCours.annule = true; fenetre = null; });

telecharger.addEventListener('click', async () => {
  if (enCours) return;
  const travail = enCours = { annule: false }, nom = choisie.nom;
  telecharger.disabled = champ.disabled = true;
  barre.hidden = false;
  barre.value = 0;
  etat.textContent = 'Création de la vidéo…';
  try {
    const video = await encoder({
      toile: film, duree: dureeFilm,
      peindre: async (t) => { if (travail.annule) throw new Error('annulé'); await peindreFilm(t); },
      progres: (p) => { barre.value = p; },
    });
    if (travail.annule) throw new Error('annulé');
    const lien = element('a', { href: URL.createObjectURL(video), download: `${nom}.mp4` });
    lien.click();
    setTimeout(() => URL.revokeObjectURL(lien.href), 60000);
    etat.textContent = 'Vidéo téléchargée. Il ne reste qu’à l’envoyer.';
  } catch {
    if (!travail.annule) etat.textContent = 'Ce navigateur n’a pas pu créer la vidéo. Essayez avec une version récente de Chrome, Edge ou Safari.';
  } finally {
    enCours = null;
    telecharger.disabled = champ.disabled = false;
    barre.hidden = true;
  }
});
champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); telecharger.click(); } });

// — La lecture du code —
const lecture = $('#lecture'), copier = $('#copier');
let codeLu = '';
async function ouvrirLecture(nom) {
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

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-offrir], [data-lire]');
  if (b?.dataset.offrir) ouvrirAtelier(b.dataset.offrir);
  else if (b?.dataset.lire) ouvrirLecture(b.dataset.lire);
  // Un clic à côté de la fenêtre la ferme.
  else if (e.target instanceof HTMLDialogElement && !enCours) e.target.close();
});

if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
requestAnimationFrame(image);
