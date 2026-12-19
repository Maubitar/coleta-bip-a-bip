// Venda durante o balanço — contas e formatos, só funções puras (sem tela, banco ou rede).
//
// A conta é uma só e não depende de hora nem de ordem:
//     Final = Contado − Vendido        (por SKU, somando todos os computadores e todas as sessões)
// Final nunca fica negativo: se vendeu mais do que contou, o Final é 0 e o SKU vai para a lista
// "Vendas maiores que a contagem". O estoque do Onepet NÃO entra em nenhuma conta daqui.
//
// Um registro de venda tem: chave (SKU, ou DESCONHECIDO:código), qtd, cupom (opcional) e ts (hora,
// só para consulta). Para a nuvem vai só isso — nenhum valor em R$.

export const PREFIXO_DESCONHECIDO = 'DESCONHECIDO:';
export const ehDesconhecido = (chave) => String(chave).startsWith(PREFIXO_DESCONHECIDO);
export const codigoDoDesconhecido = (chave) => String(chave).slice(PREFIXO_DESCONHECIDO.length);

const arredondar = (n) => Math.round(Number(n) * 1000) / 1000;

// Número do cupom: só letras, números, espaço e . _ / -  (até 30 caracteres).
export function limparCupom(valor) {
  return String(valor ?? '').replace(/[^\p{L}\p{N} ._/-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 30);
}

// Quantidade digitada: aceita vírgula. Volta null quando não é um número maior que zero.
export function lerQuantidadeVenda(valor) {
  const s = String(valor ?? '').trim().replace(',', '.');
  if (!/^\d{1,9}(\.\d{1,3})?$/.test(s)) return null;
  const n = Number(s);
  return n > 0 ? n : null;
}

// ---------- formato da nuvem: "chave|quantidade|cupom|hora;" ----------
const esc = (s) => String(s ?? '').replace(/[%|;\t\n\r]/g, (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`);
const desesc = (s) => s.replace(/%([0-9a-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));

export function codificarVendas(registros) {
  return registros
    .filter((r) => r && r.chave && Number.isFinite(Number(r.qtd)) && Number(r.qtd) !== 0)
    .map((r) => `${esc(r.chave)}|${arredondar(r.qtd)}|${esc(limparCupom(r.cupom))}|${Math.max(0, Math.trunc(Number(r.ts) || 0))};`)
    .join('');
}

export function decodificarVendas(texto) {
  return String(texto || '').split(';').filter(Boolean).map((parte) => {
    const [chave, qtd, cupom, ts] = parte.split('|');
    return { chave: desesc(chave), qtd: Number(qtd), cupom: desesc(cupom || ''), ts: Number(ts) || 0 };
  });
}

// Registros guardados no computador (com os "desfazer" no meio) -> só os que valem.
export function vendasAtivas(registros) {
  const desfeitos = new Set(registros.filter((r) => r.tipo === 'desfazer').map((r) => r.revertsId));
  return registros.filter((r) => r.tipo === 'venda' && !desfeitos.has(r.id));
}

// ---------- a conta ----------
const compararTexto = (a, b) => String(a).localeCompare(String(b), 'pt-BR', { numeric: true });

// sessoes: [{ id, setor, operador, dispositivo, itens: [{ sku, qtd, ... }], vendas: [{ chave, qtd, cupom, ts }] }]
// Devolve as mesmas sessões com a quantidade já descontada (qtd = Final; bruto = o que foi contado),
// e o resumo por chave. O desconto é tirado das sessões na ordem em que vêm, só para dividir o
// Final por setor — o total por SKU é sempre Contado − Vendido.
export function aplicarVendas(sessoes) {
  const vendido = new Map();
  const registros = [];
  sessoes.forEach((s) => (s.vendas || []).forEach((v) => {
    vendido.set(v.chave, arredondar((vendido.get(v.chave) || 0) + v.qtd));
    registros.push({ ...v, sessaoId: s.id, setor: s.setor, operador: s.operador, dispositivo: s.dispositivo });
  }));

  const contado = new Map();
  sessoes.forEach((s) => s.itens.forEach((i) => { if (i.sku && i.qtd) contado.set(i.sku, arredondar((contado.get(i.sku) || 0) + i.qtd)); }));

  const restante = new Map();
  vendido.forEach((v, chave) => {
    if (ehDesconhecido(chave)) return;
    const c = contado.get(chave) || 0;
    if (c > 0 && v > 0) restante.set(chave, Math.min(v, c));
  });

  const sessoesFinais = sessoes.map((s) => ({
    ...s,
    itens: s.itens.map((i) => {
      const falta = restante.get(i.sku) || 0;
      if (!i.sku || !falta || !(i.qtd > 0)) return { ...i, bruto: i.qtd };
      const tira = Math.min(falta, i.qtd);
      restante.set(i.sku, arredondar(falta - tira));
      return { ...i, bruto: i.qtd, qtd: arredondar(i.qtd - tira) };
    }),
  }));
  return { sessoes: sessoesFinais, vendido, contado, registros };
}

// Final de uma chave: nunca negativo por causa de venda (contagem negativa fica como está).
export const finalDe = (contado, vendido) => (contado > 0 ? Math.max(arredondar(contado - vendido), 0) : contado);

// Linhas das duas listas novas. 'descricoes' = Map chave -> { descricao, grupoLinha, codigos }.
// 'desconhecidosContados' = Map código -> quantidade contada (códigos que não estão na base).
export function listasDeVendas({ vendido, contado, registros }, descricoes = new Map(), desconhecidosContados = new Map()) {
  const porChave = new Map();
  registros.forEach((r) => {
    const x = porChave.get(r.chave) || { cupons: new Set(), registros: 0, ultima: 0 };
    if (r.cupom) x.cupons.add(r.cupom);
    x.registros++;
    x.ultima = Math.max(x.ultima, r.ts || 0);
    porChave.set(r.chave, x);
  });

  const linhas = [];
  vendido.forEach((v, chave) => {
    if (!(v > 0) && !(v < 0)) return;
    const desconhecido = ehDesconhecido(chave);
    const info = descricoes.get(chave) || {};
    const c = desconhecido ? (desconhecidosContados.get(codigoDoDesconhecido(chave)) || 0) : (contado.get(chave) || 0);
    const x = porChave.get(chave);
    linhas.push({
      chave, sku: desconhecido ? '(desconhecido)' : chave, codigo: desconhecido ? codigoDoDesconhecido(chave) : (info.codigos || ''),
      nome: desconhecido ? 'Código que não está na base' : (info.descricao || ''), grupo: info.grupoLinha || '',
      contado: c, vendido: v, final: finalDe(c, v), diferenca: v > Math.max(c, 0) ? arredondar(v - Math.max(c, 0)) : 0,
      cupons: [...x.cupons].sort(compararTexto), registros: x.registros, ultima: x.ultima, desconhecido,
    });
  });
  linhas.sort((a, b) => compararTexto(a.sku, b.sku) || compararTexto(a.codigo, b.codigo));
  return { vendas: linhas, maiores: linhas.filter((l) => l.diferenca > 0).sort((a, b) => b.diferenca - a.diferenca || compararTexto(a.sku, b.sku)) };
}

// ---------- CSV (sem nenhum valor em R$) ----------
const campoCSV = (v) => {
  let s = typeof v === 'number' ? String(arredondar(v)).replace('.', ',') : String(v ?? '');
  if (typeof v !== 'number' && /^[=+\-@]/.test(s)) s = `'${s}`; // nome que começa com "=" não vira fórmula
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const texto = (codigo) => (codigo ? `="${String(codigo).replace(/"/g, '')}"` : '');

export const COLUNAS_CSV_VENDAS = ['SKU', 'Código de barras', 'Nome', 'Grupo', 'Contado', 'Vendido', 'Final', 'Diferença', 'Cupons'];
export function csvDeVendas(linhas) {
  const corpo = linhas.map((l) => [texto(l.desconhecido ? '' : l.sku), texto(l.codigo), l.nome, l.grupo, l.contado, l.vendido, l.final, l.diferenca, l.cupons.join(' / ')]
    .map((c, i) => (i === 1 || i === 0 ? c : campoCSV(c))).join(';'));
  return `${COLUNAS_CSV_VENDAS.join(';')}\r\n${corpo.join('\r\n')}${corpo.length ? '\r\n' : ''}`;
}
