/* ==========================================================================
   Page À propos : les photos autour du titre bougent légèrement avec la souris.
   Chacune a son amplitude (data-profondeur, en px pour un écran de 1440 px) :
   elles partent à l'opposé du curseur, les plus grandes davantage, ce qui donne
   un effet de profondeur. Le mouvement suit la souris avec un léger retard.
   Seulement avec une souris, au-dessus de 600 px et sans « réduire les animations ».
   ========================================================================== */

(function () {
  const scene = document.querySelector('.presentation__scene');
  if (!scene) return;

  const photos = [...scene.querySelectorAll('.photo[data-profondeur]')].map((el) => ({
    el,
    profondeur: parseFloat(el.dataset.profondeur) || 0,
    x: 0,
    y: 0,
  }));
  if (!photos.length) return;

  const actif = window.matchMedia(
    '(hover: hover) and (pointer: fine) and (min-width: 601px) and (prefers-reduced-motion: no-preference)'
  );

  // Position du curseur dans la fenêtre, de -1 à 1 (0 = centre)
  let cibleX = 0;
  let cibleY = 0;
  let visible = true;
  let raf = 0;
  let avant = 0;

  function boucle(maintenant) {
    const dt = Math.min((maintenant - avant) / 1000, 0.1);
    avant = maintenant;
    // Lissage indépendant de la fréquence d'affichage
    const k = 1 - Math.exp(-dt * 5);
    const echelle = Math.min(1, window.innerWidth / 1440);
    let enMouvement = false;

    for (const p of photos) {
      const versX = -cibleX * p.profondeur * echelle;
      const versY = -cibleY * p.profondeur * echelle;
      p.x += (versX - p.x) * k;
      p.y += (versY - p.y) * k;
      if (Math.abs(versX - p.x) > 0.05 || Math.abs(versY - p.y) > 0.05) enMouvement = true;
      p.el.style.translate = `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`;
    }

    raf = enMouvement ? requestAnimationFrame(boucle) : 0;
  }

  function relancer() {
    if (raf || !visible || !actif.matches) return;
    avant = performance.now();
    raf = requestAnimationFrame(boucle);
  }

  window.addEventListener('pointermove', (e) => {
    if (!actif.matches || e.pointerType !== 'mouse') return;
    cibleX = (e.clientX / window.innerWidth) * 2 - 1;
    cibleY = (e.clientY / window.innerHeight) * 2 - 1;
    relancer();
  }, { passive: true });

  // La souris quitte la fenêtre : les photos reviennent doucement en place
  document.addEventListener('mouseout', (e) => {
    if (e.relatedTarget || !actif.matches) return;
    cibleX = 0;
    cibleY = 0;
    relancer();
  });

  // Rien n'est calculé quand les photos sont hors de l'écran
  new IntersectionObserver(([entree]) => {
    visible = entree.isIntersecting;
    if (visible) {
      relancer();
    } else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }).observe(scene);

  // Passage en mobile ou « réduire les animations » activé : photos à leur place
  actif.addEventListener('change', () => {
    if (actif.matches) return;
    cancelAnimationFrame(raf);
    raf = 0;
    cibleX = 0;
    cibleY = 0;
    for (const p of photos) {
      p.x = 0;
      p.y = 0;
      p.el.style.translate = '';
    }
  });
})();
