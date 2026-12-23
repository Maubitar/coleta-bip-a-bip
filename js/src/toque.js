// Extensões do Chrome às vezes seguram o clique antes de ele chegar ao botão. Os botões que
// finalizam a contagem ouvem o clique na fase de captura da janela (antes de tudo na página) e, se
// o clique for engolido no caminho, respondem ao soltar o botão do mouse.
const ESPERA_CLIQUE_MS = 250;

export function aoAcionar(seletor, acao) {
  let apertado = null;
  let reserva = null;
  const alvo = (ev) => (ev.target instanceof Element ? ev.target.closest(seletor) : null);
  window.addEventListener('pointerdown', (ev) => { apertado = ev.button === 0 ? alvo(ev) : null; }, true);
  window.addEventListener('pointerup', (ev) => {
    const el = alvo(ev);
    if (!el || el !== apertado || el.disabled) return;
    apertado = null;
    reserva = setTimeout(() => {
      reserva = null;
      if (!el.isConnected) return;
      console.warn('toque: o clique não chegou ao app; seguindo pelo botão do mouse');
      acao(el);
    }, ESPERA_CLIQUE_MS);
  }, true);
  window.addEventListener('click', (ev) => {
    const el = alvo(ev);
    if (!el || el.disabled) return;
    clearTimeout(reserva);
    reserva = null;
    acao(el);
  }, true);
}
