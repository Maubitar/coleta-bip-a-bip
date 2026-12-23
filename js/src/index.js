import { listarSessoes, getConfig } from './db.js';
import { renderizarStatusBase } from './statusBase.js';
import { textoVersao } from './swRegistro.js';
import { nomeDispositivoPadrao, formatarDataHora, escapar as esc } from './util.js';
import { ligarComputador } from './parearTela.js';
import { corrigirCodigoGerente } from './corrigirGerente.js';
import { finalizarPelaLista } from './finalizarSessao.js';
import { aoAcionar } from './toque.js';

const maquina = nomeDispositivoPadrao();
document.getElementById('infoDispositivo').textContent = `Dispositivo: ${maquina}`;
document.getElementById('infoVersao').textContent = textoVersao();

// ---------- Ligar este computador ao balanço (uma única vez) ----------
const nuvem = window.BipNuvem;
const codigoDoLink = new URLSearchParams(location.hash.slice(1)).get('parear');
if (codigoDoLink) history.replaceState(null, '', location.pathname + location.search);

function desenharNuvem() {
  const cartao = document.getElementById('cardNuvem');
  if (!nuvem || !nuvem.configurada) { cartao.classList.add('hidden'); return; }
  cartao.classList.remove('hidden');
  const { aparelho, balanco, erro } = nuvem.situacao;
  document.getElementById('nuvemLigado').classList.toggle('hidden', !aparelho);
  document.getElementById('nuvemDesligado').classList.toggle('hidden', !!aparelho);
  if (aparelho) {
    document.getElementById('nuvemTexto').innerHTML = `<i class="ic ic-ok" aria-hidden="true"></i> Computador ligado${balanco ? ` ao <b>${esc(balanco.nome)}</b>` : ''}. As contagens vão sozinhas para o gestor.`;
  } else {
    document.getElementById('nuvemErro').textContent = erro || '';
  }
}

document.getElementById('btnParear').addEventListener('click', async (ev) => {
  ev.target.disabled = true;
  await ligarComputador(document.getElementById('inputCodigo').value);
  ev.target.disabled = false;
  desenharNuvem();
});
document.getElementById('inputCodigo').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') document.getElementById('btnParear').click(); });
window.addEventListener('bip:nuvem', desenharNuvem);
window.addEventListener('bip:base', () => renderizarStatusBase([document.getElementById('statusBase')]));
if (nuvem) {
  nuvem.pronto.then(async () => {
    desenharNuvem();
    if (codigoDoLink && !nuvem.situacao.aparelho) {
      document.getElementById('inputCodigo').value = codigoDoLink;
      await ligarComputador(codigoDoLink);
      desenharNuvem();
    }
  });
}

aoAcionar('[data-finalizar]', async (el) => { if (await finalizarPelaLista(el.getAttribute('data-finalizar'))) await desenharSessoesAbertas(); });

document.getElementById('btnCorrigirGerente').addEventListener('click', (ev) => { ev.preventDefault(); corrigirCodigoGerente(); });

(async () => {
  const ultimoBackup = await getConfig('ultimoBackupEm', null);
  const umDiaMs = 24 * 60 * 60 * 1000;
  if (!ultimoBackup || Date.now() - new Date(ultimoBackup).getTime() > umDiaMs) {
    document.getElementById('cardLembreteBackup').classList.remove('hidden');
  }

  await renderizarStatusBase([document.getElementById('statusBase')]);

  await desenharSessoesAbertas();
})();

async function desenharSessoesAbertas() {
  const abertas = await listarSessoes({ maquina, status: 'aberta' });
  const pausadas = await listarSessoes({ maquina, status: 'pausada' });
  const emAndamento = [...abertas, ...pausadas];
  const div = document.getElementById('statusSessoesAbertas');
  if (emAndamento.length === 0) { div.innerHTML = ''; return; }
  div.innerHTML = '<p style="margin-top:0.8em">Sessões em andamento neste dispositivo:</p>' +
    emAndamento.map(s => `<div class="sessao-aberta"><span><b>${esc(s.setor)}</b> — ${esc(s.operador)} (iniciada em ${formatarDataHora(s.inicio)})</span>
      <span class="sessao-botoes"><a href="coleta.html?sessao=${esc(s.id)}" class="btn ghost">Continuar</a><button data-finalizar="${esc(s.id)}" class="danger">Finalizar</button></span></div>`).join('');
}
