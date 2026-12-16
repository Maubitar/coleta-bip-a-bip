// Dashboard e Consolidador: avisa quando produto contado está sem custo ou sem preço de venda
// (o valor em R$ dele fica incompleto). Só avisa — nada é bloqueado.
import { getConfig } from './db.js';
import { abrirLista } from './listaProblema.js';

const CASOS = [
  ['semCusto', 'sem custo', 'custo', 'Custo'],
  ['semVenda', 'sem preço de venda', 'venda', 'Venda'],
];

// Fichas dos produtos contados, na frente; depois o resto da lista da base (para "ver todos").
function linhasDaLista(chave, campo, rotulo, contados, produtos, daImportacao) {
  const porSku = new Map();
  produtos.forEach((p) => {
    const x = porSku.get(p.sku) || { p, eans: [] };
    if (!String(p.ean).startsWith('SEM-EAN:')) x.eans.push(p.ean);
    porSku.set(p.sku, x);
  });
  const prontas = new Map((daImportacao || []).map((l) => [l.sku, l]));
  const doBalanco = contados.map((c) => {
    if (prontas.has(c.sku)) return prontas.get(c.sku);
    const x = porSku.get(c.sku) || { p: {}, eans: [] };
    const v = x.p[campo];
    return {
      sku: c.sku, ean: x.eans.join(' / '), nome: c.descricao || x.p.descricao || '', fornecedor: '', grupo: x.p.grupoLinha || '',
      dado: x.p.sku ? `${rotulo} = ${v === null || v === undefined ? 'vazio' : v}` : 'Fora da base deste computador',
      motivo: rotulo === 'Custo' ? 'Sem custo' : 'Sem preço de venda',
    };
  });
  const jaEstao = new Set(doBalanco.map((l) => l.sku));
  return [...doBalanco, ...(daImportacao || []).filter((l) => !jaEstao.has(l.sku))];
}

// blocos: elementos onde o aviso aparece (topo da tela e junto da Prioridade de Ajuste).
export async function mostrarAvisoValores(blocos, resultado, produtos) {
  const info = await getConfig('baseImportInfo', null);
  const listas = (info && info.listas) || {};
  let html = '';
  if (info && info.origem === 'nuvem') {
    if (resultado.semCusto.length || resultado.semVenda.length) {
      html = '<div class="aviso-base atencao">Este computador tem a lista de produtos sem preços: os valores em R$ estão incompletos aqui.<small>Veja os valores no computador do gestor, onde o CSV do Onepet foi importado. A contagem segue normal.</small></div>';
    }
  } else {
    html = CASOS.map(([chave, texto]) => {
      const n = resultado[chave].length;
      if (!n) return '';
      return `<div class="aviso-base atencao">${n === 1 ? '1 produto contado está' : `${n.toLocaleString('pt-BR')} produtos contados estão`} ${texto}: o valor em R$ está incompleto.
        <button type="button" class="ghost ver-lista nao-imprimir" data-valores="${chave}">Ver quais são</button>
        <small>É só um aviso: você pode continuar normalmente. Para completar, corrija no Onepet e importe o CSV de novo.</small></div>`;
    }).join('');
  }
  blocos.filter(Boolean).forEach((bloco) => {
    bloco.innerHTML = html;
    bloco.querySelectorAll('[data-valores]').forEach((botao) => {
      const [chave, , campo, rotulo] = CASOS.find((c) => c[0] === botao.dataset.valores);
      botao.addEventListener('click', () => abrirLista(chave,
        linhasDaLista(chave, campo, rotulo, resultado[chave], produtos, listas[chave]),
        { contados: new Set(resultado[chave].map((l) => l.sku)) }));
    });
  });
}
