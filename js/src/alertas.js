// Alertas do Painel — SÓ AVISAM. Funções puras: o Painel entrega o que viu e recebe a lista de avisos.
// Funcionam apenas com o Painel aberto (plano gratuito: nada roda em servidor).

export const PADRAO = {
  minutosParado: 10,        // computador sem bipar há mais que isso
  minutosPendentes: 5,      // leituras esperando envio há mais que isso
  unidadesSuspeitas: 100,   // de uma vez, num só produto
  repeticoesSuspeitas: 20,  // o mesmo produto, em 1 minuto
  janelaMs: 60000,
};

export class Monitor {
  constructor() {
    this.ultima = new Map();       // "sessao|sku" -> quantidade vista da última vez
    this.janela = new Map();       // "sessao|sku" -> [{t, qtd}] do último minuto
    this.pendentesDesde = new Map(); // uid de computador -> quando passou a ter leituras esperando
    this.eventos = new Map();      // chave -> alerta de evento (fica até o "Entendi")
    this.sessoesVistas = new Set(); // sessões que já apareciam numa amostra anterior
    this.primeira = true;
  }

  // sessoes: [{ id, dispositivo, setor, itens: [{sku, qtd}] }]; dispositivos: [{ uid, nome, pendentes }]
  // Devolve os alertas de EVENTO novos desta amostra (quantidade suspeita).
  amostrar(agora, sessoes, dispositivos, config = PADRAO) {
    const novos = [];
    const vistos = new Set();
    sessoes.forEach((s) => s.itens.forEach((i) => {
      const k = `${s.id}|${i.sku}`;
      vistos.add(k);
      // produto novo numa sessão que já conhecíamos: começou do zero agora
      const novoNaSessao = !this.primeira && this.sessoesVistas.has(s.id) && !this.ultima.has(k);
      const antes = novoNaSessao ? 0 : this.ultima.get(k);
      this.ultima.set(k, i.qtd);
      const hist = (this.janela.get(k) || (novoNaSessao ? [{ t: agora - 1, qtd: 0 }] : [])).filter((h) => agora - h.t <= config.janelaMs);
      hist.push({ t: agora, qtd: i.qtd });
      this.janela.set(k, hist);
      if (this.primeira || antes === undefined) return; // o que já estava lá ao abrir não é "novidade"
      const salto = i.qtd - antes;
      const nome = `${s.dispositivo || 'Computador'} (${s.setor || 'sem setor'})`;
      if (salto >= config.unidadesSuspeitas) {
        this._evento(novos, `salto|${k}|${agora}`, 'quantidade', `${nome}: o produto ${i.sku} subiu ${salto} unidades de uma vez. Confira se não foi engano de digitação.`);
      }
      const ganho = i.qtd - hist[0].qtd;
      if (ganho > config.repeticoesSuspeitas && salto > 0 && salto < config.unidadesSuspeitas) {
        const chave = `rep|${k}|${Math.floor(agora / config.janelaMs)}`;
        if (![...this.eventos.keys()].some((c) => c.startsWith(`rep|${k}|`) && agora - this.eventos.get(c).quando < config.janelaMs * 2)) {
          this._evento(novos, chave, 'quantidade', `${nome}: o produto ${i.sku} foi lido ${ganho} vezes em 1 minuto. Confira se o leitor não está repetindo.`);
        }
      }
    }));
    sessoes.forEach((s) => this.sessoesVistas.add(s.id));
    [...this.ultima.keys()].forEach((k) => { if (!vistos.has(k)) { this.ultima.delete(k); this.janela.delete(k); } });

    dispositivos.forEach((d) => {
      if (d.pendentes > 0) { if (!this.pendentesDesde.has(d.uid)) this.pendentesDesde.set(d.uid, agora); } else this.pendentesDesde.delete(d.uid);
    });
    [...this.pendentesDesde.keys()].forEach((u) => { if (!dispositivos.some((d) => d.uid === u)) this.pendentesDesde.delete(u); });
    this.primeira = false;
    return novos;
  }

  _evento(novos, chave, tipo, texto) {
    if (this.eventos.has(chave)) return;
    const a = { chave, tipo, texto, nivel: 'atencao', quando: Date.now() };
    this.eventos.set(chave, a);
    novos.push(a);
  }

  // Alertas de ESTADO (valem enquanto a situação durar) + os de evento ainda não dispensados.
  avaliar({ agora, dispositivos, sessoes, vendasMaiores = [], semContagem = [], haContagem = false, config = PADRAO }) {
    const lista = [];
    dispositivos.forEach((d) => {
      const minhas = sessoes.filter((s) => (s.uid ? s.uid === d.uid : s.dispositivo === d.nome) && s.status !== 'finalizada');
      const ultima = minhas.map((s) => (s.ultimaLeitura ? new Date(s.ultimaLeitura).getTime() : 0)).sort((a, b) => a - b).pop() || 0;
      if (minhas.length && ultima && agora - ultima > config.minutosParado * 60000) {
        lista.push({ chave: `parado|${d.uid}`, tipo: 'parado', nivel: 'atencao', texto: `${d.nome} está há ${Math.round((agora - ultima) / 60000)} min sem bipar. Veja se está tudo bem por lá.` });
      }
      const desde = this.pendentesDesde.get(d.uid);
      if (desde && agora - desde > config.minutosPendentes * 60000) {
        lista.push({ chave: `pendente|${d.uid}`, tipo: 'pendente', nivel: 'atencao', texto: `${d.nome} tem ${d.pendentes} leitura${d.pendentes > 1 ? 's' : ''} esperando envio há mais de ${config.minutosPendentes < 1 ? 'alguns segundos' : `${config.minutosPendentes} min`}. Confira a internet dele.` });
      }
    });
    if (vendasMaiores.length) {
      lista.push({ chave: `vendas|${vendasMaiores.map((v) => v.chave).sort().join(',')}`, tipo: 'vendas', nivel: 'atencao',
        texto: `${vendasMaiores.length} produto${vendasMaiores.length > 1 ? 's' : ''} com venda maior que a contagem (${vendasMaiores.slice(0, 3).map((v) => v.sku || v.codigo || v.chave).join(', ')}${vendasMaiores.length > 3 ? '…' : ''}). Veja a lista “Vendas maiores que a contagem”.` });
    }
    if (haContagem && semContagem.length) {
      lista.push({ chave: `faltando|${semContagem.map((g) => g.grupo).sort().join(',')}`, tipo: 'faltando', nivel: 'info',
        texto: `Faltando contar: ${semContagem.slice(0, 6).map((g) => g.grupo).join(', ')}${semContagem.length > 6 ? ` e mais ${semContagem.length - 6}` : ''}.` });
    }
    return [...lista, ...this.eventos.values()];
  }
}
