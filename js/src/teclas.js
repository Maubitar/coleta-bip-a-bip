// Teclas e cliques do app: percebe quando algo (em geral uma extensão do Chrome) segura uma tecla
// ou altera os eventos da página. Só percebe e avisa; nunca bloqueia nada.
export const TECLAS_DO_APP = ['F2', 'F8', 'F12'];
export const AVISO_EXTENSAO = 'Uma extensão do Chrome pode estar atrapalhando o app. Desligue as extensões em chrome://extensions e recarregue pela setinha do Chrome.';
const CHAVE = 'bipabip_tecla_perdida';
const VALIDADE_MS = 7 * 24 * 60 * 60 * 1000;

export function anotarTeclaPerdida(tecla) {
  try { localStorage.setItem(CHAVE, JSON.stringify({ tecla, ts: Date.now() })); } catch (_) { /* sem espaço */ }
}
export function esquecerTeclaPerdida() {
  try { localStorage.removeItem(CHAVE); } catch (_) { /* nada */ }
}
export function teclaPerdida() {
  try {
    const r = JSON.parse(localStorage.getItem(CHAVE));
    return r && Date.now() - r.ts < VALIDADE_MS ? r.tecla : null;
  } catch (_) { return null; }
}

// Tecla que solta (keyup) sem nunca ter descido (keydown) foi segurada no caminho.
export function vigiarTeclas() {
  const baixadas = new Set();
  window.addEventListener('keydown', (ev) => { if (TECLAS_DO_APP.includes(ev.key)) baixadas.add(ev.key); }, true);
  window.addEventListener('keyup', (ev) => {
    if (!TECLAS_DO_APP.includes(ev.key)) return;
    if (!baixadas.delete(ev.key)) {
      console.warn(`teclas: ${ev.key} não chegou ao app`);
      anotarTeclaPerdida(ev.key);
    }
  }, true);
}

// Ensaio silencioso: manda um clique e uma tecla de mentira para um elemento invisível.
export function eventosAlterados() {
  const funcoes = [EventTarget.prototype.addEventListener, Event.prototype.preventDefault, Event.prototype.stopPropagation, Event.prototype.stopImmediatePropagation];
  if (funcoes.some((f) => !/\[native code\]/.test(Function.prototype.toString.call(f)))) return true;
  const alvo = document.createElement('span');
  alvo.hidden = true;
  document.body.appendChild(alvo);
  let chegaram = 0;
  alvo.addEventListener('keydown', (ev) => { if (!ev.defaultPrevented) chegaram++; });
  alvo.addEventListener('click', (ev) => { if (!ev.defaultPrevented) chegaram++; });
  alvo.dispatchEvent(new KeyboardEvent('keydown', { key: 'F12', code: 'F12', bubbles: true, cancelable: true }));
  alvo.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  alvo.remove();
  return chegaram < 2;
}
