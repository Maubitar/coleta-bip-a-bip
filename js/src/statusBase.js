// Situação da base de produtos neste dispositivo — tela inicial, Contagem e Dashboard.
// Só avisa; nunca bloqueia o uso.
import { contarProdutos, obterTodosProdutos, getConfig } from './db.js';
import { formatarDataHora } from './util.js';

export const DIAS_BASE_ANTIGA = 7;

export async function obterStatusBase() {
  const total = await contarProdutos();
  if (total === 0) return { tipo: 'sem-base', produtos: 0, em: null, pareado: !!(await getConfig('nuvemAparelho', null)) };

  const info = await getConfig('baseImportInfo', null);
  if (!info) {
    const produtos = new Set((await obterTodosProdutos()).map((p) => p.sku)).size;
    return { tipo: 'sem-data', produtos, em: null };
  }
  if (info.origem === 'nuvem') return { tipo: 'nuvem', produtos: info.totalSkus, em: info.em };
  const dias = (Date.now() - new Date(info.em).getTime()) / 86400000;
  return { tipo: dias > DIAS_BASE_ANTIGA ? 'antiga' : 'ok', produtos: info.totalSkus, em: info.em, dias: Math.floor(dias) };
}

const milhar = (n) => Number(n).toLocaleString('pt-BR');
// Sem os segundos — "dd/mm/aaaa hh:mm".
const dataCurta = (iso) => formatarDataHora(iso).slice(0, 16);

// somenteProblemas: na Contagem não mostra o aviso verde, só o que pede atenção.
export function htmlStatusBase(status, { somenteProblemas = false } = {}) {
  if (status.tipo === 'sem-base' && status.pareado) {
    return '<div class="aviso-base atencao">Aguardando a lista de produtos do gestor — por enquanto tudo cai como desconhecido.<small>Ela chega sozinha. Se demorar, confira a internet e peça ao gestor para abrir o Painel ao vivo.</small></div>';
  }
  if (status.tipo === 'nuvem') {
    return somenteProblemas ? '' : `<div class="aviso-base ok">Lista de produtos recebida do gestor em ${dataCurta(status.em)} — ${milhar(status.produtos)} produtos.</div>`;
  }
  if (status.tipo === 'sem-base') {
    return '<div class="aviso-base erro">BASE NÃO IMPORTADA — tudo vai cair como desconhecido.<small>Peça ao gerente para importar a base em Configurações.</small></div>';
  }
  if (status.tipo === 'antiga') {
    return `<div class="aviso-base atencao">Base importada em ${dataCurta(status.em)} — ${milhar(status.produtos)} produtos.<small>Ela tem ${status.dias} dias. Vale a pena reimportar do Onepet.</small></div>`;
  }
  if (status.tipo === 'sem-data') {
    return `<div class="aviso-base atencao">Base com ${milhar(status.produtos)} produtos, sem data de importação registrada.<small>Reimporte do Onepet em Configurações para registrar a data.</small></div>`;
  }
  if (somenteProblemas) return '';
  return `<div class="aviso-base ok">Base importada em ${dataCurta(status.em)} — ${milhar(status.produtos)} produtos.</div>`;
}

export async function renderizarStatusBase(elementos, opcoes) {
  const html = htmlStatusBase(await obterStatusBase(), opcoes);
  elementos.filter(Boolean).forEach((el) => { el.innerHTML = html; });
}
