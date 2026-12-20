/* ==========================================================================
   Page Accueil
   - Animation d'arrivée : retirée à la fin, au premier clic ou à une touche.
   - Projet MyIndygo : sur ordinateur, le téléphone reste collé pendant que les
     étapes défilent ; sur petit écran, chaque étape a son téléphone à droite du texte.
     L'étape la plus proche du centre de l'écran devient active et affiche
     son écran, sans calque sélectionné.
   - Calques (étapes 2 et 3) : survoler un calque du panneau ou une zone du
     téléphone sélectionne ce calque le temps du survol (au toucher : un appui
     sélectionne, un second désélectionne) : cadre bleu sur l'écran, ligne
     surlignée et description dépliée. Les zones sont des <span class="zone"> placées en
     % de l'écran (--x, --y, --l, --h), recopiées sur le cadre de sélection.
   - Étape 1 : le mode sombre dépasse derrière le mode clair ; au survol, les deux
     téléphones s'écartent.
   - Étape 3 : le scan du QR code tourne en boucle, avec 4 s d'arrêt sur la pop-up.
   - Plateforme web : après le téléphone, le capot de l'ordinateur s'ouvre à l'arrivée du bloc.
   ========================================================================== */

// ---------- Animation d'arrivée ----------

(function () {
  const intro = document.querySelector('.intro');
  if (!intro) return;
  const racine = document.documentElement;
  const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (racine.classList.contains('sans-intro') || mouvementReduit) {
    intro.remove();
    return;
  }
  function fermer(avant) {
    // Fermée en avance : le haut de page s'affiche tout de suite
    if (avant) racine.classList.remove('avec-intro');
    intro.remove();
    document.removeEventListener('keydown', passer);
  }
  function passer() { fermer(true); }
  intro.addEventListener('animationend', (evenement) => {
    if (evenement.target === intro) fermer(false);
  });
  intro.addEventListener('click', passer);
  document.addEventListener('keydown', passer);
})();

// ---------- Projet MyIndygo ----------
// Les téléphones sont à deux endroits : la scène collée (.vitrine__scene, sur
// ordinateur) et un téléphone par étape (.vitrine__visuel, sur petit écran).
// Une seule des deux versions est affichée ; tout ce qui suit s'applique aux deux.

(function () {
  const vitrine = document.querySelector('.vitrine');
  if (!vitrine) return;

  const scene = vitrine.querySelector('.vitrine__scene');
  const etapes = Array.from(vitrine.querySelectorAll('.vitrine__etape'));
  const ecrans = Array.from(scene.querySelectorAll('.telephone--avant .ecran')); // écrans de la scène collée
  const scans = Array.from(vitrine.querySelectorAll('.ecran--scan'));
  const zones = Array.from(vitrine.querySelectorAll('.zone'));
  const cadres = Array.from(vitrine.querySelectorAll('.selection'));
  const surfaces = [scene, ...vitrine.querySelectorAll('.vitrine__visuel')];
  const boutons = Array.from(vitrine.querySelectorAll('.calque__bouton'));
  const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Durées du scan, accordées avec les transitions de accueil.css
  const DUREE_APPROCHE = 3300; // la pop-up a fini de monter
  const PAUSE_FIN = 4000;      // temps passé sur la pop-up avant de reboucler
  const DUREE_RETOUR = 2000;   // la pop-up redescend et la caméra recule

  let actif = -1;           // étape affichée
  let dernierCalcul = -1;   // étape au centre de l'écran au dernier défilement
  let choisi = null;        // calque sélectionné (aucun par défaut)
  let survol = false;       // souris sur un téléphone
  let deploye = false;      // éventail ouvert au toucher (étape 1)
  let typePointeur = 'mouse';
  let minuteur = null;
  let phase = 'arret';      // scan : arret, approche, pause, tenu, retour, fin

  document.addEventListener('pointerdown', (evenement) => { typePointeur = evenement.pointerType; }, true);

  // Étape d'un élément (-1 pour la scène collée)
  const etapeDe = (el) => etapes.indexOf(el.closest('.vitrine__etape'));

  // ---------- Sélection d'un calque ----------

  function choisir(nom) {
    if (nom === choisi) return;
    choisi = nom;

    boutons.forEach((bouton) => {
      const oui = bouton.dataset.calque === nom;
      bouton.setAttribute('aria-expanded', String(oui));
      bouton.closest('.calque').classList.toggle('est-choisi', oui);
    });

    // Cadre bleu sur la zone, dans chaque téléphone qui la contient
    cadres.forEach((cadre) => cadre.classList.remove('est-visible'));
    zones.filter((zone) => zone.dataset.calque === nom).forEach((zone) => {
      const cadre = zone.closest('.telephone').querySelector('.selection');
      ['--x', '--y', '--l', '--h'].forEach((p) => cadre.style.setProperty(p, zone.style.getPropertyValue(p)));
      cadre.querySelector('.selection__taille').textContent = zone.dataset.taille;
      cadre.classList.add('est-visible');
    });

    // La pop-up reste affichée tant que son calque est sélectionné
    if (nom === 'feuille') tenirScan();
    else if (phase === 'tenu') reprendreScan();
  }

  // Étape 1 : les téléphones s'écartent au survol (ou au toucher) pour montrer le mode sombre
  function majEventail() {
    vitrine.classList.toggle('est-deploye', actif === 0 && (survol || deploye));
  }

  // ---------- Scan du QR code, en boucle ----------
  // approche (la caméra s'avance, la pop-up monte) → pause de 4 s → retour
  // (la pop-up redescend, la caméra recule) → nouvelle approche…

  function etatScan(retirer, ajouter) {
    scans.forEach((scan) => {
      scan.classList.remove(...retirer);
      scan.classList.add(...ajouter);
    });
  }

  function attendre(duree, suite) {
    clearTimeout(minuteur);
    minuteur = setTimeout(suite, duree);
  }

  function lancerScan() {
    clearTimeout(minuteur);
    etatScan(['est-en-cours', 'est-fini', 'est-retour'], []);
    if (mouvementReduit) {
      etatScan([], ['est-en-cours', 'est-fini']);
      phase = 'fin';
      return;
    }
    scans.forEach((scan) => void scan.offsetWidth); // repart de l'état initial
    etatScan([], ['est-en-cours']);
    phase = 'approche';
    attendre(DUREE_APPROCHE, () => {
      etatScan([], ['est-fini']);
      phase = 'pause';
      attendre(PAUSE_FIN, repartir);
    });
  }

  function repartir() {
    etatScan(['est-en-cours', 'est-fini'], ['est-retour']);
    phase = 'retour';
    attendre(DUREE_RETOUR, lancerScan);
  }

  // Calque « Sheet Inspector » choisi : on saute à la pop-up et on s'y arrête
  function tenirScan() {
    if (actif !== 2) return;
    clearTimeout(minuteur);
    etatScan(['est-retour'], ['est-en-cours', 'est-fini']);
    if (phase !== 'fin') phase = 'tenu';
  }

  function reprendreScan() {
    phase = 'pause';
    attendre(PAUSE_FIN / 2, repartir);
  }

  function arreterScan() {
    clearTimeout(minuteur);
    etatScan(['est-en-cours', 'est-fini', 'est-retour'], []);
    phase = 'arret';
  }

  // ---------- Étapes ----------

  function activer(k) {
    if (k === actif) return;
    actif = k;
    deploye = false;
    choisir(null);
    vitrine.dataset.etape = String(k);
    etapes.forEach((etape, i) => etape.classList.toggle('est-active', i === k));
    ecrans.forEach((ecran, i) => ecran.classList.toggle('est-visible', i === k));
    if (k === 2) lancerScan(); else arreterScan();
    majEventail();
  }

  // Une zone ne répond que si son écran est affiché, dans l'étape en cours
  // (la pop-up, seulement quand elle est montée)
  function zoneActive(zone) {
    const ecran = zone.closest('.ecran');
    if (!ecran.classList.contains('est-visible')) return false;
    const k = etapeDe(zone);
    if (k >= 0 && k !== actif) return false;
    return !zone.classList.contains('zone--feuille') || zone.closest('.ecran--scan').classList.contains('est-fini');
  }

  function zoneSous(cible) {
    const zone = cible.closest('.zone');
    return zone && zoneActive(zone) ? zone.dataset.calque : null;
  }

  // ---------- Souris et toucher sur les téléphones ----------

  surfaces.forEach((surface) => {
    // Sur petit écran, toucher le téléphone d'une étape la rend active
    const k = etapeDe(surface);
    const prendreEtape = () => { if (k >= 0 && k !== actif) activer(k); };

    surface.addEventListener('pointerover', (evenement) => {
      if (evenement.pointerType === 'touch') return;
      prendreEtape();
      choisir(zoneSous(evenement.target));
    });

    surface.addEventListener('pointerenter', (evenement) => {
      if (evenement.pointerType === 'touch') return;
      prendreEtape();
      survol = true;
      majEventail();
    });

    surface.addEventListener('pointerleave', (evenement) => {
      if (evenement.pointerType === 'touch') return;
      survol = false;
      majEventail();
      choisir(null);
    });

    // Au toucher : étape 1, l'éventail s'ouvre ou se referme ;
    // ailleurs, un appui sélectionne, un second appui désélectionne
    surface.addEventListener('pointerup', (evenement) => {
      if (evenement.pointerType !== 'touch') return;
      prendreEtape();
      if (actif === 0) return;
      const nom = zoneSous(evenement.target);
      choisir(nom === choisi ? null : nom);
    });

    surface.addEventListener('click', () => {
      if (typePointeur !== 'touch' || actif !== 0) return;
      deploye = !deploye;
      majEventail();
    });
  });

  // ---------- Panneaux de calques ----------

  boutons.forEach((bouton) => {
    const etape = etapeDe(bouton);
    const nom = bouton.dataset.calque;
    const auClavier = () => bouton === document.activeElement && bouton.matches(':focus-visible');

    // Survol, seulement dans l'étape en cours (les autres sont estompées)
    bouton.addEventListener('pointerenter', (evenement) => {
      if (evenement.pointerType !== 'touch' && etape === actif) choisir(nom);
    });
    bouton.addEventListener('pointerleave', (evenement) => {
      if (evenement.pointerType !== 'touch' && choisi === nom && !auClavier()) choisir(null);
    });

    // Clavier : le calque est sélectionné tant qu'il a le focus
    bouton.addEventListener('focus', () => {
      if (!auClavier()) return;
      if (etape !== actif) activer(etape);
      choisir(nom);
    });
    bouton.addEventListener('blur', () => {
      if (choisi === nom) choisir(null);
    });

    // Toucher : un appui sélectionne, un second désélectionne
    bouton.addEventListener('click', () => {
      if (etape !== actif) activer(etape);
      if (typePointeur === 'touch') choisir(choisi === nom ? null : nom);
      else choisir(nom);
    });
  });

  // ---------- Suivi du défilement ----------
  // L'étape active est celle dont le milieu est le plus proche du milieu de l'écran

  let image = null;

  function hauteurEntete() {
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hauteur-entete')) || 0;
  }

  function calculerEtape() {
    image = null;
    const repere = (hauteurEntete() + (window.innerHeight || 800)) / 2;
    let k = 0;
    let ecart = Infinity;
    etapes.forEach((etape, i) => {
      const r = etape.getBoundingClientRect();
      const d = Math.abs((r.top + r.bottom) / 2 - repere);
      if (d < ecart) { ecart = d; k = i; }
    });
    if (k !== dernierCalcul) {
      dernierCalcul = k;
      activer(k);
    }
  }

  function demanderCalcul() {
    if (!image) image = requestAnimationFrame(calculerEtape);
  }

  // ---------- Centrage des textes (ordinateur) ----------
  // Chaque étape fait la hauteur de l'écran sous l'en-tête, comme la scène du
  // téléphone : on centre son contenu, mesuré calques repliés, avec une marge
  // haute fixe. Une description qui se déplie agrandit alors le panneau vers le
  // bas sans faire bouger le texte (ce que ferait un centrage en CSS).
  function centrerEtapes() {
    const bureau = window.innerWidth > 900;
    const disponible = window.innerHeight - hauteurEntete();
    etapes.forEach((etape) => {
      if (!bureau) {
        etape.style.paddingTop = '';
        return;
      }
      const texte = etape.querySelector('.vitrine__texte');
      const fin = etape.querySelector('.calques') || texte;
      let hauteur = fin.getBoundingClientRect().bottom - texte.getBoundingClientRect().top;
      etape.querySelectorAll('.calque.est-choisi .calque__detail').forEach((detail) => {
        hauteur -= detail.getBoundingClientRect().height;
      });
      etape.style.paddingTop = Math.max(48, (disponible - hauteur) / 2) + 'px';
    });
  }

  window.addEventListener('scroll', demanderCalcul, { passive: true });
  window.addEventListener('resize', () => {
    centrerEtapes();
    demanderCalcul();
  });
  centrerEtapes();
  if (document.fonts) document.fonts.ready.then(centrerEtapes);
  calculerEtape();
})();

// ---------- Plateforme web : ouverture de l'ordinateur ----------
// Le capot est refermé au chargement, puis s'ouvre une fois quand le bloc
// arrive à l'écran : l'ordinateur monte, le capot pivote sur sa charnière
// (l'image de l'écran est reprojetée par une homographie pour chaque angle),
// puis l'écran s'allume. Sans JavaScript ou en mouvement réduit, il reste ouvert.

(function () {
  const bloc = document.querySelector('.plateforme');
  const ordi = bloc && bloc.querySelector('.ordinateur');
  if (!ordi || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const dos = ordi.querySelector('.ordinateur__dos');
  const capot = ordi.querySelector('.ordinateur__capot');
  const eteint = ordi.querySelector('.ordinateur__ecran-eteint');
  const images = Array.from(ordi.querySelectorAll('img'));

  // Charnière : projection du capot (P) et inverse de sa position ouverte (GI),
  // en pixels de l'image de 1742 px. À l'angle d'ouverture, l'homographie vaut l'identité.
  const LID_P = [[3.09242617, 2.29050448, 0.282165858, 183.652585], [-1.3455345, 1.59895099, 3.12790417, 1267.23039], [0.000237886726, -0.000188901624, 0.000249738624, 1]];
  const LID_GI = [[0.290626613, -0.0691902064, 34.3056039], [-0.151892775, -0.281167901, 384.200011], [-0.0000996934607, -0.000040104925, 1.06913114]];
  const LID_OUVERT = 102.921;  // angle du capot sur l'image
  const LID_TRANCHE = 46.475;  // en dessous, on voit le dos du capot
  const DUREE = 2000;

  const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function capotA(angle) {
    const c = Math.cos(angle * Math.PI / 180), s = Math.sin(angle * Math.PI / 180);
    const G = [0, 1, 2].map((r) => [LID_P[r][0], c * LID_P[r][1] - s * LID_P[r][2], LID_P[r][3]]);
    const H = [0, 1, 2].map((r) => [0, 1, 2].map((k) => G[r][0] * LID_GI[0][k] + G[r][1] * LID_GI[1][k] + G[r][2] * LID_GI[2][k]));
    const hk = H[2][2], sL = ordi.offsetWidth / 1742;
    return 'matrix3d(' + [H[0][0] / hk, H[1][0] / hk, 0, H[2][0] / hk / sL, H[0][1] / hk, H[1][1] / hk, 0, H[2][1] / hk / sL, 0, 0, 1, 0, H[0][2] / hk * sL, H[1][2] / hk * sL, 0, 1].map((v) => (+v).toPrecision(9)).join(', ') + ')';
  }

  let p = 0; // avancement de 0 (fermé, caché) à 1 (ouvert)

  function rendre() {
    if (p >= 1) {
      // Ouvert : l'image retrouve sa position d'origine, parfaitement nette
      ordi.style.opacity = dos.style.opacity = eteint.style.opacity = capot.style.opacity = '';
      ordi.style.transform = dos.style.transform = capot.style.transform = '';
      return;
    }
    const entree = ease(clamp(p / 0.45, 0, 1));
    ordi.style.opacity = clamp(p / 0.25, 0, 1).toFixed(3);
    ordi.style.transform = 'translateY(' + ((1 - entree) * 12).toFixed(2) + '%) rotate(' + ((1 - entree) * -5).toFixed(2) + 'deg) scale(' + (0.94 + 0.06 * entree).toFixed(3) + ')';
    const angle = LID_OUVERT * ease(clamp((p - 0.3) / 0.5, 0, 1));
    const t = capotA(angle);
    dos.style.transform = capot.style.transform = t;
    const face = angle > LID_TRANCHE;
    capot.style.opacity = face ? '1' : '0';
    dos.style.opacity = face ? '0' : '1';
    eteint.style.opacity = (1 - clamp((p - 0.8) / 0.2, 0, 1)).toFixed(3);
  }

  function ouvrir() {
    bloc.classList.remove('est-en-attente');
    const debut = performance.now();
    const pas = (maintenant) => {
      p = clamp((maintenant - debut) / DUREE, 0, 1);
      rendre();
      if (p < 1) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  }

  // État de départ : capot fermé, ordinateur et texte cachés
  bloc.classList.add('est-en-attente');
  rendre();
  window.addEventListener('resize', () => { if (p === 0) rendre(); });

  const observateur = new IntersectionObserver((entrees) => {
    if (!entrees.some((e) => e.isIntersecting)) return;
    observateur.disconnect();
    // On attend que les deux images soient prêtes pour ne pas ouvrir un capot vide
    Promise.all(images.map((img) => (img.decode ? img.decode().catch(() => {}) : null))).then(ouvrir);
  }, { threshold: 0.35 });
  observateur.observe(bloc);
})();
