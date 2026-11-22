/* ==========================================================================
   SEGREDOS DE MULHER — home.js
   Página inicial. Todo o conteúdo vem de SITE_CONFIG.home (config.js),
   editável pelo painel administrativo (admin.html).
   ========================================================================== */
(function () {
  'use strict';
  const S = window.SDM;
  if (!S) return;
  const { $, $$, icon, esc, rich, CFG } = S;
  const H = CFG.home || {};

  const WA_ICON = icon('whatsapp');
  const STAR = '<svg class="hero__star" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4Q56 44 96 50 56 56 50 96 44 56 4 50 44 44 50 4Z" fill="none" stroke="currentColor" stroke-width="1"/></svg>';

  /* ---------- Hero (slides) ---------- */
  const slidesBox = $('#heroSlides');
  const slidesData = (H.hero || []).filter((s) => s && (s.title || s.image));
  if (slidesBox) {
    slidesBox.innerHTML = slidesData.map((s, i) => {
      const Tag = i === 0 ? 'h1' : 'p';
      const mini = s.productId && S.getProduct(s.productId) ? `<a class="hero__mini" href="#" data-product="${esc(s.productId)}" data-color="${esc(s.productColor || '')}"></a>` : '';
      return `<div class="hero__slide${i === 0 ? ' is-active' : ''}" role="group" aria-roledescription="slide" aria-label="${i + 1} de ${slidesData.length}">
        <div class="hero__media">
          <div class="hero__frame">${S.imgSrc(s.image) ? S.imgTag(s.image, { alt: `Foto da coleção ${CFG.storeName}: ${String(s.title || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim()}`, w: 1200, h: 1500, sizes: '(min-width: 768px) 50vw, 100vw', eager: i === 0 }) : ''}</div>
          ${mini}
        </div>
        <div class="hero__content cascade">
          ${s.eyebrow ? `<p class="eyebrow eyebrow--line hero__eyebrow">${esc(s.eyebrow)}</p>` : ''}
          <${Tag} class="hero__title serif">${rich(s.title)}</${Tag}>
          ${s.subtitle ? `<p class="hero__sub">${esc(s.subtitle)}</p>` : ''}
          <div class="hero__ctas">
            ${s.buttonText ? `<a class="btn" href="${esc(s.buttonLink || 'catalogo')}">${esc(s.buttonText)}</a>` : ''}
            <a class="btn btn--outline" href="${S.waHref(CFG.whatsappDefaultMessage)}" target="_blank" rel="noopener">${WA_ICON}<span><span class="cta-long">Falar no </span>WhatsApp</span></a>
          </div>
        </div>
        ${STAR}
      </div>`;
    }).join('');
    $('#heroDots').innerHTML = slidesData.length > 1 ? slidesData.map((_, i) => `<button class="hero__dot" type="button" aria-label="Slide ${i + 1}"${i === 0 ? ' aria-current="true"' : ''}></button>`).join('') : '';
    if (slidesData.length < 2) $('.hero__arrows') && ($('.hero__arrows').hidden = true);
  }

  /* ---------- Mini card de produto no hero ---------- */
  $$('.hero__mini[data-product]').forEach((a) => {
    const p = S.getProduct(a.dataset.product);
    if (!p) { a.remove(); return; }
    const color = a.dataset.color || p.colors?.[0]?.name || '';
    a.href = S.productUrl(p.id, color && color !== p.colors?.[0]?.name ? color : '');
    a.setAttribute('aria-label', `${p.name}, ${S.fmt(p.price)}`);
    a.innerHTML = `${S.imgTag(S.imagesFor(p, color)[0], { alt: '', w: 300, h: 400, sizes: '160px' })}
      <span class="hero__mini-name">${esc(p.name)}</span>${S.priceHTML(p, 'hero__mini-price')}
      <span class="hero__mini-cta">Ver peça ${icon('arrowRight')}</span>`;
  });

  /* ---------- Categorias ---------- */
  const cats = $('#homeCats');
  if (cats) {
    // Categoria sem foto: usa a 1ª foto de uma peça dela (ou um ícone neutro)
    const catImage = (c) => {
      if (c.image) return c.image;
      const p = PRODUCTS.find((x) => x.category === c.key);
      const img = p && (S.imagesFor(p) || [])[0];
      return (img && (img.src || img)) || 'assets/img/categories/generica.svg';
    };
    cats.innerHTML = CATEGORIES.map((c) => `
      <li data-reveal><a class="cat" href="${c.key === 'sale' ? 'catalogo?sale=1' : 'catalogo/' + c.key}">
        <span class="cat__img"><img src="${esc(catImage(c))}" alt="" width="300" height="300" loading="lazy" decoding="async"></span>
        <span class="cat__label">${esc(c.label)}</span>
      </a></li>`).join('');
  }

  /* ---------- Vitrines de produtos ---------- */
  const byDate = (a, b) => String(b.createdAt).localeCompare(String(a.createdAt));
  const available = (p) => !S.isSoldOut(p);
  const news = PRODUCTS.filter((p) => p.badge === 'new' && available(p)).sort(byDate);
  // Completa com as peças mais recentes se houver poucas marcadas como "Novo"
  const newList = news.length >= 4 ? news : [...news, ...PRODUCTS.filter((p) => !news.includes(p) && available(p)).sort(byDate)].slice(0, 8);
  // Novidades: grade fixa com as 4 mais recentes
  S.renderCards($('#homeNew'), newList.slice(0, 4));
  // Mais vendidos: grade fixa com 4 peças
  S.renderCards($('#homeBest'), PRODUCTS.filter((p) => p.bestseller && available(p)).slice(0, 4));

  /* ---------- Banner duplo ---------- */
  const banners = $('#homeBanners');
  if (banners) {
    banners.innerHTML = (H.banners || []).slice(0, 2).map((b, i) => `
      <a class="duo__card duo__card--${i === 0 ? 'dark' : 'rose'}" href="${esc(b.link || 'catalogo')}" data-reveal${i ? ' style="--d:.1s"' : ''}>
        ${S.imgSrc(b.image) ? S.imgTag(b.image, { cls: 'duo__img', w: 600, h: 800, sizes: '(min-width: 768px) 30vw, 50vw' }) : ''}
        <span class="duo__frame" aria-hidden="true"></span>
        ${b.eyebrow ? `<span class="eyebrow duo__eyebrow"${i ? ' style="color:var(--text)"' : ''}>${esc(b.eyebrow)}</span>` : ''}
        <span class="duo__title serif">${rich(b.title)}</span>
        ${b.buttonText ? `<span class="btn ${i === 0 ? 'btn--light ' : ''}btn--sm duo__cta">${esc(b.buttonText)}</span>` : ''}
      </a>`).join('');
  }

  /* ---------- Faixa de frases ---------- */
  const mq = $('#marquee');
  if (mq) {
    const phrases = (H.marquee || []).filter(Boolean);
    if (phrases.length) {
      const item = `<span class="marquee__item">${phrases.map((t) => `<span>${esc(S.tpl(t))}</span>${icon('sparkle', 'sparkle')}`).join('')}</span>`;
      mq.innerHTML = item.repeat(4); // repetido para o loop infinito sem emenda
    } else mq.closest('.marquee').hidden = true;
  }

  /* ---------- Instagram (imagens locais, link para o perfil) ---------- */
  const ig = $('#homeInsta');
  if (ig) {
    const url = CFG.instagramUrl || '#';
    const igIcon = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.6"><rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="12" r="3"/></svg>')}")`;
    ig.style.setProperty('--ig-icon', igIcon);
    const imgs = (H.instagram || []).filter(Boolean).slice(0, 3);
    ig.innerHTML = imgs.map((src, n) => `
      <a href="${esc(url)}" target="_blank" rel="noopener" data-reveal aria-label="Ver post ${n + 1} no Instagram (abre em nova aba)">
        <img src="${esc(src)}" alt="" width="300" height="300" loading="lazy" decoding="async">
      </a>`).join('');
    if (!imgs.length) ig.closest('section').hidden = true;
  }

  /* ---------- Lista VIP ---------- */
  // Com link de grupo/canal do WhatsApp, o botão leva direto para ele;
  // sem link, abre conversa com a loja (mensagem whatsappVipMessage).
  if (H.vipLink && /^https:\/\//.test(H.vipLink)) $$('[data-wa="vip"]').forEach((a) => { a.href = H.vipLink; });
  $$('[data-home]').forEach((el) => {
    const v = H[el.dataset.home];
    if (!v) return;
    if (el.dataset.home === 'vipTitle') el.innerHTML = rich(v); else el.textContent = S.tpl(v);
  });

  /* ---------- Diferenciais ---------- */
  const perks = $('#homePerks');
  if (perks) {
    perks.innerHTML = (H.perks || []).filter((p) => p && p.title).map((p) =>
      `<li class="perk">${icon(p.icon || 'sparkle')}<div><strong>${esc(p.title)}</strong>${p.text ? `<span>${esc(p.text)}</span>` : ''}</div></li>`).join('');
  }

  /* ---------- Ícones declarados no HTML (data-icon) ---------- */
  $$('.step[data-icon]').forEach((el) => el.insertAdjacentHTML('beforeend', icon(el.dataset.icon, 'step__icon')));
  $$('[data-rail-prev]').forEach((b) => { b.innerHTML = icon('arrowLeft'); });
  $$('[data-rail-next]').forEach((b) => { b.innerHTML = icon('arrowRight'); });
  S.observeReveal(document);
  S.initRails(document);

  /* ---------- Carrossel do hero ---------- */
  const hero = $('#hero');
  if (!hero || !slidesData.length) { hero && (hero.hidden = !slidesData.length); return; }
  const slides = $$('.hero__slide', hero);
  const dots = $$('.hero__dot', hero);
  const pauseBtn = $('#heroPause');
  $('#heroPrev').innerHTML = icon('arrowLeft', 'icon--sm');
  $('#heroNext').innerHTML = icon('arrowRight', 'icon--sm');
  let current = 0;
  let userPaused = S.reducedMotion(); // sem autoplay para quem prefere menos movimento
  let hoverPaused = false;
  let timer = null;

  function show(i, focus) {
    current = (i + slides.length) % slides.length;
    slides.forEach((s, k) => {
      const on = k === current;
      s.classList.toggle('is-active', on);
      s.toggleAttribute('inert', !on);
      s.setAttribute('aria-hidden', String(!on));
    });
    dots.forEach((d, k) => (k === current ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
    if (focus) $('a', slides[current])?.focus({ preventScroll: true });
    restart();
  }
  function restart() {
    clearInterval(timer);
    if (!userPaused && !hoverPaused && slides.length > 1) timer = setInterval(() => !document.hidden && show(current + 1), 6500);
  }
  function renderPause() {
    pauseBtn.innerHTML = icon(userPaused ? 'play' : 'pause', 'icon--sm');
    pauseBtn.setAttribute('aria-label', userPaused ? 'Retomar troca automática' : 'Pausar troca automática');
  }
  pauseBtn.addEventListener('click', () => { userPaused = !userPaused; renderPause(); restart(); });
  $('#heroPrev').addEventListener('click', () => show(current - 1));
  $('#heroNext').addEventListener('click', () => show(current + 1));
  dots.forEach((d, k) => d.addEventListener('click', () => show(k)));
  hero.addEventListener('mouseenter', () => { hoverPaused = true; restart(); });
  hero.addEventListener('mouseleave', () => { hoverPaused = false; restart(); });
  hero.addEventListener('focusin', () => { hoverPaused = true; restart(); });
  hero.addEventListener('focusout', (e) => { if (!hero.contains(e.relatedTarget)) { hoverPaused = false; restart(); } });
  hero.addEventListener('keydown', (e) => {
    if (e.target.closest('.hero__controls') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) show(current + (e.key === 'ArrowRight' ? 1 : -1));
  });

  // Swipe no celular
  let x0 = null, y0 = null;
  hero.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  hero.addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) show(current + (dx < 0 ? 1 : -1));
    x0 = null;
  }, { passive: true });

  renderPause();
  show(0);

  // Parallax suave na imagem do hero
  if (!S.reducedMotion()) {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < hero.offsetHeight + 200) {
          const img = $('.hero__slide.is-active .hero__frame img', hero);
          if (img) img.style.transform = `translate3d(0, ${Math.min(y * -0.08, 0)}px, 0)`;
        }
        ticking = false;
      });
    }, { passive: true });
  }
})();
