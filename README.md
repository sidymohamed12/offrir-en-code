# Offrir en code

Des cadeaux animés, entièrement écrits en code. Pas de photo, pas de modèle 3D, pas de vidéo source : chaque bouquet est calculé par un programme, puis dessiné avec les caractères de ce même programme.

| Cœur battant | Bouquet de tulipes | Lys lumineux | Bouquet au papillon |
|---|---|---|---|
| ![Cœur battant](apercus/coeur.jpg) | ![Tulipes](apercus/tulipes.jpg) | ![Lys lumineux](apercus/lys-lumineux.jpg) | ![Bouquet au papillon](apercus/bouquet-lys.jpg) |

## Voir et personnaliser

Il faut [Node.js](https://nodejs.org) 20 ou plus. Rien d'autre à installer.

```bash
npm run voir
```

Ouvrez ensuite http://localhost:4173, choisissez une œuvre sur l'accueil ou dans le catalogue, écrivez un prénom et cliquez sur « Offrir ». Vous pouvez envoyer un lien, qui montre une enveloppe à ouvrir, ou télécharger la vidéo. « Lire le code » montre le programme de chaque bouquet.

Le prénom et le message sont écrits dans le lien, après le `#` : ils ne sont envoyés à aucun serveur du site, mais toute personne qui a le lien peut les lire.

## Fabriquer un MP4 en ligne de commande

Cette voie demande aussi [ffmpeg](https://ffmpeg.org). Elle donne la meilleure qualité : 1080 × 1920, 30 images par seconde.

```bash
npm run rendre -- tulipes --titre "Pour Awa" --sortie awa.mp4
```

Pour une seule image, prise à la sixième seconde :

```bash
npm run rendre -- tulipes --image 6
```

## Comment ça marche

1. `oeuvres/<nom>/oeuvre.js` décrit des surfaces par des formules : un pétale, une feuille de papier, un ruban.
2. `moteur/nuage.js` couvre ces surfaces de points.
3. `moteur/scene.js` projette les points sur une grille de 180 × 147 cases, puis ajoute ombres et lueur.
4. `moteur/composition.js` remplit chaque case avec un caractère du programme, et affiche ce programme en train de s'écrire.
5. `peintre.js` calcule les images du site en arrière-plan. `page.js` anime l'accueil, `page-catalogue.js` le catalogue, et `commun.js` ce qu'ils partagent.

Le même instant donne toujours la même image, dans le navigateur comme en ligne de commande.

## Ajouter une œuvre

1. Créez `oeuvres/mon-oeuvre/oeuvre.js`. Il exporte par défaut `titre`, `signature`, `duree` (secondes), `frappe` (caractères par seconde), `debutCode` (première ligne affichée) et `dessiner(scene, t)`.
2. Ajoutez une entrée dans `oeuvres/catalogue.js`, avec sa phrase, ses couleurs, sa famille (« des fleurs », « un cœur »…) et ses occasions : elle apparaît dans le catalogue et dans ses filtres. Les quatre premières de la liste sont aussi sur l'accueil.
3. Fabriquez l'image de son timbre : `npm run rendre -- mon-oeuvre --detoure 7`.
4. Lancez `npm test`.

`dessiner` ne doit dépendre que de `t`. Pour le hasard, utilisez `hasard(graine)` et jamais `Math.random()`.

## Auteur

Créé par [sidymohamed12](https://github.com/sidymohamed12).

## Licence

Code sous licence [MIT](LICENSE). Polices sous licence SIL OFL 1.1 : [Gloock](polices/Gloock-OFL.txt), [Instrument Sans](polices/InstrumentSans-OFL.txt) et [JetBrains Mono](polices/JetBrainsMono-OFL.txt).
