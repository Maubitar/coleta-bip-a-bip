// De onde vêm os números do Dashboard: sessões deste computador (inclusive em andamento)
// ou os .zip importados no Consolidador.
import { listarSessoes, obterItensSessao, getConfig, setConfig } from './db.js';

const CHAVE_CONSOLIDACAO = 'consolidacaoAtual';

export async function carregarSessoesDoDispositivo() {
  const sessoes = (await listarSessoes({})).sort((a, b) => new Date(b.inicio) - new Date(a.inicio));
  return Promise.all(sessoes.map(async (s) => {
    const itens = (await obterItensSessao(s.id)).filter((i) => i.qtd !== 0);
    const desconhecido = (i) => String(i.chave).startsWith('DESCONHECIDO:');
    return {
      id: s.id, setor: s.setor, operador: s.operador, inicio: s.inicio, fim: s.fim, status: s.status, dispositivo: s.maquina,
      itens: itens.filter((i) => !desconhecido(i)).map((i) => ({
        sku: i.sku, descricao: i.descricao, qtd: i.qtd,
        valorTotalCusto: (i.custo || 0) * i.qtd, valorTotalVenda: (i.venda || 0) * i.qtd,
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
  return { ...c, estoqueManual: c.estoqueManual ? new Map(c.estoqueManual) : null };
}
