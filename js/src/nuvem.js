// Pacote da nuvem (js/nuvem.js), carregado por todas as telas antes do script da própria tela.
// Sem configuração em nuvem-config.js ele não faz nada: o app segue só local (plano B por .zip).
// As telas falam com ele por window.BipNuvem e pelos eventos 'bip:nuvem', 'bip:consolidado' e 'bip:base'.
import { configuracao } from './nuvemApp.js';
import * as aparelho from './nuvemAparelho.js';
import * as gestor from './nuvemGestor.js';

function textoIndicador() {
  const s = aparelho.situacao;
  if (!s.aparelho) return s.erro ? { classe: 'erro', texto: 'Nuvem desligada' } : null;
  const n = s.pendentes;
  if (s.tipo === 'offline') return { classe: 'offline', texto: n ? `Offline com ${n} pendente${n > 1 ? 's' : ''}` : 'Offline' };
  if (s.erro) return { classe: 'erro', texto: n ? `Não enviado: ${n} pendente${n > 1 ? 's' : ''}` : 'Erro na nuvem' };
  if (s.tipo === 'sincronizando') return { classe: 'sincronizando', texto: 'Sincronizando' };
  return { classe: 'sincronizado', texto: 'Sincronizado' };
}

function desenharIndicador() {
  const barra = document.querySelector('.topbar');
  if (!barra) return;
  let el = document.getElementById('indicadorNuvem');
  const info = textoIndicador();
  if (!info) { if (el) el.remove(); return; }
  if (!el) {
    el = document.createElement('span');
    el.id = 'indicadorNuvem';
    el.setAttribute('role', 'status');
    barra.insertBefore(el, barra.children[1] || null);
  }
  el.className = `indicador-nuvem ${info.classe}`;
  el.textContent = info.texto;
  el.title = aparelho.situacao.erro || '';
}

const avisarTelas = () => { desenharIndicador(); window.dispatchEvent(new Event('bip:nuvem')); };
aparelho.aoMudarSituacao(avisarTelas);
gestor.aoMudarGestor(() => window.dispatchEvent(new Event('bip:nuvem')));

const pronto = configuracao
  ? Promise.all([aparelho.iniciarAparelho(), gestor.iniciarGestor()]).catch((e) => console.warn('nuvem:', e.message)).then(avisarTelas)
  : Promise.resolve();

window.addEventListener('bip:mudou', aparelho.sincronizarEmBreve);
window.addEventListener('online', () => { aparelho.sincronizar(); gestor.publicarBase().catch(() => {}); });
window.addEventListener('offline', () => aparelho.sincronizar());
document.addEventListener('visibilitychange', () => { if (!document.hidden) aparelho.sincronizar(); });
window.addEventListener('bip:base-importada', () => { gestor.publicarBase().catch((e) => console.warn('publicação:', e.message)); });

window.BipNuvem = {
  configurada: !!configuracao,
  pronto,
  situacao: aparelho.situacao,
  gestor: gestor.gestor,
  parear: aparelho.parear,
  sessoesSemBalanco: aparelho.sessoesSemBalanco,
  aguardarEnvio: aparelho.aguardarEnvio,
  sincronizar: aparelho.sincronizar,
  entrarGestor: gestor.entrarGestor,
  sairGestor: gestor.sairGestor,
  novoBalanco: gestor.novoBalanco,
  gerarCodigo: gestor.gerarCodigo,
  removerAparelho: gestor.removerAparelho,
  publicarBase: gestor.publicarBase,
  // 3.3.0: correção de código pela gerente
  statusGerente: aparelho.statusGerente,
  provarSenhaGerente: aparelho.provarSenhaGerente,
  gravarCorrecaoGerente: aparelho.gravarCorrecaoGerente,
  definirSenhaGerente: gestor.definirSenhaGerente,
  desligarAcessoGerente: gestor.desligarAcessoGerente,
  desfazerCorrecao: gestor.desfazerCorrecao,
};
