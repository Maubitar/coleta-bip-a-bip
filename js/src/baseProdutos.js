// Adapta CSVs de base de produtos para o formato interno, aceitando dois formatos:
//  - "onepet": exportação nativa do Onepet (colunas fixas, ver COLUNAS_ONEPET)
//  - "simples": ean,sku,descricao,custo,venda (formato de teste / planilha manual)
import { parseNumeroBR } from './util.js';

const COLUNAS_ONEPET = ['Cód', 'Código de barras', 'Nome', 'Preço Tabela', 'Custo', 'Estoque', 'Status'];

export function detectarFormatoBase(linhas) {
  if (!linhas || linhas.length === 0) return 'desconhecido';
  const colunas = Object.keys(linhas[0]);
  if (COLUNAS_ONEPET.every((c) => colunas.includes(c))) return 'onepet';
  if (['ean', 'sku'].every((c) => colunas.includes(c))) return 'simples';
  return 'desconhecido';
}

// Monta a base final (uma entrada por código de barras) e o resumo da importação.
// Se o mesmo código de barras aparece em mais de um produto, vale o último (como o Onepet
// não permite adivinhar qual é o certo). O produto que ficar sem nenhum código continua na
// base com uma chave "SEM-EAN:<sku>": não bipa, mas entra nas contas e pode ser ligado a
// um código físico pela tela "Corrigir Código".
function montarBase(registros) {
  const porSku = new Map();
  registros.forEach((r) => {
    const atual = porSku.get(r.sku);
    if (atual) atual.eans.push(...r.eans);
    else porSku.set(r.sku, { ...r, eans: [...r.eans] });
  });

  const donoDoEan = new Map();
  const repetidos = new Set();
  porSku.forEach((r, sku) => r.eans.forEach((ean) => {
    if (donoDoEan.has(ean) && donoDoEan.get(ean) !== sku) repetidos.add(ean);
    donoDoEan.set(ean, sku);
  }));

  const produtos = [];
  const skusComEan = new Set();
  donoDoEan.forEach((sku, ean) => {
    const { eans, ...dados } = porSku.get(sku);
    produtos.push({ ean, ...dados });
    skusComEan.add(sku);
  });

  let semCodigo = 0;
  porSku.forEach((r, sku) => {
    if (skusComEan.has(sku)) return;
    semCodigo++;
    const { eans, ...dados } = r;
    produtos.push({ ean: `SEM-EAN:${sku}`, ...dados });
  });

  const lista = [...porSku.values()];
  const semCusto = lista.filter((r) => !(r.custo > 0)).length;
  const semVenda = lista.filter((r) => !(r.venda > 0)).length;
  return {
    produtos,
    resumo: {
      totalSkus: porSku.size,
      comCusto: porSku.size - semCusto,
      comVenda: porSku.size - semVenda,
      semCusto,
      semVenda,
      totalEans: donoDoEan.size,
      eansAlternativos: donoDoEan.size - skusComEan.size,
      semCodigo,
      eansRepetidos: [...repetidos],
    },
  };
}

// Cada linha do Onepet pode ter até 4 códigos de barras (principal + 3 alternativos).
// Todos apontam para o mesmo SKU — bipar qualquer um resolve certo, sem exigir
// nenhuma correção manual depois (isso é diferente da tela "Corrigir Código", que
// serve para EANs que nem sequer vieram cadastrados no Onepet).
function normalizarOnepet(linhas) {
  const registros = [];
  let ignoradosInativos = 0;
  let ignoradosSemSku = 0;

  for (const l of linhas) {
    const status = (l['Status'] || '').trim();
    if (status && status.toLowerCase() !== 'ativo') { ignoradosInativos++; continue; }

    const sku = String(l['Cód'] || '').trim();
    if (!sku) { ignoradosSemSku++; continue; }

    registros.push({
      sku,
      descricao: (l['Nome'] || '').trim(),
      custo: parseNumeroBR(l['Custo']),
      venda: parseNumeroBR(l['Preço Tabela']),
      estoque: parseNumeroBR(l['Estoque']),
      grupoLinha: (l['Grupo linha'] || '').trim(),
      subGrupo: (l['Sub grupo'] || '').trim(),
      eans: [l['Código de barras'], l['Código de barras 2'], l['Código de barras 3'], l['Código de barras 4']]
        .map((e) => (e || '').trim()).filter(Boolean),
    });
  }

  return { ...montarBase(registros), ignoradosInativos, ignoradosSemSku };
}

function normalizarSimples(linhas) {
  const registros = [];
  let ignoradosSemSku = 0;
  for (const l of linhas) {
    if (!l.ean || !l.sku) { ignoradosSemSku++; continue; }
    registros.push({
      sku: String(l.sku).trim(),
      descricao: l.descricao || '',
      custo: parseNumeroBR(l.custo),
      venda: parseNumeroBR(l.venda),
      estoque: 0,
      grupoLinha: '',
      subGrupo: '',
      eans: [String(l.ean).trim()],
    });
  }
  return { ...montarBase(registros), ignoradosInativos: 0, ignoradosSemSku };
}

// Retorna { formato, produtos, resumo, ignoradosInativos, ignoradosSemSku, totalLinhasOriginais }.
// 'produtos' já vem em formato pronto para importarProdutos() — 1 entrada por EAN
// (o mesmo SKU pode aparecer várias vezes, uma por EAN alternativo).
export function normalizarBaseProdutos(linhas) {
  const formato = detectarFormatoBase(linhas);
  const totalLinhasOriginais = linhas.length;
  if (formato === 'onepet') return { formato, totalLinhasOriginais, ...normalizarOnepet(linhas) };
  if (formato === 'simples') return { formato, totalLinhasOriginais, ...normalizarSimples(linhas) };
  return { formato: 'desconhecido', totalLinhasOriginais, produtos: [], resumo: null, ignoradosInativos: 0, ignoradosSemSku: 0 };
}
