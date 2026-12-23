// "Está tudo certo?" — semáforo em português simples. Só confere e avisa; não muda nada.
import './swRegistro.js';
import { contarProdutos, getConfig } from './db.js';
import { VERSAO, BUILD } from './versao.js';
import { escapar as esc } from './util.js';
import { TECLAS_DO_APP, AVISO_EXTENSAO, eventosAlterados, teclaPerdida, anotarTeclaPerdida, esquecerTeclaPerdida } from './teclas.js';
import { URL_PUBLICADA } from './swRegistro.js';

const $ = (id) => document.getElementById(id);
const nuvem = window.BipNuvem;
const ROTULO = { verde: 'Tudo certo', amarelo: 'Atenção', vermelho: 'Problema' };

// Cada conferência devolve { nivel: 'verde'|'amarelo'|'vermelho', titulo, frase }
async function conferirInternet() {
  if (!navigator.onLine) return { titulo: 'Internet', nivel: 'vermelho', frase: 'Sem internet. Pode continuar contando: tudo é enviado quando ela voltar. Confira o Wi-Fi do computador.' };
  try {
    const controle = new AbortController();
    const t = setTimeout(() => controle.abort(), 6000);
    const r = await fetch((location.protocol === 'file:' ? URL_PUBLICADA : '') + 'versao.json?x=' + Date.now(), { cache: 'no-store', signal: controle.signal });
    clearTimeout(t);
    if (!r.ok) throw new Error('resposta ruim');
    return { titulo: 'Internet', nivel: 'verde', frase: 'Internet funcionando.', versaoPublicada: await r.json() };
  } catch (_) {
    return { titulo: 'Internet', nivel: 'amarelo', frase: 'A internet está fraca ou lenta. Pode continuar contando; o envio acontece quando melhorar.' };
  }
}

function conferirNuvem() {
  if (!nuvem || !nuvem.configurada) return { titulo: 'Nuvem', nivel: 'vermelho', frase: 'A nuvem não está configurada neste app. Avise o gestor; enquanto isso conte e use o plano B (.zip).' };
  const s = nuvem.situacao;
  const gestorLogado = nuvem.gestor && nuvem.gestor.ativo;
  if (s.erro) return { titulo: 'Nuvem', nivel: 'vermelho', frase: `${s.erro} A contagem continua guardada neste computador.` };
  if (!s.aparelho && !gestorLogado) return { titulo: 'Nuvem', nivel: 'amarelo', frase: 'Este computador ainda não fala com a nuvem. Veja o próximo item.' };
  if (s.tipo === 'offline') return { titulo: 'Nuvem', nivel: 'amarelo', frase: 'Sem conversa com a nuvem agora. Deixe o app aberto: ele tenta de novo sozinho.' };
  return { titulo: 'Nuvem', nivel: 'verde', frase: 'Conversando com a nuvem.' };
}

function conferirLigacao() {
  const s = nuvem ? nuvem.situacao : {};
  if (nuvem && nuvem.gestor && nuvem.gestor.ativo) return { titulo: 'Computador ligado à loja', nivel: 'verde', frase: 'Este é o computador do gestor, com a conta entrada.' };
  if (s.aparelho) return { titulo: 'Computador ligado à loja', nivel: 'verde', frase: `Ligado${s.balanco ? ` ao ${s.balanco.nome}` : ' à loja'}.` };
  return { titulo: 'Computador ligado à loja', nivel: 'vermelho', frase: 'Este computador não está ligado à loja. Abra o link ou o QR que o gestor mostra no Painel, ou digite o código na tela inicial.' };
}

async function conferirLista() {
  const total = await contarProdutos();
  const ligado = !!(nuvem && nuvem.situacao.aparelho);
  const gestor = !!(await getConfig('nuvemGestor', false));
  if (total > 0) return { titulo: 'Lista de produtos', nivel: 'verde', frase: `${total.toLocaleString('pt-BR')} códigos de barras na lista.` };
  if (ligado && !gestor) return { titulo: 'Lista de produtos', nivel: 'amarelo', frase: 'A lista ainda não chegou. Pode contar: os códigos ficam guardados e são reconhecidos sozinhos quando ela chegar.' };
  return { titulo: 'Lista de produtos', nivel: 'vermelho', frase: gestor || !ligado ? 'Não há lista de produtos aqui. No computador do gestor: Configurações → importar o CSV do Onepet.' : 'Sem lista.' };
}

function conferirEnvio() {
  const s = nuvem ? nuvem.situacao : { pendentes: 0 };
  if (!s.aparelho) return { titulo: 'Leituras esperando envio', nivel: 'amarelo', frase: 'Sem ligação com a loja, nada é enviado. As leituras ficam guardadas aqui.' };
  if (s.erro) return { titulo: 'Leituras esperando envio', nivel: 'vermelho', frase: `${s.pendentes || 0} esperando. Deixe o app aberto e confira a internet; se continuar, avise o gestor.` };
  if (s.pendentes > 0) return { titulo: 'Leituras esperando envio', nivel: 'amarelo', frase: `${s.pendentes} esperando para ir ao gestor. É normal por alguns segundos; se a internet caiu, é enviado quando voltar.` };
  return { titulo: 'Leituras esperando envio', nivel: 'verde', frase: 'Nenhuma: tudo que foi bipado já foi enviado.' };
}

function conferirVersao(publicada) {
  const minha = `Versão ${VERSAO}`;
  if (!publicada) return { titulo: 'Versão do app', nivel: 'amarelo', frase: `${minha}. Não consegui conferir se há versão nova (sem internet).` };
  if (publicada.build === BUILD) return { titulo: 'Versão do app', nivel: 'verde', frase: `${minha}: é a mais nova.` };
  return { titulo: 'Versão do app', nivel: 'vermelho', frase: `${minha}, mas já existe a ${publicada.versao}. Feche o app e abra de novo com internet para atualizar.` };
}

function conferirTeclas() {
  const titulo = 'Teclas e cliques do app';
  const perdida = teclaPerdida();
  if (eventosAlterados()) return { titulo, nivel: 'amarelo', frase: AVISO_EXTENSAO };
  if (perdida) return { titulo, nivel: 'amarelo', frase: `${perdida.includes(',') ? `As teclas ${perdida} não chegaram` : `A tecla ${perdida} não chegou`} ao app. ${AVISO_EXTENSAO} Em notebook, tente também segurar a tecla Fn junto.` };
  return { titulo, nivel: 'verde', frase: 'Nada atrapalhando. Se uma tecla não responder, toque em "Testar teclas".' };
}

// Pede uma tecla de cada vez e confere se chegou.
function esperarTecla(tecla, ms = 7000) {
  return new Promise((resolve) => {
    const fim = (chegou) => { clearTimeout(prazo); window.removeEventListener('keydown', ouvir, true); resolve(chegou); };
    const ouvir = (ev) => { if (ev.key === tecla) { ev.preventDefault(); fim(true); } };
    const prazo = setTimeout(() => fim(false), ms);
    window.addEventListener('keydown', ouvir, true);
  });
}
let testando = false;
async function testarTeclas() {
  if (testando) return;
  testando = true;
  const saida = $('testeTeclas');
  const faltaram = [];
  for (const tecla of TECLAS_DO_APP) {
    saida.textContent = `Aperte a tecla ${tecla} agora…`;
    if (!(await esperarTecla(tecla))) faltaram.push(tecla);
  }
  if (faltaram.length) {
    anotarTeclaPerdida(faltaram.join(', '));
    saida.textContent = `Não chegou ao app: ${faltaram.join(', ')}.`;
  } else {
    esquecerTeclaPerdida();
    saida.textContent = 'F2, F8 e F12 chegaram ao app.';
  }
  testando = false;
  await conferir();
}

async function conferir() {
  $('resumoDiagnostico').textContent = 'Conferindo…';
  if (nuvem) await nuvem.pronto.catch(() => {});
  const internet = await conferirInternet();
  const itens = [internet, conferirNuvem(), conferirLigacao(), await conferirLista(), conferirEnvio(), conferirVersao(internet.versaoPublicada), conferirTeclas()];
  const pior = itens.some((i) => i.nivel === 'vermelho') ? 'vermelho' : itens.some((i) => i.nivel === 'amarelo') ? 'amarelo' : 'verde';
  const resumo = $('resumoDiagnostico');
  resumo.className = `resumo-semaforo ${pior}`;
  resumo.textContent = pior === 'verde' ? 'Está tudo certo. Pode contar.' : pior === 'amarelo' ? 'Dá para contar, mas veja os avisos amarelos.' : 'Tem problema. Veja o que fazer nos itens vermelhos.';
  $('listaDiagnostico').innerHTML = itens.map((i) => `
    <div class="item-semaforo ${i.nivel}" data-nivel="${i.nivel}">
      <span class="luz" aria-hidden="true"></span>
      <div><div class="item-titulo">${esc(i.titulo)} <span class="item-rotulo">${ROTULO[i.nivel]}</span></div><div class="item-frase">${esc(i.frase)}</div></div>
    </div>`).join('');
}

$('btnConferir').addEventListener('click', conferir);
$('btnTestarTeclas').addEventListener('click', testarTeclas);
['bip:nuvem', 'bip:base'].forEach((e) => window.addEventListener(e, () => setTimeout(conferir, 300)));
window.addEventListener('online', conferir);
window.addEventListener('offline', conferir);
conferir();
