/* ==========================================================================
   SEGREDOS DE MULHER — linkbio.js
   Página "Link na bio" (/links). Script autônomo: NÃO depende do main.js.
   - Lê tudo do SITE_CONFIG (config.js, gerado pelo painel). Nada é digitado duas vezes:
     número do WhatsApp, link do grupo VIP, Instagram etc. vêm das outras abas.
   - window.LinkBio.defaults(cfg) → valores padrão (o painel também usa)
   - window.LinkBio.render(root, cfg, products, opts) → monta a página (a prévia do painel usa a mesma função)
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- Utilitários ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /** *palavra* → destaque cursivo rosa (mesmo padrão dos títulos do site). O texto é escapado antes. */
  const rich = (t) => esc(t).replace(/\*([^*]+)\*/g, '<em>$1</em>');
  const tpl = (s, cfg) => String(s ?? '').replace(/\{loja\}/g, cfg.storeName || '');
  const digits = (s) => String(s || '').replace(/\D/g, '');
  const waHref = (cfg, text) => `https://wa.me/${digits(cfg.whatsappNumber)}?text=${encodeURIComponent(tpl(text, cfg))}`;
  const imgSrc = (e) => (typeof e === 'string' ? e : e && e.src) || '';
  const fmt = (n) => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const short = (t, n) => { t = String(t || '').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; };
  const isExternal = (h) => /^(https?:|mailto:|tel:)/i.test(h);

  /* ---------- Ícones (mesmos traços do site) ---------- */
  const PATHS = {
    whatsapp: '<path d="m3 21 1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>',
    instagram: '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="12" r="3"/><path d="M16.5 7.5v.01"/>',
    tiktok: '<path d="M21 7.917v4.034a9.948 9.948 0 0 1-5-1.951v4.5a6.5 6.5 0 1 1-8-6.326v4.326a2.5 2.5 0 1 0 4 2V3h4.083A6.005 6.005 0 0 0 21 7.917z"/>',
    mail: '<path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/><path d="m3 7 9 6 9-6"/>',
    pin: '<path d="M9 11a3 3 0 1 0 6 0 3 3 0 0 0-6 0"/><path d="M17.657 16.657 13.414 20.9a2 2 0 0 1-2.827 0l-4.244-4.243a8 8 0 1 1 11.314 0z"/>',
    clock: '<path d="M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0"/><path d="M12 7v5l3 3"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    star: '<path d="m12 17.75-6.172 3.245 1.179-6.873-5-4.867 6.9-1L12 2l3.086 6.253 6.9 1-5 4.867 1.179 6.873z"/>',
    sparkle: '<path d="M12 2Q13.6 10.4 22 12 13.6 13.6 12 22 10.4 13.6 2 12 10.4 10.4 12 2Z"/>',
    bag: '<path d="M6.331 8h11.339a2 2 0 0 1 1.977 2.304l-1.255 8.152A3 3 0 0 1 15.426 21H8.574a3 3 0 0 1-2.965-2.544l-1.255-8.152A2 2 0 0 1 6.331 8z"/><path d="M9 11V6a3 3 0 0 1 6 0v5"/>',
    truck: '<path d="M5 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0M15 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0"/><path d="M5 17H3V6a1 1 0 0 1 1-1h9v12m-4 0h6m4 0h2v-6h-8m0-5h5l3 5"/>',
    gem: '<path d="M6 5h12l3 5-9 9.5L3 10z"/><path d="M10 12 8 8.5 6 10M3 10h18"/>',
    refresh: '<path d="M20 11A8.1 8.1 0 0 0 4.5 9M4 5v4h4M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/>',
    heart: '<path d="M19.5 12.572 12 20l-7.5-7.428A5 5 0 1 1 12 6.006a5 5 0 1 1 7.5 6.572"/>',
    link: '<path d="m9 15 6-6M11 6l.463-.536a5 5 0 0 1 7.071 7.072L18 13M13 18l-.397.534a5.068 5.068 0 0 1-7.127 0 4.972 4.972 0 0 1 0-7.071L6 11"/>',
    ruler: '<path d="M5 4h14a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-7a1 1 0 0 0-1 1v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1M4 8h2M4 12h3M4 16h2M8 4v2M12 4v3M16 4v2"/>'
  };
  const FILLED = { sparkle: 1, star: 0 };
  const icon = (n, cls = '') => `<svg class="lb-icon ${cls}" viewBox="0 0 24 24" aria-hidden="true"${FILLED[n] ? ' fill="currentColor" stroke="none"' : ''}>${PATHS[n] || PATHS.link}</svg>`;
  const PERK_ICON = { whatsapp: 'whatsapp', gem: 'gem', refresh: 'refresh', truck: 'truck', heart: 'heart', star: 'star', sparkle: 'sparkle', bag: 'bag' };

  /* ---------- Valores padrão (a partir do que o site já tem) ---------- */
  function defaults(cfg) {
    const H = cfg.home || {};
    const b = H.banners || [];
    const card = (i, title, label, link) => ({ title: (b[i] && b[i].title) || title, label, link, image: (b[i] && b[i].image) || '' });
    return {
      enabled: true,
      slug: 'links',
      title: `${cfg.storeName || 'Loja'} | Links`,
      description: 'Fale no WhatsApp, entre no grupo VIP e conheça a loja.',
      avatar: '',
      headline: cfg.storeName || '',
      bio: cfg.tagline || '',
      subline: 'Curitiba e Região',
      theme: { style: 'claro', buttonShape: 'pill' },
      socials: { instagram: true, tiktok: true, email: false },
      blocks: [
        { id: 'aviso', type: 'announcement', text: '', visible: true },
        { id: 'whatsapp', type: 'button', kind: 'whatsapp', label: 'Falar no WhatsApp', sublabel: 'Atendimento e pedidos', message: '', badge: '', visible: true },
        { id: 'vip', type: 'button', kind: 'vip', label: 'Entrar no grupo VIP', sublabel: '', badge: '', visible: true },
        { id: 'loja', type: 'button', kind: 'link', label: 'Ver a loja', sublabel: 'Todas as peças do catálogo', link: 'catalogo', badge: '', visible: true },
        { id: 'destaques', type: 'cards', visible: true, items: [card(0, 'Mais vendidos', 'Ver peças', 'catalogo?colecao=mais-vendidos'), card(1, 'Sale', 'Aproveitar', 'catalogo?sale=1')] },
        { id: 'pecas', type: 'products', limit: 4, visible: false },
        { id: 'diferenciais', type: 'perks', visible: true },
        { id: 'instagram', type: 'instagram', visible: false },
        { id: 'rodape', type: 'footer', visible: true }
      ]
    };
  }
  /** Junta o que está salvo com os padrões (lojas antigas, sem "linkbio", não quebram) */
  function settings(cfg) {
    const d = defaults(cfg);
    const s = cfg.linkbio && typeof cfg.linkbio === 'object' ? cfg.linkbio : {};
    return Object.assign({}, d, s, {
      theme: Object.assign({}, d.theme, s.theme || {}),
      socials: Object.assign({}, d.socials, s.socials || {}),
      blocks: Array.isArray(s.blocks) && s.blocks.length ? s.blocks : d.blocks
    });
  }

  /* ---------- Links ---------- */
  const UTM = 'utm_source=instagram&utm_medium=linkbio&utm_campaign=link-na-bio';
  /** Link interno (catalogo, produto/x…) ou externo (https://…). UTM só para catálogo e peças. */
  function resolve(link) {
    const h = String(link || '').trim() || 'catalogo';
    if (isExternal(h)) return h;
    if (/^(catalogo|produto)(\/|\?|$)/.test(h)) return h + (h.includes('?') ? '&' : '?') + UTM;
    return h;
  }
  function instagramUrl(cfg) {
    const u = String(cfg.instagramUrl || '');
    if (/instagram\.com\/[\w.]+/i.test(u)) return u;
    const h = String(cfg.instagramHandle || '').trim().replace(/^@/, '');
    return /^[\w.]{1,30}$/.test(h) ? `https://www.instagram.com/${h}/` : '';
  }
  const vipHref = (cfg) => {
    const l = String((cfg.home || {}).vipLink || '');
    return /^https:\/\/\S+$/.test(l) ? l : waHref(cfg, cfg.whatsappVipMessage || 'Olá! Quero entrar na lista VIP da {loja}.');
  };
  const attrs = (href, track, label) => `href="${esc(href)}"${isExternal(href) ? ' target="_blank" rel="noopener"' : ''} data-track="${esc(track)}" data-label="${esc(label)}"`;

  /* ---------- Blocos ---------- */
  function buttonHTML(b, cfg) {
    let href; let ic; let cls = 'lb-btn'; let sub = b.sublabel || '';
    if (b.kind === 'whatsapp') {
      href = waHref(cfg, b.message || cfg.whatsappDefaultMessage || 'Olá! Vim pelo link da {loja}.');
      ic = 'whatsapp'; cls += b.highlight === false ? ' lb-btn--wa-soft' : ' lb-btn--primary';
    } else if (b.kind === 'vip') {
      href = vipHref(cfg); ic = 'star'; cls += ' lb-btn--vip';
      if (!sub) sub = short((cfg.home || {}).vipText, 70);
    } else {
      href = resolve(b.link); ic = b.icon && PATHS[b.icon] ? b.icon : (/^(catalogo|produto)/.test(b.link || 'catalogo') ? 'bag' : 'link'); cls += ' lb-btn--link';
    }
    const badge = b.badge ? `<span class="lb-badge">${esc(b.badge)}</span>` : '';
    return `<a class="${cls}" ${attrs(href, b.id, b.label)}><span class="lb-btn__icon">${icon(ic)}</span><span class="lb-btn__text"><b>${esc(b.label || 'Abrir')}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${badge}${icon('arrow', 'lb-btn__go')}</a>`;
  }
  function cardsHTML(b) {
    const items = (b.items || []).filter((c) => c && c.title);
    if (!items.length) return '';
    return `<div class="lb-cards">${items.map((c, i) => `<a class="lb-card" ${attrs(resolve(c.link), `${b.id}-${i}`, c.title)}>
      <span class="lb-card__img">${imgSrc(c.image) ? `<img src="${esc(imgSrc(c.image))}" alt="" width="300" height="400" loading="lazy" decoding="async">` : icon('sparkle')}</span>
      <span class="lb-card__body"><b>${rich(c.title)}</b><span class="lb-card__cta">${esc(c.label || 'Ver')}${icon('arrow')}</span></span></a>`).join('')}</div>`;
  }
  function productsHTML(b, products) {
    const rank = (p) => (p.badge === 'bestseller' ? 2 : p.bestseller ? 1 : 0);
    const out = (p) => (p.sizes || []).every((s) => (p.unavailableSizes || []).includes(s));
    const list = (products || []).filter((p) => rank(p) > 0 && !out(p)).sort((x, y) => rank(y) - rank(x)).slice(0, Math.min(6, Math.max(2, Number(b.limit) || 4)));
    if (!list.length) return '';
    return `<section class="lb-sec" aria-label="Mais vendidas"><h2 class="lb-sec__title">As mais <em>amadas</em></h2><div class="lb-products">${list.map((p) => {
      const im = (p.images || [])[0];
      return `<a class="lb-product" ${attrs(resolve('produto/' + encodeURIComponent(p.id)), b.id, p.name)}>
        <span class="lb-product__img">${imgSrc(im) ? `<img src="${esc(imgSrc(im))}" alt="" width="300" height="400" loading="lazy" decoding="async">` : ''}</span>
        <span class="lb-product__name">${esc(p.name)}</span><span class="lb-product__price">${p.originalPrice > p.price ? `<s>${fmt(p.originalPrice)}</s> ` : ''}${fmt(p.price)}</span></a>`;
    }).join('')}</div></section>`;
  }
  function perksHTML(cfg) {
    const perks = ((cfg.home || {}).perks || []).filter((p) => p && p.title);
    if (!perks.length) return '';
    return `<ul class="lb-perks">${perks.map((p) => `<li>${icon(PERK_ICON[p.icon] || 'sparkle')}<span><b>${esc(p.title)}</b>${p.text ? `<small>${esc(p.text)}</small>` : ''}</span></li>`).join('')}</ul>`;
  }
  function instaHTML(cfg) {
    const url = instagramUrl(cfg);
    const imgs = ((cfg.home || {}).instagram || []).filter(Boolean).slice(0, 3);
    if (!url || !imgs.length) return '';
    return `<section class="lb-sec" aria-label="Instagram"><h2 class="lb-sec__title">${esc(cfg.instagramHandle || 'Instagram')}</h2><div class="lb-insta">${imgs.map((im) => `<a ${attrs(url, 'instagram', 'Instagram')} aria-label="Ver no Instagram"><img src="${esc(imgSrc(im))}" alt="" width="200" height="200" loading="lazy" decoding="async"></a>`).join('')}</div></section>`;
  }
  function footerHTML(cfg) {
    const lines = [];
    if (cfg.address) lines.push(`${icon('pin')}${esc(cfg.address)}`);
    if (cfg.serviceHours) lines.push(`${icon('clock')}${esc(cfg.serviceHours)}`);
    const legal = [cfg.companyName ? esc(cfg.companyName) : '', cfg.cnpj ? `CNPJ: ${esc(cfg.cnpj)}` : ''].filter(Boolean).join(' · ');
    return `<footer class="lb-footer">${lines.map((l) => `<p>${l}</p>`).join('')}<p class="lb-footer__site"><a href="./" data-track="site" data-label="Site">${esc(cfg.storeName || '')}</a>${legal ? ` · ${legal}` : ''}</p></footer>`;
  }
  function socialsHTML(s, cfg) {
    const out = [];
    const ig = instagramUrl(cfg);
    if (s.socials.instagram && ig) out.push(`<a ${attrs(ig, 'instagram', 'Instagram')} aria-label="Instagram (abre em nova aba)">${icon('instagram')}</a>`);
    if (s.socials.tiktok && /^https?:\/\//.test(cfg.tiktokUrl || '')) out.push(`<a ${attrs(cfg.tiktokUrl, 'tiktok', 'TikTok')} aria-label="TikTok (abre em nova aba)">${icon('tiktok')}</a>`);
    if (s.socials.email && cfg.email) out.push(`<a ${attrs('mailto:' + cfg.email, 'email', 'E-mail')} aria-label="Enviar e-mail">${icon('mail')}</a>`);
    return out.length ? `<nav class="lb-socials" aria-label="Redes sociais">${out.join('')}</nav>` : '';
  }

  /* ---------- Montagem ---------- */
  function render(root, cfg, products, opts = {}) {
    cfg = cfg || {};
    const s = settings(cfg);
    const shape = ['pill', 'rounded', 'square'].includes(s.theme.buttonShape) ? s.theme.buttonShape : 'pill';
    const style = s.theme.style === 'rosa' ? 'rosa' : 'claro';
    document.documentElement.dataset.lbStyle = style;
    document.documentElement.dataset.lbShape = shape;
    if (!s.enabled) {
      root.innerHTML = `<main class="lb-wrap lb-off"><img class="lb-avatar" src="assets/img/brand/icon-192.png" alt="" width="96" height="96"><h1 class="lb-name">${rich(cfg.storeName || '')}</h1><p class="lb-bio">Esta página está passando por ajustes. Enquanto isso, visite a nossa loja.</p><a class="lb-btn lb-btn--primary" href="./"><span class="lb-btn__text"><b>Ir para o site</b></span>${icon('arrow', 'lb-btn__go')}</a></main>`;
      return;
    }
    const visible = s.blocks.filter((b) => b && b.visible !== false);
    const aviso = visible.find((b) => b.type === 'announcement');
    const avisoText = aviso ? (aviso.text || (cfg.announcement || [])[0] || '') : '';
    const body = visible.map((b) => {
      if (b.type === 'button') return buttonHTML(b, cfg);
      if (b.type === 'cards') return cardsHTML(b);
      if (b.type === 'products') return products ? productsHTML(b, products) : '<div data-lb-products></div>';
      if (b.type === 'perks') return perksHTML(cfg);
      if (b.type === 'instagram') return instaHTML(cfg);
      return '';
    }).join('');
    const avatar = imgSrc(s.avatar) || 'assets/img/brand/icon-192.png';
    root.innerHTML = `${avisoText ? `<p class="lb-aviso">${icon('sparkle')}<span>${esc(tpl(avisoText, cfg))}</span></p>` : ''}
      <main class="lb-wrap">
        <header class="lb-profile">
          <img class="lb-avatar" src="${esc(avatar)}" alt="${esc(cfg.storeName || '')}" width="96" height="96">
          <h1 class="lb-name">${rich(s.headline || cfg.storeName || '')}</h1>
          ${s.bio ? `<p class="lb-bio">${rich(s.bio)}</p>` : ''}
          ${s.subline ? `<p class="lb-sub">${icon('pin')}${esc(s.subline)}</p>` : ''}
          ${socialsHTML(s, cfg)}
        </header>
        <div class="lb-blocks">${body}</div>
        ${visible.some((b) => b.type === 'footer') ? footerHTML(cfg) : ''}
        <p class="lb-legal"><a href="privacidade">Política de Privacidade</a> · <a href="termos">Termos de Uso</a>${/^(G|GT)-[A-Z0-9]{4,20}$/.test(String(cfg.gaId || '').trim()) ? ' · <button type="button" class="lb-linkbtn" data-cookie-prefs>Preferências de cookies</button>' : ''}</p>
      </main>`;
    // Peças: o products.js só é baixado se o bloco estiver ligado
    const holder = root.querySelector('[data-lb-products]');
    if (holder && !opts.preview) {
      const b = visible.find((x) => x.type === 'products');
      const done = () => { if (typeof PRODUCTS !== 'undefined') holder.outerHTML = productsHTML(b, PRODUCTS); else holder.remove(); };
      if (typeof PRODUCTS !== 'undefined') done();
      else { const sc = document.createElement('script'); sc.src = 'assets/js/products.js'; sc.onload = done; sc.onerror = () => holder.remove(); document.head.appendChild(sc); }
    }
  }

  /* ---------- Cliques: Google Analytics (pelo consent.js, só com consentimento) + contador do painel ---------- */
  function initTracking() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[data-track]');
      if (!a) return;
      const track = a.dataset.track;
      if (window.SDMConsent) window.SDMConsent.track('linkbio_click', { label: a.dataset.label || track, destino: a.getAttribute('href').split('?')[0] });
      // Contador de cliques do painel: só soma cliques por botão (sem cookie e sem identificar ninguém).
      // Existe só na hospedagem com PHP; sem ele, nada acontece.
      if (navigator.sendBeacon && /^https?:$/.test(location.protocol)) {
        try { navigator.sendBeacon(new URL('admin/api.php?action=linkbio_click', document.baseURI).href, new Blob([JSON.stringify({ id: track })], { type: 'text/plain' })); } catch (err) { /* */ }
      }
    });
  }

  window.LinkBio = { defaults, settings, render };

  /* ---------- Página /links ---------- */
  if (document.body && document.body.dataset.page === 'links') {
    const root = document.getElementById('lb');
    const cfg = typeof SITE_CONFIG !== 'undefined' ? SITE_CONFIG : {};
    const preview = /[?&]preview=1/.test(location.search);
    render(root, cfg, null, {});
    if (preview) {
      // Prévia do painel: recebe os dados ainda não salvos e não navega ao clicar
      window.addEventListener('message', (e) => {
        if (e.origin !== location.origin || !e.data || e.data.type !== 'sdm-linkbio') return;
        render(root, e.data.config, e.data.products, { preview: true });
      });
      document.addEventListener('click', (e) => { if (e.target.closest('a')) e.preventDefault(); }, true);
      if (window.parent !== window) window.parent.postMessage({ type: 'sdm-linkbio-ready' }, location.origin);
    } else {
      initTracking();
    }
  }
})();
