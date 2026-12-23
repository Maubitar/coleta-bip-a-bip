// Service Worker — cache do "app shell" para funcionamento 100% offline após o primeiro carregamento.
// Só entra em ação quando o app é aberto via http(s) (ex.: GitHub Pages — ver README).
// No uso local via file:// (duplo-clique, o padrão) o navegador nem permite registrar
// Service Worker, e não faz falta: todos os arquivos já estão em disco, não tem "rede"
// para cachear. Cada arquivo .js abaixo já é um pacote único (sem dependências soltas) —
// gerado a partir de js/src/ (ver js/src/ para o código-fonte editável).
//
// IMPORTANTE: rode "node build.mjs" antes de publicar. Ele grava um CACHE_NAME novo sempre que
// qualquer arquivo do app muda. O navegador só percebe que há versão nova porque o conteúdo
// deste arquivo mudou — foi a falta disso que deixou computadores presos numa versão antiga.
const CACHE_NAME = 'bipabip-3.3.3-651f18f';
const ARQUIVOS = [
  './',
  './index.html',
  './coleta.html',
  './consolidador.html',
  './corrigir.html',
  './dashboard.html',
  './painel.html',
  './diagnostico.html',
  './historico.html',
  './config.html',
  './css/style.css',
  './js/index.js',
  './js/coleta.js',
  './js/consolidador.js',
  './js/corrigir.js',
  './js/historico.js',
  './js/config.js',
  './js/dashboard.js',
  './js/painel.js',
  './js/diagnostico.js',
  './js/nuvem.js',
  './nuvem-config.js',
  './versao.json',
  './manifest.webmanifest',
  './icons/favicon-32.png',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/logo-cabecalho.png',
  './logo-petsgo.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // cache: 'reload' ignora o cache HTTP do navegador — garante que o "primeiro
      // preenchimento" do cache do app já vem direto da rede, não de uma cópia velha.
      await Promise.all(ARQUIVOS.map(async (url) => {
        try {
          const resposta = await fetch(url, { cache: 'reload' });
          if (resposta && resposta.status === 200) await cache.put(url, resposta);
        } catch (e) { /* offline no primeiro install: segue sem essa entrada, tenta de novo depois */ }
      }));
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Network-first com fallback pro cache: enquanto online, SEMPRE busca a versão mais
// recente do servidor (nunca fica "preso" numa cópia antiga, mesmo que alguém esqueça
// de trocar o CACHE_NAME num deploy futuro). Só usa o cache quando a rede falha ou demora
// demais (>3s) — é o que garante o funcionamento offline.
const TIMEOUT_REDE_MS = 3000;

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Só os arquivos do próprio app. A conversa com o Firebase passa direto (nunca vai para o cache).
  if (new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(buscarComPrioridadeDeRede(event.request));
});

function buscarComPrioridadeDeRede(request) {
  return new Promise((resolve) => {
    let respondido = false;

    const timeoutId = setTimeout(async () => {
      if (respondido) return;
      const cacheado = await caches.match(request);
      if (cacheado) { respondido = true; resolve(cacheado); }
    }, TIMEOUT_REDE_MS);

    fetch(request, { cache: 'no-store' })
      .then((resposta) => {
        clearTimeout(timeoutId);
        if (resposta && resposta.status === 200) {
          const clone = resposta.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        if (!respondido) { respondido = true; resolve(resposta); }
      })
      .catch(async () => {
        clearTimeout(timeoutId);
        if (respondido) return;
        const cacheado = await caches.match(request);
        respondido = true;
        resolve(cacheado || Response.error());
      });
  });
}
