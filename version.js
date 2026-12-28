window.SABESP_APP_INFO = Object.freeze({
  version: '7.1.1',
  displayVersion: 'v7.1.1',
  releaseNotes: [
    {
      version: '7.1.1',
      displayVersion: 'v7.1.1',
      summary: 'Pagina de atualizar a base: le a planilha de servicos em que cada item ficou partido em duas linhas ao ser colado no Excel como texto, e ignora cabecalho repetido no meio da tabela.'
    },
    {
      version: '7.1.0',
      displayVersion: 'v7.1',
      summary: 'Pagina de atualizar a base: compara as planilhas novas com os precos do aplicativo, mantem os codigos que ja estao nele, deixa escolher quais codigos novos incluir e mostra os que sairam do SPO.'
    },
    {
      version: '7.0.0',
      displayVersion: 'v7.0',
      summary: 'Os precos de servicos e materiais passam a abrir com a senha da equipe, digitada uma vez por aparelho e valida tambem sem internet. O calculo de agua, o laudo e a impressao continuam sem senha. A base e atualizada pelo proprio usuario em atualizar-base.html.'
    },
    {
      version: '6.3.1',
      displayVersion: 'v6.3.1',
      summary: 'Orientacao na interface sobre a janela de impressao: a numeracao das paginas ja e impressa pelo aplicativo, de modo que a opcao "Cabecalhos e rodapes" pode ficar desmarcada, pois so acrescenta a data e o titulo no topo.'
    },
    {
      version: '6.3.0',
      displayVersion: 'v6.3',
      summary: 'O endereco (URL) do aplicativo deixa de ser impresso pelo navegador no rodape das paginas do PDF, mesmo com "Cabecalhos e rodapes" marcado: a regra @page passa a definir conteudo proprio na margem inferior, que substitui o rodape automatico e imprime "Pagina X de Y". Requer Chrome/Edge 131 ou superior.'
    },
    {
      version: '6.2.0',
      displayVersion: 'v6.2',
      summary: 'Bases reduzidas ao escopo dos laudos para diminuir a exposicao de dados no repositorio publico: 777 servicos (de 4.063) e 2.547 materiais (de 4.358), de 1.594 KB para 682 KB. Servicos limitados aos grupos de reparo, assentamento, vala, pavimento, aterro, equipe, sondagem, interferencia, lastro, escoramento, transporte e remocao, somente classe A. Materiais limitados a hidromecanica mais tubos de concreto, pocos e tampoes; eletrica, equipamentos e mao de obra removidos. O recorte e reproduzivel por scripts/recortar-bases.mjs.'
    },
    {
      version: '6.1.0',
      displayVersion: 'v6.1',
      summary: 'Bases de servicos e materiais atualizadas para Sabesp SPO set/2026: 4.063 servicos e 4.358 insumos. Removidas 4.089 linhas SiiS (descricoes alternativas sem codigo) e 26 duplicatas exatas de servicos. O rotulo do banco de precos passa a Setembro/2026, com destaque em amarelo.'
    },
    {
      version: '6.0.1',
      displayVersion: 'v6.0.1',
      summary: 'UFESP do exercicio de 2026 preenchida na tabela oficial: R$ 38,42. Ocorrencias de 2026 passam a usar o valor vigente sem aviso de conferencia.'
    },
    {
      version: '6.0.0',
      displayVersion: 'v6.0',
      summary: 'Revisao do calculo de agua perdida. A vazao passa a ser limitada pela capacidade hidraulica da tubulacao (teto de 6 m/s sempre, mais perda de carga por Hazen-Williams quando a distancia ate a fonte e informada), eliminando as velocidades implausiveis de 11 a 26 m/s do orificio puro. O tempo de fechamento dos registros agora limita o periodo faturavel tambem em Area do Furo, a area do furo nao pode exceder a secao do tubo e a pressao tem faixa de plausibilidade. Novos parametros: alimentacao da ruptura por um ou dois lados, expansao da abertura com a pressao (FAVAD) e origem da pressao informada. UFESP passa a ter vigencia por exercicio. Corrige defeito em que a cobranca de agua reaparecia em dano de esgoto. O documento impresso traz memoria de calculo completa.'
    },
    {
      version: '5.11.0',
      displayVersion: 'v5.11',
      summary: 'Atualizacao do endereco da unidade OVMS no rodape: Av. Heitor Villa Lobos, 1229 - Vila Ema - CEP 12243-260 - Sao Jose dos Campos - SP, com telefone 55(12)3904-3202.'
    },
    {
      version: '5.10.0',
      displayVersion: 'v5.10',
      summary: 'Secao Plena: o campo de tempo passa a representar o vazamento ate o fechamento dos registros, limitando o periodo faturavel quando a ocorrencia se estende alem da interrupcao. A pressao decai de P0 a zero ao longo do vazamento, resultando em vazao media de 2/3 de Q0: V = (2/3) x Q0 x T_efetivo. Reverte o modelo de regime permanente introduzido na v5.9, que partia de leitura incorreta do campo.'
    },
    {
      version: '5.8.0',
      displayVersion: 'v5.8',
      summary: 'Atualizacao das bases de servicos e materiais para Sabesp SPO jun/2026: 3.514 servicos e 4.333 insumos.'
    },
    {
      version: '5.7.0',
      displayVersion: 'v5.7',
      summary: 'Padronizacao do formato BR (virgula decimal, ponto milhar) em todos os valores exibidos; BDI padrao alterado de 28% para 20%; rotulo do banco de precos passa a Marco/2026.'
    },
    {
      version: '5.6.0',
      displayVersion: 'v5.6',
      summary: 'Atualizacao das bases de servicos e materiais para Sabesp SPO mar/2026, com substituicao integral de servicos.js e materiais.js a partir do arquivo SPO_atualizado_mar_o2026.'
    },
    {
      version: '5.5.0',
      displayVersion: 'v5.5',
      summary: 'Secao Plena: Q0 agora calculado pela equacao de orificio (Cd=0,82) com pressao real da rede informada pelo usuario, substituindo tabela com valores incorretos. Formula completa: V = (2/3) x Cd x A x sqrt(2gH) x T_manobra.'
    },
    {
      version: '5.4.0',
      displayVersion: 'v5.4',
      summary: 'Secao Plena: calculo de agua perdida agora usa modelo de decaimento linear de pressao: V = (2/3) x Q0 x T_manobra, com campo Tempo ate fechamento da rede informado pelo usuario. Resultado fisicamente mais realista para tubos rompidos.'
    },
    {
      version: '5.3.0',
      displayVersion: 'v5.3',
      summary: 'Destaque visual de campos editaveis: fundo azul-claro e borda inferior nos inputs de tabela, BDI, nomes/cargos dos responsaveis e campos do rodape (contenteditable). Todos os destaques sao suprimidos na impressao.'
    },
    {
      version: '5.2.0',
      displayVersion: 'v5.2',
      summary: 'Versao unica do aplicativo, calculos puros separados, validacoes antes de salvar/imprimir, service worker mais robusto, metadados das bases e testes ampliados.'
    }
  ]
});
