// Lado do computador da loja: parear uma vez, enviar as contagens sozinho, receber a lista de
// produtos. A contagem continua no IndexedDB (fonte da verdade); aqui só vai uma fotografia dela.
import { signInAnonymously } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, onSnapshot, collection, writeBatch, serverTimestamp } from 'firebase/firestore';
import { abrirNuvem, comPrazo, explicarErro } from './nuvemApp.js';
import {
  listarSessoes, atualizarSessao, fotografarSessao, medirSessao, medirVendas, obterVendasSessao, getConfig, setConfig, mudarConfig,
  importarProdutos, contarProdutos, obterLogSessao, aplicarCorrecoesDaNuvem,
} from './db.js';
import { ajustesDoLog, codificarAjustes } from './ajustes.js';
import { separarItens, codificarQuantidades, produtosDasLinhas } from './fotografia.js';
import { codificarVendas, vendasAtivas } from './vendas.js';
import { nomeDispositivoPadrao, uuid } from './util.js';
import { VERSAO } from './versao.js';

// 10s entre envios da mesma sessão: parece tempo real e cabe com folga na cota gratuita.
const INTERVALO_ENVIO_MS = 10000;
const INTERVALO_TIQUE_MS = 2000;
const INTERVALO_PRESENCA_MS = 60000;

export const situacao = { tipo: 'desligada', pendentes: 0, erro: '', balanco: null, aparelho: null, regrasAntigas: false, correcoesNuvem: null };
const TEXTO_REGRAS_ANTIGAS = 'As vendas deste computador ainda NÃO estão chegando ao gestor: as regras do Firestore na nuvem são as antigas. A contagem segue normal. Avise o gestor para publicar as regras novas (GUIA_FIREBASE.md, passo 6).';
const ESPERA_REGRAS_MS = 5 * 60000;
let mudou = () => {};
export function aoMudarSituacao(fn) { mudou = fn; }

let nuvem = null;
let ativo = false;
let rodando = false;
let repetir = false;
const emVoo = new Map(); // chave -> quando começou
const ultimoEnvio = new Map();
let ultimaPresenca = 0;
let presencaDe = '';
let cancelar = [];
const ajustesEnviados = new Map(); // sessão -> versão do registro já enviada
let ajustesNegadoAte = 0;

export async function iniciarAparelho() {
  nuvem = abrirNuvem('aparelho');
  if (!nuvem) return;
  await nuvem.auth.authStateReady();
  const aparelho = await getConfig('nuvemAparelho', null);
  if (!aparelho || !nuvem.auth.currentUser || nuvem.auth.currentUser.uid !== aparelho.uid) return;
  await ativar(aparelho);
}

async function ativar(aparelho) {
  if (ativo) return;
  ativo = true;
  situacao.aparelho = aparelho;
  situacao.balanco = await getConfig('nuvemEstado', null);
  situacao.tipo = 'sincronizando';

  cancelar.push(onSnapshot(doc(nuvem.banco, 'estado/atual'), async (snap) => {
    if (!snap.exists()) return;
    const d = snap.data();
    situacao.balanco = { balancoId: d.balancoId, nome: d.nome, iniciadoEm: d.iniciadoEm };
    await setConfig('nuvemEstado', situacao.balanco);
    sincronizar();
  }, falhou));
  cancelar.push(onSnapshot(doc(nuvem.banco, 'base/atual'), (snap) => {
    if (snap.exists()) receberBase(snap.data()).catch((e) => console.warn('lista de produtos:', e.message));
  }, falhou));

  const tique = setInterval(sincronizar, INTERVALO_TIQUE_MS);
  cancelar.push(() => clearInterval(tique));
  cancelar.push(ouvirCorrecoes());
  sincronizar();
}

// Correções feitas pela gerente (qualquer computador): chegam aqui e passam a valer no próximo bip.
// Se as regras novas ainda não foram publicadas, fica quieto e tenta de novo mais tarde (não é erro).
const ESPERA_CORRECOES_MS = 5 * 60000;
function ouvirCorrecoes() {
  let parado = false;
  let tentar = null;
  const cancelarEste = onSnapshot(collection(nuvem.banco, 'correcoesCodigo'), (snap) => {
    situacao.correcoesNuvem = true;
    const lista = snap.docs.map((d) => {
      const x = d.data({ serverTimestamps: 'estimate' });
      const quando = x.criadoEm && x.criadoEm.toDate ? x.criadoEm.toDate().toISOString() : new Date().toISOString();
      return { id: d.id, ean: x.ean, sku: x.sku, descricao: x.descricao, operador: x.operador, dispositivo: x.dispositivo, criadoEm: quando };
    });
    // sem internet o que veio do cache só acrescenta: nunca apaga a correção de um computador
    aplicarCorrecoesDaNuvem(lista, { podeRemover: !snap.metadata.fromCache }).catch((e) => console.warn('correções:', e.message));
  }, () => {
    situacao.correcoesNuvem = false;
    if (!parado) tentar = setTimeout(() => { if (ativo) cancelar.push(ouvirCorrecoes()); }, ESPERA_CORRECOES_MS);
  });
  return () => { parado = true; clearTimeout(tentar); cancelarEste(); };
}

// ---- Correção de código pela gerente (senha criada pelo dono no Painel) ----
// 'sem-nuvem': computador não ligado · 'nao-liberada': regras novas ainda não publicadas ·
// 'desligado': o dono desligou o acesso · 'ok'.
export async function statusGerente() {
  if (!ativo || !nuvem) return 'sem-nuvem';
  try {
    const snap = await comPrazo(getDoc(doc(nuvem.banco, 'gerenteStatus/atual')));
    return snap.exists() && snap.data().ativo === true ? 'ok' : 'desligado';
  } catch (e) {
    if (e.code === 'permission-denied') return 'nao-liberada';
    throw new Error(explicarErro(e));
  }
}

// Confere a senha (hash) sem ler o hash da nuvem: o documento-chave só pode ser gravado se o hash certo.
export async function provarSenhaGerente(hash) {
  if (!ativo || !nuvem) throw new Error('Este computador não está ligado à loja.');
  const uid = nuvem.auth.currentUser.uid;
  try {
    await comPrazo(setDoc(doc(nuvem.banco, 'chavesGerente', `${uid}_prova`), { hash, criadoEm: serverTimestamp() }));
    return true;
  } catch (e) {
    if (e.code === 'permission-denied') return false;
    throw new Error(explicarErro(e));
  }
}

// Correção + documento-chave no MESMO lote. Mesmo id nos dois: a regra liga um ao outro.
export async function gravarCorrecaoGerente({ hash, ean, sku, descricao, operador }) {
  if (!ativo || !nuvem) throw new Error('Este computador não está ligado à loja.');
  const uid = nuvem.auth.currentUser.uid;
  const id = `${uid}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const dispositivo = nomeDispositivoPadrao().slice(0, 80);
  const lote = writeBatch(nuvem.banco);
  lote.set(doc(nuvem.banco, 'chavesGerente', id), { hash, criadoEm: serverTimestamp() });
  lote.set(doc(nuvem.banco, 'correcoesCodigo', id), {
    ean: String(ean), sku: String(sku).slice(0, 80), descricao: String(descricao || '').slice(0, 120),
    operador: String(operador || '').slice(0, 80), dispositivo, criadoEm: serverTimestamp(),
  });
  let enviado = true;
  try {
    await comPrazo(lote.commit(), 12000);
  } catch (e) {
    if (e.code === 'permission-denied') throw Object.assign(new Error('A senha da gerente mudou. Peça a senha nova ao dono.'), { senhaMudou: true });
    if (e.code !== 'unavailable') throw new Error(explicarErro(e));
    enviado = false; // sem internet: o SDK entrega sozinho quando voltar
  }
  // vale já neste computador (a nuvem confirma e os outros recebem em seguida)
  await aplicarCorrecoesDaNuvem(
    [{ id, ean: String(ean), sku: String(sku), descricao: String(descricao || ''), operador, dispositivo, criadoEm: new Date().toISOString() }],
    { podeRemover: false },
  );
  return { id, enviado };
}

function desativar(motivo) {
  cancelar.forEach((f) => f());
  cancelar = [];
  ativo = false;
  situacao.aparelho = null;
  situacao.tipo = 'erro';
  situacao.erro = motivo;
  mudou();
}

async function falhou(e) {
  if (e.code === 'permission-denied' || e.code === 'not-found') {
    // Pode ser regra mal publicada ou computador removido pelo gestor: confere antes de desligar.
    try {
      const snap = await getDoc(doc(nuvem.banco, 'dispositivos', nuvem.auth.currentUser.uid));
      if (!snap.exists()) {
        await setConfig('nuvemAparelho', null);
        desativar('Este computador foi desligado do balanço pelo gestor. Ligue de novo com o código.');
        return;
      }
    } catch (_) { /* segue para a mensagem geral */ }
  }
  situacao.erro = explicarErro(e);
  mudou();
}

const semPrefixo = (c) => c.toUpperCase().replace(/[^A-Z0-9]/g, '');

// Contagens que já estavam neste computador antes de ele ser ligado ao balanço.
export async function sessoesSemBalanco() {
  return (await listarSessoes({})).filter((s) => !s.balancoId);
}

export async function parear(codigoDigitado, { deixarDeFora = [], manterBase = false } = {}) {
  nuvem = abrirNuvem('aparelho');
  if (!nuvem) throw new Error('A nuvem ainda não foi configurada neste app.');
  const codigo = semPrefixo(codigoDigitado);
  if (codigo.length < 6) throw new Error('Digite o código completo que o gestor mostrou.');
  try {
    await nuvem.auth.authStateReady();
    const { user } = nuvem.auth.currentUser ? { user: nuvem.auth.currentUser } : await comPrazo(signInAnonymously(nuvem.auth));
    const aparelho = { uid: user.uid, codigo, nome: nomeDispositivoPadrao() };
    await comPrazo(setDoc(doc(nuvem.banco, 'dispositivos', user.uid), documentoPresenca(aparelho, null, 0)));
    for (const id of deixarDeFora) await atualizarSessao(id, { balancoId: 'fora' });
    await setConfig('nuvemManterBase', !!manterBase);
    await setConfig('nuvemAparelho', aparelho);
    await setConfig('nuvemEnviado', {});
    await ativar(aparelho);
    return aparelho;
  } catch (e) {
    if (e.code === 'permission-denied') throw new Error('Código não confere ou foi desativado. Peça o código atual ao gestor.');
    throw new Error(explicarErro(e));
  }
}

function documentoPresenca(aparelho, sessao, pendentes) {
  return {
    codigo: aparelho.codigo, nome: nomeDispositivoPadrao().slice(0, 80), vistoEm: serverTimestamp(),
    setor: sessao ? String(sessao.setor).slice(0, 80) : '', operador: sessao ? String(sessao.operador).slice(0, 80) : '',
    sessaoId: sessao ? sessao.id : '', pendentes, versaoApp: VERSAO,
  };
}

// Envia sem travar nada: a promessa só resolve quando o servidor confirma. Sem internet ela fica
// pendente e o próprio SDK entrega depois; se a página fechar antes, o próximo envio refaz tudo.
function enviar(chave, gravar, confirmado) {
  if (emVoo.has(chave)) return;
  emVoo.set(chave, Date.now());
  gravar()
    .then(async () => { await confirmado(); situacao.erro = situacao.regrasAntigas ? TEXTO_REGRAS_ANTIGAS : ''; })
    .catch((e) => { ultimoEnvio.set(chave, Date.now() + 20000); falhou(e); })
    .finally(() => { emVoo.delete(chave); sincronizar(); });
}

// Chamado a cada leitura: junta várias num só passo, para não disputar o computador com o bip.
let marcado = null;
export function sincronizarEmBreve() {
  if (!ativo || marcado) return;
  marcado = setTimeout(() => { marcado = null; sincronizar(); }, 1500);
}

export async function sincronizar() {
  if (!ativo) return;
  if (rodando) { repetir = true; return; }
  rodando = true;
  try {
    await passada();
  } catch (e) {
    console.warn('sincronização:', e.message);
  } finally {
    rodando = false;
    if (repetir) { repetir = false; setTimeout(sincronizar, 100); }
  }
}

async function passada() {
  const uid = nuvem.auth.currentUser.uid;
  const balanco = situacao.balanco;
  let pendentes = 0;

  const excluir = await getConfig('nuvemExcluir', []);
  for (const x of excluir) {
    pendentes++;
    enviar(`x:${x.sessaoId}`,
      () => deleteDoc(doc(nuvem.banco, 'balancos', x.balancoId, 'sessoes', `${uid}_${x.sessaoId}`)),
      () => mudarConfig('nuvemExcluir', [], (l) => l.filter((y) => y.sessaoId !== x.sessaoId)));
  }

  const sessoes = await listarSessoes({});
  const enviado = await getConfig('nuvemEnviado', {});
  for (let s of sessoes) {
    if (s.balancoId === 'fora') continue;
    // Sessão nova (ou começada depois que o gestor abriu um balanço novo) entra no balanço atual.
    if (balanco && (!s.balancoId || (s.balancoId !== balanco.balancoId && s.inicio >= balanco.iniciadoEm))) {
      s = await atualizarSessao(s.id, { balancoId: balanco.balancoId });
    }
    const ultimo = enviado[s.id] || { assinatura: '', registros: 0 };
    const medida = await medirSessao(s.id);
    const vendas = await medirVendas(s.id);
    // sem venda registrada a assinatura é a mesma de sempre (3.0.x)
    const assinatura = `${s.balancoId}|${medida.versao}|${s.status}|${s.fim || ''}${vendas.versao ? `|v${vendas.versao}` : ''}`;
    // regras antigas na nuvem recusaram as vendas: só tenta de novo de tempos em tempos
    const semVendas = ultimo.assinatura === `${assinatura}|sem-vendas`;
    if (assinatura === ultimo.assinatura || (semVendas && Date.now() - (ultimo.tentouEm || 0) < ESPERA_REGRAS_MS)) continue;
    pendentes += Math.max(medida.registros - ultimo.registros + vendas.registros - (ultimo.vendas || 0), 1);
    if (!s.balancoId) continue; // ainda sem balanço conhecido (nunca teve internet desde o pareamento)

    const urgente = s.status === 'finalizada';
    const esperaDe = ultimoEnvio.get(`s:${s.id}`) || 0;
    if (emVoo.has(`s:${s.id}`) || Date.now() - esperaDe < (urgente ? 0 : INTERVALO_ENVIO_MS)) continue;

    const foto = await fotografarSessao(s.id);
    const { skus, desconhecidos } = separarItens(foto.itens);
    const documento = {
      uid, sessaoId: s.id, dispositivo: String(s.maquina).slice(0, 80), setor: String(s.setor).slice(0, 80),
      operador: String(s.operador).slice(0, 80), inicio: s.inicio || '', fim: s.fim || '', status: s.status, versao: foto.versao,
      itens: codificarQuantidades(skus), desconhecidos: codificarQuantidades(desconhecidos), totalSkus: skus.length,
      totalUnidades: skus.reduce((a, [, q]) => a + q, 0) + desconhecidos.reduce((a, [, q]) => a + q, 0),
      ultimaLeitura: foto.ultimaLeitura, atualizadoEm: serverTimestamp(), versaoApp: VERSAO,
    };
    // Vendas do balanço (SKU, quantidade, nº do cupom e hora — nunca valores). O documento inteiro
    // é regravado, então reenviar não soma e uma venda desfeita simplesmente some.
    let enviadasVendas = 0;
    if (vendas.versao) {
      const registros = await obterVendasSessao(s.id);
      documento.vendas = codificarVendas(vendasAtivas(registros));
      documento.vendasVersao = Math.max(...registros.map((r) => r.id));
      enviadasVendas = registros.length;
    }
    const enviada = `${s.balancoId}|${foto.versao}|${s.status}|${s.fim || ''}${vendas.versao ? `|v${documento.vendasVersao}` : ''}`;
    ultimoEnvio.set(`s:${s.id}`, Date.now());
    let semVendasNaNuvem = false;
    enviar(`s:${s.id}`,
      () => setDoc(doc(nuvem.banco, 'balancos', s.balancoId, 'sessoes', `${uid}_${s.id}`), documento).catch(async (e) => {
        if (e.code !== 'permission-denied' || documento.vendas === undefined) throw e;
        // as regras publicadas ainda são as da 3.0.x: manda a contagem sem as vendas (e avisa na tela)
        const { vendas: _v, vendasVersao: _vv, ...semVendasDoc } = documento;
        await setDoc(doc(nuvem.banco, 'balancos', s.balancoId, 'sessoes', `${uid}_${s.id}`), semVendasDoc);
        semVendasNaNuvem = true;
      }),
      async () => {
        if (semVendasNaNuvem) situacao.regrasAntigas = true;
        else if (documento.vendas !== undefined) situacao.regrasAntigas = false;
        await mudarConfig('nuvemEnviado', {}, (m) => ({ ...m, [s.id]: { assinatura: semVendasNaNuvem ? `${enviada}|sem-vendas` : enviada, registros: foto.registros, vendas: enviadasVendas, tentouEm: Date.now() } }));
        if (semVendasNaNuvem) { situacao.erro = TEXTO_REGRAS_ANTIGAS; }
        window.dispatchEvent(new Event('bip:nuvem'));
      });
  }

  // Ajustes manuais (F2 / marcar item): documento à parte, só com o que foi mexido. Nunca atrasa a contagem.
  const comAjuste = await getConfig('sessoesComAjuste', {});
  for (const s of sessoes) {
    if (!comAjuste[s.id] || !s.balancoId || s.balancoId === 'fora' || ajustesNegadoAte > Date.now()) continue;
    const medida = await medirSessao(s.id);
    if (ajustesEnviados.get(s.id) === medida.versao || emVoo.has(`a:${s.id}`)) continue;
    if (Date.now() - (ultimoEnvio.get(`a:${s.id}`) || 0) < INTERVALO_ENVIO_MS) continue;
    ultimoEnvio.set(`a:${s.id}`, Date.now());
    emVoo.set(`a:${s.id}`, Date.now());
    const lista = ajustesDoLog(await obterLogSessao(s.id));
    setDoc(doc(nuvem.banco, 'balancos', s.balancoId, 'ajustes', `${uid}_${s.id}`), {
      uid, sessaoId: s.id, dispositivo: String(s.maquina).slice(0, 80), ajustes: codificarAjustes(lista),
      versao: medida.versao, atualizadoEm: serverTimestamp(),
    }).then(() => ajustesEnviados.set(s.id, medida.versao))
      .catch((e) => { if (e.code === 'permission-denied') ajustesNegadoAte = Date.now() + ESPERA_REGRAS_MS; })
      .finally(() => emVoo.delete(`a:${s.id}`));
  }

  // "estou aqui": quem conta, onde, e quanto ainda falta enviar
  const atual = sessoes.filter((s) => s.status !== 'finalizada' && s.balancoId !== 'fora').sort((a, b) => (a.inicio < b.inicio ? 1 : -1))[0] || null;
  const marca = `${atual ? atual.id : ''}|${atual ? atual.status : ''}`;
  if (marca !== presencaDe || Date.now() - ultimaPresenca > INTERVALO_PRESENCA_MS) {
    enviar('presenca',
      () => updateDoc(doc(nuvem.banco, 'dispositivos', uid), documentoPresenca(situacao.aparelho, atual, pendentes)),
      async () => { presencaDe = marca; ultimaPresenca = Date.now(); });
  }

  const travado = [...emVoo.values()].some((desde) => Date.now() - desde > 8000);
  situacao.pendentes = pendentes;
  situacao.tipo = !navigator.onLine || travado ? 'offline' : pendentes ? 'sincronizando' : 'sincronizado';
  mudou();
}

// A lista de produtos (sem preços e sem estoque) chega sozinha e substitui a local — menos no
// computador do gestor, que tem a base completa importada do Onepet.
let recebendo = false;
export async function receberBase(meta) {
  if (recebendo || (await getConfig('nuvemGestor', false)) || (await getConfig('nuvemManterBase', false))) return;
  if ((await getConfig('nuvemBaseVersao', '')) === meta.versao && (await contarProdutos()) > 0) return;
  recebendo = true;
  try {
    const partes = await Promise.all(Array.from({ length: meta.partes }, (_, i) => getDoc(doc(nuvem.banco, 'baseParte', `${meta.versao}_${i}`))));
    if (partes.some((p) => !p.exists())) throw new Error('lista incompleta, tentando depois');
    const { produtos, skus, codigos } = produtosDasLinhas(partes.map((p) => p.data().dados).join(''));
    if (skus !== meta.produtos) throw new Error(`lista com ${skus} produtos, esperava ${meta.produtos}`);
    await importarProdutos(produtos);
    await setConfig('baseImportInfo', { origem: 'nuvem', em: meta.publicadoEm, totalSkus: skus, totalEans: codigos, id: uuid() });
    await setConfig('nuvemBaseVersao', meta.versao);
    window.dispatchEvent(new Event('bip:base'));
  } catch (e) {
    setTimeout(() => receberBase(meta).catch(() => {}), 20000); // a internet caiu no meio: tenta de novo
    throw e;
  } finally {
    recebendo = false;
  }
}

export async function aguardarEnvio(sessaoId, ms = 8000) {
  const fim = Date.now() + ms;
  while (Date.now() < fim && ativo) {
    ultimoEnvio.delete(`s:${sessaoId}`);
    await sincronizar();
    const s = (await listarSessoes({})).find((x) => x.id === sessaoId);
    const enviado = (await getConfig('nuvemEnviado', {}))[sessaoId];
    if (s && enviado && enviado.assinatura.includes('|finalizada|')) return true;
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
}
