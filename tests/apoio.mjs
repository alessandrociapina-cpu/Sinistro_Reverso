import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import '../cofre.js';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Senhas e precos inventados. A senha verdadeira nunca passa pelos testes.
export const SENHA = 'senha-falsa-de-teste';
export const OUTRA_SENHA = 'outra-senha-falsa-de-teste';

export const basesFicticias = (preco = '12,34') => ({
  servicos: [
    { 'ITEM': 900000001, 'DESCRIÇÃO': 'REPARO DE REDE FICTÍCIO', 'DATA I0': 'jan/30', 'UNID': 'M', 'PREÇO': preco },
    { 'ITEM': 900000002, 'DESCRIÇÃO': 'ATERRO DE VALA FICTÍCIO', 'DATA I0': 'jan/30', 'UNID': 'M3', 'PREÇO': '1.000,50' }
  ],
  materiais: [
    { 'Código': 'HM90001', 'Descrição': 'TUBO PVC FICTÍCIO', 'Unid. Med.': 'm', 'Preço': '7,00' }
  ]
});

export async function baseCifrada({ senha = SENHA, bases = basesFicticias(), referencia = 'jan/2030' } = {}) {
  return `window.SABESP_PRECOS = ${JSON.stringify(await globalThis.SabespCofre.cifrar(bases, referencia, senha))};\n`;
}

export const usarBase = (page, conteudo) => page.route('**/precos.cifrado.js', rota =>
  rota.fulfill({ contentType: 'text/javascript; charset=utf-8', body: conteudo }));

export async function digitarSenha(page, senha, { lembrar = true } = {}) {
  await page.locator('.btn-digitar-senha').click();
  await page.locator('.campo-senha').fill(senha);
  await page.locator('.opcao-lembrar').setChecked(lembrar);
  await page.locator('.btn-abrir-precos').click();
}

// Servidor proprio, para testes em que o service worker precisa receber a base
// ficticia (page.route nao alcanca as buscas dele) e depois perder a rede.
export async function servirApp(baseFicticia) {
  const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
  const servidor = http.createServer((pedido, resposta) => {
    const nome = decodeURIComponent(new URL(pedido.url, 'http://local').pathname).slice(1) || 'index.html';
    const corpo = nome === 'precos.cifrado.js' ? baseFicticia
      : fs.existsSync(path.join(RAIZ, nome)) ? fs.readFileSync(path.join(RAIZ, nome)) : null;
    resposta.writeHead(corpo ? 200 : 404, {
      'Content-Type': `${tipos[path.extname(nome)] || 'text/plain'}; charset=utf-8`, 'Cache-Control': 'no-store'
    });
    resposta.end(corpo || '');
  });
  await new Promise(pronto => servidor.listen(0, '127.0.0.1', pronto));
  return {
    endereco: `http://127.0.0.1:${servidor.address().port}`,
    desligar: () => new Promise(fim => { servidor.close(fim); servidor.closeAllConnections(); })
  };
}
