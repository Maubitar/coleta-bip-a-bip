// "Aguardando lista": códigos bipados antes de a lista de produtos chegar ficam guardados como
// desconhecidos na contagem (nada é alterado lá). Na hora de somar, o computador do gestor
// reconhece sozinho os que já estão na lista dele — função pura, sem tela e sem banco.
// Só mexe em quantidade de SKU e de venda; nunca em preço (o valor sai da base, no Dashboard).
import { limparCodigo, variacoesDeCodigo } from './leitura.js';
import { PREFIXO_DESCONHECIDO, ehDesconhecido, codigoDoDesconhecido } from './vendas.js';

// Cria "código -> produto" uma vez e devolve a função que resolve um código (igual à contagem:
// código exato, ou a variação com/sem zero à esquerda quando só um produto combina).
export function criarResolvedor(produtos = []) {
  const porCodigo = new Map();
  const repetido = new Set();
  produtos.forEach((p) => {
    const cod = String(p.ean);
    if (cod.startsWith('SEM-EAN:')) return;
    if (porCodigo.has(cod) && porCodigo.get(cod).sku !== p.sku) repetido.add(cod);
    if (!porCodigo.has(cod)) porCodigo.set(cod, p);
  });
  const procurar = (cod) => (repetido.has(cod) ? null : porCodigo.get(cod) || null);
  return (bruto) => {
    const codigo = limparCodigo(bruto);
    if (!codigo || porCodigo.size === 0) return null;
    const exato = procurar(codigo);
    if (exato) return exato;
    const achados = variacoesDeCodigo(codigo).map(procurar).filter(Boolean);
    return achados.length && new Set(achados.map((a) => a.sku)).size === 1 ? achados[0] : null;
  };
}

// sessoes: [{ itens: [{sku, qtd, ...}], desconhecidos: [{ean, qtd}], vendas: [{chave, ...}] }]
// desconhecidos: lista solta [{ean, qtd}] (como o Dashboard recebe)
// Devolve { sessoes, desconhecidos, reconhecidos } com o que já deu para reconhecer.
export function reconhecerPelaLista(sessoes, produtos, desconhecidos = []) {
  const resolver = criarResolvedor(produtos);
  let reconhecidos = 0;
  const cache = new Map();
  const achar = (codigo) => {
    if (!cache.has(codigo)) cache.set(codigo, resolver(codigo));
    return cache.get(codigo);
  };
  const saida = sessoes.map((s) => {
    const sobram = [];
    const novos = [];
    (s.desconhecidos || []).forEach((d) => {
      const p = achar(d.ean);
      if (!p || !d.qtd) { sobram.push(d); return; }
      reconhecidos += d.qtd;
      novos.push({ sku: p.sku, descricao: p.descricao || '', qtd: d.qtd, ean: d.ean });
    });
    const vendas = (s.vendas || []).map((v) => {
      if (!ehDesconhecido(v.chave)) return v;
      const p = achar(codigoDoDesconhecido(v.chave));
      return p ? { ...v, chave: p.sku } : v;
    });
    if (!novos.length && vendas.every((v, i) => v === (s.vendas || [])[i])) return s;
    return { ...s, itens: [...s.itens, ...novos], desconhecidos: sobram, vendas };
  });
  const restantes = desconhecidos.filter((d) => !achar(d.ean));
  return { sessoes: saida, desconhecidos: restantes, reconhecidos };
}

export { PREFIXO_DESCONHECIDO };
