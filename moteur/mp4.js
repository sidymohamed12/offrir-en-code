// Encode une œuvre en MP4 dans le navigateur, image par image : le résultat
// est le même sur une machine lente ou rapide. Aucun fichier n'est envoyé.
import { LARGEUR, HAUTEUR } from './composition.js';

const IPS = 30, ECHELLE = 30000, PAS = ECHELLE / IPS;

export async function encoder({ toile, duree, peindre, progres }) {
  const reglage = { width: LARGEUR, height: HAUTEUR, bitrate: 12e6, framerate: IPS, avc: { format: 'avc' } };
  let config = null;
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.420028']) {
    const essai = { ...reglage, codec };
    if ((await globalThis.VideoEncoder?.isConfigSupported(essai).catch(() => null))?.supported) { config = essai; break; }
  }
  if (!config) throw new Error('encodage-impossible');

  const images = [];
  let avcC = null, erreur = null;
  const codeur = new VideoEncoder({
    output(morceau, { decoderConfig } = {}) {
      const octets = new Uint8Array(morceau.byteLength);
      morceau.copyTo(octets);
      images.push({ octets, cle: morceau.type === 'key', t: morceau.timestamp });
      if (decoderConfig?.description) {
        const d = decoderConfig.description;
        avcC = ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice() : new Uint8Array(d).slice();
      }
    },
    error(e) { erreur = e; },
  });
  try {
    codeur.configure(config);
    const total = Math.round(duree * IPS);
    for (let i = 0; i < total && !erreur; i++) {
      await peindre(i / IPS);
      const image = new VideoFrame(toile, { timestamp: Math.round((i * 1e6) / IPS), duration: Math.round(1e6 / IPS) });
      codeur.encode(image, { keyFrame: i % (IPS * 2) === 0 });
      image.close();
      progres((i + 1) / total);
      // On laisse respirer la page, et l'encodeur rattraper son retard.
      do await new Promise((r) => setTimeout(r)); while (codeur.encodeQueueSize > 4 && !erreur);
    }
    if (!erreur) await codeur.flush();
  } finally {
    if (codeur.state !== 'closed') codeur.close();
  }
  if (erreur || !avcC) throw erreur ?? new Error('encodage-incomplet');
  if (images.some((x, i) => i && x.t <= images[i - 1].t)) throw new Error('ordre-des-images');
  return new Blob(assembler(images, avcC), { type: 'video/mp4' });
}

// — Écriture du conteneur MP4 : des boîtes dans des boîtes —
const n32 = (...v) => v.flatMap((x) => [(x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255]);
const n16 = (...v) => v.flatMap((x) => [(x >>> 8) & 255, x & 255]);
const lettres = (s) => [...s].map((c) => c.charCodeAt(0));
const boite = (nom, ...contenu) => {
  const c = contenu.flat();
  return [...n32(c.length + 8), ...lettres(nom), ...c];
};
const MATRICE = n32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);

function assembler(images, avcC) {
  const n = images.length, duree = n * PAS;
  const ftyp = boite('ftyp', lettres('isom'), n32(0x200), lettres('isomiso2avc1mp41'));
  const moov = (debut) => boite('moov',
    boite('mvhd', n32(0, 0, 0, ECHELLE, duree, 0x10000), n16(0x100, 0), n32(0, 0), MATRICE, n32(0, 0, 0, 0, 0, 0, 2)),
    boite('trak',
      boite('tkhd', n32(3, 0, 0, 1, 0, duree, 0, 0), n16(0, 0, 0, 0), MATRICE, n32(LARGEUR * 65536, HAUTEUR * 65536)),
      boite('mdia',
        boite('mdhd', n32(0, 0, 0, ECHELLE, duree), n16(0x55c4, 0)),
        boite('hdlr', n32(0, 0), lettres('vide'), n32(0, 0, 0), lettres('Video\0')),
        boite('minf',
          boite('vmhd', n32(1, 0, 0)),
          boite('dinf', boite('dref', n32(0, 1), boite('url ', n32(1)))),
          boite('stbl',
            boite('stsd', n32(0, 1), boite('avc1', n32(0), n16(0, 1), n32(0, 0, 0, 0), n16(LARGEUR, HAUTEUR),
              n32(0x480000, 0x480000, 0), n16(1), new Array(32).fill(0), n16(24, 0xffff), boite('avcC', [...avcC]))),
            boite('stts', n32(0, 1, n, PAS)),
            boite('stss', n32(0, images.filter((x) => x.cle).length), images.flatMap((x, i) => (x.cle ? n32(i + 1) : []))),
            boite('stsc', n32(0, 1, 1, n, 1)),
            boite('stsz', n32(0, 0, n), images.flatMap((x) => n32(x.octets.length))),
            boite('stco', n32(0, 1, debut)))))));
  const debut = ftyp.length + moov(0).length + 8;
  const poids = images.reduce((s, x) => s + x.octets.length, 8);
  return [new Uint8Array([...ftyp, ...moov(debut), ...n32(poids), ...lettres('mdat')]), ...images.map((x) => x.octets)];
}
