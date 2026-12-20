/* ==========================================================================
   Page Projets
   - Liste des projets : à l'arrivée, les lignes montent l'une après l'autre.
   - Cadre vidéo (.apercu) : avec une souris, il s'ouvre quand on entre dans la
     liste et suit le pointeur avec un léger retard, à sa droite (à sa gauche
     près du bord). Il penche selon la vitesse horizontale, puis se redresse.
     Chaque ligne survolée affiche la vidéo de son projet, qui repart du début.
     Au clavier, le cadre se place à côté de la ligne qui a le focus.
   - Petit écran : la vidéo est dans la ligne et joue quand elle est à l'écran.
   - Mouvement réduit : pas d'inclinaison ni de retard, vidéos à l'arrêt.
   - Fenêtres « En savoir plus » : le bouton ouvre la fenêtre <dialog> qu'il
     désigne (aria-controls). Elle se ferme avec la croix, Échap ou un clic
     à l'extérieur.
   ========================================================================== */

// ---------- Liste des projets ----------

(function () {
  const liste = document.querySelector('.liste');
  const lignes = Array.from(document.querySelectorAll('.ligne'));
  const apercu = document.querySelector('.apercu');
  if (!liste || !lignes.length) return;

  const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)');
  const avecSouris = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 901px)');
  const borner = (v, min, max) => Math.min(max, Math.max(min, v));

  // ---------- Arrivée des lignes ----------

  if ('IntersectionObserver' in window && !mouvementReduit.matches) {
    liste.classList.add('liste--anime');
    const arrivee = new IntersectionObserver((entrees) => {
      if (!entrees.some((entree) => entree.isIntersecting)) return;
      liste.classList.add('est-entree');
      arrivee.disconnect();
    }, { rootMargin: '0px 0px -12% 0px' });
    arrivee.observe(liste.querySelector('.liste__lignes'));
  }

  // ---------- Cadre vidéo qui suit la souris ----------

  if (apercu) {
    const cadres = new Map(Array.from(apercu.querySelectorAll('.apercu__video')).map((cadre) => [cadre.dataset.projet, cadre]));
    const zone = liste.querySelector('.liste__lignes');

    let actif = null;          // projet affiché dans le cadre
    let visible = false;
    let boucle = null;
    let dernierInstant = 0;
    let dernierX = null;
    const position = { x: 0, y: 0, r: 0 };
    const cible = { x: 0, y: 0, r: 0 };

    // Le cadre se place à droite du pointeur, centré sur lui en hauteur, sans sortir de
    // l'écran. Près du bord droit, il passe à gauche du pointeur pour ne pas le cacher.
    function viser(x, y) {
      const largeur = apercu.offsetWidth;
      const hauteur = apercu.offsetHeight;
      const aDroite = x + 40 + largeur <= window.innerWidth - 24;
      cible.x = aDroite ? x + 40 : Math.max(24, x - 40 - largeur);
      cible.y = borner(y - hauteur / 2, 16, window.innerHeight - hauteur - 16);
      if (dernierX !== null && !mouvementReduit.matches) cible.r = borner((x - dernierX) * 0.6, -10, 10);
      dernierX = x;
    }

    function sauter() {
      position.x = cible.x;
      position.y = cible.y;
      position.r = 0;
      cible.r = 0;
      dessiner();
    }

    function dessiner() {
      apercu.style.transform = `translate3d(${position.x.toFixed(1)}px, ${position.y.toFixed(1)}px, 0) rotate(${position.r.toFixed(2)}deg)`;
    }

    // Interpolation indépendante de la fréquence d'affichage
    function animer(instant) {
      const dt = dernierInstant ? Math.min(64, instant - dernierInstant) : 16.7;
      dernierInstant = instant;
      const suivi = mouvementReduit.matches ? 1 : 1 - Math.pow(1 - 0.13, dt / 16.7);
      const bascule = 1 - Math.pow(1 - 0.09, dt / 16.7);
      position.x += (cible.x - position.x) * suivi;
      position.y += (cible.y - position.y) * suivi;
      cible.r *= Math.pow(0.88, dt / 16.7); // l'inclinaison retombe quand la souris ralentit
      position.r += (cible.r - position.r) * bascule;
      dessiner();

      const enMouvement = Math.abs(cible.x - position.x) > 0.3 || Math.abs(cible.y - position.y) > 0.3 || Math.abs(position.r) > 0.05;
      if (visible || enMouvement) {
        boucle = requestAnimationFrame(animer);
      } else {
        boucle = null;
        dernierInstant = 0;
      }
    }

    function lancerBoucle() {
      if (!boucle) boucle = requestAnimationFrame(animer);
    }

    function montrer(projet) {
      if (projet !== actif) {
        cadres.forEach((cadre, nom) => {
          const oui = nom === projet;
          const video = cadre.querySelector('video');
          cadre.classList.toggle('est-active', oui);
          if (oui) {
            video.currentTime = 0;
            if (!mouvementReduit.matches) video.play().catch(() => {});
          } else {
            // Pause une fois le fondu terminé
            setTimeout(() => { if (!cadre.classList.contains('est-active')) video.pause(); }, 400);
          }
        });
        actif = projet;
      }
      if (!visible) {
        visible = true;
        apercu.classList.add('est-visible');
      }
      lancerBoucle();
    }

    function cacher() {
      if (!visible) return;
      visible = false;
      dernierX = null;
      apercu.classList.remove('est-visible');
      const enCours = actif;
      setTimeout(() => {
        if (visible || actif !== enCours) return;
        cadres.forEach((cadre) => cadre.querySelector('video').pause());
      }, 500);
    }

    zone.addEventListener('pointermove', (evenement) => {
      if (evenement.pointerType !== 'mouse' || !avecSouris.matches) return;
      viser(evenement.clientX, evenement.clientY);
      lancerBoucle();
    });

    lignes.forEach((ligne) => {
      ligne.addEventListener('pointerenter', (evenement) => {
        if (evenement.pointerType !== 'mouse' || !avecSouris.matches) return;
        viser(evenement.clientX, evenement.clientY);
        if (!visible) sauter(); // à l'entrée, le cadre s'ouvre sous le pointeur au lieu de traverser l'écran
        montrer(ligne.dataset.projet);
      });

      // Clavier : le cadre se pose à droite de la colonne description
      const bouton = ligne.querySelector('.ligne__ouvrir');
      bouton.addEventListener('focus', () => {
        if (!avecSouris.matches || !bouton.matches(':focus-visible')) return;
        const r = ligne.getBoundingClientRect();
        dernierX = null;
        viser(r.left + r.width * 0.58, r.top + r.height / 2);
        if (!visible) sauter();
        montrer(ligne.dataset.projet);
      });
      bouton.addEventListener('blur', cacher);
      // La fenêtre s'ouvre par-dessus : on range le cadre
      bouton.addEventListener('click', cacher);
    });

    zone.addEventListener('pointerleave', (evenement) => {
      if (evenement.pointerType === 'mouse') cacher();
    });

    // En défilant à la molette, le pointeur ne bouge pas mais la ligne sous lui change :
    // le navigateur envoie pointerenter, et le cadre se recale sur la nouvelle position.
    window.addEventListener('scroll', () => { if (visible) lancerBoucle(); }, { passive: true });
  }

  // ---------- Petit écran : la vidéo de la ligne joue quand elle est à l'écran ----------

  const videosLignes = lignes.map((ligne) => ligne.querySelector('.ligne__video video')).filter(Boolean);
  if ('IntersectionObserver' in window && videosLignes.length) {
    const lecture = new IntersectionObserver((entrees) => {
      entrees.forEach((entree) => {
        const video = entree.target;
        const affichee = video.getClientRects().length > 0;
        if (affichee && entree.intersectionRatio >= 0.6 && !mouvementReduit.matches) video.play().catch(() => {});
        else video.pause();
      });
    }, { threshold: [0, 0.6, 1] });
    videosLignes.forEach((video) => lecture.observe(video));
  }
})();

// ---------- Fenêtres « En savoir plus » ----------

(function () {
  document.querySelectorAll('[aria-haspopup="dialog"][aria-controls]').forEach((bouton) => {
    const fenetre = document.getElementById(bouton.getAttribute('aria-controls'));
    if (!fenetre || typeof fenetre.showModal !== 'function') return;
    bouton.addEventListener('click', () => fenetre.showModal());
  });

  document.querySelectorAll('.fenetre').forEach((fenetre) => {
    const croix = fenetre.querySelector('.fenetre__fermer');
    if (croix) croix.addEventListener('click', () => fenetre.close());

    // Le contenu remplit la fenêtre : si la cible du clic est la fenêtre elle-même,
    // c'est le fond qui a été cliqué. Le clic doit aussi commencer sur le fond,
    // pour ne pas fermer la fenêtre après une sélection de texte qui déborde.
    let clicSurLeFond = false;
    fenetre.addEventListener('pointerdown', (evenement) => {
      clicSurLeFond = evenement.target === fenetre;
    });
    fenetre.addEventListener('click', (evenement) => {
      if (clicSurLeFond && evenement.target === fenetre) fenetre.close();
    });
  });
})();
