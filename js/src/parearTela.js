// Ligar este computador ao balanço: pergunta o que precisa ser perguntado (uma única vez).
import { abrirModal, toast } from './ui.js';
import { obterTodosProdutos } from './db.js';
import { formatarDataHora, escapar as esc } from './util.js';

function perguntarSessoesAntigas(sessoes) {
  return abrirModal(`
    <h3>Este computador já tem contagens</h3>
    <p>Marque as que são <b>deste balanço</b>. As desmarcadas ficam guardadas aqui, mas não entram na soma.</p>
    ${sessoes.map((s) => `<label class="opcao"><input type="checkbox" data-id="${esc(s.id)}" checked>
      <span><b>${esc(s.setor)}</b> — ${esc(s.operador)} · ${formatarDataHora(s.inicio)} · ${esc(s.status)}</span></label>`).join('')}
    <div class="row" style="margin-top:1em">
      <button data-acao="nao" class="ghost">Cancelar</button>
      <button data-acao="sim" class="primary">Continuar</button>
    </div>
  `, {
    onAbrir(overlay, fechar) {
      overlay.querySelector('[data-acao="sim"]').addEventListener('click', () => fechar([...overlay.querySelectorAll('[data-id]')].filter((c) => !c.checked).map((c) => c.dataset.id)));
      overlay.querySelector('[data-acao="nao"]').addEventListener('click', () => fechar(null));
    },
  });
}

function perguntarBase() {
  return abrirModal(`
    <h3>Este computador tem a base com preços</h3>
    <p>Computador de loja recebe a lista <b>sem preços</b> do gestor. Só o computador do gestor deve guardar custo e venda.</p>
    <div class="row" style="margin-top:1em">
      <button data-acao="loja" class="primary">É computador da loja (tirar os preços daqui)</button>
      <button data-acao="gestor" class="ghost">É o computador do gestor (manter)</button>
    </div>
  `, {
    onAbrir(overlay, fechar) {
      overlay.querySelector('[data-acao="loja"]').addEventListener('click', () => fechar('loja'));
      overlay.querySelector('[data-acao="gestor"]').addEventListener('click', () => fechar('gestor'));
    },
  });
}

export async function ligarComputador(codigo, { ehGestor = false } = {}) {
  const nuvem = window.BipNuvem;
  const antigas = await nuvem.sessoesSemBalanco();
  let deixarDeFora = [];
  if (antigas.length) {
    deixarDeFora = await perguntarSessoesAntigas(antigas);
    if (!deixarDeFora) return false;
  }
  let manterBase = ehGestor;
  if (!ehGestor && (await obterTodosProdutos()).some((p) => p.custo > 0)) {
    const escolha = await perguntarBase();
    if (!escolha) return false;
    manterBase = escolha === 'gestor';
  }
  try {
    await nuvem.parear(codigo, { deixarDeFora, manterBase });
    toast('Computador ligado ao balanço.', '');
    return true;
  } catch (e) {
    toast(e.message, 'erro');
    return false;
  }
}
