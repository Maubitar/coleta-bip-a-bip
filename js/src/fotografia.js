// O que vai para a nuvem, em formato compacto. Funções puras (sem tela, banco ou rede).
//
// Contagem:  "codigo:quantidade;codigo:quantidade;"
// Produtos:  uma linha por SKU com 4 colunas: sku <TAB> nome <TAB> grupo <TAB> códigos
// Não existe campo para preço nem estoque — e as regras do Firestore recusam qualquer outro formato.

const escCodigo = (s) => String(s).replace(/[%:;,*\t\n\r]/g, (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`);
const desescCodigo = (s) => s.replace(/%([0-9a-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const semQuebra = (s) => String(s ?? '').replace(/[\t\n\r]+/g, ' ');

export function codificarQuantidades(pares) {
  return pares
    .filter(([codigo, qtd]) => codigo && Number.isFinite(Number(qtd)) && Number(qtd) !== 0)
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([codigo, qtd]) => `${escCodigo(codigo)}:${Math.round(Number(qtd) * 1000) / 1000};`)
    .join('');
}

export function decodificarQuantidades(texto) {
  return String(texto || '').split(';').filter(Boolean).map((par) => {
    const i = par.indexOf(':');
    return [desescCodigo(par.slice(0, i)), Number(par.slice(i + 1))];
  });
}

// itens = linhas da store 'itens' de uma sessão.
export function separarItens(itens) {
  const skus = new Map();
  const desconhecidos = new Map();
  for (const i of itens) {
    if (!i.qtd) continue;
    if (String(i.chave).startsWith('DESCONHECIDO:')) desconhecidos.set(i.ean, (desconhecidos.get(i.ean) || 0) + i.qtd);
    else skus.set(i.sku, (skus.get(i.sku) || 0) + i.qtd);
  }
  return { skus: [...skus], desconhecidos: [...desconhecidos] };
}

// produtos = linhas da base local (uma por código); correcoes = códigos corrigidos pelo gestor.
// Devolve as linhas da base operacional: sem custo, sem venda, sem estoque.
export function linhasOperacionais(produtos, correcoes = []) {
  const porSku = new Map();
  const usados = new Set();
  for (const p of produtos) {
    const linha = porSku.get(p.sku) || { sku: p.sku, nome: p.descricao || '', grupo: p.grupoLinha || '', repetido: !!p.codigoRepetido, codigos: [] };
    if (!p.ean.startsWith('SEM-EAN:')) {
      linha.codigos.push(escCodigo(p.ean) + (p.eanRepetido ? '*' : ''));
      usados.add(p.ean);
    }
    porSku.set(p.sku, linha);
  }
  for (const c of correcoes) {
    const linha = porSku.get(c.sku);
    if (linha && !usados.has(c.ean)) { linha.codigos.push(escCodigo(c.ean)); usados.add(c.ean); }
  }
  return [...porSku.values()]
    .sort((a, b) => (a.sku < b.sku ? -1 : a.sku > b.sku ? 1 : 0))
    .map((l) => `${escCodigo(l.sku)}\t${semQuebra(l.nome)}\t${semQuebra(l.grupo)}\t${[...(l.repetido ? ['*'] : []), ...l.codigos.sort()].join(',')}\n`);
}

// Volta a ser a store 'produtos' no computador da loja (custo e venda ficam vazios).
export function produtosDasLinhas(texto) {
  const produtos = [];
  let skus = 0;
  let codigos = 0;
  for (const linha of String(texto).split('\n')) {
    if (!linha) continue;
    const [sku, nome, grupo, lista] = linha.split('\t');
    const partes = lista ? lista.split(',') : [];
    const repetido = partes[0] === '*';
    const eans = repetido ? partes.slice(1) : partes;
    const dados = { sku: desescCodigo(sku), descricao: nome, grupoLinha: grupo, codigoRepetido: repetido, custo: null, venda: null, estoque: 0 };
    skus++;
    if (!eans.length) produtos.push({ ...dados, ean: `SEM-EAN:${dados.sku}`, eanRepetido: false });
    for (const e of eans) {
      const marcado = e.endsWith('*');
      produtos.push({ ...dados, ean: desescCodigo(marcado ? e.slice(0, -1) : e), eanRepetido: marcado });
      codigos++;
    }
  }
  return { produtos, skus, codigos };
}
