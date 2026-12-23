// Gera os arquivos que o navegador carrega (js/*.js) a partir de js/src/, carimba a versão,
// atualiza o CACHE_NAME do sw.js e grava versao.json. Rodar antes de todo commit:
//   node build.mjs
// (usa o esbuild via npx; para usar um já instalado: ESBUILD=caminho node build.mjs)
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSAO = '3.3.3';
const PAGINAS = ['nuvem', 'index', 'coleta', 'consolidador', 'corrigir', 'historico', 'config', 'dashboard', 'painel', 'diagnostico'];

process.chdir(dirname(fileURLToPath(import.meta.url)));

// BUILD = impressão digital de tudo que vai para o navegador. Mudou qualquer coisa, muda o
// BUILD — ninguém precisa lembrar de trocar a versão do cache.
const hash = createHash('sha1');
const fontes = [
  ...readdirSync('js/src').sort().map((f) => `js/src/${f}`),
  ...readdirSync('.').filter((f) => f.endsWith('.html')).sort(),
  'css/style.css', 'manifest.webmanifest', 'nuvem-config.js', 'package.json',
];
fontes.forEach((f) => hash.update(f + readFileSync(f, 'utf8').replace(/\r/g, '')));
['logo-petsgo.png', ...readdirSync('icons').sort().map((f) => `icons/${f}`)].filter(existsSync).forEach((f) => hash.update(readFileSync(f)));
const BUILD = hash.digest('hex').slice(0, 7);

const esbuild = process.env.ESBUILD ? `"${process.env.ESBUILD}"` : 'npx --yes esbuild@0.28.2';
const aspas = (v) => (process.platform === 'win32' ? `"\\"${v}\\""` : `'"${v}"'`);
for (const p of PAGINAS) {
  const saida = execSync(
    `${esbuild} js/src/${p}.js --bundle ${p === 'nuvem' ? '--minify --legal-comments=eof ' : ''}--format=iife --charset=utf8 --log-level=warning --define:__VERSAO__=${aspas(VERSAO)} --define:__BUILD__=${aspas(BUILD)}`,
    { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 },
  );
  writeFileSync(`js/${p}.js`, `// Gerado automaticamente a partir de js/src/${p}.js — não editar direto. Ver js/src/.\n${saida}`);
}

const sw = readFileSync('sw.js', 'utf8');
writeFileSync('sw.js', sw.replace(/const CACHE_NAME = '[^']*';/, `const CACHE_NAME = 'bipabip-${VERSAO}-${BUILD}';`));
writeFileSync('versao.json', JSON.stringify({ versao: VERSAO, build: BUILD }) + '\n');
console.log(`Versão ${VERSAO} (${BUILD}) — ${PAGINAS.length} páginas geradas.`);
