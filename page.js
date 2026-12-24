// La page : le studio, les timbres, l'atelier (message, lien, vidéo) et la
// lettre à ouvrir. Les images des œuvres viennent de peintre.js.
import { OEUVRES } from './oeuvres/catalogue.js';
import { LARGEUR, HAUTEUR, HAUTEUR_SCENE, colorer } from './moteur/composition.js';
import { COLONNES, LIGNES, CASE_L, CASE_H } from './moteur/scene.js';
import { encoder } from './moteur/mp4.js';

const DEPOT = 'https://github.com/sidymohamed12/offrir-en-code';
const $ = (s, dans = document) => dans.querySelector(s);
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const borner = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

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

const element = (nom, proprietes = {}, ...enfants) => {
  const e = Object.assign(document.createElement(nom), proprietes);
  e.append(...enfants);
  return e;
};
const COEUR = 'M16 29C5 20 2 15 2 10a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 5-3 10-14 19z';
const trouver = (nom) => OEUVRES.find((o) => o.nom === nom);
const colorerFond = (e, o) => { for (const c of ['fond', 'encre', 'geant']) e.style.setProperty(`--${c}`, o[c]); };

/** Un envol de cœurs, pour accompagner un geste réussi. */
function envoler(x, y, dans = document.body) {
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

/** Écrit un mot aussi grand que la place le permet. */
const regle = document.createElement('canvas').getContext('2d');
function ecrireGeant(e, texte, part = 0.62) {
  e.textContent = texte;
  regle.font = '100px Gloock, Georgia, serif';
  const large = regle.measureText(texte).width * 0.97 || 1, cadre = e.getBoundingClientRect();
  e.style.fontSize = `${Math.min((cadre.width * 0.93 * 100) / large, cadre.height * part)}px`;
}

// — Une vue : un cadre où vit une œuvre —
class Vue {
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

let enPause = calme.matches, avant = 0, occupe = false;
const pointeur = { x: 0, y: 0 }, regard = { x: 0, y: 0 };
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  addEventListener('pointermove', (e) => { pointeur.x = e.clientX / innerWidth - 0.5; pointeur.y = e.clientY / innerHeight - 0.5; }, { passive: true });
}

const studio = $('#studio'), vueStudio = new Vue($('#scene')), vueCadeau = new Vue($('.floraison canvas'));
let studioVisible = true;
new IntersectionObserver(([v]) => { studioVisible = v.isIntersecting; }).observe(studio);

async function image(instant) {
  requestAnimationFrame(image);
  dessinerLoupe();
  if (occupe || document.hidden || instant - avant < 31) return;
  const ecart = Math.min(0.1, (instant - avant) / 1000);
  avant = instant;
  occupe = true;
  regard.x += (pointeur.x - regard.x) * 0.12;
  regard.y += (pointeur.y - regard.y) * 0.12;
  try {
    // Une seule œuvre à la fois : celle que la personne regarde.
    if (cadeau.open) { if (cadeau.dataset.etat === 'fleurie') await vueCadeau.peindre(ecart); }
    else if (atelier.open) await animerFilm(ecart);
    else if (studioVisible && !lecture.open) await vueStudio.peindre(ecart);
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

// — Le studio —
const geant = $('#geant'), prenom = $('#prenom'), nappe = $('.nappe');
let choisie = null;
const nommer = () => ecrireGeant(geant, prenom.value.trim() || 'je t’aime');

function choisir(nom, depuis = null) {
  const o = trouver(nom), premiere = !choisie;
  if (o === choisie) return;
  choisie = o;
  $(`#choix input[value="${nom}"]`).checked = true;
  $('#cartel-titre').textContent = o.titre;
  $('#cartel-phrase').textContent = o.phrase;
  vueStudio.toile.classList.remove('fondu');
  if (!premiere) vueStudio.toile.classList.add('change');
  vueStudio.montrer(o);
  document.body.style.setProperty('--encre-studio', o.encre);
  $('meta[name=theme-color]').content = o.fond;
  if (premiere || calme.matches) { colorerFond(studio, o); return; }
  // La nouvelle couleur s'étend depuis la pastille choisie.
  const r = (depuis ?? $('#choix')).getBoundingClientRect(), s = studio.getBoundingClientRect();
  const ou = `${r.left + r.width / 2 - s.left}px ${r.top + r.height / 2 - s.top}px`;
  nappe.style.background = o.fond;
  for (const c of ['encre', 'geant']) studio.style.setProperty(`--${c}`, o[c]);
  for (const a of nappe.getAnimations()) a.cancel();
  nappe.animate([{ clipPath: `circle(0 at ${ou})` }, { clipPath: `circle(150% at ${ou})` }], { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)' })
    .finished.then(() => studio.style.setProperty('--fond', o.fond), () => {});
}

for (const o of OEUVRES) {
  const radio = element('input', { type: 'radio', name: 'oeuvre', value: o.nom });
  radio.setAttribute('aria-label', o.titre);
  const pastille = element('label', { title: o.titre }, element('img', { src: `apercus/${o.nom}.webp`, alt: '', width: 640, height: 697 }), radio);
  colorerFond(pastille, o);
  radio.addEventListener('change', () => choisir(o.nom, pastille));
  $('#choix').append(pastille);
}
prenom.addEventListener('input', nommer);
$('#composer').addEventListener('submit', (e) => { e.preventDefault(); ouvrirAtelier(); });
$('#lire').addEventListener('click', () => ouvrirLecture(choisie.nom));
vueStudio.toile.addEventListener('click', (e) => envoler(e.clientX, e.clientY));

// — Les timbres —
OEUVRES.forEach((o, k) => {
  const papier = element('span', { className: 'papier' }, element('span', { className: 'couleur' }));
  const timbre = element('button', { type: 'button', className: 'timbre' }, element('span', { className: 'objet' }, papier,
    element('img', { src: `apercus/${o.nom}.webp`, alt: '', width: 640, height: 697, loading: 'lazy' }), element('span', { className: 'titre', textContent: o.titre })));
  timbre.setAttribute('aria-label', `Choisir ${o.titre}`);
  timbre.style.setProperty('--pose', `${[-3, 2, -1.5, 3][k % 4]}deg`);
  timbre.style.setProperty('--fond', o.fond);
  timbre.style.setProperty('--encre-timbre', o.encre);
  timbre.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || calme.matches) return;
    const r = timbre.getBoundingClientRect();
    timbre.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 26}deg`);
    timbre.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -22}deg`);
  });
  timbre.addEventListener('pointerleave', () => { timbre.style.removeProperty('--rx'); timbre.style.removeProperty('--ry'); });
  timbre.addEventListener('click', () => { choisir(o.nom); studio.scrollIntoView(); });
  const lire = element('button', { type: 'button', className: 'lien', textContent: 'Lire le code' });
  lire.setAttribute('aria-label', `Lire le code : ${o.titre}`);
  lire.addEventListener('click', () => ouvrirLecture(o.nom));
  $('#timbres').append(element('li', {}, timbre, lire));
});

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

// — La lettre —
// Tout est écrit après le « # » du lien : cette partie n'est jamais envoyée au serveur.
const LIMITES = { p: 18, m: 140, d: 18 };
function chiffrer(lettre) {
  const octets = new TextEncoder().encode(JSON.stringify(lettre));
  return btoa(String.fromCharCode(...octets)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function dechiffrer(texte) {
  try {
    const brut = atob(texte.replace(/-/g, '+').replace(/_/g, '/'));
    const l = JSON.parse(new TextDecoder().decode(Uint8Array.from(brut, (c) => c.charCodeAt(0))));
    if (!trouver(l.o)) return null;
    const lettre = { o: l.o };
    for (const [c, max] of Object.entries(LIMITES)) lettre[c] = typeof l[c] === 'string' ? l[c].trim().slice(0, max) : '';
    return lettre;
  } catch {
    return null;
  }
}

const cadeau = $('#cadeau');
let lettreOuverte = null, minuterie = 0;
function plierEnveloppe(hote, interactif) {
  const cire = (cote) => `<svg class="moitie ${cote}" viewBox="0 0 100 100" style="clip-path:${cote === 'g' ? 'polygon(-10% -10%,52% -10%,46% 30%,55% 55%,48% 110%,-10% 110%)' : 'polygon(110% -10%,52% -10%,46% 30%,55% 55%,48% 110%,110% 110%)'}">
    <path fill="#ffc2d3" d="M50 3c12-4 17 5 26 8s18 9 18 20 6 16 3 27-9 14-15 23-17 13-28 13-19 5-29-1S11 80 6 69s-1-18-1-29S13 22 23 16 38 7 50 3z"/><path fill="#fff" fill-opacity=".45" d="M50 13a37 37 0 1 0 .1 0zm0 5a32 32 0 1 1-.1 0z"/><path fill="#d3002f" transform="translate(27 28) scale(1.44)" d="${COEUR}"/></svg>`;
  const cachet = element(interactif ? 'button' : 'span', { className: 'cachet' });
  cachet.innerHTML = cire('g') + cire('d');
  if (interactif) { cachet.type = 'button'; cachet.setAttribute('aria-label', 'Briser le cachet et ouvrir la lettre'); }
  hote.replaceChildren(...['dos', 'feuille', 'poche', 'nom', 'rabat'].map((c) => element('div', { className: c })), cachet);
}
document.querySelectorAll('.enveloppe').forEach((e) => plierEnveloppe(e, Boolean(e.closest('dialog'))));
$('.lettre .nom').textContent = 'Pour vous';

function recevoir(lettre) {
  lettreOuverte = lettre;
  const o = trouver(lettre.o);
  clearTimeout(minuterie);
  cadeau.dataset.etat = 'fermee';
  colorerFond(cadeau, o);
  $('#cadeau-titre').textContent = lettre.d ? `${lettre.d} vous a écrit` : 'Vous avez reçu une lettre';
  $('.nom', cadeau).textContent = lettre.p ? `Pour ${lettre.p}` : 'Pour toi';
  $('.feuille', cadeau).textContent = lettre.p || 'je t’aime';
  $('#cadeau-message').textContent = lettre.m || 'Je pense à toi.';
  $('#cadeau-message').classList.toggle('long', lettre.m.length > 60);
  $('#cadeau-de').textContent = lettre.d;
  $('#cadeau-de').hidden = !lettre.d;
  if (!cadeau.open) cadeau.showModal();
  $('.cachet', cadeau).focus();
}
function ouvrirLettre() {
  if (cadeau.dataset.etat !== 'fermee') return;
  const r = $('.cachet', cadeau).getBoundingClientRect();
  envoler(r.left + r.width / 2, r.top + r.height / 2, cadeau);
  cadeau.dataset.etat = 'ouverture';
  minuterie = setTimeout(() => {
    vueCadeau.toile.classList.remove('fondu');
    vueCadeau.pinceau.clearRect(0, 0, LARGEUR, HAUTEUR_SCENE);
    vueCadeau.montrer(trouver(lettreOuverte.o));
    ecrireGeant($('.geant', cadeau), lettreOuverte.p || 'je t’aime', 0.5);
    cadeau.dataset.etat = 'fleurie';
    $('#repondre').focus({ preventScroll: true });
  }, calme.matches ? 0 : 1900);
}
$('.cachet', cadeau).addEventListener('click', ouvrirLettre);
$('.fermer', cadeau).addEventListener('click', () => cadeau.close());
$('#revoir').addEventListener('click', () => recevoir(lettreOuverte));
$('#repondre').addEventListener('click', () => {
  cadeau.close();
  if (atelier.open) atelier.close();
  studio.scrollIntoView();
  prenom.focus({ preventScroll: true });
});
cadeau.addEventListener('close', () => {
  clearTimeout(minuterie);
  if (location.hash.startsWith('#lettre=')) history.replaceState(null, '', location.pathname + location.search);
});
$('#essayer').addEventListener('click', () => recevoir({ o: choisie.nom, p: prenom.value.trim(), m: message.value.trim(), d: de.value.trim() }));

// — L'atelier : message, lien et vidéo —
const atelier = $('#atelier'), film = $('canvas', atelier), pellicule = film.getContext('2d', { alpha: false });
const pour = $('#pour'), message = $('#message'), de = $('#de'), etat = $('#etat'), barre = $('progress', atelier), telecharger = $('#telecharger');
let tempsFilm = 0, dureeFilm = 15, enCours = null, titrePeint = null;
const lettreActuelle = () => ({ o: choisie.nom, p: pour.value.trim(), m: message.value.trim(), d: de.value.trim() });

for (const idee of ['Je t’aime', 'Joyeux anniversaire', 'Tu me manques', 'Pardon', 'Merci pour tout']) {
  const b = element('button', { type: 'button', textContent: idee });
  b.addEventListener('click', () => { message.value = `${idee}.`; message.focus(); });
  $('.idees').append(b);
}

/** La ligne écrite dans la vidéo : le prénom, puis ce qui tient du message. */
function dedicace() {
  const { p, m } = lettreActuelle(), debut = p ? `Pour ${p}` : '', tout = [debut, m].filter(Boolean).join(', ').replace(/\s+/g, ' ');
  return tout.length <= 80 ? tout : `${tout.slice(0, 79).trimEnd()}…`;
}
async function peindreFilm(t) {
  const { tampon, duree } = await demander({ type: 'film', nom: choisie.nom, t, titre: dedicace() });
  dureeFilm = duree;
  pellicule.putImageData(new ImageData(new Uint8ClampedArray(tampon), LARGEUR, HAUTEUR), 0, 0);
}
async function animerFilm(ecart) {
  if (enCours) return;
  if (!enPause) tempsFilm = (tempsFilm + ecart) % dureeFilm;
  else if (titrePeint === dedicace()) return;
  titrePeint = dedicace();
  await peindreFilm(tempsFilm);
}
function ouvrirAtelier() {
  pour.value = prenom.value;
  etat.textContent = '';
  // On commence sur l'œuvre déjà fleurie : le message se lit tout de suite.
  tempsFilm = 5;
  titrePeint = null;
  pellicule.clearRect(0, 0, LARGEUR, HAUTEUR);
  atelier.showModal();
  (pour.value ? message : pour).focus();
}
atelier.addEventListener('close', () => { if (enCours) enCours.annule = true; prenom.value = pour.value; nommer(); });
$('#apercu').addEventListener('click', () => { if (!enCours) recevoir(lettreActuelle()); });

const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const lienLettre = () => `${location.origin}${location.pathname}#lettre=${chiffrer(lettreActuelle())}`;
const prevenir = () => (local ? ' Il ne marche que sur cet ordinateur tant que le site n’est pas en ligne.' : '');
$('#copier-lien').addEventListener('click', async (e) => {
  try {
    await navigator.clipboard.writeText(lienLettre());
    etat.textContent = `Lien copié.${prevenir() || ' Collez-le où vous voulez.'}`;
    const r = e.target.getBoundingClientRect();
    envoler(r.left + r.width / 2, r.top, atelier);
  } catch {
    etat.textContent = 'Le navigateur a refusé la copie. Autorisez le presse-papiers, puis réessayez.';
  }
});
$('#whatsapp').addEventListener('click', () => {
  if (local) etat.textContent = `Le lien est dans le message.${prevenir()}`;
  open(`https://wa.me/?text=${encodeURIComponent(`J’ai une lettre pour toi : ${lienLettre()}`)}`, '_blank', 'noopener');
});

telecharger.addEventListener('click', async () => {
  if (enCours) return;
  const travail = enCours = { annule: false }, nom = choisie.nom, champs = atelier.querySelectorAll('input, textarea, .idees button, .envois button, #apercu');
  champs.forEach((c) => { c.disabled = true; });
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
    champs.forEach((c) => { c.disabled = false; });
    barre.hidden = true;
  }
});
atelier.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) e.preventDefault(); });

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

// Un clic à côté de la fenêtre la ferme.
for (const d of [atelier, lecture]) d.addEventListener('click', (e) => { if (e.target === d && !enCours) d.close(); });

// — Départ —
choisir(OEUVRES[0].nom);
document.fonts.load('100px Gloock').finally(nommer);
addEventListener('resize', () => {
  nommer();
  if (cadeau.dataset.etat === 'fleurie') ecrireGeant($('.geant', cadeau), lettreOuverte.p || 'je t’aime', 0.5);
});
function lireAdresse() {
  if (!location.hash.startsWith('#lettre=')) return;
  const lettre = dechiffrer(location.hash.slice(8));
  if (lettre) recevoir(lettre);
}
addEventListener('hashchange', lireAdresse);
lireAdresse();
requestAnimationFrame(image);
