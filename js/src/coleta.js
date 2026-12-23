import './swRegistro.js';
import {
  criarSessao, atualizarSessao, obterSessao, listarSessoes,
  registrarLeitura, desfazerUltimaLeitura, registrarMarcador,
  obterItensSessao, obterLogSessao, getConfig, setConfig,
  obterTodosProdutos, listarCorrecoes,
  identificarVenda, registrarVenda, desfazerUltimaVenda, obterVendasSessao, vendasDaChave, contadoLocal,
} from './db.js';
import { uuid, agoraISO, formatarDataHora, nomeDispositivoPadrao, tocarBip, tocarAlerta, tocarVenda, distanciaEdicaoAteUm, escapar } from './util.js';
import { codigoDoLink, ligarPeloLink } from './parearLink.js';
import { limparCupom, lerQuantidadeVenda, vendasAtivas, aplicarVendas, ehDesconhecido, codigoDoDesconhecido } from './vendas.js';
import { carregarConsolidadoAutomatico } from './fontes.js';
import { toast, abrirModal } from './ui.js';
import { exportarArquivosSessao } from './exportarSessao.js';
import { renderizarStatusBase } from './statusBase.js';
import { ajustarItem } from './ajustes.js';
import { criarResolvedor } from './reconhecer.js';
import { corrigirCodigoGerente } from './corrigirGerente.js';
import { chaveTexto } from './leitura.js';
import { marcarSessaoFinalizada, finalizarPelaLista, perguntar, comPrazo, SEM_RESPOSTA } from './finalizarSessao.js';
import { aoAcionar } from './toque.js';
import { vigiarTeclas } from './teclas.js';

const JANELA_REPETICAO_MS = 10000;
const LIMITE_REPETICAO = 15;
const MAX_LINHAS_LISTA = 500; // teto de segurança pro DOM, mesmo com milhares de itens únicos numa sessão

const SETORES_PADRAO = ['Depósito', 'Loja', 'Banho e Tosa', 'Outros'];
const maquina = nomeDispositivoPadrao();

// Enquanto há contagem na tela, a atualização automática não recarrega a página — só avisa.
window.__bipOcupado = () => !views.contagem.classList.contains('hidden') || !views.finalizacao.classList.contains('hidden');

const views = {
  sessao: document.getElementById('view-sessao'),
  contagem: document.getElementById('view-contagem'),
  finalizacao: document.getElementById('view-finalizacao'),
  concluido: document.getElementById('view-concluido'),
};
function mostrarView(nome) {
  Object.entries(views).forEach(([k, el]) => el.classList.toggle('hidden', k !== nome));
  if (nome === 'finalizacao' || nome === 'concluido') window.scrollTo(0, 0);
  if (nome !== 'contagem' && modoVenda) definirModoVenda(false, { silencioso: true });
}

// Estado da sessão ativa em memória
let sessaoAtual = null;
let pilhaDesfazer = [];
let totalBipsAtivos = 0;
let chavesComQtd = new Set();
let chavesDesconhecidas = new Set(); // chaves DESCONHECIDO:* com quantidade (para o contador)
let itemAtualChave = null;
let chaveMarcada = null; // item tocado na lista (ajustar / excluir / corrigir)
let resolverLocal = null; // o mesmo resolvedor do Painel: lista + correções deste computador

// Leve, só em memória — não toca o banco a cada bip. Zerado a cada entrada em sessão.
let historicoLeiturasPorEan = new Map(); // ean -> [timestamps]
let indiceEansConhecidos = []; // [{ean, sku, descricao}] — base + correções, carregado 1x por sessão
let skusComCodigoRepetido = new Set();
let sugestaoPendente = null; // { logIdDesconhecido, eanDigitado, sugestao: {ean, sku, descricao} }
let elementosListaItens = new Map(); // chave -> {linha, elQtd} — referência direta, sem precisar buscar no DOM

const elInputLeitura = document.getElementById('inputLeitura');
const elListaItens = document.getElementById('listaItensCorpo');
const elListaItensVazia = document.getElementById('listaItensVazia');

// ---------------- Lista lateral de itens contados ----------------
// Crítico pra performance: NUNCA redesenha a lista inteira. Cada bip atualiza/insere
// uma única linha (referência direta via Map, sem querySelector). O item mais recente
// sempre vai pro topo (moveNode existente = O(1), não recria). Um teto de segurança
// remove a linha mais antiga do DOM se passar de MAX_LINHAS_LISTA itens únicos — os
// dados continuam 100% corretos no IndexedDB, só a lista visível fica limitada.
function atualizarItemNaLista(chave, item) {
  if (!chave) return;
  const entrada = elementosListaItens.get(chave);

  if (!item || item.qtd <= 0) {
    if (entrada) { entrada.linha.remove(); elementosListaItens.delete(chave); }
    atualizarListaVazia();
    if (chave === chaveMarcada) { chaveMarcada = null; document.getElementById('painelMarcado').classList.add('hidden'); }
    return;
  }

  const desconhecido = String(chave).startsWith('DESCONHECIDO:');
  const textoDescricao = textoDaLinha(chave, item);

  if (chave === chaveMarcada) desenharMarcado(item);
  if (entrada) {
    entrada.elQtd.textContent = `${item.qtd}x`;
    if (elListaItens.firstElementChild !== entrada.linha) {
      elListaItens.insertBefore(entrada.linha, elListaItens.firstElementChild);
    }
    atualizarListaVazia();
    return;
  }

  const linha = document.createElement('li');
  linha.className = 'item-lista-linha' + (desconhecido ? ' desconhecido' : '') + (chave === chaveMarcada ? ' marcado' : '');
  linha.dataset.chave = chave;

  const elQtd = document.createElement('span');
  elQtd.className = 'item-lista-qtd';
  elQtd.textContent = `${item.qtd}x`;

  const elDesc = document.createElement('span');
  elDesc.className = 'item-lista-desc';
  elDesc.textContent = textoDescricao;
  elDesc.title = textoDescricao;

  linha.appendChild(elQtd);
  linha.appendChild(elDesc);
  elListaItens.insertBefore(linha, elListaItens.firstElementChild);
  elementosListaItens.set(chave, { linha, elQtd, elDesc });
  if (desconhecido) pintarDesconhecido(chave, { linha, elDesc });

  if (elementosListaItens.size > MAX_LINHAS_LISTA) {
    const ultimaLinha = elListaItens.lastElementChild;
    if (ultimaLinha) {
      elementosListaItens.delete(ultimaLinha.dataset.chave);
      ultimaLinha.remove();
    }
  }

  atualizarListaVazia();
}

// Código bipado como DESCONHECIDO antes de a lista (ou a correção) chegar: se agora já tem produto,
// só a EXIBIÇÃO muda (a gravação local e o envio continuam iguais). Passa pelo mesmo resolvedor do Painel.
function produtoReconhecido(chave) {
  if (!String(chave).startsWith('DESCONHECIDO:') || !resolverLocal) return null;
  return resolverLocal(codigoDoDesconhecido(chave)) || null;
}
function textoDaLinha(chave, item) {
  if (!String(chave).startsWith('DESCONHECIDO:')) return item.descricao || `SKU ${item.sku}`;
  const r = produtoReconhecido(chave);
  return r
    ? `${r.descricao || `SKU ${r.sku}`} (${r.sku}) — bipado antes da lista; já conta certo no Painel`
    : `Desconhecido: ${chave.replace('DESCONHECIDO:', '')}`;
}
function pintarDesconhecido(chave, { linha, elDesc }) {
  const r = produtoReconhecido(chave);
  const texto = r
    ? `${r.descricao || `SKU ${r.sku}`} (${r.sku}) — bipado antes da lista; já conta certo no Painel`
    : `Desconhecido: ${chave.replace('DESCONHECIDO:', '')}`;
  elDesc.textContent = texto;
  elDesc.title = texto;
  linha.classList.toggle('desconhecido', !r);
  linha.classList.toggle('reconhecido', !!r);
}
function contarDesconhecidos() {
  let n = 0;
  chavesDesconhecidas.forEach((c) => { if (!produtoReconhecido(c)) n++; });
  return n;
}
// A lista de produtos ou as correções mudaram: refaz só o que aparece na tela.
async function redesenharDesconhecidos() {
  elementosListaItens.forEach((entrada, chave) => { if (String(chave).startsWith('DESCONHECIDO:')) pintarDesconhecido(chave, entrada); });
  if (sessaoAtual) {
    atualizarContadores();
    if (itemAtualChave && String(itemAtualChave).startsWith('DESCONHECIDO:')) {
      const item = (await obterItensSessao(sessaoAtual.id)).find((i) => i.chave === itemAtualChave);
      if (item) atualizarPainelAtual(item);
    }
    if (chaveMarcada) { const item = (await obterItensSessao(sessaoAtual.id)).find((i) => i.chave === chaveMarcada); if (item) desenharMarcado(item); }
  }
}

function atualizarListaVazia() {
  elListaItensVazia.classList.toggle('hidden', elementosListaItens.size > 0);
}

function limparListaItens() {
  elListaItens.innerHTML = '';
  elementosListaItens = new Map();
  atualizarListaVazia();
}

// ---------------- VIEW: NOVA / CONTINUAR SESSÃO ----------------

async function popularSetores() {
  const custom = await getConfig('setoresCustom', []);
  const select = document.getElementById('selectSetor');
  select.innerHTML = '';
  [...SETORES_PADRAO, ...custom].forEach((s) => {
    const op = document.createElement('option');
    op.value = s; op.textContent = s;
    select.appendChild(op);
  });
}

async function popularOperadores() {
  const todas = await listarSessoes({});
  const nomes = [...new Set(todas.map((s) => s.operador).filter(Boolean))];
  const datalist = document.getElementById('listaOperadores');
  datalist.innerHTML = nomes.map((n) => `<option value="${n.replace(/"/g, '&quot;')}">`).join('');
}

async function popularSessoesAbertas() {
  const abertas = await listarSessoes({ maquina, status: 'aberta' });
  const pausadas = await listarSessoes({ maquina, status: 'pausada' });
  const emAndamento = [...abertas, ...pausadas].sort((a, b) => new Date(b.inicio) - new Date(a.inicio));
  const div = document.getElementById('listaSessoesAbertas');
  if (emAndamento.length === 0) {
    div.innerHTML = '<p class="vazio-msg"><i class="ic ic-relogio" aria-hidden="true"></i>Nenhuma sessão em andamento. Preencha abaixo para começar.</p>';
    return;
  }
  div.innerHTML = emAndamento.map((s) => `
    <div class="row" style="align-items:center;border-bottom:1px solid var(--border);padding:0.6em 0">
      <div style="flex:2">
        <span class="pill ${s.status}">${s.status}</span>
        <b>${s.setor}</b> — ${s.operador}
        <div style="color:var(--text-dim);font-size:1rem">Início: ${formatarDataHora(s.inicio)}</div>
      </div>
      <button data-continuar="${s.id}" class="primary" style="flex:0 0 auto">Continuar</button>
      <button data-finalizar="${s.id}" class="danger" style="flex:0 0 auto">Finalizar</button>
    </div>
  `).join('');
  div.querySelectorAll('[data-continuar]').forEach((btn) => {
    btn.addEventListener('click', () => entrarNaSessao(btn.getAttribute('data-continuar')));
  });
}

function pedirNomeSetor() {
  return abrirModal(`
    <h3>Novo setor</h3>
    <div class="field"><label for="novoSetorNome">Nome do setor</label><input type="text" id="novoSetorNome" autocomplete="off"></div>
    <div class="row">
      <button data-acao="nao" class="ghost">Cancelar</button>
      <button data-acao="sim" class="primary">Adicionar</button>
    </div>
  `, {
    onAbrir(overlay, fechar) {
      const campo = overlay.querySelector('#novoSetorNome');
      overlay.querySelector('[data-acao="sim"]').addEventListener('click', () => fechar(campo.value));
      overlay.querySelector('[data-acao="nao"]').addEventListener('click', () => fechar(null));
      campo.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); fechar(campo.value); } });
      campo.focus();
    },
  });
}

document.getElementById('btnNovoSetor').addEventListener('click', async () => {
  const nome = await pedirNomeSetor();
  if (!nome || !nome.trim()) return;
  const custom = await getConfig('setoresCustom', []);
  if (!custom.includes(nome.trim())) {
    custom.push(nome.trim());
    await setConfig('setoresCustom', custom);
  }
  await popularSetores();
  document.getElementById('selectSetor').value = nome.trim();
});

document.getElementById('btnIniciarSessao').addEventListener('click', async () => {
  const operador = document.getElementById('inputOperador').value.trim();
  const setor = document.getElementById('selectSetor').value;
  if (!operador) { toast('Informe o nome do operador.', 'erro'); return; }
  if (!setor) { toast('Selecione um setor.', 'erro'); return; }

  const modoQtdManualPadrao = await getConfig('modoQtdManualPadrao', 'substituir');
  const sessao = {
    id: uuid(),
    setor, operador, maquina,
    inicio: agoraISO(),
    fim: null,
    status: 'aberta',
    modoQtdManualPadrao,
  };
  await criarSessao(sessao);
  await setConfig('ultimaContagem', { operador, setor });
  await entrarNaSessao(sessao.id);
});

// ---------------- VIEW: CONTAGEM ----------------

async function entrarNaSessao(sessaoId) {
  const sessao = await obterSessao(sessaoId);
  if (!sessao) { toast('Sessão não encontrada.', 'erro'); return; }
  if (sessao.status === 'finalizada') { toast('Esta sessão já foi finalizada.', 'erro'); return; }

  sessaoAtual = sessao;
  if (sessao.status === 'pausada') {
    await atualizarSessao(sessao.id, { status: 'aberta' });
    sessaoAtual.status = 'aberta';
  }

  const log = await obterLogSessao(sessaoId);
  pilhaDesfazer = [];
  totalBipsAtivos = 0;
  for (const r of log) {
    if (r.origem === 'bip' || r.origem === 'manual') {
      pilhaDesfazer.push(r.id);
      if (r.origem === 'bip') totalBipsAtivos++;
    } else if (r.origem === 'undo') {
      pilhaDesfazer.pop();
      const original = log.find((x) => x.id === r.revertsId);
      if (original && original.origem === 'bip') totalBipsAtivos--;
    }
  }
  const ultimaLeituraValida = [...log].reverse().find((r) => r.origem === 'bip' || r.origem === 'manual');
  itemAtualChave = ultimaLeituraValida ? ultimaLeituraValida.chave : null;

  const itens = itensEmTexto(await obterItensSessao(sessaoId));
  chavesComQtd = new Set(itens.filter((i) => i.qtd > 0).map((i) => i.chave));
  chavesDesconhecidas = new Set([...chavesComQtd].filter((c) => String(c).startsWith('DESCONHECIDO:')));
  chaveMarcada = null;
  document.getElementById('painelMarcado').classList.add('hidden');

  await carregarIndiceDaBase(); // antes de desenhar a lista: os desconhecidos já reconhecidos saem verdes
  // Popula a lista lateral na ordem de "mais recente primeiro", derivada do log —
  // uma passada única no carregamento da sessão, não afeta o caminho quente do bip.
  limparListaItens();
  const itensPorChave = new Map(itens.filter((i) => i.qtd > 0).map((i) => [i.chave, i]));
  const ordemRecente = [];
  const chavesVistas = new Set();
  for (let i = log.length - 1; i >= 0; i--) {
    const chave = log[i].chave;
    if (chave && !chavesVistas.has(chave) && itensPorChave.has(chave)) {
      chavesVistas.add(chave);
      ordemRecente.push(chave);
    }
  }
  // Insere do menos recente pro mais recente, já que cada inserção vai pro topo —
  // assim o resultado final fica com o mais recente no topo, igual ao uso normal.
  for (let i = ordemRecente.length - 1; i >= 0; i--) {
    atualizarItemNaLista(ordemRecente[i], itensPorChave.get(ordemRecente[i]));
  }

  historicoLeiturasPorEan = new Map();
  sugestaoPendente = null;
  document.getElementById('cardSugestaoEan').classList.add('hidden');
  document.getElementById('painelAtual').classList.remove('alerta-repeticao');
  document.getElementById('avisoRepeticao').classList.add('hidden');

  document.getElementById('hdrSetor').textContent = sessao.setor;
  document.getElementById('hdrOperador').textContent = sessao.operador;
  document.getElementById('hdrMaquina').textContent = `Dispositivo: ${maquina}`;

  atualizarContadores();
  if (itemAtualChave) {
    const item = itens.find((i) => i.chave === itemAtualChave);
    if (item) atualizarPainelAtual(item);
  } else {
    document.getElementById('painelEan').textContent = 'Aguardando primeira leitura…';
    document.getElementById('painelDescricao').textContent = '—';
    document.getElementById('painelSku').textContent = '';
    document.getElementById('painelQtd').textContent = '0';
  }

  mostrarView('contagem');
  if (modoVenda) definirModoVenda(false, { silencioso: true }); // o modo venda sempre começa desligado
  await carregarVendasDaSessao();
  elInputLeitura.value = '';
  elInputLeitura.focus();
}

async function carregarIndiceDaBase() {
  const [produtos, correcoes] = await Promise.all([obterTodosProdutos(), listarCorrecoes()]);
  skusComCodigoRepetido = new Set(produtos.filter((p) => p.codigoRepetido).map((p) => p.sku));
  const daBase = produtos.filter((p) => !p.ean.startsWith('SEM-EAN:')).map((p) => ({ ean: p.ean, sku: p.sku, descricao: p.descricao }));
  const codigosDaBase = new Set(daBase.map((p) => p.ean));
  const nomePorSku = new Map(produtos.map((p) => [p.sku, p.descricao]));
  indiceEansConhecidos = [
    ...daBase,
    // a base tem prioridade (igual ao registrarLeitura); o nome vem do produto atual quando existe
    ...correcoes.filter((c) => !codigosDaBase.has(c.ean)).map((c) => ({ ean: c.ean, sku: c.sku, descricao: nomePorSku.get(c.sku) || c.descricao })),
  ];
  resolverLocal = criarResolvedor(indiceEansConhecidos);
}

// Sem lista de produtos neste computador (ainda): o que for bipado fica "aguardando lista".
const aguardandoLista = () => indiceEansConhecidos.length === 0;
const avisarSobreBase = () => renderizarStatusBase([document.getElementById('avisoBaseSessao'), document.getElementById('avisoBaseContagem')], { somenteProblemas: true });
// A lista de produtos pode chegar do gestor com a tela já aberta.
window.addEventListener('bip:base', async () => {
  await carregarIndiceDaBase();
  await redesenharDesconhecidos();
  await avisarSobreBase();
  toast('Lista de produtos atualizada pelo gestor.', '');
});
// A gerente corrigiu um código (neste ou em outro computador): o próximo bip já sai com o nome.
window.addEventListener('bip:correcoes', async () => {
  await carregarIndiceDaBase();
  await redesenharDesconhecidos();
});

// O gestor abriu um balanço novo (ou esta contagem ficou de fora): avisa, sem travar a bipagem.
async function conferirBalanco() {
  const balanco = window.BipNuvem && window.BipNuvem.situacao.aparelho && window.BipNuvem.situacao.balanco;
  const s = balanco && sessaoAtual ? await obterSessao(sessaoAtual.id) : null;
  document.getElementById('avisoBalancoAntigo').classList.toggle('hidden', !(s && s.balancoId && s.balancoId !== balanco.balancoId));
}
window.addEventListener('bip:nuvem', conferirBalanco);
window.addEventListener('bip:nuvem', () => {
  const n = window.BipNuvem && window.BipNuvem.situacao;
  document.getElementById('avisoRegrasVendas').classList.toggle('hidden', !(n && n.regrasAntigas));
});

function metaAtual() {
  return { setor: sessaoAtual.setor, operador: sessaoAtual.operador, maquina };
}

function atualizarContadores() {
  document.getElementById('totalBips').textContent = totalBipsAtivos;
  document.getElementById('totalUnicos').textContent = chavesComQtd.size;
  document.getElementById('totalDesconhecidos').textContent = contarDesconhecidos();
}

// Cor e etiqueta do painel: acerto (verde) ou desconhecido (amarelo). Troca de classe, sem animação.
function marcarPainel(estado) {
  const painel = document.getElementById('painelAtual');
  painel.classList.toggle('lido-ok', estado === 'ok');
  painel.classList.toggle('lido-desconhecido', estado === 'desconhecido');
  document.getElementById('painelStatus').textContent = estado === 'ok' ? 'Produto reconhecido' : estado === 'desconhecido' ? (aguardandoLista() ? 'Aguardando a lista de produtos' : 'Código desconhecido') : '';
}

function atualizarPainelAtual(item) {
  const bruto = String(item.chave).startsWith('DESCONHECIDO:');
  const reconhecido = bruto ? produtoReconhecido(item.chave) : null;
  const desconhecido = bruto && !reconhecido;
  document.getElementById('painelEan').textContent = item.ean ? `EAN: ${item.ean}` : '';
  document.getElementById('painelDescricao').textContent = reconhecido
    ? `${reconhecido.descricao || `SKU ${reconhecido.sku}`} — bipado antes da lista; já conta certo no Painel`
    : desconhecido ? (aguardandoLista() ? 'Aguardando a lista de produtos: será reconhecido sozinho' : 'EAN não cadastrado na base') : (item.descricao || '(sem descrição)');
  document.getElementById('painelSku').textContent = reconhecido ? `SKU: ${reconhecido.sku}` : desconhecido ? `Desconhecido: ${item.chave.replace('DESCONHECIDO:', '')}` : `SKU: ${item.sku}`;
  const qtdEl = document.getElementById('painelQtd');
  qtdEl.textContent = item.qtd;
  qtdEl.classList.toggle('desconhecido', desconhecido);
  marcarPainel(desconhecido ? 'desconhecido' : 'ok');
  document.getElementById('btnGerenteCorrigir').classList.toggle('hidden', !desconhecido || aguardandoLista());
  document.getElementById('avisoCodigoRepetido').classList.toggle('hidden', desconhecido || !skusComCodigoRepetido.has(item.sku));
}

// Leve: só mantém um array de timestamps por EAN, podado pra janela de 10s. Sem I/O.
function verificarRepeticaoAnormal(ean) {
  const agora = Date.now();
  const lista = (historicoLeiturasPorEan.get(ean) || []).filter((t) => agora - t < JANELA_REPETICAO_MS);
  lista.push(agora);
  historicoLeiturasPorEan.set(ean, lista);

  const painel = document.getElementById('painelAtual');
  const aviso = document.getElementById('avisoRepeticao');
  if (lista.length > LIMITE_REPETICAO) {
    painel.classList.add('alerta-repeticao');
    document.getElementById('painelStatus').textContent = 'Leitura repetida — confira';
    aviso.classList.remove('hidden');
    tocarAlerta();
  } else {
    painel.classList.remove('alerta-repeticao');
    aviso.classList.add('hidden');
  }
}

// Leve: só roda quando a leitura já deu "desconhecido" (evento raro), sobre um
// índice em memória (sem consulta ao banco) carregado uma vez ao entrar na sessão.
function buscarSugestaoProximaEan(eanDigitado) {
  return indiceEansConhecidos.find((p) => distanciaEdicaoAteUm(eanDigitado, p.ean)) || null;
}

function mostrarSugestao(eanDigitado, sugestao, logId) {
  sugestaoPendente = { eanDigitado, sugestao, logId };
  document.getElementById('sugestaoTexto').textContent = `${sugestao.ean} — ${sugestao.descricao || sugestao.sku}`;
  document.getElementById('cardSugestaoEan').classList.remove('hidden');
}

function esconderSugestao() {
  sugestaoPendente = null;
  document.getElementById('cardSugestaoEan').classList.add('hidden');
}

document.getElementById('btnIgnorarSugestao').addEventListener('click', esconderSugestao);
document.getElementById('btnAceitarSugestao').addEventListener('click', async () => {
  if (!sugestaoPendente) return;
  const { sugestao, logId } = sugestaoPendente;
  esconderSugestao();
  // Só é seguro desfazer via pilha se a leitura desconhecida ainda for o topo —
  // ou seja, nada mais foi bipado/desfeito desde a sugestão (garantido pelo guard
  // no início de processarLeitura/executarDesfazer, que já limpa a sugestão nesse caso).
  if (pilhaDesfazer.length > 0 && pilhaDesfazer[pilhaDesfazer.length - 1] === logId) {
    await executarDesfazer();
  }
  await processarLeitura(sugestao.ean);
  toast('Corrigido para o item sugerido.', '');
});

async function processarLeitura(eanBruto) {
  const ean = eanBruto.trim();
  if (!ean) return;
  if (sugestaoPendente) esconderSugestao();
  try {
    const resultado = await registrarLeitura(sessaoAtual.id, ean, metaAtual());
    pilhaDesfazer.push(resultado.logId);
    totalBipsAtivos++;
    if (resultado.novaQtd === 1) chavesComQtd.add(resultado.chave);
    if (resultado.desconhecido) chavesDesconhecidas.add(resultado.chave);
    itemAtualChave = resultado.chave;

    atualizarPainelAtual({
      chave: resultado.chave, ean: resultado.ean, sku: resultado.sku,
      descricao: resultado.descricao, qtd: resultado.novaQtd,
    });
    atualizarContadores();
    atualizarItemNaLista(resultado.chave, { qtd: resultado.novaQtd, sku: resultado.sku, descricao: resultado.descricao });
    tocarBip(true);
    verificarRepeticaoAnormal(ean);

    if (resultado.viaVariacao) toast('Produto achado pela variação do zero à esquerda do código.', 'aviso');

    if (resultado.desconhecido) {
      toast(aguardandoLista()
        ? `Código ${ean} guardado: a lista de produtos ainda não chegou. Ele é reconhecido sozinho quando ela chegar.`
        : `EAN ${ean} não encontrado na base — registrado como desconhecido.`, 'aviso');
      const sugestao = buscarSugestaoProximaEan(ean);
      if (sugestao) mostrarSugestao(ean, sugestao, resultado.logId);
      else esconderSugestao();
    } else {
      esconderSugestao();
    }
  } catch (e) {
    tocarBip(false);
    toast('Erro ao registrar leitura: ' + e.message, 'erro');
  }
}

elInputLeitura.addEventListener('keydown', async (ev) => {
  if (ev.key === 'Enter') {
    ev.preventDefault();
    const valor = elInputLeitura.value;
    elInputLeitura.value = '';
    if (modoVenda) await processarVenda(valor);
    else await processarLeitura(valor);
  } else if (ev.key === 'Backspace' && elInputLeitura.value === '') {
    ev.preventDefault();
    if (modoVenda) await executarDesfazerVenda();
    else await executarDesfazer();
  }
});
// O foco volta para a leitura SEM rolar a tela. Se rolasse, o botão que está sendo clicado saía de
// debaixo do mouse antes de soltar e o clique se perdia (era o "Finalizar" que não fazia nada).
function focarLeituraSemRolar() { elInputLeitura.focus({ preventScroll: true }); }
elInputLeitura.addEventListener('blur', () => {
  if (!views.contagem.classList.contains('hidden')) {
    // nos campos do modo venda (cupom, quantidade) o operador digita à vontade
    setTimeout(() => { if (!document.querySelector('.modal-overlay') && !(document.activeElement && document.activeElement.hasAttribute('data-livre'))) focarLeituraSemRolar(); }, 50);
  }
});

async function executarDesfazer() {
  if (pilhaDesfazer.length === 0) { toast('Nada para desfazer.', 'aviso'); return; }
  if (sugestaoPendente && pilhaDesfazer[pilhaDesfazer.length - 1] !== sugestaoPendente.logId) esconderSugestao();
  const ultimoId = pilhaDesfazer.pop();
  try {
    const resultado = await desfazerUltimaLeitura(sessaoAtual.id, ultimoId, metaAtual());
    const itens = await obterItensSessao(sessaoAtual.id);
    const item = itens.find((i) => i.chave === resultado.chaveDesfeita);
    const novaQtd = item ? item.qtd : 0;
    if (novaQtd <= 0) { chavesComQtd.delete(resultado.chaveDesfeita); chavesDesconhecidas.delete(resultado.chaveDesfeita); } else { chavesComQtd.add(resultado.chaveDesfeita); if (String(resultado.chaveDesfeita).startsWith('DESCONHECIDO:')) chavesDesconhecidas.add(resultado.chaveDesfeita); }

    if (resultado.origemOriginal === 'bip') totalBipsAtivos--;

    itemAtualChave = resultado.chaveDesfeita;
    if (item) atualizarPainelAtual(item);
    atualizarContadores();
    atualizarItemNaLista(resultado.chaveDesfeita, item);
    toast('Última leitura desfeita.', '');
  } catch (e) {
    toast('Erro ao desfazer: ' + e.message, 'erro');
  }
}
document.getElementById('btnDesfazer').addEventListener('click', () => (modoVenda ? executarDesfazerVenda() : executarDesfazer()));

async function abrirModalQtdManual() {
  if (modoVenda) { elQtdVenda.focus(); elQtdVenda.select(); return; } // no modo venda o F2 vai para a quantidade vendida
  if (!itemAtualChave) { toast('Nenhum item selecionado ainda.', 'aviso'); return; }
  await ajustarQuantidade(itemAtualChave);
}

// A janela do F2, para o item atual ou para um item marcado na lista.
async function ajustarQuantidade(chaveItem) {
  if (sugestaoPendente) esconderSugestao();
  const itens = await obterItensSessao(sessaoAtual.id);
  const item = itens.find((i) => i.chave === chaveItem) || { qtd: 0, chave: chaveItem };
  const modoPadrao = sessaoAtual.modoQtdManualPadrao || 'substituir';

  const valor = await abrirModal(`
    <h3>Quantidade manual</h3>
    <p style="color:var(--text-dim)">Item atual: <b>${item.descricao || item.chave}</b> (qtd. atual: ${item.qtd})</p>
    <div class="field">
      <label>Modo</label>
      <select id="mqModo">
        <option value="substituir" ${modoPadrao === 'substituir' ? 'selected' : ''}>Substituir quantidade total</option>
        <option value="somar" ${modoPadrao === 'somar' ? 'selected' : ''}>Somar à quantidade atual</option>
      </select>
    </div>
    <div class="field">
      <label>Valor</label>
      <input type="number" id="mqValor" value="${item.qtd}" autofocus>
    </div>
    <div class="row">
      <button data-acao="cancelar" class="ghost">Cancelar</button>
      <button data-acao="confirmar" class="primary">Aplicar</button>
    </div>
  `, {
    onAbrir(overlay, fechar) {
      const input = overlay.querySelector('#mqValor');
      input.focus(); input.select();
      overlay.querySelector('[data-acao="cancelar"]').addEventListener('click', () => fechar(null));
      overlay.querySelector('[data-acao="confirmar"]').addEventListener('click', () => {
        fechar({ valor: Number(overlay.querySelector('#mqValor').value), modo: overlay.querySelector('#mqModo').value });
      });
      input.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') { ev.preventDefault(); overlay.querySelector('[data-acao="confirmar"]').click(); }
      });
    }
  });

  if (!valor || Number.isNaN(valor.valor)) return;
  await aplicarAjuste(chaveItem, valor.valor, valor.modo);
  toast('Quantidade manual aplicada.', '');
}

// Grava o ajuste (mesmo caminho do F2) e põe a tela em dia.
async function aplicarAjuste(chaveItem, valor, modo) {
  const resultado = await ajustarItem(sessaoAtual.id, chaveItem, valor, modo, metaAtual());
  pilhaDesfazer.push(resultado.logId);
  const itens2 = await obterItensSessao(sessaoAtual.id);
  const item2 = itens2.find((i) => i.chave === chaveItem) || { chave: chaveItem, qtd: 0, sku: null, descricao: '', ean: null };
  if (item2.qtd > 0) { chavesComQtd.add(chaveItem); if (String(chaveItem).startsWith('DESCONHECIDO:')) chavesDesconhecidas.add(chaveItem); }
  else { chavesComQtd.delete(chaveItem); chavesDesconhecidas.delete(chaveItem); }
  if (chaveItem === itemAtualChave || !itemAtualChave) { itemAtualChave = chaveItem; atualizarPainelAtual(item2); }
  atualizarContadores();
  atualizarItemNaLista(chaveItem, item2);
  return item2;
}
document.getElementById('btnQtdManual').addEventListener('click', () => abrirModalQtdManual());

async function marcarPausa() {
  await registrarMarcador(sessaoAtual.id, 'pausa', metaAtual());
  const banner = document.getElementById('bannerPausa');
  banner.classList.remove('hidden');
  toast('Pausa marcada no log. A contagem continua liberada.', '');
  setTimeout(() => banner.classList.add('hidden'), 4000);
}
document.getElementById('btnPausa').addEventListener('click', marcarPausa);

// Itens de bases antigas podem ter sku ou ean em número, null ou ausentes. Para a tela viram
// texto, só em memória: nada é regravado no banco e a chave do item não muda.
const emTexto = (v) => String(v ?? '');
const itensEmTexto = (itens) => itens.map((i) => ({ ...i, sku: emTexto(i.sku), ean: emTexto(i.ean), descricao: emTexto(i.descricao) }));

// Botão "Finalizar" e F12. Nunca fica mudo: se o resumo der erro, ou não aparecer em 3 segundos,
// avisa e deixa finalizar mesmo assim.
async function irParaChecagem() {
  if (finalizandoSemResumo) return; // já está finalizando: não começa outra vez
  console.log('finalizar: início');
  armarVigiaDoResumo();
  try {
    await montarChecagem();
    desarmarVigiaDoResumo();
  } catch (erro) {
    desarmarVigiaDoResumo();
    await avisarErroFinalizacao(erro);
  }
}

const PRAZO_RESUMO_MS = 3000;
let vigiaResumo = null;
let fecharAvisoDemora = null;

function armarVigiaDoResumo() {
  if (vigiaResumo || fecharAvisoDemora || avisoFinalizacaoAberto) return;
  vigiaResumo = setTimeout(avisarDemora, PRAZO_RESUMO_MS);
}

function desarmarVigiaDoResumo() {
  clearTimeout(vigiaResumo);
  vigiaResumo = null;
  if (fecharAvisoDemora) fecharAvisoDemora('pronto');
}

async function avisarDemora() {
  vigiaResumo = null;
  if (views.contagem.classList.contains('hidden')) return;
  console.warn('finalizar: a tela de resumo está demorando');
  const escolha = await perguntar(`
    <div class="aviso-base atencao aviso-grande" role="alert">A tela de resumo está demorando.</div>
    <p class="detalhe-tecnico">A contagem está salva neste computador.</p>
    <div class="row">
      <button data-acao="esperar" class="ghost">Esperar</button>
      <button data-acao="finalizar" class="danger">Finalizar mesmo assim</button>
    </div>
  `, (fechar) => { fecharAvisoDemora = fechar; });
  fecharAvisoDemora = null;
  if (escolha === 'finalizar') await finalizarSemResumo();
  else if (escolha !== 'pronto') armarVigiaDoResumo(); // continua demorando: avisa de novo
}

async function montarChecagem() {
  if (sugestaoPendente) esconderSugestao();
  const itens = itensEmTexto((await obterItensSessao(sessaoAtual.id)).filter((i) => i.qtd !== 0));
  console.log(`finalizar: itens lidos (${itens.length})`);
  const skus = itens.filter((i) => !ehDesconhecido(i.chave)).sort((a, b) => String(a.sku ?? '').localeCompare(String(b.sku ?? '')));
  const todosDesconhecidos = itens.filter((i) => ehDesconhecido(i.chave));
  const desconhecidos = todosDesconhecidos.filter((i) => !produtoReconhecido(i.chave)); // só os que continuam sem produto

  document.getElementById('chkTotalSkus').textContent = skus.length;
  document.getElementById('chkTotalUnidades').textContent = skus.reduce((s, i) => s + (Number(i.qtd) || 0), 0);
  document.getElementById('chkTotalDesconhecidos').textContent = desconhecidos.length;

  document.getElementById('tabelaItens').innerHTML = skus.map((i) => `<tr><td>${escapar(i.sku || '(sem SKU)')}</td><td>${escapar(i.descricao)}</td><td>${escapar(i.qtd)}</td></tr>`).join('') || '<tr><td colspan="3" style="color:var(--text-dim)">Nenhum item contado.</td></tr>';
  document.getElementById('tabelaDesconhecidos').innerHTML = todosDesconhecidos.map((i) => {
    const r = produtoReconhecido(i.chave);
    return `<tr><td>${escapar(i.ean || codigoDoDesconhecido(i.chave))}${r ? `<br><small style="color:var(--ok)">já reconhecido: ${escapar(r.descricao || r.sku)} (${escapar(r.sku)})</small>` : ''}</td><td>${escapar(i.qtd)}</td></tr>`;
  }).join('') || '<tr><td colspan="2" style="color:var(--text-dim)">Nenhum desconhecido.</td></tr>';

  console.log('finalizar: resumo montado');
  if (sessaoAtual.status === 'finalizada') return; // já finalizou por "Finalizar mesmo assim"
  mostrarView('finalizacao');
}

let avisoFinalizacaoAberto = false;
async function avisarErroFinalizacao(erro) {
  console.error('finalizar:', erro);
  if (avisoFinalizacaoAberto) return;
  avisoFinalizacaoAberto = true;
  const escolha = await perguntar(`
    <div class="aviso-base erro aviso-grande" role="alert">Deu um erro ao finalizar. A contagem está salva neste computador.</div>
    <p class="detalhe-tecnico">Detalhe técnico: ${escapar((erro && erro.message) || erro)}</p>
    <div class="row">
      <button data-acao="voltar" class="ghost">Voltar</button>
      <button data-acao="finalizar" class="danger">Finalizar mesmo assim</button>
    </div>
  `);
  avisoFinalizacaoAberto = false;
  if (escolha === 'finalizar') await finalizarSemResumo();
  else if (!views.contagem.classList.contains('hidden')) elInputLeitura.focus();
}

let finalizandoSemResumo = false;
async function finalizarSemResumo() {
  if (finalizandoSemResumo) return;
  finalizandoSemResumo = true;
  toast('Finalizando a contagem…', '');
  try {
    await marcarFinalizada();
    await concluir();
  } catch (erro) {
    console.error('finalizar mesmo assim:', erro);
    if (sessaoAtual.status !== 'finalizada') {
      toast('Não foi possível finalizar. A contagem continua salva: feche o app, abra de novo e tente outra vez.', 'erro');
      return;
    }
    mostrarView('concluido');
    document.getElementById('concluidoTitulo').textContent = 'Sessão finalizada';
    document.getElementById('concluidoTexto').textContent = 'A contagem está salva neste computador. Se o gestor não a receber, avise-o.';
  } finally {
    finalizandoSemResumo = false;
  }
}

async function marcarFinalizada() {
  if (sessaoAtual.status === 'finalizada') return;
  sessaoAtual.fim = await marcarSessaoFinalizada(sessaoAtual.id);
  sessaoAtual.status = 'finalizada';
}
aoAcionar('#btnFinalizar', () => irParaChecagem());
aoAcionar('[data-finalizar]', async (el) => { if (await finalizarPelaLista(el.getAttribute('data-finalizar'))) await popularSessoesAbertas(); });
vigiarTeclas();
document.getElementById('btnVoltarContagem').addEventListener('click', () => {
  mostrarView('contagem');
  elInputLeitura.focus();
});

async function confirmarFinalizacao() {
  try {
    const resposta = await perguntar(`
      <h3>Finalizar sessão? Depois disso ela vira somente leitura.</h3>
      <div class="row">
        <button data-acao="nao" class="ghost">Cancelar</button>
        <button data-acao="sim" class="primary">Confirmar</button>
      </div>
    `);
    if (resposta !== 'sim') return;
    await marcarFinalizada();
    await concluir();
  } catch (erro) {
    await avisarErroFinalizacao(erro);
  }
}

// Com a nuvem ligada não há arquivo nenhum: a contagem chega sozinha ao painel do gestor.
// O .zip fica como plano B — e é baixado na hora só quando este computador não está ligado.
async function concluir() {
  const nuvem = window.BipNuvem;
  const ligado = !!(nuvem && nuvem.situacao.aparelho);
  const titulo = document.getElementById('concluidoTitulo');
  const texto = document.getElementById('concluidoTexto');
  const botao = document.getElementById('btnBaixarZip');
  mostrarView('concluido');

  if (!ligado) {
    titulo.textContent = 'Sessão finalizada';
    texto.textContent = 'Gerando o arquivo…';
    if ((await comPrazo(exportarArquivosSessao(sessaoAtual))) === SEM_RESPOSTA) {
      texto.textContent = 'Não consegui gerar o arquivo .zip agora. A contagem está salva; baixe depois no Histórico.';
      botao.textContent = 'Tentar baixar o .zip';
      return;
    }
    titulo.textContent = 'Sessão finalizada e exportada';
    texto.textContent = 'O arquivo .zip desta sessão foi baixado. Envie para o computador do gestor.';
    botao.textContent = 'Baixar o .zip de novo';
    return;
  }
  titulo.textContent = 'Sessão finalizada';
  texto.textContent = 'Enviando para o painel do gestor…';
  botao.textContent = 'Baixar .zip (plano B, sem internet)';
  const enviado = await comPrazo(nuvem.aguardarEnvio(sessaoAtual.id));
  texto.textContent = enviado === true
    ? 'Contagem enviada ao painel do gestor. Não precisa fazer mais nada.'
    : enviado === SEM_RESPOSTA
    ? 'O envio ao gestor ficou pendente: o banco deste computador não respondeu a tempo. A contagem está salva; deixe o app aberto e avise o gestor.'
    : 'Sem internet agora. A contagem está salva e será enviada sozinha quando a conexão voltar (deixe o app aberto). Se não houver internet hoje, baixe o .zip e entregue ao gestor.';
}
document.getElementById('btnBaixarZip').addEventListener('click', () => exportarArquivosSessao(sessaoAtual));
aoAcionar('#btnConfirmarFinalizar', () => confirmarFinalizacao());

// ---------------- Venda durante o balanço ----------------
// A loja continua vendendo enquanto se conta. O caixa emite duas vias do cupom de um item já
// contado; a 2ª via vem para o balanço e aqui se registra o que saiu: Final = Contado − Vendido.
// A conta não usa hora, ordem de registro nem o estoque do Onepet. O modo começa sempre desligado.

let modoVenda = false;
let vendasSessao = []; // vendas que valem (não desfeitas) da sessão aberta, da mais antiga à mais nova
let vendaPendente = null; // { ident, qtd, cupom } — esperando "Registrar mesmo assim"
const $ = (id) => document.getElementById(id);
const elQtdVenda = $('inputQtdVenda');
const elCupom = $('inputCupom');
const MAX_LINHAS_VENDAS = 60;
const fmt = (n) => (Number(n) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 3 });

async function carregarVendasDaSessao() {
  vendasSessao = sessaoAtual ? vendasAtivas(await obterVendasSessao(sessaoAtual.id)) : [];
  desenharVendas();
  // "contado até agora" das linhas que aparecem na lista (uma consulta por produto)
  const visiveis = vendasSessao.slice(-MAX_LINHAS_VENDAS);
  const estados = new Map();
  for (const v of visiveis) {
    if (!estados.has(v.chave)) estados.set(v.chave, await situacaoDoItem(v.chave).catch(() => null));
    const st = estados.get(v.chave);
    if (st) v.contadoTexto = `contado até agora${st.fonte === 'local' ? ' neste computador' : ''}: ${fmt(st.contado)}`;
  }
  desenharVendas();
}

function nomeDaVenda(v) {
  return ehDesconhecido(v.chave) ? `Desconhecido: ${codigoDoDesconhecido(v.chave)}` : (v.descricao || `SKU ${v.sku}`);
}

function desenharVendas() {
  const total = vendasSessao.reduce((a, v) => a + v.qtd, 0);
  $('totalVendas').textContent = fmt(total);
  $('boxVendas').classList.toggle('hidden', !modoVenda && vendasSessao.length === 0);
  $('resumoVendas').textContent = `${fmt(total)} unidade(s) em ${vendasSessao.length} registro(s). Cada uma já foi descontada da contagem.`;
  $('listaVendasVazia').classList.toggle('hidden', vendasSessao.length > 0);
  const lista = $('listaVendasCorpo');
  lista.innerHTML = '';
  vendasSessao.slice(-MAX_LINHAS_VENDAS).reverse().forEach((v) => {
    const li = document.createElement('li');
    li.className = 'item-lista-linha';
    li.dataset.id = v.id;
    const qtd = document.createElement('span');
    qtd.className = 'item-lista-qtd';
    qtd.textContent = `−${fmt(v.qtd)}`;
    const desc = document.createElement('span');
    desc.className = 'item-lista-desc venda-desc';
    desc.textContent = `${nomeDaVenda(v)}${v.cupom ? ` · cupom ${v.cupom}` : ''}`;
    desc.title = desc.textContent;
    const sub = document.createElement('small');
    sub.className = 'venda-contado';
    sub.textContent = v.contadoTexto || '';
    desc.appendChild(sub);
    li.append(qtd, desc);
    lista.appendChild(li);
  });
}

function definirModoVenda(ligado, { silencioso = false } = {}) {
  modoVenda = !!ligado;
  document.body.classList.toggle('modo-venda', modoVenda);
  $('faixaVenda').classList.toggle('hidden', !modoVenda);
  $('blocoVenda').classList.toggle('hidden', !modoVenda);
  $('cardVendas').classList.toggle('hidden', !modoVenda);
  $('cardItensContados').classList.toggle('hidden', modoVenda);
  $('painelAtual').classList.toggle('hidden', modoVenda);
  $('btnQtdManual').classList.toggle('hidden', modoVenda);
  $('btnModoVenda').classList.toggle('hidden', modoVenda);
  $('rotuloDesfazer').textContent = modoVenda ? 'Desfazer venda (Backspace)' : 'Desfazer última (Backspace)';
  elInputLeitura.placeholder = modoVenda ? 'Bipe ou digite o código ou SKU do cupom…' : 'Bipe o EAN…';
  if (!modoVenda) cancelarVendaPendente({ silencioso: true });
  desenharVendas();
  if (!silencioso) {
    if (modoVenda) { tocarVenda(); toast('MODO VENDA ligado: o que for bipado será DESCONTADO da contagem.', 'aviso'); }
    else { tocarBip(true); toast('Voltou para a contagem normal.', ''); }
    elInputLeitura.focus();
  }
}
$('btnModoVenda').addEventListener('click', () => definirModoVenda(true));
$('btnSairVenda').addEventListener('click', () => definirModoVenda(false));

// Consolidado de todos os computadores, só onde existe (computador do gestor). Guardado por 10 s.
let ehGestorPC = null;
let consolidadoCache = { em: 0, dados: null };
async function consolidadoParaAviso() {
  if (ehGestorPC === null) ehGestorPC = !!(await getConfig('nuvemGestor', false));
  if (!ehGestorPC) return null;
  if (Date.now() - consolidadoCache.em < 10000) return consolidadoCache.dados;
  const c = await carregarConsolidadoAutomatico().catch(() => null);
  consolidadoCache = { em: Date.now(), dados: c ? aplicarVendas(c.sessoes) : null };
  return consolidadoCache.dados;
}

// Quanto já foi contado e vendido deste item. fonte 'consolidado' = todos os computadores.
async function situacaoDoItem(chave) {
  const todos = ehDesconhecido(chave) ? null : await consolidadoParaAviso();
  if (todos) return { contado: todos.contado.get(chave) || 0, vendido: todos.vendido.get(chave) || 0, fonte: 'consolidado' };
  const registros = await vendasDaChave(chave);
  return { contado: await contadoLocal(chave), vendido: registros.reduce((a, r) => a + r.qtd, 0), fonte: 'local' };
}

async function avisosDaVenda(ident, qtd, cupom) {
  const avisos = [];
  if (ident.desconhecido) avisos.push(`O código ${ident.ean} não está na lista de produtos. A venda fica registrada como "desconhecido" e aparece no consolidado.`);
  if (ident.codigoRepetido) avisos.push('Este código de barras está repetido no cadastro: confira se é o produto certo.');
  const st = await situacaoDoItem(ident.chave);
  const onde = st.fonte === 'local' ? ' neste computador' : '';
  if (!ident.desconhecido) {
    if (!(st.contado > 0)) avisos.push(`Ainda não há contagem deste item${onde}. A venda fica registrada e será descontada quando houver.`);
    else if (st.vendido + qtd > st.contado) avisos.push(`A quantidade vendida (${fmt(st.vendido + qtd)} no total) é maior que a contada${onde} (${fmt(st.contado)}). O Final fica em 0 e o item vai para a lista de conferência.`);
  }
  if (cupom) {
    const mesmos = vendasAtivas(await vendasDaChave(ident.chave)).filter((r) => r.cupom === cupom);
    if (mesmos.length) avisos.push(`Este cupom já foi lançado para este produto (${fmt(mesmos.reduce((a, r) => a + r.qtd, 0))} un.). Registrar de novo?`);
  }
  return avisos;
}

function cancelarVendaPendente({ silencioso = false } = {}) {
  if (!vendaPendente) return;
  vendaPendente = null;
  $('avisoVenda').classList.add('hidden');
  if (!silencioso) { toast('Venda NÃO registrada.', ''); elInputLeitura.focus(); }
}

async function gravarVenda({ ident, qtd, cupom }) {
  const registro = await registrarVenda(sessaoAtual.id, ident, { qtd, cupom, ...metaAtual() });
  vendasSessao.push(registro);
  tocarVenda();
  $('vendaStatus').textContent = 'Venda registrada';
  $('painelVenda').classList.add('lido-ok');
  $('vendaDescricao').textContent = ident.desconhecido ? 'Código que não está na lista' : (ident.descricao || '(sem descrição)');
  $('vendaSku').textContent = ident.desconhecido ? `Desconhecido: ${ident.ean}` : `SKU: ${ident.sku}${cupom ? ` · cupom ${cupom}` : ''}`;
  $('vendaQtd').textContent = `−${fmt(qtd)}`;
  $('vendaContado').textContent = '';
  elQtdVenda.value = '1';
  desenharVendas();
  if (ident.viaVariacao) toast('Produto achado pela variação do zero à esquerda do código.', 'aviso');
  // "contado até agora" depois: não atrasa o próximo bip
  situacaoDoItem(ident.chave).then((st) => {
    const texto = `contado até agora${st.fonte === 'local' ? ' neste computador' : ''}: ${fmt(st.contado)}`;
    registro.contadoTexto = texto;
    if (vendasSessao[vendasSessao.length - 1] === registro) $('vendaContado').textContent = texto;
    const li = $('listaVendasCorpo').querySelector(`[data-id="${registro.id}"] .venda-contado`);
    if (li) li.textContent = texto;
  }).catch(() => {});
}

async function processarVenda(valor) {
  const codigo = valor.trim();
  if (!codigo) {
    if (vendaPendente) { const p = vendaPendente; cancelarVendaPendente({ silencioso: true }); await gravarVenda(p); }
    return;
  }
  if (vendaPendente) { tocarAlerta(); toast('Primeiro confirme (Enter) ou cancele (Esc) o aviso acima.', 'aviso'); return; }
  try {
    const qtd = lerQuantidadeVenda(elQtdVenda.value);
    if (qtd === null) { tocarBip(false); toast('Quantidade inválida: digite um número maior que zero.', 'erro'); elQtdVenda.focus(); elQtdVenda.select(); return; }
    const cupom = limparCupom(elCupom.value);
    const ident = await identificarVenda(codigo);
    const avisos = await avisosDaVenda(ident, qtd, cupom);
    if (avisos.length) {
      vendaPendente = { ident, qtd, cupom };
      $('avisoVendaTexto').innerHTML = `<b>${nomeDaVenda({ chave: ident.chave, sku: ident.sku, descricao: ident.descricao }).replace(/[<>&]/g, '')} (−${fmt(qtd)})</b><br>${avisos.map((a) => a.replace(/[<>&]/g, '')).join('<br>')}`;
      $('avisoVenda').classList.remove('hidden');
      tocarAlerta();
      return;
    }
    await gravarVenda({ ident, qtd, cupom });
  } catch (e) {
    tocarBip(false);
    toast('Erro ao registrar a venda: ' + e.message, 'erro');
  }
}

async function executarDesfazerVenda() {
  if (vendaPendente) { cancelarVendaPendente(); return; }
  try {
    const desfeita = await desfazerUltimaVenda(sessaoAtual.id, metaAtual());
    if (!desfeita) { toast('Nenhuma venda para desfazer.', 'aviso'); return; }
    vendasSessao = vendasSessao.filter((v) => v.id !== desfeita.id);
    desenharVendas();
    $('vendaStatus').textContent = 'Venda desfeita';
    $('vendaDescricao').textContent = nomeDaVenda(desfeita);
    $('vendaQtd').textContent = `+${fmt(desfeita.qtd)}`;
    $('vendaContado').textContent = 'a quantidade voltou para a contagem';
    toast('Última venda desfeita.', '');
  } catch (e) {
    toast('Erro ao desfazer a venda: ' + e.message, 'erro');
  }
}

$('btnVendaMesmoAssim').addEventListener('click', async () => {
  const p = vendaPendente;
  if (!p) return;
  cancelarVendaPendente({ silencioso: true });
  await gravarVenda(p);
  elInputLeitura.focus();
});
$('btnVendaCancelar').addEventListener('click', () => cancelarVendaPendente());
[elCupom, elQtdVenda].forEach((campo) => campo.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter') { ev.preventDefault(); elInputLeitura.focus(); }
}));

// ---------------- Marcar um item da lista: ajustar, excluir ou corrigir (sem bipar de novo) ----------------

const nomeDoItem = (chave, item) => (String(chave).startsWith('DESCONHECIDO:')
  ? (produtoReconhecido(chave) ? textoDaLinha(chave, item) : `Desconhecido: ${chave.replace('DESCONHECIDO:', '')}`)
  : (item.descricao || `SKU ${item.sku}`));
const textoUnidades = (n) => `${fmt(n)} ${Number(n) === 1 ? 'unidade' : 'unidades'}`;

function desenharMarcado(item) {
  if (!chaveMarcada || !item || item.qtd <= 0) return;
  const bruto = String(chaveMarcada).startsWith('DESCONHECIDO:');
  const reconhecido = bruto ? produtoReconhecido(chaveMarcada) : null;
  $('marcadoNome').textContent = nomeDoItem(chaveMarcada, item);
  $('marcadoQtd').textContent = `${textoUnidades(item.qtd)} nesta contagem`;
  $('marcadoAvisoDesc').classList.toggle('hidden', !(bruto && !reconhecido));
  $('btnMarcadoGerente').classList.toggle('hidden', !(bruto && !reconhecido) || aguardandoLista());
}

function marcarLinhaNaTela(chave) {
  elementosListaItens.forEach((e) => e.linha.classList.remove('marcado'));
  const e = chave ? elementosListaItens.get(chave) : null;
  if (e) e.linha.classList.add('marcado');
}

async function marcarItem(chaveTocada) {
  if (modoVenda || !sessaoAtual) return; // no modo venda, tocar na linha não faz nada
  // A linha devolve a chave em texto; em base antiga ela está gravada como número. Compara como
  // texto e segue com a chave original, para o ajuste cair no mesmo item sem mudar o que está gravado.
  const item = (await obterItensSessao(sessaoAtual.id)).find((i) => String(i.chave) === String(chaveTocada) && i.qtd > 0);
  if (!item) { toast('Esse item não está mais na contagem.', 'aviso'); return; }
  if (item.chave === null || item.chave === undefined) { toast('Este item está sem SKU: não dá para ajustar nem excluir pela lista.', 'aviso'); return; }
  const chave = item.chave;
  chaveMarcada = chave;
  marcarLinhaNaTela(chave);
  $('painelMarcado').classList.remove('hidden');
  desenharMarcado(item);
  $('painelMarcado').scrollIntoView({ block: 'nearest' });
}

function fecharMarcado() {
  chaveMarcada = null;
  marcarLinhaNaTela(null);
  $('painelMarcado').classList.add('hidden');
  elInputLeitura.focus(); // o leitor volta a bipar normalmente
}

elListaItens.addEventListener('click', (ev) => {
  const linha = ev.target.closest('.item-lista-linha');
  if (linha && linha.dataset.chave) marcarItem(linha.dataset.chave);
});
$('btnMarcadoVoltar').addEventListener('click', fecharMarcado);
$('btnMarcadoAjustar').addEventListener('click', async () => {
  if (!chaveMarcada) return;
  const chave = chaveMarcada;
  await ajustarQuantidade(chave);
  const item = (await obterItensSessao(sessaoAtual.id)).find((i) => i.chave === chave && i.qtd > 0);
  if (!item) fecharMarcado(); else { desenharMarcado(item); elInputLeitura.focus(); }
});
$('btnMarcadoGerente').addEventListener('click', async () => {
  if (!chaveMarcada) return;
  await corrigirCodigoGerente({ codigo: codigoDoDesconhecido(chaveMarcada) });
  if (chaveMarcada) { const item = (await obterItensSessao(sessaoAtual.id)).find((i) => i.chave === chaveMarcada && i.qtd > 0); if (item) desenharMarcado(item); }
  elInputLeitura.focus();
});
$('btnGerenteCorrigir').addEventListener('click', async () => {
  if (!itemAtualChave || !String(itemAtualChave).startsWith('DESCONHECIDO:')) return;
  await corrigirCodigoGerente({ codigo: codigoDoDesconhecido(itemAtualChave) });
  elInputLeitura.focus();
});

$('btnMarcadoExcluir').addEventListener('click', async () => {
  if (!chaveMarcada) return;
  const chave = chaveMarcada;
  const item = (await obterItensSessao(sessaoAtual.id)).find((i) => i.chave === chave && i.qtd > 0);
  if (!item) { fecharMarcado(); return; }
  const nome = nomeDoItem(chave, item).replace(/[<>&]/g, '');
  const r = produtoReconhecido(chave);
  const ok = await abrirModal(`
    <h3>Excluir ${nome} (${textoUnidades(item.qtd)}) desta contagem?</h3>
    ${r ? `<div class="aviso-base atencao">Estes bips <b>JÁ contam</b> no produto ${String(r.descricao || r.sku).replace(/[<>&]/g, '')}. Só exclua se as mesmas unidades foram bipadas de novo.</div>` : ''}
    <div class="row"><button data-acao="nao" class="ghost">Cancelar</button><button data-acao="sim" class="danger">${r ? 'Excluir mesmo assim' : 'Excluir'}</button></div>
  `, {
    onAbrir(overlay, fechar) {
      overlay.querySelector('[data-acao="sim"]').addEventListener('click', () => fechar(true));
      overlay.querySelector('[data-acao="nao"]').addEventListener('click', () => fechar(false));
      overlay.querySelector('[data-acao="nao"]').focus();
    },
  });
  if (!ok) { elInputLeitura.focus(); return; }
  await aplicarAjuste(chave, 0, 'substituir'); // fica no registro como ajuste manual
  toast(`${nome} excluído desta contagem.`, '');
  fecharMarcado();
});

// "Procurar na lista": procura em TODOS os itens da sessão (não só nos que aparecem na tela).
const elProcura = $('inputProcurarLista');
const elResultadosProcura = $('resultadosProcura');
let temporizadorProcura = null;
async function procurarNaLista() {
  const termo = chaveTexto(elProcura.value);
  if (!termo || !sessaoAtual) { elResultadosProcura.classList.add('hidden'); elResultadosProcura.innerHTML = ''; return; }
  const itens = (await obterItensSessao(sessaoAtual.id)).filter((i) => i.qtd > 0);
  const achados = itens.filter((i) => {
    const r = produtoReconhecido(i.chave);
    return [i.chave, i.sku, i.ean, i.descricao, r && r.descricao, r && r.sku].some((t) => t && chaveTexto(t).includes(termo));
  }).slice(0, 20);
  elResultadosProcura.classList.remove('hidden');
  elResultadosProcura.innerHTML = achados.length
    ? achados.map((i) => `<li class="item-lista-linha achado" data-achado="${String(i.chave).replace(/"/g, '&quot;')}" tabindex="0"><span class="item-lista-qtd">${fmt(i.qtd)}x</span><span class="item-lista-desc">${String(nomeDoItem(i.chave, i)).replace(/[<>&]/g, '')}</span></li>`).join('')
    : '<li class="vazio-msg">Nada encontrado na contagem.</li>';
}
elProcura.addEventListener('input', () => { clearTimeout(temporizadorProcura); temporizadorProcura = setTimeout(procurarNaLista, 150); });
elResultadosProcura.addEventListener('click', async (ev) => {
  const li = ev.target.closest('[data-achado]');
  if (!li) return;
  elProcura.value = '';
  elResultadosProcura.classList.add('hidden');
  await marcarItem(li.dataset.achado);
  elInputLeitura.focus();
});
elProcura.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') { elProcura.value = ''; procurarNaLista(); elInputLeitura.focus(); }
});
elProcura.addEventListener('blur', () => setTimeout(() => { if (document.activeElement === document.body && !document.querySelector('.modal-overlay') && !views.contagem.classList.contains('hidden')) focarLeituraSemRolar(); }, 250));

// ---------------- Atalhos globais F2 / F8 / F9 / F12 ----------------

window.addEventListener('keydown', (ev) => {
  if (views.contagem.classList.contains('hidden')) return;
  if (ev.key === 'F2') { ev.preventDefault(); abrirModalQtdManual(); }
  else if (ev.key === 'F8') { ev.preventDefault(); definirModoVenda(!modoVenda); }
  else if (ev.key === 'F9') { ev.preventDefault(); marcarPausa(); }
  else if (ev.key === 'F12') { ev.preventDefault(); irParaChecagem(); }
}, true);
document.addEventListener('keydown', (ev) => {
  if (views.contagem.classList.contains('hidden')) return;
  if (ev.key === 'Escape' && vendaPendente) { ev.preventDefault(); cancelarVendaPendente(); }
  else if (ev.key === 'Escape' && chaveMarcada && !document.querySelector('.modal-overlay')) { ev.preventDefault(); fecharMarcado(); }
});

// ---------------- Inicialização ----------------

// Link da loja (coleta.html#loja=CODIGO): liga este computador sozinho e já deixa contar.
function mostrarAvisoLoja({ tipo, texto, repetir }) {
  const el = document.getElementById('avisoLoja');
  el.className = `aviso-base ${tipo === 'ok' || tipo === 'ja' ? 'ok' : tipo === 'erro' ? 'erro' : 'atencao'}`;
  el.textContent = texto;
  if (repetir) {
    const b = document.createElement('button');
    b.className = 'primary';
    b.style.marginTop = '0.6em';
    b.textContent = 'Tentar de novo';
    b.addEventListener('click', repetir);
    el.appendChild(document.createElement('br'));
    el.appendChild(b);
  }
}

// Setor e operador: lembra o último usado e já deixa preenchido.
async function preencherUltimos() {
  const ultimo = await getConfig('ultimaContagem', null);
  if (!ultimo) return;
  const op = document.getElementById('inputOperador');
  if (!op.value && ultimo.operador) op.value = ultimo.operador;
  const sel = document.getElementById('selectSetor');
  if (ultimo.setor && [...sel.options].some((o) => o.value === ultimo.setor)) sel.value = ultimo.setor;
}

(async () => {
  const codigoLoja = codigoDoLink();
  if (codigoLoja) ligarPeloLink(codigoLoja, mostrarAvisoLoja).catch((e) => mostrarAvisoLoja({ tipo: 'erro', texto: e.message }));
  avisarSobreBase();
  await popularSetores();
  await popularOperadores();
  await preencherUltimos();
  await popularSessoesAbertas();

  const params = new URLSearchParams(location.search);
  const sessaoParam = params.get('sessao');
  if (sessaoParam) {
    await entrarNaSessao(sessaoParam);
  } else {
    mostrarView('sessao');
  }
})();
