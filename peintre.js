// Le peintre travaille en arrière-plan : il calcule les images pendant que la
// page reste fluide. Il reçoit une commande, il renvoie les pixels.
import { Scene } from './moteur/scene.js';
import { Composition, Detourage, choisirMotifs, LARGEUR, HAUTEUR, HAUTEUR_SCENE } from './moteur/composition.js';
import { SIGNES } from './moteur/police.js';

const scene = new Scene(), chargees = new Map();

function charger(nom) {
  if (!chargees.has(nom)) {
    chargees.set(nom, (async () => {
      const chemin = new URL(`./oeuvres/${nom}/oeuvre.js`, import.meta.url);
      const [reponse, { default: oeuvre }] = await Promise.all([fetch(chemin), import(chemin)]);
      if (!reponse.ok) throw new Error(`oeuvre ${nom} : ${reponse.status}`);
      const code = await reponse.text();
      return { oeuvre, code, detourage: new Detourage(code), page: new Composition({ code, titre: '', debut: oeuvre.debutCode }) };
    })());
    chargees.get(nom).catch(() => chargees.delete(nom));
  }
  return chargees.get(nom);
}

const commandes = {
  /** L'œuvre détourée, à poser sur la couleur de son chapitre. */
  async scene({ nom, t, regard, lueur, tampon }) {
    const { oeuvre, detourage } = await charger(nom);
    scene.vitrine = true;
    scene.regard = regard;
    oeuvre.dessiner(scene, t);
    const image = tampon ? new Uint8ClampedArray(tampon) : new Uint8ClampedArray(LARGEUR * HAUTEUR_SCENE * 4);
    detourage.composer(scene, image, lueur);
    return [{ tampon: image.buffer, duree: oeuvre.duree }, [image.buffer]];
  },
  /** L'image complète de la vidéo, avec la dédicace et le programme. */
  async film({ nom, t, titre }) {
    const { oeuvre, page } = await charger(nom);
    scene.vitrine = false;
    scene.regard = { tour: 0, plongee: 0 };
    page.titre = titre || oeuvre.signature;
    page.enGrand = Boolean(titre);
    oeuvre.dessiner(scene, t);
    const image = page.composer(scene, t * oeuvre.frappe).slice();
    return [{ tampon: image.buffer, duree: oeuvre.duree }, [image.buffer]];
  },
  /** Les cases brutes, pour le grand zoom : une couleur et un caractère chacune. */
  async cases({ nom, t }) {
    const { oeuvre, code } = await charger(nom);
    scene.vitrine = true;
    scene.regard = { tour: 0, plongee: 0 };
    oeuvre.dessiner(scene, t);
    const pleines = Uint8Array.from(scene.profondeur, (d) => (d < 1e8 ? 1 : 0));
    const signes = Array.from(choisirMotifs(code), (m) => SIGNES[m]).join('');
    return [{ couleur: scene.couleur.slice(), pleines, signes }, []];
  },
};

// Une commande à la fois : la scène est partagée.
let file = Promise.resolve();
onmessage = ({ data }) => {
  file = file.then(async () => {
    try {
      const [reponse, transferts] = await commandes[data.type](data);
      postMessage({ id: data.id, ...reponse }, transferts);
    } catch (e) {
      postMessage({ id: data.id, erreur: String(e) });
    }
  });
};
