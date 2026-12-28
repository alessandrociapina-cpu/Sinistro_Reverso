import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import '../recorte.js';
import { OUTRA_SENHA, RAIZ, SENHA, baseCifrada, digitarSenha, usarBase } from './apoio.mjs';
import { CSV_MATERIAIS, CSV_SERVICOS, CSV_SERVICOS_PARTIDO } from './dados-ficticios.mjs';

const { SabespRecorte } = globalThis;
const esperado = JSON.parse(fs.readFileSync(path.join(RAIZ, 'tests/recorte-esperado.json'), 'utf8'));
const csv = (texto, codificacao = 'utf8') => ({ name: 'planilha.csv', mimeType: 'text/csv', buffer: Buffer.from(texto, codificacao) });

async function escolherPlanilhas(page, servicos, materiais) {
  await page.locator('#arquivo-servicos').setInputFiles(servicos);
  await page.locator('#arquivo-materiais').setInputFiles(materiais);
}

async function gerarArquivo(page) {
  const [arquivo] = await Promise.all([page.waitForEvent('download'), page.locator('#gerar-base').click()]);
  expect(arquivo.suggestedFilename()).toBe('precos.cifrado.js');
  return fs.readFileSync(await arquivo.path(), 'utf8');
}

// recorte-esperado.json foi gerado pelo antigo recortar-bases.mjs com estas mesmas planilhas.
test('o recorte da o mesmo resultado que o script antigo', () => {
  const servicos = SabespRecorte.servicos(CSV_SERVICOS);
  const materiais = SabespRecorte.materiais(CSV_MATERIAIS);
  expect(servicos.itens).toEqual(esperado.servicos);
  expect(materiais.itens).toEqual(esperado.materiais);
  expect([...servicos.erros, ...materiais.erros]).toEqual([]);
  expect(servicos.resumo).toEqual({ lidos: 12, siis: 2, duplicatas: 1, foraDoEscopo: 2, outrasClasses: 3, aproveitados: 6 });
  expect(materiais.avisos).toEqual(['Código HM90004 aparece mais de uma vez com dados diferentes. Ficou o primeiro.']);
});

test('junta os servicos que o Excel partiu em duas linhas', () => {
  const partido = SabespRecorte.servicos(CSV_SERVICOS_PARTIDO);
  expect(partido.erros).toEqual([]);
  expect(partido.avisos).toEqual([]);
  expect(partido.itens).toEqual(esperado.servicos);
  expect(partido.resumo).toEqual({ lidos: 8, siis: 8, duplicatas: 1, foraDoEscopo: 0, outrasClasses: 1, aproveitados: 6 });
  expect(SabespRecorte.referenciaDe(partido.itens)).toBe('jan/2030');
});

test('servico partido sem a segunda linha e acusado, sem pegar o preco do vizinho', () => {
  const linhas = CSV_SERVICOS_PARTIDO.split('\r\n');
  const { erros, itens } = SabespRecorte.servicos([linhas[0], linhas[1], ...linhas.slice(7, 9)].join('\n'));
  expect(erros).toEqual(['Código 900000001: sem unidade.', 'Código 900000001: preço vazio ou zerado.']);
  expect(itens.at(-1)).toMatchObject({ 'ITEM': 900000007, 'UNID': 'M3', 'PREÇO': '44,00' });
});

test('o recorte recusa planilha com preco invalido, zerado ou sem unidade', () => {
  const cabecalho = CSV_SERVICOS.split('\r\n')[0];
  const erros = linha => SabespRecorte.servicos(`${cabecalho}\n${linha}`).erros;
  expect(erros('900000001;REPARO DE REDE DE ÁGUA;jan/30;M;a combinar')).toEqual(['Código 900000001: preço inválido (a combinar).']);
  expect(erros('900000001;REPARO DE REDE DE ÁGUA;jan/30;M;')).toEqual(['Código 900000001: preço vazio ou zerado.']);
  expect(erros('900000001;REPARO DE REDE DE ÁGUA;jan/30;;9,99')).toEqual(['Código 900000001: sem unidade.']);
  expect(erros('900000001;REPARO DE REDE DE ÁGUA;jan/30;M;9,99')).toEqual([]);
});

for (const [nome, codificacao] of [['UTF-8', 'utf8'], ['Windows-1252', 'latin1']]) {
  test(`gera de CSV em ${nome} um arquivo que o app abre`, async ({ page }) => {
    await usarBase(page, '');
    await page.goto('/atualizar-base.html');
    await escolherPlanilhas(page, csv(CSV_SERVICOS, codificacao), csv(CSV_MATERIAIS, codificacao));
    await expect(page.locator('#referencia')).toHaveValue('jan/2030');
    await expect(page.locator('#resumo tr.total')).toHaveText('Ficam na base65');

    await page.locator('#gerar-senha').click();
    const senha = await page.locator('#senha-nova').inputValue();
    expect(senha).toMatch(/^([a-km-np-z2-9]{4}-){3}[a-km-np-z2-9]{4}$/);
    const conteudo = await gerarArquivo(page);
    await expect(page.locator('#resultado')).toContainText('6 serviços e 5 materiais, referência jan/2030');
    expect(conteudo).not.toContain('FICT');
    expect(conteudo).not.toContain(senha);

    await usarBase(page, conteudo);
    await page.goto('/');
    await digitarSenha(page, senha);
    await expect(page.locator('.aviso-precos-texto')).toHaveText('Preços liberados.');
    await page.locator('#tabela-servicos .desc-input').first().fill('escavação de vala fictícia');
    await page.locator('#tabela-servicos .autocomplete-list div').first().click();
    await expect(page.locator('.val-servico').first()).toHaveValue('2.345.678,90');
  });
}

test('aceita os arquivos .js antigos', async ({ page }) => {
  await usarBase(page, '');
  await page.goto('/atualizar-base.html');
  const js = (nome, variavel, itens) => ({ name: nome, mimeType: 'text/javascript', buffer: Buffer.from(`const ${variavel} = \n${JSON.stringify(itens, null, 1)};\n`) });
  await escolherPlanilhas(page, js('servicos.js', 'baseServicos', esperado.servicos), js('materiais.js', 'baseMateriais', esperado.materiais));
  await page.locator('#senha-nova').fill(SENHA);
  await gerarArquivo(page);
  await expect(page.locator('#resultado')).toContainText('6 serviços e 5 materiais');
});

test('com erro na planilha ou senha curta nao gera', async ({ page }) => {
  await usarBase(page, '');
  await page.goto('/atualizar-base.html');
  await page.locator('#senha-nova').fill(SENHA);
  await escolherPlanilhas(page, csv(CSV_MATERIAIS), csv(CSV_SERVICOS));
  await expect(page.locator('#erros')).toContainText('Confira se é a planilha de serviços');
  await expect(page.locator('#gerar-base')).toBeDisabled();

  await escolherPlanilhas(page, csv(CSV_SERVICOS), csv(CSV_MATERIAIS));
  await page.locator('#referencia').fill('setembro');
  await expect(page.locator('#erros')).toContainText('Referência fora do formato');
  await expect(page.locator('#gerar-base')).toBeDisabled();

  await page.locator('#referencia').fill('Set/2030');
  await page.locator('#senha-nova').fill('curta');
  await page.locator('#gerar-base').click();
  await expect(page.locator('#resultado')).toContainText('pelo menos 16');
});

// Base "no ar" para comparar com as planilhas ficticias. O 900000002 e classe B:
// ja esta no app, entao continua mesmo fora dos criterios. O 900000099 saiu do SPO
// e tem a mesma descricao do 900000007, que e novo.
const servicoNoAr = (codigo, descricao, preco) => ({ 'ITEM': codigo, 'DESCRIÇÃO': descricao, 'DATA I0': 'dez/29', 'UNID': 'M', 'PREÇO': preco });
const materialNoAr = (codigo, descricao, preco) => ({ 'Código': codigo, 'Descrição': descricao, 'Unid. Med.': 'm', 'Preço': preco });
const basesNoAr = {
  servicos: [
    servicoNoAr(900000001, 'REPARO DE REDE DE ÁGUA FICTÍCIO DN 50 (A)', '9,00'),
    servicoNoAr(900000002, 'REPARO DE REDE DE ÁGUA FICTÍCIO DN 50 (B)', '10,00'),
    servicoNoAr(900000099, 'Aterro de vala fictício', '40,00')
  ],
  materiais: [
    materialNoAr('HM90001', 'TUBO PVC FICTÍCIO DN=50 MM', '12,30'),
    materialNoAr('HM90099', 'VÁLVULA FICTÍCIA QUE SAIU DO SPO', '5,00')
  ]
};
const linhaResumo = (page, rotulo) => page.locator('#resumo tr').filter({ hasText: rotulo }).locator('td');

async function abrirComBaseNoAr(page) {
  await usarBase(page, await baseCifrada({ bases: basesNoAr, referencia: 'dez/2029' }));
  await page.goto('/atualizar-base.html');
  await escolherPlanilhas(page, csv(CSV_SERVICOS), csv(CSV_MATERIAIS));
}

test('mantem os codigos do app, lista os novos desmarcados e mostra os que sairam', async ({ page }) => {
  await abrirComBaseNoAr(page);
  await expect(page.locator('#sem-resumo')).toHaveText('Para ver o que muda, digite a senha atual da equipe.');
  await expect(page.locator('#gerar-base')).toBeDisabled();

  await page.locator('#senha-atual').fill(SENHA);
  await expect(page.locator('#situacao-senha')).toContainText('Base atual aberta: 3 serviços e 2 materiais, referência dez/2029');
  await expect(linhaResumo(page, 'Já estão no app e continuam')).toHaveText(['Já estão no app e continuam', '2', '1']);
  await expect(linhaResumo(page, 'com preço diferente')).toHaveText(['Desses, com preço diferente', '1', '0']);
  await expect(linhaResumo(page, 'Novos marcados')).toHaveText(['Novos marcados', '0 de 5', '0 de 4']);
  await expect(linhaResumo(page, 'Saem do app')).toHaveText(['Saem do app', '1', '1']);
  await expect(linhaResumo(page, 'Ficam na base')).toHaveText(['Ficam na base', '2', '1']);
  await expect(page.locator('#saem p')).toHaveText(['900000099 Aterro de vala fictício', 'HM90099 VÁLVULA FICTÍCIA QUE SAIU DO SPO']);

  const novos = page.locator('#novos label');
  await expect(novos).toHaveCount(9);
  await expect(page.locator('#novos input:checked')).toHaveCount(0);
  const trocado = novos.filter({ hasText: '900000007' });
  await expect(trocado).toContainText('Mesma descrição do código 900000099, que saiu.');
  await trocado.locator('input').check();
  await expect(linhaResumo(page, 'Ficam na base')).toHaveText(['Ficam na base', '3', '1']);

  const conteudo = await gerarArquivo(page);
  await expect(page.locator('#resultado')).toContainText('3 serviços e 1 materiais, referência jan/2030. A senha é a mesma');
  await usarBase(page, conteudo);
  await page.goto('/');
  await digitarSenha(page, SENHA);
  await expect(page.locator('.aviso-precos-texto')).toHaveText('Preços liberados.');
  expect(await page.evaluate(() => [...dbServicos, ...dbMateriais].map(i => `${i.NPRECO}=${i.PUNIT}`)))
    .toEqual(['900000001=11,10', '900000002=10,00', '900000007=44,00', 'HM90001=12,30']);
});

test('marcar todos inclui os novos e desmarcar todos os tira', async ({ page }) => {
  await abrirComBaseNoAr(page);
  await page.locator('#senha-atual').fill(SENHA);
  await page.locator('#marcar-todos').click();
  await expect(linhaResumo(page, 'Ficam na base')).toHaveText(['Ficam na base', '7', '5']);
  await page.locator('#desmarcar-todos').click();
  await expect(linhaResumo(page, 'Ficam na base')).toHaveText(['Ficam na base', '2', '1']);
});

test('senha que nao abre a base do app nao deixa gerar', async ({ page }) => {
  await abrirComBaseNoAr(page);
  await page.locator('#senha-atual').fill(SENHA);
  await expect(page.locator('#gerar-base')).toBeEnabled();
  await page.locator('#senha-atual').fill(OUTRA_SENHA);
  await expect(page.locator('#situacao-senha')).toContainText('não abre a base que está no app');
  await expect(page.locator('#gerar-base')).toBeDisabled();

  // Nem trocando a senha: um engano na atual esconderia a comparacao.
  await page.locator('#trocar-senha').check();
  await page.locator('#gerar-senha').click();
  await expect(page.locator('#gerar-base')).toBeDisabled();
});

test('troca a senha da equipe comparando com a base atual', async ({ page }) => {
  await abrirComBaseNoAr(page);
  await page.locator('#senha-atual').fill(SENHA);
  await page.locator('#trocar-senha').check();
  await page.locator('#senha-nova').fill(OUTRA_SENHA);
  await expect(page.locator('#gerar-base')).toBeEnabled();
  const conteudo = await gerarArquivo(page);
  await expect(page.locator('#resultado')).toContainText('A senha mudou: avise a equipe');

  await usarBase(page, conteudo);
  await page.goto('/');
  await digitarSenha(page, SENHA);
  await expect(page.locator('.janela-senha-erro')).toContainText('Senha não confere');
  await page.locator('.campo-senha').fill(OUTRA_SENHA);
  await page.locator('.btn-abrir-precos').click();
  await expect(page.locator('.aviso-precos-texto')).toHaveText('Preços liberados.');
});

test('com a senha atual perdida, gera outra base so pelos criterios', async ({ page }) => {
  await abrirComBaseNoAr(page);
  await page.locator('#trocar-senha').check();
  await expect(page.locator('#sem-senha-atual')).toBeVisible();
  await page.locator('#gerar-senha').click();
  await expect(linhaResumo(page, 'Ficam na base')).toHaveText(['Ficam na base', '6', '5']);
  await gerarArquivo(page);
  await expect(page.locator('#resultado')).toContainText('6 serviços e 5 materiais');
});

test('a verificacao de sigilo acusa base aberta e base cifrada fraca', async ({}, info) => {
  const pasta = info.outputPath('repositorio');
  fs.mkdirSync(pasta, { recursive: true });
  execFileSync('git', ['init', '-q'], { cwd: pasta });
  const verificar = arquivos => {
    for (const antigo of fs.readdirSync(pasta)) if (antigo !== '.git') fs.rmSync(path.join(pasta, antigo), { recursive: true });
    for (const [nome, texto] of Object.entries(arquivos)) {
      fs.mkdirSync(path.dirname(path.join(pasta, nome)), { recursive: true });
      fs.writeFileSync(path.join(pasta, nome), texto);
    }
    execFileSync('git', ['add', '-A'], { cwd: pasta });
    const { status, stderr } = spawnSync(process.execPath, [path.join(RAIZ, 'scripts/verificar-sigilo.mjs'), pasta], { encoding: 'utf8' });
    return { status, stderr };
  };
  return baseCifrada().then(boa => {
    expect(verificar({ 'precos.cifrado.js': boa, 'tests/a.js': 'const baseServicos = [{ "PREÇO": "1,00" }];' }).status).toBe(0);
    for (const arquivos of [
      { 'servicos.js': '' }, { 'dados/materiais.json': '' }, { 'planilha.CSV': '' }, { 'planilha.xlsx': '' },
      { 'app.js': 'const baseMateriais = [];' }, { 'copia.txt': '{ "PREÇO": "1,00" }' }, { 'copia.txt': '{ "Preço": 1.5 }' },
      { 'precos.cifrado.js': boa.replace('"iteracoes":600000', '"iteracoes":1000') },
      { 'precos.cifrado.js': boa.replace('{', '{"senha":"x",') },
      { 'precos.cifrado.js': `${boa}const extra = 1;` }
    ]) expect(verificar(arquivos).status, Object.keys(arquivos)[0]).toBe(1);
  });
});
