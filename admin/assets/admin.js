/* ==========================================================================
   SEGREDOS DE MULHER — Painel administrativo (admin.js)
   --------------------------------------------------------------------------
   Feito para o dia a dia corrido: tela inicial com atalhos, estoque e
   promoção direto na lista e cadastro de peça em passos simples.
   Conversa com admin/api.php: ao salvar, o site muda na mesma hora.
   01 Utilitários · 02 API · 03 Estado e salvamento · 04 Fotos
   05 Login · 06 Layout e rotas · 07 Início · 08 Peças (lista, estoque, promoção)
   09 Cadastro/edição de peça · 10 Página inicial · 11 Loja e contato
   12 Mais · 13 Categorias · 14 Medidas · 15 Conta · 16 Inicialização
   ========================================================================== */
(function () {
  'use strict';

  /* ======================= 01 UTILITÁRIOS ======================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const fmt = (v) => money.format(Number(v) || 0);
  /** "@loja", "instagram.com/loja" ou link completo → https://www.instagram.com/loja/ */
  function instagramLink(v) {
    const s = String(v || '').trim();
    if (!s) return '';
    const m = s.match(/^@?([\w.]{1,30})$/) || s.match(/instagram\.com\/([\w.]{1,30})/i);
    if (m) return `https://www.instagram.com/${m[1]}/`;
    return /^https?:\/\//i.test(s) ? s : 'https://' + s;
  }
  const slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';
  const camel = (s) => slug(s).replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
  const today = () => new Date().toISOString().slice(0, 10);
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const imgSrc = (e) => (typeof e === 'string' ? e : e && e.src) || '';
  /** Lê números digitados do jeito brasileiro: "189,90", "1.234,50" ou "189.90" */
  const numIn = (v) => {
    const s = String(v ?? '').trim();
    if (!s) return null;
    const n = /,/.test(s) ? parseFloat(s.replace(/\./g, '').replace(',', '.')) : parseFloat(s);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
  };
  const numOut = (v) => (v == null ? '' : Number.isInteger(Number(v)) ? String(v) : Number(v).toFixed(2).replace('.', ','));
  const time = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
  const hhmm = (iso) => (iso ? new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '');
  const isUnica = (c) => /^[úu]nica$/i.test(String((c && c.name) || '').trim());

  const ICONS = {
    bag: '<path d="M6.331 8h11.339a2 2 0 0 1 1.977 2.304l-1.255 8.152A3 3 0 0 1 15.426 21H8.574a3 3 0 0 1-2.965-2.544l-1.255-8.152A2 2 0 0 1 6.331 8z"/><path d="M9 11V6a3 3 0 0 1 6 0v5"/>',
    tag: '<path d="M7.5 7.5m-1 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0"/><path d="M3 6v5.172a2 2 0 0 0 .586 1.414l7.71 7.71a2.41 2.41 0 0 0 3.408 0l5.592-5.592a2.41 2.41 0 0 0 0-3.408l-7.71-7.71A2 2 0 0 0 11.172 3H6a3 3 0 0 0-3 3z"/>',
    home: '<path d="M5 12H3l9-9 9 9h-2M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/><path d="M9 21v-6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6"/>',
    layout: '<path d="M4 4h16v6H4zM4 14h7v6H4zM15 14h5v6h-5z"/>',
    store: '<path d="M3 21h18M3 7v1a3 3 0 0 0 6 0V7m0 1a3 3 0 0 0 6 0V7m0 1a3 3 0 0 0 6 0V7H3l2-4h14l2 4M5 21V10.85M19 21V10.85"/>',
    ruler: '<path d="M5 4h14a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-7a1 1 0 0 0-1 1v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1M4 8h2M4 12h3M4 16h2M8 4v2M12 4v3M16 4v2"/>',
    user: '<path d="M8 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>',
    dots: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
    upload: '<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 9l5-5 5 5M12 4v12"/>',
    camera: '<path d="M5 7h1a2 2 0 0 0 2-2 1 1 0 0 1 1-1h6a1 1 0 0 1 1 1 2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2"/><path d="M9 13a3 3 0 1 0 6 0 3 3 0 0 0-6 0"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/>',
    copy: '<path d="M8 10a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2z"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', left: '<path d="m15 6-6 6 6 6"/>', right: '<path d="m9 6 6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    check: '<path d="m5 12 5 5L20 7"/>',
    alert: '<path d="M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M12 8v4M12 16h.01"/>',
    eye: '<path d="M10 12a2 2 0 1 0 4 0 2 2 0 0 0-4 0"/><path d="M21 12c-2.4 4-5.4 6-9 6s-6.6-2-9-6c2.4-4 5.4-6 9-6s6.6 2 9 6"/>',
    download: '<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 11l5 5 5-5M12 4v12"/>',
    lock: '<path d="M5 13a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6zM11 16a1 1 0 1 0 2 0 1 1 0 0 0-2 0M8 11V7a4 4 0 1 1 8 0v4"/>',
    key: '<path d="M16.555 3.843l3.602 3.602a2.877 2.877 0 0 1 0 4.069l-2.643 2.643a2.877 2.877 0 0 1-4.069 0l-.301-.301-6.558 6.558a2 2 0 0 1-1.239.578L5.172 21H4a1 1 0 0 1-.993-.883L3 20v-1.172a2 2 0 0 1 .467-1.284l.119-.13L4 17h2v-2h2v-2l2.144-2.144-.301-.301a2.877 2.877 0 0 1 0-4.069l2.643-2.643a2.877 2.877 0 0 1 4.069 0zM15 9h.01"/>',
    history: '<path d="M12 8v4l2 2M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5"/>',
    logout: '<path d="M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2M9 12h12l-3-3M18 15l3-3"/>',
    broom: '<path d="M13 7l7-4M10 10l3-3 4 4-3 3M10 10l-6 6 4 4 6-6M8 14l2 2"/>',
    percent: '<path d="M17 17m-1 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0M7 7m-1 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0M6 18L18 6"/>',
    box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
    image: '<path d="M15 8h.01M3 6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6z"/><path d="m3 16 5-5c.928-.893 2.072-.893 3 0l5 5"/><path d="m14 14 1-1c.928-.893 2.072-.893 3 0l3 3"/>',
    whatsapp: '<path d="m3 21 1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>',
    sort: '<path d="M3 9l4-4 4 4M7 5v14M21 15l-4 4-4-4M17 19V5"/>',
    star: '<path d="m12 17.75-6.172 3.245 1.179-6.873-5-4.867 6.9-1L12 2l3.086 6.253 6.9 1-5 4.867 1.179 6.873z"/>',
    help: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 17v.01M12 13.5a1.5 1.5 0 0 1 1-1.5 2.6 2.6 0 1 0-3-4"/>',
    link: '<path d="m9 15 6-6M11 6l.463-.536a5 5 0 0 1 7.071 7.072L18 13M13 18l-.397.534a5.068 5.068 0 0 1-7.127 0 4.972 4.972 0 0 1 0-7.071L6 11"/>',
  };
  const icon = (n) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  function toast(msg, type = 'ok') {
    const t = document.createElement('div');
    t.className = 'toast toast--' + type;
    t.setAttribute('role', type === 'err' ? 'alert' : 'status');
    t.innerHTML = `${icon(type === 'err' ? 'alert' : 'check')}<span>${esc(msg)}</span>`;
    $('#toasts').appendChild(t);
    while ($('#toasts').children.length > 3) $('#toasts').firstElementChild.remove();
    setTimeout(() => t.remove(), type === 'err' ? 7000 : 3000);
  }
  const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
  const setPath = (obj, path, val) => {
    const ks = path.split('.'); const last = ks.pop();
    const target = ks.reduce((o, k) => (o[k] ??= /^\d+$/.test(k) ? [] : {}), obj);
    target[last] = val;
  };

  /* ======================= 02 API (admin/api.php) ======================= */
  let csrf = '';
  async function api(action, { json, form } = {}) {
    const opt = { method: 'GET', credentials: 'same-origin', headers: { 'X-CSRF-Token': csrf } };
    if (json !== undefined) { opt.method = 'POST'; opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(json); }
    if (form) { opt.method = 'POST'; opt.body = form; }
    let r;
    try { r = await fetch(`api.php?action=${encodeURIComponent(action)}`, opt); }
    catch (e) { throw new Error('Sem conexão com a internet. Confira o Wi-Fi ou os dados móveis e tente de novo.'); }
    let j = null;
    try { j = await r.json(); } catch (e) { /* resposta não-JSON */ }
    if (!j) throw new Error(r.status === 404 ? 'Não encontrei a API (api.php). O painel precisa estar hospedado num servidor com PHP, como a Hostinger.' : `Resposta inesperada do servidor (erro ${r.status}).`);
    if (r.status === 401 && !['login', 'session'].includes(action)) showLogin('Por segurança, sua sessão terminou. Entre de novo.');
    if (!r.ok || j.ok === false) { const err = new Error(j.error || `Erro ${r.status}`); err.status = r.status; throw err; }
    return j;
  }
  async function refreshToken() { const s = await api('session'); csrf = s.csrf; return s; }

  /* ======================= 03 ESTADO E SALVAMENTO ======================= */
  let data = null;        // { config, categories, measures, products }
  let baseline = '';      // JSON da última versão salva
  let revision = 0;
  let savedAt = null;
  let saving = false;
  let user = '';          // login de quem entrou
  let userName = '';      // nome de exibição
  let role = 'editor';    // 'admin' (tudo) ou 'editor' (colaborador)
  const isAdmin = () => role === 'admin';
  const ROLE_LABEL = { admin: 'Administrador', editor: 'Colaborador' };
  let editing = null;     // cópia da peça em edição
  let editingDirty = false;

  function fixup(d) {
    d.products.forEach((c) => {
      c.images = c.images || []; c.colors = c.colors || []; c.sizes = c.sizes || []; c.unavailableSizes = c.unavailableSizes || [];
      c.details = c.details || []; c.tags = c.tags || []; c.completeLook = c.completeLook || [];
      c.colors.forEach((x) => { x.images = x.images || []; });
      if (c.measuresPreset === undefined) c.measuresPreset = null;
    });
    d.config.home = Object.assign({ hero: [], banners: [], marquee: [], perks: [], instagram: [], vipTitle: '', vipText: '', vipButton: '', vipLink: '' }, d.config.home || {});
    // Links salvos no formato antigo (.html) passam para o endereço limpo
    const clean = (h) => String(h || '')
      .replace(/^produto\.html\?id=([^&#]+)&?/, (m, id) => `produto/${id}?`).replace(/\?$/, '')
      .replace(/^catalogo\.html\?categoria=((?!sale\b)[^&#]+)&?/, (m, c) => `catalogo/${c}?`).replace(/\?$/, '')
      .replace(/^index\.html/, './').replace(/^([a-z0-9-]+)\.html/, '$1');
    d.config.home.hero.forEach((s) => { if (s && s.buttonLink) s.buttonLink = clean(s.buttonLink); });
    d.config.home.banners.forEach((b) => { if (b && b.link) b.link = clean(b.link); });
    d.config.about = Object.assign({ story: '', exchangePolicy: '', photoMain: '', photoTag: '' }, d.config.about || {});
    d.config.announcement = d.config.announcement || [];
    ['cnpj', 'companyName', 'gaId'].forEach((k) => { if (d.config[k] === undefined) d.config[k] = ''; });
    // Link na bio: sem dados salvos, usa os padrões montados a partir do resto da loja (gravados no próximo "Salvar")
    if (window.LinkBio) d.config.linkbio = clone(window.LinkBio.settings(d.config));
    return d;
  }
  function fromSiteFiles() {
    const meas = typeof MEDIDAS !== 'undefined' ? MEDIDAS : {};
    const products = PRODUCTS.map((p) => {
      const c = clone(p);
      const preset = p.measuresPreset || Object.keys(meas).find((k) => meas[k] === p.measures);
      c.measuresPreset = preset || null;
      if (preset) c.measures = null;
      return c;
    });
    return fixup({ config: clone(SITE_CONFIG), categories: clone(CATEGORIES), measures: clone(meas), products });
  }

  const isDirty = () => !!data && JSON.stringify(data) !== baseline;
  function changed() { renderStatus(); }

  function renderStatus() {
    const dirty = isDirty();
    const dot = $('#statusDot'), txt = $('#statusText');
    if (!dot) return;
    dot.className = 'dot' + (saving ? ' dot--saving' : dirty ? ' dot--dirty' : ' dot--ok');
    txt.textContent = saving ? 'Salvando…' : dirty ? 'Não salvo' : savedAt ? `Site atualizado às ${hhmm(savedAt)}` : 'Site em dia';
    const inEditor = location.hash.startsWith('#peca');
    $('#saveBar').hidden = !dirty || inEditor;
    $('#saveNowBtn').classList.toggle('is-loading', saving);
  }

  /** Salva no servidor: o site é atualizado na hora */
  async function saveNow(message) {
    if (saving) return false;
    const problems = validateAll();
    if (problems.length) { toast('Antes de salvar: ' + problems.slice(0, 2).join(' · '), 'err'); return false; }
    saving = true; renderStatus();
    try {
      const r = await api('save', { json: { data, revision } });
      revision = r.revision; savedAt = r.savedAt; baseline = JSON.stringify(data);
      toast(message || 'Pronto! O site já foi atualizado.');
      return true;
    } catch (e) {
      if (e.status === 409) { saving = false; renderStatus(); return resolveConflict(message); }
      toast(e.message, 'err');
      return false;
    } finally { saving = false; renderStatus(); }
  }
  /** A loja foi salva em outra aba/aparelho: pergunta e salva por cima, sem perder o que foi digitado aqui */
  async function resolveConflict(message) {
    const yes = await ask('A loja foi salva em outra aba ou aparelho.\n\nQuer publicar as alterações que você fez aqui? O que está nesta tela vai substituir a outra versão (ela fica guardada no Histórico).', { ok: 'Sim, publicar as minhas', cancel: 'Agora não', danger: false });
    if (!yes) { toast('Nada foi perdido: suas alterações continuam aqui, ainda não publicadas.', 'err'); return false; }
    try { const r = await api('load'); revision = r.revision; } catch (err) { toast(err.message, 'err'); return false; }
    return saveNow(message);
  }
  const autoSave = debounce((msg) => saveNow(msg), 800);

  function validateAll() {
    const out = []; const ids = new Set();
    data.products.forEach((p) => {
      if (ids.has(p.id)) out.push(`código repetido: ${p.id}`);
      ids.add(p.id);
      productProblems(p).forEach((m) => out.push(`${p.name || 'peça sem nome'}: ${m}`));
    });
    if (!/^\d{12,13}$/.test(String(data.config.whatsappNumber || '').replace(/\D/g, ''))) out.push('o número do WhatsApp está incompleto (Loja e contato)');
    ['instagramUrl', 'tiktokUrl', 'siteUrl'].forEach((k) => { const v = data.config[k]; if (v && !/^https?:\/\/\S+$/.test(v)) out.push(`o link "${v}" precisa começar com https://`); });
    if (data.config.gaId && !/^(G|GT)-[A-Z0-9]{4,20}$/.test(data.config.gaId)) out.push('o código do Google Analytics deve ser parecido com G-ABC123XYZ (Loja e contato → Configurações avançadas)');
    const vip = (data.config.home || {}).vipLink;
    if (vip && !/^https:\/\/\S+$/.test(vip)) out.push('o link da Lista VIP precisa começar com https:// (Página inicial → Lista VIP)');
    return out;
  }
  function productProblems(p) {
    const out = [];
    if (!String(p.name || '').trim()) out.push('falta o nome');
    if (!data.categories.some((c) => c.key === p.category && !c.special)) out.push('escolha a categoria');
    if (!(p.price > 0)) out.push('falta o preço');
    if (p.originalPrice && p.originalPrice <= p.price) out.push('o preço normal precisa ser maior que o da promoção');
    if (!p.images.length) out.push('falta pelo menos uma foto');
    if (!p.sizes.length) out.push('falta escolher os tamanhos');
    if (p.colors.some((c) => !String(c.name || '').trim())) out.push('dê um nome para cada cor');
    return out;
  }

  /* ======================= 04 FOTOS: recorta, reduz e envia ======================= */
  const IMG_KINDS = { product: { ratio: 3 / 4, sizes: [1200, 600] }, hero: { ratio: 4 / 5, sizes: [1200, 700] }, banner: { ratio: 3 / 4, sizes: [900, 500] }, square: { ratio: 1, sizes: [600] } };
  const supportsWebp = (() => { try { return document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp'); } catch (e) { return false; } })();

  async function processImage(file, kindName, baseName) {
    const kind = IMG_KINDS[kindName];
    if (file.size > 25 * 1024 * 1024) throw new Error('Essa foto é grande demais (máximo 25 MB).');
    let bmp;
    try { bmp = await createImageBitmap(file); } catch (e) { throw new Error('Não consegui abrir essa foto. Envie JPG, PNG ou WebP (no iPhone, escolha "Mais compatível" nas configurações da câmera).'); }
    let sw = bmp.width, sh = bmp.height;
    if (Math.min(sw, sh) < 700) toast(`Essa foto é pequena (${sw}×${sh}) e pode ficar sem nitidez no site.`, 'err');
    if (sw / sh > kind.ratio) sw = sh * kind.ratio; else sh = sw / kind.ratio;
    const sx = (bmp.width - sw) / 2, sy = (bmp.height - sh) / 2;
    const type = supportsWebp ? 'image/webp' : 'image/jpeg';
    const made = [];
    for (const target of kind.sizes) {
      const w = Math.min(target, Math.round(sw));
      if (made.length && w >= made[made.length - 1].w) continue;
      const h = Math.round(w / kind.ratio);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, w, h);
      const blob = await new Promise((r) => c.toBlob(r, type, 0.78));
      const form = new FormData();
      form.append('file', blob, `foto.${supportsWebp ? 'webp' : 'jpg'}`);
      form.append('name', baseName || 'foto');
      const r = await api('upload', { form });
      made.push({ path: r.path, w });
    }
    bmp.close && bmp.close();
    if (['product', 'hero', 'banner'].includes(kindName) && made.length > 1) return { src: made[0].path, srcset: made.slice().reverse().map((m) => `${m.path} ${m.w}w`).join(', ') };
    return made[0].path;
  }
  const srcOf = (entry) => { const p = imgSrc(entry); return /^(https?:|data:|blob:)/.test(p) ? p : '../' + p; };
  const imgEl = (entry, cls = '') => (imgSrc(entry) ? `<img class="${cls}" src="${esc(srcOf(entry))}" alt="" loading="lazy">` : `<div class="thumb-ph">${icon('image')}</div>`);
  const uploadBox = (attrs, label = 'Adicionar foto', shape = '', multiple = false) =>
    `<label class="upload ${shape}" ${attrs}>${icon('camera')}<span>${label}</span><input type="file" accept="image/jpeg,image/png,image/webp,image/*" ${multiple ? 'multiple' : ''}></label>`;

  /* ======================= 05 LOGIN E PRIMEIRO ACESSO ======================= */
  function authScreen(html) {
    $('#app').hidden = true;
    const box = $('#auth');
    box.hidden = false;
    box.innerHTML = `<div class="auth"><div class="auth__card"><div class="auth__brand">${icon('lock')}<div><strong>${esc((typeof SITE_CONFIG !== 'undefined' && SITE_CONFIG.storeName) || 'Painel da loja')}</strong><span>Painel da loja</span></div></div>${html}</div></div>`;
    return box;
  }
  function showLogin(msg) {
    const box = authScreen(`
      <h1>Entrar</h1>
      ${msg ? `<div class="notice notice--warn">${icon('alert')}<div>${esc(msg)}</div></div>` : ''}
      <form id="loginForm" class="grid" autocomplete="on">
        <div class="field"><label for="lu">Usuário</label><input class="input" id="lu" name="username" autocomplete="username" required autocapitalize="none"></div>
        <div class="field"><label for="lp">Senha</label><input class="input" id="lp" name="password" type="password" autocomplete="current-password" required></div>
        <button class="btn btn--block btn--lg" type="submit">Entrar</button>
      </form>
      <button class="link" type="button" id="forgot">Esqueci minha senha</button>`);
    $('#lu', box).focus();
    $('#loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('button[type=submit]', e.target); btn.classList.add('is-loading');
      try {
        await refreshToken();
        const r = await api('login', { json: { user: $('#lu').value, password: $('#lp').value } });
        csrf = r.csrf; await startApp(r);
      } catch (err) { toast(err.message, 'err'); $('#lp').select(); }
      btn.classList.remove('is-loading');
    });
    $('#forgot').addEventListener('click', () => showKeyFlow(true));
  }
  function showKeyFlow(isReset, keyPending) {
    const box = authScreen(`
      <h1>${isReset ? 'Criar uma nova senha' : 'Primeiro acesso'}</h1>
      <p class="muted" style="margin-bottom:14px">${isReset ? 'Por segurança, a nova senha só pode ser criada com a chave de acesso guardada no servidor da loja. Peça ajuda ao desenvolvedor se precisar.' : 'Vamos criar seu usuário e senha. Por segurança, isso pede uma chave que só pode ser lida no painel da hospedagem.'}</p>
      <ol class="steps-list">
        <li>Toque em <b>Gerar chave de acesso</b>.${keyPending ? ' <span class="muted">(já existe uma chave)</span>' : ''}<br><button class="btn btn--ghost btn--sm" type="button" id="genKey" style="margin-top:6px">${icon('key')}Gerar chave de acesso</button></li>
        <li>Na <b>Hostinger</b>, abra <i>Arquivos → Gerenciador de arquivos</i> e o arquivo <code>public_html/admin/private/CHAVE-DE-ACESSO.php</code>. Copie a chave.</li>
        <li>Cole a chave abaixo e escolha usuário e senha.</li>
      </ol>
      <form id="keyForm" class="grid" style="margin-top:14px" autocomplete="off">
        <div class="field"><label for="kk">Chave de acesso</label><input class="input" id="kk" required autocapitalize="characters" placeholder="XXXX-XXXX-XXXX"></div>
        <div class="field"><label for="ku">Usuário</label><input class="input" id="ku" required autocomplete="username" autocapitalize="none" placeholder="ex.: maria"></div>
        <div class="field"><label for="kp">Senha <small>(mínimo 8 caracteres)</small></label><input class="input" id="kp" type="password" required minlength="8" autocomplete="new-password"></div>
        <div class="field"><label for="kp2">Repita a senha</label><input class="input" id="kp2" type="password" required minlength="8" autocomplete="new-password"></div>
        <button class="btn btn--block btn--lg" type="submit">${isReset ? 'Salvar nova senha' : 'Criar acesso e entrar'}</button>
      </form>
      ${isReset ? '<button class="link" type="button" id="backLogin">Voltar para o login</button>' : ''}`);
    $('#genKey', box).addEventListener('click', async (e) => {
      try { await refreshToken(); await api('request_key', { json: {} }); toast('Chave gerada! Abra o arquivo no Gerenciador de arquivos da Hostinger.'); e.target.closest('button').disabled = true; }
      catch (err) { toast(err.message, 'err'); }
    });
    $('#keyForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if ($('#kp').value !== $('#kp2').value) { toast('As duas senhas não são iguais.', 'err'); return; }
      try {
        await refreshToken();
        const r = await api('set_password', { json: { key: $('#kk').value, user: $('#ku').value, password: $('#kp').value } });
        csrf = r.csrf; toast("Tudo certo! Guarde seu usuário e senha."); await startApp(r);
      } catch (err) { toast(err.message, 'err'); }
    });
    $('#backLogin') && $('#backLogin').addEventListener('click', () => showLogin());
  }

  /* ======================= 06 LAYOUT E ROTAS ======================= */
  // [rota, nome, ícone, onde aparece: 'all' | 'desk' (só computador) | 'mob' (só celular)]
  const NAV = [
    ['inicio', 'Início', 'home', 'all'],
    ['produtos', 'Peças', 'bag', 'all'],
    ['vitrine', 'Página inicial', 'layout', 'all'],
    ['loja', 'Loja e contato', 'store', 'all'],
    ['linkbio', 'Link na bio', 'link', 'desk'],
    ['categorias', 'Categorias', 'tag', 'desk'],
    ['medidas', 'Medidas', 'ruler', 'desk'],
    ['conta', 'Conta e histórico', 'user', 'desk'],
    ['mais', 'Mais', 'dots', 'mob']
  ];
  const IN_MORE = ['mais', 'linkbio', 'categorias', 'medidas', 'conta'];
  function renderNav(active) {
    const act = active === 'peca' ? 'produtos' : active;
    $('#nav').innerHTML = NAV.map(([k, l, i, w]) => {
      const cur = act === k || (k === 'mais' && IN_MORE.includes(act));
      return `<a href="#${k}" class="nav--${w}"${cur ? ' aria-current="page"' : ''}>${icon(i)}<span>${l}</span></a>`;
    }).join('');
  }
  let lastView = '';
  async function route() {
    const [view, arg] = location.hash.replace(/^#/, '').split('/');
    if (editing && editingDirty && view !== 'peca') {
      if (!await ask('Você mexeu nesta peça e não salvou. Sair e perder as alterações?')) { history.replaceState(null, '', `#peca/${editing.__id}`); return; }
    }
    if (lastView && lastView !== 'peca' && view !== lastView && isDirty()) await saveNow();
    if (view !== 'peca') { editing = null; editingDirty = false; }
    const views = { inicio: viewHomeDash, produtos: viewProducts, peca: () => viewEditor(arg), vitrine: viewVitrine, loja: viewStore, linkbio: viewLinkBio, mais: viewMore, categorias: viewCategories, medidas: viewMeasures, conta: viewAccount };
    const v = views[view] ? view : 'inicio';
    lastView = v;
    renderNav(v);
    keepScroll = false;
    views[v]();
    keepScroll = true;
    renderStatus();
    window.scrollTo(0, 0);
  }
  let keepScroll = true;
  /** Contêiner novo a cada desenho (sem listeners antigos). Mantém a rolagem ao redesenhar a mesma tela. */
  function fresh() {
    const y = window.scrollY;
    const view = $('#view');
    view.style.minHeight = view.offsetHeight + 'px';
    const root = document.createElement('div');
    view.replaceChildren(root);
    if (keepScroll) requestAnimationFrame(() => { window.scrollTo(0, y); view.style.minHeight = ''; });
    else view.style.minHeight = '';
    return root;
  }

  /* Campos ligados a um objeto: data-f="caminho" data-t="num|int|bool|lines|csv|radio" */
  function bindFields(root, obj, after) {
    const read = (el) => {
      const t = el.dataset.t;
      if (t === 'bool') return el.checked;
      if (t === 'num') return numIn(el.value);
      if (t === 'int') return parseInt(el.value, 10) || 0;
      if (t === 'lines') return el.value.split('\n').map((s) => s.trim()).filter(Boolean);
      if (t === 'csv') return el.value.split(',').map((s) => s.trim()).filter(Boolean);
      if (t === 'radio') return el.value || null;
      return el.value;
    };
    const fill = (el) => {
      const v = getPath(obj, el.dataset.f); const t = el.dataset.t;
      if (t === 'bool') el.checked = !!v;
      else if (t === 'radio') el.checked = (v || '') === el.value;
      else if (t === 'lines') el.value = (v || []).join('\n');
      else if (t === 'csv') el.value = (v || []).join(', ');
      else if (t === 'num') el.value = numOut(v);
      else el.value = v ?? '';
    };
    $$('[data-f]', root).forEach(fill);
    const on = (e) => {
      const el = e.target.closest('[data-f]');
      if (!el || !root.contains(el)) return;
      if (el.dataset.t === 'radio' && !el.checked) return;
      setPath(obj, el.dataset.f, read(el));
      after && after(el, e);
    };
    root.addEventListener('input', on);
    root.addEventListener('change', on);
  }
  function bindUploads(root, handler) {
    root.addEventListener('change', async (e) => {
      const input = e.target;
      if (input.type !== 'file') return;
      const box = input.closest('.upload');
      const files = [...input.files]; input.value = '';
      if (!files.length) return;
      box.classList.add('is-busy');
      const label = $('span', box); const old = label && label.textContent;
      if (label) label.textContent = files.length > 1 ? `Enviando ${files.length} fotos…` : 'Enviando…';
      try { await handler(box.dataset, files); }
      catch (err) { toast(err.message || 'Não foi possível enviar a foto.', 'err'); }
      if (label && document.contains(label)) label.textContent = old;
      box.classList.remove('is-busy');
    });
    ['dragover', 'dragleave', 'drop'].forEach((ev) => root.addEventListener(ev, (e) => {
      const box = e.target.closest && e.target.closest('.upload');
      if (!box) return;
      e.preventDefault();
      box.classList.toggle('is-drag', ev === 'dragover');
      if (ev === 'drop' && e.dataTransfer.files.length) {
        const input = $('input', box); const dt = new DataTransfer();
        [...e.dataTransfer.files].forEach((f) => dt.items.add(f));
        input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }));
  }
  const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; };
  const isSold = (p) => p.sizes.length > 0 && p.sizes.every((s) => p.unavailableSizes.includes(s));
  const discountOf = (p) => (p.originalPrice && p.originalPrice > p.price ? Math.round((1 - p.price / p.originalPrice) * 100) : 0);
  function uniqueId(base, except) { let id = base || 'peca', n = 2; while (data.products.some((p) => p.id === id && p !== except)) id = `${base}-${n++}`; return id; }
  const pageHead = (title, sub, extra = '') => `<div class="page-head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${extra}</div>`;

  /* ======================= 07 INÍCIO (atalhos e resumo) ======================= */
  function viewHomeDash() {
    const main = fresh();
    const P = data.products;
    const sold = P.filter(isSold).length;
    const promo = P.filter(discountOf).length;
    const news = P.filter((p) => p.badge === 'new').length;
    const someOut = P.filter((p) => !isSold(p) && p.unavailableSizes.length > 0).length;
    const hour = new Date().getHours();
    const hello = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
    main.innerHTML = `
      <div class="hello"><h1>${hello}, ${esc(String(userName).split(" ")[0])}!</h1><p>O que você quer fazer agora?</p></div>
      <div class="quick">
        <a class="quick__item quick__item--main" href="#peca/nova">${icon('plus')}<b>Cadastrar peça nova</b><span>Fotos, preço e tamanhos</span></a>
        <a class="quick__item" href="#produtos" data-go="estoque">${icon('box')}<b>Atualizar estoque</b><span>Marcar tamanho esgotado</span></a>
        <a class="quick__item" href="#produtos" data-go="promo">${icon('percent')}<b>Colocar em promoção</b><span>Desconto em poucos toques</span></a>
        <a class="quick__item" href="#vitrine">${icon('layout')}<b>Trocar banners</b><span>Fotos e textos da página inicial</span></a>
        <a class="quick__item" href="#loja">${icon('whatsapp')}<b>WhatsApp e avisos</b><span>Contato e faixa do topo</span></a>
        <a class="quick__item" href="../index.html" target="_blank" rel="noopener">${icon('eye')}<b>Ver meu site</b><span>Abre em outra aba</span></a>
      </div>
      <h2 class="sec-title">Resumo da loja</h2>
      <div class="stats">
        <a class="stat" href="#produtos" data-filter="">${icon('bag')}<b>${P.length}</b><span>peças no site</span></a>
        <a class="stat${sold ? ' stat--warn' : ''}" href="#produtos" data-filter="out">${icon('box')}<b>${sold}</b><span>esgotadas</span></a>
        <a class="stat" href="#produtos" data-filter="sale">${icon('percent')}<b>${promo}</b><span>em promoção</span></a>
        <a class="stat" href="#produtos" data-filter="new">${icon('star')}<b>${news}</b><span>novidades</span></a>
      </div>
      ${someOut ? `<div class="notice notice--info">${icon('alert')}<div><b>${someOut} peça(s)</b> com algum tamanho esgotado. <a href="#produtos" data-go="estoque">Conferir estoque</a></div></div>` : ''}
      <div class="tip">${icon('help')}<div><b>Dica:</b> tudo o que você salva aparece no site na hora. Errou? Em <a href="#conta">Conta e histórico</a> dá para voltar como estava.</div></div>`;
    main.addEventListener('click', (e) => {
      const a = e.target.closest('[data-go], [data-filter]');
      if (!a) return;
      listState.stock = a.dataset.go === 'estoque';
      listState.order = false;
      listState.promoHint = a.dataset.go === 'promo';
      listState.q = ''; listState.cat = '';
      listState.status = a.dataset.filter !== undefined ? a.dataset.filter : '';
    });
  }

  /* ======================= 08 PEÇAS: lista, estoque rápido e promoção ======================= */
  const listState = { q: '', cat: '', status: '', stock: false, order: false, promoHint: false };
  const FILTERS = [['', 'Todas'], ['out', 'Com esgotado'], ['sale', 'Em promoção'], ['new', 'Novidades'], ['best', 'Mais vendidas']];

  function viewProducts() {
    const main = fresh();
    main.innerHTML = `
      ${pageHead('Peças', `${data.products.length} peças no site`, `<a class="btn btn--lg" href="#peca/nova">${icon('plus')}Nova peça</a>`)}
      <div class="toolbar">
        <input class="input search" type="search" placeholder="Buscar peça pelo nome…" id="pq" value="${esc(listState.q)}" aria-label="Buscar peça">
        <select class="select" id="pcat" aria-label="Categoria"><option value="">Todas as categorias</option>${data.categories.filter((c) => !c.special).map((c) => `<option value="${esc(c.key)}"${listState.cat === c.key ? ' selected' : ''}>${esc(c.label)}</option>`).join('')}</select>
      </div>
      <div class="chips" role="group" aria-label="Filtrar">${FILTERS.map(([v, l]) => `<button type="button" class="chipf" data-st="${v}" aria-pressed="${listState.status === v}">${l}</button>`).join('')}</div>
      <div class="modes">
        <button type="button" class="mode${listState.stock ? ' is-on' : ''}" id="modeStock" aria-pressed="${listState.stock}">${icon('box')}<span><b>Estoque rápido</b><small>Toque no tamanho para esgotar</small></span></button>
        <button type="button" class="mode${listState.order ? ' is-on' : ''}" id="modeOrder" aria-pressed="${listState.order}">${icon('sort')}<span><b>Mudar a ordem</b><small>Como aparecem no site</small></span></button>
      </div>
      ${listState.promoHint ? `<div class="notice notice--info">${icon('percent')}<div>Toque no botão <b>%</b> da peça que vai entrar em promoção.</div></div>` : ''}
      ${listState.stock ? `<div class="notice notice--info">${icon('box')}<div><b>Toque no tamanho</b> para marcar como <b>esgotado</b>. Toque de novo quando voltar ao estoque. Salva sozinho.</div></div>` : ''}
      <div class="plist" id="plist"></div>`;
    listState.promoHint = false;

    const draw = () => {
      const q = listState.q.trim() ? slug(listState.q).replace(/-/g, ' ') : '';
      const list = data.products.map((p, i) => ({ p, i })).filter(({ p }) =>
        (!q || slug(p.name).replace(/-/g, ' ').includes(q)) && (!listState.cat || p.category === listState.cat) &&
        (!listState.status || (listState.status === 'sale' && discountOf(p)) || (listState.status === 'new' && p.badge === 'new') ||
          (listState.status === 'best' && (p.bestseller || p.badge === 'bestseller')) || (listState.status === 'out' && p.unavailableSizes.length > 0)));
      $('#plist', main).innerHTML = list.length ? list.map(({ p, i }) => `
        <div class="prow${listState.stock ? ' prow--stock' : ''}" data-i="${i}">
          <a class="prow__main" href="#peca/${esc(p.id)}" aria-label="Editar ${esc(p.name)}">
            ${imgEl(p.images[0])}
            <div class="prow__text">
              <div class="prow__name">${esc(p.name)}</div>
              <div class="prow__price">${discountOf(p) ? `<s>${fmt(p.originalPrice)}</s> ` : ''}<b>${fmt(p.price)}</b>${discountOf(p) ? ` <span class="tag tag--sale">-${discountOf(p)}%</span>` : ''}</div>
              <div class="prow__meta">
                ${isSold(p) ? '<span class="tag tag--out">Esgotada</span>' : ''}
                ${p.badge === 'new' ? '<span class="tag tag--new">Novidade</span>' : ''}
                ${p.badge === 'low' ? '<span class="tag tag--low">Últimas peças</span>' : ''}
                ${p.bestseller || p.badge === 'bestseller' ? '<span class="tag tag--best">Mais vendido</span>' : ''}
              </div>
            </div>
          </a>
          <div class="prow__actions">
            ${listState.order ? `
              <button class="icon-btn" type="button" data-act="up" aria-label="Subir ${esc(p.name)}" title="Subir">${icon('up')}</button>
              <button class="icon-btn" type="button" data-act="down" aria-label="Descer ${esc(p.name)}" title="Descer">${icon('down')}</button>`
            : `
              <button class="icon-btn icon-btn--promo${discountOf(p) ? ' is-on' : ''}" type="button" data-act="promo" aria-label="Promoção de ${esc(p.name)}" title="Promoção">${icon('percent')}</button>
              <button class="icon-btn" type="button" data-act="dup" aria-label="Duplicar ${esc(p.name)}" title="Criar uma parecida">${icon('copy')}</button>
              <button class="icon-btn icon-btn--danger" type="button" data-act="del" aria-label="Excluir ${esc(p.name)} do site" title="Excluir do site">${icon('trash')}</button>`}
          </div>
          ${listState.stock ? `<div class="stock" role="group" aria-label="Estoque de ${esc(p.name)}">${p.sizes.map((s) => {
            const out = p.unavailableSizes.includes(s);
            return `<button type="button" class="stock__size${out ? ' is-out' : ''}" data-size="${esc(s)}" aria-pressed="${out}" aria-label="${esc(s)}: ${out ? 'esgotado, toque para voltar ao estoque' : 'disponível, toque para esgotar'}">${esc(s)}<small>${out ? 'esgotado' : 'tem'}</small></button>`;
          }).join('')}
            <button type="button" class="stock__all${isSold(p) ? ' is-back' : ''}" data-act="all-out">${isSold(p) ? `${icon('check')}Voltar tudo ao estoque` : `${icon('box')}Esgotar a peça inteira`}</button>
          </div>` : ''}
        </div>`).join('') : `<div class="empty">${listState.q ? 'Nenhuma peça com esse nome.' : 'Nenhuma peça neste filtro.'}<br><a href="#peca/nova">Cadastrar peça nova</a></div>`;
    };
    draw();
    $('#pq', main).addEventListener('input', (e) => { listState.q = e.target.value; draw(); });
    $('#pcat', main).addEventListener('change', (e) => { listState.cat = e.target.value; draw(); });
    $$('[data-st]', main).forEach((b) => b.addEventListener('click', () => { listState.status = b.dataset.st; viewProducts(); }));
    $('#modeStock', main).addEventListener('click', () => { listState.stock = !listState.stock; if (listState.stock) listState.order = false; viewProducts(); });
    $('#modeOrder', main).addEventListener('click', () => { listState.order = !listState.order; if (listState.order) listState.stock = false; viewProducts(); });
    $('#plist', main).addEventListener('click', async (e) => {
      const row = e.target.closest('.prow');
      if (!row) return;
      const i = Number(row.dataset.i);
      const p = data.products[i];
      const sz = e.target.closest('[data-size]');
      if (sz) {
        const s = sz.dataset.size;
        const out = p.unavailableSizes.includes(s);
        p.unavailableSizes = out ? p.unavailableSizes.filter((x) => x !== s) : [...p.unavailableSizes, s];
        draw(); changed();
        autoSave(isSold(p) ? `${p.name} aparece como esgotada no site.` : `Estoque de ${p.name} atualizado.`);
        return;
      }
      const b = e.target.closest('[data-act]');
      if (!b) return;
      e.preventDefault();
      if (b.dataset.act === 'up' || b.dataset.act === 'down') { move(data.products, i, b.dataset.act === 'up' ? -1 : 1); draw(); changed(); autoSave('Ordem atualizada no site.'); }
      if (b.dataset.act === 'promo') openPromo(p, draw);
      if (b.dataset.act === 'all-out') {
        // Esgota (ou devolve ao estoque) todos os tamanhos de uma vez
        const wasSold = isSold(p);
        p.unavailableSizes = wasSold ? [] : [...p.sizes];
        draw(); changed();
        autoSave(wasSold ? `${p.name} voltou ao estoque.` : `${p.name} aparece como esgotada no site.`);
      }
      if (b.dataset.act === 'del') {
        if (!await ask(`Excluir "${p.name}" do site?\n\nA peça some da loja na hora. Se mudar de ideia, dá para recuperar em "Conta e histórico".\n\nDica: se ela só acabou e vai voltar, use "Estoque rápido → Esgotar a peça inteira".`)) return;
        const before = JSON.stringify(data);
        data.products.splice(i, 1);
        data.products.forEach((x) => { x.completeLook = x.completeLook.filter((id) => id !== p.id); });
        data.config.home.hero.forEach((s) => { if (s.productId === p.id) s.productId = ''; });
        draw();
        if (!(await saveNow(`${p.name} foi excluída do site.`))) { data = JSON.parse(before); draw(); }
        const sub = $('.page-head p', main); if (sub) sub.textContent = `${data.products.length} peças no site`;
      }
      if (b.dataset.act === 'dup') {
        const c = clone(p);
        c.name += ' (cópia)'; c.id = uniqueId(slug(c.name)); c.createdAt = today();
        data.products.splice(i + 1, 0, c);
        if (await saveNow('Cópia criada! Agora ajuste o que for diferente.')) location.hash = `#peca/${c.id}`;
        else { data.products.splice(i + 1, 1); draw(); }
      }
    });
  }

  /** Janela de promoção: escolher a % ou digitar o preço, com prévia */
  function openPromo(p, after) {
    const base = p.originalPrice || p.price;
    const dlg = document.createElement('dialog');
    dlg.className = 'dialog';
    let pct = discountOf(p) || 0;
    let typed = null; // preço digitado manualmente
    const final = () => (typed ? typed : Math.round(base * (1 - pct / 100) * 100) / 100);
    const paint = () => {
      const off = typed ? Math.round((1 - typed / base) * 100) : pct;
      $('.promo-preview', dlg).innerHTML = off > 0 ? `Vai aparecer: <s>${fmt(base)}</s> por <b>${fmt(final())}</b> <span class="tag tag--sale">-${off}%</span>` : `Sem promoção: <b>${fmt(base)}</b>`;
      $$('[data-pct]', dlg).forEach((b) => b.setAttribute('aria-pressed', String(!typed && Number(b.dataset.pct) === pct)));
    };
    dlg.innerHTML = `
      <form method="dialog" class="dialog__box">
        <div class="dialog__head"><div class="dialog__thumb">${imgEl(p.images[0])}</div><div><h2>Promoção</h2><p class="muted">${esc(p.name)}<br>Preço normal: <b>${fmt(base)}</b></p></div></div>
        <p class="label">Quanto de desconto?</p>
        <div class="pct">${[10, 15, 20, 25, 30, 40, 50].map((n) => `<button type="button" class="chipf" data-pct="${n}">${n}%</button>`).join('')}</div>
        <div class="field" style="margin-top:12px"><label for="pp">Ou digite o preço da promoção</label><div class="input-prefix"><span>R$</span><input class="input" id="pp" inputmode="decimal" placeholder="digite aqui, se preferir"></div></div>
        <p class="promo-preview"></p>
        <div class="dialog__actions">
          ${discountOf(p) ? '<button type="button" class="btn btn--danger" data-x="remove">Tirar promoção</button>' : ''}
          <button type="button" class="btn btn--ghost" data-x="cancel">Cancelar</button>
          <button type="button" class="btn" data-x="apply">${icon('check')}Aplicar</button>
        </div>
      </form>`;
    openModal(dlg);
    paint();
    $('#pp', dlg).addEventListener('input', (e) => { const v = numIn(e.target.value); typed = v && v < base ? v : null; paint(); });
    dlg.addEventListener('click', async (e) => {
      if (e.target === dlg) { dlg.close(); return; }
      const c = e.target.closest('[data-pct]');
      if (c) { pct = Number(c.dataset.pct); typed = null; $('#pp', dlg).value = ''; paint(); return; }
      const x = e.target.closest('[data-x]');
      if (!x) return;
      if (x.dataset.x === 'cancel') { dlg.close(); return; }
      const before = { price: p.price, originalPrice: p.originalPrice, badge: p.badge };
      if (x.dataset.x === 'remove') { p.price = base; p.originalPrice = null; if (p.badge === 'sale') p.badge = null; }
      if (x.dataset.x === 'apply') {
        if (!(pct > 0) && !typed) { toast('Escolha um desconto ou digite o preço da promoção.', 'err'); return; }
        p.originalPrice = base; p.price = final();
      }
      x.classList.add('is-loading');
      const off = discountOf(p);
      const ok = await saveNow(x.dataset.x === 'remove' ? `${p.name} saiu da promoção.` : `${p.name} em promoção: ${fmt(p.price)} (-${off}%).`);
      x.classList.remove('is-loading');
      if (ok) { dlg.close(); after && after(); } else Object.assign(p, before);
    });
  }

  /**
   * Confirmação no centro da tela (substitui o confirm() do navegador).
   * Retorna uma Promise<boolean>. Ações de apagar/excluir ganham botão vermelho.
   */
  function ask(message, opts = {}) {
    return new Promise((resolve) => {
      const parts = String(message).split(/\n\s*\n/);
      const verb = (String(message).match(/^(Excluir|Apagar|Tirar|Substituir|Voltar|Trocar|Desfazer|Sair)/) || [])[1];
      const danger = opts.danger ?? /^(Excluir|Apagar|Tirar|Substituir)/.test(message);
      const okText = opts.ok || (verb ? `Sim, ${verb.toLowerCase()}` : 'Confirmar');
      const dlg = document.createElement('dialog');
      dlg.className = 'dialog dialog--ask';
      dlg.innerHTML = `<div class="dialog__box">
        <div class="ask__icon${danger ? ' ask__icon--danger' : ''}">${icon(danger ? 'trash' : 'help')}</div>
        <p class="ask__title">${esc(parts[0])}</p>
        ${parts.slice(1).map((t) => `<p class="ask__text">${esc(t)}</p>`).join('')}
        <div class="dialog__actions">
          <button type="button" class="btn btn--ghost" data-r="0">${esc(opts.cancel || 'Cancelar')}</button>
          <button type="button" class="btn${danger ? ' btn--danger-solid' : ''}" data-r="1">${esc(okText)}</button>
        </div></div>`;
      let answer = false;
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg) { dlg.close(); return; }
        const b = e.target.closest('[data-r]');
        if (b) { answer = b.dataset.r === '1'; dlg.close(); }
      });
      dlg.addEventListener('close', () => resolve(answer));
      openModal(dlg);
    });
  }
  /** Pergunta com campo de texto (substitui o prompt() do navegador). Retorna o texto ou null. */
  function askText(label, opts = {}) {
    return new Promise((resolve) => {
      const dlg = document.createElement('dialog');
      dlg.className = 'dialog dialog--ask';
      dlg.innerHTML = `<form class="dialog__box">
        <label class="ask__title" for="askIn">${esc(label)}</label>
        <input class="input input--lg" id="askIn" autocomplete="off" maxlength="${opts.max || 20}" placeholder="${esc(opts.placeholder || '')}">
        <div class="dialog__actions">
          <button type="button" class="btn btn--ghost" data-r="0">Cancelar</button>
          <button type="submit" class="btn">${esc(opts.ok || 'Adicionar')}</button>
        </div></form>`;
      let answer = null;
      dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-r="0"]')) dlg.close(); });
      $('form', dlg).addEventListener('submit', (e) => { e.preventDefault(); const v = $('#askIn', dlg).value.trim(); if (!v) { $('#askIn', dlg).focus(); return; } answer = v; dlg.close(); });
      dlg.addEventListener('close', () => resolve(answer));
      openModal(dlg);
      $('#askIn', dlg).focus();
    });
  }

  /**
   * Abre uma janela (dialog) centralizada: trava a rolagem do fundo, bloqueia cliques
   * fora dela e leva o foco para dentro. Ao fechar, devolve o foco e a rolagem.
   */
  /**
   * Trava a rolagem do fundo sem mexer no layout: a página fica parada (overflow:hidden)
   * e os gestos de rolar fora da janela são bloqueados (no iPhone só o overflow não basta).
   */
  const blockOutside = (e) => { if (!e.target.closest || !e.target.closest('dialog[open]')) e.preventDefault(); };
  function lockScroll() {
    if (document.documentElement.classList.contains('modal-open')) return;
    // Compensa a largura da barra de rolagem que some, para a página não "pular"
    const sw = window.innerWidth - document.documentElement.clientWidth;
    if (sw > 0) document.body.style.paddingRight = sw + 'px';
    document.documentElement.classList.add('modal-open');
    document.addEventListener('wheel', blockOutside, { passive: false });
    document.addEventListener('touchmove', blockOutside, { passive: false });
  }
  function unlockScroll() {
    if (document.querySelector('dialog[open]')) return; // ainda há outra janela aberta
    document.documentElement.classList.remove('modal-open');
    document.body.style.paddingRight = '';
    document.removeEventListener('wheel', blockOutside);
    document.removeEventListener('touchmove', blockOutside);
  }
  function openModal(dlg) {
    const trigger = document.activeElement;
    document.body.appendChild(dlg);
    lockScroll();
    dlg.showModal();
    // Foco no conteúdo da janela (e não num botão qualquer)
    const box = dlg.firstElementChild;
    if (box) { box.setAttribute('tabindex', '-1'); box.focus({ preventScroll: true }); }
    dlg.addEventListener('close', () => {
      dlg.remove();
      unlockScroll();
      if (trigger && document.contains(trigger)) trigger.focus({ preventScroll: true });
    });
  }

  /* ======================= 09 CADASTRO / EDIÇÃO DE PEÇA ======================= */
  const BADGES = [['', 'Nenhum', 'Sem selo na foto'], ['new', 'Novidade', 'Selo "Novo"'], ['bestseller', 'Mais vendido', 'Selo "Mais vendido"'], ['low', 'Últimas peças', 'Cria urgência']];
  const SIZE_PRESETS = [['PP ao GG', ['PP', 'P', 'M', 'G', 'GG']], ['P ao GG', ['P', 'M', 'G', 'GG']], ['36 ao 44', ['36', '38', '40', '42', '44']], ['34 ao 46', ['34', '36', '38', '40', '42', '44', '46']], ['Tamanho único', ['Único']]];
  const COLOR_PRESETS = [['Preto', '#1c1a19'], ['Branco', '#ffffff'], ['Off-white', '#f1ece2'], ['Bege', '#d9c7a7'], ['Caramelo', '#a0613a'], ['Marrom', '#6b4430'], ['Cinza', '#9a9a9a'], ['Rosa', '#f4a6c0'], ['Pink', '#f22e70'], ['Vermelho', '#c62828'], ['Vinho', '#6d1f2f'], ['Laranja', '#ef7d32'], ['Terracota', '#c8623a'], ['Amarelo', '#f2c94c'], ['Verde', '#3e8e5a'], ['Verde oliva', '#6a6b3d'], ['Azul', '#2f6fb5'], ['Azul marinho', '#1f2a44'], ['Jeans', '#4a6fa5'], ['Lilás', '#b39ddb'], ['Dourado', '#d4af37'], ['Prata', '#c0c0c0']];
  const MEAS_COLS = [['busto', 'Busto'], ['cintura', 'Cintura'], ['quadril', 'Quadril'], ['comprimento', 'Compr.']];

  function viewEditor(id) {
    const isNew = id === 'nova' || !id;
    if (!editing || editing.__id !== (isNew ? 'nova' : id)) {
      const src = isNew ? null : data.products.find((p) => p.id === id);
      if (!isNew && !src) { fresh().innerHTML = '<div class="empty">Peça não encontrada. <a href="#produtos">Voltar</a></div>'; return; }
      editing = src ? clone(src) : {
        id: '', name: '', category: listState.cat || (data.categories.find((c) => !c.special) || {}).key || '', price: null, originalPrice: null, badge: 'new',
        images: [], colors: [], sizes: [], unavailableSizes: [],
        description: '', details: [], measures: null, measuresPreset: null, tags: [], completeLook: [], featured: false, bestseller: false, createdAt: today()
      };
      // "Única" = peça sem cor cadastrada: no editor aparece como "nenhuma cor"
      if (editing.colors.length === 1 && isUnica(editing.colors[0]) && !editing.colors[0].images.length) editing.colors = [];
      editing.__id = isNew ? 'nova' : id;
      editingDirty = false;
    }
    drawEditor();
  }

  function stepDone(n) {
    const e = editing;
    return [e.images.length > 0, !!String(e.name || '').trim() && !!e.category, e.price > 0, e.sizes.length > 0][n - 1];
  }
  function drawEditor() {
    const e = editing;
    const main = fresh();
    const presetKeys = Object.keys(data.measures);
    const others = data.products.filter((p) => p.id !== e.__id);
    const promo = !!e.originalPrice;
    const step = (n, title, sub, opt) => `<div class="step-head"><span class="step-num${!opt && stepDone(n) ? ' is-done' : ''}" data-step="${n}">${!opt && stepDone(n) ? icon('check') : n}</span><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div></div>`;
    main.innerHTML = `
      <a class="back" href="#produtos">${icon('back')}Voltar para as peças</a>
      ${pageHead(e.__id === 'nova' ? 'Cadastrar peça nova' : 'Editar peça', e.__id === 'nova' ? 'Preencha os passos 1 a 4 e toque em <b>Salvar peça</b>. Ela aparece no site na hora.' : `<a href="../produto.html?id=${encodeURIComponent(e.__id)}" target="_blank" rel="noopener">${icon('eye')} Ver esta peça no site</a>`)}
      <div class="editor">
        <div class="editor__form">
          <section class="card">${step(1, 'Fotos', 'A <b>primeira foto</b> é a capa. Use fotos em pé, com boa luz.')}
            <div class="photos">${e.images.map((im, i) => photoTile(im, i, e.images.length, 'img')).join('')}${uploadBox('data-target="images"', e.images.length ? 'Mais fotos' : 'Escolher fotos', '', true)}</div>
            ${e.images.length > 1 ? '<p class="help" style="margin-top:8px">Use as setas para mudar a ordem. A 2ª foto aparece quando passam o mouse.</p>' : ''}
          </section>

          <section class="card">${step(2, 'Nome e categoria')}
            <div class="grid grid--2">
              <div class="field"><label for="f-name">Nome da peça</label><input class="input input--lg" id="f-name" data-f="name" maxlength="80" placeholder="Ex.: Vestido Aurora" autocomplete="off"></div>
              <div class="field"><label for="f-cat">Categoria</label><select class="select input--lg" id="f-cat" data-f="category">${data.categories.filter((c) => !c.special).map((c) => `<option value="${esc(c.key)}">${esc(c.label)}</option>`).join('')}</select></div>
            </div>
          </section>

          <section class="card">${step(3, 'Preço')}
            <div class="grid grid--2">
              ${promo ? '<div class="field"><label for="f-old">Preço normal (de)</label><div class="input-prefix input--lg"><span>R$</span><input class="input" id="f-old" data-f="originalPrice" data-t="num" inputmode="decimal"></div></div>' : ''}
              <div class="field"><label for="f-price">${promo ? 'Preço da promoção (por)' : 'Preço'}</label><div class="input-prefix input--lg"><span>R$</span><input class="input" id="f-price" data-f="price" data-t="num" inputmode="decimal" placeholder="0,00"></div></div>
            </div>
            <label class="switch" style="margin-top:6px"><span><b>Está em promoção?</b><span class="muted small">Mostra o preço normal riscado e o selo de desconto</span></span><input type="checkbox" id="f-promo"${promo ? ' checked' : ''}></label>
            ${promo ? `<div class="pct">${[10, 15, 20, 25, 30, 40, 50].map((n) => `<button type="button" class="chipf" data-act="pct" data-n="${n}" aria-pressed="${discountOf(e) === n}">${n}%</button>`).join('')}</div>
              <p class="promo-preview" id="promoPv"></p>` : ''}
          </section>

          <section class="card">${step(4, 'Tamanhos', e.sizes.length ? 'Toque no tamanho para marcar <b>esgotado</b>. Toque de novo quando voltar ao estoque.' : 'Toque em um modelo pronto ou adicione um por um.')}
            <div class="presets">${SIZE_PRESETS.map(([l], i) => `<button class="chipf" type="button" data-act="preset-size" data-i="${i}">${l}</button>`).join('')}</div>
            ${e.sizes.length ? `<div class="stock stock--edit">${e.sizes.map((s, i) => {
              const out = e.unavailableSizes.includes(s);
              return `<span class="stock__wrap"><button type="button" class="stock__size${out ? ' is-out' : ''}" data-act="toggle-size" data-i="${i}" aria-pressed="${out}">${esc(s)}<small>${out ? 'esgotado' : 'tem'}</small></button><button type="button" class="stock__del" data-act="del-size" data-i="${i}" aria-label="Tirar o tamanho ${esc(s)}">${icon('x')}</button></span>`;
            }).join('')}</div>` : ''}
            <div class="size-add"><input class="input" id="f-newsize" placeholder="Outro tamanho (ex.: XG)" maxlength="8" aria-label="Novo tamanho"><button class="btn btn--ghost btn--sm" type="button" data-act="add-size">${icon('plus')}Adicionar</button></div>
          </section>

          <section class="card">${step(5, 'Cores <small class="opt">opcional</small>', 'A peça vem em mais de uma cor? Toque nas cores para adicionar. Se tem só uma, pode pular.', true)}
            ${e.colors.map((c, i) => `
              <div class="color-row">
                <div class="color-row__top">
                  <label class="swatch-big" style="background:${esc(c.hex)}" title="Ajustar o tom"><input type="color" data-f="colors.${i}.hex" aria-label="Ajustar o tom da cor"></label>
                  <input class="input" data-f="colors.${i}.name" placeholder="Nome da cor" aria-label="Nome da cor" maxlength="30">
                  <button class="icon-btn icon-btn--danger" type="button" data-act="del-color" data-i="${i}" aria-label="Tirar a cor">${icon('trash')}</button>
                </div>
                <details class="mini"${c.images.length ? ' open' : ''}><summary>Fotos só desta cor ${c.images.length ? `(${c.images.length})` : '(opcional)'}</summary>
                  <div class="photos photos--sm">${c.images.map((im, j) => photoTile(im, j, c.images.length, `color.${i}`)).join('')}${uploadBox(`data-target="color" data-i="${i}"`, 'Fotos', '', true)}</div>
                </details>
              </div>`).join('')}
            <div class="swatches">${COLOR_PRESETS.filter(([n]) => !e.colors.some((c) => c.name === n)).map(([n, h]) => `<button type="button" class="swatch-pick" data-act="add-color" data-name="${esc(n)}" data-hex="${h}"><span style="background:${h}"></span>${esc(n)}</button>`).join('')}
              <button type="button" class="swatch-pick" data-act="add-color" data-name="" data-hex="#cccccc"><span class="swatch-pick__other">${icon('plus')}</span>Outra</button></div>
          </section>

          <section class="card">${step(6, 'Destaque <small class="opt">opcional</small>', 'Um selo na foto ajuda a chamar atenção.', true)}
            <div class="badges">${BADGES.map(([v, l, d]) => `<label class="badge-opt"><input type="radio" name="badge" value="${v}" data-f="badge" data-t="radio"><span><b>${l}</b><small>${d}</small></span></label>`).join('')}</div>
            <label class="switch" style="margin-top:10px"><span><b>Mostrar em "Mais vendidos"</b><span class="muted small">Aparece na vitrine de mais vendidos da página inicial</span></span><input type="checkbox" data-f="bestseller" data-t="bool"></label>
          </section>

          <details class="card more">
            <summary>${icon('plus')}<span><b>Mais detalhes</b> <small>descrição, medidas, combinações… (opcional)</small></span></summary>
            <div class="field" style="margin-top:14px"><label for="f-desc">Descrição</label><textarea class="textarea" id="f-desc" data-f="description" maxlength="600" placeholder="Conte como é a peça e para quais ocasiões ela é perfeita."></textarea></div>
            <div class="field" style="margin-top:14px"><label for="f-det">Detalhes (um por linha)</label><textarea class="textarea" id="f-det" data-f="details" data-t="lines" placeholder="Tecido: viscose&#10;Modelagem: soltinha&#10;Cuidados: lavar à mão"></textarea></div>
            <div class="field" style="margin-top:14px"><label for="f-meas">Tabela de medidas</label>
              <select class="select" id="f-meas" data-meas>
                <option value="">Sem tabela de medidas</option>
                ${presetKeys.map((k) => `<option value="preset:${esc(k)}"${e.measuresPreset === k ? ' selected' : ''}>Usar a tabela "${esc(k)}"</option>`).join('')}
                <option value="custom"${!e.measuresPreset && e.measures ? ' selected' : ''}>Tabela só desta peça</option>
              </select></div>
            ${!e.measuresPreset && e.measures ? measuresTable(e.measures, 'measures') : ''}
            <div class="field" style="margin-top:14px"><label>Combina com (aparece como "Complete o look")</label>
              <div class="checklist">${others.map((p) => `<label class="check"><input type="checkbox" data-look="${esc(p.id)}"${e.completeLook.includes(p.id) ? ' checked' : ''}>${imgEl(p.images[0])}<span>${esc(p.name)}</span></label>`).join('')}</div></div>
            <div class="grid grid--2" style="margin-top:14px">
              <div class="field"><label for="f-tags">Palavras para a busca <small>(separe por vírgula)</small></label><input class="input" id="f-tags" data-f="tags" data-t="csv" placeholder="festa, verão, midi"></div>
              <div class="field"><label for="f-date">Data de cadastro</label><input class="input" type="date" id="f-date" data-f="createdAt"></div>
            </div>
            <label class="switch" style="margin-top:8px"><span><b>Mostrar primeiro no catálogo</b><span class="muted small">A peça aparece no começo da lista</span></span><input type="checkbox" data-f="featured" data-t="bool"></label>
            ${e.__id !== 'nova' ? `<div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border)"><button class="btn btn--danger btn--sm" type="button" data-act="delete">${icon('trash')}Excluir esta peça do site</button></div>` : ''}
          </details>
        </div>

        <aside class="editor__preview" aria-label="Prévia">
          <p class="label">Como aparece no site</p>
          <div class="pv" id="pv"></div>
        </aside>
      </div>

      <div class="editor-bar">
        <span class="editor-bar__hint" id="saveHint" aria-live="polite"></span>
        <a class="btn btn--ghost" href="#produtos">Cancelar</a>
        <button class="btn btn--lg" type="button" data-act="save">${icon('check')}Salvar peça</button>
      </div>`;

    const refresh = () => {
      const pv = $('#pv', main);
      const off = discountOf(e);
      const badge = off ? `<span class="pv__badge pv__badge--sale">-${off}%</span>` : e.badge && e.badge !== 'sale' ? `<span class="pv__badge">${{ new: 'Novo', bestseller: 'Mais vendido', low: 'Últimas peças' }[e.badge] || ''}</span>` : '';
      pv.innerHTML = `<div class="pv__img">${imgEl(e.images[0])}${badge}${isSold(e) ? '<span class="pv__badge pv__badge--out">Sem estoque</span>' : ''}</div>
        ${e.colors.length > 1 ? `<div class="pv__dots">${e.colors.map((c) => `<span style="background:${esc(c.hex)}"></span>`).join('')}</div>` : ''}
        <p class="pv__name">${esc(e.name || 'Nome da peça')}</p>
        <p class="pv__price">${off ? `<s>${fmt(e.originalPrice)}</s> ` : ''}<b>${e.price > 0 ? fmt(e.price) : 'R$ —'}</b></p>
        <p class="pv__sizes">${e.sizes.map((s) => (e.unavailableSizes.includes(s) ? `<s>${esc(s)}</s>` : esc(s))).join(' · ')}</p>
        <span class="pv__btn">Comprar</span>`;
      const promoPv = $('#promoPv', main);
      if (promoPv) promoPv.innerHTML = off ? `Vai aparecer: <s>${fmt(e.originalPrice)}</s> por <b>${fmt(e.price)}</b> <span class="tag tag--sale">-${off}%</span>` : 'Toque no desconto ou digite os dois preços.';
      const missing = productProblems(e);
      const hint = $('#saveHint', main);
      hint.textContent = missing.length ? `Falta: ${missing.join(', ')}` : 'Tudo pronto para salvar!';
      hint.classList.toggle('is-ok', !missing.length);
      // Marca os passos concluídos enquanto ela digita
      [1, 2, 3, 4].forEach((n) => { const el = $(`[data-step="${n}"]`, main); if (el) { el.classList.toggle('is-done', !!stepDone(n)); el.innerHTML = stepDone(n) ? icon('check') : n; } });
    };
    refresh();

    bindFields(main, e, (el) => {
      editingDirty = true;
      if (el.type === 'color') el.parentElement.style.background = el.value;
      refresh();
    });
    bindUploads(main, async (ds, files) => {
      let n = 0;
      for (const f of files) {
        const entry = await processImage(f, 'product', e.name || 'peca');
        if (ds.target === 'images') e.images.push(entry);
        if (ds.target === 'color') e.colors[Number(ds.i)].images.push(entry);
        editingDirty = true; n++;
      }
      drawEditor(); toast(n > 1 ? `${n} fotos adicionadas.` : 'Foto adicionada.');
    });
    main.addEventListener('change', (ev) => {
      const look = ev.target.closest('[data-look]');
      if (look) { const id = look.dataset.look; e.completeLook = look.checked ? [...e.completeLook, id] : e.completeLook.filter((x) => x !== id); editingDirty = true; }
      if (ev.target.id === 'f-promo') {
        if (ev.target.checked) { e.originalPrice = e.price > 0 ? e.price : null; }
        else { if (e.originalPrice) e.price = e.originalPrice; e.originalPrice = null; if (e.badge === 'sale') e.badge = null; }
        editingDirty = true; drawEditor();
      }
      if (ev.target.matches('[data-meas]')) {
        const v = ev.target.value;
        if (v.startsWith('preset:')) { e.measuresPreset = v.slice(7); e.measures = null; }
        else if (v === 'custom') { e.measuresPreset = null; e.measures = e.measures || Object.fromEntries((e.sizes.length ? e.sizes : ['P', 'M', 'G']).map((s) => [s, { busto: 0, cintura: 0, quadril: 0, comprimento: 0 }])); }
        else { e.measuresPreset = null; e.measures = null; }
        editingDirty = true; drawEditor(); $('details.more', $('#view')).open = true;
      }
    });
    main.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-act]');
      if (!b) return;
      const i = Number(b.dataset.i);
      const photo = (scope) => (scope === 'img' ? e.images : e.colors[Number(scope.split('.')[1])].images);
      const keepMoreOpen = !!b.closest('details.more');
      switch (b.dataset.act) {
        case 'pct': {
          const n = Number(b.dataset.n); const base = e.originalPrice || e.price;
          if (!(base > 0)) { toast('Digite o preço normal primeiro.', 'err'); return; }
          e.originalPrice = base; e.price = Math.round(base * (1 - n / 100) * 100) / 100;
          break;
        }
        case 'img-left': move(photo(b.dataset.scope), i, -1); break;
        case 'img-right': move(photo(b.dataset.scope), i, 1); break;
        case 'img-del': if (await ask('Tirar esta foto?')) photo(b.dataset.scope).splice(i, 1); else return; break;
        case 'add-color':
          e.colors.push({ name: b.dataset.name, hex: b.dataset.hex, images: [] });
          if (!b.dataset.name) requestAnimationFrame(() => { const inputs = $$('[data-f$=".name"]', $('#view')); inputs[inputs.length - 1] && inputs[inputs.length - 1].focus(); });
          break;
        case 'del-color': if (await ask('Tirar esta cor?')) e.colors.splice(i, 1); else return; break;
        case 'toggle-size': { const s = e.sizes[i]; e.unavailableSizes = e.unavailableSizes.includes(s) ? e.unavailableSizes.filter((x) => x !== s) : [...e.unavailableSizes, s]; break; }
        case 'del-size': { const s = e.sizes[i]; e.sizes.splice(i, 1); e.unavailableSizes = e.unavailableSizes.filter((x) => x !== s); break; }
        case 'add-size': {
          const v = $('#f-newsize', main).value.trim().toUpperCase().replace(/^[ÚU]NICO$/, 'Único');
          if (!v) { $('#f-newsize', main).focus(); return; }
          if (e.sizes.includes(v)) { toast('Esse tamanho já está na lista.', 'err'); return; }
          e.sizes.push(v); break;
        }
        case 'preset-size':
          if (e.sizes.length && !await ask(`Trocar os tamanhos por "${SIZE_PRESETS[i][0]}"?`)) return;
          e.sizes = [...SIZE_PRESETS[i][1]]; e.unavailableSizes = e.unavailableSizes.filter((s) => e.sizes.includes(s)); break;
        case 'meas-add-row': { const s = await askText('Nome do novo tamanho', { placeholder: 'ex.: M, XG, 46' }); if (!s) return; e.measures[s.trim()] = { busto: 0, cintura: 0, quadril: 0, comprimento: 0 }; break; }
        case 'meas-del-row': delete e.measures[b.dataset.size]; break;
        case 'save': saveEditor(b); return;
        case 'delete': deleteProduct(); return;
        default: return;
      }
      editingDirty = true; drawEditor();
      if (keepMoreOpen) $('details.more', $('#view')).open = true;
      if (b.dataset.act === 'add-size') requestAnimationFrame(() => $('#f-newsize') && $('#f-newsize').focus({ preventScroll: true }));
    });
    main.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' && ev.target.id === 'f-newsize') { ev.preventDefault(); $('[data-act="add-size"]', main).click(); }
    });
  }

  function photoTile(entry, i, total, scope) {
    return `<div class="photo">${imgEl(entry)}${i === 0 && scope === 'img' ? '<span class="photo__badge">Capa</span>' : ''}
      <div class="photo__tools">
        <button type="button" data-act="img-left" data-scope="${scope}" data-i="${i}" aria-label="Mover para a esquerda"${i === 0 ? ' disabled' : ''}>${icon('left')}</button>
        <button type="button" data-act="img-del" data-scope="${scope}" data-i="${i}" aria-label="Tirar foto">${icon('trash')}</button>
        <button type="button" data-act="img-right" data-scope="${scope}" data-i="${i}" aria-label="Mover para a direita"${i === total - 1 ? ' disabled' : ''}>${icon('right')}</button>
      </div></div>`;
  }
  function measuresTable(m, prefix, key) {
    const k = key ? ` data-k="${esc(key)}"` : '';
    return `<div class="table-scroll" style="margin-top:12px"><table class="mtable"><thead><tr><th>Tamanho</th>${MEAS_COLS.map(([, l]) => `<th>${l} (cm)</th>`).join('')}<th></th></tr></thead>
      <tbody>${Object.keys(m).map((s) => `<tr><td><b>${esc(s)}</b></td>${MEAS_COLS.map(([c]) => `<td><input inputmode="decimal" data-f="${prefix}.${s}.${c}" data-t="num" aria-label="${esc(s)} ${c}"></td>`).join('')}
        <td><button class="icon-btn icon-btn--danger" type="button" data-act="meas-del-row"${k} data-size="${esc(s)}" aria-label="Tirar o tamanho ${esc(s)}">${icon('x')}</button></td></tr>`).join('')}</tbody></table></div>
      <button class="btn btn--ghost btn--sm" type="button" data-act="meas-add-row"${k} style="margin-top:10px">${icon('plus')}Adicionar tamanho</button>
      <p class="help" style="margin-top:6px">Deixe 0 (zero) nas medidas que não se aplicam: elas não aparecem no site.</p>`;
  }

  async function saveEditor(btn) {
    const e = editing;
    e.name = String(e.name || '').trim();
    e.unavailableSizes = e.unavailableSizes.filter((s) => e.sizes.includes(s));
    if (e.originalPrice && !(e.originalPrice > e.price)) e.originalPrice = null;
    if (!e.originalPrice && e.badge === 'sale') e.badge = null;
    const probs = productProblems(e);
    if (probs.length) { toast('Para salvar, falta: ' + probs.join(', '), 'err'); return; }
    const before = JSON.stringify(data.products);
    const out = clone(e); delete out.__id;
    if (!out.colors.length) out.colors = [{ name: 'Única', hex: '#dddddd', images: [] }]; // peça de cor única
    if (e.__id === 'nova') { out.id = uniqueId(slug(out.name)); data.products.unshift(out); }
    else { out.id = e.__id; data.products[data.products.findIndex((p) => p.id === e.__id)] = out; }
    btn.classList.add('is-loading');
    const ok = await saveNow(e.__id === 'nova' ? `${out.name} já está no site!` : `${out.name} atualizada no site!`);
    btn.classList.remove('is-loading');
    if (!ok) { data.products = JSON.parse(before); return; }
    editing = null; editingDirty = false;
    location.hash = '#produtos';
  }
  async function deleteProduct() {
    const e = editing;
    if (!await ask(`Excluir "${e.name}"? A peça sai do site na hora.\n\n(Se mudar de ideia, dá para recuperar em Conta e histórico.)`)) return;
    const before = JSON.stringify(data);
    data.products = data.products.filter((p) => p.id !== e.__id);
    data.products.forEach((p) => { p.completeLook = p.completeLook.filter((x) => x !== e.__id); });
    data.config.home.hero.forEach((s) => { if (s.productId === e.__id) s.productId = ''; });
    if (!(await saveNow('Peça excluída do site.'))) { data = JSON.parse(before); return; }
    editing = null; editingDirty = false;
    location.hash = '#produtos';
  }

  /* ======================= 10 PÁGINA INICIAL ======================= */
  const PERK_ICONS = [['whatsapp', 'WhatsApp'], ['gem', 'Diamante'], ['refresh', 'Troca'], ['truck', 'Entrega'], ['heart', 'Coração'], ['star', 'Estrela'], ['sparkle', 'Brilho'], ['bag', 'Sacola'], ['clock', 'Relógio'], ['pin', 'Local']];
  const openFolds = new Set(['hero']);
  function linkOptions() {
    return [['catalogo', 'Todas as peças'], ['catalogo?colecao=novidades', 'Novidades'], ['catalogo?colecao=mais-vendidos', 'Mais vendidos'], ['catalogo?sale=1', 'Promoções (Sale)'], ['sobre#como-comprar', 'Como comprar'],
      ...data.categories.filter((c) => !c.special).map((c) => [`catalogo/${c.key}`, `Categoria: ${c.label}`]),
      ...data.products.map((p) => [`produto/${p.id}`, `Peça: ${p.name}`])];
  }
  /** Destino do botão escolhido numa lista (em vez de digitar endereço) */
  function linkSelect(path, current) {
    const opts = linkOptions();
    const known = opts.some(([v]) => v === current);
    return `<select class="select" data-f="${path}">${opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}${!known && current ? `<option value="${esc(current)}">${esc(current)}</option>` : ''}</select>`;
  }
  function viewVitrine() {
    const main = fresh();
    const H = data.config.home;
    const sec = (id, title, sub, body) => `<details class="card fold" data-fold="${id}"><summary><span><b>${title}</b><small>${sub}</small></span>${icon('down')}</summary><div class="fold__body">${body}</div></details>`;
    main.innerHTML = `
      ${pageHead('Página inicial', 'Toque em cada parte para abrir. Depois de mexer, toque em <b>Salvar e publicar</b>.')}
      <div class="tip">${icon('help')}<div>Nos títulos, coloque a palavra entre asteriscos para ela ficar <b>rosa e cursiva</b>. Ex.: <code>Seu estilo, seu *segredo*</code></div></div>

      ${sec('hero', 'Banners do topo', 'A primeira coisa que aparece no site. Até 5, trocando sozinhos.', `
        ${H.hero.map((s, i) => `
          <div class="block">
            <div class="block__head"><b>Banner ${i + 1}</b><div class="actions">
              <button class="icon-btn" type="button" data-act="hero-up" data-i="${i}" aria-label="Subir">${icon('up')}</button>
              <button class="icon-btn" type="button" data-act="hero-down" data-i="${i}" aria-label="Descer">${icon('down')}</button>
              <button class="icon-btn icon-btn--danger" type="button" data-act="hero-del" data-i="${i}" aria-label="Excluir banner">${icon('trash')}</button></div></div>
            <div class="block__media">
              <label class="upload upload--wide cat-photo" data-kind="hero" data-i="${i}" title="Trocar foto">${s.image ? imgEl(s.image) : `${icon('camera')}<span>Enviar foto</span>`}<input type="file" accept="image/*"></label>
              <div class="grid">
                <div class="field"><label>Título</label><textarea class="textarea" style="min-height:62px" data-f="hero.${i}.title" maxlength="80"></textarea></div>
                <div class="field"><label>Texto menor</label><textarea class="textarea" style="min-height:62px" data-f="hero.${i}.subtitle" maxlength="200"></textarea></div>
                <div class="grid grid--2">
                  <div class="field"><label>Texto do botão</label><input class="input" data-f="hero.${i}.buttonText" maxlength="30"></div>
                  <div class="field"><label>Botão leva para</label>${linkSelect(`hero.${i}.buttonLink`, s.buttonLink)}</div>
                </div>
                <details class="mini"><summary>Mais opções</summary>
                  <div class="grid grid--2" style="margin-top:10px">
                    <div class="field"><label>Texto pequeno acima do título</label><input class="input" data-f="hero.${i}.eyebrow" maxlength="40"></div>
                    <div class="field"><label>Peça em destaque no cantinho</label><select class="select" data-f="hero.${i}.productId"><option value="">Nenhuma</option>${data.products.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></div>
                  </div>
                </details>
              </div>
            </div>
          </div>`).join('') || '<div class="empty">Nenhum banner. A parte do topo fica escondida.</div>'}
        ${H.hero.length < 5 ? `<button class="btn btn--ghost btn--sm" type="button" data-act="hero-add">${icon('plus')}Adicionar banner</button>` : ''}`)}

      ${sec('banners', 'Cartões de destaque', 'Os 2 cartões grandes no meio da página.', [0, 1].map((i) => { const b = H.banners[i] || {}; return `
          <div class="block"><div class="block__head"><b>Cartão ${i + 1}</b><span class="muted small">${i ? 'rosa claro' : 'rosa forte'}</span></div>
            <div class="block__media">
              <label class="upload cat-photo" data-kind="banner" data-i="${i}" title="Trocar foto">${b.image ? imgEl(b.image) : `${icon('camera')}<span>Enviar foto</span>`}<input type="file" accept="image/*"></label>
              <div class="grid grid--2">
                <div class="field"><label>Título</label><input class="input" data-f="banners.${i}.title" maxlength="50"></div>
                <div class="field"><label>Texto pequeno</label><input class="input" data-f="banners.${i}.eyebrow" maxlength="40"></div>
                <div class="field"><label>Texto do botão</label><input class="input" data-f="banners.${i}.buttonText" maxlength="30"></div>
                <div class="field"><label>Leva para</label>${linkSelect(`banners.${i}.link`, b.link)}</div>
              </div>
            </div></div>`; }).join(''))}

      ${sec('insta', 'Fotos do Instagram', '3 fotos quadradas que levam ao seu perfil.', `
        <div class="photos" style="grid-template-columns:repeat(3,minmax(0,1fr));max-width:420px">
          ${[0, 1, 2].map((i) => `<label class="upload upload--square cat-photo" data-kind="insta" data-i="${i}" title="Trocar">${H.instagram[i] ? imgEl(H.instagram[i]) : `${icon('camera')}<span>Foto ${i + 1}</span>`}<input type="file" accept="image/*"></label>`).join('')}
        </div>`)}

      ${sec('marquee', 'Faixa de frases', 'Frases que passam rolando no meio da página.', `
        <div class="field"><label for="h-mq">Uma frase por linha</label><textarea class="textarea" id="h-mq" data-f="marquee" data-t="lines"></textarea><small>Deixe vazio para esconder.</small></div>`)}

      ${sec('perks', 'Diferenciais', 'Os 4 itens com ícone acima do rodapé.', `
        ${H.perks.map((p, i) => `
          <div class="grid grid--3 block" style="align-items:end">
            <div class="field"><label>Ícone</label><select class="select" data-f="perks.${i}.icon">${PERK_ICONS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
            <div class="field"><label>Título</label><input class="input" data-f="perks.${i}.title" maxlength="32"></div>
            <div class="field"><label>Texto</label><div style="display:flex;gap:8px"><input class="input" data-f="perks.${i}.text" maxlength="40"><button class="icon-btn icon-btn--danger" type="button" data-act="perk-del" data-i="${i}" aria-label="Tirar" style="flex:none;margin-top:3px">${icon('trash')}</button></div></div>
          </div>`).join('')}
        ${H.perks.length < 4 ? `<button class="btn btn--ghost btn--sm" type="button" data-act="perk-add">${icon('plus')}Adicionar</button>` : ''}
        <p class="help">Não prometa o que a loja não faz (ex.: frete grátis, parcelamento).</p>`)}

      ${sec('vip', 'Lista VIP', 'Convite para entrar na lista de novidades do WhatsApp.', `
        <div class="grid">
          <div class="field"><label>Título</label><input class="input" data-f="vipTitle" maxlength="60"></div>
          <div class="field"><label>Texto</label><textarea class="textarea" data-f="vipText" maxlength="240"></textarea></div>
          <div class="field"><label>Texto do botão</label><input class="input" data-f="vipButton" maxlength="30"></div>
          <div class="field"><label for="vipLink">Link do grupo ou canal do WhatsApp <small>(opcional)</small></label>
            <input class="input" id="vipLink" data-f="vipLink" inputmode="url" placeholder="https://chat.whatsapp.com/…">
            <small>No WhatsApp, abra o grupo (ou canal) → <b>Convidar via link</b> → <b>Copiar link</b> e cole aqui.</small></div>
          <div class="field"><label for="vipMsg">Mensagem pronta <small>(usada quando o link está vazio)</small></label>
            <input class="input" id="vipMsg" maxlength="200">
            <small>Sem link, o botão abre uma conversa com o WhatsApp da loja já com esta mensagem. <code>{loja}</code> vira o nome da loja.</small></div>
        </div>`)}`;
    // Lembra quais partes estavam abertas
    $$('details[data-fold]', main).forEach((d) => { if (openFolds.has(d.dataset.fold)) d.open = true; d.addEventListener('toggle', () => (d.open ? openFolds.add(d.dataset.fold) : openFolds.delete(d.dataset.fold))); });
    bindFields(main, H, (el) => {
      if (el.id === 'vipLink') el.classList.toggle('is-invalid', !!el.value.trim() && !/^https:\/\/\S+$/.test(el.value.trim()));
      changed();
    });
    // A mensagem da lista VIP fica nas configurações da loja (fora de "home")
    const vipMsg = $('#vipMsg', main);
    vipMsg.value = data.config.whatsappVipMessage || '';
    vipMsg.addEventListener('input', () => { data.config.whatsappVipMessage = vipMsg.value; changed(); });
    bindUploads(main, async (ds, files) => {
      const i = Number(ds.i);
      if (ds.kind === 'hero') H.hero[i].image = await processImage(files[0], 'hero', 'banner-topo');
      if (ds.kind === 'banner') { H.banners[i] = H.banners[i] || {}; H.banners[i].image = await processImage(files[0], 'banner', 'banner'); }
      if (ds.kind === 'insta') H.instagram[i] = await processImage(files[0], 'square', 'instagram');
      changed(); viewVitrine(); toast('Foto trocada. Toque em "Salvar e publicar".');
    });
    main.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-act]');
      if (!b) return;
      const i = Number(b.dataset.i); const a = b.dataset.act;
      if (a === 'hero-add') H.hero.push({ eyebrow: '', title: 'Novo *destaque*', subtitle: '', image: '', buttonText: 'Ver peças', buttonLink: 'catalogo', productId: '', productColor: '' });
      else if (a === 'hero-up') move(H.hero, i, -1);
      else if (a === 'hero-down') move(H.hero, i, 1);
      else if (a === 'hero-del') { if (!await ask('Excluir este banner?')) return; H.hero.splice(i, 1); }
      else if (a === 'perk-add') H.perks.push({ icon: 'sparkle', title: '', text: '' });
      else if (a === 'perk-del') H.perks.splice(i, 1);
      else return;
      changed(); viewVitrine();
    });
  }

  /* ======================= 11 LOJA E CONTATO ======================= */
  function viewStore() {
    const main = fresh();
    main.innerHTML = `
      ${pageHead('Loja e contato', 'Depois de mexer, toque em <b>Salvar e publicar</b>.')}
      <section class="card"><h2 class="h-icon">${icon('whatsapp')} WhatsApp da loja</h2>
        <p class="card__hint">É para este número que os pedidos do site são enviados. Confira com atenção!</p>
        <div class="grid grid--2">
          <div class="field"><label>Número com DDD (só números)</label><input class="input input--lg" data-f="whatsappNumber" inputmode="numeric" placeholder="5541999998888"><small>Comece com 55 (Brasil). Ex.: (41) 99999-8888 → <b>5541999998888</b></small></div>
          <div class="field"><label>Como aparece escrito no site</label><input class="input input--lg" data-f="whatsappDisplay" placeholder="(41) 99999-8888"></div>
        </div>
        <button class="btn btn--ghost btn--sm" type="button" id="testWa" style="margin-top:12px">${icon('eye')}Testar: abrir conversa com este número</button>
      </section>

      <section class="card"><h2>Avisos do topo</h2>
        <p class="card__hint">Frases que aparecem na faixa rosa bem no alto do site, trocando sozinhas.</p>
        <div class="field"><label>Um aviso por linha</label><textarea class="textarea" data-f="announcement" data-t="lines"></textarea><small>Não prometa o que a loja não faz (frete grátis, parcelamento…).</small></div>
      </section>

      <section class="card"><h2>Redes sociais e atendimento</h2>
        <div class="grid grid--2">
          <div class="field"><label>Link do Instagram</label><input class="input" data-f="instagramUrl" inputmode="url" placeholder="https://www.instagram.com/sualoja/"><small>Pode colar o link do perfil ou digitar só o @.</small></div>
          <div class="field"><label>@ do Instagram</label><input class="input" data-f="instagramHandle" placeholder="@sualoja"></div>
          <div class="field"><label>Horário de atendimento</label><input class="input" data-f="serviceHours"></div>
          <div class="field"><label>Link do TikTok <small>(vazio = esconder)</small></label><input class="input" data-f="tiktokUrl" inputmode="url"></div>
          <div class="field"><label>E-mail <small>(vazio = esconder)</small></label><input class="input" data-f="email" inputmode="email"></div>
          <div class="field"><label>Endereço da loja física <small>(vazio = esconder)</small></label><input class="input" data-f="address"></div>
          <div class="field"><label>CNPJ <small>(aparece no rodapé · vazio = esconder)</small></label><input class="input" data-f="cnpj" inputmode="numeric" maxlength="18" placeholder="00.000.000/0000-00"></div>
          <div class="field"><label>Razão social <small>(opcional, aparece junto do CNPJ)</small></label><input class="input" data-f="companyName" maxlength="90" placeholder="Ex.: Maria Silva Moda LTDA"></div>
        </div>
      </section>

      <section class="card"><h2>Página "Sobre" (aparece na tela "Quem somos")</h2>
        <p class="card__hint">Deixe uma linha em branco entre os parágrafos.</p>
        <p class="label">Fotos da "Nossa história"</p>
        <div class="about-photos">
          <div><label class="upload upload--wide cat-photo" data-kind="about-main" title="Trocar foto">${data.config.about.photoMain ? imgEl(data.config.about.photoMain) : `${icon('camera')}<span>Foto principal</span>`}<input type="file" accept="image/*"></label>
            <small>Principal (em arco): a <b>arara</b> com as peças. Foto em pé.</small></div>
          <div><label class="upload upload--square cat-photo" data-kind="about-tag" title="Trocar foto">${data.config.about.photoTag ? imgEl(data.config.about.photoTag) : `${icon('camera')}<span>Foto pequena</span>`}<input type="file" accept="image/*"></label>
            <small>Pequena: a <b>etiqueta</b> da marca ou um detalhe de tecido.</small>
            ${data.config.about.photoMain || data.config.about.photoTag ? `<button class="btn btn--ghost btn--sm" type="button" id="aboutPhotosClear" style="margin-top:8px">${icon('trash')}Tirar as fotos</button>` : ''}</div>
        </div>
        <div class="field" style="margin-top:14px"><label>Nossa história</label><textarea class="textarea" style="min-height:150px" data-f="about.story"></textarea></div>
        <div class="field" style="margin-top:14px"><label>Trocas e devoluções</label><textarea class="textarea" style="min-height:130px" data-f="about.exchangePolicy"></textarea></div>
      </section>

      <details class="card more">
        <summary>${icon('plus')}<span><b>Configurações avançadas</b> <small>nome da loja, mensagens automáticas, domínio</small></span></summary>
        <div class="grid grid--2" style="margin-top:14px">
          <div class="field"><label>Nome da loja</label><input class="input" data-f="storeName" maxlength="40"></div>
          <div class="field"><label>Frase da marca (rodapé)</label><input class="input" data-f="tagline" maxlength="80"></div>
        </div>
        <div class="field" style="margin-top:14px"><label>Endereço do site</label><input class="input" data-f="siteUrl" placeholder="https://www.sualoja.com.br" inputmode="url"><small>Usado nos links das peças enviados no WhatsApp, no Google (sitemap) e na prévia ao compartilhar o link.</small></div>
        <div class="field" style="margin-top:14px"><label>Google Analytics <small>(opcional)</small></label><input class="input" data-f="gaId" placeholder="G-ABC123XYZ" maxlength="24" autocapitalize="characters"><small>Código "ID da métrica" do Google Analytics 4. Preenchido, o site mostra o aviso de cookies e só mede as visitas de quem aceitar.</small></div>
        <p class="label" style="margin-top:18px">Mensagens automáticas do WhatsApp <span class="muted small">({loja} vira o nome da loja)</span></p>
        <div class="grid" style="margin-top:8px">
          <div class="field"><label>Começo da mensagem de pedido</label><input class="input" data-f="whatsappGreeting"></div>
          <div class="field"><label>Botão "Falar no WhatsApp"</label><input class="input" data-f="whatsappDefaultMessage"></div>
          <div class="field"><label>Botão da Lista VIP</label><input class="input" data-f="whatsappVipMessage"></div>
          <div class="field"><label>Observação no fim do pedido</label><input class="input" data-f="orderFooterNote"></div>
        </div>
        <label class="switch" style="margin-top:8px"><span><b>Pedir nome e observações na sacola</b></span><input type="checkbox" data-f="askCustomerName" data-t="bool"></label>
        <div class="field" style="max-width:240px;margin-top:8px"><label>Peças por página no catálogo</label><input class="input" type="number" min="4" max="60" data-f="productsPerPage" data-t="int"></div>
      </details>`;
    bindFields(main, data.config, (el, e) => {
      if (el.dataset.f === 'whatsappNumber') el.classList.toggle('is-invalid', !/^\d{12,13}$/.test(el.value.replace(/\D/g, '')));
      // Ao sair do campo: completa o link do Instagram (aceita "@loja", "instagram.com/loja" ou o link inteiro)
      if (e.type === 'change' && el.dataset.f === 'instagramUrl') {
        const url = instagramLink(el.value);
        el.value = url; data.config.instagramUrl = url;
        const user = (url.match(/instagram\.com\/([\w.]+)/) || [])[1];
        if (user && !data.config.instagramHandle) { data.config.instagramHandle = '@' + user; $('[data-f="instagramHandle"]', main).value = '@' + user; }
      }
      // CNPJ: deixa no formato 00.000.000/0000-00 quando tiver os 14 números
      if (e.type === 'change' && el.dataset.f === 'cnpj') {
        const d = el.value.replace(/\D/g, '');
        if (d.length === 14) { el.value = d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5'); data.config.cnpj = el.value; }
      }
      if (e.type === 'change' && el.dataset.f === 'gaId') { el.value = el.value.trim().toUpperCase(); data.config.gaId = el.value; }
      if (e.type === 'change' && el.dataset.f === 'siteUrl' && el.value.trim() && !/^https?:\/\//i.test(el.value.trim())) { el.value = 'https://' + el.value.trim().replace(/\/+$/, ''); data.config.siteUrl = el.value; }
      changed();
    });
    // Fotos da "Nossa história" (arara e etiqueta)
    bindUploads(main, async (ds, files) => {
      const A = data.config.about;
      if (ds.kind === 'about-main') A.photoMain = await processImage(files[0], 'product', 'nossa-historia');
      if (ds.kind === 'about-tag') A.photoTag = await processImage(files[0], 'square', 'etiqueta');
      changed(); viewStore(); toast('Foto trocada. Toque em "Salvar e publicar".');
    });
    $('#aboutPhotosClear', main)?.addEventListener('click', async () => {
      if (!await ask('Tirar as fotos da "Nossa história"? No site voltam os desenhos de exemplo.', { ok: 'Sim, tirar', danger: true })) return;
      data.config.about.photoMain = ''; data.config.about.photoTag = '';
      changed(); viewStore();
    });
    $('#testWa', main).addEventListener('click', () => {
      const n = String(data.config.whatsappNumber || '').replace(/\D/g, '');
      if (!/^\d{12,13}$/.test(n)) { toast('Número incompleto. Use 55 + DDD + número.', 'err'); return; }
      window.open(`https://wa.me/${n}?text=${encodeURIComponent('Teste do painel da loja')}`, '_blank', 'noopener');
    });
  }

  /* ======================= 11b LINK NA BIO ======================= */
  /* A página /links é montada por ../assets/js/pages/linkbio.js. A prévia é a própria página num
     <iframe>, que recebe os dados ainda não salvos por postMessage (sem duplicar a montagem). */
  const LB_TYPES = {
    announcement: ['Faixa de aviso', 'help', 'Frase em destaque no alto da página'],
    whatsapp: ['Botão do WhatsApp', 'whatsapp', 'Botão principal: abre a conversa com a loja'],
    vip: ['Botão do grupo VIP', 'star', 'Convite para o grupo de novidades'],
    link: ['Botão de link', 'link', 'Leva para uma página do site ou outro endereço'],
    cards: ['Cartões de destaque', 'image', 'Duas fotos grandes com link (ex.: Mais vendidos e Sale)'],
    products: ['Vitrine de peças', 'bag', 'Peças marcadas como "Mais vendido"'],
    perks: ['Diferenciais', 'check', 'Os 4 itens de "Página inicial → Diferenciais"'],
    instagram: ['Fotos do Instagram', 'camera', 'As 3 fotos de "Página inicial → Instagram"'],
    footer: ['Rodapé', 'store', 'Endereço, horário e CNPJ (de "Loja e contato")']
  };
  const lbKey = (b) => (b.type === 'button' ? b.kind : b.type);
  const lbFixed = (b) => b.type === 'announcement' || b.type === 'footer'; // aparecem sempre no topo / no fim
  let lbPreviewTimer = null;
  function viewLinkBio() {
    const main = fresh();
    if (!data.config.linkbio && window.LinkBio) data.config.linkbio = clone(window.LinkBio.settings(data.config));
    const C = data.config;
    const L = C.linkbio;
    if (!L) { main.innerHTML = `<div class="notice notice--err">${icon('alert')}<div>Não foi possível carregar o módulo do link na bio. Recarregue a página.</div></div>`; return; }
    const pageUrl = (C.siteUrl ? C.siteUrl.replace(/\/+$/, '') + '/' : new URL('../', location.href).href) + 'links';
    main.innerHTML = `
      <a class="back hide-desk" href="#mais">${icon('back')}Voltar</a>
      ${pageHead('Link na bio', 'A página de links para colocar no Instagram e no TikTok. Usa os dados da loja: mudou o WhatsApp em "Loja e contato", muda aqui também.')}
      <div class="lbx">
        <div class="lbx__edit" id="lbEdit"></div>
        <aside class="lbx__preview" aria-label="Prévia">
          <div class="phone"><iframe id="lbFrame" src="../links?preview=1" title="Prévia da página de links" loading="lazy"></iframe></div>
          <p class="help" style="text-align:center">Prévia ao vivo (antes de salvar). Os botões não abrem aqui.</p>
        </aside>
      </div>`;
    const frame = $('#lbFrame', main);
    const post = () => {
      clearTimeout(lbPreviewTimer);
      lbPreviewTimer = setTimeout(() => {
        try { frame.contentWindow.postMessage({ type: 'sdm-linkbio', config: clone(C), products: clone(data.products) }, location.origin); } catch (e) { /* prévia indisponível */ }
      }, 150);
    };
    window.onmessage = (e) => { if (e.origin === location.origin && e.data && e.data.type === 'sdm-linkbio-ready') post(); };
    frame.addEventListener('load', post);

    const edit = $('#lbEdit', main);
    const draw = () => {
      const waMsg = (b) => String(b.message || C.whatsappDefaultMessage || '').replace(/\{loja\}/g, C.storeName || '');
      const vipDest = /^https:\/\/\S+$/.test(C.home.vipLink || '') ? `o grupo: <b>${esc(C.home.vipLink)}</b>` : 'uma conversa com a loja (o link do grupo está vazio)';
      const blockForm = (b, i) => {
        const p = `blocks.${i}`;
        const k = lbKey(b);
        const badge = `<div class="field"><label>Selo no botão <small>(opcional)</small></label><select class="select" data-f="${p}.badge"><option value="">Nenhum</option><option>Novo</option><option>Sale</option><option>Promo</option></select></div>`;
        if (k === 'whatsapp') return `
          <div class="grid grid--2"><div class="field"><label>Texto do botão</label><input class="input" data-f="${p}.label" maxlength="40"></div>
            <div class="field"><label>Texto menor</label><input class="input" data-f="${p}.sublabel" maxlength="80"></div></div>
          <div class="field"><label>Mensagem que já vai escrita <small>(vazio = a mensagem padrão da loja)</small></label><textarea class="textarea" data-f="${p}.message" maxlength="400" placeholder="${esc(C.whatsappDefaultMessage || '')}"></textarea></div>
          <p class="help lb-wa-preview">Chega assim: <b>“${esc(waMsg(b))}”</b></p>
          <p class="help">Número: <b>${esc(C.whatsappDisplay || C.whatsappNumber || '—')}</b> · <a href="#loja">Editar em Loja e contato</a></p>`;
        if (k === 'vip') return `
          <div class="grid grid--2"><div class="field"><label>Texto do botão</label><input class="input" data-f="${p}.label" maxlength="40"></div>
            <div class="field"><label>Texto menor <small>(vazio = começo do texto da Lista VIP)</small></label><input class="input" data-f="${p}.sublabel" maxlength="80"></div></div>
          <p class="help">Abre ${vipDest} · <a href="#vitrine">Editar em Página inicial → Lista VIP</a></p>`;
        if (k === 'link') return `
          <div class="grid grid--2"><div class="field"><label>Texto do botão</label><input class="input" data-f="${p}.label" maxlength="40"></div>
            <div class="field"><label>Texto menor <small>(opcional)</small></label><input class="input" data-f="${p}.sublabel" maxlength="80"></div></div>
          <div class="grid grid--2"><div class="field"><label>Leva para</label><input class="input" data-f="${p}.link" list="lbLinks" placeholder="Escolha ou cole https://…"><small>Escolha uma página da loja ou cole um endereço (ex.: Google Maps).</small></div>${badge}</div>`;
        if (k === 'cards') return (b.items || []).map((c, j) => `
          <div class="lb-carditem">
            <label class="upload upload--wide cat-photo" data-kind="lb-card" data-i="${i}" data-j="${j}" title="Trocar foto">${c.image ? imgEl(c.image) : `${icon('camera')}<span>Foto</span>`}<input type="file" accept="image/*"></label>
            <div class="grid">
              <div class="field"><label>Título</label><input class="input" data-f="${p}.items.${j}.title" maxlength="40"></div>
              <div class="field"><label>Texto do botão</label><input class="input" data-f="${p}.items.${j}.label" maxlength="24"></div>
              <div class="field"><label>Leva para</label><input class="input" data-f="${p}.items.${j}.link" list="lbLinks"></div>
            </div></div>`).join('') + '<p class="help">Sem foto própria, usa as fotos dos banners da página inicial.</p>';
        if (k === 'products') return `<div class="field" style="max-width:240px"><label>Quantas peças mostrar</label><select class="select" data-f="${p}.limit" data-t="int">${[2, 4, 6].map((n) => `<option value="${n}">${n}</option>`).join('')}</select></div>
          <p class="help">Mostra as peças com o selo ou a chave de <b>Mais vendido</b> que tiverem estoque. Hoje são ${data.products.filter((x) => x.badge === 'bestseller' || x.bestseller).length}.</p>`;
        if (k === 'announcement') return `<div class="field"><label>Frase <small>(vazio = o primeiro aviso do topo do site)</small></label><input class="input" data-f="${p}.text" maxlength="80" placeholder="${esc((C.announcement || [])[0] || '')}"></div>`;
        if (k === 'perks') return '<p class="help">Edite em <a href="#vitrine">Página inicial → Diferenciais</a>.</p>';
        if (k === 'instagram') return '<p class="help">Edite as fotos em <a href="#vitrine">Página inicial → Fotos do Instagram</a> e o perfil em <a href="#loja">Loja e contato</a>.</p>';
        return '<p class="help">Endereço, horário, CNPJ e razão social vêm de <a href="#loja">Loja e contato</a>.</p>';
      };
      const customCount = L.blocks.filter((b) => b.type === 'button' && b.kind === 'link').length;
      edit.innerHTML = `
        <section class="card">
          <label class="switch"><span><b>Página de links ativa</b><span class="muted small">Desligada, quem abrir o link vê um aviso e um botão para o site.</span></span><input type="checkbox" data-f="enabled" data-t="bool"></label>
          <div class="field" style="margin-top:8px"><label>Endereço para colocar na bio</label>
            <div class="size-add"><input class="input" id="lbUrl" value="${esc(pageUrl)}" readonly style="flex:1;width:auto"><button class="btn btn--ghost btn--sm" type="button" id="lbCopy">${icon('copy')}Copiar link</button><a class="btn btn--ghost btn--sm" href="${esc(pageUrl)}" target="_blank" rel="noopener">${icon('eye')}Abrir</a></div>
            <small>O endereço é fixo (/links): pode colocar no Instagram sem medo de mudar.</small></div>
        </section>

        <section class="card"><h2>Perfil</h2>
          <div class="lb-profile-edit">
            <label class="upload upload--square cat-photo" data-kind="lb-avatar" title="Trocar foto">${imgEl(L.avatar || '../assets/img/brand/icon-192.png')}<input type="file" accept="image/*"></label>
            <div class="grid">
              <div class="field"><label>Nome</label><input class="input" data-f="headline" maxlength="40" placeholder="${esc(C.storeName)}"></div>
              <div class="field"><label>Frase</label><input class="input" data-f="bio" maxlength="90" placeholder="${esc(C.tagline || '')}"></div>
              <div class="field"><label>Linha de apoio</label><input class="input" data-f="subline" maxlength="40" placeholder="Curitiba e Região"></div>
            </div>
          </div>
          ${L.avatar ? `<button class="btn btn--ghost btn--sm" type="button" data-act="avatar-reset">${icon('trash')}Voltar ao ícone da marca</button>` : '<p class="help">Sem foto própria, usa o ícone da marca.</p>'}
          <p class="label" style="margin-top:14px">Ícones das redes</p>
          <label class="switch"><span><b>Instagram</b><span class="muted small">${esc(C.instagramHandle || 'não preenchido')}</span></span><input type="checkbox" data-f="socials.instagram" data-t="bool"></label>
          <label class="switch"><span><b>TikTok</b><span class="muted small">${C.tiktokUrl ? esc(C.tiktokUrl) : 'não preenchido (não aparece)'}</span></span><input type="checkbox" data-f="socials.tiktok" data-t="bool"></label>
          <label class="switch"><span><b>E-mail</b><span class="muted small">${C.email ? esc(C.email) : 'não preenchido (não aparece)'}</span></span><input type="checkbox" data-f="socials.email" data-t="bool"></label>
          <p class="help"><a href="#loja">Editar redes e contatos em Loja e contato</a></p>
        </section>

        <section class="card"><h2>O que aparece na página</h2>
          <p class="card__hint">Ligue ou desligue cada parte, mude a ordem com as setas e toque em <b>Editar</b> para trocar os textos. A faixa de aviso fica sempre no alto e o rodapé, no fim.</p>
          <datalist id="lbLinks">${linkOptions().map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</datalist>
          <div class="lbb-list">${L.blocks.map((b, i) => {
            const [name, ic, desc] = LB_TYPES[lbKey(b)] || ['Bloco', 'dots', ''];
            const title = b.type === 'button' ? (b.label || name) : name;
            return `<div class="lbb${b.visible === false ? ' is-off' : ''}">
              <div class="lbb__head">
                <span class="lbb__ic">${icon(ic)}</span>
                <div class="lbb__txt"><b>${esc(title)}</b><small>${b.type === 'button' ? esc(name) + ' · ' : ''}${esc(desc)}</small></div>
                <label class="switch switch--sm" title="Mostrar na página"><input type="checkbox" data-f="blocks.${i}.visible" data-t="bool" aria-label="Mostrar ${esc(title)}"></label>
              </div>
              <div class="lbb__actions">
                ${lbFixed(b) ? '' : `<button class="icon-btn" type="button" data-act="up" data-i="${i}" aria-label="Subir">${icon('up')}</button><button class="icon-btn" type="button" data-act="down" data-i="${i}" aria-label="Descer">${icon('down')}</button>`}
                ${/^botao-/.test(b.id) ? `<button class="icon-btn icon-btn--danger" type="button" data-act="del" data-i="${i}" aria-label="Excluir botão">${icon('trash')}</button>` : ''}
                <details class="lbb__edit" data-fold="lb:${esc(b.id)}"><summary>Editar</summary><div class="lbb__form">${blockForm(b, i)}</div></details>
              </div>
            </div>`;
          }).join('')}</div>
          ${customCount < 13 ? `<button class="btn" type="button" data-act="add" style="margin-top:12px">${icon('plus')}Adicionar botão</button>` : '<p class="help">Limite de 12 botões personalizados.</p>'}
        </section>

        <section class="card"><h2>Aparência</h2>
          <p class="label">Fundo</p>
          <div class="seg">${[['claro', 'Claro'], ['rosa', 'Rosa da marca']].map(([v, l]) => `<label class="seg__opt"><input type="radio" name="lbStyle" value="${v}" data-f="theme.style" data-t="radio"><span>${l}</span></label>`).join('')}</div>
          <p class="label" style="margin-top:12px">Formato dos botões</p>
          <div class="seg">${[['pill', 'Pílula'], ['rounded', 'Arredondado'], ['square', 'Quadrado']].map(([v, l]) => `<label class="seg__opt"><input type="radio" name="lbShape" value="${v}" data-f="theme.buttonShape" data-t="radio"><span>${l}</span></label>`).join('')}</div>
        </section>

        <section class="card"><h2 class="h-icon">${icon('star')} Cliques</h2>
          <div id="lbStats"><p class="help">Carregando…</p></div>
        </section>`;
      // Lembra o que estava aberto para editar
      $$('details[data-fold]', edit).forEach((d) => { if (openFolds.has(d.dataset.fold)) d.open = true; d.addEventListener('toggle', () => (d.open ? openFolds.add(d.dataset.fold) : openFolds.delete(d.dataset.fold))); });
      bindFields(edit, L, (el) => {
        if (/^blocks\.\d+\.message$/.test(el.dataset.f)) { const b = getPath(L, el.dataset.f.replace(/\.message$/, '')); const out = el.closest('.lbb__form').querySelector('.lb-wa-preview b'); if (out) out.textContent = `“${String(b.message || C.whatsappDefaultMessage || '').replace(/\{loja\}/g, C.storeName || '')}”`; }
        if (/\.visible$/.test(el.dataset.f)) el.closest('.lbb').classList.toggle('is-off', !el.checked);
        changed(); post();
      });
      loadStats();
    };
    const loadStats = async () => {
      const box = $('#lbStats', edit);
      if (!box) return;
      try {
        const r = await api('linkbio_stats');
        const names = {};
        L.blocks.forEach((b) => { names[b.id] = b.type === 'button' ? b.label : (LB_TYPES[lbKey(b)] || [b.id])[0]; (b.items || []).forEach((c, j) => { names[`${b.id}-${j}`] = `Cartão: ${c.title}`; }); });
        Object.assign(names, { instagram: 'Instagram', tiktok: 'TikTok', email: 'E-mail', site: 'Nome da loja (rodapé)' });
        const ids = [...new Set([...Object.keys(r.d30), ...Object.keys(r.d7)])];
        box.innerHTML = ids.length ? `<table class="lb-stats"><thead><tr><th>Botão</th><th>7 dias</th><th>30 dias</th></tr></thead><tbody>${ids.map((id) => `<tr><td>${esc(names[id] || id)}</td><td>${r.d7[id] || 0}</td><td>${r.d30[id] || 0}</td></tr>`).join('')}</tbody></table>`
          : '<p class="help">Ainda não há cliques. Assim que alguém tocar nos botões da página, a contagem aparece aqui.</p>';
      } catch (e) { box.innerHTML = '<p class="help">A contagem de cliques aparece quando o site estiver na hospedagem.</p>'; }
    };
    draw();
    bindUploads(edit, async (ds, files) => {
      if (ds.kind === 'lb-avatar') L.avatar = await processImage(files[0], 'square', 'linkbio-perfil');
      if (ds.kind === 'lb-card') L.blocks[Number(ds.i)].items[Number(ds.j)].image = await processImage(files[0], 'banner', 'linkbio-destaque');
      changed(); draw(); post(); toast('Foto trocada. Toque em "Salvar e publicar".');
    });
    $('#lbCopy', edit).addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(pageUrl); toast('Link copiado! Cole na bio do Instagram ou do TikTok.'); }
      catch (e) { $('#lbUrl', edit).select(); toast('Selecione e copie o endereço.', 'err'); }
    });
    edit.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-act]');
      if (!b) return;
      const i = Number(b.dataset.i);
      const a = b.dataset.act;
      if (a === 'up' || a === 'down') {
        // Pula a faixa de aviso e o rodapé, que têm lugar fixo
        let j = i + (a === 'up' ? -1 : 1);
        while (L.blocks[j] && lbFixed(L.blocks[j])) j += a === 'up' ? -1 : 1;
        if (!L.blocks[j]) return;
        [L.blocks[i], L.blocks[j]] = [L.blocks[j], L.blocks[i]];
      } else if (a === 'del') {
        if (!await ask(`Excluir o botão "${L.blocks[i].label}"?`)) return;
        L.blocks.splice(i, 1);
      } else if (a === 'add') {
        const id = 'botao-' + Math.random().toString(36).slice(2, 8);
        const at = L.blocks.findIndex((x) => x.type === 'cards' || x.type === 'products' || x.type === 'footer');
        L.blocks.splice(at < 0 ? L.blocks.length : at, 0, { id, type: 'button', kind: 'link', label: 'Novo botão', sublabel: '', link: 'sobre', badge: '', visible: true });
        openFolds.add('lb:' + id);
        toast('Botão criado. Escolha o texto e para onde ele leva.');
      } else if (a === 'avatar-reset') {
        L.avatar = '';
      } else return;
      changed(); draw(); post();
    });
  }

  /* ======================= 12 MAIS (celular) ======================= */
  function viewMore() {
    const main = fresh();
    main.innerHTML = `
      ${pageHead('Mais opções', '')}
      <div class="quick quick--list">
        <a class="quick__item" href="#linkbio">${icon('link')}<b>Link na bio</b><span>Página de links do Instagram e do TikTok</span></a>
        <a class="quick__item" href="#categorias">${icon('tag')}<b>Categorias</b><span>Vestidos, Blusas… nomes, fotos e ordem</span></a>
        <a class="quick__item" href="#medidas">${icon('ruler')}<b>Tabelas de medidas</b><span>Busto, cintura e quadril por tamanho</span></a>
        <a class="quick__item" href="#conta">${icon('history')}<b>Histórico</b><span>Voltar a loja como estava antes</span></a>
        ${isAdmin() ? `<a class="quick__item" href="#conta">${icon('user')}<b>Pessoas com acesso</b><span>Adicionar ou tirar quem mexe no painel</span></a>` : ''}
        <a class="quick__item" href="#conta">${icon('lock')}<b>Senha e conta</b><span>Trocar senha ou sair</span></a>
        <a class="quick__item" href="../index.html" target="_blank" rel="noopener">${icon('eye')}<b>Ver meu site</b><span>Abre em outra aba</span></a>
      </div>`;
  }

  /* ======================= 13 CATEGORIAS ======================= */
  /* Ícones prontos de categoria (assets/img/categories). A ordem importa:
     os mais específicos vêm antes (ex.: "Vestidos de festa" antes de "Vestidos"). */
  const CAT_ICONS = [
    { file: 'festa', label: 'Vestidos de festa', words: ['festa', 'longo', 'gala', 'madrinha'] },
    { file: 'moda-praia', label: 'Moda praia', words: ['praia', 'biquini', 'maio', 'beach'] },
    { file: 'moda-intima', label: 'Moda íntima', words: ['intima', 'lingerie', 'sutia', 'calcinha'] },
    { file: 'calcados', label: 'Calçados', words: ['calcado', 'sapato', 'sandalia', 'tenis', 'bota', 'salto', 'rasteir', 'scarpin', 'chinelo'] },
    { file: 'jeans', label: 'Jeans', words: ['jeans'] },
    { file: 'kimonos', label: 'Kimonos e saídas', words: ['kimono', 'quimono', 'saida'] },
    { file: 'macacoes', label: 'Macacões', words: ['macac', 'macaqu', 'jardineira'] },
    { file: 'conjuntos', label: 'Conjuntos', words: ['conjunto'] },
    { file: 'pijamas', label: 'Pijamas', words: ['pijama', 'camisola', 'sleep', 'noite'] },
    { file: 'fitness', label: 'Fitness', words: ['fitness', 'academia', 'legging', 'esport', 'treino'] },
    { file: 'bodies', label: 'Bodies', words: ['body', 'bodies'] },
    { file: 'alfaiataria', label: 'Alfaiataria', words: ['alfaiataria', 'blazer', 'terno', 'social'] },
    { file: 'jaquetas', label: 'Jaquetas e casacos', words: ['jaqueta', 'casaco', 'colete', 'sobretudo', 'moletom', 'agasalho', 'inverno'] },
    { file: 'trico', label: 'Tricô e malhas', words: ['trico', 'malha', 'sueter', 'cardig'] },
    { file: 'camisas', label: 'Camisas', words: ['camisa'] },
    { file: 'cropped', label: 'Cropped', words: ['cropped', 'top'] },
    { file: 'blusas', label: 'Blusas', words: ['blusa', 'regata', 'camiset', 't-shirt', 'bata'] },
    { file: 'shorts', label: 'Shorts', words: ['short', 'bermuda'] },
    { file: 'calcas', label: 'Calças', words: ['calca', 'pantalona'] },
    { file: 'saias', label: 'Saias', words: ['saia'] },
    { file: 'vestidos', label: 'Vestidos', words: ['vestido'] },
    { file: 'bolsas', label: 'Bolsas', words: ['bolsa', 'carteira', 'mochila', 'necessaire', 'clutch'] },
    { file: 'bijuterias', label: 'Bijuterias', words: ['bijou', 'bijuteria', 'joia', 'colar', 'brinco', 'anel', 'pulseira', 'semijoia'] },
    { file: 'acessorios', label: 'Acessórios', words: ['acessorio', 'cinto', 'chapeu', 'oculos', 'lenco', 'bone'] },
    { file: 'sale', label: 'Sale', words: ['sale', 'promo', 'liquida', 'outlet', 'bazar'] },
    { file: 'generica', label: 'Outros', words: [] }
  ];
  const catIconPath = (file) => `assets/img/categories/${file}.svg`;
  /** Escolhe o ícone pronto pelo nome da categoria (ou o cabide neutro) */
  function iconForLabel(label) {
    const n = ' ' + slug(label).replace(/-/g, ' ') + ' ';
    const hit = CAT_ICONS.find((c) => c.words.some((w) => n.includes(w)));
    return hit || CAT_ICONS[CAT_ICONS.length - 1];
  }
  /** Janela com todos os ícones prontos. Retorna o caminho escolhido ou null. */
  function pickCatIcon(current) {
    return new Promise((resolve) => {
      const dlg = document.createElement('dialog');
      dlg.className = 'dialog dialog--icons';
      const list = [...CAT_ICONS].sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
      dlg.innerHTML = `<div class="dialog__box">
        <h2>Imagem da categoria</h2>
        <p class="muted small">Toque no desenho que combina com a categoria ou envie uma foto sua.</p>
        <button type="button" class="btn btn--ghost icon-upload" data-upload>${icon('camera')}Enviar uma foto minha</button>
        <div class="icon-grid">${list.map((c) => `
          <button type="button" class="icon-pick${catIconPath(c.file) === current ? ' is-current' : ''}" data-file="${c.file}">
            ${imgEl(catIconPath(c.file))}<span>${esc(c.label)}</span></button>`).join('')}</div>
        <div class="dialog__actions"><button type="button" class="btn btn--ghost" data-r="0">Cancelar</button></div>
      </div>`;
      let answer = null;
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg || e.target.closest('[data-r="0"]')) { dlg.close(); return; }
        if (e.target.closest('[data-upload]')) { answer = 'upload'; dlg.close(); return; }
        const b = e.target.closest('[data-file]');
        if (b) { answer = catIconPath(b.dataset.file); dlg.close(); }
      });
      dlg.addEventListener('close', () => resolve(answer));
      openModal(dlg);
    });
  }

  function viewCategories() {
    const main = fresh();
    const count = (k) => data.products.filter((p) => p.category === k).length;
    main.innerHTML = `
      <a class="back hide-desk" href="#mais">${icon('back')}Voltar</a>
      ${pageHead('Categorias', 'Aparecem no menu do site e nos círculos da página inicial.')}
      <section class="card">
        ${data.categories.map((c, i) => `
          <div class="cat-row">
            <label class="upload upload--square cat-photo" data-i="${i}" title="Trocar a foto">${c.image ? imgEl(c.image) : `${icon('camera')}<span>Foto</span>`}<input type="file" accept="image/*"></label>
            <div class="field"><label for="c-${i}">${c.special ? 'Promoções (automática)' : `${count(c.key)} peça(s)`}</label><input class="input" id="c-${i}" data-f="${i}.label" maxlength="30"></div>
            <div class="actions">
              <button class="btn btn--ghost btn--sm" type="button" data-act="icons" data-i="${i}">${icon('image')}Ícones</button>
              <button class="icon-btn" type="button" data-act="up" data-i="${i}" aria-label="Subir">${icon('up')}</button>
              <button class="icon-btn" type="button" data-act="down" data-i="${i}" aria-label="Descer">${icon('down')}</button>
              ${c.special ? '' : `<button class="icon-btn icon-btn--danger" type="button" data-act="del" data-i="${i}" aria-label="Excluir">${icon('trash')}</button>`}
            </div>
          </div>`).join('')}
        <div class="size-add" style="margin-top:12px">
          <input class="input" id="newcat" placeholder="Nova categoria (ex.: Moda praia)" style="flex:1;width:auto" maxlength="30" aria-label="Nome da nova categoria">
          <button class="btn" type="button" data-act="add">${icon('plus')}Criar</button>
        </div>
        <p class="help" style="margin-top:10px">Ao criar uma categoria, o ícone já vem escolhido pelo nome. Para trocar, toque na imagem (ou em <b>Ícones</b>): escolha um dos desenhos prontos ou envie uma foto sua — ela aparece redonda no site, então use uma foto quadrada com a peça no centro.</p>
      </section>`;
    bindFields(main, data.categories, () => changed());
    bindUploads(main, async (ds, files) => {
      const i = Number(ds.i);
      data.categories[i].image = await processImage(files[0], 'square', data.categories[i].key);
      changed(); viewCategories(); toast('Foto trocada. Toque em "Salvar e publicar".');
    });
    /* Abre a janela de imagens; "Enviar uma foto minha" abre a escolha de arquivo */
    async function chooseCatImage(i) {
      const chosen = await pickCatIcon(data.categories[i].image);
      if (chosen === 'upload') {
        const box = $(`.cat-photo[data-i="${i}"]`, main);
        if (box) { box.dataset.allowFile = '1'; $('input[type=file]', box).click(); }
        return;
      }
      if (!chosen || chosen === data.categories[i].image) return;
      data.categories[i].image = chosen;
      changed(); viewCategories(); toast('Imagem trocada. Toque em "Salvar e publicar".');
    }
    // Tocar na foto da categoria abre a janela com as opções (em vez de ir direto aos arquivos)
    main.addEventListener('click', (ev) => {
      const box = ev.target.closest('.cat-photo');
      if (!box) return;
      if (box.dataset.allowFile) { delete box.dataset.allowFile; return; } // veio do botão "Enviar uma foto minha"
      ev.preventDefault();
      chooseCatImage(Number(box.dataset.i));
    });
    main.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-act]');
      if (!b) return;
      const i = Number(b.dataset.i);
      if (b.dataset.act === 'icons') { chooseCatImage(i); return; }
      if (b.dataset.act === 'up') move(data.categories, i, -1);
      if (b.dataset.act === 'down') move(data.categories, i, 1);
      if (b.dataset.act === 'del') {
        const c = data.categories[i];
        if (count(c.key)) { toast(`"${c.label}" tem ${count(c.key)} peça(s). Mude a categoria delas antes de excluir.`, 'err'); return; }
        if (!await ask(`Excluir a categoria "${c.label}"?`)) return;
        data.categories.splice(i, 1);
      }
      if (b.dataset.act === 'add') {
        const label = $('#newcat', main).value.trim();
        if (!label) { $('#newcat', main).focus(); return; }
        let key = slug(label), n = 2;
        while (data.categories.some((c) => c.key === key)) key = `${slug(label)}-${n++}`;
        const saleIdx = data.categories.findIndex((c) => c.special);
        const ic = iconForLabel(label);
        data.categories.splice(saleIdx < 0 ? data.categories.length : saleIdx, 0, { key, label, image: catIconPath(ic.file) });
        toast(ic.file === 'generica'
          ? 'Categoria criada. Toque em "Ícones" para escolher o desenho e salve.'
          : `Categoria criada com o ícone de "${ic.label}". Pode trocar em "Ícones". Depois, salve.`);
      }
      changed(); viewCategories();
    });
    main.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.id === 'newcat') { ev.preventDefault(); $('[data-act="add"]', main).click(); } });
  }

  /* ======================= 14 MEDIDAS ======================= */
  function viewMeasures() {
    const main = fresh();
    const used = (k) => data.products.filter((p) => p.measuresPreset === k).length;
    const keys = Object.keys(data.measures);
    main.innerHTML = `
      <a class="back hide-desk" href="#mais">${icon('back')}Voltar</a>
      ${pageHead('Tabelas de medidas', 'Cada tabela pode ser usada por várias peças. Mudou aqui, muda em todas.')}
      ${keys.map((k) => `
        <details class="card fold" data-fold="m:${esc(k)}"><summary><span><b>${esc(k)}</b><small>usada por ${used(k)} peça(s)</small></span>${icon('down')}</summary>
          <div class="fold__body">${measuresTable(data.measures[k], k, k)}
            <button class="btn btn--danger btn--sm" type="button" data-act="del-preset" data-k="${esc(k)}" style="margin-top:14px">${icon('trash')}Excluir tabela</button></div>
        </details>`).join('')}
      <section class="card"><h2>Nova tabela</h2>
        <div class="size-add"><input class="input" id="newpreset" placeholder="Ex.: Calça jeans" style="flex:1;width:auto" maxlength="30" aria-label="Nome da nova tabela"><button class="btn" type="button" data-act="add-preset">${icon('plus')}Criar</button></div>
      </section>`;
    $$('details[data-fold]', main).forEach((d) => { if (openFolds.has(d.dataset.fold)) d.open = true; d.addEventListener('toggle', () => (d.open ? openFolds.add(d.dataset.fold) : openFolds.delete(d.dataset.fold))); });
    bindFields(main, data.measures, () => changed());
    main.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-act]');
      if (!b) return;
      const k = b.dataset.k;
      if (b.dataset.act === 'meas-add-row') { const s = await askText('Nome do novo tamanho', { placeholder: 'ex.: M, XG, 46' }); if (!s) return; data.measures[k][s.trim()] = { busto: 0, cintura: 0, quadril: 0, comprimento: 0 }; }
      else if (b.dataset.act === 'meas-del-row') delete data.measures[k][b.dataset.size];
      else if (b.dataset.act === 'del-preset') {
        if (used(k)) { toast(`Esta tabela é usada por ${used(k)} peça(s). Troque a tabela delas antes.`, 'err'); return; }
        if (!await ask(`Excluir a tabela "${k}"?`)) return;
        delete data.measures[k];
      } else if (b.dataset.act === 'add-preset') {
        const name = $('#newpreset', main).value.trim();
        if (!name) return;
        const key = camel(name);
        if (data.measures[key]) { toast('Já existe uma tabela com esse nome.', 'err'); return; }
        data.measures[key] = { P: { busto: 0, cintura: 0, quadril: 0, comprimento: 0 }, M: { busto: 0, cintura: 0, quadril: 0, comprimento: 0 }, G: { busto: 0, cintura: 0, quadril: 0, comprimento: 0 } };
        openFolds.add('m:' + key);
      } else return;
      changed(); viewMeasures();
    });
  }

  /* ======================= 15 CONTA, HISTÓRICO E MANUTENÇÃO ======================= */
  async function viewAccount() {
    const main = fresh();
    main.innerHTML = `
      <a class="back hide-desk" href="#mais">${icon('back')}Voltar</a>
      ${pageHead('Conta e histórico', `Você entrou como <b>${esc(userName)}</b> <span class="role-pill role-pill--${role}">${ROLE_LABEL[role]}</span>`, `<button class="btn btn--ghost" type="button" id="logout">${icon('logout')}Sair</button>`)}
      ${isAdmin() ? `<section class="card"><h2 class="h-icon">${icon('user')} Pessoas com acesso ao painel</h2>
        <p class="card__hint"><b>Administrador</b> pode tudo, inclusive cadastrar pessoas e voltar versões. <b>Colaborador</b> cuida das peças, fotos, estoque, promoções e textos da loja.</p>
        <div id="people" class="plist"><div class="loading" style="min-height:60px"><div class="spinner"></div></div></div>
        <button class="btn" type="button" id="addPerson" style="margin-top:12px">${icon('plus')}Adicionar pessoa</button>
      </section>` : ''}
      <section class="card"><h2 class="h-icon">${icon('history')} ${isAdmin() ? 'Voltar como estava' : 'Últimas alterações'}</h2>
        <p class="card__hint">${isAdmin() ? 'Cada vez que alguém salva, a versão anterior fica guardada, com o nome de quem salvou. Se algo deu errado, escolha o horário e toque em <b>Voltar para esta</b>.' : 'Quem salvou e quando. Para desfazer uma versão inteira, peça a um administrador.'}</p>
        <div id="hist" class="plist"><div class="loading" style="min-height:80px"><div class="spinner"></div></div></div>
      </section>
      <section class="card"><h2 class="h-icon">${icon('lock')} Minha conta</h2>
        <form id="pwForm" class="grid grid--2" autocomplete="off">
          <div class="field"><label for="pw-name">Seu nome</label><input class="input" id="pw-name" value="${esc(userName)}" maxlength="60" autocomplete="name"></div>
          <div class="field"><label>Usuário para entrar</label><input class="input" value="${esc(user)}" disabled></div>
          <div class="field"><label for="pw-new">Nova senha <small>(deixe vazio para manter)</small></label><input class="input" id="pw-new" type="password" minlength="8" autocomplete="new-password"></div>
          <div class="field"><label for="pw-new2">Repita a nova senha</label><input class="input" id="pw-new2" type="password" minlength="8" autocomplete="new-password"></div>
          <div class="field"><label for="pw-cur">Sua senha atual <small>(para confirmar)</small></label><input class="input" id="pw-cur" type="password" required autocomplete="current-password"></div>
          <div style="align-self:end"><button class="btn" type="submit">Salvar</button></div>
        </form>
      </section>
      ${isAdmin() ? `<details class="card more"><summary>${icon('plus')}<span><b>Manutenção</b> <small>liberar espaço, cópia de segurança</small></span></summary>
        <div class="actions" style="margin-top:14px">
          <button class="btn btn--ghost" type="button" id="cleanup">${icon('broom')}Apagar fotos que não são usadas</button>
          <button class="btn btn--ghost" type="button" id="exportBk">${icon('download')}Baixar cópia dos dados</button>
          <label class="btn btn--ghost" style="cursor:pointer">${icon('upload')}Restaurar de uma cópia<input type="file" accept="application/json,.json" id="importBk" hidden></label>
        </div>
      </details>` : ''}`;
    $('#logout', main).addEventListener('click', async () => {
      if (isDirty() && !await ask('Há alterações não salvas. Sair mesmo assim?')) return;
      try { await api('logout', { json: {} }); } catch (e) { /* */ }
      baseline = JSON.stringify(data); showLogin('Você saiu do painel. Até logo!');
    });
    $('#pwForm', main).addEventListener('submit', async (e) => {
      e.preventDefault();
      if ($('#pw-new', main).value !== $('#pw-new2', main).value) { toast('As senhas novas não são iguais.', 'err'); return; }
      try {
        const r = await api('password', { json: { current: $('#pw-cur', main).value, name: $('#pw-name', main).value, password: $('#pw-new', main).value } });
        userName = r.name; toast($('#pw-new', main).value ? 'Senha trocada!' : 'Nome atualizado!'); viewAccount();
      } catch (err) { toast(err.message, 'err'); }
    });
    if (isAdmin()) bindPeople(main);
    if (!isAdmin()) { finishHistory(main); return; }
    $('#cleanup', main).addEventListener('click', async (e) => {
      if (!await ask('Apagar do servidor as fotos que não aparecem em nenhuma peça nem no histórico?')) return;
      const b = e.currentTarget; b.classList.add('is-loading');
      try { const r = await api('cleanup', { json: {} }); toast(r.removed ? `${r.removed} foto(s) apagada(s), ${(r.bytes / 1048576).toFixed(1)} MB liberados.` : 'Nenhuma foto sem uso encontrada.'); }
      catch (err) { toast(err.message, 'err'); }
      b.classList.remove('is-loading');
    });
    $('#exportBk', main).addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      a.download = `loja-copia-${today()}.json`; a.click();
    });
    $('#importBk', main).addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const d = JSON.parse(await f.text());
        if (!d.products || !d.config || !d.categories) throw new Error();
        if (!await ask('Substituir TODOS os dados da loja por esta cópia? O site muda na hora.')) return;
        const before = JSON.stringify(data);
        data = fixup(d);
        if (!(await saveNow('Cópia restaurada no site.'))) data = JSON.parse(before);
      } catch (err) { toast('Esse arquivo não é uma cópia válida.', 'err'); }
    });
    finishHistory(main);
  }

  /** Histórico: quem salvou e quando; administradores podem voltar uma versão */
  async function finishHistory(main) {
    try {
      const r = await api('history');
      const box = $('#hist', main);
      if (!box) return;
      const by = (n) => (n ? ` · por <b>${esc(n)}</b>` : '');
      const cur = r.current && r.current.savedAt ? `
        <div class="prow prow--hist prow--current">${icon('check')}
          <div><div class="prow__name">Versão no ar agora</div><div class="prow__meta">Salva ${esc(time(r.current.savedAt))}${by(r.current.savedBy)}</div></div></div>` : '';
      box.innerHTML = r.versions.length ? cur + r.versions.slice(0, 20).map((v) => `
        <div class="prow prow--hist">${icon('history')}
          <div><div class="prow__name">${esc(time(v.date))}</div><div class="prow__meta">Versão ${v.revision}${by(v.savedBy)}</div></div>
          ${isAdmin() ? `<button class="btn btn--ghost btn--sm" type="button" data-restore="${esc(v.name)}">Voltar para esta</button>` : ''}</div>`).join('')
        : '<div class="empty">Ainda não há versões anteriores. Elas aparecem aqui depois que você salvar algo.</div>';
      box.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-restore]');
        if (!b) return;
        if (isDirty()) { toast('Salve ou desfaça as alterações atuais antes.', 'err'); return; }
        if (!await ask('Voltar a loja inteira para esta versão? O site muda na hora (a versão atual também fica guardada).')) return;
        b.classList.add('is-loading');
        try { await api('restore', { json: { name: b.dataset.restore } }); await loadData(); toast('Pronto! A loja voltou para aquela versão.'); viewAccount(); }
        catch (err) { toast(err.message, 'err'); b.classList.remove('is-loading'); }
      });
    } catch (err) { const box = $('#hist', main); if (box) box.innerHTML = `<div class="notice notice--err">${esc(err.message)}</div>`; }
  }

  /* Pessoas com acesso (só administradores) */
  function bindPeople(main) {
    let people = [];
    const draw = () => {
      const box = $('#people', main);
      if (!box) return;
      box.innerHTML = people.map((p) => `
        <div class="prow prow--person">
          <span class="avatar" aria-hidden="true">${esc((p.name || p.user).trim().charAt(0).toUpperCase())}</span>
          <div><div class="prow__name">${esc(p.name)}${p.user.toLowerCase() === user.toLowerCase() ? ' <span class="muted small">(você)</span>' : ''}</div>
            <div class="prow__meta">Usuário: <b>${esc(p.user)}</b> · <span class="role-pill role-pill--${p.role}">${ROLE_LABEL[p.role] || p.role}</span>${p.lastLogin ? ` · último acesso ${esc(time(p.lastLogin))}` : ' · ainda não entrou'}</div></div>
          <div class="actions">
            <button class="btn btn--ghost btn--sm" type="button" data-person-edit="${esc(p.user)}">Editar</button>
            ${p.user.toLowerCase() === user.toLowerCase() ? '' : `<button class="icon-btn icon-btn--danger" type="button" data-person-del="${esc(p.user)}" aria-label="Remover acesso de ${esc(p.name)}">${icon('trash')}</button>`}
          </div>
        </div>`).join('');
    };
    const load = async () => {
      try { people = (await api('users')).users; draw(); }
      catch (err) { const box = $('#people', main); if (box) box.innerHTML = `<div class="notice notice--err">${esc(err.message)}</div>`; }
    };
    $('#addPerson', main).addEventListener('click', async () => { if (await personDialog(null)) load(); });
    $('#people', main).addEventListener('click', async (e) => {
      const ed = e.target.closest('[data-person-edit]');
      const del = e.target.closest('[data-person-del]');
      if (ed) { const p = people.find((x) => x.user === ed.dataset.personEdit); if (p && await personDialog(p)) { if (p.user.toLowerCase() === user.toLowerCase()) { const s = await api('session'); userName = s.name; role = s.role; viewAccount(); return; } load(); } }
      if (del) {
        const p = people.find((x) => x.user === del.dataset.personDel);
        if (!p || !await ask(`Tirar o acesso de ${p.name}?\n\nA pessoa sai do painel na hora e não consegue mais entrar. O que ela já salvou continua no site.`, { ok: 'Sim, tirar acesso' })) return;
        try { people = (await api('user_delete', { json: { user: p.user } })).users; draw(); toast(`${p.name} não tem mais acesso ao painel.`); }
        catch (err) { toast(err.message, 'err'); }
      }
    });
    load();
  }

  /** Senha provisória fácil de ditar (sem letras parecidas como l/1, O/0) */
  function makePassword() {
    const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const a = new Uint32Array(10); crypto.getRandomValues(a);
    return Array.from(a, (n) => chars[n % chars.length]).join('');
  }

  /** Janela para adicionar (p = null) ou editar uma pessoa. Resolve true se salvou. */
  function personDialog(p) {
    return new Promise((resolve) => {
      const isNew = !p;
      const dlg = document.createElement('dialog');
      dlg.className = 'dialog dialog--person';
      const roleOpt = (r, title, text) => `<label class="role-opt"><input type="radio" name="role" value="${r}"${(p ? p.role : 'editor') === r ? ' checked' : ''}><span><b>${title}</b><small>${text}</small></span></label>`;
      dlg.innerHTML = `<form class="dialog__box" autocomplete="off">
        <h2>${isNew ? 'Adicionar pessoa' : `Editar ${esc(p.name)}`}</h2>
        <div class="field"><label for="pd-name">Nome</label><input class="input" id="pd-name" maxlength="60" required value="${esc(p ? p.name : '')}" placeholder="Ex.: Ana (vendas)"></div>
        <div class="field"><label for="pd-user">Usuário para entrar <small>(sem espaços)</small></label><input class="input" id="pd-user" maxlength="60" required autocapitalize="none" spellcheck="false" value="${esc(p ? p.user : '')}"${isNew ? '' : ' disabled'} placeholder="ex.: ana"></div>
        <p class="label" style="margin-top:6px">Tipo de acesso</p>
        <div class="role-opts">
          ${roleOpt('editor', 'Colaborador', 'Peças, fotos, estoque, promoções e textos da loja.')}
          ${roleOpt('admin', 'Administrador', 'Tudo, inclusive cadastrar pessoas e voltar versões.')}
        </div>
        <div class="field" style="margin-top:6px"><label for="pd-pass">${isNew ? 'Senha' : 'Nova senha'} <small>${isNew ? '(mín. 8 caracteres)' : '(deixe vazio para manter a atual)'}</small></label>
          <div class="size-add"><input class="input" id="pd-pass" type="text" minlength="8" ${isNew ? 'required' : ''} autocomplete="new-password" spellcheck="false" style="flex:1;width:auto"><button class="btn btn--ghost btn--sm" type="button" id="pd-gen">${icon('key')}Gerar</button></div>
          <small>Passe a senha para a pessoa por um canal seguro. Ela pode trocar depois em <b>Conta e histórico</b>.</small></div>
        <div class="dialog__actions">
          <button type="button" class="btn btn--ghost" data-r="0">Cancelar</button>
          <button type="submit" class="btn">${isNew ? 'Adicionar' : 'Salvar'}</button>
        </div></form>`;
      let saved = false;
      dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-r="0"]')) dlg.close(); });
      $('#pd-gen', dlg).addEventListener('click', () => { $('#pd-pass', dlg).value = makePassword(); $('#pd-pass', dlg).select(); });
      $('#pd-user', dlg).addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\s+/g, '').toLowerCase(); });
      $('form', dlg).addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = $('button[type=submit]', dlg); btn.classList.add('is-loading');
        try {
          await api('user_save', { json: { isNew, user: isNew ? $('#pd-user', dlg).value.trim() : p.user, name: $('#pd-name', dlg).value, role: $('input[name=role]:checked', dlg).value, password: $('#pd-pass', dlg).value } });
          saved = true;
          toast(isNew ? `Pronto! ${$('#pd-name', dlg).value} já pode entrar no painel.` : 'Alterações salvas.');
          dlg.close();
        } catch (err) { toast(err.message, 'err'); btn.classList.remove('is-loading'); }
      });
      dlg.addEventListener('close', () => resolve(saved));
      openModal(dlg);
    });
  }

  /* ======================= 16 INICIALIZAÇÃO ======================= */
  async function loadData() {
    const r = await api('load');
    data = r.data ? fixup(r.data) : fromSiteFiles();
    revision = r.revision || 0;
    savedAt = r.savedAt;
    baseline = JSON.stringify(data);
    if (!r.data) await saveNow('Painel pronto! As peças da loja foram importadas.');
  }
  let started = false;
  async function startApp(u) {
    user = u.user; userName = u.name || u.user; role = u.role || "editor";
    $('#auth').hidden = true;
    $('#app').hidden = false;
    $('#view').innerHTML = '<div class="loading"><div class="spinner"></div><p>Carregando sua loja…</p></div>';
    try { await loadData(); } catch (e) { $('#view').innerHTML = `<div class="notice notice--err">${icon('alert')}<div>${esc(e.message)}</div></div>`; return; }
    $('#storeName').textContent = data.config.storeName || 'Minha loja';
    if (!started) {
      started = true;
      window.addEventListener('hashchange', route);
      $('#saveNowBtn').addEventListener('click', () => saveNow());
      $('#undoBtn').addEventListener('click', async () => { if (!await ask('Desfazer o que você mudou e não salvou?')) return; data = JSON.parse(baseline); route(); toast('Alterações desfeitas.'); });
      window.addEventListener('beforeunload', (e) => { if (isDirty() || editingDirty) { e.preventDefault(); e.returnValue = ''; } });
      setInterval(() => { api('session').then((s) => { if (!s.loggedIn) showLogin('Por segurança, sua sessão terminou. Entre de novo.'); }).catch(() => {}); }, 10 * 60 * 1000);
    }
    if (!location.hash || location.hash === '#') history.replaceState(null, '', '#inicio');
    route();
  }

  async function boot() {
    if (location.protocol === 'file:') {
      authScreen('<div class="notice notice--err">' + icon('alert') + '<div>O painel precisa ser aberto pelo endereço do site (ex.: <code>https://sualoja.com.br/admin/</code>).</div></div>');
      return;
    }
    let s;
    try { s = await api('session'); } catch (e) { authScreen(`<div class="notice notice--err">${icon('alert')}<div>${esc(e.message)}</div></div>`); return; }
    csrf = s.csrf;
    if (s.needsSetup) return showKeyFlow(false, s.keyPending);
    if (!s.loggedIn) return showLogin();
    startApp(s);
  }

  window.__admin = { data: () => data, isDirty: () => isDirty(), revision: () => revision };
  boot();
})();
