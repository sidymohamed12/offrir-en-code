import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { OEUVRES } from '../oeuvres/catalogue.js';
import { Scene } from '../moteur/scene.js';
import { Composition, Detourage } from '../moteur/composition.js';

test('catalogue', async () => {
  assert.equal(new Set(OEUVRES.map((o) => o.nom)).size, OEUVRES.length, 'deux œuvres portent le même nom');
  for (const o of OEUVRES) {
    for (const champ of ['titre', 'phrase', 'famille']) assert.ok(o[champ], `${o.nom} : « ${champ} » manque`);
    for (const champ of ['fond', 'encre', 'geant']) assert.match(o[champ], /^#[0-9a-f]{6}$/, `${o.nom} : couleur « ${champ} »`);
    assert.ok(o.occasions.length, `${o.nom} : aucune occasion`);
    await access(new URL(`../apercus/${o.nom}.webp`, import.meta.url));
  }
});

for (const { nom } of OEUVRES) {
  test(nom, { concurrency: true }, async () => {
    const chemin = new URL(`../oeuvres/${nom}/oeuvre.js`, import.meta.url);
    const { default: o } = await import(chemin);
    const scene = new Scene();
    const rendre = (t) => { o.dessiner(scene, t); return scene.couleur.slice(); };

    // Aucune valeur invalide, du début à la fin.
    for (let t = 0; t <= o.duree; t += 0.5) assert.ok(rendre(t).every(Number.isFinite), `valeur invalide à ${t} s`);

    // Même instant, même image : l'ordre de lecture ne change rien.
    const a = rendre(6);
    rendre(1);
    assert.deepEqual(rendre(6), a);

    // Le bouquet est bien là, et le programme s'affiche.
    assert.ok(scene.profondeur.filter((d) => d < 1e8).length > 4000, 'scène presque vide');
    const page = new Composition({ code: await readFile(chemin, 'utf8'), titre: 'Pour Zoé', debut: o.debutCode });
    const image = page.composer(scene, 300);
    let encre = 0;
    for (let i = 1176 * 1080 * 4; i < image.length; i += 4) if (image[i] > 120) encre++;
    assert.ok(encre > 5000, 'panneau de code vide');

    // Détourée, l'œuvre est opaque et le coin du cadre reste transparent.
    scene.vitrine = true;
    rendre(6);
    const decoupe = new Detourage('const a = 1;').composer(scene, new Uint8ClampedArray(1080 * 1176 * 4), false);
    assert.equal(decoupe[3], 0, 'fond opaque');
    assert.ok(decoupe.filter((x, i) => i % 4 === 3 && x === 255).length > 150000, 'œuvre absente du détourage');
  });
}
