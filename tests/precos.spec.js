import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { OUTRA_SENHA, SENHA, baseCifrada, basesFicticias, digitarSenha, servirApp, usarBase } from './apoio.mjs';

const buscaServico = page => page.locator('#tabela-servicos .desc-input').first();
const sugestoes = page => page.locator('#tabela-servicos .autocomplete-list div:visible');
const aviso = page => page.locator('.aviso-precos-texto');

async function abrirApp(page, opcoes) {
  await usarBase(page, await baseCifrada(opcoes));
  await page.goto('/');
}

const projeto = (tabelaServicos = []) => ({
  name: 'projeto.json',
  mimeType: 'application/json',
  buffer: Buffer.from(JSON.stringify({ inputsGerais: { sef: '77/2030', os: 'OS-FICTICIA' }, tabelaServicos, tabelaMateriais: [] }))
});
const itemComPrecoAntigo = { desc: 'REPARO DE REDE FICTÍCIO', qtd: '2', npreco: '900000001', unid: 'M', val: '3,00' };

test('sem senha o app abre, calcula a agua e avisa que os precos estao bloqueados', async ({ page }) => {
  await abrirApp(page);
  await expect(aviso(page)).toHaveText('Preços bloqueados.');
  await expect(page.locator('.db-info-destaque')).toContainText('atualizado para Janeiro/2030.');

  await page.locator('#diametro-dano').selectOption('100');
  await page.locator('#tempo-manobra').fill('60');
  await page.locator('#data-ini').fill('2026-01-01');
  await page.locator('#hora-ini').fill('08:00');
  await page.locator('#data-fim').fill('2026-01-01');
  await page.locator('#hora-fim').fill('09:00');
  await expect(page.locator('#total-final')).toHaveText('198,29');

  await buscaServico(page).fill('reparo');
  await expect(sugestoes(page)).toHaveText(['🔒 Preços bloqueados, toque para digitar a senha']);
});

test('sem o arquivo de precos o app funciona e explica', async ({ page }) => {
  await page.route('**/precos.cifrado.js', rota => rota.fulfill({ status: 404 }));
  await page.goto('/');
  await expect(aviso(page)).toContainText('Base de preços não encontrada');
  await expect(page.locator('.btn-digitar-senha')).toBeHidden();
  await expect(page.locator('#calc-vazao')).not.toHaveText('0,00');
});

test('senha errada mostra a mensagem, nao abre nada e permite tentar de novo', async ({ page }) => {
  await abrirApp(page);
  await digitarSenha(page, OUTRA_SENHA);
  await expect(page.locator('.janela-senha-erro')).toContainText('Senha não confere');
  await expect(page.locator('.janela-senha')).toBeVisible();
  await expect(aviso(page)).toHaveText('Preços bloqueados.');
  expect(await page.evaluate(() => SabespCofre.lembrada())).toBeUndefined();

  await page.locator('.campo-senha').fill(SENHA);
  await page.locator('.btn-abrir-precos').click();
  await expect(page.locator('.janela-senha')).toBeHidden();
  await expect(aviso(page)).toHaveText('Preços liberados.');
});

test('senha digitada pela busca libera os precos e o valor entra na linha', async ({ page }) => {
  await abrirApp(page);
  await buscaServico(page).fill('reparo');
  await sugestoes(page).first().click();
  await page.locator('.campo-senha').fill('SENHA FALSA DE TESTE');
  await page.locator('.campo-senha').press('Enter');

  await expect(sugestoes(page)).toHaveText(['900000001 - REPARO DE REDE FICTÍCIO']);
  await sugestoes(page).first().click();
  await expect(page.locator('.val-servico').first()).toHaveValue('12,34');
  await page.locator('.qtd-servico').first().fill('2');
  await expect(page.locator('#subtotal-servicos')).toHaveText('24,68');
});

test('a senha lembrada vale depois de recarregar, ate a pessoa mandar esquecer', async ({ page }) => {
  await abrirApp(page);
  await digitarSenha(page, SENHA);
  await expect(aviso(page)).toHaveText('Preços liberados.');

  await page.reload();
  await expect(aviso(page)).toHaveText('Preços liberados.');

  await page.locator('.btn-esquecer-senha').click();
  await expect(aviso(page)).toHaveText('Senha esquecida neste aparelho.');
  await buscaServico(page).fill('reparo');
  await expect(sugestoes(page)).toContainText(['Preços bloqueados']);

  await page.reload();
  await expect(aviso(page)).toHaveText('Preços bloqueados.');
});

test('sem marcar lembrar, recarregar pede a senha', async ({ page }) => {
  await abrirApp(page);
  await digitarSenha(page, SENHA, { lembrar: false });
  await expect(aviso(page)).toHaveText('Preços liberados.');
  await page.reload();
  await expect(aviso(page)).toHaveText('Preços bloqueados.');
});

test('base nova com a mesma senha abre direto e com outra senha pede a nova', async ({ page }) => {
  await abrirApp(page);
  await digitarSenha(page, SENHA);
  await expect(aviso(page)).toHaveText('Preços liberados.');

  await abrirApp(page, { bases: basesFicticias('56,78'), referencia: 'fev/2030' });
  await expect(aviso(page)).toHaveText('Preços liberados.');
  await expect(page.locator('.db-info-destaque')).toContainText('Fevereiro/2030');
  await buscaServico(page).fill('reparo');
  await sugestoes(page).first().click();
  await expect(page.locator('.val-servico').first()).toHaveValue('56,78');

  await abrirApp(page, { senha: OUTRA_SENHA });
  await expect(aviso(page)).toHaveText('A senha dos preços mudou. Digite a nova.');
  await digitarSenha(page, OUTRA_SENHA);
  await expect(aviso(page)).toHaveText('Preços liberados.');
});

test('o projeto salvo nao contem a senha', async ({ page }) => {
  await abrirApp(page);
  for (const [id, valor] of Object.entries({
    sef: '77/2030', 'endereco-local': 'Rua Fictícia, 1', os: '1', 'data-dano': '2026-01-01', 'hora-dano': '08:00',
    'data-ini': '2026-01-01', 'hora-ini': '08:00', 'data-fim': '2026-01-01', 'hora-fim': '09:00'
  })) await page.locator(`#${id}`).fill(valor);
  await page.locator('.btn-digitar-senha').click();
  await page.locator('.campo-senha').fill(SENHA);

  // Pior caso: salvar com a senha ainda escrita no campo.
  const [arquivo] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => salvarProjeto())]);
  const salvo = fs.readFileSync(await arquivo.path(), 'utf8');
  expect(salvo).toContain('77/2030');
  expect(salvo).not.toContain(SENHA);
  expect(await page.locator('.janela-senha [id]').count()).toBe(0);

  await page.locator('.btn-abrir-precos').click();
  await expect(aviso(page)).toHaveText('Preços liberados.');
  await expect(page.locator('.campo-senha')).toHaveValue('');
});

test('carregar projeto com itens pede a senha e usa o preco atual', async ({ page }) => {
  await abrirApp(page);
  await page.locator('#input-arquivo').setInputFiles(projeto([itemComPrecoAntigo]));
  await expect(page.locator('.janela-senha-motivo')).toContainText('Este projeto tem serviços ou materiais');
  await expect(page.locator('#sef')).toHaveValue('');

  await page.locator('.campo-senha').fill(SENHA);
  await page.locator('.btn-abrir-precos').click();
  await expect(page.locator('#sef')).toHaveValue('77/2030');
  await expect(page.locator('.val-servico').first()).toHaveValue('12,34');
  await expect(page.locator('#subtotal-servicos')).toHaveText('24,68');
});

test('desistir da senha nao carrega o projeto e explica', async ({ page }) => {
  await abrirApp(page);
  let mensagem = '';
  page.on('dialog', async dialogo => { mensagem = dialogo.message(); await dialogo.dismiss(); });
  await page.locator('#input-arquivo').setInputFiles(projeto([itemComPrecoAntigo]));
  await page.locator('.btn-cancelar').click();
  await expect.poll(() => mensagem).toContain('Projeto não carregado');
  await expect(page.locator('#sef')).toHaveValue('');

  // O mesmo arquivo pode ser escolhido outra vez.
  await page.locator('#input-arquivo').setInputFiles(projeto([itemComPrecoAntigo]));
  await expect(page.locator('.janela-senha')).toBeVisible();
});

test('projeto sem itens carrega sem pedir a senha', async ({ page }) => {
  await abrirApp(page);
  await page.locator('#input-arquivo').setInputFiles(projeto());
  await expect(page.locator('#sef')).toHaveValue('77/2030');
  await expect(page.locator('.janela-senha')).toBeHidden();
});

test('a impressao nao mostra o aviso nem a janela de senha', async ({ page }) => {
  await abrirApp(page);
  await page.locator('.btn-digitar-senha').click();
  await expect(page.locator('.janela-senha')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.janela-senha')).toBeHidden();
  await expect(page.locator('.aviso-precos')).toBeHidden();
  await expect(page.locator('.totais-box')).toBeVisible();
});

test.describe('com service worker', () => {
  test.use({ serviceWorkers: 'allow' });

  test('funciona sem internet depois da primeira visita', async ({ page }) => {
    const app = await servirApp(await baseCifrada());
    await page.goto(app.endereco);
    await digitarSenha(page, SENHA);
    await expect(aviso(page)).toHaveText('Preços liberados.');
    await expect.poll(() => page.evaluate(async () => {
      const nomes = (await caches.keys()).filter(n => n.startsWith('sabesp-orcamento-cache'));
      return nomes.length === 1 && Boolean(await (await caches.open(nomes[0])).match('./precos.cifrado.js'))
        && Boolean(navigator.serviceWorker.controller);
    })).toBe(true);

    await app.desligar();
    await page.reload();
    await expect(aviso(page)).toHaveText('Preços liberados.');
    await buscaServico(page).fill('reparo');
    await expect(sugestoes(page)).toHaveText(['900000001 - REPARO DE REDE FICTÍCIO']);
  });

  test('a troca de versao apaga a base aberta em cache e poupa os outros aplicativos', async ({ page }) => {
    const app = await servirApp(await baseCifrada());
    await page.goto(app.endereco);
    await page.evaluate(async () => {
      await (await caches.open('sabesp-orcamento-cache-v6.3.1')).put('./servicos.js', new Response('base aberta ficticia'));
      await (await caches.open('ovms-app-v64')).put('./outro.js', new Response('de outro aplicativo'));
      localStorage.setItem('versao_planilha_sabesp', '6.3.1');
    });
    await page.reload();
    await expect.poll(() => page.evaluate(async () => (await caches.keys()).includes('sabesp-orcamento-cache-v6.3.1'))).toBe(false);
    expect(await page.evaluate(() => caches.has('ovms-app-v64'))).toBe(true);
    await app.desligar();
  });

  test('a pagina de atualizar a base nao fica em cache', async ({ page }) => {
    const app = await servirApp(await baseCifrada());
    await page.goto(app.endereco);
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    await page.goto(`${app.endereco}/atualizar-base.html`);
    await expect(page.locator('h1')).toHaveText('Atualizar base de preços');
    expect(await page.evaluate(async () => Boolean(await caches.match('./atualizar-base.html')))).toBe(false);
    await app.desligar();
  });
});
