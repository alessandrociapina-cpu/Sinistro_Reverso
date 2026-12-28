// Planilhas INVENTADAS no formato do SPO. Codigos, descricoes e precos nao
// existem: nenhum dado verdadeiro pode entrar neste arquivo.
// So usa caracteres que existem em Windows-1252, para testar as duas codificacoes.

export const CSV_SERVICOS = [
  'Núm. do Preço;Descrição;Data i0;Unid. Med.;Preço',
  '900000001;REPARO DE REDE DE ÁGUA FICTÍCIO DN 50 (A);jan/30;M;11,1',
  ';SiiS: REP.REDE AG. FICTICIO(A);;;',
  '900000002;REPARO DE REDE DE ÁGUA FICTÍCIO DN 50 (B);jan/30;M;10',
  ';SiiS: REP.REDE AG. FICTICIO(B);;;',
  '900000003;REPARO DE CERCA FICTÍCIA;jan/30;M;5,55',
  '900000004;SONDAGEM EM LEITO (VALA SECA) C/ LPB DO LEITO (C) - ÁGUA FICTÍCIA;jan/30;un;22,22',
  '900000005;SONDAGEM EM LEITO (VALA SECA) C/ LPB DO LEITO (A) - ÁGUA FICTÍCIA;jan/30;un;33,33',
  '900000006;ATERRO DE VALA FICTÍCIO (D);jan/30;M3;1,01',
  '900000007;ATERRO DE VALA FICTÍCIO;jan/30;M3;44',
  '900000007;ATERRO DE VALA FICTÍCIO;jan/30;M3;44',
  '900000008;"ASSENTAMENTO DE TUBO 1.1/2"" ; ESGOTO FICTÍCIO";jan/30;M;1.234,5',
  '',
  '900000009;PINTURA DE FACHADA FICTÍCIA;jan/30;M2;7,77',
  '900000010;ESCAVAÇÃO DE VALA FICTÍCIA;jan/30;M3;R$ 2.345.678,9',
  '900000011;LASTRO DE BRITA FICTÍCIO (A);jan/30;M3;66,06',
  ''
].join('\r\n');

// A mesma tabela colada da tela do SPO no Excel como texto, em duas telas: cada
// servico ocupa duas linhas e o cabecalho aparece de novo no meio.
export const CSV_SERVICOS_PARTIDO = [
  'Núm. do Preço;Descrição;Data i0;Unid. Med.;Preço;Esp. Tec.;Reg.',
  '900000001;REPARO DE REDE DE ÁGUA FICTÍCIO DN 50 (A);;;;;',
  'SiiS: REP.REDE AG. FICTICIO(A);jan/30;M;11,1;;regulamentação;',
  '900000002;REPARO DE REDE DE ÁGUA FICTÍCIO DN 50 (B);;;;;',
  'SiiS: REP.REDE AG. FICTICIO(B);jan/30;M;10;;regulamentação;',
  '900000005;SONDAGEM EM LEITO (VALA SECA) C/ LPB DO LEITO (A) - ÁGUA FICTÍCIA;;;;;',
  'SiiS: SOND.LEITO;jan/30;un;33,33;NT-0;regulamentação;',
  '900000007;ATERRO DE VALA FICTÍCIO;;;;;',
  'SiiS: ATERRO FICT.;jan/30;M3;44;;regulamentação;',
  'Núm. do Preço;Descrição;Data i0;Unid. Med.;Preço;Esp. Tec.;Reg.',
  '900000007;ATERRO DE VALA FICTÍCIO;;;;;',
  'SiiS: ATERRO FICT.;jan/30;M3;44;;regulamentação;',
  '900000008;"ASSENTAMENTO DE TUBO 1.1/2"" ; ESGOTO FICTÍCIO";;;;;',
  'SiiS: ASS.TUBO;jan/30;M;1.234,5;;regulamentação;',
  '900000010;ESCAVAÇÃO DE VALA FICTÍCIA;;;;;',
  'SiiS: ESCAV.;jan/30;M3;2.345.678,9;;regulamentação;',
  '900000011;LASTRO DE BRITA FICTÍCIO (A);;;;;',
  'SiiS: LASTRO;jan/30;M3;66,06;;regulamentação;',
  ''
].join('\r\n');

export const CSV_MATERIAIS = [
  'Código;Descrição;Unid. Med. ;Preço',
  'MO90001;*AJUDANTE FICTÍCIO;H;1,23',
  'HM90001;TUBO PVC FICTÍCIO DN=50 MM;m;12,3',
  'HM90002;"CURVA 90° FICTÍCIA D=2""";un;45',
  'EL90001;CURVA DE ELETRODUTO FICTÍCIA;un;6,78',
  'CV90001;TUBO DE CONCRETO FICTÍCIO DN=300 MM;m;210,5',
  'CV90002;PORTA DE MADEIRA FICTÍCIA;un;99,99',
  'CV90003;TAMPÃO FICTÍCIO PARA POÇO DE VISITA;un;1.500',
  'HM90003;SiiS: VALVULA FICTICIA;un;1,00',
  'HM90004;VÁLVULA DE GAVETA FICTÍCIA DN=100 MM;un;789,01',
  'HM90004;VÁLVULA DE GAVETA FICTÍCIA DN=100 MM;un;999,99',
  'EQ90001;BOMBA FICTÍCIA;h;8,88',
  'SV90001;SERVIÇO FICTÍCIO;un;9,99',
  ''
].join('\r\n');
