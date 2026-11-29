// Page de lecture : joue une œuvre, la signe, et l'enregistre en vidéo.
import { OEUVRES } from './oeuvres/catalogue.js';
import { Scene } from './moteur/scene.js';
import { Composition, LARGEUR, HAUTEUR } from './moteur/composition.js';
import { encoder } from './moteur/mp4.js';

const $ = (id) => document.getElementById(id);
const toile = $('toile'), pinceau = toile.getContext('2d', { alpha: false });
const scene = new Scene();
let actuelle = null, page = null, image = null, temps = 0, avant = 0, enPause = false, enregistre = false, demande = 0;

for (const { nom, titre } of OEUVRES) {
  const label = document.createElement('label'), radio = document.createElement('input');
  Object.assign(radio, { type: 'radio', name: 'oeuvre', value: nom });
  radio.addEventListener('change', () => choisir(nom));
  label.append(radio, titre);
  $('choix').append(label);
}

async function choisir(nom) {
  const numero = ++demande;
  $('etat').textContent = 'Préparation du bouquet…';
  try {
    const chemin = `./oeuvres/${nom}/oeuvre.js`;
    const reponse = await fetch(chemin);
    if (!reponse.ok) throw new Error(reponse.status);
    const code = await reponse.text(), { default: oeuvre } = await import(chemin);
    if (numero !== demande) return;
    actuelle = { ...OEUVRES.find((o) => o.nom === nom), oeuvre };
    page = new Composition({ code, titre: $('dedicace').value || oeuvre.signature, debut: oeuvre.debutCode });
    image = new ImageData(page.image, LARGEUR, HAUTEUR);
    history.replaceState(null, '', `#${nom}`);
    // Mouvement réduit : on montre le bouquet terminé, sans lancer l'animation.
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    temps = calme ? 6 : 0;
    mettreEnPause(calme);
    $('etat').textContent = '';
    peindre();
  } catch {
    if (numero === demande) $('etat').textContent = 'Cette œuvre n’a pas pu être chargée. Vérifiez la connexion, puis choisissez-la de nouveau.';
  }
}

function peindre() {
  if (!page) return;
  actuelle.oeuvre.dessiner(scene, temps);
  page.composer(scene, temps * actuelle.oeuvre.frappe);
  pinceau.putImageData(image, 0, 0);
}

function boucle(instant) {
  const ecart = Math.min(0.1, (instant - avant) / 1000);
  if (page && !enPause && !enregistre && ecart >= 0.03) {
    avant = instant;
    temps += ecart;
    if (temps >= actuelle.oeuvre.duree) temps = 0;
    peindre();
  } else if (enPause || enregistre || !page) avant = instant;
  requestAnimationFrame(boucle);
}

function mettreEnPause(oui) {
  enPause = oui;
  $('pause').textContent = oui ? 'Reprendre' : 'Mettre en pause';
}

function occuper(oui) {
  for (const e of document.querySelectorAll('input, button')) e.disabled = oui;
}

async function telecharger() {
  if (!page) return;
  const { nom, oeuvre } = actuelle, etaitEnPause = enPause;
  enregistre = true;
  occuper(true);
  try {
    const video = await encoder({
      toile, duree: oeuvre.duree,
      peindre: (t) => { temps = t; peindre(); },
      progres: (p) => { $('etat').textContent = `Création de la vidéo : ${Math.round(p * 100)} %`; },
    });
    const lien = document.createElement('a');
    lien.href = URL.createObjectURL(video);
    lien.download = `${nom}.mp4`;
    lien.click();
    setTimeout(() => URL.revokeObjectURL(lien.href), 60000);
    $('etat').textContent = 'Vidéo téléchargée.';
  } catch {
    $('etat').textContent = 'Ce navigateur n’a pas pu créer la vidéo. Essayez avec une version récente de Chrome, Edge ou Safari.';
  } finally {
    enregistre = false;
    occuper(false);
    mettreEnPause(etaitEnPause);
  }
}

$('pause').addEventListener('click', () => mettreEnPause(!enPause));
$('telecharger').addEventListener('click', telecharger);
$('dedicace').addEventListener('input', (e) => {
  if (!page) return;
  page.titre = e.target.value || actuelle.oeuvre.signature;
  if (enPause) peindre();
});

const voulue = OEUVRES.find((o) => o.nom === location.hash.slice(1)) ?? OEUVRES[0];
document.querySelector(`input[value="${voulue.nom}"]`).checked = true;
choisir(voulue.nom);
requestAnimationFrame(boucle);
