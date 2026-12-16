import './swRegistro.js';
import { importarProdutos, contarProdutos, obterTodosProdutos, getConfig, setConfig } from './db.js';
import { decodificar, lerTabela, nomeSeparador } from './leitura.js';
import { nomeDispositivoPadrao, formatarDataHora, formatarMoeda, escapar as esc } from './util.js';
import { toast, abrirModal } from './ui.js';
import { exportarBackupAgora } from './backup.js';
import { senhaGerenteConfigurada, definirSenhaGerente, verificarSenhaGerente } from './auth.js';
import { normalizarBaseProdutos } from './baseProdutos.js';
import { botaoLista, ligarBotoesDeLista } from './listaProblema.js';
import { renderizarStatusBase } from './statusBase.js';
import { montarGateSenha } from './authGate.js';

const CHAVE_DISPOSITIVO_LS = 'bipabip_maquina_id';

const n = (v) => Number(v || 0).toLocaleString('pt-BR');
const preco = (v, falta) => (v > 0 ? formatarMoeda(v) : falta);

function tabelaAmostra(amostra) {
  if (!amostra || !amostra.length) return '';
  return '<h3>Cinco linhas lidas — confira se batem com o Onepet</h3><div class="tabela-scroll"><table><thead><tr><th>SKU</th><th>Código de barras</th><th>Nome</th><th class="num">Custo</th><th class="num">Venda</th></tr></thead><tbody>' +
    amostra.map((a) => `<tr><td>${esc(a.sku)}</td><td>${esc(a.ean)}</td><td>${esc(a.nome)}</td><td class="num">${preco(a.custo, 'sem custo')}</td><td class="num">${preco(a.venda, 'sem venda')}</td></tr>`).join('') +
    '</tbody></table></div>';
}

const lista = (titulo, itens, linha) => (itens && itens.length
  ? `<details><summary>${titulo} (${n(itens.length)})</summary><ul class="lista-detalhe">${itens.map((i) => `<li>${linha(i)}</li>`).join('')}</ul></details>`
  : '');

// Avisos que pedem ação — os mesmos antes de confirmar e no resumo depois de importar.
function avisosImportacao(r) {
  let html = '';
  if (r.notacaoCientifica && r.notacaoCientifica.length) {
    html += `<div class="aviso-base erro">${n(r.notacaoCientifica.length)} produto(s) RECUSADO(S): o código está em notação científica (ex.: 7,89E+12).<small>Isso acontece quando o arquivo é aberto e salvo no Excel — os últimos dígitos se perdem. Exporte de novo do Onepet e importe o arquivo sem abrir no Excel.</small></div>`;
  }
  // cada aviso que fala de produtos leva o botão da respectiva lista
  const outros = (r.avisos || []).map((t) => [t, /caracteres|acentos/.test(t) ? 'quebrados' : '']);
  if (r.colunasAusentes && r.colunasAusentes.length) outros.push([`O arquivo não tem a(s) coluna(s) ${r.colunasAusentes.join(' e ')}.`, '']);
  const outrasPuladas = (r.puladas || []).length - (r.notacaoCientifica || []).length;
  if (outrasPuladas > 0) outros.push([`${n(outrasPuladas)} linha(s) não puderam ser lidas.`, 'naoLidas']);
  if (r.ilegiveis && r.ilegiveis.length) outros.push([`${n(r.ilegiveis.length)} valor(es) ilegível(is) ficaram em branco ("sem custo"/"sem venda").`, 'ilegiveis']);
  if (outros.length) html += `<div class="aviso-base atencao">${outros.map(([t, chave]) => `${esc(t)} ${chave ? botaoLista(chave, r.listas) : ''}`).join('<br>')}</div>`;
  return html;
}

function conferencia(r) {
  if (r.linhasNoArquivo === undefined) return '';
  const partes = [[r.totalSkus, 'produtos importados']];
  if (r.inativosIgnorados) partes.push([r.inativosIgnorados, 'inativos']);
  if (r.puladas.length) partes.push([r.puladas.length, 'linhas não lidas']);
  if (r.skusRepetidos.length) partes.push([r.skusRepetidos.length, 'linhas de SKU repetido']);
  if (r.linhasExtras) partes.push([r.linhasExtras, 'linhas com outro código do mesmo SKU']);
  const soma = partes.reduce((a, [v]) => a + v, 0);
  const fecha = soma === r.linhasNoArquivo;
  return `<div class="aviso-base ${fecha ? 'ok' : 'erro'}">Linhas de produto no arquivo: ${n(r.linhasNoArquivo)} = ${partes.map(([v, t]) => `${n(v)} ${t}`).join(' + ')}` +
    `${fecha ? '' : ` <small>A soma dá ${n(soma)} — há diferença sem explicação.</small>`}` +
    `${r.linhasVazias ? `<small>${n(r.linhasVazias)} linha(s) em branco ignorada(s).</small>` : ''}</div>`;
}

function detalhesImportacao(r) {
  return lista('Linhas não lidas', r.puladas, (p) => `Linha ${p.linha}: ${esc(p.motivo)} <small>${esc(p.trecho)}</small>`) +
    lista('Códigos de barras repetidos em mais de um produto', r.eansRepetidos, (e) => (typeof e === 'string'
      ? esc(e)
      : `<b>${esc(e.ean)}</b> — ficou com o primeiro: ${e.produtos.map((p) => `SKU ${esc(p.sku)} ${esc(p.nome)}`).join(' | ')}`)) +
    lista('SKU repetido no arquivo (valem os dados da primeira linha)', r.skusRepetidos, (s) => `Linha ${s.linha}: SKU ${esc(s.sku)} ${esc(s.nome)}`) +
    lista('Estoque negativo no Onepet (mantido)', r.negativos, (s) => `SKU ${esc(s.sku)} ${esc(s.nome)}: ${n(s.estoque)}`) +
    lista('Valores ilegíveis', r.ilegiveis, (s) => `Linha ${s.linha}: ${esc(s.coluna)} "${esc(s.texto)}" — SKU ${esc(s.sku)} ${esc(s.nome)}`);
}

async function renderizarBase() {
  await renderizarStatusBase([document.getElementById('statusBaseAtual')]);
  const info = await getConfig('baseImportInfo', null);
  const el = document.getElementById('resumoImportacao');
  el.classList.toggle('hidden', !info || (await contarProdutos()) === 0);
  if (!info) return;
  if (info.origem === 'nuvem') {
    el.innerHTML = `<p style="color:var(--text-dim)">Este computador recebe a lista de produtos pronta do gestor (${n(info.totalSkus)} produtos, ${formatarDataHora(info.em)}). <b>Não precisa importar CSV aqui.</b></p>`;
    return;
  }
  const listas = info.listas;
  const linhas = [
    ['Total de SKUs', info.totalSkus],
    ['Com custo', info.comCusto],
    ['Com preço de venda', info.comVenda],
    ['Sem custo (vazio ou zero)', info.semCusto, 'semCusto'],
    ['Sem preço de venda (vazio ou zero)', info.semVenda, 'semVenda'],
    ['Estoque do Onepet negativo', (info.negativos || []).length, 'negativos'],
    ['Inativos ignorados', info.inativosIgnorados, 'inativos'],
    ['Códigos de barras (total)', info.totalEans],
    ['Códigos alternativos (EAN 2 a 4)', info.eansAlternativos, 'alternativos'],
    ['Códigos de barras repetidos', (info.eansRepetidos || []).length, 'repetidos'],
    ['Produtos sem código de barras que bipe', info.semCodigo, 'semCodigo'],
  ];
  // problemas que só aparecem quando existem
  [['Linhas não lidas', (info.puladas || []).length, 'naoLidas'],
    ['Linhas de SKU repetido', (info.skusRepetidos || []).length, 'skuRepetido'],
    ['Valores ilegíveis', (info.ilegiveis || []).length, 'ilegiveis'],
    ['Códigos em notação científica (recusados)', (info.notacaoCientifica || []).length, 'cientifico'],
    ['Produtos sem nome', listas ? listas.semNome.length : 0, 'semNome'],
    ['Linhas com acento ou caractere quebrado', listas ? listas.quebrados.length : 0, 'quebrados'],
  ].forEach((l) => { if (l[1]) linhas.push(l); });
  const semListas = listas ? '' : '<div class="aviso-base atencao">Para abrir as listas, importe o CSV do Onepet mais uma vez.<small>Esta importação foi feita antes desta versão.</small></div>';
  const leitura = info.codificacao ? ` · ${esc(info.codificacao)}, separado por ${esc(nomeSeparador(info.separador))}` : '';
  el.innerHTML = `<h3>Resumo da última importação</h3><p style="color:var(--text-dim)">${formatarDataHora(info.em)} — ${esc(info.arquivo)}${leitura}</p>` +
    semListas + avisosImportacao(info) + conferencia(info) +
    '<div class="resumo-rolagem"><table class="tabela-resumo"><tbody>' + linhas.map(([r, v, chave]) => `<tr><td>${r}</td><td class="num"><b>${n(v)}</b></td><td>${chave ? botaoLista(chave, listas) : ''}</td></tr>`).join('') + '</tbody></table></div>' +
    tabelaAmostra(info.amostra) + (listas ? '' : detalhesImportacao(info));
  if (listas) ligarBotoesDeLista(el, listas);
}

async function iniciar() {
  await renderizarBase();

  document.getElementById('inputNomeDispositivo').value = nomeDispositivoPadrao();

  const modoQtd = await getConfig('modoQtdManualPadrao', 'substituir');
  document.getElementById('selectModoQtd').value = modoQtd;
  const travarSetor = await getConfig('travarSetorNaSessao', true);
  document.getElementById('checkTravarSetor').checked = travarSetor;

  const ultimoBackup = await getConfig('ultimoBackupEm', null);
  document.getElementById('infoUltimoBackup').textContent = ultimoBackup
    ? `Último backup: ${formatarDataHora(ultimoBackup)}`
    : 'Nenhum backup realizado ainda.';

  await renderizarSetoresCustom();
  await renderizarStatusSenhaGerente();
}

async function renderizarStatusSenhaGerente() {
  const configurada = await senhaGerenteConfigurada();
  document.getElementById('statusSenhaGerente').textContent = configurada
    ? 'Senha configurada. Para trocar, informe a senha atual e a nova.'
    : 'Nenhuma senha configurada — a Área do Gerente pedirá para criar uma na primeira vez que for aberta.';
  document.getElementById('campoSenhaAtualConfig').classList.toggle('hidden', !configurada);
  document.getElementById('lblSenhaNovaConfig').textContent = configurada ? 'Nova senha' : 'Senha';
}

document.getElementById('btnSalvarSenhaConfig').addEventListener('click', async () => {
  const erroEl = document.getElementById('senhaConfigErro');
  erroEl.textContent = '';

  const configurada = await senhaGerenteConfigurada();
  const nova = document.getElementById('inputSenhaNovaConfig').value;
  const novaConfirmar = document.getElementById('inputSenhaNovaConfirmarConfig').value;

  if (!nova || nova.length < 4) { erroEl.textContent = 'A senha precisa ter pelo menos 4 caracteres.'; return; }
  if (nova !== novaConfirmar) { erroEl.textContent = 'As senhas não conferem.'; return; }

  if (configurada) {
    const atual = document.getElementById('inputSenhaAtualConfig').value;
    const ok = await verificarSenhaGerente(atual);
    if (!ok) { erroEl.textContent = 'Senha atual incorreta.'; return; }
  }

  await definirSenhaGerente(nova);
  document.getElementById('inputSenhaAtualConfig').value = '';
  document.getElementById('inputSenhaNovaConfig').value = '';
  document.getElementById('inputSenhaNovaConfirmarConfig').value = '';
  await renderizarStatusSenhaGerente();
  toast('Senha do Gerente salva.', '');
});

function recusar(titulo, corpo) {
  document.getElementById('alertaImportacao').innerHTML = `<div class="aviso-base erro">NÃO IMPORTADO — ${titulo}<small>${corpo}</small></div>`;
  toast('Arquivo não importado.', 'erro');
}

function confirmarImportacao(resultado, info) {
  return abrirModal(`
    <h3>Conferir antes de importar</h3>
    <p>${info.formato === 'onepet' ? 'Relatório do Onepet' : 'Planilha simples'}: <b>${n(info.totalSkus)}</b> produtos e <b>${n(info.totalEans)}</b> códigos de barras. Isso substitui a base atual; as contagens feitas não são apagadas.</p>
    ${window.BipNuvem && window.BipNuvem.configurada ? '<p class="nota">Depois de importar, os outros computadores recebem sozinhos código, nome, grupo e códigos de barras. Preços e estoque ficam só aqui.</p>' : ''}
    ${avisosImportacao(info)}${conferencia(info)}${tabelaAmostra(info.amostra)}${detalhesImportacao(info)}
    <div class="row" style="margin-top:1em">
      <button data-acao="nao" class="ghost">Cancelar</button>
      <button data-acao="sim" class="primary">Importar</button>
    </div>
  `, {
    onAbrir(overlay, fechar) {
      overlay.querySelector('.modal-box').classList.add('larga');
      ligarBotoesDeLista(overlay, info.listas);
      overlay.querySelector('[data-acao="sim"]').addEventListener('click', () => fechar(true));
      overlay.querySelector('[data-acao="nao"]').addEventListener('click', () => fechar(false));
    },
  });
}

async function importarArquivo(file) {
  const alerta = document.getElementById('alertaImportacao');
  alerta.innerHTML = '<div class="carregando">Lendo o arquivo…</div>';
  const { texto, codificacao, avisos } = decodificar(await file.arrayBuffer());
  const tabela = lerTabela(texto);
  const resultado = normalizarBaseProdutos(tabela);
  alerta.innerHTML = '';

  if (resultado.formato === 'desconhecido') {
    recusar('faltam colunas no arquivo.',
      `Faltando: <b>${resultado.faltando.map(esc).join(', ')}</b><br>Esperadas: ${resultado.esperadas.map(esc).join(', ')}<br>Encontradas: ${resultado.encontradas.length ? resultado.encontradas.map(esc).join(', ') : '(nenhuma)'}`);
    return;
  }

  const info = { ...resultado.resumo, codificacao, separador: tabela.separador, avisos, arquivo: file.name, formato: resultado.formato };
  if (!resultado.produtos.length) {
    recusar('nenhum produto pôde ser lido.', 'A base anterior continua como estava.');
    alerta.innerHTML += avisosImportacao(info) + detalhesImportacao(info);
    ligarBotoesDeLista(alerta, info.listas);
    return;
  }

  if (!(await confirmarImportacao(resultado, info))) return;
  alerta.innerHTML = '<div class="carregando">Gravando a base…</div>';
  await importarProdutos(resultado.produtos);
  await setConfig('baseImportInfo', { ...info, em: new Date().toISOString() });
  window.dispatchEvent(new Event('bip:base-importada')); // a lista (sem preços) segue para os outros PCs
  alerta.innerHTML = '';
  toast(`${n(info.totalSkus)} produtos importados (${n(info.totalEans)} códigos de barras).`, '');
  await renderizarBase();
}

document.getElementById('inputBaseProdutos').addEventListener('change', async (ev) => {
  const file = ev.target.files[0];
  if (!file) return;
  try {
    await importarArquivo(file);
  } catch (e) {
    recusar('erro ao ler o arquivo.', esc(e.message));
  }
  ev.target.value = '';
});

document.getElementById('btnSalvarDispositivo').addEventListener('click', () => {
  const nome = document.getElementById('inputNomeDispositivo').value.trim();
  if (!nome) { toast('Nome não pode ser vazio.', 'erro'); return; }
  try { localStorage.setItem(CHAVE_DISPOSITIVO_LS, nome); } catch (e) {}
  toast('Nome do dispositivo salvo. Sessões futuras usarão este nome.', '');
});

document.getElementById('btnSalvarPrefs').addEventListener('click', async () => {
  await setConfig('modoQtdManualPadrao', document.getElementById('selectModoQtd').value);
  await setConfig('travarSetorNaSessao', document.getElementById('checkTravarSetor').checked);
  toast('Preferências salvas.', '');
});

document.getElementById('btnBackupAgora').addEventListener('click', async () => {
  await exportarBackupAgora();
  document.getElementById('infoUltimoBackup').textContent = `Último backup: ${formatarDataHora(new Date().toISOString())}`;
  toast('Backup exportado.', '');
});

async function renderizarSetoresCustom() {
  const custom = await getConfig('setoresCustom', []);
  const div = document.getElementById('listaSetoresCustom');
  div.innerHTML = custom.length
    ? custom.map((s, idx) => `<span class="pill finalizada" style="margin:0.2em">${s} <button data-remover="${idx}" class="ghost" style="padding:0 0.4em;font-size:0.95rem">✕</button></span>`).join('')
    : '<span style="color:var(--text-dim)">Nenhum setor adicional (usando os padrões: Depósito, Loja, Banho e Tosa, Outros).</span>';

  div.querySelectorAll('[data-remover]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const idx = Number(btn.getAttribute('data-remover'));
      const atual = await getConfig('setoresCustom', []);
      atual.splice(idx, 1);
      await setConfig('setoresCustom', atual);
      renderizarSetoresCustom();
    });
  });
}

document.getElementById('btnAdicionarSetorConfig').addEventListener('click', async () => {
  const input = document.getElementById('inputNovoSetorConfig');
  const nome = input.value.trim();
  if (!nome) return;
  const custom = await getConfig('setoresCustom', []);
  if (!custom.includes(nome)) {
    custom.push(nome);
    await setConfig('setoresCustom', custom);
  }
  input.value = '';
  renderizarSetoresCustom();
});

// Base de produtos e backup carregam custo e venda: só com a senha do Gerente. O resto da
// tela (nome do dispositivo, preferências, setores) continua livre.
montarGateSenha({
  onLiberado: () => {
    document.querySelectorAll('.so-gerente').forEach((el) => el.classList.remove('hidden'));
    renderizarStatusSenhaGerente();
  },
});

iniciar();
window.addEventListener('bip:base', renderizarBase);
