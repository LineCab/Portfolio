# Portfolio — Line Cabaret

Portfolio de Line Cabaret, designer UI/UX. Site statique en HTML, CSS et JavaScript, sans dépendance ni étape de compilation : il suffit d'ouvrir `index.html` dans un navigateur.

## Organisation des fichiers

```
├── index.html              Accueil
├── projets.html            Projets
├── a-propos.html           À propos
└── assets/
    ├── css/
    │   ├── global.css      Commun aux trois pages : couleurs, police, en-tête, boutons, contact
    │   ├── accueil.css
    │   ├── projets.css
    │   └── a-propos.css
    ├── js/
    │   ├── menu.js         Menu burger (petits écrans), sur les trois pages
    │   ├── a-propos.js     Photos de la page À propos qui bougent avec la souris
    │   ├── accueil.js      Animation du projet MyIndygo au défilement
    │   └── projets.js      Liste des projets : cadre vidéo au survol, fenêtres « En savoir plus »
    ├── documents/          CV en PDF (boutons « Télécharger mon CV »)
    ├── fonts/
    │   └── archivo-latin.woff2
    ├── images/
    │   ├── accueil/
    │   ├── projets/
    │   └── a-propos/
    └── videos/             Vidéos des projets (page Projets)
```

Chaque page charge `global.css` puis sa propre feuille de style. Les couleurs et la marge latérale du site sont des variables définies en haut de `global.css` (`--accent`, `--encre`, `--creme`, `--marge`…) : changer `--accent` change le vert partout.

## Modifier le contenu

- **Textes et liens** : directement dans les fichiers HTML.
- **CV** : remplacer `assets/documents/CV_Line_Cabaret.pdf` en gardant le même nom.
- **Photos de la page À propos** : remplacer les fichiers dans `assets/images/a-propos/` en gardant le même nom, ou changer le `src` des balises `<img>`.
- **Vidéo d'un projet** (page Projets) : remplacer le fichier dans `assets/videos/` (MP4, format 16:9). Sur ordinateur, elle joue sans le son dans le cadre qui suit la souris au survol de la ligne ; sur petit écran, dans la ligne, quand elle est à l'écran.

## Publication

Les liens entre les pages sont relatifs : le dossier peut être publié tel quel, par exemple avec GitHub Pages (Settings → Pages → branche `main`, dossier `/ (root)`).
