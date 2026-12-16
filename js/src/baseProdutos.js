// Adapta a base de produtos para o formato interno, aceitando dois formatos:
//  - "onepet": exportação nativa do Onepet
//  - "simples": ean,sku,descricao,custo,venda (formato de teste / planilha manual)
// A leitura do arquivo (codificação, separador, aspas) fica em leitura.js.
import { limparCodigo, limparTexto, ehNotacaoCientifica, lerPreco, lerQuantidade } from './leitura.js';
import { montarListas, temCaractereQuebrado } from './problemasBase.js';

const OBRIGATORIAS_ONEPET = [['cod', 'Cód'], ['codigo de barras', 'Código de barras'], ['nome', 'Nome'], ['preco tabela', 'Preço Tabela'], ['custo', 'Custo']];
const COLUNAS_EAN_ONEPET = ['codigo de barras', 'codigo de barras 2', 'codigo de barras 3', 'codigo de barras 4'];

export function detectarFormatoBase(chaves) {
  if (OBRIGATORIAS_ONEPET.every(([c]) => chaves.includes(c))) return 'onepet';
  if (chaves.includes('ean') && chaves.includes('sku')) return 'simples';
  return 'desconhecido';
}

// Lê os campos de uma linha. Devolve null quando a linha é recusada (e anota o motivo).
function lerRegistro(linha, v, formato, ctx) {
  const onepet = formato === 'onepet';
  const nome = limparTexto(onepet ? v['nome'] : v['descricao']);
  const sku = limparCodigo(onepet ? v['cod'] : v['sku']);
  const eans = (onepet ? COLUNAS_EAN_ONEPET : ['ean']).map((c) => limparCodigo(v[c])).filter(Boolean);

  const fornecedor = limparTexto(v['fornecedor']);
  const ficha = { sku, ean: eans.join(' / '), fornecedor, grupo: limparTexto(v['grupo linha']) };

  if (!sku) { ctx.puladas.push({ linha, motivo: onepet ? 'sem código interno (Cód)' : 'sem SKU', trecho: nome, ...ficha }); return null; }
  const cientifico = [sku, ...eans].find(ehNotacaoCientifica);
  if (cientifico) {
    ctx.notacaoCientifica.push({ linha, sku, nome, codigo: cientifico, fornecedor, grupo: ficha.grupo });
    ctx.puladas.push({ linha, motivo: 'código em notação científica (arquivo passou pelo Excel)', trecho: `${nome} — ${cientifico}`, ...ficha });
    return null;
  }
  if (!onepet && !eans.length) { ctx.puladas.push({ linha, motivo: 'sem EAN', trecho: nome, ...ficha }); return null; }

  const unicos = [...new Set(eans)];
  if (unicos.length < eans.length) ctx.mesmoEanNaLinha.push({ linha, sku, nome });

  const preco = (coluna, rotulo) => {
    const r = lerPreco(v[coluna]);
    if (r.ilegivel) ctx.ilegiveis.push({ linha, sku, nome, coluna: rotulo, texto: v[coluna] });
    return r.valor;
  };
  const est = lerQuantidade(onepet ? v['estoque'] : '');
  if (est.ilegivel) ctx.ilegiveis.push({ linha, sku, nome, coluna: 'Estoque', texto: v['estoque'] });
  if (est.valor < 0) ctx.negativos.push({ sku, nome, estoque: est.valor });

  // célula preenchida que não sobra nada depois de limpar: código inválido (só para explicar na lista)
  const codigoInvalido = (onepet ? COLUNAS_EAN_ONEPET : ['ean']).map((c) => limparTexto(v[c])).filter((t) => t && !limparCodigo(t)).join(', ');

  return {
    linha, sku, fornecedor, codigoInvalido, estoqueLido: est.valor,
    descricao: nome,
    custo: preco('custo', 'Custo'),
    venda: preco(onepet ? 'preco tabela' : 'venda', onepet ? 'Preço Tabela' : 'Venda'),
    estoque: est.valor ?? 0,
    grupoLinha: limparTexto(v['grupo linha']),
    subGrupo: limparTexto(v['sub grupo']),
    eans: unicos,
  };
}

// Monta a base final (uma entrada por código de barras).
// Repetições nunca descartam produto em silêncio:
//  - mesmo SKU em duas linhas: valem os dados da primeira; os códigos das duas continuam valendo;
//  - mesmo código de barras em SKUs diferentes: o código fica com o PRIMEIRO do arquivo e os
//    envolvidos são marcados "código repetido" para o gestor revisar;
//  - produto que ficou sem código continua na base com a chave "SEM-EAN:<sku>".
function montarBase(registros, formato) {
  const porSku = new Map();
  const skusRepetidos = [];
  const linhasExtras = []; // formato simples: uma linha por EAN é o normal
  const donos = new Map(); // ean -> [skus, na ordem do arquivo]

  registros.forEach((r) => {
    if (!porSku.has(r.sku)) porSku.set(r.sku, r);
    else (formato === 'onepet' ? skusRepetidos : linhasExtras).push({ linha: r.linha, sku: r.sku, nome: r.descricao });
    r.eans.forEach((ean) => {
      const lista = donos.get(ean) || [];
      if (!lista.includes(r.sku)) lista.push(r.sku);
      donos.set(ean, lista);
    });
  });

  const eansRepetidos = [];
  const marcados = new Set();
  donos.forEach((skus, ean) => {
    if (skus.length < 2) return;
    skus.forEach((s) => marcados.add(s));
    eansRepetidos.push({ ean, produtos: skus.map((s) => ({ sku: s, nome: porSku.get(s).descricao })) });
  });

  const dados = (r) => ({
    sku: r.sku, descricao: r.descricao, custo: r.custo, venda: r.venda, estoque: r.estoque,
    grupoLinha: r.grupoLinha, subGrupo: r.subGrupo, codigoRepetido: marcados.has(r.sku),
  });

  const produtos = [];
  const comCodigo = new Set();
  donos.forEach((skus, ean) => {
    produtos.push({ ean, ...dados(porSku.get(skus[0])), eanRepetido: skus.length > 1 });
    comCodigo.add(skus[0]);
  });

  let semCodigo = 0;
  porSku.forEach((r, sku) => {
    if (comCodigo.has(sku)) return;
    semCodigo++;
    produtos.push({ ean: `SEM-EAN:${sku}`, ...dados(r), eanRepetido: false });
  });

  const lista = [...porSku.values()];
  const semCusto = lista.filter((r) => !(r.custo > 0)).length;
  const semVenda = lista.filter((r) => !(r.venda > 0)).length;
  return {
    produtos,
    porSku,
    donos,
    skusRepetidos,
    linhasExtras,
    resumo: {
      totalSkus: porSku.size,
      comCusto: porSku.size - semCusto,
      comVenda: porSku.size - semVenda,
      semCusto,
      semVenda,
      totalEans: donos.size,
      eansAlternativos: donos.size - comCodigo.size,
      semCodigo,
      eansRepetidos,
      amostra: lista.slice(0, 5).map((r) => ({ sku: r.sku, ean: r.eans[0] || '', nome: r.descricao, custo: r.custo, venda: r.venda })),
    },
  };
}

// tabela = resultado de leitura.lerTabela().
export function normalizarBaseProdutos(tabela) {
  const formato = detectarFormatoBase(tabela.chaves);
  if (formato === 'desconhecido') {
    return {
      formato,
      esperadas: OBRIGATORIAS_ONEPET.map(([, rotulo]) => rotulo),
      encontradas: tabela.cabecalho,
      faltando: OBRIGATORIAS_ONEPET.filter(([c]) => !tabela.chaves.includes(c)).map(([, rotulo]) => rotulo),
      produtos: [],
      resumo: null,
    };
  }

  const ctx = { puladas: [...tabela.puladas], notacaoCientifica: [], ilegiveis: [], negativos: [], mesmoEanNaLinha: [] };
  const registros = [];
  const inativos = [];
  const quebrados = [];
  for (const { linha, v } of tabela.linhas) {
    const ficha = () => ({
      sku: limparCodigo(v['cod'] || v['sku']), ean: COLUNAS_EAN_ONEPET.concat('ean').map((c) => limparCodigo(v[c])).filter(Boolean).join(' / '),
      nome: limparTexto(v['nome'] ?? v['descricao']), fornecedor: limparTexto(v['fornecedor']), grupo: limparTexto(v['grupo linha']),
    });
    const estragada = Object.keys(v).find((c) => temCaractereQuebrado(v[c]));
    if (estragada) {
      const coluna = tabela.cabecalho[tabela.chaves.indexOf(estragada)] || estragada;
      quebrados.push({ ...ficha(), dado: `Linha ${linha}, coluna ${coluna}: ${limparTexto(v[estragada])}`, motivo: `Linha ${linha}: caractere quebrado na coluna ${coluna}` });
    }
    const status = formato === 'onepet' ? limparTexto(v['status']).toLowerCase() : '';
    if (status && status !== 'ativo') {
      inativos.push({ ...ficha(), dado: `Status = ${limparTexto(v['status'])}`, motivo: `Linha ${linha}: inativo no Onepet` });
      continue;
    }
    const r = lerRegistro(linha, v, formato, ctx);
    if (r) registros.push(r);
  }

  const base = montarBase(registros, formato);
  const listas = montarListas({
    porSku: base.porSku, donos: base.donos, registros, inativos, quebrados, puladas: ctx.puladas,
    notacaoCientifica: ctx.notacaoCientifica, skusRepetidos: base.skusRepetidos, ilegiveis: ctx.ilegiveis,
  });
  const colunasAusentes = formato === 'onepet'
    ? [['estoque', 'Estoque'], ['status', 'Status']].filter(([c]) => !tabela.chaves.includes(c)).map(([, r]) => r)
    : [];

  return {
    formato,
    produtos: base.produtos,
    resumo: {
      ...base.resumo,
      // Conferência: linhasNoArquivo = totalSkus + inativos + puladas + skusRepetidos + linhasExtras
      linhasNoArquivo: tabela.totalLinhas,
      linhasVazias: tabela.vazias,
      inativosIgnorados: inativos.length,
      listas,
      puladas: ctx.puladas.sort((a, b) => a.linha - b.linha),
      skusRepetidos: base.skusRepetidos,
      linhasExtras: base.linhasExtras.length,
      notacaoCientifica: ctx.notacaoCientifica,
      ilegiveis: ctx.ilegiveis,
      negativos: ctx.negativos,
      mesmoEanNaLinha: ctx.mesmoEanNaLinha.length,
      colunasAusentes,
    },
  };
}
