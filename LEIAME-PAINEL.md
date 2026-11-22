# Painel administrativo: instalação na Hostinger e uso

O painel fica em **`https://seudominio.com.br/admin/`**. Tudo o que for salvo nele **aparece no site na mesma hora**: peças, fotos, preços, promoções, tamanhos, cores, selos, categorias, medidas, banners, textos e contatos.

## Como funciona (resumo técnico)
- `admin/api.php` (PHP) recebe as alterações, **valida tudo** e grava os arquivos que o site lê: `assets/js/products.js`, `assets/js/config.js` e as fotos em `assets/img/uploads/`.
- **Acesso**: usuário e senha (com hash bcrypt), sessão segura (HttpOnly, SameSite) que expira após 8h sem uso, proteção CSRF e bloqueio de 15 minutos após 5 senhas erradas.
- **Primeiro acesso e "esqueci a senha"**: exigem uma *chave de acesso* gravada num arquivo protegido do servidor, que só quem entra no painel da Hostinger consegue ler.
- **Histórico**: a cada salvamento a versão anterior é guardada (até 60) e pode ser restaurada com um clique.
- **Conflitos**: se a loja for alterada em outro aparelho, o painel avisa em vez de sobrescrever.
- **Fotos**: o navegador recorta e converte para WebP (2 tamanhos). O servidor confere o tipo real do arquivo, o tamanho e as dimensões.
- A pasta `admin/private/` (senha, histórico, dados) é bloqueada para acesso pela web.

---

## Parte 1: Instalação (desenvolvedor, uma única vez)

### 1. Preparar a hospedagem
1. No hPanel da Hostinger, em **Sites → Gerenciar → Avançado → Configuração do PHP**, escolha **PHP 8.1 ou mais novo**.
2. Em **Segurança → SSL**, deixe o certificado **ativo** (o site e o painel precisam de HTTPS).

### 2. Enviar os arquivos
1. Abra **Arquivos → Gerenciador de arquivos** → pasta `public_html`.
2. Envie **todo o conteúdo** da pasta do projeto, **incluindo os arquivos ocultos `.htaccess`** (da raiz, de `admin/` e de `admin/private/`). Pelo Gerenciador, envie um `.zip` e use *Extrair*.
3. Não precisam ir para o servidor: `PROMPT_CLAUDE_CODE.md`, a pasta `.git` e os arquivos `LEIAME-*.md` (o `.htaccess` já bloqueia esses arquivos, se forem enviados).

A estrutura final fica assim:
```
public_html/
├── index.html, catalogo.html, produto.html, ...   ← site
├── .htaccess                                     ← cache, HTTPS e segurança
├── assets/  (css, js, img)
└── admin/
    ├── index.html, api.php, assets/              ← painel
    └── private/  (.htaccess)                     ← dados privados (criados sozinhos)
```

### 3. Primeiro acesso (criar a senha da cliente)
1. Abra `https://seudominio.com.br/admin/` e toque em **Gerar chave de acesso**.
2. No Gerenciador de arquivos, abra `public_html/admin/private/CHAVE-DE-ACESSO.php` (clique com o botão direito → *Editar*) e copie a chave, no formato `XXXX-XXXX-XXXX`.
3. Volte ao painel, cole a chave e crie **o usuário e a senha da cliente**. O arquivo da chave é apagado sozinho.
4. No primeiro acesso, o painel importa o catálogo atual e já cria a primeira versão do histórico.

> **Para entregar à cliente:** faça o passo 3 junto com ela (por vídeo ou presencialmente), para que **ela mesma escolha a senha**. Assim, só ela sabe a senha. Se você criar a senha, peça que ela troque em **Conta → Trocar usuário ou senha**.

### 4. Testar
- Altere o preço de uma peça, salve e abra o site: o preço novo já deve aparecer.
- Se o site demorar a mudar: no hPanel, em **Desempenho → CDN**, use *Limpar cache* uma vez. O `.htaccess` já instrui a CDN a sempre conferir os dados novos.

### ⚠️ Atualizações futuras do código (importante)
Depois que a cliente começa a usar o painel, **o servidor passa a ser a fonte dos dados**. Ao enviar uma versão nova do site, **nunca sobrescreva**:
- `assets/js/products.js` e `assets/js/config.js` (dados da loja);
- `assets/img/uploads/` (fotos enviadas pela cliente);
- `admin/private/` (senha, histórico e dados).

Se algo for sobrescrito por engano, entre no painel → **Conta → Histórico de versões** e restaure a versão mais recente.

---

## Parte 2: Uso diário (para a cliente)

### Entrar
Acesse **`seudominio.com.br/admin`** e digite seu usuário e senha. Dica: no celular, salve o endereço na tela inicial para abrir como um aplicativo.

### Salvar = publicar
- **Peças**: depois de editar, toque em **Salvar peça**. A peça já aparece atualizada no site.
- **Outras telas** (Categorias, Página inicial, Loja e textos, Medidas): ao alterar algo, aparece embaixo a barra **"Alterações não salvas"**. Toque em **Salvar e publicar** (ou em *Desfazer*). Se você trocar de tela, o painel salva sozinho.
- No topo aparece **"Salvo e publicado"** com o horário do último salvamento.

### Peças
- **Nova peça**: botão *Nova peça*. Preencha nome, categoria, preço, fotos, cores e tamanhos e toque em **Salvar peça**.
- **Fotos**: *Adicionar fotos* e escolha da galeria. O painel recorta e deixa a foto leve sozinho. A **1ª foto** é a da vitrine; use as setas para trocar a ordem. Use fotos em pé, com boa luz e pelo menos 1200 px de largura.
- **Promoção**: em *Preço e desconto*, digite a % e toque em **Aplicar**. Para encerrar, toque em **Tirar promoção**.
- **Esgotado**: em *Tamanhos*, toque no tamanho para riscá-lo. Se todos estiverem riscados, a peça aparece como "Sem estoque", com o botão "Avise-me".
- **Cores**: cada cor tem nome, bolinha de cor e, se quiser, fotos próprias.
- **Selos**: *Novo*, *Mais vendido*, *Últimas peças* ou *Sale*. A chave **Mostrar em "Mais vendidos"** coloca a peça na vitrine da página inicial.
- **Duplicar**: na lista, o botão de cópia cria uma peça igual para você só ajustar.
- **Excluir**: dentro da peça, botão *Excluir*.

### Outras telas
- **Categorias**: criar, renomear, trocar a foto e mudar a ordem.
- **Página inicial**: banners do topo, os 2 banners de destaque, frases da faixa rolante, diferenciais, fotos do Instagram e Lista VIP. Nos títulos, `*palavra*` deixa a palavra em rosa cursivo.
- **Loja e textos**: WhatsApp (é para onde vão os pedidos!), Instagram, horário, avisos do topo, mensagens do WhatsApp e os textos da página "Sobre".
- **Medidas**: tabelas de medidas usadas pelas peças.
- **Conta**: histórico de versões (para desfazer qualquer mudança), trocar senha, apagar fotos sem uso e baixar uma cópia dos dados.

### Problemas comuns
| Situação | O que fazer |
|---|---|
| Esqueci a senha | Na tela de login, toque em *Esqueci minha senha* e peça a chave de acesso ao desenvolvedor (ou leia no Gerenciador de arquivos). |
| "Muitas tentativas erradas" | Aguarde 15 minutos e tente de novo. |
| "A loja foi alterada em outro aparelho" | Recarregue o painel (puxe a tela para baixo) e refaça a alteração. |
| Fiz uma mudança errada | **Conta → Histórico de versões → Restaurar**. |
| A foto ficou "sem nitidez" | Envie uma foto maior (pelo menos 1200 px de largura). |
