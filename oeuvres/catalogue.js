// La liste des œuvres. Pour en ajouter une : un dossier, un fichier oeuvre.js, une entrée ici.
//   Les quatre premières de la liste sont aussi montrées sur l'accueil.
//   famille, occasions : complètent la phrase du catalogue, « Je cherche … pour … »
//   reprise : seconde à laquelle la boucle recommence (absente = l'œuvre repart de zéro)
//   lueur   : garde la fumée et les étincelles autour de l'œuvre, sur la page
//   fond, encre, geant : couleurs du fond, des textes et du prénom écrit derrière l'œuvre
//   (l'image du timbre se fabrique avec : npm run rendre -- mon-oeuvre --detoure 7)
export const OEUVRES = [
  {
    nom: 'coeur', titre: 'Cœur battant', reprise: 3, lueur: false, fond: '#ffc2d3', encre: '#4a0016', geant: '#d3002f',
    famille: 'un cœur', occasions: ['dire je t’aime', 'demander pardon'],
    phrase: 'Il se remplit, il s’éveille, puis chaque battement laisse échapper de petits cœurs.',
  },
  {
    nom: 'tulipes', titre: 'Bouquet de tulipes', reprise: 4, lueur: false, fond: '#ff86a8', encre: '#4a0016', geant: '#ffe9ef',
    famille: 'des fleurs', occasions: ['dire je t’aime', 'un anniversaire', 'dire merci'],
    phrase: 'Vingt-deux tulipes tombent une à une dans leur papier kraft. Le ruban se noue, les pétales s’envolent.',
  },
  {
    nom: 'lys-lumineux', titre: 'Lys lumineux', reprise: 4, lueur: true, fond: '#4a0016', encre: '#ffd3df', geant: '#d3002f',
    famille: 'des fleurs', occasions: ['dire je t’aime', 'demander pardon', 'dire merci'],
    phrase: 'Deux lys et un bouton s’ouvrent dans la nuit, bordés de lumière, au milieu d’une fumée rose.',
  },
  {
    nom: 'bouquet-lys', titre: 'Bouquet au papillon', lueur: true, fond: '#d3002f', encre: '#ffffff', geant: '#ffb3c7',
    famille: 'des fleurs', occasions: ['dire je t’aime', 'un anniversaire'],
    phrase: 'Un papillon bleu sème sa poussière. Là où elle retombe poussent le papier, les roses et les lys.',
  },
];
