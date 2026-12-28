# Sinistro Reverso

Aplicacao web estatica para montar planilhas orcamentarias de recuperacao de danos causados por concessionarias ou terceiros, usando precos de servicos e materiais da Sabesp SPO. Os precos sao publicados cifrados e abrem com a senha da equipe; o calculo de agua, o laudo e a impressao funcionam sem senha.

## Como usar

Abra `index.html` em um navegador moderno ou publique a pasta em um servidor estatico. A tela permite preencher dados da ocorrencia, calcular agua perdida, adicionar servicos e materiais, aplicar BDI, salvar um projeto em JSON e imprimir ou gerar PDF.

O projeto tambem funciona como PWA quando servido por HTTP/HTTPS, usando `manifest.json` e `sw.js` para cache local.

## Arquivos principais

- `index.html`: estrutura da planilha e campos de entrada.
- `styles.css`: layout de tela, responsivo mobile e regras de impressao A4.
- `app.js`: regras de calculo, estado, autocomplete, salvar/carregar projeto e PWA.
- `version.js`: fonte unica de versao e historico da ultima atualizacao exibida na interface.
- `calculos.js`: funcoes puras de calculo usadas pela interface e pelos testes.
- `precos.cifrado.js`: base de precos cifrada, gerada em `atualizar-base.html`.
- `cofre.js`: cifra e abre a base com senha, so com recursos do navegador.
- `recorte.js`: leitura das planilhas do SPO, recorte de escopo e validacao.
- `atualizar-base.html`: pagina onde o usuario gera a base cifrada.
- `DATA_SOURCES.md`: metadados e checklist de atualizacao das bases.
- `tests.js`: testes de funcoes puras executados no navegador com `?tests=true`.
- `scripts/verificar-sigilo.mjs`: falha se houver preco aberto entre os arquivos versionados.
- `tests/`: testes de navegador com Playwright, sempre com precos e senhas ficticios.

## Premissas de calculo

- `VALOR_UFESP`: valor usado para converter o total final em UFESPs. Deve ser atualizado anualmente conforme publicacao oficial do Estado de Sao Paulo.
- `PRECO_M3_AGUA_PADRAO`: valor padrao de agua por metro cubico. O campo e editavel na tela e deve seguir a tabela tarifaria aplicavel.
- `GRAVIDADE`: 9,81 m/s2.
- Vazao por area de furo: `Q = Cd * A * sqrt(2 * g * h)`, convertida para L/s.
- Vazao por secao plena: mesma equacao com `Cd = 0,82`, limitada pela capacidade hidraulica da tubulacao.
- BDI: aplicado sobre o subtotal de servicos e materiais.

Sempre valide as fontes tecnicas e economicas antes de usar o resultado como documento oficial de cobranca.

## Desenvolvimento

Instale dependencias e rode a validacao completa:

```bash
npm install
npm test
```

Rodar apenas a verificacao de sigilo:

```bash
npm run verificar:sigilo
```

Rodar apenas os testes de navegador:

```bash
npm run test:browser
```

Rodar os testes simples no proprio navegador:

```text
index.html?tests=true
```

## Atualizacao da base

1. Abra `atualizar-base.html` no Chrome ou Edge do computador.
2. Escolha os CSV de servicos e de insumos do SPO e confira a referencia.
3. Digite a senha atual da equipe. Ela abre a base que esta no app, para comparar com as planilhas.
4. Confira o que muda. Os codigos que ja estao no app recebem o preco novo; os que so existem na planilha aparecem desmarcados, para voce escolher; os que sairam do SPO saem do app.
5. Gere o arquivo e coloque o `precos.cifrado.js` baixado no lugar do antigo.

Para trocar a senha, marque "Trocar a senha da equipe": todos terao de digitar a nova. Se a atual se perdeu, deixe o campo dela em branco; sem comparacao, entram todos os itens que seguem os criterios de recorte.

Tudo acontece no navegador: nem as planilhas nem a senha sao enviadas. Nao e preciso mudar codigo nem versao. As planilhas e os arquivos `servicos.js` e `materiais.js` nunca entram no repositorio.

## Publicacao

Por ser uma aplicacao estatica, pode ser publicada em GitHub Pages ou qualquer servidor de arquivos. Para validar PWA e service worker, teste via `http://localhost` ou HTTPS; service workers nao funcionam de forma confiavel abrindo o arquivo diretamente via `file://`.
