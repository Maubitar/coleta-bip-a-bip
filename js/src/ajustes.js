// Ajustes manuais da contagem (F2 e "marcar um item"): quem mexeu em qual item, de quanto para quanto.
// A contagem em si não muda: os ajustes são só lidos do registro (log) deste computador e vão para a
// nuvem num documento à parte (sem preço), para o gestor ver no Painel.
import { definirQuantidadeManual, mudarConfig } from './db.js';

// Mesmo caminho do F2 (definirQuantidadeManual), anotando que a sessão tem ajustes.
export async function ajustarItem(sessaoId, chave, valor, modo, meta) {
  const resultado = await definirQuantidadeManual(sessaoId, chave, valor, modo, meta);
  await mudarConfig('sessoesComAjuste', {}, (m) => ({ ...m, [sessaoId]: true }));
  return resultado;
}

// Do registro da sessão (em ordem): cada ajuste manual que não foi desfeito, com a quantidade de
// antes e a de depois. Soma na ordem do registro, então bate com o que a tela mostrou.
export function ajustesDoLog(log) {
  const desfeitos = new Set(log.filter((r) => r.origem === 'undo' && r.revertsId != null).map((r) => r.revertsId));
  const soma = new Map();
  const lista = [];
  for (const r of log) {
    if (!r.chave || !Number.isFinite(r.delta)) continue;
    const antes = soma.get(r.chave) || 0;
    const depois = antes + r.delta;
    soma.set(r.chave, depois);
    if (r.origem === 'manual' && !desfeitos.has(r.id)) lista.push({ chave: r.chave, de: antes, para: depois, ts: r.ts });
  }
  return lista;
}

const limpo = (t) => String(t).replace(/[;|%]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`);
const num = (n) => String(Math.round(n * 1e6) / 1e6);

export function codificarAjustes(lista) {
  return lista.map((a) => `${limpo(a.chave).slice(0, 150)}|${num(a.de)}|${num(a.para)}|${String(a.ts || '').replace(/[;|]/g, '').slice(0, 40)};`).join('');
}

export function decodificarAjustes(texto) {
  return String(texto || '').split(';').filter(Boolean).map((p) => {
    const [chave, de, para, ts] = p.split('|');
    return { chave: decodeURIComponent(chave), de: Number(de), para: Number(para), ts: ts || '' };
  });
}
