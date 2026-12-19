// Telas das vendas durante o balanço (só no computador do gestor, depois da senha):
//   - "Vendas durante o balanço": por SKU, Contado, Vendido e Final;
//   - "Vendas maiores que a contagem": vendeu mais do que contou (Final fica 0) — para conferência.
// Mesmo padrão das listas de problemas: busca, ordenação, contagem no topo, CSV (sem R$) e impressão.
import { chaveTexto } from './leitura.js';
import { escapar as esc, baixarArquivo, carimboArquivo } from './util.js';
import { csvDeVendas } from './vendas.js';

const fmt = (n) => (Number(n) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 3 });
const comparar = (a, b) => String(a).localeCompare(String(b), 'pt-BR', { numeric: true, sensitivity: 'base' });

const LISTAS = {
  vendas: {
    titulo: 'Vendas durante o balanço',
    ajuda: 'Cada produto vendido enquanto se contava. Final = Contado − Vendido, somando todos os computadores. O estoque do Onepet não entra na conta.',
    unidade: ['produto', 'produtos'],
    colunas: [['sku', 'SKU'], ['codigo', 'Código de barras'], ['nome', 'Nome'], ['grupo', 'Grupo'], ['contado', 'Contado'], ['vendido', 'Vendido'], ['final', 'Final'], ['cupons', 'Cupons']],
  },
  maiores: {
    titulo: 'Vendas maiores que a contagem',
    ajuda: 'Foi vendido mais do que foi contado: o Final fica em 0 e a diferença abaixo precisa de conferência (item contado a menos, venda lançada a mais ou cupom repetido).',
    unidade: ['produto', 'produtos'],
    colunas: [['sku', 'SKU'], ['codigo', 'Código de barras'], ['nome', 'Nome'], ['contado', 'Contado'], ['vendido', 'Vendido'], ['diferenca', 'Diferença'], ['cupons', 'Cupons']],
  },
};
const NUMERICAS = new Set(['contado', 'vendido', 'final', 'diferenca']);
const valorCelula = (l, k) => (k === 'cupons' ? l.cupons.join(' / ') : k === 'sku' ? l.sku : l[k]);
const textoCelula = (l, k) => (NUMERICAS.has(k) ? fmt(l[k]) : esc(valorCelula(l, k)));

export function abrirListaVendas(chave, linhas) {
  const lista = LISTAS[chave];
  const estado = { busca: '', coluna: null, sentido: 1 };
  const overlay = document.createElement('div');
  overlay.className = 'lista-overlay';
  overlay.innerHTML = `<div class="lista-caixa" role="dialog" aria-modal="true" aria-label="${esc(lista.titulo)}">
    <div class="so-imprimir"><img class="logo" src="icons/logo-cabecalho.png" alt="Pet's Go"><p>Impresso em ${esc(new Date().toLocaleString('pt-BR'))}</p></div>
    <h2>${esc(lista.titulo)}</h2>
    <p class="lista-contagem" aria-live="polite"></p>
    <p class="nota">${esc(lista.ajuda)}</p>
    <div class="row nao-imprimir lista-acoes">
      <input type="search" data-busca placeholder="Procurar por SKU, nome, código ou cupom" autocomplete="off">
      <button data-csv class="primary"><i class="ic ic-baixar" aria-hidden="true"></i>Exportar CSV</button>
      <button data-imprimir><i class="ic ic-imprimir" aria-hidden="true"></i>Imprimir</button>
      <button data-fechar class="ghost">Fechar</button>
    </div>
    <div class="tabela-scroll"><table><thead><tr>${lista.colunas.map(([k, r]) => `<th data-col="${k}" tabindex="0" role="button">${r}</th>`).join('')}</tr></thead><tbody></tbody></table></div>
  </div>`;
  document.body.appendChild(overlay);
  document.body.classList.add('lista-aberta');
  const corpo = overlay.querySelector('tbody');
  let visiveis = [];

  function desenhar() {
    const termo = chaveTexto(estado.busca);
    visiveis = linhas.filter((l) => !termo || chaveTexto(`${l.sku} ${l.nome} ${l.codigo} ${l.cupons.join(' ')}`).includes(termo));
    if (estado.coluna) {
      const k = estado.coluna;
      visiveis = visiveis.slice().sort((a, b) => estado.sentido * (NUMERICAS.has(k) ? a[k] - b[k] : comparar(valorCelula(a, k), valorCelula(b, k))));
    }
    corpo.innerHTML = visiveis.map((l) => `<tr>${lista.colunas.map(([k]) => `<td${NUMERICAS.has(k) ? ' style="text-align:right"' : ''}>${textoCelula(l, k)}</td>`).join('')}</tr>`).join('')
      || `<tr><td colspan="${lista.colunas.length}">Nenhum produto com esse filtro.</td></tr>`;
    const n = (x) => `${x.toLocaleString('pt-BR')} ${x === 1 ? lista.unidade[0] : lista.unidade[1]}`;
    overlay.querySelector('.lista-contagem').textContent = visiveis.length === linhas.length ? n(linhas.length) : `Mostrando ${n(visiveis.length)} de ${linhas.length.toLocaleString('pt-BR')}`;
    overlay.querySelectorAll('th[data-col]').forEach((th) => {
      th.setAttribute('aria-sort', th.dataset.col !== estado.coluna ? 'none' : estado.sentido > 0 ? 'ascending' : 'descending');
    });
  }

  function fechar() {
    overlay.remove();
    window.removeEventListener('keydown', aoTeclar, true);
    if (!document.querySelector('.lista-overlay')) document.body.classList.remove('lista-aberta');
  }
  function aoTeclar(ev) {
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); fechar(); }
  }
  window.addEventListener('keydown', aoTeclar, true);

  const ordenar = (th) => {
    estado.sentido = estado.coluna === th.dataset.col ? -estado.sentido : 1;
    estado.coluna = th.dataset.col;
    desenhar();
  };
  overlay.querySelectorAll('th[data-col]').forEach((th) => {
    th.addEventListener('click', () => ordenar(th));
    th.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ordenar(th); } });
  });
  overlay.querySelector('[data-busca]').addEventListener('input', (ev) => { estado.busca = ev.target.value; desenhar(); });
  overlay.querySelector('[data-csv]').addEventListener('click', () => baixarArquivo(`VENDAS_BALANCO_${chave}_${carimboArquivo()}.csv`, csvDeVendas(visiveis)));
  overlay.querySelector('[data-imprimir]').addEventListener('click', () => window.print());
  overlay.querySelector('[data-fechar]').addEventListener('click', fechar);
  desenhar();
  overlay.querySelector('[data-fechar]').focus();
}

// Bloco da tela: quantas vendas há e os botões das duas listas. Só aparece quando há venda.
export function mostrarBlocoVendas(blocos, resultado) {
  const v = resultado.vendas;
  let html = '';
  if (v && v.vendas.length) {
    html = `<div class="aviso-base ok bloco-vendas">Venda durante o balanço: ${fmt(v.unidades)} unidade(s) de ${v.vendas.length.toLocaleString('pt-BR')} produto(s) já descontadas da contagem (Final = Contado − Vendido).
      <button type="button" class="ghost ver-lista nao-imprimir" data-vendas="vendas">Ver as vendas</button></div>`;
    if (v.maiores.length) {
      html += `<div class="aviso-base atencao bloco-vendas">${v.maiores.length === 1 ? '1 produto teve' : `${v.maiores.length.toLocaleString('pt-BR')} produtos tiveram`} venda maior que a contagem: o Final fica em 0.
        <button type="button" class="ghost ver-lista nao-imprimir" data-vendas="maiores">Ver quais são</button>
        <small>É só um aviso: nada foi bloqueado. Confira a contagem desses itens e os cupons.</small></div>`;
    }
  }
  blocos.filter(Boolean).forEach((bloco) => {
    bloco.innerHTML = html;
    bloco.querySelectorAll('[data-vendas]').forEach((b) => {
      b.addEventListener('click', () => abrirListaVendas(b.dataset.vendas, b.dataset.vendas === 'maiores' ? v.maiores : v.vendas));
    });
  });
}
