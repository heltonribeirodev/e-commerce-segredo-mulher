<?php
/* ==========================================================================
   SEGREDOS DE MULHER — API do painel administrativo
   --------------------------------------------------------------------------
   Recebe as alterações feitas no painel e grava os arquivos que o site lê:
     assets/js/products.js · assets/js/config.js · assets/img/uploads/…
   O site muda no mesmo instante (não há etapa de publicação).

   Segurança: login com senha (bcrypt), sessão HttpOnly/SameSite=Strict,
   token CSRF, limite de tentativas, validação de todos os dados e de cada
   foto enviada, gravação atômica e histórico de versões.
   Requer PHP 7.4+ (Hostinger: PHP 8.x).
   ========================================================================== */
declare(strict_types=1);
error_reporting(E_ALL);
ini_set('display_errors', '0');

const ROOT = __DIR__ . '/..';
const PRIV = __DIR__ . '/private';
const STORE = PRIV . '/store.json';
const CRED = PRIV . '/credentials.php';
const KEYFILE = PRIV . '/CHAVE-DE-ACESSO.php';
const BACKUPS = PRIV . '/backups';
const ATTEMPTS = PRIV . '/attempts.json';
const UPLOADS = 'assets/img/uploads';
const MAX_BACKUPS = 60;
const SESSION_TTL = 8 * 3600;        // sessão expira após 8h sem uso
const MAX_FAILS = 5;                 // tentativas antes do bloqueio
const LOCK_MINUTES = 15;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
header('Referrer-Policy: same-origin');
header('X-Frame-Options: DENY');

/* ---------------- Utilitários ---------------- */
function out(array $data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($data + ['ok' => $code < 400], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function fail(string $msg, int $code = 400): void { out(['ok' => false, 'error' => $msg], $code); }

function body(): array
{
    $raw = (string) file_get_contents('php://input');
    if (strlen($raw) > 4000000) fail('Dados grandes demais.', 413);
    $j = json_decode($raw, true);
    return is_array($j) ? $j : [];
}

/** Grava sem risco de arquivo pela metade (arquivo temporário + rename) */
function write_atomic(string $path, string $content): void
{
    $dir = dirname($path);
    if (!is_dir($dir) && !mkdir($dir, 0755, true)) fail('Sem permissão para criar a pasta ' . basename($dir) . '.', 500);
    $tmp = $path . '.tmp-' . bin2hex(random_bytes(4));
    if (file_put_contents($tmp, $content, LOCK_EX) === false) fail('Sem permissão para gravar ' . basename($path) . '.', 500);
    if (!@rename($tmp, $path)) {
        // Windows/alguns servidores não sobrescrevem com rename
        @unlink($path);
        if (!@rename($tmp, $path)) { @unlink($tmp); fail('Não foi possível gravar ' . basename($path) . '.', 500); }
    }
}

function ensure_private(): void
{
    foreach ([PRIV, BACKUPS] as $d) if (!is_dir($d)) @mkdir($d, 0755, true);
    $ht = PRIV . '/.htaccess';
    if (!file_exists($ht)) @file_put_contents($ht, "# Pasta privada do painel: nunca acessível pela web\nRequire all denied\n");
}

function slugify(string $s): string
{
    $map = ['á'=>'a','à'=>'a','â'=>'a','ã'=>'a','ä'=>'a','é'=>'e','è'=>'e','ê'=>'e','ë'=>'e','í'=>'i','ì'=>'i','î'=>'i','ï'=>'i','ó'=>'o','ò'=>'o','ô'=>'o','õ'=>'o','ö'=>'o','ú'=>'u','ù'=>'u','û'=>'u','ü'=>'u','ç'=>'c','ñ'=>'n'];
    $s = strtr(mb_strtolower($s, 'UTF-8'), $map);
    $s = trim((string) preg_replace('/[^a-z0-9]+/', '-', $s), '-');
    return substr($s !== '' ? $s : 'foto', 0, 40);
}

/* ---------------- Link na bio: contador de cliques (público) ----------------
   Chamado pela página /links com navigator.sendBeacon. Fica ANTES da sessão:
   não cria cookie no visitante. Aceita só ids de botões que existem e limita por IP. */
const CLICKS = PRIV . '/linkbio-cliques.json';
const CLICKS_RATE = PRIV . '/linkbio-limite.json';
if (($_GET['action'] ?? '') === 'linkbio_click') {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fail('Método inválido.', 405);
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST)) fail('Origem não permitida.', 403);
    $raw = (string) file_get_contents('php://input', false, null, 0, 300);
    $id = (string) (json_decode($raw, true)['id'] ?? '');
    if (!preg_match('/^[a-z0-9-]{1,40}$/', $id)) fail('Clique inválido.', 400);
    $store = store_read();
    $lb = $store->data->config->linkbio ?? null;
    $valid = ['instagram', 'tiktok', 'email', 'site'];
    foreach (($lb->blocks ?? []) as $b) {
        if (!is_object($b) || empty($b->id)) continue;
        $valid[] = (string) $b->id;
        if (($b->type ?? '') === 'cards') foreach (array_keys((array) ($b->items ?? [])) as $i) $valid[] = $b->id . '-' . $i;
    }
    if ($lb === null) $valid = array_merge($valid, ['aviso', 'whatsapp', 'vip', 'loja', 'destaques-0', 'destaques-1', 'pecas']);
    if (!in_array($id, $valid, true)) fail('Botão desconhecido.', 400);
    ensure_private();
    // Limite: 30 cliques por minuto por IP
    $fh = fopen(CLICKS_RATE, 'c+');
    if ($fh && flock($fh, LOCK_EX)) {
        $rate = json_decode((string) stream_get_contents($fh), true) ?: [];
        $ip = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '?') . '|lb');
        $min = (int) floor(time() / 60);
        foreach ($rate as $k => $v) if (($v[0] ?? 0) < $min) unset($rate[$k]);
        $n = ($rate[$ip][0] ?? 0) === $min ? $rate[$ip][1] + 1 : 1;
        $rate[$ip] = [$min, $n];
        ftruncate($fh, 0); rewind($fh); fwrite($fh, (string) json_encode($rate));
        flock($fh, LOCK_UN); fclose($fh);
        if ($n > 30) fail('Muitos cliques.', 429);
    }
    // Soma o clique no dia (guarda 90 dias)
    $fh = fopen(CLICKS, 'c+');
    if ($fh && flock($fh, LOCK_EX)) {
        $all = json_decode((string) stream_get_contents($fh), true) ?: [];
        $day = date('Y-m-d');
        $all[$day][$id] = ($all[$day][$id] ?? 0) + 1;
        ksort($all);
        while (count($all) > 90) array_shift($all);
        ftruncate($fh, 0); rewind($fh); fwrite($fh, (string) json_encode($all));
        flock($fh, LOCK_UN); fclose($fh);
    }
    out(['ok' => true]);
}

/* ---------------- Sessão ---------------- */
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
session_name('sdm_admin');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? '/admin/api.php'), '/') . '/',
    'secure' => $https,
    'httponly' => true,
    'samesite' => 'Strict',
]);
session_start();

function csrf(): string
{
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
    return $_SESSION['csrf'];
}
/** Sessão válida E a pessoa ainda existe na lista de usuários (removida = sai na hora) */
function logged(): bool
{
    if (empty($_SESSION['user']) || ($_SESSION['exp'] ?? 0) <= time()) return false;
    return find_user($_SESSION['user']) !== null;
}
function me(): ?array { return logged() ? find_user($_SESSION['user']) : null; }
function require_auth(): void
{
    if (!logged()) fail('Sua sessão expirou. Entre novamente.', 401);
    $_SESSION['exp'] = time() + SESSION_TTL;
}
function require_admin(): void
{
    require_auth();
    if ((me()['role'] ?? '') !== 'admin') fail('Só administradores podem fazer isso.', 403);
}
function require_csrf(): void
{
    $t = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if ($t === '' || !hash_equals($_SESSION['csrf'] ?? '', $t)) fail('Token de segurança inválido. Recarregue a página.', 403);
}
function start_session_for(string $user): void
{
    session_regenerate_id(true);
    $_SESSION['user'] = $user;
    $_SESSION['exp'] = time() + SESSION_TTL;
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

/* ---------------- Usuários do painel ----------------
   credentials.php guarda uma lista: [ ['user','name','role','hash','created','updated','lastLogin'], ... ]
   role: 'admin' (tudo, inclusive pessoas e histórico) ou 'editor' (conteúdo da loja).
   O formato antigo (um só usuário) é convertido automaticamente: ele vira administrador. */
const ROLES = ['admin', 'editor'];
function users(): array
{
    if (!is_file(CRED)) return [];
    $c = include CRED;
    if (!is_array($c)) return [];
    if (!empty($c['hash']) && !empty($c['user'])) { // formato antigo
        return [['user' => $c['user'], 'name' => $c['user'], 'role' => 'admin', 'hash' => $c['hash'], 'created' => $c['updated'] ?? date('c'), 'updated' => $c['updated'] ?? date('c'), 'lastLogin' => null]];
    }
    return array_values(array_filter($c['users'] ?? [], fn ($u) => is_array($u) && !empty($u['user']) && !empty($u['hash'])));
}
function save_users(array $list): void
{
    $data = ['version' => 2, 'users' => array_values($list)];
    write_atomic(CRED, "<?php\n// Usuários do painel (gerado automaticamente). Não compartilhe este arquivo.\nreturn " . var_export($data, true) . ";\n");
}
function find_user(string $login): ?array
{
    foreach (users() as $u) if (mb_strtolower($u['user']) === mb_strtolower($login)) return $u;
    return null;
}
function update_user(string $login, callable $fn): void
{
    $list = users();
    foreach ($list as $i => $u) if (mb_strtolower($u['user']) === mb_strtolower($login)) $list[$i] = $fn($u);
    save_users($list);
}
function public_user(array $u): array
{
    return ['user' => $u['user'], 'name' => $u['name'] ?? $u['user'], 'role' => $u['role'] ?? 'editor', 'created' => $u['created'] ?? null, 'lastLogin' => $u['lastLogin'] ?? null];
}
function count_admins(array $list): int { return count(array_filter($list, fn ($u) => ($u['role'] ?? '') === 'admin')); }
function check_login_name(string $user): void
{
    if (!preg_match('/^[\p{L}\p{N}._@-]{3,60}$/u', $user)) fail('Usuário inválido (use de 3 a 60 letras, números, ponto ou @, sem espaços).');
}
function check_password(string $pass): void
{
    if (mb_strlen($pass) < 8) fail('A senha precisa ter pelo menos 8 caracteres.');
    if (mb_strlen($pass) > 200) fail('Senha longa demais.');
}
function check_new_password(string $user, string $pass): void { check_login_name($user); check_password($pass); }
function clean_name(string $name, string $fallback): string
{
    $name = trim(preg_replace('/\s+/u', ' ', strip_tags($name)));
    return mb_substr($name !== '' ? $name : $fallback, 0, 60);
}

/* Chave de acesso: criada num arquivo privado, legível só pelo Gerenciador de Arquivos da hospedagem */
function key_create(): void
{
    ensure_private();
    if (is_file(KEYFILE)) return;
    $k = implode('-', str_split(strtoupper(bin2hex(random_bytes(6))), 4));
    write_atomic(KEYFILE, "<?php exit; ?>\n\nCHAVE DE ACESSO DO PAINEL: {$k}\n\nUse esta chave na tela do painel para criar ou redefinir a senha.\nEste arquivo é apagado automaticamente depois de usado.\n");
}
function key_read(): ?string
{
    if (!is_file(KEYFILE)) return null;
    return preg_match('/CHAVE DE ACESSO DO PAINEL: ([A-F0-9-]+)/', (string) file_get_contents(KEYFILE), $m) ? $m[1] : null;
}

/* ---------------- Limite de tentativas ---------------- */
function attempts(): array
{
    $a = is_file(ATTEMPTS) ? json_decode((string) file_get_contents(ATTEMPTS), true) : [];
    return is_array($a) ? $a : [];
}
function client_key(): string { return hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '?') . '|sdm'); }
function throttle_check(): void
{
    $e = attempts()[client_key()] ?? null;
    if ($e && ($e['until'] ?? 0) > time()) fail('Muitas tentativas erradas. Tente de novo em ' . (int) ceil(($e['until'] - time()) / 60) . ' minuto(s).', 429);
}
function throttle_fail(): void
{
    ensure_private();
    $a = attempts(); $k = client_key();
    $e = $a[$k] ?? ['n' => 0, 'until' => 0];
    $e['n']++;
    if ($e['n'] >= MAX_FAILS) { $e = ['n' => 0, 'until' => time() + LOCK_MINUTES * 60]; }
    $a[$k] = $e;
    foreach ($a as $kk => $v) if ($kk !== $k && ($v['until'] ?? 0) < time() - 86400) unset($a[$kk]);
    write_atomic(ATTEMPTS, (string) json_encode($a));
}
function throttle_ok(): void
{
    $a = attempts();
    if (isset($a[client_key()])) { unset($a[client_key()]); write_atomic(ATTEMPTS, (string) json_encode($a)); }
}

/* ---------------- Validação dos dados da loja ---------------- */
const IMG_RE = '~^assets/img/[A-Za-z0-9/_.\-]+\.(webp|jpe?g|png|svg|gif)$~';
// Links internos: endereço limpo (catalogo, catalogo/vestidos?x=1, produto/nome, ./) ou o antigo (.html)
const LINK_RE = '~^(https?://[^\s"\'<>]+|\./|[A-Za-z0-9_\-]+(\.html)?(/[A-Za-z0-9_\-]+)?([?#][^\s"\'<>]*)?|#[\w\-]*)$~';
const URL_RE = '~^https?://[^\s"\'<>]+$~';

function bad(string $msg): void { throw new InvalidArgumentException($msg); }
function check_img(string $v): void
{
    if ($v !== '' && (!preg_match(IMG_RE, $v) || strpos($v, '..') !== false)) bad("Caminho de foto inválido: {$v}");
}
/** Percorre toda a estrutura e valida cada valor de acordo com o nome do campo */
function walk($v, string $key = '', int $depth = 0): void
{
    if ($depth > 14) bad('Estrutura de dados profunda demais.');
    if (is_object($v)) {
        foreach (get_object_vars($v) as $k => $x) {
            if (!preg_match('/^[\w\-]{1,60}$/u', (string) $k)) bad("Campo inválido: {$k}");
            walk($x, (string) $k, $depth + 1);
        }
        return;
    }
    if (is_array($v)) {
        if (count($v) > 5000) bad('Lista grande demais.');
        foreach ($v as $x) walk($x, $key, $depth + 1);
        return;
    }
    if (is_string($v)) {
        if (mb_strlen($v) > 20000) bad("Texto longo demais em \"{$key}\".");
        if (in_array($key, ['image', 'src', 'images', 'instagram', 'photoMain', 'photoTag', 'avatar'], true)) check_img($v);
        elseif ($key === 'srcset') { foreach (explode(',', $v) as $part) check_img(explode(' ', trim($part))[0]); }
        elseif (in_array($key, ['buttonLink', 'link'], true)) { if ($v !== '' && !preg_match(LINK_RE, $v)) bad("Link inválido: {$v}"); }
        elseif (in_array($key, ['instagramUrl', 'tiktokUrl', 'siteUrl', 'vipLink'], true)) { if ($v !== '' && !preg_match(URL_RE, $v)) bad("Endereço inválido em {$key}: use https://…"); }
        elseif ($key === 'hex') { if (!preg_match('/^#[0-9a-fA-F]{3,8}$/', $v)) bad("Cor inválida: {$v}"); }
        elseif ($key === 'whatsappNumber') { if (!preg_match('/^\d{12,13}$/', $v)) bad('Número de WhatsApp inválido (use 55 + DDD + número).'); }
        elseif ($key === 'slug') { if (!preg_match('/^[a-z0-9-]{2,30}$/', $v) || in_array($v, RESERVED_SLUGS, true)) bad("Endereço da página inválido ou reservado: {$v}"); }
        elseif ($key === 'gaId') { if ($v !== '' && !preg_match('/^(G|GT)-[A-Z0-9]{4,20}$/', $v)) bad('Código do Google Analytics inválido (ex.: G-ABC123XYZ).'); }
        elseif ($key === 'id' || $key === 'key' || $key === 'category') { if (!preg_match('/^[a-z0-9\-]{1,80}$/', $v)) bad("Código inválido: {$v}"); }
        return;
    }
    if (!is_null($v) && !is_bool($v) && !is_int($v) && !is_float($v)) bad('Tipo de dado inválido.');
}
function validate_store($d): void
{
    if (!is_object($d)) bad('Dados ausentes.');
    foreach (['config' => 'object', 'categories' => 'array', 'measures' => 'object', 'products' => 'array'] as $k => $t) {
        if (!isset($d->$k) || ($t === 'array' ? !is_array($d->$k) : !is_object($d->$k))) bad("Dados incompletos ({$k}).");
    }
    $ids = [];
    foreach ($d->products as $p) {
        if (!is_object($p) || empty($p->id) || empty($p->name)) bad('Há uma peça sem nome ou código.');
        if (isset($ids[$p->id])) bad("Código repetido: {$p->id}");
        $ids[$p->id] = true;
        if (!is_numeric($p->price ?? null) || $p->price <= 0) bad("Preço inválido em \"{$p->name}\".");
        if (empty($p->images) || empty($p->sizes) || empty($p->colors)) bad("\"{$p->name}\" precisa de foto, tamanho e cor.");
    }
    if (isset($d->config->linkbio)) validate_linkbio($d->config->linkbio);
    walk($d);
}

/* Link na bio (config.linkbio): estrutura, tipos de bloco e limites */
const RESERVED_SLUGS = ['catalogo', 'produto', 'sobre', 'favoritos', 'admin', 'assets', '404', 'index'];
function validate_linkbio($lb): void
{
    if (!is_object($lb)) bad('Link na bio: dados inválidos.');
    if (isset($lb->enabled) && !is_bool($lb->enabled)) bad('Link na bio: "ativo" precisa ser sim ou não.');
    if (isset($lb->slug) && $lb->slug !== 'links') bad('O endereço do link na bio é fixo: /links.');
    $theme = $lb->theme ?? null;
    if ($theme !== null) {
        if (!is_object($theme)) bad('Link na bio: aparência inválida.');
        if (isset($theme->style) && !in_array($theme->style, ['claro', 'rosa'], true)) bad('Link na bio: estilo inválido.');
        if (isset($theme->buttonShape) && !in_array($theme->buttonShape, ['pill', 'rounded', 'square'], true)) bad('Link na bio: formato de botão inválido.');
    }
    $blocks = $lb->blocks ?? [];
    if (!is_array($blocks) || count($blocks) > 30) bad('Link na bio: blocos inválidos.');
    $types = ['announcement', 'button', 'cards', 'products', 'perks', 'instagram', 'footer'];
    $ids = []; $custom = 0;
    foreach ($blocks as $b) {
        if (!is_object($b) || !in_array($b->type ?? '', $types, true)) bad('Link na bio: tipo de bloco desconhecido.');
        if (!preg_match('/^[a-z0-9-]{1,40}$/', (string) ($b->id ?? '')) || isset($ids[$b->id])) bad('Link na bio: código de bloco inválido ou repetido.');
        $ids[$b->id] = true;
        if ($b->type === 'button') {
            if (!in_array($b->kind ?? '', ['whatsapp', 'vip', 'link'], true)) bad('Link na bio: tipo de botão inválido.');
            if ($b->kind === 'link') { $custom++; if (empty($b->link)) bad("Link na bio: o botão \"" . ($b->label ?? '') . "\" está sem destino."); }
            foreach (['label' => 40, 'sublabel' => 80, 'message' => 400, 'badge' => 12] as $k => $max) if (isset($b->$k) && mb_strlen((string) $b->$k) > $max) bad("Link na bio: texto longo demais em \"{$k}\".");
        }
        if ($b->type === 'cards' && (!is_array($b->items ?? []) || count($b->items ?? []) > 4)) bad('Link na bio: até 4 cartões de destaque.');
        if ($b->type === 'products' && isset($b->limit) && (!is_int($b->limit) || $b->limit < 2 || $b->limit > 6)) bad('Link na bio: a vitrine mostra de 2 a 6 peças.');
    }
    if ($custom > 13) bad('Link na bio: até 12 botões personalizados.');
}

/* ---------------- Geração dos arquivos que o site lê ---------------- */
function js($v): string { return (string) json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT); }
function build_files(object $d): void
{
    $stamp = date('d/m/Y H:i');
    $head = fn (string $f, string $what) => "/* ==========================================================================\n   SEGREDOS DE MULHER — {$f}\n   {$what}\n   Gerado pelo painel administrativo em {$stamp}. Edite pelo painel (/admin).\n   ========================================================================== */\n\n";
    $products = $head('products.js', 'Catálogo da loja (categorias, tabelas de medidas e peças).')
        . 'const CATEGORIES = ' . js($d->categories) . ";\n\n"
        . 'const MEDIDAS = ' . js($d->measures) . ";\n\n"
        . 'const PRODUCTS = ' . js($d->products) . ";\n\n"
        . "/* Peças que usam uma tabela de medidas compartilhada */\n"
        . "PRODUCTS.forEach(function (p) { if (p.measuresPreset && MEDIDAS[p.measuresPreset]) p.measures = MEDIDAS[p.measuresPreset]; });\n";
    $config = $head('config.js', 'Informações e textos da loja.') . 'const SITE_CONFIG = ' . js($d->config) . ";\n";
    write_atomic(ROOT . '/assets/js/products.js', $products);
    write_atomic(ROOT . '/assets/js/config.js', $config);
    try { build_seo($d); } catch (Throwable $e) { /* SEO nunca impede o salvamento */ }
    try { build_linkbio_fallback($d); } catch (Throwable $e) { /* idem */ }
    try { build_jsonld($d); } catch (Throwable $e) { /* idem */ }
}

/** Dados estruturados da loja (schema.org) na página inicial: nome, logo, telefone, cidade, redes */
function build_jsonld(object $d): void
{
    $file = ROOT . '/index.html';
    $html = @file_get_contents($file);
    if ($html === false || strpos($html, 'id="ld-loja"') === false) return;
    $c = $d->config;
    $site = rtrim((string) ($c->siteUrl ?? ''), '/');
    if ($site === '' && preg_match('~<link rel="canonical" href="(https?://[^/"]+)~', $html, $m)) $site = $m[1];
    if ($site === '') return;
    $num = preg_replace('/\D/', '', (string) ($c->whatsappNumber ?? ''));
    $tel = strlen($num) >= 12 ? '+' . substr($num, 0, 2) . ' ' . substr($num, 2, 2) . ' ' . substr($num, 4, -4) . '-' . substr($num, -4) : '';
    $insta = (string) ($c->instagramUrl ?? '');
    $handle = ltrim(trim((string) ($c->instagramHandle ?? '')), '@');
    if (!preg_match('~instagram\.com/[\w.]+~i', $insta)) $insta = preg_match('/^[\w.]{1,30}$/', $handle) ? "https://www.instagram.com/{$handle}/" : '';
    $same = array_values(array_filter([$insta, preg_match('~^https?://~', (string) ($c->tiktokUrl ?? '')) ? $c->tiktokUrl : '']));
    $store = array_filter([
        '@type' => 'ClothingStore',
        '@id' => "{$site}/#loja",
        'name' => (string) ($c->storeName ?? ''),
        'description' => (string) ($c->tagline ?? ''),
        'url' => "{$site}/",
        'logo' => "{$site}/assets/img/brand/icon-512.png",
        'image' => ["{$site}/assets/img/brand/icon-512.png", "{$site}/assets/img/brand/og-image.jpg"],
        'telephone' => $tel,
        'email' => (string) ($c->email ?? ''),
        'address' => ['@type' => 'PostalAddress', 'addressLocality' => 'Curitiba', 'addressRegion' => 'PR', 'addressCountry' => 'BR'],
        'areaServed' => 'Curitiba e Região Metropolitana',
        'sameAs' => $same,
        'paymentAccepted' => 'Pix, Link de pagamento, Dinheiro, Cartão de crédito',
        'currenciesAccepted' => 'BRL',
        'priceRange' => '$$',
        'legalName' => (string) ($c->companyName ?? ''),
        'taxID' => (string) ($c->cnpj ?? ''),
    ], fn ($v) => $v !== '' && $v !== []);
    $ld = ['@context' => 'https://schema.org', '@graph' => [$store, ['@type' => 'WebSite', '@id' => "{$site}/#site", 'name' => (string) ($c->storeName ?? ''), 'url' => "{$site}/", 'inLanguage' => 'pt-BR', 'publisher' => ['@id' => "{$site}/#loja"]]]];
    $json = json_encode($ld, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG);
    $new = preg_replace('~(<script type="application/ld\+json" id="ld-loja">).*?(</script>)~s', '${1}' . str_replace(['\\', '$'], ['\\\\', '\\$'], $json) . '${2}', $html);
    if (is_string($new) && $new !== $html) write_atomic($file, $new);
}

/** links.html funciona sem JavaScript: atualiza os links de WhatsApp e VIP do conteúdo básico */
function build_linkbio_fallback(object $d): void
{
    $file = ROOT . '/links.html';
    $html = @file_get_contents($file);
    if ($html === false) return;
    $c = $d->config;
    $loja = (string) ($c->storeName ?? '');
    $num = preg_replace('/\D/', '', (string) ($c->whatsappNumber ?? ''));
    $wa = fn (string $msg) => 'https://wa.me/' . $num . '?text=' . rawurlencode(str_replace('{loja}', $loja, $msg));
    $btn = null;
    foreach (($c->linkbio->blocks ?? []) as $b) if (is_object($b) && ($b->kind ?? '') === 'whatsapp') $btn = $b;
    $waUrl = $wa((string) (($btn->message ?? '') ?: ($c->whatsappDefaultMessage ?? '')));
    $vip = (string) ($c->home->vipLink ?? '');
    $vipUrl = preg_match('~^https://\S+$~', $vip) ? $vip : $wa((string) ($c->whatsappVipMessage ?? ''));
    $set = function (string $h, string $which, string $url) {
        $q = htmlspecialchars($url, ENT_QUOTES, 'UTF-8');
        return (string) preg_replace('~(data-fallback="' . $which . '" href=")[^"]*(")~', '${1}' . str_replace(['\\', '$'], ['\\\\', '\\$'], $q) . '${2}', $h);
    };
    $new = $set($set($html, 'whatsapp', $waUrl), 'vip', $vipUrl);
    if ($new !== $html) write_atomic($file, $new);
}

/** Com o endereço do site preenchido: gera sitemap.xml, robots.txt e ajusta as prévias (og:url/og:image) */
function build_seo(object $d): void
{
    $site = rtrim((string) ($d->config->siteUrl ?? ''), '/');
    if (!preg_match('~^https?://[a-z0-9.\-]+(:\d+)?(/[\w\-./]*)?$~i', $site)) return;
    $x = fn (string $s) => htmlspecialchars($s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    $today = date('Y-m-d');
    $urls = [["{$site}/", '1.0'], ["{$site}/catalogo", '0.9'], ["{$site}/sobre", '0.5']];
    if (($d->config->linkbio->enabled ?? true) !== false) $urls[] = ["{$site}/links", '0.6'];
    $urls[] = ["{$site}/privacidade", '0.3'];
    $urls[] = ["{$site}/termos", '0.3'];
    foreach ($d->categories as $c) if (empty($c->special)) $urls[] = ["{$site}/catalogo/" . rawurlencode($c->key), '0.8'];
    foreach ($d->products as $p) $urls[] = ["{$site}/produto/" . rawurlencode($p->id), '0.7'];
    $xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<!-- Gerado pelo painel administrativo. Não edite à mão. -->\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
    foreach ($urls as [$u, $pr]) $xml .= "  <url><loc>" . $x($u) . "</loc><lastmod>{$today}</lastmod><priority>{$pr}</priority></url>\n";
    write_atomic(ROOT . '/sitemap.xml', $xml . "</urlset>\n");
    write_atomic(ROOT . '/robots.txt', "# Gerado pelo painel administrativo\nUser-agent: *\nAllow: /\nDisallow: /favoritos\nDisallow: /favoritos.html\nDisallow: /admin/\n\nSitemap: {$site}/sitemap.xml\n");
    foreach (['index', 'catalogo', 'produto', 'sobre', 'favoritos', 'links', 'privacidade', 'termos', '404'] as $page) {
        $file = ROOT . "/{$page}.html";
        $html = @file_get_contents($file);
        if ($html === false) continue;
        // Domínio nas prévias (og/twitter) e no endereço canônico
        $new = preg_replace('~((?:<meta property="og:(?:url|image|image:secure_url)" content=|<meta name="twitter:image" content=|<link rel="canonical" href=)")https?://[^/"]+~', '${1}' . $site, $html);
        if (is_string($new) && $new !== $html) write_atomic($file, $new);
    }
}

function store_read(): ?object
{
    if (!is_file(STORE)) return null;
    $j = json_decode((string) file_get_contents(STORE));
    return is_object($j) ? $j : null;
}
function store_write(object $data, int $revision, string $user): int
{
    ensure_private();
    // Guarda a versão anterior no histórico
    $cur = store_read();
    if ($cur) {
        @copy(STORE, BACKUPS . '/versao-' . date('Ymd-His') . '-r' . (int) ($cur->revision ?? 0) . '.json');
        $all = glob(BACKUPS . '/versao-*.json') ?: [];
        sort($all);
        while (count($all) > MAX_BACKUPS) @unlink(array_shift($all));
    }
    build_files($data);
    $doc = (object) ['revision' => $revision, 'savedAt' => date('c'), 'savedBy' => $user, 'data' => $data];
    write_atomic(STORE, (string) json_encode($doc, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    return $revision;
}

/** Fotos enviadas que não são usadas por nenhum dado (versão atual nem histórico recente) */
function unused_uploads(): array
{
    $dir = ROOT . '/' . UPLOADS;
    if (!is_dir($dir)) return [];
    $refs = (string) @file_get_contents(STORE);
    foreach (glob(BACKUPS . '/versao-*.json') ?: [] as $b) $refs .= (string) @file_get_contents($b);
    $out = [];
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS));
    foreach ($it as $f) {
        if (!$f->isFile() || !preg_match('/\.(webp|jpe?g|png)$/i', $f->getFilename())) continue;
        $rel = UPLOADS . '/' . str_replace('\\', '/', substr($f->getPathname(), strlen($dir) + 1));
        if (strpos($refs, $rel) === false && $f->getMTime() < time() - 3600) $out[] = $f->getPathname();
    }
    return $out;
}

/* ---------------- Rotas ---------------- */
$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'POST' && !in_array($action, ['session'], true)) {
    // Ações que mudam algo exigem POST + mesmo site
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST)) fail('Origem não permitida.', 403);
}

try {
    switch ($action) {
        case 'session':
            $u = me();
            out([
                'loggedIn' => $u !== null,
                'user' => $u ? $u['user'] : null,
                'name' => $u ? ($u['name'] ?? $u['user']) : null,
                'role' => $u ? ($u['role'] ?? 'editor') : null,
                'csrf' => csrf(),
                'needsSetup' => count(users()) === 0,
                'keyPending' => is_file(KEYFILE),
                'php' => PHP_VERSION,
            ]);

        case 'request_key': // cria o arquivo com a chave de acesso (1º acesso ou senha esquecida)
            if ($method !== 'POST') fail('Método inválido.', 405);
            require_csrf();
            key_create();
            out(['file' => 'admin/private/CHAVE-DE-ACESSO.php']);

        case 'set_password': // com a chave de acesso: cria o 1º administrador, ou redefine a senha de um usuário (que vira administrador)
            if ($method !== 'POST') fail('Método inválido.', 405);
            require_csrf();
            throttle_check();
            $b = body();
            $key = strtoupper(trim((string) ($b['key'] ?? '')));
            $real = key_read();
            if ($real === null) fail('Gere uma chave de acesso primeiro.');
            if (!hash_equals($real, $key)) { throttle_fail(); fail('Chave de acesso incorreta.', 403); }
            $user = trim((string) ($b['user'] ?? ''));
            $pass = (string) ($b['password'] ?? '');
            check_new_password($user, $pass);
            $list = users(); $found = false;
            foreach ($list as $i => $u) if (mb_strtolower($u['user']) === mb_strtolower($user)) {
                $list[$i]['hash'] = password_hash($pass, PASSWORD_DEFAULT); $list[$i]['role'] = 'admin'; $list[$i]['updated'] = date('c');
                $user = $u['user']; $found = true;
            }
            if (!$found) $list[] = ['user' => $user, 'name' => clean_name((string) ($b['name'] ?? ''), $user), 'role' => 'admin', 'hash' => password_hash($pass, PASSWORD_DEFAULT), 'created' => date('c'), 'updated' => date('c'), 'lastLogin' => null];
            save_users($list);
            @unlink(KEYFILE);
            throttle_ok();
            start_session_for($user);
            $u = find_user($user);
            out(['user' => $user, 'name' => $u['name'] ?? $user, 'role' => 'admin', 'csrf' => $_SESSION['csrf']]);

        case 'login':
            if ($method !== 'POST') fail('Método inválido.', 405);
            require_csrf();
            throttle_check();
            $b = body();
            if (!users()) fail('O painel ainda não foi configurado.');
            $c = find_user(trim((string) ($b['user'] ?? '')));
            $pass = (string) ($b['password'] ?? '');
            // Sem usuário: compara com um hash falso para o tempo de resposta ser o mesmo
            $ok = $c ? password_verify($pass, $c['hash']) : (password_verify($pass, password_hash('sdm-sem-usuario', PASSWORD_DEFAULT)) && false);
            if (!$ok) { throttle_fail(); usleep(400000); fail('Usuário ou senha incorretos.', 401); }
            throttle_ok();
            update_user($c['user'], function ($u) use ($pass) {
                if (password_needs_rehash($u['hash'], PASSWORD_DEFAULT)) $u['hash'] = password_hash($pass, PASSWORD_DEFAULT);
                $u['lastLogin'] = date('c');
                return $u;
            });
            start_session_for($c['user']);
            out(['user' => $c['user'], 'name' => $c['name'] ?? $c['user'], 'role' => $c['role'] ?? 'editor', 'csrf' => $_SESSION['csrf']]);

        case 'logout':
            if ($method !== 'POST') fail('Método inválido.', 405);
            $_SESSION = [];
            session_destroy();
            out([]);

        case 'load':
            require_auth();
            $s = store_read();
            out(['data' => $s->data ?? null, 'revision' => (int) ($s->revision ?? 0), 'savedAt' => $s->savedAt ?? null, 'savedBy' => $s->savedBy ?? null]);

        case 'save':
            if ($method !== 'POST') fail('Método inválido.', 405);
            require_auth(); require_csrf();
            $raw = (string) file_get_contents('php://input');
            if (strlen($raw) > 4000000) fail('Dados grandes demais.', 413);
            $b = json_decode($raw);
            if (!is_object($b) || !isset($b->data)) fail('Requisição inválida.');
            $cur = store_read();
            $curRev = (int) ($cur->revision ?? 0);
            if ((int) ($b->revision ?? -1) !== $curRev) fail('A loja foi alterada em outro aparelho ou aba. Recarregue o painel para ver a versão mais recente antes de salvar.', 409);
            validate_store($b->data);
            $rev = store_write($b->data, $curRev + 1, (string) (me()['name'] ?? $_SESSION['user']));
            out(['revision' => $rev, 'savedAt' => date('c')]);

        case 'upload':
            if ($method !== 'POST') fail('Método inválido.', 405);
            require_auth(); require_csrf();
            $f = $_FILES['file'] ?? null;
            if (!$f || ($f['error'] ?? 1) !== UPLOAD_ERR_OK) fail('Falha no envio da foto (código ' . (int) ($f['error'] ?? -1) . ').');
            if ($f['size'] > 8 * 1024 * 1024) fail('Foto grande demais (máximo 8 MB).');
            $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
            $ext = ['image/webp' => 'webp', 'image/jpeg' => 'jpg', 'image/png' => 'png'][$mime] ?? null;
            if (!$ext) fail('Formato não permitido. Envie JPG, PNG ou WebP.');
            $info = @getimagesize($f['tmp_name']);
            if (!$info || $info[0] < 16 || $info[1] < 16 || $info[0] > 6000 || $info[1] > 6000) fail('Imagem inválida ou com dimensões fora do permitido.');
            $dirRel = UPLOADS . '/' . date('Y/m');
            $dir = ROOT . '/' . $dirRel;
            if (!is_dir($dir) && !mkdir($dir, 0755, true)) fail('Sem permissão para criar a pasta de fotos.', 500);
            $ht = ROOT . '/' . UPLOADS . '/.htaccess';
            if (!is_file($ht)) @file_put_contents($ht, "# Só imagens: bloqueia execução de scripts nesta pasta\n<FilesMatch \"\\.(php\\d?|phtml|phar|cgi|pl|py|sh)$\">\n  Require all denied\n</FilesMatch>\nOptions -Indexes\n");
            $name = slugify((string) ($_POST['name'] ?? 'foto')) . '-' . bin2hex(random_bytes(4)) . '-' . (int) $info[0] . '.' . $ext;
            if (!move_uploaded_file($f['tmp_name'], $dir . '/' . $name)) fail('Não foi possível salvar a foto no servidor.', 500);
            @chmod($dir . '/' . $name, 0644);
            out(['path' => $dirRel . '/' . $name, 'width' => (int) $info[0], 'height' => (int) $info[1]]);

        case 'history':
            require_auth();
            $list = [];
            foreach (array_slice(array_reverse(glob(BACKUPS . '/versao-*.json') ?: []), 0, 30) as $file) {
                if (!preg_match('/versao-(\d{8})-(\d{6})-r(\d+)\.json$/', $file, $m)) continue;
                // Quem salvou esta versão (lê só o começo do arquivo)
                $head = (string) @file_get_contents($file, false, null, 0, 300);
                $by = preg_match('/"savedBy":"([^"]{1,80})"/', $head, $mm) ? $mm[1] : null;
                $list[] = ['name' => basename($file), 'date' => DateTime::createFromFormat('Ymd His', $m[1] . ' ' . $m[2])->format('c'), 'revision' => (int) $m[3], 'savedBy' => $by];
            }
            $cur = store_read();
            out(['versions' => $list, 'current' => ['savedAt' => $cur->savedAt ?? null, 'savedBy' => $cur->savedBy ?? null]]);

        case 'restore':
            if ($method !== 'POST') fail('Método inválido.', 405);
            require_admin(); require_csrf();
            $name = basename((string) (body()['name'] ?? ''));
            if (!preg_match('/^versao-\d{8}-\d{6}-r\d+\.json$/', $name) || !is_file(BACKUPS . '/' . $name)) fail('Versão não encontrada.', 404);
            $old = json_decode((string) file_get_contents(BACKUPS . '/' . $name));
            if (!is_object($old) || !isset($old->data)) fail('Arquivo de versão corrompido.', 500);
            validate_store($old->data);
            $cur = store_read();
            $rev = store_write($old->data, (int) ($cur->revision ?? 0) + 1, (string) (me()['name'] ?? $_SESSION['user']));
            out(['revision' => $rev]);

        case 'password':
            if ($method !== 'POST') fail('Método inválido.', 405);
            require_auth(); require_csrf();
            // Cada pessoa troca a PRÓPRIA senha (e o nome de exibição)
            $b = body();
            $c = me();
            if (!$c || !password_verify((string) ($b['current'] ?? ''), $c['hash'])) { throttle_fail(); fail('A senha atual está incorreta.', 403); }
            $newPass = (string) ($b['password'] ?? '');
            if ($newPass !== '') check_password($newPass);
            $name = clean_name((string) ($b['name'] ?? ''), $c['name'] ?? $c['user']);
            update_user($c['user'], function ($u) use ($newPass, $name) {
                if ($newPass !== '') $u['hash'] = password_hash($newPass, PASSWORD_DEFAULT);
                $u['name'] = $name; $u['updated'] = date('c');
                return $u;
            });
            out(['user' => $c['user'], 'name' => $name]);

        case 'linkbio_stats': // cliques do link na bio nos últimos 7 e 30 dias
            require_auth();
            $all = is_file(CLICKS) ? (json_decode((string) file_get_contents(CLICKS), true) ?: []) : [];
            $sum = function (int $days) use ($all) {
                $from = date('Y-m-d', strtotime('-' . ($days - 1) . ' days'));
                $t = [];
                foreach ($all as $day => $ids) if ($day >= $from) foreach ($ids as $id => $n) $t[$id] = ($t[$id] ?? 0) + (int) $n;
                arsort($t);
                return $t;
            };
            out(['d7' => $sum(7), 'd30' => $sum(30)]);

        case 'users': // lista de pessoas com acesso (só administradores)
            require_admin();
            out(['users' => array_map('public_user', users()), 'me' => $_SESSION['user']]);

        case 'user_save': // adiciona pessoa ou altera nome/papel/senha de alguém (só administradores)
            if ($method !== 'POST') fail('Método inválido.', 405);
            require_admin(); require_csrf();
            $b = body();
            $login = trim((string) ($b['user'] ?? ''));
            $role = in_array($b['role'] ?? '', ROLES, true) ? $b['role'] : 'editor';
            $pass = (string) ($b['password'] ?? '');
            $list = users();
            $idx = null;
            foreach ($list as $i => $u) if (mb_strtolower($u['user']) === mb_strtolower($login)) $idx = $i;
            if (!empty($b['isNew'])) {
                check_login_name($login);
                if ($idx !== null) fail('Já existe alguém com esse usuário. Escolha outro.');
                if (count($list) >= 30) fail('Limite de 30 pessoas atingido.');
                check_password($pass);
                $list[] = ['user' => $login, 'name' => clean_name((string) ($b['name'] ?? ''), $login), 'role' => $role, 'hash' => password_hash($pass, PASSWORD_DEFAULT), 'created' => date('c'), 'updated' => date('c'), 'lastLogin' => null];
            } else {
                if ($idx === null) fail('Pessoa não encontrada.', 404);
                $was = $list[$idx]['role'] ?? 'editor';
                if ($was === 'admin' && $role !== 'admin' && count_admins($list) <= 1) fail('Precisa sobrar pelo menos um administrador.');
                if ($pass !== '') { check_password($pass); $list[$idx]['hash'] = password_hash($pass, PASSWORD_DEFAULT); }
                $list[$idx]['name'] = clean_name((string) ($b['name'] ?? ''), $list[$idx]['name'] ?? $login);
                $list[$idx]['role'] = $role;
                $list[$idx]['updated'] = date('c');
            }
            save_users($list);
            out(['users' => array_map('public_user', users())]);

        case 'user_delete': // remove o acesso de alguém (só administradores)
            if ($method !== 'POST') fail('Método inválido.', 405);
            require_admin(); require_csrf();
            $login = trim((string) (body()['user'] ?? ''));
            if (mb_strtolower($login) === mb_strtolower($_SESSION['user'])) fail('Você não pode remover o seu próprio acesso.');
            $list = users();
            $target = find_user($login);
            if (!$target) fail('Pessoa não encontrada.', 404);
            if (($target['role'] ?? '') === 'admin' && count_admins($list) <= 1) fail('Precisa sobrar pelo menos um administrador.');
            save_users(array_filter($list, fn ($u) => mb_strtolower($u['user']) !== mb_strtolower($login)));
            out(['users' => array_map('public_user', users())]);

        case 'cleanup':
            if ($method !== 'POST') fail('Método inválido.', 405);
            require_admin(); require_csrf();
            $files = unused_uploads();
            $bytes = 0;
            foreach ($files as $f) { $bytes += (int) @filesize($f); @unlink($f); }
            out(['removed' => count($files), 'bytes' => $bytes]);

        default:
            fail('Ação desconhecida.', 404);
    }
} catch (InvalidArgumentException $e) {
    fail($e->getMessage(), 422);
} catch (Throwable $e) {
    error_log('[painel] ' . $e->getMessage());
    fail('Erro interno no servidor. Tente novamente.', 500);
}
