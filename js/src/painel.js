// Painel ao vivo do gestor: quem está contando, onde, e a soma automática. Só quantidades — os
// valores em R$ ficam no Dashboard, calculados neste computador com a base local.
import './swRegistro.js';
import qrcode from 'qrcode-generator';
import { montarGateSenha } from './authGate.js';
import { obterProdutosComCorrecoes, listarCorrecoes, getConfig } from './db.js';
import { carregarConsolidadoAutomatico } from './fontes.js';
import { mapaBase, avisosContagem, formatarQtd, textoSetores, resumirVendas } from './analise.js';
import { mostrarBlocoVendas } from './listaVendas.js';
import { chaveTexto } from './leitura.js';
import { formatarDataHora, escapar as esc } from './util.js';
import { toast, confirmar } from './ui.js';
import { ligarComputador } from './parearTela.js';
import { URL_PUBLICADA } from './swRegistro.js';
import { reconhecerPelaLista } from './reconhecer.js';
import { progressoDaLista, Ritmo } from './progresso.js';
import { Monitor, PADRAO } from './alertas.js';
import { linkDaLoja } from './parearLink.js';
import { tocarBip } from './util.js';

const SEM_CONTATO_MS = 150000; // a presença é renovada a cada minuto
const PARADO_MS = 5 * 60000;
const MAX_LINHAS = 300;

const $ = (id) => document.getElementById(id);
const nuvem = window.BipNuvem;
let liberado = false;
let base = new Map();
let produtos = [];
let dados = null;
let codigoDesenhado = '';

// ---- avisos (só avisam), ritmo e progresso: tudo calculado aqui, com o Painel aberto ----
const CHAVE_CFG = 'bipabip_painel_alertas';
const CHAVE_RITMO = 'bipabip_painel_ritmo';
const CHAVE_ENTENDI = 'bipabip_painel_entendi';
const lerJson = (armazem, chave, padrao) => { try { return JSON.parse(armazem.getItem(chave)) || padrao; } catch (_) { return padrao; } };
const cfg = { ...PADRAO, som: false, vibrar: false, ...lerJson(localStorage, CHAVE_CFG, {}) };
const monitor = new Monitor();
const ritmo = new Ritmo(lerJson(sessionStorage, CHAVE_RITMO, []));
const dispensados = new Set(lerJson(sessionStorage, CHAVE_ENTENDI, []));
const jaAvisados = new Set();
const guardarCfg = () => localStorage.setItem(CHAVE_CFG, JSON.stringify({ minutosParado: cfg.minutosParado, minutosPendentes: cfg.minutosPendentes, som: cfg.som, vibrar: cfg.vibrar }));
window.__painelMonitor = monitor; // só para os testes automáticos

async function carregarBase() {
  produtos = await obterProdutosComCorrecoes();
  base = mapaBase(produtos);
}

montarGateSenha({
  onLiberado: async () => {
    $('view-painel').classList.remove('hidden');
    liberado = true;
    await carregarBase();
    await conferirCorrecoes(); // guarda o estado inicial das correções
    if (nuvem) await nuvem.pronto;
    await atualizar();
  },
});

const haQuanto = (ms) => {
  const min = Math.round(ms / 60000);
  if (min < 1) return 'menos de 1 min';
  return min < 90 ? `${min} min` : `${Math.round(min / 60)} h`;
};
const unidades = (s) => s.itens.reduce((a, i) => a + i.qtd, 0) + (s.desconhecidos || []).reduce((a, d) => a + d.qtd, 0);
const hora = (iso) => (iso ? formatarDataHora(iso).slice(0, 16) : '—');

async function atualizar() {
  if (!liberado) return;
  const configurada = !!(nuvem && nuvem.configurada);
  const logado = configurada && (nuvem.gestor.ativo || nuvem.gestor.pausado);
  $('semNuvem').classList.toggle('hidden', configurada);
  $('cardConta').classList.toggle('hidden', !configurada || logado);
  $('painel').classList.toggle('hidden', !logado);
  if (!logado) {
    if (configurada && nuvem.gestor.erro) $('contaErro').textContent = nuvem.gestor.erro;
    return;
  }
  dados = await carregarConsolidadoAutomatico();
  const g = nuvem.gestor;
  $('infoConta').textContent = `Conta: ${g.email}`;
  desenharCodigo(g.codigo);
  $('ligarEste').classList.toggle('hidden', !!nuvem.situacao.aparelho);
  await desenharBase();
  if (!dados) return;

  $('nomeBalanco').textContent = dados.balanco.nome;
  $('infoBalanco').textContent = `Aberto em ${hora(dados.balanco.iniciadoEm)} · última atualização: ${dados.atualizadoEm ? formatarDataHora(dados.atualizadoEm) : 'aguardando'}`;

  const agora = Date.now();
  // códigos bipados antes de a lista chegar ("aguardando lista"): reconhecidos aqui, com a lista do gestor
  const reconhecido = reconhecerPelaLista(dados.sessoes, produtos, []);
  const sessoes = reconhecido.sessoes;
  // Contado − Vendido = Final (venda durante o balanço), por SKU, somando todos os computadores
  const { descontado, vendas } = resumirVendas(sessoes, produtos, sessoes.flatMap((s) => s.desconhecidos || []));
  const porSku = new Map();
  descontado.sessoes.forEach((s) => s.itens.forEach((i) => {
    const linha = porSku.get(i.sku) || { sku: i.sku, total: 0, contado: 0, vendido: descontado.vendido.get(i.sku) || 0, origem: new Map() };
    linha.total += i.qtd;
    linha.contado += i.bruto;
    const origem = `${s.setor} [${s.dispositivo}]`;
    linha.origem.set(origem, (linha.origem.get(origem) || 0) + i.bruto);
    porSku.set(i.sku, linha);
  }));
  descontado.vendido.forEach((v, chave) => {
    if (!chave.startsWith('DESCONHECIDO:') && !porSku.has(chave)) porSku.set(chave, { sku: chave, total: 0, contado: 0, vendido: v, origem: new Map() });
  });
  mostrarBlocoVendas([$('blocoVendasPainel')], { vendas });
  $('kUnidades').textContent = formatarQtd(sessoes.reduce((a, s) => a + unidades(s), 0));
  const skusContados = new Set([...porSku.values()].filter((l) => l.contado !== 0).map((l) => l.sku));
  $('kSkus').textContent = formatarQtd(skusContados.size);
  $('kVendas').textContent = formatarQtd(descontado.registros.length);
  const progresso = progressoDaLista(produtos, skusContados);
  $('kPct').textContent = progresso.pct === null ? '—' : `${Math.floor(progresso.pct)}%`;

  // computadores
  const comContato = dados.dispositivos.filter((d) => agora - d.vistoEm < SEM_CONTATO_MS);
  $('kOnline').textContent = `${comContato.length} de ${dados.dispositivos.length}`;
  const avisos = [];
  const porAparelho = {};
  dados.dispositivos.forEach((d) => {
    porAparelho[d.uid] = sessoes.filter((s) => (s.uid ? s.uid === d.uid : s.dispositivo === d.nome)).reduce((a, s) => a + unidades(s), 0);
  });
  ritmo.registrar(agora, porAparelho, skusContados.size);
  sessionStorage.setItem(CHAVE_RITMO, JSON.stringify(ritmo.amostras));
  const textoRitmo = (uid) => { const r = ritmo.bipsPorMinuto(uid); return r === null ? 'calculando…' : `${r.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} por min`; };
  const cartoesAparelhos = [];
  $('tAparelhos').innerHTML = dados.dispositivos.slice().sort((a, b) => a.nome.localeCompare(b.nome)).map((d) => {
    const minhas = sessoes.filter((s) => (s.uid ? s.uid === d.uid : s.dispositivo === d.nome));
    const skus = new Set(minhas.flatMap((s) => s.itens.map((i) => i.sku)));
    const ultima = minhas.map((s) => s.ultimaLeitura || '').sort().pop() || '';
    const aberta = minhas.some((s) => s.status !== 'finalizada');
    const online = agora - d.vistoEm < SEM_CONTATO_MS;
    let situacao = 'Ligado, sem contagem aberta';
    let classe = '';
    if (!online) { situacao = `Sem contato há ${haQuanto(agora - d.vistoEm)}`; classe = aberta ? 'alerta' : ''; }
    else if (aberta && ultima && agora - new Date(ultima).getTime() > PARADO_MS) { situacao = `Parado há ${haQuanto(agora - new Date(ultima).getTime())}`; classe = 'atencao'; }
    else if (aberta) { situacao = 'Contando'; classe = 'ok'; }
    if (!online && aberta) avisos.push(`${d.nome} está sem contato com contagem aberta: pode haver leituras que ainda não chegaram.`);
    const total = minhas.reduce((a, s) => a + unidades(s), 0);
    cartoesAparelhos.push(`<div class="cartao-item"><div class="cartao-topo"><b>${esc(d.nome)}</b><span class="situacao ${classe}">${situacao}</span></div>
      <div class="cartao-grande">${formatarQtd(total)}<small> unidades</small></div>
      <div class="cartao-linhas"><span>${esc(d.setor || '—')} · ${esc(d.operador || '—')}</span><span>${skus.size} produtos · ${textoRitmo(d.uid)}</span><span>Última leitura: ${hora(ultima)}</span></div>
      <button class="ghost" data-remover="${esc(d.uid)}" data-nome="${esc(d.nome)}">Remover</button></div>`);
    return `<tr><td><b>${esc(d.nome)}</b></td><td>${esc(d.setor || '—')}</td><td>${esc(d.operador || '—')}</td><td>${skus.size}</td><td>${formatarQtd(total)}</td><td>${textoRitmo(d.uid)}</td><td>${hora(ultima)}</td><td><span class="situacao ${classe}">${situacao}</span></td><td><button class="ghost" data-remover="${esc(d.uid)}" data-nome="${esc(d.nome)}">Remover</button></td></tr>`;
  }).join('') || '<tr><td colspan="9">Nenhum computador ligado ainda. Use o link abaixo.</td></tr>';
  $('cartoesAparelhos').innerHTML = cartoesAparelhos.join('') || '<p class="nota">Nenhum computador ligado ainda. Use o link abaixo.</p>';
  document.querySelectorAll('[data-remover]').forEach((b) => b.addEventListener('click', async () => {
    if (!(await confirmar(`Remover ${b.dataset.nome}? Ele para de enviar até ser ligado de novo. O que já chegou continua na soma.`))) return;
    await nuvem.removerAparelho(b.dataset.remover).catch(() => toast('Não foi possível remover agora.', 'erro'));
  }));

  $('cartoesSessoes').innerHTML = sessoes.map((s) => `<div class="cartao-item"><div class="cartao-topo"><b>${esc(s.setor)}</b><span>${esc(s.status)}${s.fonte === 'zip' ? ' (.zip)' : ''}</span></div>
    <div class="cartao-grande">${formatarQtd(unidades(s))}<small> unidades</small></div>
    <div class="cartao-linhas"><span>${esc(s.operador)} · ${esc(s.dispositivo)}</span><span>${s.itens.length} produtos · última leitura ${hora(s.ultimaLeitura || s.fim)}</span></div></div>`).join('') || '<p class="nota">Nenhuma sessão neste balanço ainda.</p>';
  $('tSessoes').innerHTML = sessoes.map((s) => `<tr><td>${esc(s.setor)}</td><td>${esc(s.operador)}</td><td>${esc(s.dispositivo)}</td><td>${esc(s.status)}${s.fonte === 'zip' ? ' (.zip)' : ''}</td><td>${s.itens.length}</td><td>${formatarQtd(unidades(s))}</td><td>${hora(s.ultimaLeitura || s.fim)}</td></tr>`).join('') || '<tr><td colspan="7">Nenhuma sessão neste balanço ainda.</td></tr>';

  const termo = chaveTexto($('buscaConsolidado').value);
  const linhas = [...porSku.values()]
    .map((l) => ({ ...l, nome: (base.get(l.sku) || {}).descricao || '' }))
    .filter((l) => !termo || chaveTexto(l.sku).includes(termo) || chaveTexto(l.nome).includes(termo))
    .sort((a, b) => a.sku.localeCompare(b.sku, 'pt-BR', { numeric: true }));
  $('tConsolidado').innerHTML = linhas.slice(0, MAX_LINHAS).map((l) => `<tr><td>${esc(l.sku)}</td><td>${esc(l.nome)}</td><td>${formatarQtd(l.contado)}</td><td>${l.vendido ? formatarQtd(l.vendido) : '—'}</td><td><b>${formatarQtd(l.total)}</b></td><td>${esc(textoSetores(l.origem))}</td></tr>`).join('') || '<tr><td colspan="6">Nada contado ainda.</td></tr>';
  $('cartoesProdutos').innerHTML = linhas.slice(0, MAX_LINHAS).map((l) => `<div class="cartao-item"><div class="cartao-topo"><b>${esc(l.nome || l.sku)}</b><span>SKU ${esc(l.sku)}</span></div>
    <div class="cartao-grande">${formatarQtd(l.total)}<small> valem (Final)</small></div>
    <div class="cartao-linhas"><span>Contado ${formatarQtd(l.contado)}${l.vendido ? ` · Vendido ${formatarQtd(l.vendido)}` : ''}</span><span>${esc(textoSetores(l.origem))}</span></div></div>`).join('') || '<p class="nota">Nada contado ainda.</p>';
  $('notaConsolidado').textContent = linhas.length > MAX_LINHAS ? `Mostrando ${MAX_LINHAS} de ${linhas.length}. Use a busca; a lista completa sai no Dashboard.` : '';

  desenharProgresso(progresso, agora);
  desenharAlertas(agora, { sessoes, dispositivos: dados.dispositivos, vendas, progresso, haContagem: skusContados.size > 0 });
  avisos.push(...avisosContagem(sessoes, produtos));
  if (!base.size) avisos.unshift('Este computador não tem a base do Onepet: importe em Configurações para a lista ser enviada aos outros e para ver valores.');
  if (nuvem.gestor.erro) avisos.unshift(nuvem.gestor.erro);
  $('avisosPainel').innerHTML = avisos.length ? `<div class="aviso-base atencao">Vale conferir:<small>${avisos.map(esc).join('<br>')}</small></div>` : '';
}

function desenharProgresso(progresso, agora) {
  const barra = $('barraGeral');
  if (progresso.pct === null) {
    $('barraGeralCheia').style.width = '0%';
    $('textoProgresso').textContent = 'Este computador ainda não tem a lista de produtos (importe o CSV do Onepet em Configurações).';
    $('textoPrevisao').textContent = 'Previsão de término: calculando…';
    $('barrasGrupos').innerHTML = '';
    return;
  }
  barra.setAttribute('aria-valuenow', String(Math.floor(progresso.pct)));
  $('barraGeralCheia').style.width = `${progresso.pct}%`;
  $('textoProgresso').innerHTML = `<b>${Math.floor(progresso.pct)}%</b> da lista já foi contada: ${formatarQtd(progresso.contados)} de ${formatarQtd(progresso.total)} produtos.`;
  const prev = ritmo.previsao(progresso.total, progresso.contados);
  if (!prev) $('textoPrevisao').textContent = 'Previsão de término: calculando… (precisa de uns 4 minutos de contagem com o Painel aberto)';
  else if (prev.minutos === 0) $('textoPrevisao').textContent = 'Previsão de término: a lista toda já foi contada.';
  else {
    const fim = new Date(agora + prev.minutos * 60000);
    $('textoPrevisao').textContent = `Previsão de término: por volta de ${fim.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} (conta simples, pelo ritmo de produtos novos nos últimos minutos).`;
  }
  $('barrasGrupos').innerHTML = progresso.grupos.map((g) => `<div class="grupo-barra"><div class="grupo-topo"><span>${esc(g.grupo)}</span><b>${Math.floor(g.pct)}%</b></div>
    <div class="barra pequena"><div class="barra-cheia" style="width:${g.pct}%"></div></div></div>`).join('');
}

function desenharAlertas(agora, { sessoes, dispositivos, vendas, progresso, haContagem }) {
  monitor.amostrar(agora, sessoes, dispositivos, cfg);
  const todos = monitor.avaliar({
    agora, dispositivos, sessoes, vendasMaiores: vendas.maiores || [], semContagem: progresso.pct === null ? [] : progresso.semContagem, haContagem, config: cfg,
  });
  // um aviso de situação que já passou pode aparecer de novo no futuro: esquece o "Entendi" dele
  const ativos = new Set(todos.map((a) => a.chave));
  [...dispensados].forEach((c) => { if (!ativos.has(c)) dispensados.delete(c); });
  [...jaAvisados].forEach((c) => { if (!ativos.has(c)) jaAvisados.delete(c); });
  const visiveis = todos.filter((a) => !dispensados.has(a.chave));
  const novos = visiveis.filter((a) => !jaAvisados.has(a.chave));
  novos.forEach((a) => jaAvisados.add(a.chave));
  if (novos.length) {
    if (cfg.som) { try { tocarBip(false); } catch (_) { /* sem som neste aparelho */ } }
    if (cfg.vibrar && navigator.vibrate) navigator.vibrate([250, 120, 250]);
  }
  $('alertasPainel').innerHTML = visiveis.length
    ? `<div class="aviso-base atencao caixa-alertas" role="alert"><div class="alertas-titulo">${visiveis.length === 1 ? '1 aviso' : `${visiveis.length} avisos`}</div>${visiveis.map((a) => `<div class="alerta-linha" data-tipo="${esc(a.tipo)}"><span>${esc(a.texto)}</span><button class="ghost" data-entendi="${esc(a.chave)}">Entendi</button></div>`).join('')}</div>`
    : '';
  document.querySelectorAll('[data-entendi]').forEach((b) => b.addEventListener('click', () => {
    const chave = b.dataset.entendi;
    dispensados.add(chave);
    monitor.eventos.delete(chave);
    sessionStorage.setItem(CHAVE_ENTENDI, JSON.stringify([...dispensados]));
    atualizar();
  }));
}

function desenharCodigo(codigo) {
  if (!codigo || codigo === codigoDesenhado) return;
  codigoDesenhado = codigo;
  $('codigoPareamento').textContent = `${codigo.slice(0, 4)}-${codigo.slice(4)}`;
  const endereco = location.protocol === 'file:' ? URL_PUBLICADA : new URL('./', location.href).href;
  const link = linkDaLoja(codigo, endereco);
  $('linkLoja').value = link;
  const qr = qrcode(0, 'M');
  qr.addData(link);
  qr.make();
  $('qrPareamento').innerHTML = qr.createSvgTag({ cellSize: 5, margin: 8, scalable: true });
}

async function desenharBase() {
  const p = nuvem.gestor.publicacao;
  const info = await getConfig('baseImportInfo', null);
  $('btnPublicarMesmoAssim').classList.toggle('hidden', !(p && p.situacao === 'confirmar'));
  let texto;
  if (p && p.situacao === 'enviando') texto = `Enviando… parte ${p.parte} de ${p.partes}.`;
  else if (p && p.situacao === 'confirmar') texto = `ATENÇÃO: a base importada agora tem ${p.novos} produtos e a que está nos computadores tem ${p.produtos}. Confira se o arquivo é o certo.`;
  else if (p) texto = `Enviada: ${p.produtos.toLocaleString('pt-BR')} produtos, ${formatarDataHora(p.publicadoEm)}.`;
  else texto = info && info.origem !== 'nuvem' ? 'Verificando…' : 'Nenhuma base do Onepet importada neste computador ainda.';
  $('infoBase').textContent = texto;
}

$('btnEntrarNuvem').addEventListener('click', async (ev) => {
  $('contaErro').textContent = '';
  ev.target.disabled = true;
  try {
    await nuvem.entrarGestor($('inputEmailNuvem').value, $('inputSenhaNuvem').value);
    $('inputSenhaNuvem').value = '';
    await atualizar();
    // o computador do gestor também entra no balanço, para as contagens dele chegarem aos outros
    if (!nuvem.situacao.aparelho && nuvem.gestor.codigo) await ligarComputador(nuvem.gestor.codigo, { ehGestor: true });
  } catch (e) {
    $('contaErro').textContent = e.message;
  }
  ev.target.disabled = false;
  await atualizar();
});
$('inputSenhaNuvem').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') $('btnEntrarNuvem').click(); });
$('btnSairConta').addEventListener('click', async () => { await nuvem.sairGestor(); await atualizar(); });
$('btnLigarEste').addEventListener('click', async () => { await ligarComputador(nuvem.gestor.codigo, { ehGestor: true }); await atualizar(); });
$('btnNovoCodigo').addEventListener('click', async () => {
  if (!(await confirmar('Gerar outro código? O atual deixa de funcionar. Computadores já ligados continuam ligados.'))) return;
  await nuvem.gerarCodigo().catch(() => toast('Não foi possível gerar agora.', 'erro'));
});
$('btnNovoBalanco').addEventListener('click', async () => {
  if (!(await confirmar('Abrir um balanço NOVO? A soma recomeça do zero. Finalize antes as contagens abertas: o que for bipado nelas fica no balanço antigo, que sai desta tela (continua guardado na nuvem).'))) return;
  await nuvem.novoBalanco().then(() => toast('Balanço novo aberto.', '')).catch(() => toast('Não foi possível abrir agora (sem internet?).', 'erro'));
});
$('btnPublicarMesmoAssim').addEventListener('click', () => nuvem.publicarBase({ forcar: true }).catch(() => toast('Não foi possível enviar agora.', 'erro')));
$('buscaConsolidado').addEventListener('input', () => atualizar());
$('cfgParado').value = cfg.minutosParado;
$('cfgSom').checked = !!cfg.som;
$('cfgVibrar').checked = !!cfg.vibrar;
$('cfgParado').addEventListener('change', () => { const n = Math.round(Number($('cfgParado').value)); cfg.minutosParado = n >= 1 && n <= 120 ? n : PADRAO.minutosParado; $('cfgParado').value = cfg.minutosParado; guardarCfg(); atualizar(); });
$('cfgSom').addEventListener('change', () => { cfg.som = $('cfgSom').checked; guardarCfg(); if (cfg.som) { try { tocarBip(true); } catch (_) { /* sem som */ } } });
$('cfgVibrar').addEventListener('change', () => { cfg.vibrar = $('cfgVibrar').checked; guardarCfg(); if (cfg.vibrar && navigator.vibrate) navigator.vibrate(200); });
$('btnCopiarLink').addEventListener('click', async () => {
  const campo = $('linkLoja');
  try { await navigator.clipboard.writeText(campo.value); toast('Link copiado. Cole numa mensagem para quem vai contar.', ''); }
  catch (_) { campo.select(); toast('Selecionei o link: use Ctrl+C para copiar.', ''); }
});

let agendado = null;
const agendar = () => { clearTimeout(agendado); agendado = setTimeout(atualizar, 400); };
['bip:consolidado', 'bip:nuvem', 'bip:mudou'].forEach((e) => window.addEventListener(e, agendar));
window.addEventListener('bip:base-importada', async () => { await carregarBase(); agendar(); });
// Correção de código feita em outra tela/aba (Corrigir Código): ao voltar para o Painel, ou a cada
// 15 s com o Painel aberto, recalcula com a correção e republica a lista (publicarBase só envia
// se a lista mudou) para os computadores da loja receberem o código novo.
let assinaturaCorrecoes = null;
async function conferirCorrecoes() {
  if (!liberado) return;
  const c = await listarCorrecoes();
  const assinatura = `${c.length}|${c[0] ? c[0].data_correcao : ''}`;
  const mudou = assinaturaCorrecoes !== null && assinatura !== assinaturaCorrecoes;
  assinaturaCorrecoes = assinatura;
  if (!mudou) return;
  await carregarBase();
  if (nuvem) nuvem.publicarBase().catch((e) => console.warn('publicação:', e.message));
  agendar();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) conferirCorrecoes(); });
setInterval(async () => {
  if (document.hidden) return;
  await conferirCorrecoes();
  atualizar();
}, 15000); // "parado há X min" anda mesmo sem chegar leitura
