// Atualização automática do app — usado por todas as páginas.
//
// 1. Cada publicação gera um sw.js diferente (build.mjs grava um CACHE_NAME novo), então o
//    navegador instala a versão nova sozinho e apaga o cache antigo.
// 2. A tela recarrega sozinha para pegar a versão nova — menos quando o usuário está no meio
//    de algo (contando, com modal aberto, com arquivos carregados). Aí só aparece o aviso
//    "Nova versão disponível" e a pessoa escolhe quando atualizar.
// 3. Quem abre o app de uma pasta (file://) não tem Service Worker: o app compara a versão com
//    a publicada na internet (se houver conexão) e avisa que a pasta está desatualizada.
import { VERSAO, BUILD } from './versao.js';
import './marca.js';

export const URL_PUBLICADA = 'https://maubitar.github.io/coleta-bip-a-bip/';
const INTERVALO_CHECAGEM_MS = 15 * 60 * 1000;
const viaArquivo = location.protocol === 'file:';

let registro = null;

function ocupado() {
  if (document.querySelector('.modal-overlay')) return true;
  try { return typeof window.__bipOcupado === 'function' && window.__bipOcupado(); } catch (e) { return false; }
}

async function atualizarAgora() {
  try {
    if (registro) await registro.update();
    if (window.caches) {
      const nomes = await caches.keys();
      if (navigator.onLine) await Promise.all(nomes.filter((n) => n.startsWith('bipabip-')).map((n) => caches.delete(n)));
    }
  } catch (e) { /* segue para o reload de qualquer jeito */ }
  window.location.reload();
}

function mostrarAvisoNovaVersao(versaoNova) {
  if (document.getElementById('avisoNovaVersao')) return;
  const barra = document.createElement('div');
  barra.id = 'avisoNovaVersao';
  barra.className = 'aviso-versao';
  const texto = document.createElement('span');
  texto.textContent = viaArquivo
    ? `Nova versão disponível (${versaoNova}). Este computador abre o app de uma pasta — peça ao gerente para atualizar a pasta.`
    : 'Nova versão disponível.';
  barra.appendChild(texto);
  if (!viaArquivo) {
    const botao = document.createElement('button');
    botao.className = 'primary';
    botao.textContent = 'Atualizar';
    botao.addEventListener('click', atualizarAgora);
    barra.appendChild(botao);
  }
  document.body.prepend(barra);
}

async function checarVersaoPublicada() {
  try {
    const url = (viaArquivo ? URL_PUBLICADA : '') + 'versao.json';
    const resposta = await fetch(url, { cache: 'no-store' });
    if (!resposta.ok) return;
    const publicada = await resposta.json();
    if (!publicada.build || publicada.build === BUILD) return;
    if (registro) registro.update().catch(() => {});
    mostrarAvisoNovaVersao(publicada.versao);
  } catch (e) { /* sem internet: segue com a versão instalada */ }
}

export function textoVersao() {
  return `Versão ${VERSAO} (${BUILD})`;
}

if ('serviceWorker' in navigator && !viaArquivo) {
  // Só vale recarregar quando um Service Worker NOVO substitui um antigo — no primeiríssimo
  // acesso ainda não havia nenhum, e recarregar ali seria à toa.
  let tinhaControlador = !!navigator.serviceWorker.controller;
  let jaRecarregou = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!tinhaControlador) { tinhaControlador = true; return; }
    if (jaRecarregou) return;
    if (ocupado()) { mostrarAvisoNovaVersao(''); return; }
    jaRecarregou = true;
    window.location.reload();
  });

  window.addEventListener('load', () => {
    // updateViaCache: 'none' — o navegador nunca usa cópia antiga do próprio sw.js.
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      registro = reg;
      reg.update().catch(() => {});
    }).catch(() => {});
  });
}

window.addEventListener('load', () => {
  checarVersaoPublicada();
  setInterval(checarVersaoPublicada, INTERVALO_CHECAGEM_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checarVersaoPublicada(); });
});
