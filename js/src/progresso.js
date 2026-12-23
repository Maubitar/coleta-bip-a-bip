// Progresso e ritmo do balanço — funções puras (sem tela, sem banco, sem relógio próprio).
// Sem dados suficientes devolvem null: a tela mostra "calculando…" e nunca um número inventado.

// Quanto da lista de produtos já foi contado, no geral e por grupo.
// produtos: linhas da base (uma por código; o mesmo SKU pode repetir). skusContados: Set de SKUs.
export function progressoDaLista(produtos, skusContados) {
  const porSku = new Map();
  produtos.forEach((p) => { if (!porSku.has(p.sku)) porSku.set(p.sku, (p.grupoLinha || '').trim() || 'Sem grupo'); });
  const grupos = new Map();
  let contados = 0;
  porSku.forEach((grupo, sku) => {
    const g = grupos.get(grupo) || { grupo, total: 0, contados: 0 };
    g.total++;
    if (skusContados.has(sku)) { g.contados++; contados++; }
    grupos.set(grupo, g);
  });
  const total = porSku.size;
  const lista = [...grupos.values()].map((g) => ({ ...g, pct: g.total ? (g.contados / g.total) * 100 : 0 }))
    .sort((a, b) => String(a.grupo ?? '').localeCompare(String(b.grupo ?? ''), 'pt-BR'));
  return { total, contados, pct: total ? (contados / total) * 100 : null, grupos: lista, semContagem: lista.filter((g) => g.contados === 0) };
}

export const JANELA_MS = 6 * 60000;       // ritmo = o que aconteceu nos últimos 6 minutos
export const MINIMO_RITMO_MS = 2 * 60000; // menos que isso de dados: "calculando…"
export const MINIMO_PREVISAO_MS = 4 * 60000;

// Guarda amostras (momento, unidades de cada computador, SKUs contados) e calcula o ritmo.
export class Ritmo {
  constructor(amostras = []) { this.amostras = amostras; }

  registrar(t, porAparelho, skus) {
    const ultima = this.amostras[this.amostras.length - 1];
    if (ultima && t - ultima.t < 5000) return; // amostras coladas não ajudam
    this.amostras.push({ t, porAparelho, skus });
    const corte = t - 3 * JANELA_MS;
    while (this.amostras.length > 2 && this.amostras[0].t < corte) this.amostras.shift();
  }

  // Amostra mais antiga ainda dentro da janela (em relação à última).
  _inicio() {
    const fim = this.amostras[this.amostras.length - 1];
    if (!fim) return null;
    return this.amostras.find((a) => fim.t - a.t <= JANELA_MS && a !== fim) || null;
  }

  // Bips por minuto de um computador, ou null se ainda não dá para saber.
  bipsPorMinuto(uid) {
    const fim = this.amostras[this.amostras.length - 1];
    const ini = this._inicio();
    if (!fim || !ini || fim.t - ini.t < MINIMO_RITMO_MS) return null;
    const antes = ini.porAparelho[uid];
    const depois = fim.porAparelho[uid];
    if (antes === undefined || depois === undefined) return null;
    return Math.max(depois - antes, 0) / ((fim.t - ini.t) / 60000);
  }

  // Quando acaba, pelo ritmo de produtos NOVOS contados. Devolve { minutos, aprox } ou null.
  previsao(totalLista, contados) {
    const fim = this.amostras[this.amostras.length - 1];
    const ini = this._inicio();
    if (!fim || !ini || fim.t - ini.t < MINIMO_PREVISAO_MS) return null;
    const novos = fim.skus - ini.skus;
    const faltam = totalLista - contados;
    if (faltam <= 0) return { minutos: 0 };
    if (novos <= 0) return null;
    return { minutos: faltam / (novos / ((fim.t - ini.t) / 60000)) };
  }
}
