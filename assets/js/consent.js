/* ==========================================================================
   SEGREDOS DE MULHER — consent.js
   Consentimento de cookies (LGPD + Guia de Cookies da ANPD) e Google Analytics.
   - Só existe aviso/medição se o código do Google Analytics (gaId) estiver no painel.
   - Nada do Google é carregado antes do consentimento. Nenhuma opção vem marcada.
   - Recusar é tão fácil quanto aceitar; a escolha pode ser mudada a qualquer momento
     ("Preferências de cookies" no rodapé e na Política de Privacidade).
   - A escolha é guardada no navegador com data e versão da política e vale por 12 meses.
   Usado pelas páginas do site e pela página /links. Expõe window.SDMConsent.
   ========================================================================== */
(function () {
  'use strict';
  const CFG = typeof SITE_CONFIG !== 'undefined' ? SITE_CONFIG : {};
  const GA_ID = String(CFG.gaId || '').trim();
  const ENABLED = /^(G|GT)-[A-Z0-9]{4,20}$/.test(GA_ID);
  const KEY = 'sdm-consent';
  const POLICY_VERSION = '2026-11-21';          // mude quando a política mudar: todos são perguntados de novo
  const MAX_AGE = 365 * 24 * 60 * 60 * 1000;    // 12 meses

  const read = () => {
    try {
      const c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!c || c.policy !== POLICY_VERSION || Date.now() - Date.parse(c.date) > MAX_AGE) return null;
      return c;
    } catch (e) { return null; }
  };
  const write = (analytics, marketing) => {
    const c = { analytics: !!analytics, marketing: !!marketing, date: new Date().toISOString(), policy: POLICY_VERSION };
    try { localStorage.setItem(KEY, JSON.stringify(c)); localStorage.removeItem('sdm-cookies'); } catch (e) { /* modo privado */ }
    return c;
  };
  let consent = read();

  /* ---------- Google Analytics (Modo de Consentimento v2) ---------- */
  const state = (c) => ({
    analytics_storage: c && c.analytics ? 'granted' : 'denied',
    ad_storage: c && c.marketing ? 'granted' : 'denied',
    ad_user_data: c && c.marketing ? 'granted' : 'denied',
    ad_personalization: c && c.marketing ? 'granted' : 'denied'
  });
  function loadGa(c) {
    if (!ENABLED || !c || !c.analytics) return;
    if (window.gtag) { window.gtag('consent', 'update', state(c)); return; }
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', state(c));
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { allow_google_signals: !!c.marketing, allow_ad_personalization_signals: !!c.marketing });
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
  }
  function clearGa() {
    const host = location.hostname.split('.');
    const domains = ['', location.hostname, ...host.map((_, i) => '.' + host.slice(i).join('.'))];
    document.cookie.split(';').map((x) => x.split('=')[0].trim()).filter((n) => /^(_ga|_gid|_gat|_gcl)/.test(n)).forEach((n) => {
      domains.forEach((d) => { document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d ? '; domain=' + d : ''}`; });
    });
  }
  /** Registra um evento (só se a pessoa aceitou a análise) */
  function track(name, params) { if (window.gtag && consent && consent.analytics) window.gtag('event', name, params || {}); }

  function apply(c) {
    const before = consent;
    consent = c;
    if (before && before.analytics && !c.analytics) { clearGa(); location.reload(); return; } // para o Google na hora
    if (c.analytics) loadGa(c);
    document.dispatchEvent(new CustomEvent('sdm:consent', { detail: c }));
  }

  /* ---------- Interface (estilos próprios, funciona em todas as páginas) ---------- */
  const CSS = `
  .sdmc-bar{position:fixed;left:12px;right:12px;bottom:12px;z-index:1000;max-width:780px;margin:0 auto;padding:16px 18px;border-radius:16px;background:#2B2326;color:#fff;box-shadow:0 18px 50px -18px rgba(0,0,0,.55);font:400 14px/1.5 'Outfit',system-ui,sans-serif}
  .sdmc-bar p{margin:0 0 12px}.sdmc-bar a{color:#FFD6E4;text-decoration:underline;text-underline-offset:2px}
  .sdmc-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}
  .sdmc-btn{flex:1 1 140px;min-height:44px;padding:10px 16px;border-radius:999px;border:1.5px solid rgba(255,255,255,.6);background:transparent;color:#fff;font:600 14px 'Outfit',system-ui,sans-serif;cursor:pointer}
  .sdmc-btn:hover{background:rgba(255,255,255,.12)}
  .sdmc-btn--solid{background:#fff;color:#2B2326;border-color:#fff}.sdmc-btn--solid:hover{background:#FFEEF4}
  .sdmc-btn:focus-visible,.sdmc-dialog :focus-visible{outline:3px solid #FF8FB3;outline-offset:2px}
  .sdmc-dialog{width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 24px);padding:0;border:0;border-radius:20px;color:#3B3636;font:400 15px/1.5 'Outfit',system-ui,sans-serif;box-shadow:0 30px 80px -30px rgba(0,0,0,.5)}
  .sdmc-dialog::backdrop{background:rgba(30,20,25,.55)}
  .sdmc-box{padding:22px 22px 18px;overflow:auto}
  .sdmc-box h2{margin:0 0 6px;font:600 1.3rem/1.2 'Fredoka','Outfit',sans-serif}
  .sdmc-box>p{margin:0 0 14px;color:#6B6666;font-size:14px}
  .sdmc-cat{display:grid;grid-template-columns:1fr auto;gap:4px 14px;align-items:center;padding:12px 0;border-top:1px solid #F0E6EA}
  .sdmc-cat b{font-weight:600}.sdmc-cat small{grid-column:1/-1;color:#6B6666;font-size:13px}
  .sdmc-cat input{appearance:none;width:46px;height:28px;border-radius:14px;background:#DDCFD5;position:relative;cursor:pointer;margin:0}
  .sdmc-cat input::after{content:'';position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .2s}
  .sdmc-cat input:checked{background:#D41A5A}.sdmc-cat input:checked::after{transform:translateX(18px)}
  .sdmc-cat input:disabled{opacity:.6;cursor:not-allowed}
  .sdmc-dialog .sdmc-actions{margin-top:14px}.sdmc-dialog .sdmc-btn{color:#3B3636;border-color:#DDCFD5}
  .sdmc-dialog .sdmc-btn--solid{background:#D41A5A;color:#fff;border-color:#D41A5A}
  @media (prefers-reduced-motion:reduce){.sdmc-cat input::after{transition:none}}`;
  const policyUrl = 'privacidade#cookies';
  function injectCss() { if (!document.getElementById('sdmc-css')) { const s = document.createElement('style'); s.id = 'sdmc-css'; s.textContent = CSS; document.head.appendChild(s); } }

  function hideBar() { const b = document.querySelector('.sdmc-bar'); if (b) b.remove(); }
  function showBar() {
    if (document.querySelector('.sdmc-bar')) return;
    injectCss();
    const bar = document.createElement('section');
    bar.className = 'sdmc-bar';
    bar.setAttribute('aria-label', 'Aviso de cookies');
    bar.innerHTML = `<p>Usamos cookies necessários para o site funcionar e, <b>só se você permitir</b>, cookies do Google Analytics para entender como o site é usado e melhorar sua experiência. <a href="${policyUrl}">Política de Privacidade e Cookies</a></p>
      <div class="sdmc-actions"><button type="button" class="sdmc-btn" data-sdmc="reject">Rejeitar</button><button type="button" class="sdmc-btn" data-sdmc="custom">Personalizar</button><button type="button" class="sdmc-btn sdmc-btn--solid" data-sdmc="all">Aceitar todos</button></div>`;
    document.body.appendChild(bar);
  }
  function openPrefs() {
    if (!ENABLED) return;
    injectCss();
    let dlg = document.querySelector('.sdmc-dialog');
    if (dlg) dlg.remove();
    dlg = document.createElement('dialog');
    dlg.className = 'sdmc-dialog';
    dlg.setAttribute('aria-labelledby', 'sdmc-title');
    const c = consent || { analytics: false, marketing: false };
    dlg.innerHTML = `<form class="sdmc-box" method="dialog">
      <h2 id="sdmc-title">Preferências de cookies</h2>
      <p>Escolha o que podemos usar. Você pode mudar isso quando quiser. Detalhes na <a href="${policyUrl}">Política de Privacidade e Cookies</a>.</p>
      <label class="sdmc-cat"><b>Necessários</b><input type="checkbox" checked disabled aria-describedby="sdmc-d1"><small id="sdmc-d1">Guardam sua sacola, favoritos e esta escolha no seu navegador. Sem eles o site não funciona. Não identificam você.</small></label>
      <label class="sdmc-cat"><b>Análise (Google Analytics)</b><input type="checkbox" name="analytics" aria-describedby="sdmc-d2"${c.analytics ? ' checked' : ''}><small id="sdmc-d2">Medem visitas, páginas vistas, origem do acesso e cliques (como no botão do WhatsApp), de forma estatística, para melhorar o site.</small></label>
      <label class="sdmc-cat"><b>Marketing (recursos do Google)</b><input type="checkbox" name="marketing" aria-describedby="sdmc-d3"${c.marketing ? ' checked' : ''}><small id="sdmc-d3">Permitem que o Google associe as visitas a dados demográficos e interesses (Google Signals) e meça campanhas. Só funciona com a análise ligada.</small></label>
      <div class="sdmc-actions"><button type="button" class="sdmc-btn" data-sdmc="reject">Rejeitar todos</button><button type="button" class="sdmc-btn" data-sdmc="save">Salvar preferências</button><button type="button" class="sdmc-btn sdmc-btn--solid" data-sdmc="all">Aceitar todos</button></div>
    </form>`;
    document.body.appendChild(dlg);
    const an = dlg.querySelector('[name="analytics"]'); const mk = dlg.querySelector('[name="marketing"]');
    mk.addEventListener('change', () => { if (mk.checked) an.checked = true; });
    an.addEventListener('change', () => { if (!an.checked) mk.checked = false; });
    const trigger = document.activeElement;
    dlg.addEventListener('close', () => { dlg.remove(); if (trigger && trigger.focus && document.contains(trigger)) trigger.focus(); });
    // Foco preso na janela: Tab no último volta ao primeiro (e Shift+Tab no primeiro vai ao último)
    dlg.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const f = [...dlg.querySelectorAll('a[href], button:not([disabled]), input:not([disabled])')];
      const first = f[0]; const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    dlg.showModal();
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-sdmc], [data-cookie-prefs]');
    if (!t) return;
    if (t.hasAttribute('data-cookie-prefs')) { e.preventDefault(); openPrefs(); return; }
    const act = t.dataset.sdmc;
    const dlg = t.closest('.sdmc-dialog');
    if (act === 'custom') { openPrefs(); return; }
    let c;
    if (act === 'all') c = write(true, true);
    else if (act === 'reject') c = write(false, false);
    else if (act === 'save') { const an = dlg.querySelector('[name="analytics"]').checked; c = write(an, an && dlg.querySelector('[name="marketing"]').checked); }
    else return;
    hideBar();
    if (dlg) dlg.close();
    apply(c);
  });

  // Cliques no WhatsApp contam como contato (só com a análise aceita)
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href*="wa.me/"], a[href*="chat.whatsapp.com"]');
    if (a) track('generate_lead', { method: 'whatsapp', page_path: location.pathname });
  }, true);

  window.SDMConsent = { enabled: ENABLED, get: () => consent, open: openPrefs, track };

  function init() {
    // Sem Google Analytics configurado: não há cookies opcionais, nada a perguntar
    document.querySelectorAll('[data-cookie-prefs]').forEach((b) => { const line = b.closest('[data-cookie-prefs-line]'); if (!ENABLED) (line || b).hidden = true; });
    if (!ENABLED) return;
    if (consent) loadGa(consent); else showBar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
