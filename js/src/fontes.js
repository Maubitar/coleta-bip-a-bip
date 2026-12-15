// De onde vêm os números do Dashboard: sessões deste computador (inclusive em andamento)
// ou os .zip importados no Consolidador.
import { listarSessoes, obterItensSessao, getConfig, setConfig } from './db.js';
import { mapaBase } from './analise.js';

const CHAVE_CONSOLIDACAO = 'consolidacaoAtual';

const centavos = (n) => Math.round(n * 100) / 100;

// Coloca custo e venda em cada item usando a base importada neste computador. Se o SKU não
// estiver na base, fica o preço que veio junto (contagem local ou .zip de versão antiga).
export function precificar(sessoes, produtos) {
  const base = mapaBase(produtos);
  return sessoes.map((s) => ({
    ...s,
    itens: s.itens.map((i) => {
      const p = base.get(i.sku);
      const custoUnit = p ? p.custo : i.custoUnit || 0;
      const vendaUnit = p ? p.venda : i.vendaUnit || 0;
      return { ...i, custoUnit, vendaUnit, valorTotalCusto: centavos(custoUnit * i.qtd), valorTotalVenda: centavos(vendaUnit * i.qtd) };
    }),
  }));
}

export async function carregarSessoesDoDispositivo() {
  const sessoes = (await listarSessoes({})).sort((a, b) => new Date(b.inicio) - new Date(a.inicio));
  return Promise.all(sessoes.map(async (s) => {
    const itens = (await obterItensSessao(s.id)).filter((i) => i.qtd !== 0);
    const desconhecido = (i) => String(i.chave).startsWith('DESCONHECIDO:');
    return {
      id: s.id, setor: s.setor, operador: s.operador, inicio: s.inicio, fim: s.fim, status: s.status, dispositivo: s.maquina,
      itens: itens.filter((i) => !desconhecido(i)).map((i) => ({
        sku: i.sku, descricao: i.descricao, qtd: i.qtd, custoUnit: i.custo || 0, vendaUnit: i.venda || 0,
      })),
      desconhecidos: itens.filter(desconhecido).map((i) => ({ ean: i.ean, qtd: i.qtd })),
    };
  }));
}

export async function salvarConsolidacao({ sessoes, desconhecidos, estoqueManual }) {
  await setConfig(CHAVE_CONSOLIDACAO, {
    em: new Date().toISOString(),
    sessoes: sessoes.map((s) => ({ ...s, status: 'finalizada' })),
    desconhecidos,
    estoqueManual: estoqueManual ? [...estoqueManual.entries()] : null,
  });
}

export async function obterConsolidacao() {
  const c = await getConfig(CHAVE_CONSOLIDACAO, null);
  if (!c) return null;
  // consolidações guardadas por versões antigas traziam preço do arquivo: vale só a base
  const sessoes = c.sessoes.map((s) => ({ ...s, itens: s.itens.map((i) => ({ sku: i.sku, qtd: i.qtd })) }));
  return { ...c, sessoes, estoqueManual: c.estoqueManual ? new Map(c.estoqueManual) : null };
}
