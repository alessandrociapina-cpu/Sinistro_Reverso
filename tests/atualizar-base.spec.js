import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import '../recorte.js';
import { OUTRA_SENHA, RAIZ, SENHA, baseCifrada, digitarSenha, usarBase } from './apoio.mjs';
import { CSV_MATERIAIS, CSV_SERVICOS } from './dados-ficticios.mjs';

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
    await expect(page.locator('#resumo tr.total')).toContainText('Entram na base65');

    await page.locator('#gerar-senha').click();
    const senha = await page.locator('#senha').inputValue();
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
  await page.locator('#senha').fill(SENHA);
  await gerarArquivo(page);
  await expect(page.locator('#resultado')).toContainText('6 serviços e 5 materiais');
});

test('com erro na planilha ou senha curta nao gera', async ({ page }) => {
  await usarBase(page, '');
  await page.goto('/atualizar-base.html');
  await page.locator('#senha').fill(SENHA);
  await escolherPlanilhas(page, csv(CSV_MATERIAIS), csv(CSV_SERVICOS));
  await expect(page.locator('#erros')).toContainText('Confira se é a planilha de serviços');
  await expect(page.locator('#gerar-base')).toBeDisabled();

  await escolherPlanilhas(page, csv(CSV_SERVICOS), csv(CSV_MATERIAIS));
  await page.locator('#referencia').fill('setembro');
  await expect(page.locator('#erros')).toContainText('Referência fora do formato');
  await expect(page.locator('#gerar-base')).toBeDisabled();

  await page.locator('#referencia').fill('Set/2030');
  await page.locator('#senha').fill('curta');
  await page.locator('#gerar-base').click();
  await expect(page.locator('#resultado')).toContainText('pelo menos 16');
});

test('avisa quando a senha nao e a da base publicada', async ({ page }) => {
  await usarBase(page, await baseCifrada());
  await page.goto('/atualizar-base.html');
  await escolherPlanilhas(page, csv(CSV_SERVICOS), csv(CSV_MATERIAIS));

  await page.locator('#senha').fill(OUTRA_SENHA);
  await gerarArquivo(page);
  await expect(page.locator('#resultado')).toContainText('a senha é diferente da usada na base publicada');

  await page.locator('#senha').fill(SENHA);
  await gerarArquivo(page);
  await expect(page.locator('#resultado')).toContainText('ninguém vai precisar digitar de novo');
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
