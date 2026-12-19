// De onde vêm os números do Dashboard: sessões deste computador (inclusive em andamento)
// ou os .zip importados no Consolidador.
import { listarSessoes, obterItensSessao, obterVendasSessao, getConfig, setConfig } from './db.js';
import { vendasAtivas } from './vendas.js';
import { mapaBase } from './analise.js';

const CHAVE_CONSOLIDACAO = 'consolidacaoAtual';

const centavos = (n) => Math.round(n * 100) / 100;

// Custo e venda vêm SÓ da base importada neste computador — nunca do arquivo nem do que ficou
// guardado junto da contagem. Produto que não está na base fica sem valor (e aparece na lista
// de "sem custo / sem venda").
export function precificar(sessoes, produtos) {
  const base = mapaBase(produtos);
  return sessoes.map((s) => ({
    ...s,
    itens: s.itens.map((i) => {
      const p = base.get(i.sku);
      const custoUnit = (p && p.custo) || 0;
      const vendaUnit = (p && p.venda) || 0;
      return { ...i, custoUnit, vendaUnit, valorTotalCusto: centavos(custoUnit * i.qtd), valorTotalVenda: centavos(vendaUnit * i.qtd) };
    }),
  }));
}

export async function carregarSessoesDoDispositivo() {
  const sessoes = (await listarSessoes({})).sort((a, b) => new Date(b.inicio) - new Date(a.inicio));
  return Promise.all(sessoes.map(async (s) => {
    const itens = (await obterItensSessao(s.id)).filter((i) => i.qtd !== 0);
    const desconhecido = (i) => String(i.chave).startsWith('DESCONHECIDO:');
    const vendas = vendasAtivas(await obterVendasSessao(s.id)).map((v) => ({ chave: v.chave, qtd: v.qtd, cupom: v.cupom, ts: v.ts }));
    return {
      id: s.id, setor: s.setor, operador: s.operador, inicio: s.inicio, fim: s.fim, status: s.status, dispositivo: s.maquina,
      balancoId: s.balancoId,
      itens: itens.filter((i) => !desconhecido(i)).map((i) => ({
        sku: i.sku, descricao: i.descricao, qtd: i.qtd,
      })),
      desconhecidos: itens.filter(desconhecido).map((i) => ({ ean: i.ean, qtd: i.qtd })),
      vendas,
    };
  }));
}

// Consolidado automático: tudo que chegou pela nuvem, mais as contagens deste computador (sempre
// as mais atuais daqui) e os .zip do plano B — cada sessão entra uma vez só, pelo número dela.
export async function carregarConsolidadoAutomatico() {
  const nuvem = await getConfig('nuvemConsolidado', null);
  if (!nuvem || !nuvem.balanco) return null;
  const { balanco } = nuvem;
  const porId = new Map();
  let zipDeOutroBalanco = 0;

  const zip = await obterConsolidacao();
  for (const s of zip ? zip.sessoes : []) {
    const id = s.sessao_id || s.id;
    if (s.inicio && s.inicio < balanco.iniciadoEm) { zipDeOutroBalanco++; continue; }
    porId.set(id, { ...s, id, desconhecidos: s.desconhecidos || [], vendas: s.vendas || [], fonte: 'zip' });
  }
  for (const s of nuvem.sessoes) {
    const doZip = porId.get(s.id);
    // o .zip só existe de sessão finalizada: vale mais que uma cópia da nuvem ainda em andamento
    if (doZip && s.status !== 'finalizada') continue;
    porId.set(s.id, { ...s, fonte: 'nuvem' });
  }
  for (const s of await carregarSessoesDoDispositivo()) {
    if (s.balancoId === balanco.balancoId || (!s.balancoId && s.inicio >= balanco.iniciadoEm)) porId.set(s.id, { ...s, fonte: 'local' });
    else porId.delete(s.id);
  }
  for (const x of await getConfig('nuvemExcluir', [])) porId.delete(x.sessaoId);

  return {
    balanco,
    atualizadoEm: nuvem.atualizadoEm,
    dispositivos: nuvem.dispositivos,
    ajustes: nuvem.ajustes || [],
    sessoes: [...porId.values()].sort((a, b) => (a.inicio < b.inicio ? 1 : -1)),
    estoqueManual: zip ? zip.estoqueManual : null,
    zipDeOutroBalanco,
  };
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
  const sessoes = c.sessoes.map((s) => ({ ...s, desconhecidos: s.desconhecidos || [], vendas: s.vendas || [], itens: s.itens.map((i) => ({ sku: i.sku, qtd: i.qtd })) }));
  return { ...c, sessoes, estoqueManual: c.estoqueManual ? new Map(c.estoqueManual) : null };
}
