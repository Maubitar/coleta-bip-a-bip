// Camada de dados — IndexedDB. Commit por leitura, sem exceção.
// Stores:
//   produtos  { ean (pk), sku, descricao, custo, venda, estoque, grupoLinha, subGrupo }  index: sku
//             — um SKU pode ter várias linhas (uma por EAN alternativo do Onepet), todas
//               com os mesmos dados; 'estoque' vem da coluna Estoque do Onepet (qtd_sistema).
//   correcoes { ean (pk = ean físico correto), sku, descricao, data_correcao, operador }  index: sku
//              — camada adicional sobre 'produtos', nunca sobrescreve o base_produtos.csv original.
//   sessoes   { id (pk), setor, operador, maquina, inicio, fim, status, modoQtdManualPadrao }  index: status, maquina
//   log       { id (pk, auto), ts, sessaoId, chave, ean, delta, origem, revertsId, setor, operador, maquina }  index: sessaoId
//   itens     { id (pk = sessaoId::chave), sessaoId, chave, sku, ean, descricao, custo, venda, qtd }  index: sessaoId
//   vendas    { id (pk, auto), sessaoId, tipo 'venda'|'desfazer', ts, chave, ean, sku, descricao, qtd, cupom, revertsId, setor, operador, maquina }  index: sessaoId
//             — vendas registradas durante o balanço (loja aberta): descontam do contado, nunca do estoque do Onepet.
//   config    { key (pk), value }
//
// custo/venda: preços sigilosos. Nunca são exibidos na tela de contagem (operador) —
// só aparecem na área do Gerente (consolidador.html), protegida por senha (ver js/auth.js).

import { limparCodigo, variacoesDeCodigo } from './leitura.js';
import { PREFIXO_DESCONHECIDO, limparCupom, vendasAtivas } from './vendas.js';
import { comAvisoDeDemora, avisarBancoPreso, bancoLiberado } from './avisoBanco.js';

const DB_NAME = 'bipabip_db';
const DB_VERSION = 3;

let _dbPromise = null;

export function abrirDB() {
  if (_dbPromise) return _dbPromise;
  _dbPromise = comAvisoDeDemora(new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (ev) => {
      const db = req.result;
      if (!db.objectStoreNames.contains('produtos')) {
        const s = db.createObjectStore('produtos', { keyPath: 'ean' });
        s.createIndex('sku', 'sku', { unique: false });
      }
      if (!db.objectStoreNames.contains('correcoes')) {
        const s = db.createObjectStore('correcoes', { keyPath: 'ean' });
        s.createIndex('sku', 'sku', { unique: false });
      }
      if (!db.objectStoreNames.contains('sessoes')) {
        const s = db.createObjectStore('sessoes', { keyPath: 'id' });
        s.createIndex('status', 'status', { unique: false });
        s.createIndex('maquina', 'maquina', { unique: false });
      }
      if (!db.objectStoreNames.contains('log')) {
        const s = db.createObjectStore('log', { keyPath: 'id', autoIncrement: true });
        s.createIndex('sessaoId', 'sessaoId', { unique: false });
      }
      if (!db.objectStoreNames.contains('itens')) {
        const s = db.createObjectStore('itens', { keyPath: 'id' });
        s.createIndex('sessaoId', 'sessaoId', { unique: false });
      }
      if (!db.objectStoreNames.contains('config')) {
        db.createObjectStore('config', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('vendas')) {
        const s = db.createObjectStore('vendas', { keyPath: 'id', autoIncrement: true });
        s.createIndex('sessaoId', 'sessaoId', { unique: false });
        s.createIndex('chave', 'chave', { unique: false });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      // uma versão mais nova do app (outra aba) precisa do banco: solta e avisa
      db.onversionchange = () => { db.close(); _dbPromise = null; avisarBancoPreso(); };
      bancoLiberado();
      resolve(db);
    };
    req.onerror = () => { _dbPromise = null; reject(req.error); };
    // outra aba segura uma versão antiga: avisa e continua esperando (abre sozinho quando ela fechar)
    req.onblocked = () => avisarBancoPreso();
  }));
  return _dbPromise;
}

function tx(db, stores, modo, executor) {
  return comAvisoDeDemora(new Promise((resolve, reject) => {
    const t = db.transaction(stores, modo);
    let resultado;
    t.oncomplete = () => resolve(resultado);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('Transação abortada'));
    Promise.resolve(executor(t)).then((r) => {
      resultado = r;
    }).catch((e) => {
      try { t.abort(); } catch (_) {}
      reject(e);
    });
  }));
}

// Avisa a sincronização (js/nuvem.js) de que algo mudou no banco. Não custa nada ao bipar.
function avisar(evento = 'bip:mudou') {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(evento));
}

function reqProm(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// ---------- CONFIG ----------

export async function getConfig(chave, padrao = null) {
  const db = await abrirDB();
  return tx(db, ['config'], 'readonly', async (t) => {
    const r = await reqProm(t.objectStore('config').get(chave));
    return r ? r.value : padrao;
  });
}

export async function setConfig(chave, valor) {
  const db = await abrirDB();
  return tx(db, ['config'], 'readwrite', async (t) => {
    t.objectStore('config').put({ key: chave, value: valor });
  });
}

// ---------- PRODUTOS ----------

export async function importarProdutos(lista) {
  const db = await abrirDB();
  return tx(db, ['produtos'], 'readwrite', async (t) => {
    const store = t.objectStore('produtos');
    await reqProm(store.clear());
    for (const p of lista) {
      store.put({
        ean: String(p.ean).trim(),
        sku: String(p.sku).trim(),
        descricao: p.descricao ? String(p.descricao).trim() : '',
        custo: p.custo ?? null, // null = sem custo cadastrado (nunca vira zero em silêncio)
        venda: p.venda ?? null,
        estoque: p.estoque ?? 0,
        grupoLinha: p.grupoLinha ? String(p.grupoLinha).trim() : '',
        subGrupo: p.subGrupo ? String(p.subGrupo).trim() : '',
        codigoRepetido: !!p.codigoRepetido,
        eanRepetido: !!p.eanRepetido,
      });
    }
    return lista.length;
  });
}

export async function buscarProdutoPorEan(ean) {
  const db = await abrirDB();
  return tx(db, ['produtos'], 'readonly', async (t) => {
    return await reqProm(t.objectStore('produtos').get(String(ean).trim()));
  });
}

export async function contarProdutos() {
  const db = await abrirDB();
  return tx(db, ['produtos'], 'readonly', async (t) => {
    return await reqProm(t.objectStore('produtos').count());
  });
}

export async function obterTodosProdutos() {
  const db = await abrirDB();
  return tx(db, ['produtos'], 'readonly', async (t) => {
    return await reqProm(t.objectStore('produtos').getAll());
  });
}

export async function buscarProdutoPorSku(sku) {
  const db = await abrirDB();
  return tx(db, ['produtos'], 'readonly', async (t) => {
    const idx = t.objectStore('produtos').index('sku');
    const resultados = await reqProm(idx.getAll(IDBKeyRange.only(String(sku))));
    return resultados[0] || null;
  });
}

// ---------- CORREÇÕES DE EAN ----------
// Camada adicional sobre 'produtos' para EANs físicos divergentes da nota fiscal.
// Nunca sobrescreve o base_produtos.csv original.

export async function salvarCorrecaoEan({ ean, sku, descricao, operador }) {
  const db = await abrirDB();
  const salvo = await tx(db, ['correcoes'], 'readwrite', async (t) => {
    const registro = {
      ean: limparCodigo(ean),
      sku: String(sku).trim(),
      descricao: descricao || '',
      data_correcao: new Date().toISOString(),
      operador: operador || '',
    };
    t.objectStore('correcoes').put(registro);
    return registro;
  });
  avisar('bip:base-importada'); // a correção segue para os outros computadores junto da lista
  return salvo;
}

export async function listarCorrecoes() {
  const db = await abrirDB();
  return tx(db, ['correcoes'], 'readonly', async (t) => {
    const todas = await reqProm(t.objectStore('correcoes').getAll());
    return todas.sort((a, b) => new Date(b.data_correcao) - new Date(a.data_correcao));
  });
}

// A lista de produtos do gestor ACRESCIDA das correções de código de barras: cada correção vira um
// produto com o código físico e os dados (nome, custo, venda...) do SKU de destino. Correção que
// aponta para um SKU que não existe na lista é ignorada (o código segue desconhecido).
// Usada pelo Painel, Dashboard e Consolidador para reconhecer bips antigos desse código.
export async function obterProdutosComCorrecoes() {
  const [produtos, correcoes] = await Promise.all([obterTodosProdutos(), listarCorrecoes()]);
  if (!correcoes.length) return produtos;
  const porSku = new Map();
  const codigos = new Set();
  produtos.forEach((p) => { codigos.add(p.ean); if (!porSku.has(p.sku)) porSku.set(p.sku, p); });
  const extras = [];
  correcoes.forEach((c) => {
    const destino = porSku.get(String(c.sku));
    if (!destino || codigos.has(c.ean)) return;
    codigos.add(c.ean);
    extras.push({ ...destino, ean: c.ean });
  });
  return extras.length ? [...produtos, ...extras] : produtos;
}

// Correções feitas pela gerente (nuvem): vão para o mesmo store 'correcoes' que a contagem já
// consulta. Valem a mais nova por código. Marcadas com origem 'nuvem' para poder sumir quando o dono
// "desfaz" (as feitas à mão na tela Corrigir Código nunca são apagadas por aqui).
// lista: [{ id, ean, sku, descricao, operador, dispositivo, criadoEm (texto de data) }]
export async function aplicarCorrecoesDaNuvem(lista, { podeRemover = true } = {}) {
  const maisNova = new Map();
  for (const c of lista) {
    const atual = maisNova.get(c.ean);
    if (!atual || String(c.criadoEm) >= String(atual.criadoEm)) maisNova.set(c.ean, c);
  }
  const db = await abrirDB();
  const mudou = await tx(db, ['correcoes'], 'readwrite', async (t) => {
    const store = t.objectStore('correcoes');
    const locais = new Map((await reqProm(store.getAll())).map((r) => [r.ean, r]));
    let alterou = false;
    for (const c of maisNova.values()) {
      const local = locais.get(c.ean);
      if (local && local.origem !== 'nuvem' && String(local.data_correcao) > String(c.criadoEm)) continue; // a feita à mão é mais nova
      if (local && local.origem === 'nuvem' && local.nuvemId === c.id && local.sku === c.sku && local.descricao === c.descricao) continue;
      store.put({
        ean: c.ean, sku: c.sku, descricao: c.descricao || '', data_correcao: c.criadoEm || new Date().toISOString(),
        operador: c.operador || '', origem: 'nuvem', nuvemId: c.id, computador: c.dispositivo || '',
      });
      alterou = true;
    }
    if (podeRemover) {
      for (const local of locais.values()) {
        if (local.origem === 'nuvem' && !maisNova.has(local.ean)) { store.delete(local.ean); alterou = true; }
      }
    }
    return alterou;
  });
  if (mudou) avisar('bip:correcoes');
  return mudou;
}

export async function removerCorrecaoEan(ean) {
  const db = await abrirDB();
  return tx(db, ['correcoes'], 'readwrite', async (t) => {
    t.objectStore('correcoes').delete(String(ean).trim());
  });
}

// Acha o produto de um código bipado. Ordem: o código como veio (limpo) na base, depois nas
// correções; só então a variação com/sem zero à esquerda (EAN-13 x UPC-A), e apenas quando o
// resultado é único. 't' precisa incluir as stores 'produtos' e 'correcoes'.
async function procurarCodigo(t, codigo) {
  const direto = await reqProm(t.objectStore('produtos').get(codigo));
  if (direto) return { ...direto, viaCorrecao: false };

  const correcao = await reqProm(t.objectStore('correcoes').get(codigo));
  if (!correcao) return null;

  const porSku = await reqProm(t.objectStore('produtos').index('sku').getAll(IDBKeyRange.only(correcao.sku)));
  const atual = porSku[0];
  return {
    ean: codigo,
    sku: correcao.sku,
    descricao: atual ? atual.descricao : correcao.descricao,
    custo: atual ? atual.custo : 0,
    venda: atual ? atual.venda : 0,
    codigoRepetido: atual ? atual.codigoRepetido : false,
    viaCorrecao: true,
  };
}

async function resolverEan(t, bruto) {
  const codigo = limparCodigo(bruto);
  const original = String(bruto).trim();
  const exato = (await procurarCodigo(t, codigo)) || (original !== codigo ? await procurarCodigo(t, original) : null);
  if (exato) return exato;

  const achados = [];
  for (const variacao of variacoesDeCodigo(codigo)) {
    const r = await procurarCodigo(t, variacao);
    if (r) achados.push(r);
  }
  if (new Set(achados.map((r) => r.sku)).size !== 1 || achados.some((r) => r.eanRepetido)) return null;
  return { ...achados[0], viaVariacao: true };
}

export async function buscarProdutoPorEanComCorrecao(ean) {
  const db = await abrirDB();
  return tx(db, ['produtos', 'correcoes'], 'readonly', (t) => resolverEan(t, ean));
}

// ---------- SESSÕES ----------

export async function criarSessao(sessao) {
  const db = await abrirDB();
  await tx(db, ['sessoes'], 'readwrite', async (t) => {
    t.objectStore('sessoes').put(sessao);
  });
  avisar();
  return sessao;
}

export async function atualizarSessao(id, patch) {
  const db = await abrirDB();
  const atualizada = await tx(db, ['sessoes'], 'readwrite', async (t) => {
    const store = t.objectStore('sessoes');
    const atual = await reqProm(store.get(id));
    if (!atual) throw new Error('Sessão não encontrada: ' + id);
    const nova = { ...atual, ...patch };
    store.put(nova);
    return nova;
  });
  avisar();
  return atualizada;
}

export async function obterSessao(id) {
  const db = await abrirDB();
  return tx(db, ['sessoes'], 'readonly', async (t) => {
    return await reqProm(t.objectStore('sessoes').get(id));
  });
}

export async function listarSessoes({ maquina = null, status = null } = {}) {
  const db = await abrirDB();
  return tx(db, ['sessoes'], 'readonly', async (t) => {
    const todas = await reqProm(t.objectStore('sessoes').getAll());
    return todas.filter((s) => (maquina ? s.maquina === maquina : true) && (status ? s.status === status : true));
  });
}

// ---------- ITENS (consolidado em tempo real por sessão) ----------

function idItem(sessaoId, chave) {
  return `${sessaoId}::${chave}`;
}

export async function obterItensSessao(sessaoId) {
  const db = await abrirDB();
  return tx(db, ['itens'], 'readonly', async (t) => {
    const idx = t.objectStore('itens').index('sessaoId');
    return await reqProm(idx.getAll(IDBKeyRange.only(sessaoId)));
  });
}

// Itens e versão (número da última leitura registrada) lidos no mesmo instante.
export async function fotografarSessao(sessaoId) {
  const db = await abrirDB();
  return tx(db, ['itens', 'log'], 'readonly', async (t) => {
    const faixa = IDBKeyRange.only(sessaoId);
    const itens = reqProm(t.objectStore('itens').index('sessaoId').getAll(faixa));
    const registros = reqProm(t.objectStore('log').index('sessaoId').count(faixa));
    const ultimo = await reqProm(t.objectStore('log').index('sessaoId').openCursor(faixa, 'prev'));
    return { itens: await itens, registros: await registros, versao: ultimo ? ultimo.primaryKey : 0, ultimaLeitura: ultimo ? ultimo.value.ts : '' };
  });
}

// Número da última leitura da sessão e quantos registros ela tem. Só consulta o índice (não lê
// os registros), então não pesa mesmo com dezenas de milhares de leituras.
export async function medirSessao(sessaoId) {
  const db = await abrirDB();
  return tx(db, ['log'], 'readonly', async (t) => {
    const idx = t.objectStore('log').index('sessaoId');
    const faixa = IDBKeyRange.only(sessaoId);
    const total = reqProm(idx.count(faixa));
    const ultimo = await reqProm(idx.openKeyCursor(faixa, 'prev'));
    return { versao: ultimo ? ultimo.primaryKey : 0, registros: await total };
  });
}

// Lê, altera e grava uma configuração na mesma transação (várias abas não se atropelam).
export async function mudarConfig(chave, padrao, mudar) {
  const db = await abrirDB();
  return tx(db, ['config'], 'readwrite', async (t) => {
    const store = t.objectStore('config');
    const atual = await reqProm(store.get(chave));
    const novo = mudar(atual ? atual.value : padrao);
    store.put({ key: chave, value: novo });
    return novo;
  });
}

// ---------- VENDAS DURANTE O BALANÇO ----------
// A loja continua vendendo enquanto se conta. O cupom (2ª via) de um item já contado é registrado
// aqui e DESCONTA da contagem: Final = Contado − Vendido. Não usa hora, ordem nem estoque do Onepet.
// Os registros só se acumulam (venda e "desfazer"); quem vale é o que não foi desfeito.

// Descobre o produto de um código de venda: primeiro como código de barras (igual à contagem,
// com EAN alternativo, correção e zero à esquerda), depois como SKU digitado do cupom.
async function identificarCodigoVenda(t, bruto) {
  const codigo = limparCodigo(bruto);
  const porEan = await resolverEan(t, bruto);
  if (porEan) return { desconhecido: false, chave: porEan.sku, sku: porEan.sku, ean: codigo, descricao: porEan.descricao || '', codigoRepetido: !!porEan.codigoRepetido, viaVariacao: !!porEan.viaVariacao, pelo: 'codigo' };
  const indice = t.objectStore('produtos').index('sku');
  for (const candidato of [String(bruto).trim(), codigo]) {
    if (!candidato) continue;
    const achados = await reqProm(indice.getAll(IDBKeyRange.only(candidato)));
    if (achados[0]) return { desconhecido: false, chave: achados[0].sku, sku: achados[0].sku, ean: '', descricao: achados[0].descricao || '', codigoRepetido: !!achados[0].codigoRepetido, viaVariacao: false, pelo: 'sku' };
  }
  return { desconhecido: true, chave: `${PREFIXO_DESCONHECIDO}${codigo}`, sku: null, ean: codigo, descricao: '', codigoRepetido: false, viaVariacao: false, pelo: 'nenhum' };
}

export async function identificarVenda(codigo) {
  const db = await abrirDB();
  return tx(db, ['produtos', 'correcoes'], 'readonly', (t) => identificarCodigoVenda(t, codigo));
}

export async function registrarVenda(sessaoId, ident, { qtd = 1, cupom = '', setor, operador, maquina } = {}) {
  const db = await abrirDB();
  const registro = {
    sessaoId, tipo: 'venda', ts: Date.now(), chave: ident.chave, ean: ident.ean || null, sku: ident.sku, descricao: ident.descricao || '',
    qtd: Number(qtd), cupom: limparCupom(cupom), revertsId: null, setor, operador, maquina,
  };
  const id = await tx(db, ['vendas'], 'readwrite', async (t) => reqProm(t.objectStore('vendas').add(registro)));
  avisar();
  return { ...registro, id };
}

export async function obterVendasSessao(sessaoId) {
  const db = await abrirDB();
  return tx(db, ['vendas'], 'readonly', async (t) => {
    const todos = await reqProm(t.objectStore('vendas').index('sessaoId').getAll(IDBKeyRange.only(sessaoId)));
    return todos.sort((a, b) => a.id - b.id);
  });
}

export async function obterTodasVendasAtivas() {
  const db = await abrirDB();
  return tx(db, ['vendas'], 'readonly', async (t) => vendasAtivas(await reqProm(t.objectStore('vendas').getAll())));
}

// Todas as vendas (ativas e desfeitas) de um SKU neste computador, de qualquer sessão.
export async function vendasDaChave(chave) {
  const db = await abrirDB();
  return tx(db, ['vendas'], 'readonly', async (t) => reqProm(t.objectStore('vendas').index('chave').getAll(IDBKeyRange.only(chave))));
}

// Desfaz a última venda que ainda vale nesta sessão. Volta o registro desfeito (ou null).
export async function desfazerUltimaVenda(sessaoId, { setor, operador, maquina } = {}) {
  const db = await abrirDB();
  const desfeita = await tx(db, ['vendas'], 'readwrite', async (t) => {
    const store = t.objectStore('vendas');
    const todos = await reqProm(store.index('sessaoId').getAll(IDBKeyRange.only(sessaoId)));
    const ativas = vendasAtivas(todos);
    const ultima = ativas.sort((a, b) => a.id - b.id).pop();
    if (!ultima) return null;
    await reqProm(store.add({ sessaoId, tipo: 'desfazer', ts: Date.now(), chave: ultima.chave, ean: ultima.ean, sku: ultima.sku, descricao: ultima.descricao, qtd: -ultima.qtd, cupom: ultima.cupom, revertsId: ultima.id, setor, operador, maquina }));
    return ultima;
  });
  if (desfeita) avisar();
  return desfeita;
}

// Número do último registro de venda da sessão e quantos há — só consulta o índice.
export async function medirVendas(sessaoId) {
  const db = await abrirDB();
  return tx(db, ['vendas'], 'readonly', async (t) => {
    const idx = t.objectStore('vendas').index('sessaoId');
    const faixa = IDBKeyRange.only(sessaoId);
    const total = reqProm(idx.count(faixa));
    const ultimo = await reqProm(idx.openKeyCursor(faixa, 'prev'));
    return { versao: ultimo ? ultimo.primaryKey : 0, registros: await total };
  });
}

// Quanto já foi contado de uma chave neste computador (somando as sessões dele).
export async function contadoLocal(chave) {
  const db = await abrirDB();
  return tx(db, ['sessoes', 'itens'], 'readonly', async (t) => {
    const sessoes = await reqProm(t.objectStore('sessoes').getAll());
    let soma = 0;
    for (const s of sessoes) {
      if (s.balancoId === 'fora') continue;
      const item = await reqProm(t.objectStore('itens').get(idItem(s.id, chave)));
      if (item) soma += item.qtd;
    }
    return soma;
  });
}

// ---------- LOG + LEITURAS ----------
// Toda operação que altera quantidade grava uma entrada de log (delta) e
// atualiza o consolidado 'itens' na MESMA transação — commit atômico por leitura.

async function aplicarDelta(t, { sessaoId, chave, ean, sku, descricao, custo, venda, delta, origem, revertsId, setor, operador, maquina, viaVariacao }) {
  const logStore = t.objectStore('log');
  const itensStore = t.objectStore('itens');

  const entradaLog = {
    ts: new Date().toISOString(),
    sessaoId,
    chave,
    ean: ean || null,
    delta,
    origem,
    revertsId: revertsId || null,
    setor,
    operador,
    maquina,
  };
  if (viaVariacao) entradaLog.viaVariacao = true; // achado pela variação com/sem zero à esquerda
  const logId = await reqProm(logStore.add(entradaLog));

  const id = idItem(sessaoId, chave);
  const existente = await reqProm(itensStore.get(id));
  const novaQtd = (existente ? existente.qtd : 0) + delta;
  const registro = {
    id,
    sessaoId,
    chave,
    sku: sku !== undefined ? sku : existente ? existente.sku : null,
    ean: ean || (existente ? existente.ean : null),
    descricao: descricao !== undefined ? descricao : existente ? existente.descricao : '',
    custo: custo !== undefined ? custo : existente ? existente.custo : 0,
    venda: venda !== undefined ? venda : existente ? existente.venda : 0,
    qtd: novaQtd,
  };
  itensStore.put(registro);

  return { logId, ...entradaLog, novaQtd };
}

export async function registrarLeitura(sessaoId, ean, meta) {
  const db = await abrirDB();
  const gravado = await tx(db, ['produtos', 'correcoes', 'log', 'itens'], 'readwrite', async (t) => {
    const eanLimpo = limparCodigo(ean);
    const produto = await resolverEan(t, ean);
    const desconhecido = !produto;
    const chave = desconhecido ? `DESCONHECIDO:${eanLimpo}` : produto.sku;
    const resultado = await aplicarDelta(t, {
      sessaoId,
      chave,
      ean: eanLimpo,
      sku: desconhecido ? null : produto.sku,
      descricao: desconhecido ? '' : produto.descricao,
      custo: desconhecido ? 0 : (produto.custo || 0),
      venda: desconhecido ? 0 : (produto.venda || 0),
      delta: 1,
      origem: 'bip',
      viaVariacao: !!(produto && produto.viaVariacao),
      ...meta,
    });
    return {
      ...resultado, desconhecido, sku: desconhecido ? null : produto.sku, descricao: desconhecido ? '' : produto.descricao, ean: eanLimpo,
      viaVariacao: !!(produto && produto.viaVariacao), codigoRepetido: !!(produto && produto.codigoRepetido),
    };
  });
  avisar();
  return gravado;
}

export async function definirQuantidadeManual(sessaoId, chave, novoValor, modo, meta) {
  const db = await abrirDB();
  const gravado = await tx(db, ['log', 'itens'], 'readwrite', async (t) => {
    const itensStore = t.objectStore('itens');
    const id = idItem(sessaoId, chave);
    const existente = await reqProm(itensStore.get(id));
    const qtdAtual = existente ? existente.qtd : 0;
    const delta = modo === 'somar' ? novoValor : novoValor - qtdAtual;
    const resultado = await aplicarDelta(t, {
      sessaoId,
      chave,
      ean: existente ? existente.ean : null,
      sku: existente ? existente.sku : (String(chave).startsWith('DESCONHECIDO:') ? null : chave),
      descricao: existente ? existente.descricao : '',
      delta,
      origem: 'manual',
      ...meta,
    });
    return resultado;
  });
  avisar();
  return gravado;
}

export async function desfazerUltimaLeitura(sessaoId, ultimoLogId, meta) {
  const db = await abrirDB();
  const gravado = await tx(db, ['log', 'itens'], 'readwrite', async (t) => {
    const logStore = t.objectStore('log');
    const original = await reqProm(logStore.get(ultimoLogId));
    if (!original || original.sessaoId !== sessaoId) throw new Error('Leitura original não encontrada para desfazer.');
    const resultado = await aplicarDelta(t, {
      sessaoId,
      chave: original.chave,
      ean: original.ean,
      delta: -original.delta,
      origem: 'undo',
      revertsId: original.id,
      ...meta,
    });
    return { ...resultado, chaveDesfeita: original.chave, origemOriginal: original.origem };
  });
  avisar();
  return gravado;
}

export async function registrarMarcador(sessaoId, origem, meta) {
  const db = await abrirDB();
  return tx(db, ['log'], 'readwrite', async (t) => {
    const entrada = {
      ts: new Date().toISOString(),
      sessaoId,
      chave: null,
      ean: null,
      delta: 0,
      origem,
      revertsId: null,
      ...meta,
    };
    const id = await reqProm(t.objectStore('log').add(entrada));
    return { id, ...entrada };
  });
}

export async function obterLogSessao(sessaoId) {
  const db = await abrirDB();
  return tx(db, ['log'], 'readonly', async (t) => {
    const idx = t.objectStore('log').index('sessaoId');
    const registros = await reqProm(idx.getAll(IDBKeyRange.only(sessaoId)));
    registros.sort((a, b) => a.id - b.id);
    return registros;
  });
}

// Reconstrói a pilha de leituras "desfazíveis" a partir do log persistido.
// Garante retomada correta após fechar o app / queda de energia.
export async function reconstruirPilhaDesfazer(sessaoId) {
  const registros = await obterLogSessao(sessaoId);
  const pilha = [];
  for (const r of registros) {
    if (r.origem === 'bip' || r.origem === 'manual') {
      pilha.push(r.id);
    } else if (r.origem === 'undo') {
      pilha.pop();
    }
  }
  return pilha;
}

// Apaga só UMA sessão específica (e seu log/itens) — usado no Histórico/Auditoria.
// Não afeta nenhuma outra sessão, nem produtos/correcoes/config. Sem 'manterNoConsolidado', deixa
// anotado que ela também deve sair do consolidado na nuvem (vale mesmo sem internet na hora).
async function anotarExclusao(t, sessoes) {
  const alvo = sessoes.filter((s) => s && s.balancoId && s.balancoId !== 'fora').map((s) => ({ sessaoId: s.id, balancoId: s.balancoId }));
  if (!alvo.length) return;
  const store = t.objectStore('config');
  const atual = await reqProm(store.get('nuvemExcluir'));
  store.put({ key: 'nuvemExcluir', value: [...(atual ? atual.value : []), ...alvo] });
}

export async function excluirSessao(sessaoId, { manterNoConsolidado = false } = {}) {
  const db = await abrirDB();
  const apagados = await tx(db, ['sessoes', 'log', 'itens', 'vendas', 'config'], 'readwrite', async (t) => {
    if (!manterNoConsolidado) await anotarExclusao(t, [await reqProm(t.objectStore('sessoes').get(sessaoId))]);
    t.objectStore('sessoes').delete(sessaoId);

    const logStore = t.objectStore('log');
    const logIdx = logStore.index('sessaoId');
    const logIds = await reqProm(logIdx.getAllKeys(IDBKeyRange.only(sessaoId)));
    logIds.forEach((id) => logStore.delete(id));

    const itensStore = t.objectStore('itens');
    const itensIdx = itensStore.index('sessaoId');
    const itensIds = await reqProm(itensIdx.getAllKeys(IDBKeyRange.only(sessaoId)));
    itensIds.forEach((id) => itensStore.delete(id));

    const vendasStore = t.objectStore('vendas');
    const vendasIds = await reqProm(vendasStore.index('sessaoId').getAllKeys(IDBKeyRange.only(sessaoId)));
    vendasIds.forEach((id) => vendasStore.delete(id));

    return { logApagados: logIds.length, itensApagados: itensIds.length, vendasApagadas: vendasIds.length };
  });
  avisar();
  return apagados;
}

// ---------- RESET DE DADOS DO DISPOSITIVO ----------
// Apaga apenas sessões/log/itens (contagens) DESTE dispositivo (esta base IndexedDB local).
// NUNCA apaga produtos, correcoes ou config — isso é intencional (ver Área do Gerente).
export async function resetarDadosDispositivo({ manterNoConsolidado = false } = {}) {
  const db = await abrirDB();
  const apagados = await tx(db, ['sessoes', 'log', 'itens', 'vendas', 'config'], 'readwrite', async (t) => {
    if (!manterNoConsolidado) await anotarExclusao(t, await reqProm(t.objectStore('sessoes').getAll()));
    t.objectStore('config').delete('consolidacaoAtual');
    const totalSessoes = await reqProm(t.objectStore('sessoes').count());
    const totalLog = await reqProm(t.objectStore('log').count());
    await reqProm(t.objectStore('sessoes').clear());
    await reqProm(t.objectStore('log').clear());
    await reqProm(t.objectStore('itens').clear());
    await reqProm(t.objectStore('vendas').clear());
    return { sessoesApagadas: totalSessoes, leiturasApagadas: totalLog };
  });
  avisar();
  return apagados;
}

export async function exportarBancoCompleto() {
  const db = await abrirDB();
  const nomes = ['produtos', 'correcoes', 'sessoes', 'log', 'itens', 'vendas', 'config'];
  return tx(db, nomes, 'readonly', async (t) => {
    const saida = {};
    for (const nome of nomes) {
      saida[nome] = await reqProm(t.objectStore(nome).getAll());
    }
    saida._exportadoEm = new Date().toISOString();
    saida._versao = DB_VERSION;
    return saida;
  });
}
