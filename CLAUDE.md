# Sinistro Reverso — instrucoes do projeto

Aplicativo de laudo de recuperacao de danos a redes de agua e esgoto (OVMS/Sabesp).
PWA estatico, sem backend, publicado pelo GitHub Pages a partir da branch `main`.

## REGRA CRITICA: preco aberto nunca entra no repositorio

O repositorio e **publico**. Os precos do SPO so podem existir aqui cifrados, em
`precos.cifrado.js`. Vale para planilhas, `servicos.js`, `materiais.js`, testes,
exemplos e mensagens de commit. Testes usam itens, precos e senhas inventados.

**Nunca pedir, receber ou escrever a senha verdadeira**, nem no chat, em codigo,
em teste ou em variavel do CI. Se o usuario a enviar por engano, avisar que ela
deve ser trocada.

Quem atualiza a base e o usuario, em `atualizar-base.html`, no computador dele. Se
ele enviar as planilhas do SPO, orientar a usar a pagina em vez de converte-las
aqui. O `precos.cifrado.js` pronto pode ser enviado pelo chat e comitado:

```
node scripts/verificar-sigilo.mjs   # formato do arquivo e ausencia de preco aberto
```

O recorte de escopo continua valendo (criterios em `DATA_SOURCES.md`, codigo em
`recorte.js`). Se um criterio mudar, `tests/recorte-esperado.json` muda junto.

## Precos com senha

- `cofre.js` usa so `crypto.subtle`. Nao trocar por biblioteca externa nem baixar
  as 600.000 iteracoes. Mudar o formato do arquivo invalida a base publicada.
- O app tambem e aberto do disco (`file://`), onde `fetch` e `type="module"`
  falham. Por isso a base e um `.js` e os scripts sao comuns.
- Nenhum campo da janela de senha pode ter `id`: `salvarProjeto()` grava todo
  `input[id]` no arquivo do projeto.
- Todos os apps em `alessandrociapina-cpu.github.io` dividem cache e banco do
  navegador. Usar nomes proprios e apagar so `sabesp-orcamento-cache-*`.
- `atualizar-base.html` fica fora do cache do `sw.js` e sem link na tela principal.

## Checklist de release

Toda alteracao visivel ao usuario sobe a versao em quatro lugares, que devem
ficar iguais:

1. `version.js` — `version`, `displayVersion` e nova entrada no topo de `releaseNotes`
2. `index.html` — `.version-badge` e novo `<li data-version="...">` no changelog
3. `sw.js` — `CACHE_VERSION` (sem isso o PWA serve a versao antiga em cache)
4. `package.json` — `version`

Trocar so o `precos.cifrado.js` nao exige versao nova.

## Testes

```
npm test    # verificacao de sigilo + Playwright em computador e celular
```

O Playwright roda com `serviceWorkers: 'block'`, para as bases ficticias trocadas
com `page.route` valerem. Os testes que precisam do service worker sobem servidor
proprio (`servirApp`, em `tests/apoio.mjs`).

A suite unitaria roda no navegador em `index.html?tests=true` e expoe o
resultado em `window.__SABESP_TEST_RESULTS__`. As assercoes de versao leem de
`SABESP_APP_INFO`, de proposito, para nao desatualizarem a cada release.

O Playwright instalado pode nao encontrar o navegador do ambiente; nesse caso
usar `launchOptions.executablePath` apontando para o Chromium disponivel, em
config temporaria fora do versionamento.

## Valores com vigencia legal

UFESP e tarifa de agua mudam por exercicio e o laudo deve usar o valor vigente
**na data da ocorrencia**, nao o atual. `calculos.js` tem `TABELA_UFESP` por ano.
Nao estimar esses valores: so preencher com a publicacao oficial, registrando a
fonte em `DATA_SOURCES.md`. Fora da tabela, a interface alerta o usuario.

## Calculo de agua perdida

O motor esta em `calculos.js`, puro e congelado com `Object.freeze`. Pontos que
nao devem ser revertidos por engano:

- A vazao e limitada pela capacidade hidraulica da tubulacao: teto de 6 m/s
  sempre, mais perda de carga por Hazen-Williams quando a distancia ate a fonte
  e informada. Sem isso o orificio com carga estatica plena produz velocidades
  de 11 a 26 m/s, fisicamente implausiveis.
- O campo de tempo e o vazamento **ate o fechamento dos registros** e funciona
  como teto do periodo faturavel, nos dois modos de calculo.
- Em Secao Plena a pressao decai de P0 a zero ao longo do vazamento, de modo que
  a vazao media e 2/3 de Q0: `V = (2/3) x Q0 x T_efetivo`.
- A area do furo nunca pode exceder a secao do tubo.

## Idioma

Interface, mensagens, commits e documentacao em portugues do Brasil.
Valores numericos no formato BR: virgula decimal e ponto de milhar.
