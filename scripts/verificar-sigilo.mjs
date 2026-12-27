// Falha se houver preco aberto entre os arquivos versionados. Roda no CI e em `npm test`.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const BASE_CIFRADA = 'precos.cifrado.js';
const CAMPOS = ['formato', 'referencia', 'servicos', 'materiais', 'iteracoes', 'sal', 'iv', 'dados'];
const NOME_PROIBIDO = /^(?:(?:servicos|materiais)\.(?:js|json)|.*\.(?:csv|xlsx?))$/i;
const BASE_ABERTA = /\b(?:const|let|var)\s+base(?:Servicos|Materiais)\b/;
const PRECO_PREENCHIDO = /\b(?:PRECO|PUNIT)["'`]?\s*:\s*["'`]?\s*(?:R\$\s*)?\d/i;

const raiz = process.argv[2] || process.cwd();
const versionados = execFileSync('git', ['ls-files', '-z'], { cwd: raiz, encoding: 'utf8' }).split('\0').filter(Boolean);
const problemas = [];

function verificarBaseCifrada(texto) {
  const conteudo = texto.match(/^window\.SABESP_PRECOS = (\{.*\});\s*$/s)?.[1];
  let cofre;
  try {
    cofre = JSON.parse(conteudo);
  } catch {
    return ['fora do formato esperado'];
  }
  const tamanho = campo => typeof cofre[campo] === 'string' && /^[A-Za-z0-9+/]+={0,2}$/.test(cofre[campo])
    ? Buffer.from(cofre[campo], 'base64').length : 0;
  const falhas = [];
  if (Object.keys(cofre).sort().join() !== [...CAMPOS].sort().join()) falhas.push('campos diferentes dos esperados');
  if (cofre.formato !== 1) falhas.push('formato desconhecido');
  if (!/^[a-z]{3}\/20\d{2}$/.test(cofre.referencia)) falhas.push('referencia fora do padrao mes/ano');
  if (![cofre.servicos, cofre.materiais].every(n => Number.isInteger(n) && n > 0)) falhas.push('quantidades invalidas');
  if (!(cofre.iteracoes >= 600000)) falhas.push('menos de 600.000 iteracoes');
  if (tamanho('sal') !== 16 || tamanho('iv') !== 12 || tamanho('dados') < 1) falhas.push('sal, iv ou dados invalidos');
  return falhas;
}

for (const arquivo of versionados) {
  if (NOME_PROIBIDO.test(path.basename(arquivo))) {
    problemas.push(`${arquivo}: arquivo de base aberta nao pode ser versionado`);
    continue;
  }
  const caminho = path.join(raiz, arquivo);
  if (!fs.existsSync(caminho)) continue;
  const texto = fs.readFileSync(caminho, 'utf8');
  if (arquivo === BASE_CIFRADA) {
    verificarBaseCifrada(texto).forEach(falha => problemas.push(`${arquivo}: ${falha}`));
  } else if (!arquivo.startsWith('tests/')) {
    const semAcento = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (BASE_ABERTA.test(semAcento)) problemas.push(`${arquivo}: contem uma base de precos aberta`);
    if (PRECO_PREENCHIDO.test(semAcento)) problemas.push(`${arquivo}: contem campo de preco preenchido`);
  }
}

if (problemas.length > 0) {
  console.error(`Verificacao de sigilo falhou:\n- ${problemas.join('\n- ')}`);
  process.exit(1);
}

console.log(`Verificacao de sigilo: ${versionados.length} arquivos versionados, nenhum preco aberto.`);
if (!versionados.includes(BASE_CIFRADA)) {
  console.warn(`AVISO: ${BASE_CIFRADA} ainda nao esta no repositorio. Sem ele o app abre sem precos.`);
}
