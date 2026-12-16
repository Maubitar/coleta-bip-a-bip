// Tela da lista de um problema da base: busca, ordenação, contagem, CSV e impressão.
// Só é chamada por telas que já passaram pela senha do Gerente.
import { chaveTexto } from './leitura.js';
import { escapar as esc, baixarArquivo, carimboArquivo, limparParaArquivo } from './util.js';
import { TIPOS, contarUnidade, csvDaLista } from './problemasBase.js';

const COLUNAS = [['sku', 'SKU'], ['ean', 'Código de barras'], ['nome', 'Nome'], ['fornecedor', 'Fornecedor'], ['grupo', 'Grupo'], ['dado', 'Problema']];
const comparar = (a, b) => String(a).localeCompare(String(b), 'pt-BR', { numeric: true, sensitivity: 'base' });

// linhas: fichas de um produto. Na lista de códigos repetidos, cada item é { ean, linhas: [...] }.
// contados (opcional): Set de SKUs — abre mostrando só eles, com opção de ver a lista toda.
export function abrirLista(chave, itens, { contados = null } = {}) {
  const tipo = TIPOS[chave];
  const emGrupos = chave === 'repetidos';
  const grupos = itens.map((i) => (emGrupos ? i.linhas : [i]));
  const estado = { busca: '', coluna: null, sentido: 1, soContados: !!contados };

  const overlay = document.createElement('div');
  overlay.className = 'lista-overlay';
  overlay.innerHTML = `<div class="lista-caixa" role="dialog" aria-modal="true" aria-label="${esc(tipo.titulo)}">
    <div class="so-imprimir"><img class="logo" src="icons/logo-cabecalho.png" alt="Pet's Go"><p>Impresso em ${esc(new Date().toLocaleString('pt-BR'))}</p></div>
    <h2>${esc(tipo.titulo)}</h2>
    <p class="lista-contagem" aria-live="polite"></p>
    <p class="nota">${esc(tipo.ajuda)}</p>
    ${contados ? `<label class="opcao nao-imprimir"><input type="checkbox" data-so-contados checked> Só os que foram contados (${contados.size})</label>` : ''}
    <div class="row nao-imprimir lista-acoes">
      <input type="search" data-busca placeholder="Procurar por SKU, nome ou código" autocomplete="off">
      <button data-csv class="primary"><i class="ic ic-baixar" aria-hidden="true"></i>Exportar CSV</button>
      <button data-imprimir><i class="ic ic-imprimir" aria-hidden="true"></i>Imprimir</button>
      <button data-fechar class="ghost">Fechar</button>
    </div>
    <div class="tabela-scroll"><table><thead><tr>${COLUNAS.map(([k, rotulo]) => `<th data-col="${k}" tabindex="0" role="button">${rotulo}</th>`).join('')}</tr></thead><tbody></tbody></table></div>
  </div>`;
  document.body.appendChild(overlay);
  document.body.classList.add('lista-aberta');

  const corpo = overlay.querySelector('tbody');
  let visiveis = [];

  function desenhar() {
    const termo = chaveTexto(estado.busca);
    visiveis = grupos.filter((g) => (!estado.soContados || g.some((l) => contados.has(l.sku)))
      && (!termo || g.some((l) => chaveTexto(`${l.sku} ${l.nome} ${l.ean}`).includes(termo))));
    if (estado.coluna) visiveis.sort((a, b) => estado.sentido * comparar(a[0][estado.coluna], b[0][estado.coluna]));

    corpo.innerHTML = visiveis.map((g, i) => g.map((l, j) => `<tr class="${emGrupos && i % 2 ? 'grupo-par' : ''}${j === 0 ? ' grupo-inicio' : ''}">
      <td>${esc(l.sku)}</td>${emGrupos ? (j === 0 ? `<td rowspan="${g.length}"><b>${esc(l.ean)}</b></td>` : '') : `<td>${esc(l.ean)}</td>`}
      <td>${esc(l.nome)}</td><td>${esc(l.fornecedor)}</td><td>${esc(l.grupo)}</td><td>${esc(l.dado)}</td></tr>`).join('')).join('')
      || '<tr><td colspan="6">Nenhum produto com esse filtro.</td></tr>';

    const todos = contarUnidade(chave, grupos.length);
    const produtos = emGrupos ? `, usados por ${new Set(grupos.flat().map((l) => l.sku)).size} produtos` : '';
    overlay.querySelector('.lista-contagem').textContent = visiveis.length === grupos.length
      ? `${todos}${produtos}`
      : `Mostrando ${contarUnidade(chave, visiveis.length)} de ${grupos.length.toLocaleString('pt-BR')}`;
    overlay.querySelectorAll('th[data-col]').forEach((th) => {
      th.setAttribute('aria-sort', th.dataset.col !== estado.coluna ? 'none' : estado.sentido > 0 ? 'ascending' : 'descending');
    });
  }

  function fechar() {
    overlay.remove();
    window.removeEventListener('keydown', aoTeclar, true);
    if (!document.querySelector('.lista-overlay')) document.body.classList.remove('lista-aberta');
  }
  // Na captura da janela: o Esc fecha só a lista, não a janela que está por baixo.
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
  const caixa = overlay.querySelector('[data-so-contados]');
  if (caixa) caixa.addEventListener('change', () => { estado.soContados = caixa.checked; desenhar(); });
  overlay.querySelector('[data-csv]').addEventListener('click', () => {
    baixarArquivo(`BASE_${limparParaArquivo(tipo.titulo)}_${carimboArquivo()}.csv`, csvDaLista(visiveis.flat()));
  });
  overlay.querySelector('[data-imprimir]').addEventListener('click', () => window.print());
  overlay.querySelector('[data-fechar]').addEventListener('click', fechar);

  desenhar();
  overlay.querySelector('[data-fechar]').focus();
}

// Liga os botões "Ver ..." (data-lista="chave") que estão dentro de um bloco da tela.
export function ligarBotoesDeLista(bloco, listas) {
  bloco.querySelectorAll('[data-lista]').forEach((b) => {
    b.addEventListener('click', () => abrirLista(b.dataset.lista, listas[b.dataset.lista]));
  });
}

export function botaoLista(chave, listas) {
  const n = listas && listas[chave] ? listas[chave].length : 0;
  if (!n) return '';
  const unidade = chave in TIPOS && TIPOS[chave].unidade;
  const rotulo = unidade
    ? `Ver ${unidade[1].endsWith('as') ? (n === 1 ? 'a' : 'as') : (n === 1 ? 'o' : 'os')} ${contarUnidade(chave, n)}`
    : `Ver ${n === 1 ? 'o' : 'os'} ${n.toLocaleString('pt-BR')} ${n === 1 ? 'SKU' : 'SKUs'}`;
  return `<button type="button" class="ghost ver-lista" data-lista="${chave}">${rotulo}</button>`;
}
