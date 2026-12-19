// Lado do gestor: entra com e-mail e senha, abre balanços, gera o código dos computadores,
// publica a lista de produtos (sem preços e sem estoque) e recebe o consolidado em tempo real.
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc, getDocs, setDoc, deleteDoc, collection, onSnapshot, writeBatch, serverTimestamp } from 'firebase/firestore';
// (tudo que o gestor precisa ver vem por onSnapshot, que se recupera sozinho quando a internet volta)
import { abrirNuvem, comPrazo, explicarErro } from './nuvemApp.js';
import { getConfig, setConfig, obterTodosProdutos, listarCorrecoes, aplicarCorrecoesDaNuvem } from './db.js';
import { linhasOperacionais, decodificarQuantidades } from './fotografia.js';
import { decodificarVendas } from './vendas.js';
import { hashDaSenha } from './gerenteHash.js';
import { decodificarAjustes } from './ajustes.js';

const PRODUTOS_POR_PARTE = 500;
const LETRAS_CODIGO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem O/0, I/1, L

export const gestor = {
  ativo: false, email: '', codigo: '', balanco: null, publicacao: null, erro: '', pausado: false,
  correcoes: [], correcoesLiberadas: null, acessoGerente: null,
};
let mudou = () => {};
export function aoMudarGestor(fn) { mudou = fn; }

let nuvem = null;
let cancelar = [];
let cancelarSessoes = null;
const cache = { sessoes: [], dispositivos: [], ajustes: [] };
let cancelarCorrecoes = null;

export async function iniciarGestor() {
  nuvem = abrirNuvem('gestor');
  if (!nuvem) return;
  await nuvem.auth.authStateReady();
  if (nuvem.auth.currentUser) await ativar().catch((e) => { gestor.erro = explicarErro(e); mudou(); });
}

export async function entrarGestor(email, senha) {
  nuvem = abrirNuvem('gestor');
  if (!nuvem) throw new Error('A nuvem ainda não foi configurada neste app.');
  try {
    const { user } = await comPrazo(signInWithEmailAndPassword(nuvem.auth, email.trim(), senha));
    const cadastro = await comPrazo(getDoc(doc(nuvem.banco, 'gestores', user.uid)));
    if (!cadastro.exists()) {
      await signOut(nuvem.auth);
      throw new Error(`Esta conta não está cadastrada como gestor. No Firestore, crie a coleção "gestores" com um documento de ID ${user.uid}.`);
    }
    await ativar();
    const fim = Date.now() + 15000;
    while (!(gestor.codigo && gestor.balanco) && Date.now() < fim) await new Promise((r) => setTimeout(r, 200));
  } catch (e) {
    if (e.code) throw new Error(explicarErro(e));
    throw e;
  }
}

// Economia do plano gratuito: com a aba escondida os ouvintes do Firestore param (cada mudança
// recebida é uma leitura cobrada) e voltam quando a aba reaparece. O que já chegou fica guardado.
export const ESPERA_PAUSA_MS = 8000;
let tempoPausa = null;
function pararOuvintes() {
  cancelar.forEach((f) => f());
  cancelar = [];
  if (cancelarSessoes) cancelarSessoes();
  cancelarSessoes = null;
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    clearTimeout(tempoPausa);
    if (document.hidden) {
      tempoPausa = setTimeout(() => {
        if (!gestor.ativo || !document.hidden) return;
        pararOuvintes();
        gestor.ativo = false;
        gestor.pausado = true;
        mudou();
      }, ESPERA_PAUSA_MS);
    } else if (gestor.pausado) {
      gestor.pausado = false;
      ativar().catch((e) => { gestor.erro = explicarErro(e); mudou(); });
    }
  });
}

export async function sairGestor() {
  pararOuvintes();
  pararCorrecoes();
  gestor.pausado = false;
  gestor.ativo = false;
  gestor.email = '';
  await signOut(nuvem.auth);
  mudou();
}

async function ativar() {
  if (gestor.ativo) return;
  gestor.ativo = true;
  gestor.email = nuvem.auth.currentUser.email || '';
  gestor.erro = '';
  await setConfig('nuvemGestor', true); // este computador guarda a base completa: nunca é sobrescrita
  ouvirCorrecoes();
  const semeado = await getConfig('nuvemConsolidado', null);
  if (semeado) { cache.sessoes = semeado.sessoes; cache.dispositivos = semeado.dispositivos; cache.ajustes = semeado.ajustes || []; gestor.balanco = semeado.balanco; }

  let criandoBalanco = false;
  let criandoCodigo = false;
  cancelar.push(onSnapshot(doc(nuvem.banco, 'estado/atual'), (snap) => {
    if (!snap.exists()) {
      // primeira vez deste projeto: abre o primeiro balanço sozinho
      if (!snap.metadata.fromCache && !criandoBalanco) { criandoBalanco = true; novoBalanco().catch(falhou).finally(() => { criandoBalanco = false; }); }
      return;
    }
    const d = snap.data();
    const balanco = { balancoId: d.balancoId, nome: d.nome, iniciadoEm: d.iniciadoEm };
    const trocou = !gestor.balanco || gestor.balanco.balancoId !== balanco.balancoId;
    gestor.balanco = balanco;
    if (trocou) cache.sessoes = [];
    if (trocou || !cancelarSessoes) ouvirSessoes();
    guardar();
  }, falhou));
  cancelar.push(onSnapshot(collection(nuvem.banco, 'codigos'), (snap) => {
    if (snap.metadata.fromCache) return;
    const ativos = snap.docs.filter((d) => d.data().ativo).sort((a, b) => (a.data().criadoEm < b.data().criadoEm ? 1 : -1));
    if (ativos.length) { gestor.codigo = ativos[0].id; mudou(); }
    else if (!criandoCodigo) { criandoCodigo = true; gerarCodigo().catch(falhou).finally(() => { criandoCodigo = false; }); }
  }, falhou));
  cancelar.push(onSnapshot(collection(nuvem.banco, 'dispositivos'), (snap) => {
    if (snap.metadata.fromCache) return;
    cache.dispositivos = snap.docs.map((d) => {
      const x = d.data({ serverTimestamps: 'estimate' });
      return { uid: d.id, nome: x.nome, setor: x.setor, operador: x.operador, sessaoId: x.sessaoId, pendentes: x.pendentes || 0, vistoEm: x.vistoEm ? x.vistoEm.toMillis() : 0, versaoApp: x.versaoApp };
    });
    guardar();
  }, falhou));

  publicarBase().catch((e) => { gestor.erro = explicarErro(e); mudou(); });
  mudou();
}

function falhou(e) {
  gestor.erro = explicarErro(e);
  mudou();
}

function ouvirSessoes() {
  if (cancelarSessoes) cancelarSessoes();
  cancelarSessoes = onSnapshot(collection(nuvem.banco, 'balancos', gestor.balanco.balancoId, 'sessoes'), (snap) => {
    if (snap.metadata.fromCache) return; // sem internet vale o que já estava guardado
    // Se um computador precisou ser pareado de novo, a mesma sessão pode existir duas vezes:
    // vale a versão mais nova, nunca as duas.
    const porSessao = new Map();
    for (const d of snap.docs) {
      const x = d.data();
      const atual = porSessao.get(x.sessaoId);
      if (atual && atual.versao >= x.versao) continue;
      porSessao.set(x.sessaoId, {
        id: x.sessaoId, uid: x.uid, setor: x.setor, operador: x.operador, dispositivo: x.dispositivo, inicio: x.inicio, fim: x.fim,
        status: x.status, versao: x.versao, ultimaLeitura: x.ultimaLeitura,
        itens: decodificarQuantidades(x.itens).map(([sku, qtd]) => ({ sku, qtd })),
        desconhecidos: decodificarQuantidades(x.desconhecidos).map(([ean, qtd]) => ({ ean, qtd })),
        vendas: decodificarVendas(x.vendas),
      });
    }
    cache.sessoes = [...porSessao.values()];
    guardar(new Date().toISOString());
  }, falhou);
  // ajustes manuais (documento à parte). Se as regras novas não estão publicadas, só fica sem a lista.
  const balancoId = gestor.balanco.balancoId;
  const cancelarSessoesBase = cancelarSessoes;
  const cancelarAjustes = onSnapshot(collection(nuvem.banco, 'balancos', balancoId, 'ajustes'), (snap) => {
    if (snap.metadata.fromCache) return;
    cache.ajustes = snap.docs.map((d) => {
      const x = d.data();
      return { sessaoId: x.sessaoId, uid: x.uid, dispositivo: x.dispositivo, lista: decodificarAjustes(x.ajustes) };
    });
    guardar(new Date().toISOString());
  }, () => { cache.ajustes = []; });
  cancelarSessoes = () => { cancelarSessoesBase(); cancelarAjustes(); };
}

// ---- Correções da gerente (3.3.0): o ouvinte NÃO pausa com a aba escondida ----
// O dono não fica olhando o Painel: a correção precisa chegar ao banco deste computador e a lista
// precisa ser republicada para a loja mesmo com a aba em segundo plano.
const ESPERA_REPUBLICAR_MS = 10000; // junta correções seguidas
const INTERVALO_REPUBLICAR_MS = 60000; // no máximo uma republicação por minuto
let ultimaRepublicacao = 0;
let temporizadorRepublicar = null;
function agendarRepublicacao() {
  if (temporizadorRepublicar) return;
  const espera = Math.max(ESPERA_REPUBLICAR_MS, ultimaRepublicacao + INTERVALO_REPUBLICAR_MS - Date.now());
  temporizadorRepublicar = setTimeout(async () => {
    temporizadorRepublicar = null;
    ultimaRepublicacao = Date.now();
    await publicarBase().catch((e) => { gestor.erro = explicarErro(e); mudou(); });
  }, espera);
}

function pararCorrecoes() {
  if (cancelarCorrecoes) cancelarCorrecoes();
  cancelarCorrecoes = null;
}

function ouvirCorrecoes() {
  if (cancelarCorrecoes) return;
  let tentar = null;
  const parar = [];
  const falhouQuieto = () => {
    gestor.correcoesLiberadas = false; // regras novas ainda não publicadas
    mudou();
    if (cancelarCorrecoes) {
      pararCorrecoes();
      tentar = setTimeout(() => { if (gestor.ativo || gestor.pausado) ouvirCorrecoes(); }, 5 * 60000);
    }
  };
  parar.push(onSnapshot(collection(nuvem.banco, 'correcoesCodigo'), (snap) => {
    gestor.correcoesLiberadas = true;
    const lista = snap.docs.map((d) => {
      const x = d.data({ serverTimestamps: 'estimate' });
      const quando = x.criadoEm && x.criadoEm.toDate ? x.criadoEm.toDate().toISOString() : new Date().toISOString();
      return { id: d.id, ean: x.ean, sku: x.sku, descricao: x.descricao, operador: x.operador, dispositivo: x.dispositivo, criadoEm: quando };
    }).sort((a, b) => (a.criadoEm < b.criadoEm ? 1 : -1));
    gestor.correcoes = lista;
    mudou();
    aplicarCorrecoesDaNuvem(lista, { podeRemover: !snap.metadata.fromCache }).then((alterou) => {
      if (alterou) agendarRepublicacao();
    }).catch((e) => console.warn('correções:', e.message));
  }, falhouQuieto));
  parar.push(onSnapshot(doc(nuvem.banco, 'gerenteStatus/atual'), (snap) => {
    gestor.acessoGerente = snap.exists() && snap.data().ativo === true;
    mudou();
  }, () => { gestor.acessoGerente = null; }));
  cancelarCorrecoes = () => { clearTimeout(tentar); parar.forEach((f) => f()); };
}

// O dono cria ou troca a senha da gerente. Na nuvem vai só o hash.
export async function definirSenhaGerente(senha) {
  if (String(senha).length < 6) throw new Error('A senha precisa ter pelo menos 6 caracteres.');
  const hash = await hashDaSenha(senha);
  await comPrazo(setDoc(doc(nuvem.banco, 'acessoGerente/atual'), { hash, atualizadoEm: serverTimestamp() }));
  await comPrazo(setDoc(doc(nuvem.banco, 'gerenteStatus/atual'), { ativo: true, atualizadoEm: serverTimestamp() }));
}

export async function desligarAcessoGerente() {
  await comPrazo(deleteDoc(doc(nuvem.banco, 'acessoGerente/atual')));
  await comPrazo(setDoc(doc(nuvem.banco, 'gerenteStatus/atual'), { ativo: false, atualizadoEm: serverTimestamp() }));
}

// "Desfazer": apaga a correção e o documento-chave dela; os computadores tiram da lista deles.
export async function desfazerCorrecao(id) {
  const lote = writeBatch(nuvem.banco);
  lote.delete(doc(nuvem.banco, 'correcoesCodigo', id));
  lote.delete(doc(nuvem.banco, 'chavesGerente', id));
  await comPrazo(lote.commit());
}

// O consolidado fica guardado no computador: as telas leem daqui (e continuam valendo sem internet).
let agendado = null;
let recebidoEm = '';
function guardar(quando) {
  if (quando) recebidoEm = quando;
  if (agendado) return;
  agendado = setTimeout(async () => {
    agendado = null;
    const anterior = await getConfig('nuvemConsolidado', null);
    await setConfig('nuvemConsolidado', {
      balanco: gestor.balanco, sessoes: cache.sessoes, dispositivos: cache.dispositivos, ajustes: cache.ajustes,
      atualizadoEm: recebidoEm || (anterior && anterior.atualizadoEm) || '',
    });
    window.dispatchEvent(new Event('bip:consolidado'));
    mudou();
  }, 300);
}

export async function novoBalanco(nome) {
  const agora = new Date();
  const balanco = { nome: nome || `Balanço ${agora.toLocaleDateString('pt-BR')}`, iniciadoEm: agora.toISOString() };
  const balancoId = `b${agora.getTime().toString(36)}`;
  await comPrazo(setDoc(doc(nuvem.banco, 'balancos', balancoId), balanco));
  await comPrazo(setDoc(doc(nuvem.banco, 'estado/atual'), { balancoId, ...balanco }));
  return balancoId;
}

export async function gerarCodigo() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const codigo = [...bytes].map((b) => LETRAS_CODIGO[b % LETRAS_CODIGO.length]).join('');
  const antigos = await comPrazo(getDocs(collection(nuvem.banco, 'codigos')));
  await comPrazo(setDoc(doc(nuvem.banco, 'codigos', codigo), { ativo: true, criadoEm: new Date().toISOString() }));
  await Promise.all(antigos.docs.filter((d) => d.data().ativo).map((d) => setDoc(d.ref, { ativo: false, criadoEm: d.data().criadoEm })));
  gestor.codigo = codigo;
  mudou();
  return codigo;
}

export async function removerAparelho(uid) {
  await comPrazo(deleteDoc(doc(nuvem.banco, 'dispositivos', uid)));
}

async function resumo(texto) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}

let publicando = null;
// Envia a lista só quando ela mudou. Uma base com menos da metade dos produtos da anterior pede
// confirmação (provável arquivo errado) — 'forcar' publica mesmo assim.
export function publicarBase({ forcar = false } = {}) {
  if (!gestor.ativo && !gestor.pausado) return Promise.resolve(null); // com a aba escondida a lista ainda pode ser republicada
  if (publicando) return publicando.then(() => publicarBase({ forcar }));
  publicando = publicar(forcar).finally(() => { publicando = null; });
  return publicando;
}

async function publicar(forcar) {
  const info = await getConfig('baseImportInfo', null);
  if (!info || info.origem === 'nuvem') return null;
  const linhas = linhasOperacionais(await obterTodosProdutos(), await listarCorrecoes());
  if (!linhas.length) return null;
  const versao = await resumo(linhas.join(''));
  const snap = await comPrazo(getDoc(doc(nuvem.banco, 'base/atual')));
  const anterior = snap.exists() ? snap.data() : null;
  if (anterior && anterior.versao === versao) {
    gestor.publicacao = { ...anterior, situacao: 'em dia' };
    mudou();
    return gestor.publicacao;
  }
  if (anterior && !forcar && linhas.length < anterior.produtos / 2) {
    gestor.publicacao = { ...anterior, situacao: 'confirmar', novos: linhas.length };
    mudou();
    return gestor.publicacao;
  }

  const partes = Math.ceil(linhas.length / PRODUTOS_POR_PARTE);
  let codigos = 0;
  for (let n = 0; n < partes; n++) {
    const dados = linhas.slice(n * PRODUTOS_POR_PARTE, (n + 1) * PRODUTOS_POR_PARTE).join('');
    gestor.publicacao = { situacao: 'enviando', parte: n + 1, partes };
    mudou();
    await comPrazo(setDoc(doc(nuvem.banco, 'baseParte', `${versao}_${n}`), { versao, n, dados }), 60000);
    codigos += dados.split('\n').reduce((a, l) => a + (l ? l.split('\t')[3].split(',').filter((c) => c && c !== '*').length : 0), 0);
  }
  const meta = { versao, partes, produtos: linhas.length, codigos, publicadoEm: new Date().toISOString() };
  await comPrazo(setDoc(doc(nuvem.banco, 'base/atual'), meta));
  if (anterior) {
    await Promise.all(Array.from({ length: anterior.partes }, (_, i) => deleteDoc(doc(nuvem.banco, 'baseParte', `${anterior.versao}_${i}`))));
  }
  gestor.publicacao = { ...meta, situacao: 'em dia' };
  mudou();
  return gestor.publicacao;
}
