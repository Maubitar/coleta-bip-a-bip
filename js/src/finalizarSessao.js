// Finalizar uma sessão: a mesma marcação para a tela de contagem e para as listas de sessões
// (tela inicial, Coleta e Histórico). O envio para a nuvem é o de sempre, disparado pela gravação.
import { atualizarSessao, obterSessao } from './db.js';
import { abrirModal, toast } from './ui.js';
import { agoraISO, escapar } from './util.js';
import { exportarArquivosSessao } from './exportarSessao.js';
import { aoAcionar } from './toque.js';

// Depois de marcada, nada pode prender a tela: envio e .zip leem os itens, e se o banco não responder
// a espera termina no prazo (o envio continua sozinho quando der).
export const PRAZO_POS_MS = 10000;
export const SEM_RESPOSTA = Symbol('sem resposta');
export function comPrazo(promessa, ms = PRAZO_POS_MS) {
  let prazo;
  return Promise.race([promessa, new Promise((r) => { prazo = setTimeout(r, ms, SEM_RESPOSTA); })]).finally(() => clearTimeout(prazo));
}

// Só grava a sessão: não lê nenhum item, para funcionar mesmo que a leitura dos itens não responda.
export async function marcarSessaoFinalizada(id) {
  const fim = agoraISO();
  await atualizarSessao(id, { status: 'finalizada', fim });
  console.log('finalizar: sessão marcada como finalizada');
  return fim;
}

// Janela de pergunta da finalização. Devolve o data-acao do botão tocado (null se fechar por fora).
let fecharAtual = null;
let ouvindo = false;
export function perguntar(html, aoAbrir) {
  if (!ouvindo) {
    ouvindo = true;
    aoAcionar('.modal-final [data-acao]', (el) => { if (fecharAtual) fecharAtual(el.getAttribute('data-acao')); });
  }
  return abrirModal(`<div class="modal-final">${html}</div>`, {
    onAbrir(overlay, fechar) {
      fecharAtual = fechar;
      if (aoAbrir) aoAbrir(fechar);
    },
  });
}

// Caminho que não depende da tela de contagem. Devolve true se a sessão ficou finalizada.
export async function finalizarPelaLista(id) {
  try {
    const sessao = await obterSessao(id);
    if (!sessao) { toast('Sessão não encontrada.', 'erro'); return false; }
    if (sessao.status === 'finalizada') { toast('Esta sessão já foi finalizada.', 'aviso'); return true; }
    const resposta = await perguntar(`
      <h3>Finalizar a contagem de ${escapar(sessao.setor)} — ${escapar(sessao.operador)}?</h3>
      <p>Depois disso ela vira somente leitura.</p>
      <div class="row">
        <button data-acao="nao" class="ghost">Cancelar</button>
        <button data-acao="sim" class="danger">Finalizar</button>
      </div>
    `);
    if (resposta !== 'sim') return false;

    sessao.fim = await marcarSessaoFinalizada(id);
    sessao.status = 'finalizada';

    const nuvem = window.BipNuvem;
    if (nuvem && nuvem.pronto) await Promise.race([nuvem.pronto, new Promise((r) => setTimeout(r, 3000))]);
    let texto;
    if (nuvem && nuvem.situacao.aparelho) {
      const enviado = await comPrazo(nuvem.aguardarEnvio(id));
      texto = enviado === true
        ? 'Contagem enviada ao painel do gestor. Não precisa fazer mais nada.'
        : enviado === SEM_RESPOSTA
        ? 'O envio ao gestor ficou pendente: o banco deste computador não respondeu a tempo. A contagem está salva; deixe o app aberto.'
        : 'Sem internet agora. A contagem está salva e será enviada sozinha quando a conexão voltar (deixe o app aberto).';
    } else {
      texto = (await comPrazo(exportarArquivosSessao(sessao))) === SEM_RESPOSTA
        ? 'Não consegui gerar o arquivo .zip agora. A contagem está salva; baixe depois no Histórico.'
        : 'O arquivo .zip desta sessão foi baixado. Envie para o computador do gestor.';
    }
    await perguntar(`
      <div class="aviso-base ok aviso-grande" role="status">Sessão finalizada. ${texto}</div>
      <div class="row"><button data-acao="ok" class="primary">OK</button></div>
    `);
    return true;
  } catch (erro) {
    console.error('finalizar:', erro);
    await perguntar(`
      <div class="aviso-base erro aviso-grande" role="alert">Deu um erro ao finalizar. A contagem está salva neste computador.</div>
      <p class="detalhe-tecnico">Detalhe técnico: ${escapar((erro && erro.message) || erro)}</p>
      <div class="row"><button data-acao="ok" class="ghost">Fechar</button></div>
    `);
    return false;
  }
}
