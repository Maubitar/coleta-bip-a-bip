// "Gerente: corrigir este código" — tela do computador da loja.
// Fluxo: senha da gerente (vale 30 min de uso neste computador, com "Sair") -> código -> procurar o
// produto na lista que o computador já tem (sem preço) -> confirmar -> gravar na nuvem.
// A correção chega a todos os computadores e ao Painel. Nunca bloqueia a contagem: é só uma janela.
import { abrirModal } from './ui.js';
import { obterTodosProdutos, getConfig, setConfig, buscarProdutoPorEanComCorrecao } from './db.js';
import { hashDaSenha } from './gerenteHash.js';
import { chaveTexto, limparCodigo } from './leitura.js';
import { escapar as esc } from './util.js';

const CHAVE = 'bipabip_gerente_liberado';
const MINUTOS_LIBERADO = 30;

function liberacao() {
  try {
    const x = JSON.parse(sessionStorage.getItem(CHAVE) || 'null');
    if (x && x.ate > Date.now()) return x;
  } catch (_) { /* sem acesso guardado */ }
  return null;
}
const liberar = (hash, nome) => sessionStorage.setItem(CHAVE, JSON.stringify({ hash, nome, ate: Date.now() + MINUTOS_LIBERADO * 60000 }));
export function sairDoAcessoGerente() { sessionStorage.removeItem(CHAVE); }
export const gerenteLiberada = () => !!liberacao();

const botaoSair = () => (liberacao() ? '<button data-acao="sair" class="ghost" style="margin-top:0.6em;width:100%">Sair do acesso da gerente</button>' : '');
function ligarSair(overlay, fechar) {
  const b = overlay.querySelector('[data-acao="sair"]');
  if (b) b.addEventListener('click', () => { sairDoAcessoGerente(); fechar(null); });
}

const aviso = (titulo, html, tipo = 'atencao') => abrirModal(`
  <h3>${titulo}</h3>
  <div class="aviso-base ${tipo}">${html}</div>
  <div class="row"><button data-acao="ok" class="primary">Fechar</button></div>
`, { onAbrir(o, fechar) { const b = o.querySelector('[data-acao="ok"]'); b.addEventListener('click', () => fechar(true)); b.focus(); } });

async function etapaSenha(nuvem) {
  const nomeSalvo = await getConfig('nomeGerente', '');
  return abrirModal(`
    <h3>Gerente: corrigir código</h3>
    <p>Digite a senha da gerente.</p>
    <div class="field"><label for="gSenha">Senha da gerente</label><input type="password" id="gSenha" autocomplete="off"></div>
    ${nomeSalvo ? '' : '<div class="field"><label for="gNome">Seu nome (aparece no Painel do dono)</label><input type="text" id="gNome" autocomplete="off"></div>'}
    <div id="gErro" style="color:var(--danger);font-weight:700"></div>
    <div class="row"><button data-acao="nao" class="ghost">Cancelar</button><button data-acao="sim" class="primary">Entrar</button></div>
  `, {
    onAbrir(overlay, fechar) {
      const q = (s) => overlay.querySelector(s);
      const entrar = async () => {
        const senha = q('#gSenha').value;
        const nome = (nomeSalvo || (q('#gNome') ? q('#gNome').value : '')).trim();
        if (!senha) { q('#gErro').textContent = 'Digite a senha.'; return; }
        if (!nome) { q('#gErro').textContent = 'Digite o seu nome.'; return; }
        q('[data-acao="sim"]').disabled = true;
        q('#gErro').textContent = 'Conferindo…';
        try {
          const hash = await hashDaSenha(senha);
          if (!(await nuvem.provarSenhaGerente(hash))) { q('#gErro').textContent = 'A senha não confere. Tente de novo.'; q('[data-acao="sim"]').disabled = false; return; }
          if (!nomeSalvo) await setConfig('nomeGerente', nome);
          liberar(hash, nome);
          fechar(true);
        } catch (e) {
          q('#gErro').textContent = /resposta|internet|conex/i.test(e.message) ? 'Sem internet agora. Tente de novo em instantes.' : e.message;
          q('[data-acao="sim"]').disabled = false;
        }
      };
      q('[data-acao="sim"]').addEventListener('click', entrar);
      q('[data-acao="nao"]').addEventListener('click', () => fechar(null));
      q('#gSenha').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); entrar(); } });
      q('#gSenha').focus();
    },
  });
}

const etapaCodigo = () => abrirModal(`
  <h3>Qual é o código de barras?</h3>
  <p>Bipe o produto aqui ou digite o código.</p>
  <div class="field"><label for="gCodigo">Código de barras</label><input type="text" id="gCodigo" inputmode="numeric" autocomplete="off" class="leitura-input"></div>
  <div class="row"><button data-acao="nao" class="ghost">Cancelar</button><button data-acao="sim" class="primary">Continuar</button></div>
  ${botaoSair()}
`, {
  onAbrir(overlay, fechar) {
    const campo = overlay.querySelector('#gCodigo');
    const ir = () => { const c = limparCodigo(campo.value); if (c) fechar(c); };
    overlay.querySelector('[data-acao="sim"]').addEventListener('click', ir);
    overlay.querySelector('[data-acao="nao"]').addEventListener('click', () => fechar(null));
    campo.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); ir(); } });
    ligarSair(overlay, fechar);
    campo.focus();
  },
});

function etapaProduto(codigo, porSku) {
  return abrirModal(`
    <h3>Qual é o produto do código ${esc(codigo)}?</h3>
    <div class="field"><label for="gBusca">Procurar por nome ou SKU</label><input type="text" id="gBusca" autocomplete="off"></div>
    <div id="gResultados" class="lista-escolha"></div>
    <div class="row"><button data-acao="nao" class="ghost">Voltar</button></div>
    ${botaoSair()}
  `, {
    onAbrir(overlay, fechar) {
      const campo = overlay.querySelector('#gBusca');
      const alvo = overlay.querySelector('#gResultados');
      const desenhar = () => {
        const termo = chaveTexto(campo.value);
        const achados = termo ? porSku.filter((p) => chaveTexto(p.sku).includes(termo) || chaveTexto(p.descricao).includes(termo)).slice(0, 30) : [];
        alvo.innerHTML = achados.length
          ? achados.map((p) => `<button class="escolha-produto" data-sku="${esc(p.sku)}"><b>${esc(p.descricao || '(sem nome)')}</b><small>SKU ${esc(p.sku)}</small></button>`).join('')
          : `<p class="nota">${termo ? 'Nenhum produto encontrado.' : 'Digite parte do nome ou o SKU.'}</p>`;
      };
      campo.addEventListener('input', desenhar);
      alvo.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-sku]');
        if (b) fechar(porSku.find((p) => p.sku === b.dataset.sku));
      });
      overlay.querySelector('[data-acao="nao"]').addEventListener('click', () => fechar(null));
      ligarSair(overlay, fechar);
      desenhar();
      campo.focus();
    },
  });
}

const etapaConfirmar = (codigo, produto, jaTem) => abrirModal(`
  <h3>Ligar o código ${esc(codigo)} a ${esc(produto.descricao || '(sem nome)')} (SKU ${esc(produto.sku)})?</h3>
  ${jaTem ? `<div class="aviso-base atencao">Este código já está ligado a <b>${esc(jaTem.descricao || jaTem.sku)}</b> (SKU ${esc(jaTem.sku)}). Se continuar, passa a valer o novo.</div>` : ''}
  <div class="row"><button data-acao="nao" class="ghost">Voltar</button><button data-acao="sim" class="primary">Ligar</button></div>
`, {
  onAbrir(overlay, fechar) {
    overlay.querySelector('[data-acao="sim"]').addEventListener('click', () => fechar(true));
    overlay.querySelector('[data-acao="nao"]').addEventListener('click', () => fechar(false));
    overlay.querySelector('[data-acao="sim"]').focus();
  },
});

// Abre o fluxo. 'codigo' vem pronto quando a leitura acabou de dar "desconhecido".
export async function corrigirCodigoGerente({ codigo = '' } = {}) {
  const nuvem = window.BipNuvem;
  if (!nuvem || !nuvem.configurada || !nuvem.situacao.aparelho) {
    await aviso('Gerente: corrigir código', 'Este computador ainda não está ligado à loja. Ligue na tela inicial (código ou link do dono) e tente de novo.');
    return null;
  }
  let status;
  try { status = await nuvem.statusGerente(); } catch (_) {
    await aviso('Gerente: corrigir código', 'Sem internet agora. A correção precisa de internet. Continue bipando: o código fica guardado e dá para corrigir depois.');
    return null;
  }
  if (status === 'nao-liberada') {
    await aviso('Gerente: corrigir código', '<b>Correção pela nuvem ainda não liberada: peça ao dono.</b><br>Pode continuar bipando normalmente.');
    return null;
  }
  if (status === 'desligado') {
    await aviso('Gerente: corrigir código', '<b>O acesso da gerente está desligado.</b> Peça ao dono para criar a senha no Painel.<br>Pode continuar bipando normalmente.');
    return null;
  }
  if (!liberacao() && !(await etapaSenha(nuvem))) return null;

  let ean = limparCodigo(codigo);
  const produtos = await obterTodosProdutos();
  const porSku = [...new Map(produtos.map((p) => [p.sku, p])).values()];
  for (;;) {
    if (!liberacao()) return null;
    if (!ean) { ean = await etapaCodigo(); if (!ean) return null; }
    if (!/^[A-Za-z0-9._-]{1,40}$/.test(ean)) {
      await aviso('Código não aceito', `O código <b>${esc(ean)}</b> tem letras ou símbolos que a correção não aceita (só números, letras, ponto, traço e sublinhado, até 40). Confira se leu direito.`, 'erro');
      if (codigo) return null;
      ean = '';
      continue;
    }
    const produto = await etapaProduto(ean, porSku);
    if (!produto) { if (codigo) return null; ean = ''; if (!liberacao()) return null; continue; }
    const jaTem = await buscarProdutoPorEanComCorrecao(ean).catch(() => null);
    const ok = await etapaConfirmar(ean, produto, jaTem && jaTem.sku !== produto.sku ? jaTem : null);
    if (!ok) continue;
    const { hash, nome } = liberacao();
    try {
      const r = await nuvem.gravarCorrecaoGerente({ hash, ean, sku: produto.sku, descricao: produto.descricao, operador: nome });
      liberar(hash, nome); // mais 30 min de uso
      await abrirModal(`
        <div class="aviso-base ok aviso-grande" role="status"><b>Pronto. Este código agora é ${esc(produto.descricao || produto.sku)}.</b><br>Os bips anteriores já contam certo no Painel.</div>
        ${r.enviado ? '' : '<div class="aviso-base atencao">Sem internet agora: a correção vale neste computador e vai para os outros quando a conexão voltar.</div>'}
        <div class="row"><button data-acao="ok" class="primary">Continuar contando</button></div>
      `, { onAbrir(o, fechar) { const b = o.querySelector('[data-acao="ok"]'); b.addEventListener('click', () => fechar(true)); b.focus(); } });
      return { ean, sku: produto.sku, descricao: produto.descricao };
    } catch (e) {
      if (e.senhaMudou) sairDoAcessoGerente();
      await aviso('Não deu para gravar', esc(e.message || 'Tente de novo em instantes.'), 'erro');
      return null;
    }
  }
}
