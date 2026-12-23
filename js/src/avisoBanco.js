// Nenhuma espera do banco fica muda. Passou do prazo, ou outra aba está segurando o banco: aparece
// um aviso vermelho. Só avisa — a operação continua, e o aviso some sozinho quando ela termina.
const PRAZO_MS = 8000;
export const AVISO_DEMORA = 'O banco de dados deste computador está demorando. Feche as outras abas do app e toque em Tentar de novo.';
export const AVISO_PRESO = 'Outra aba ou janela do app está segurando o banco de dados. Feche as outras abas do app e toque em Tentar de novo.';

let demoradas = 0;
let preso = false;

function mostrar(texto) {
  if (typeof document === 'undefined' || !document.body) return;
  let caixa = document.getElementById('avisoBanco');
  if (!caixa) {
    caixa = document.createElement('div');
    caixa.id = 'avisoBanco';
    caixa.className = 'aviso-base erro aviso-banco';
    caixa.setAttribute('role', 'alert');
    const frase = document.createElement('p');
    const botao = document.createElement('button');
    botao.className = 'danger';
    botao.textContent = 'Tentar de novo';
    botao.addEventListener('click', () => window.location.reload());
    caixa.append(frase, botao);
    document.body.appendChild(caixa);
  }
  caixa.querySelector('p').textContent = texto;
}

function esconder() {
  if (typeof document === 'undefined' || preso || demoradas > 0) return;
  const caixa = document.getElementById('avisoBanco');
  if (caixa) caixa.remove();
}

export function avisarBancoPreso() {
  preso = true;
  console.warn('banco: outra aba está segurando o banco de dados');
  mostrar(AVISO_PRESO);
}

export function bancoLiberado() {
  preso = false;
  esconder();
}

export function comAvisoDeDemora(promessa, ms = PRAZO_MS) {
  let avisou = false;
  const prazo = setTimeout(() => {
    avisou = true;
    demoradas++;
    console.warn('banco: sem resposta há mais de ' + ms / 1000 + ' s');
    if (!preso) mostrar(AVISO_DEMORA);
  }, ms);
  const terminou = () => {
    clearTimeout(prazo);
    if (avisou) { demoradas--; esconder(); }
  };
  promessa.then(terminou, terminou);
  return promessa;
}
