// Dashboard do Estoque — Área do Gerente (protegida por senha). Só aqui e no Consolidador
// aparecem valores em R$.
import './swRegistro.js';
import { obterProdutosComCorrecoes } from './db.js';
import { montarGateSenha } from './authGate.js';
import { analisar, prioridades, textoResumo, formatarQtd, formatarPct, textoSetores, avisosContagem } from './analise.js';
import { carregarSessoesDoDispositivo, carregarConsolidadoAutomatico, obterConsolidacao, precificar } from './fontes.js';
import { obterStatusBase, htmlStatusBase } from './statusBase.js';
import { formatarMoeda, formatarDataHora, baixarArquivo, carimboArquivo, escapar as esc } from './util.js';
import { toast } from './ui.js';
import { mostrarAvisoValores } from './avisoValores.js';
import { mostrarBlocoVendas } from './listaVendas.js';

const MAX_PRIORIDADE_TELA = 500;
const MAX_PRIORIDADE_IMPRESSAO = 50;

const $ = (id) => document.getElementById(id);
const selo = (l) => (l.codigoRepetido ? ' <span class="selo-repetido">código repetido</span>' : '');

let produtos = [];
let sessoesDispositivo = [];
let consolidacao = null;
let automatico = null; // consolidado da nuvem (todos os computadores)
let liberado = false;
const desmarcadas = new Set(); // sessões deste computador que o gerente tirou da conta
let resultado = null;
let contexto = { sessoes: 0, fonte: '' };

montarGateSenha({
  onLiberado: async () => {
    $('view-dashboard').classList.remove('hidden');
    await carregar();
    $('selectFonte').value = automatico ? 'automatico' : consolidacao ? 'consolidado' : 'dispositivo';
    await renderizar();
    liberado = true;
  },
});

// Tempo real: chegou contagem nova de qualquer computador, os números se atualizam sozinhos.
let atualizacao = null;
function atualizarSozinho() {
  if (!liberado) return;
  clearTimeout(atualizacao);
  atualizacao = setTimeout(async () => {
    const primeiraVez = !automatico;
    await carregar();
    if (primeiraVez && automatico) $('selectFonte').value = 'automatico';
    await renderizar();
  }, 700);
}
window.addEventListener('bip:consolidado', atualizarSozinho);
window.addEventListener('bip:mudou', atualizarSozinho);
window.addEventListener('bip:base-importada', atualizarSozinho);
window.addEventListener('bip:correcoes', atualizarSozinho);
document.addEventListener('visibilitychange', () => { if (!document.hidden) atualizarSozinho(); }); // correção feita em outra aba

async function carregar() {
  [produtos, sessoesDispositivo, consolidacao, automatico] = await Promise.all([
    obterProdutosComCorrecoes(), carregarSessoesDoDispositivo(), obterConsolidacao(), carregarConsolidadoAutomatico(),
  ]);
  $('selectFonte').querySelector('[value="automatico"]').disabled = !automatico;
}

function sessoesDaFonte() {
  const fonte = $('selectFonte').value;
  if (fonte === 'consolidado') return consolidacao ? consolidacao.sessoes : [];
  if (fonte === 'automatico') return automatico ? automatico.sessoes : [];
  return sessoesDispositivo;
}
const sessoesSelecionadas = () => ($('selectFonte').value === 'consolidado'
  ? sessoesDaFonte()
  : sessoesDaFonte().filter((s) => !desmarcadas.has(s.id)));

function renderizarFonte() {
  const zip = $('selectFonte').value === 'consolidado';
  const nuvem = $('selectFonte').value === 'automatico';
  $('listaSessoes').classList.toggle('hidden', zip);
  $('infoConsolidado').classList.toggle('hidden', !zip && !nuvem);

  if (nuvem) {
    $('infoConsolidado').innerHTML = `<b>${esc(automatico.balanco.nome)}</b> · ${automatico.sessoes.length} sessão(ões) de todos os computadores · última atualização da nuvem: ${formatarDataHora(automatico.atualizadoEm)}.`;
  }
  if (zip) {
    $('infoConsolidado').innerHTML = consolidacao
      ? `${consolidacao.sessoes.length} sessão(ões) importadas em ${formatarDataHora(consolidacao.em)}. Para trocar, selecione os arquivos de novo no <a href="consolidador.html">Consolidador</a>.`
      : 'Nada importado ainda. Selecione os arquivos .zip no <a href="consolidador.html">Consolidador</a> e volte aqui.';
    return;
  }
  $('listaSessoes').innerHTML = sessoesDaFonte().map((s) => `
    <label class="opcao">
      <input type="checkbox" data-sessao="${esc(s.id)}" ${desmarcadas.has(s.id) ? '' : 'checked'}>
      <span><span class="pill ${esc(s.status)}">${esc(s.status)}</span> <b>${esc(s.setor)}</b> — ${esc(s.operador)} · ${esc(s.dispositivo || '')} · ${formatarDataHora(s.inicio)}</span>
    </label>`).join('') || '<p class="vazio-msg">Nenhuma sessão neste computador. Faça uma contagem ou importe os .zip no Consolidador.</p>';
  $('listaSessoes').querySelectorAll('[data-sessao]').forEach((el) => {
    el.addEventListener('change', () => {
      if (el.checked) desmarcadas.delete(el.dataset.sessao); else desmarcadas.add(el.dataset.sessao);
      renderizar();
    });
  });
}

const tabela = (id, linhas, colunas, vazio = 'Nada para mostrar nesta contagem.') => {
  $(id).innerHTML = linhas.join('') || `<tr><td colspan="${colunas}" style="color:var(--text-dim)">${vazio}</td></tr>`;
};

const linhaValor = (l, classe = '') =>
  `<tr class="${classe}"><td>${esc(l.nome)}</td><td>${formatarQtd(l.unidades)}</td><td>${formatarMoeda(l.custo)}</td><td>${formatarMoeda(l.venda)}</td><td>${formatarMoeda(l.margem)}</td></tr>`;

const blocoNumeros = (pares) =>
  `<div class="numeros">${pares.map(([rotulo, valor]) => `<div><div class="rotulo">${rotulo}</div><div class="valor">${valor}</div></div>`).join('')}</div>`;

async function renderizar() {
  renderizarFonte();
  const fonte = $('selectFonte').value;
  const sessoes = sessoesSelecionadas();
  const nomes = { automatico: 'consolidado automático de todos os computadores', consolidado: 'arquivos .zip importados no Consolidador', dispositivo: 'sessões deste computador' };
  contexto = { sessoes: sessoes.length, fonte: nomes[fonte] };
  const desconhecidos = fonte === 'consolidado' ? (consolidacao ? consolidacao.desconhecidos : []) : sessoes.flatMap((s) => s.desconhecidos || []);
  const estoqueManual = fonte === 'consolidado' && consolidacao ? consolidacao.estoqueManual : fonte === 'automatico' && automatico ? automatico.estoqueManual : null;

  resultado = analisar({
    sessoes: precificar(sessoes, produtos),
    produtos,
    desconhecidos,
    estoqueManual,
  });
  const r = resultado;

  const temAlgo = r.totais.skus > 0 || r.desconhecidos.distintos > 0;
  $('conteudo').classList.toggle('hidden', !temAlgo);
  $('vazio').classList.toggle('hidden', temAlgo);
  $('cabecalhoImpressao').textContent = `Gerado em ${new Date().toLocaleString('pt-BR')} · ${sessoes.length} sessão(ões) · fonte: ${contexto.fonte}${r.parcial ? ' · VALORES PARCIAIS' : ''}`;

  const status = await obterStatusBase();
  let avisos = status.tipo === 'sem-base'
    ? '<div class="aviso-base erro">BASE NÃO IMPORTADA neste computador.<small>Sem a base não há descrição, grupo, cobertura nem referência do Onepet. Importe em Configurações.</small></div>'
    : htmlStatusBase(status, { somenteProblemas: true });
  if (r.parcial) avisos += '<div class="aviso-base atencao">Valores PARCIAIS: há sessão ainda em andamento na soma.</div>';
  const estranhos = avisosContagem(sessoes, produtos);
  if (fonte === 'automatico' && automatico.zipDeOutroBalanco) estranhos.push(`${automatico.zipDeOutroBalanco} arquivo(s) .zip de um balanço anterior ficaram de fora.`);
  if (estranhos.length) avisos += `<div class="aviso-base atencao">Vale conferir:<small>${estranhos.map(esc).join('<br>')}</small></div>`;
  $('avisos').innerHTML = `${avisos}<div id="blocoVendasTopo"></div><div id="avisoValoresTopo"></div>`;
  if (!temAlgo) return;
  mostrarBlocoVendas([$('blocoVendasTopo')], r);
  await mostrarAvisoValores([$('avisoValoresTopo'), $('avisoValoresPrioridade')], r, produtos);

  $('seloParcial').classList.toggle('hidden', !r.parcial);
  $('vCusto').textContent = formatarMoeda(r.totais.custo);
  $('vVenda').textContent = formatarMoeda(r.totais.venda);
  $('vMargem').textContent = formatarMoeda(r.totais.margem);
  $('vMargemPct').textContent = formatarPct(r.totais.margemPct);

  const c = r.cobertura;
  $('blocoCobertura').innerHTML = c.skusBase
    ? blocoNumeros([
      ['SKUs contados', `${formatarQtd(c.skusContados)} de ${formatarQtd(c.skusBase)} (${formatarPct(c.pctSkus)})`],
      ['SKUs que faltam', formatarQtd(c.faltam)],
      ['Valor de custo da base já contado', formatarPct(c.pctValor)],
      ['Falta contar (valor no Onepet)', formatarMoeda(c.valorFalta)],
    ]) + `<p class="nota">Dos que faltam, ${formatarQtd(c.faltamComEstoque)} têm estoque no Onepet. Valor da base: ${formatarMoeda(c.valorBase)} (estoque negativo conta como zero).${c.skusFora ? ` ${c.skusFora} SKU(s) contados não estão na base deste computador.` : ''}</p>`
    : '<p class="nota">Base de produtos não importada neste computador.</p>';

  const o = r.onepet;
  $('blocoOnepet').innerHTML = o.disponivel
    ? blocoNumeros([
      ['Estoque segundo o Onepet', formatarMoeda(o.valorSistema)],
      ['Estoque contado', formatarMoeda(o.valorContado)],
      ['Sobras (itens contados)', `+${formatarMoeda(o.sobras)}`],
      ['Faltas (itens contados)', formatarMoeda(o.faltas)],
      ['Ainda não contados', formatarMoeda(o.naoContados)],
      ['Saldo líquido (contado − Onepet)', `${o.saldo > 0 ? '+' : ''}${formatarMoeda(o.saldo)}`],
    ]) + `<p class="nota">Saldo líquido = sobras + faltas + ainda não contados. Enquanto o balanço não termina, "ainda não contados" é só o que falta passar no leitor.${o.negativos ? ` ${o.negativos} produto(s) estão com estoque negativo no Onepet (${formatarMoeda(o.valorNegativos)}).` : ''}</p>`
    : '<p class="nota">Sem a coluna Estoque do Onepet neste computador — importe o relatório nativo em Configurações.</p>';

  const total = { nome: 'TOTAL', unidades: r.totais.unidades, custo: r.totais.custo, venda: r.totais.venda, margem: r.totais.margem };
  tabela('tSetor', r.porSetor.length ? [...r.porSetor.map((l) => linhaValor(l)), linhaValor(total, 'linha-total')] : [], 5);
  tabela('tGrupo', r.porGrupo.map((l) => linhaValor(l)), 5);
  tabela('tSubGrupo', r.porSubGrupo.map((l) => linhaValor(l)), 5);
  tabela('tTop', r.top20.map((l, i) => `<tr><td>${i + 1}</td><td>${esc(l.sku)}</td><td>${esc(l.descricao)}</td><td>${formatarQtd(l.qtd)}</td><td>${formatarMoeda(l.custoUnit)}</td><td>${formatarMoeda(l.custoTotal)}</td></tr>`), 6);

  renderizarPrioridade();

  const semPreco = [...new Map([...r.semCusto, ...r.semVenda].map((l) => [l.sku, l])).values()];
  tabela('tSemPreco', semPreco.map((l) => `<tr><td>${esc(l.sku)}</td><td>${esc(l.descricao)}</td><td>${formatarQtd(l.qtd)}</td><td>${[l.semCusto ? 'custo' : '', l.semVenda ? 'preço de venda' : ''].filter(Boolean).join(' e ')}</td></tr>`), 4, 'Todos os itens contados têm custo e preço de venda.');

  $('resumoDesconhecidos').textContent = `${r.desconhecidos.distintos} código(s) diferentes, ${formatarQtd(r.desconhecidos.unidades)} unidade(s). Ficam fora do valor.`;
  tabela('tDesconhecidos', r.desconhecidos.lista.map((d) => `<tr><td>${esc(d.ean)}</td><td>${formatarQtd(d.qtd)}</td></tr>`), 2, 'Nenhum desconhecido.');

  $('cardRepetidos').classList.toggle('hidden', !r.codigoRepetido.length);
  tabela('tRepetidos', r.codigoRepetido.map((l) => `<tr><td>${esc(l.sku)}</td><td>${esc(l.descricao)}</td><td>${formatarQtd(l.qtd)}</td></tr>`), 3);

  $('textoResumo').value = textoResumo(r, contexto);

  $('notaLancar').textContent = `${r.listaOnepet.length} SKU(s), quantidade final somando todos os setores.${r.parcial ? ' ATENÇÃO: a contagem ainda não terminou — não lance estes números no Onepet.' : ''}`;
  tabela('tLancar', r.listaOnepet.map((l) => `<tr><td>${esc(l.sku)}</td><td><b>${formatarQtd(l.qtd)}</b></td><td>${esc(l.descricao)}${selo(l)}</td></tr>`), 3);
}

function renderizarPrioridade() {
  if (!resultado.onepet.disponivel) {
    tabela('tPrioridade', [], 7, 'Sem referência de estoque do Onepet neste computador.');
    $('notaPrioridade').textContent = '';
    return;
  }
  const linhas = prioridades(resultado, { incluirNaoContados: $('checkNaoContados').checked });
  tabela('tPrioridade', linhas.slice(0, MAX_PRIORIDADE_TELA).map((l, i) => `<tr class="${i >= MAX_PRIORIDADE_IMPRESSAO ? 'nao-imprimir' : ''}"><td>${esc(l.sku)}</td><td>${esc(l.descricao)}${selo(l)}</td><td>${formatarQtd(l.qtdContada)}</td><td>${formatarQtd(l.qtdSistema)}</td><td>${l.diffQtd > 0 ? '+' : ''}${formatarQtd(l.diffQtd)}</td><td><b>${formatarMoeda(l.diffValor)}</b></td><td>${esc(l.setores)}</td></tr>`), 7, 'Os itens contados batem com o Onepet.');
  $('notaPrioridade').textContent = linhas.length > MAX_PRIORIDADE_IMPRESSAO
    ? `${linhas.length} itens no total. A impressão/PDF leva os ${MAX_PRIORIDADE_IMPRESSAO} de maior impacto; o CSV leva todos.`
    : '';
}

// ---------- CSV para Excel em português: separador ";" e vírgula decimal ----------
const campo = (v) => {
  const s = typeof v === 'number' ? String(Math.round(v * 1000) / 1000).replace('.', ',') : String(v ?? '');
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const paraCSV = (linhas) => linhas.map((l) => l.map(campo).join(';')).join('\r\n') + '\r\n';
const reais = (n) => Math.round(n * 100) / 100;

function csvDashboard() {
  const r = resultado;
  const l = [
    ['Dashboard do Estoque', "Pet's Go"],
    ['Gerado em', new Date().toLocaleString('pt-BR')],
    ['Fonte', contexto.fonte],
    ['Situação', r.parcial ? 'PARCIAL (sessão em andamento)' : 'Sessões finalizadas'],
    [],
    ['TOTAIS'],
    ['Valor a custo', reais(r.totais.custo)],
    ['Valor a venda', reais(r.totais.venda)],
    ['Margem potencial (R$)', reais(r.totais.margem)],
    ['Margem potencial (%)', reais(r.totais.margemPct)],
    ['SKUs contados', r.totais.skus],
    ['Unidades contadas', r.totais.unidades],
    [],
    ['COBERTURA'],
    ['SKUs na base', r.cobertura.skusBase],
    ['SKUs contados', r.cobertura.skusContados],
    ['SKUs que faltam', r.cobertura.faltam],
    ['% dos SKUs', reais(r.cobertura.pctSkus)],
    ['% do valor de custo da base', reais(r.cobertura.pctValor)],
  ];
  if (r.onepet.disponivel) {
    l.push([], ['REFERÊNCIA ONEPET (custo)'],
      ['Segundo o Onepet', reais(r.onepet.valorSistema)],
      ['Contado', reais(r.onepet.valorContado)],
      ['Sobras (itens contados)', reais(r.onepet.sobras)],
      ['Faltas (itens contados)', reais(r.onepet.faltas)],
      ['Ainda não contados', reais(r.onepet.naoContados)],
      ['Saldo líquido', reais(r.onepet.saldo)]);
  }
  const bloco = (titulo, dados) => {
    l.push([], [titulo], ['Nome', 'Unidades', 'A custo', 'A venda', 'Margem']);
    dados.forEach((d) => l.push([d.nome, d.unidades, reais(d.custo), reais(d.venda), reais(d.margem)]));
  };
  bloco('POR SETOR', [...r.porSetor, { nome: 'TOTAL', unidades: r.totais.unidades, custo: r.totais.custo, venda: r.totais.venda, margem: r.totais.margem }]);
  bloco('POR GRUPO LINHA', r.porGrupo);
  bloco('POR SUB GRUPO', r.porSubGrupo);

  l.push([], ['TOP 20 POR VALOR A CUSTO'], ['SKU', 'Descrição', 'Qtd', 'Custo unit', 'A custo']);
  r.top20.forEach((d) => l.push([d.sku, d.descricao, d.qtd, reais(d.custoUnit), reais(d.custoTotal)]));

  l.push([], ['PRIORIDADE DE AJUSTE'], ['SKU', 'Descrição', 'Contado', 'Onepet', 'Diferença un', 'Diferença R$', 'Setor']);
  prioridades(r, { incluirNaoContados: $('checkNaoContados').checked })
    .forEach((d) => l.push([d.sku, d.descricao, d.qtdContada, d.qtdSistema, d.diffQtd, reais(d.diffValor), d.setores]));

  if (r.vendas.vendas.length) {
    l.push([], ['VENDAS DURANTE O BALANÇO (Final = Contado − Vendido)'], ['SKU', 'Descrição', 'Contado', 'Vendido', 'Final', 'Cupons']);
    r.vendas.vendas.forEach((d) => l.push([d.sku, d.nome, d.contado, d.vendido, d.final, d.cupons.join(' / ')]));
    l.push([], ['VENDAS MAIORES QUE A CONTAGEM'], ['SKU', 'Descrição', 'Contado', 'Vendido', 'Diferença']);
    r.vendas.maiores.forEach((d) => l.push([d.sku, d.nome, d.contado, d.vendido, d.diferenca]));
  }
  l.push([], ['CONTADOS SEM CUSTO'], ['SKU', 'Descrição', 'Qtd']);
  r.semCusto.forEach((d) => l.push([d.sku, d.descricao, d.qtd]));
  l.push([], ['CONTADOS SEM PREÇO DE VENDA'], ['SKU', 'Descrição', 'Qtd']);
  r.semVenda.forEach((d) => l.push([d.sku, d.descricao, d.qtd]));
  l.push([], ['CÓDIGO REPETIDO NO CADASTRO'], ['SKU', 'Descrição', 'Qtd']);
  r.codigoRepetido.forEach((d) => l.push([d.sku, d.descricao, d.qtd]));
  l.push([], ['DESCONHECIDOS (fora do valor)'], ['EAN', 'Qtd']);
  r.desconhecidos.lista.forEach((d) => l.push([d.ean, d.qtd]));

  l.push([], ['TODOS OS SKUS CONTADOS'], ['SKU', 'Descrição', 'Qtd', 'A custo', 'A venda', 'Setor']);
  [...r.porSku.values()].sort((a, b) => b.custoTotal - a.custoTotal)
    .forEach((d) => l.push([d.sku, d.descricao, d.qtd, reais(d.custoTotal), reais(d.vendaTotal), textoSetores(d.setores)]));
  return paraCSV(l);
}

$('selectFonte').addEventListener('change', () => renderizar());
$('checkNaoContados').addEventListener('change', () => renderizarPrioridade());
$('btnAtualizar').addEventListener('click', async () => { await carregar(); await renderizar(); toast('Números atualizados.', ''); });
$('btnImprimir').addEventListener('click', () => window.print());
$('btnExportarCSV').addEventListener('click', () => {
  if (!resultado || !(resultado.totais.skus || resultado.desconhecidos.distintos)) { toast('Nada para exportar.', 'aviso'); return; }
  baixarArquivo(`DASHBOARD_ESTOQUE_${resultado.parcial ? 'PARCIAL_' : ''}${carimboArquivo()}.csv`, csvDashboard());
});
$('btnExportarOnepet').addEventListener('click', () => {
  if (!resultado || !resultado.listaOnepet.length) { toast('Nada para exportar.', 'aviso'); return; }
  const csv = paraCSV([['sku', 'quantidade', 'descricao', 'observacao'], ...resultado.listaOnepet.map((d) => [d.sku, d.qtd, d.descricao, d.codigoRepetido ? 'codigo repetido - revisar' : ''])]);
  baixarArquivo(`LANCAR_NO_ONEPET_${resultado.parcial ? 'PARCIAL_' : ''}${carimboArquivo()}.csv`, csv);
});
$('btnCopiarResumo').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('textoResumo').value); toast('Texto copiado.', ''); }
  catch (e) { $('textoResumo').select(); toast('Selecionei o texto — use Ctrl+C.', 'aviso'); }
});
$('btnBaixarResumo').addEventListener('click', () => {
  baixarArquivo(`RESUMO_BALANCO_${carimboArquivo()}.txt`, $('textoResumo').value, 'text/plain;charset=utf-8');
});
