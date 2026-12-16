// Contas do balanço — funções puras, sem tela e sem banco. O Dashboard e o Consolidador usam
// exatamente estas, então os números são sempre os mesmos nos dois lugares.
//
// sessoes: [{ setor, status, itens: [{ sku, qtd, valorTotalCusto, valorTotalVenda }] }]
// produtos: linhas da base (uma por EAN; o mesmo SKU pode repetir)
// desconhecidos: [{ ean, qtd }]
// estoqueManual: Map sku -> qtd (arquivo que substitui a coluna Estoque), ou null
import { formatarMoeda } from './util.js';
import { chaveTexto } from './leitura.js';

export const formatarQtd = (n) => (Number(n) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 3 });
export const formatarPct = (n) => `${(Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

// Ordena sem diferenciar acento, maiúscula ou espaço duplo (e com números em ordem numérica).
const compararSku = (a, b) => chaveTexto(a).localeCompare(chaveTexto(b), 'pt-BR', { numeric: true });

export function mapaBase(produtos) {
  const base = new Map();
  produtos.forEach((p) => {
    if (base.has(p.sku)) return;
    base.set(p.sku, {
      sku: p.sku, descricao: p.descricao || '', grupoLinha: p.grupoLinha || '', subGrupo: p.subGrupo || '',
      custo: p.custo || 0, venda: p.venda || 0, estoque: p.estoque || 0, codigoRepetido: !!p.codigoRepetido,
    });
  });
  return base;
}

function acumular(mapa, nome, item) {
  const chave = chaveTexto(nome); // "Higiene " e "HIGIENE" são o mesmo grupo; mostra o primeiro nome visto
  const linha = mapa.get(chave) || { nome, unidades: 0, custo: 0, venda: 0, margem: 0 };
  linha.unidades += item.qtd;
  linha.custo += item.custo;
  linha.venda += item.venda;
  linha.margem += item.margem;
  mapa.set(chave, linha);
}

const porValor = (mapa) => [...mapa.values()].sort((a, b) => b.custo - a.custo || compararSku(a.nome, b.nome));

export function analisar({ sessoes, produtos = [], desconhecidos = [], estoqueManual = null }) {
  const base = mapaBase(produtos);
  const porSku = new Map();
  const porSetor = new Map();
  const porGrupo = new Map();
  const porSubGrupo = new Map();
  const totais = { unidades: 0, custo: 0, venda: 0, margem: 0, vendaComMargem: 0 };

  sessoes.forEach((s) => {
    s.itens.forEach((i) => {
      if (!i.sku || !i.qtd) return;
      const info = base.get(i.sku);
      const custo = i.valorTotalCusto || 0;
      const venda = i.valorTotalVenda || 0;
      // Margem só entra quando o item tem custo E venda — senão ela ficaria inflada.
      const temMargem = custo > 0 && venda > 0;
      const item = { qtd: i.qtd, custo, venda, margem: temMargem ? venda - custo : 0 };

      totais.unidades += item.qtd;
      totais.custo += custo;
      totais.venda += venda;
      totais.margem += item.margem;
      if (temMargem) totais.vendaComMargem += venda;

      acumular(porSetor, s.setor || 'Sem setor', item);
      const grupo = (info && info.grupoLinha) || 'Sem grupo';
      acumular(porGrupo, grupo, item);
      acumular(porSubGrupo, `${grupo} › ${(info && info.subGrupo) || 'Sem sub grupo'}`, item);

      const linha = porSku.get(i.sku) || {
        sku: i.sku, descricao: (info && info.descricao) || i.descricao || '', grupoLinha: (info && info.grupoLinha) || '',
        naBase: !!info, codigoRepetido: !!(info && info.codigoRepetido), qtd: 0, custoTotal: 0, vendaTotal: 0, setores: new Map(),
      };
      linha.qtd += i.qtd;
      linha.custoTotal += custo;
      linha.vendaTotal += venda;
      // origem visível de cada quantidade: setor e computador
      const origem = s.dispositivo ? `${s.setor} [${s.dispositivo}]` : s.setor;
      linha.setores.set(origem, (linha.setores.get(origem) || 0) + i.qtd);
      porSku.set(i.sku, linha);
    });
  });

  porSku.forEach((l) => {
    l.custoUnit = l.qtd ? l.custoTotal / l.qtd : 0;
    l.vendaUnit = l.qtd ? l.vendaTotal / l.qtd : 0;
    l.semCusto = !(l.custoTotal > 0);
    l.semVenda = !(l.vendaTotal > 0);
  });

  totais.skus = porSku.size;
  totais.margemPct = totais.vendaComMargem ? (totais.margem / totais.vendaComMargem) * 100 : 0;

  const contados = [...porSku.values()];
  const estoqueDe = (sku) => {
    if (estoqueManual) return estoqueManual.get(sku) ?? 0;
    const info = base.get(sku);
    return info ? info.estoque : 0;
  };
  const temReferenciaOnepet = !!estoqueManual || [...base.values()].some((p) => p.estoque !== 0);

  // Cobertura: quanto da base já passou pelo leitor. No valor, estoque negativo conta como zero.
  const cobertura = {
    skusBase: base.size, skusContados: 0, skusFora: 0, faltam: 0, faltamComEstoque: 0,
    valorBase: 0, valorContado: 0, valorFalta: 0,
  };
  base.forEach((p, sku) => {
    const valor = Math.max(estoqueDe(sku), 0) * p.custo;
    cobertura.valorBase += valor;
    if (porSku.has(sku)) {
      cobertura.skusContados++;
      cobertura.valorContado += valor;
    } else {
      cobertura.faltam++;
      if (estoqueDe(sku) > 0) cobertura.faltamComEstoque++;
      cobertura.valorFalta += valor;
    }
  });
  cobertura.skusFora = porSku.size - cobertura.skusContados;
  cobertura.pctSkus = cobertura.skusBase ? (cobertura.skusContados / cobertura.skusBase) * 100 : 0;
  cobertura.pctValor = cobertura.valorBase ? (cobertura.valorContado / cobertura.valorBase) * 100 : 0;

  // Comparação com o Onepet, a preço de custo. Nos itens contados usa o custo da própria
  // contagem; nos não contados, o custo da base. saldo = sobras + faltas + nãoContados.
  const comparacao = [];
  const universo = new Set([...base.keys(), ...porSku.keys(), ...(estoqueManual ? estoqueManual.keys() : [])]);
  const onepet = { disponivel: temReferenciaOnepet, valorSistema: 0, valorContado: totais.custo, sobras: 0, faltas: 0, naoContados: 0, negativos: 0, valorNegativos: 0 };
  universo.forEach((sku) => {
    const contado = porSku.get(sku);
    const info = base.get(sku);
    const qtdSistema = estoqueDe(sku);
    const qtdContada = contado ? contado.qtd : 0;
    const custoUnit = contado ? contado.custoUnit : info ? info.custo : 0;
    const valorSistema = qtdSistema * custoUnit;
    onepet.valorSistema += valorSistema;
    if (qtdSistema < 0) { onepet.negativos++; onepet.valorNegativos += valorSistema; }

    const diffQtd = qtdContada - qtdSistema;
    const diffValor = diffQtd * custoUnit;
    if (!contado) onepet.naoContados += diffValor;
    else if (diffValor > 0) onepet.sobras += diffValor;
    else onepet.faltas += diffValor;

    if (temReferenciaOnepet && Math.abs(diffQtd) > 1e-9) {
      comparacao.push({
        sku, contado: !!contado, codigoRepetido: !!(info && info.codigoRepetido), descricao: (contado && contado.descricao) || (info && info.descricao) || '',
        grupoLinha: (info && info.grupoLinha) || '', qtdContada, qtdSistema, diffQtd, custoUnit, diffValor,
        setores: contado ? textoSetores(contado.setores) : '—',
      });
    }
  });
  onepet.saldo = onepet.valorContado - onepet.valorSistema;
  comparacao.sort((a, b) => Math.abs(b.diffValor) - Math.abs(a.diffValor) || Math.abs(b.diffQtd) - Math.abs(a.diffQtd) || compararSku(a.sku, b.sku));

  const eans = new Map();
  desconhecidos.forEach((d) => eans.set(d.ean, (eans.get(d.ean) || 0) + d.qtd));
  const listaDesconhecidos = [...eans.entries()].filter(([, qtd]) => qtd).map(([ean, qtd]) => ({ ean, qtd })).sort((a, b) => b.qtd - a.qtd || compararSku(a.ean, b.ean));

  return {
    totais,
    porSku,
    porSetor: porValor(porSetor),
    porGrupo: porValor(porGrupo),
    porSubGrupo: porValor(porSubGrupo),
    top20: contados.filter((l) => l.custoTotal > 0).sort((a, b) => b.custoTotal - a.custoTotal || compararSku(a.sku, b.sku)).slice(0, 20),
    cobertura,
    onepet,
    comparacao,
    semCusto: contados.filter((l) => l.semCusto).sort((a, b) => compararSku(a.sku, b.sku)),
    semVenda: contados.filter((l) => l.semVenda).sort((a, b) => compararSku(a.sku, b.sku)),
    codigoRepetido: contados.filter((l) => l.codigoRepetido).sort((a, b) => compararSku(a.sku, b.sku)),
    desconhecidos: { lista: listaDesconhecidos, distintos: listaDesconhecidos.length, unidades: listaDesconhecidos.reduce((a, d) => a + d.qtd, 0) },
    listaOnepet: contados.slice().sort((a, b) => compararSku(a.sku, b.sku)).map((l) => ({ sku: l.sku, descricao: l.descricao, qtd: l.qtd, codigoRepetido: l.codigoRepetido })),
    parcial: sessoes.some((s) => s.status && s.status !== 'finalizada'),
  };
}

export function textoSetores(setores) {
  return [...setores.entries()].map(([setor, qtd]) => `${setor} ${formatarQtd(qtd)}`).join(' · ');
}

// Coisas estranhas que valem uma conferida. Só avisa: nada é tirado da conta.
export const QUANTIDADE_ABSURDA = 5000;
export function avisosContagem(sessoes, produtos = []) {
  const base = mapaBase(produtos);
  const avisos = [];
  const lista = (itens) => `${itens.slice(0, 8).join(', ')}${itens.length > 8 ? ` e mais ${itens.length - 8}` : ''}`;
  const totais = new Map();
  const absurdas = [];
  const vazias = [];
  sessoes.forEach((s) => {
    if (!s.itens.length && !(s.desconhecidos || []).length) vazias.push(`${s.setor} (${s.operador})`);
    s.itens.forEach((i) => {
      totais.set(i.sku, (totais.get(i.sku) || 0) + i.qtd);
      if (Math.abs(i.qtd) >= QUANTIDADE_ABSURDA) absurdas.push(`SKU ${i.sku}: ${formatarQtd(i.qtd)} (${s.setor})`);
    });
  });
  const negativos = [...totais].filter(([, q]) => q < 0).map(([sku]) => `SKU ${sku}`);
  const foraDaBase = base.size ? [...totais.keys()].filter((sku) => !base.has(sku)).map((sku) => `SKU ${sku}`) : [];
  if (negativos.length) avisos.push(`Quantidade total NEGATIVA: ${lista(negativos)}.`);
  if (absurdas.length) avisos.push(`Quantidade muito alta, confira: ${lista(absurdas)}.`);
  if (foraDaBase.length) avisos.push(`Contado mas fora da base deste computador: ${lista(foraDaBase)}.`);
  if (vazias.length) avisos.push(`Sessão sem nenhuma leitura: ${lista(vazias)}.`);
  return avisos;
}

// Prioridade de Ajuste: maior impacto em R$ de custo primeiro.
export function prioridades(resultado, { incluirNaoContados = false } = {}) {
  return incluirNaoContados ? resultado.comparacao : resultado.comparacao.filter((l) => l.contado);
}

export function textoResumo(r, { sessoes = 0, fonte = '' } = {}) {
  const sinal = (n) => (n > 0 ? '+' : '');
  const linhas = [
    "RESUMO DO BALANÇO — Coleta Bip-a-Bip (Pet's Go)",
    `Gerado em: ${new Date().toLocaleString('pt-BR')}`,
  ];
  if (fonte) linhas.push(`Fonte: ${fonte}`);
  if (r.parcial) linhas.push('ATENÇÃO: VALORES PARCIAIS — há sessão ainda em andamento.');
  linhas.push(
    '',
    'NÚMEROS PRINCIPAIS',
    `- Sessões somadas: ${sessoes}`,
    `- Valor do estoque contado a CUSTO: ${formatarMoeda(r.totais.custo)}`,
    `- Valor do estoque contado a VENDA: ${formatarMoeda(r.totais.venda)}`,
    `- Margem potencial: ${formatarMoeda(r.totais.margem)} (${formatarPct(r.totais.margemPct)} sobre a venda)`,
    `- SKUs contados: ${r.totais.skus} · unidades: ${formatarQtd(r.totais.unidades)}`,
  );
  if (r.cobertura.skusBase) {
    linhas.push(`- Cobertura: ${r.cobertura.skusContados} de ${r.cobertura.skusBase} SKUs da base (${formatarPct(r.cobertura.pctSkus)}); ${formatarPct(r.cobertura.pctValor)} do valor de custo da base; faltam ${r.cobertura.faltam}`);
  } else {
    linhas.push('- Cobertura: base de produtos não importada neste computador.');
  }
  linhas.push(`- EANs desconhecidos: ${r.desconhecidos.distintos} (${formatarQtd(r.desconhecidos.unidades)} unidades, fora do valor)`);
  linhas.push(`- Itens contados sem custo: ${r.semCusto.length} · sem preço de venda: ${r.semVenda.length}`);
  linhas.push('');

  if (r.onepet.disponivel) {
    const top = prioridades(r).slice(0, 10);
    linhas.push('MAIORES IMPACTOS (itens contados × Onepet, a custo)');
    if (!top.length) linhas.push('- Os itens contados batem com o Onepet.');
    top.forEach((d, i) => {
      linhas.push(`${i + 1}. SKU ${d.sku} ${d.descricao} — contado ${formatarQtd(d.qtdContada)}, Onepet ${formatarQtd(d.qtdSistema)} (${sinal(d.diffQtd)}${formatarQtd(d.diffQtd)} un., ${formatarMoeda(d.diffValor)}) — ${d.setores}`);
    });
  } else {
    linhas.push('MAIORES IMPACTOS: sem referência de estoque do Onepet neste computador.');
  }

  if (r.semCusto.length) {
    linhas.push('', 'ITENS CONTADOS SEM CUSTO (não entram no valor)');
    r.semCusto.forEach((l) => linhas.push(`- SKU ${l.sku} ${l.descricao} (${formatarQtd(l.qtd)} un.)`));
  }
  if (r.codigoRepetido.length) {
    linhas.push('', 'CÓDIGO DE BARRAS REPETIDO NO CADASTRO (revisar antes de lançar)');
    r.codigoRepetido.forEach((l) => linhas.push(`- SKU ${l.sku} ${l.descricao} (${formatarQtd(l.qtd)} un.)`));
  }
  return linhas.join('\n');
}
