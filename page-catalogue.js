// Le catalogue : une phrase pour chercher, des timbres qui refleurissent.
// Tout vient de oeuvres/catalogue.js : une nouvelle œuvre y apparaît d'elle-même.
import { OEUVRES } from './oeuvres/catalogue.js';
import { $, DEPOT, Vue, animer, boutonLire, calme, element, faireTimbre, lecture } from './commun.js';

const rayon = $('#rayon'), famille = $('#famille'), occasion = $('#occasion'), racine = document.body;

// — La phrase à compléter —
const uniques = (liste) => [...new Set(liste)];
for (const f of uniques(OEUVRES.map((o) => o.famille))) famille.append(new Option(f, f));
for (const f of uniques(OEUVRES.flatMap((o) => o.occasions))) occasion.append(new Option(f, f));

// — Les timbres —
const fiches = OEUVRES.map((o, k) => {
  const lien = faireTimbre(o, k, element('a', { href: `./?oeuvre=${o.nom}` }));
  lien.setAttribute('aria-label', `Offrir : ${o.titre}`);
  const fiche = element('li', {}, lien, element('p', { textContent: o.phrase }), boutonLire(o));
  fiche.style.viewTransitionName = `oeuvre-${o.nom}`;
  rayon.append(fiche);
  return { o, lien, fiche };
});
const invitation = element('li', { className: 'invitation' }, element('a', { href: `${DEPOT}#ajouter-une-œuvre` },
  element('span', { className: 'titre', textContent: 'Et si la prochaine était la vôtre ?' }), element('span', { textContent: 'Apprendre à créer une œuvre' })));
invitation.style.viewTransitionName = 'invitation';
rayon.append(invitation);

function trier() {
  const garde = ({ o }) => (!famille.value || o.famille === famille.value) && (!occasion.value || o.occasions.includes(occasion.value));
  const nombre = fiches.filter(garde).length, filtre = Boolean(famille.value || occasion.value);
  for (const f of fiches) f.fiche.hidden = !garde(f);
  invitation.hidden = filtre;
  $('.vide').hidden = nombre > 0;
  $('#compte').textContent = nombre > 1 ? `${nombre} œuvres` : nombre ? '1 œuvre' : '';
  const adresse = new URLSearchParams();
  if (famille.value) adresse.set('famille', famille.value);
  if (occasion.value) adresse.set('occasion', occasion.value);
  history.replaceState(null, '', `${location.pathname}${filtre ? `?${adresse}` : ''}`);
}
function trierEnDouceur() {
  endormir();
  if (document.startViewTransition && !calme.matches) document.startViewTransition(trier).finished.catch(() => {}); else trier();
}
$('#recherche').addEventListener('change', trierEnDouceur);
$('#recherche').addEventListener('submit', (e) => e.preventDefault());
$('#tout').addEventListener('click', () => { famille.value = ''; occasion.value = ''; trierEnDouceur(); famille.focus(); });

// — Le timbre regardé refleurit, et la page prend sa couleur —
const toile = element('canvas', { width: 1080, height: 1176 }), vue = new Vue(toile);
toile.setAttribute('role', 'presentation');
let eveille = null;
function eveiller(f) {
  if (eveille === f) return;
  endormir();
  eveille = f;
  racine.style.setProperty('--fond-page', f.o.fond);
  racine.style.setProperty('--encre-page', f.o.encre);
  if (calme.matches) return;
  toile.classList.remove('fondu');
  vue.montrer(f.o);
  toile.removeAttribute('aria-label');
}
function endormir() {
  eveille?.lien.classList.remove('vivant');
  toile.remove();
  eveille = null;
  racine.style.removeProperty('--fond-page');
  racine.style.removeProperty('--encre-page');
}
animer(async (ecart) => {
  const f = eveille;
  if (!f || calme.matches || lecture.open) return;
  await vue.peindre(ecart);
  if (f !== eveille || toile.isConnected || !vue.peint) return;
  $('img', f.lien).after(toile);
  f.lien.classList.add('vivant');
});

if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  for (const f of fiches) f.lien.addEventListener('pointerenter', () => eveiller(f));
  rayon.addEventListener('pointerleave', endormir);
} else {
  // Au doigt : c'est le timbre au milieu de l'écran qui s'éveille.
  const vus = new Set();
  const guet = new IntersectionObserver((changements) => {
    for (const c of changements) { if (c.isIntersecting) vus.add(c.target); else vus.delete(c.target); }
    const f = fiches.find((x) => vus.has(x.lien));
    if (f) eveiller(f); else endormir();
  }, { rootMargin: '-45% 0px -50% 0px' });
  for (const f of fiches) guet.observe(f.lien);
}
for (const f of fiches) f.lien.addEventListener('focus', () => { if (f.lien.matches(':focus-visible')) eveiller(f); });

// — Départ : l'adresse garde la recherche, pour la partager —
const depart = new URLSearchParams(location.search);
for (const [liste, cle] of [[famille, 'famille'], [occasion, 'occasion']]) {
  const v = depart.get(cle);
  if ([...liste.options].some((x) => x.value === v)) liste.value = v;
}
trier();
