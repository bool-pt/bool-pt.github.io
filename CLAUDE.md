# bool.pt — site estático

Este repositório é o site público da Bool em HTML, CSS e JavaScript simples. Não há build, não há `node_modules`, não há framework. O que está no branch `master` é o que o GitHub Pages publica em https://bool.pt, normalmente um minuto depois do commit.

## Como está organizado

```
index.html              Homepage
about/index.html        Uma pasta por página, sempre com um index.html
services/index.html
people/index.html
portfolio/index.html
portfolio/<slug>/       Uma página por caso de estudo
blog/index.html         A página "Insights"
events/, careers/, contacts/, cookies/, privacy/, terms/
404.html                Página de erro do GitHub Pages
assets/site.css         Estilos de todas as páginas (gerado na migração, não reformatar)
assets/app.css          Estilos do menu mobile, modais e formulários
assets/app.js           Todo o comportamento: cookies, menu, carrosséis, formulários, modais
assets/img/             Imagens. Nomes em minúsculas com hífens
assets/fonts/           Fontes WOFF2 do site
docs/                   PDFs públicos
og/bool-share-2400x1260.png Imagem de partilha nas redes sociais (2400x1260, logo da Bool). Ao trocar a imagem, mudar o nome do ficheiro: o LinkedIn guarda em cache a imagem pelo endereço
favicon.svg, favicon.png, apple-touch-icon.png, robots.txt, sitemap.xml, CNAME
scripts/check-site.js   Verificação de SEO antes de publicar (corre no hook .githooks/pre-push)
```

## Regras

### Cabeçalho e rodapé estão copiados em todas as páginas

Não há componente partilhado. O `<header class="site-header">` e o `<footer>` existem em cada um dos 13 ficheiros HTML e têm de ser idênticos. Quando mudares um link do menu, um texto do rodapé ou uma rede social, aplica a mesma alteração em todos os ficheiros e confirma com uma pesquisa (`grep`) que não ficou nenhuma cópia diferente. Única exceção: o atributo `aria-current="page"` e a classe `nav-link--active` marcam a página atual e são diferentes em cada ficheiro.

### Os atributos `data-c-*` ligam o HTML ao CSS

Muitos elementos têm um atributo como `data-c-section-intro` ou `data-c-footer`. É a marca do componente a que o CSS pertence: as regras em `site.css` só se aplicam a elementos com essa marca. Ao copiar um bloco de HTML para outra página ou para criar um elemento novo, copiar os atributos junto. Nunca os apagar nem renomear.

### Todos os caminhos são relativos

O site tem de abrir diretamente do disco, com duplo clique num `index.html`. Por isso nunca se usa um caminho a começar por `/`.

- Da homepage para outra página: `about/index.html`
- De uma página para outra: `../services/index.html`
- Para uma secção de outra página: `../services/index.html#howWeWork`
- Para uma imagem: `../assets/img/nome.webp` (ou `assets/img/nome.webp` a partir da homepage)

Exceção: o `404.html` usa caminhos a começar por `/` (`/assets/site.css`, `/services/index.html`). O GitHub Pages mostra-o em qualquer URL que não exista, incluindo subpastas, onde os caminhos relativos deixariam a página sem estilos. O cabeçalho e o rodapé continuam iguais aos das outras páginas, só muda o prefixo dos caminhos.

Os únicos URLs absolutos são os externos (`https://...`), o `rel="canonical"` e as meta tags Open Graph, que têm de apontar para `https://bool.pt/...`.

### JavaScript

Todo o comportamento vive em `assets/app.js`, um único ficheiro clássico, carregado com `defer`. Não usar `type="module"`, nem `import`, nem `fetch` de ficheiros locais: o Chrome bloqueia tudo isso quando a página é aberta do disco. Cada bloco do ficheiro está numerado e comentado. Os identificadores públicos (Google Analytics, LinkedIn, Turnstile, URL da API dos formulários) estão no topo, em `CONFIG`.

Algumas classes CSS usadas pelo JavaScript vêm do stylesheet original e têm nomes gerados, como `_banner_1vaau_1`. Estão todas listadas uma vez no objeto `CSS` no topo do `app.js`. Não as renomear sem renomear também em `site.css` e no HTML.

### Imagens

Guardar em `assets/img/`, nome em minúsculas e com hífens, já otimizadas: WebP para fotografias (largura máxima 1600 px, qualidade 80), SVG para logótipos. Todas as imagens levam `width`, `height`, `alt` e `loading="lazy"`, exceto a primeira imagem visível de cada página, que não leva `loading="lazy"`.

O `alt` descreve em inglês o que se vê na imagem, até cerca de 125 caracteres, sem nomes de clientes. A mesma imagem leva o mesmo `alt` em todo o lado. Uma imagem só decorativa leva `alt=""` e `aria-hidden="true"` na própria `<img>`.

### Novo artigo, nova página

Para uma página nova, copiar a pasta de uma página parecida, mudar o conteúdo, o `<title>`, a `meta description`, o `canonical` e as meta tags Open Graph, e acrescentar o link onde fizer sentido. Se a página for pública, acrescentá-la também ao `sitemap.xml` (o `robots.txt` aponta para ele). Ficam fora do sitemap a 404, as páginas escondidas (Events, Careers) e as landing pages de campanha em `lp/`.

Cada artigo da área Insights é uma página própria em `blog/<slug>/index.html` (slug em inglês, minúsculas e hífens), feita a partir de um artigo existente. O texto vem do artigo publicado no LinkedIn da Bool, sem alterações. Ao publicar um artigo novo, atualizar também:

1. a grelha em `blog/index.html` (secção `knowledgeCenter`): um cartão novo no topo, os artigos ficam do mais recente para o mais antigo;
2. a secção `insightsPreview` da homepage (`index.html`): mostra sempre os 3 artigos mais recentes, por isso o novo entra em primeiro e o mais antigo dos três sai;
3. os "Related insights" de 2 ou 3 artigos do mesmo tema, se fizer sentido;
4. o `sitemap.xml`: uma linha `<url>` nova com o endereço `https://bool.pt/blog/<slug>/` e a data do dia em `<lastmod>`.

A capa de cada artigo é única: não repetir uma imagem já usada noutra página do site.

A secção `newsUpdates` de `blog/index.html` junta notícias da Bool, eventos e comunidade a partir dos posts do LinkedIn: um `<li>` por post, do mais recente para o mais antigo, com `data-f0` igual a `Event`, `Community` ou `Bool News` (é o que os filtros usam). A imagem do post é copiada para `assets/img/news/`; nunca usar o link `media.licdn.com`, que expira.

### Casos de estudo

Cada caso tem uma página própria em `portfolio/<slug>/index.html`, com o texto completo, e um cartão em `portfolio/index.html`. O resumo, a indústria e a imagem aparecem nos dois sítios e têm de ser iguais: o `check-site.js` falha se não forem. Os cartões de `services/index.html` abrem as mesmas páginas.

Para um caso novo: copiar a pasta de um caso, mudar o conteúdo, o `<title>`, a `meta description`, o `canonical` e as Open Graph, acrescentar o cartão e a linha no `sitemap.xml`. A indústria e a tecnologia de cada caso (`data-f0` e `data-f1` do cartão) são decididas pelo marketing: não reclassificar casos nem mudar os filtros sem pedido. Nunca escrever nomes de clientes.

A foto do caso `weekly-production-planning` é também a capa do artigo sobre o mesmo projeto, exceção aprovada à regra das capas únicas.

### Página de training OutSystems (temporária, marca Code for All_)

`outsystems-courses/index.html` é, por agora, uma cópia estática de https://blog.codeforall.com/en/outsystems-courses com a identidade da Code for All_, mais uma faixa no topo a dizer que a Bool faz parte do grupo. O rebrand desta área para a Bool fica para depois. Enquanto isso:

- tudo o que a página usa (CSS, scripts, imagens, fontes) está em `outsystems-courses/cfa/`; não usa `assets/site.css`, `assets/app.css` nem `assets/app.js`, e não tem o cabeçalho nem o rodapé das outras páginas, por isso fica fora da regra das cópias idênticas;
- os botões "Contact Us" apontam para `../contacts/index.html`;
- a fonte dos títulos (Vox) vem do Adobe Fonts (`use.typekit.net`), a única dependência externa; sem internet os títulos aparecem noutra fonte;
- a versão com a marca Bool, feita antes, está no histórico do git: `git show 5463159:outsystems-courses/index.html`. As imagens dela continuam em `assets/img/` (`trainer-*.webp`, `outsystems-gold-partner.png`, `outsystems-partner-of-the-year-2021.png`).

### Consentimento de cookies

O banner, a memória da decisão e o carregamento do Google Analytics e do LinkedIn Insight estão na secção 2 e 3 do `app.js`. Nenhum tracker pode carregar sem consentimento. Se mudarem as categorias ou as ferramentas, aumentar `CONSENT_VERSION` para voltar a pedir consentimento a toda a gente, e atualizar as páginas `cookies/` e `privacy/`.

### Formulários

Os formulários fazem POST para a API em `CONFIG.apiBase` (`/contact`, `/subscribe`, `/event`) com um token do Cloudflare Turnstile. Só funcionam em bool.pt: do disco ou de localhost o captcha não carrega e o envio falha. Isso é esperado.

### Content-Security-Policy

Cada página tem uma `<meta http-equiv="Content-Security-Policy">` que lista os domínios externos com que o site pode comunicar: a API dos formulários, o Turnstile, o Google Analytics e o LinkedIn. O browser bloqueia tudo o que não estiver na lista, sem aviso visível ("Failed to fetch"). Se mudar o URL da API ou entrar uma ferramenta nova, acrescentar o domínio à diretiva certa nas 13 páginas e confirmar com `grep` que ficaram todas iguais.

## Testar

1. Abrir o `index.html` da página no browser, a partir do disco. Texto, imagens, layout, menu mobile, carrosséis e modais funcionam assim.
2. Para os formulários, só depois de publicado.
3. Antes de publicar: `node scripts/check-site.js`. Falha se o sitemap estiver errado, se uma página do sitemap não tiver title, meta description (máximo 160 caracteres) ou exatamente um H1, se houver headings vazios ou imagens sem `alt`. Para correr sozinho em cada push para o `master`, ativar uma vez por computador: `git config core.hooksPath .githooks`.

## Publicar

Commit no `master` e push. O GitHub Pages publica o branch tal como está. Não há passo de build. Um commit errado fica no ar até ao commit seguinte, por isso rever o diff antes de fazer push.

Mensagens de commit curtas, em inglês, a dizer o que mudou para quem lê o histórico: `Update team page: add Maria Santos`, `Fix broken link in footer`.

## Histórico

Este site substituiu, em outubro de 2026, um monorepo Astro/React com o mesmo conteúdo. O HTML foi gerado a partir do build desse projeto e limpo; o JavaScript foi reescrito à mão. O monorepo Astro e o conversor usado na migração ficaram guardados no branch `astro-site`.
