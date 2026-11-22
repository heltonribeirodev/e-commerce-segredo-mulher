/* ==========================================================================
   SEGREDOS DE MULHER — sobre.js
   Ícones da página institucional.
   ========================================================================== */
(function () {
  'use strict';
  const S = window.SDM;
  if (!S) return;
  const { $$, icon } = S;
  $$('.step[data-icon]').forEach((el) => el.insertAdjacentHTML('beforeend', icon(el.dataset.icon, 'step__icon')));
  $$('.contact-card [data-icon]').forEach((el) => { el.outerHTML = icon(el.dataset.icon); });
  $$('[data-plus]').forEach((el) => { el.outerHTML = icon('plus'); });
  // Textos editáveis no painel (SITE_CONFIG.about)
  $$('[data-about]').forEach((el) => { el.innerHTML = S.paragraphs((S.CFG.about || {})[el.dataset.about] || ''); });
  // Fotos da "Nossa história" enviadas pelo painel (sem foto, ficam os desenhos de exemplo)
  const A = S.CFG.about || {};
  const put = (box, entry, alt, sizes, eager) => {
    const el = document.getElementById(box);
    if (el && S.imgSrc(entry)) el.innerHTML = S.imgTag(entry, { alt, w: 600, h: 800, sizes, eager });
  };
  put('aboutMain', A.photoMain, `Arara com peças da ${S.CFG.storeName}`, '(min-width: 900px) 380px, 70vw', true);
  put('aboutTag', A.photoTag, `Etiqueta personalizada da ${S.CFG.storeName}`, '180px', false);
})();
