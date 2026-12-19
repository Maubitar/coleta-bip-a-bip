// Link/QR único da loja: coleta.html#loja=CODIGO (ou o antigo index.html#parear=CODIGO).
// Quem abre o link já entra ligado ao balanço, sem digitar nada. O código digitado na tela
// inicial continua funcionando. O código fica fora do histórico do navegador logo na abertura.
import { ligarComputador } from './parearTela.js';

export function codigoDoLink() {
  const params = new URLSearchParams(location.hash.slice(1));
  const codigo = params.get('loja') || params.get('parear') || '';
  if (params.has('loja') || params.has('parear')) history.replaceState(null, '', location.pathname + location.search);
  return codigo.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

// Endereço do link da loja a partir do código (usado pelo Painel).
export function linkDaLoja(codigo, enderecoBase) {
  return `${enderecoBase}coleta.html#loja=${String(codigo).toUpperCase().replace(/[^A-Z0-9]/g, '')}`;
}

// Liga este computador pelo link. 'avisar' recebe ({ tipo: 'ligando'|'ok'|'ja'|'erro', texto }).
export async function ligarPeloLink(codigo, avisar) {
  const nuvem = window.BipNuvem;
  if (!codigo) return;
  if (!nuvem || !nuvem.configurada) { avisar({ tipo: 'erro', texto: 'A nuvem ainda não foi configurada neste app. Avise o gestor.' }); return; }
  await nuvem.pronto;
  if (nuvem.situacao.aparelho) {
    avisar({ tipo: 'ja', texto: 'Este computador já está ligado à loja. Pode contar.' });
    return;
  }
  avisar({ tipo: 'ligando', texto: 'Ligando este computador à loja…' });
  const ok = await ligarComputador(codigo);
  if (ok) avisar({ tipo: 'ok', texto: 'Computador ligado à loja. Pode começar a contar: a lista de produtos chega sozinha.' });
  else avisar({ tipo: 'erro', texto: 'Não consegui ligar. Confira a internet e peça ao gestor um link ou código novo.', repetir: () => ligarPeloLink(codigo, avisar) });
}
