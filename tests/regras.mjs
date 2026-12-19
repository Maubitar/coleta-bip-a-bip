// Testa o firestore.rules no emulador. Rodar:
//   npx firebase-tools emulators:exec --only firestore --project demo-bipabip "node tests/regras.mjs"
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, deleteDoc, collection, serverTimestamp, writeBatch, setLogLevel } from 'firebase/firestore';

setLogLevel('silent');
const env = await initializeTestEnvironment({
  projectId: 'demo-bipabip',
  firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 },
});
await env.clearFirestore();

let total = 0;
let falhas = 0;
async function teste(nome, deve, promessa) {
  total++;
  try {
    await (deve ? assertSucceeds(promessa) : assertFails(promessa));
    console.log(`OK    ${deve ? 'permite' : 'NEGA   '} ${nome}`);
  } catch (e) {
    falhas++;
    console.log(`FALHA ${deve ? 'devia permitir' : 'devia negar'}: ${nome} — ${String(e.message).slice(0, 200)}`);
  }
}

await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  await setDoc(doc(db, 'gestores/GESTOR'), { ativo: true });
  await setDoc(doc(db, 'codigos/CODIGOBOM'), { ativo: true, criadoEm: 'x' });
  await setDoc(doc(db, 'codigos/CODIGOVELHO'), { ativo: false, criadoEm: 'x' });
});

const gestor = env.authenticatedContext('GESTOR').firestore();
const pc1 = env.authenticatedContext('PC1').firestore();
const pc2 = env.authenticatedContext('PC2').firestore();
const estranho = env.authenticatedContext('ESTRANHO').firestore();
const anonimo = env.unauthenticatedContext().firestore();

const aparelho = (extra = {}) => ({ codigo: 'CODIGOBOM', nome: 'PC-1', vistoEm: serverTimestamp(), setor: '', operador: '', sessaoId: '', pendentes: 0, versaoApp: '3.0.0', ...extra });
const sessao = (uid, extra = {}) => ({
  uid, sessaoId: 's1', dispositivo: 'PC-1', setor: 'Loja', operador: 'Ana', inicio: '2026-12-15T10:00:00Z', fim: '', status: 'aberta',
  versao: 5, itens: '1001:3;1002:-1;A%3A9:2.5;', desconhecidos: '7890000000000:1;', totalSkus: 3, totalUnidades: 4.5,
  ultimaLeitura: '2026-12-15T10:05:00Z', atualizadoEm: serverTimestamp(), versaoApp: '3.0.0', ...extra,
});

console.log('\n— pareamento');
await teste('entrar sem login', false, setDoc(doc(anonimo, 'dispositivos/X'), aparelho()));
await teste('parear com código errado', false, setDoc(doc(pc1, 'dispositivos/PC1'), aparelho({ codigo: 'NAOEXISTE' })));
await teste('parear com código desativado', false, setDoc(doc(pc1, 'dispositivos/PC1'), aparelho({ codigo: 'CODIGOVELHO' })));
await teste('parear no nome de outro', false, setDoc(doc(pc1, 'dispositivos/PC2'), aparelho()));
await teste('parear com código certo (PC1)', true, setDoc(doc(pc1, 'dispositivos/PC1'), aparelho()));
await teste('parear com código certo (PC2)', true, setDoc(doc(pc2, 'dispositivos/PC2'), aparelho({ nome: 'PC-2' })));
await teste('presença: atualizar o próprio', true, setDoc(doc(pc1, 'dispositivos/PC1'), aparelho({ setor: 'Loja', operador: 'Ana', pendentes: 3 })));
await teste('presença: mexer no de outro', false, setDoc(doc(pc1, 'dispositivos/PC2'), aparelho()));
await teste('listar códigos (PC)', false, getDocs(collection(pc1, 'codigos')));
await teste('criar código (PC)', false, setDoc(doc(pc1, 'codigos/MEU'), { ativo: true }));
await teste('virar gestor sozinho', false, setDoc(doc(pc1, 'gestores/PC1'), { ativo: true }));
await teste('gestor lista computadores', true, getDocs(collection(gestor, 'dispositivos')));
await teste('PC lista computadores', false, getDocs(collection(pc1, 'dispositivos')));

console.log('\n— balanço e sessões');
await teste('gestor cria balanço', true, setDoc(doc(gestor, 'balancos/B1'), { nome: 'Balanço', iniciadoEm: '2026-12-15T09:00:00Z' }));
await teste('gestor define o balanço atual', true, setDoc(doc(gestor, 'estado/atual'), { balancoId: 'B1', nome: 'Balanço', iniciadoEm: '2026-12-15T09:00:00Z' }));
await teste('PC muda o balanço atual', false, setDoc(doc(pc1, 'estado/atual'), { balancoId: 'B2' }));
await teste('PC lê o balanço atual', true, getDoc(doc(pc1, 'estado/atual')));
await teste('estranho lê o balanço atual', false, getDoc(doc(estranho, 'estado/atual')));
await teste('PC grava a própria sessão', true, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_s1'), sessao('PC1')));
await teste('PC reenvia a mesma fotografia', true, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_s1'), sessao('PC1')));
await teste('PC manda versão mais velha', false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_s1'), sessao('PC1', { versao: 4 })));
await teste('PC grava sessão no nome de outro', false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC2_s9'), sessao('PC1')));
await teste('PC2 sobrescreve sessão do PC1', false, setDoc(doc(pc2, 'balancos/B1/sessoes/PC1_s1'), sessao('PC2')));
await teste('PC2 apaga sessão do PC1', false, deleteDoc(doc(pc2, 'balancos/B1/sessoes/PC1_s1')));
await teste('PC lê sessões', false, getDocs(collection(pc1, 'balancos/B1/sessoes')));
await teste('estranho (sem código) grava sessão', false, setDoc(doc(estranho, 'balancos/B1/sessoes/ESTRANHO_s1'), sessao('ESTRANHO')));
await teste('gestor lê as sessões', true, getDocs(collection(gestor, 'balancos/B1/sessoes')));
await teste('quantidade negativa (avisa no app, não bloqueia)', true, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_neg'), sessao('PC1', { itens: '1001:-50;', totalUnidades: -50 })));
await teste('sessão vazia', true, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_vazia'), sessao('PC1', { itens: '', desconhecidos: '', totalSkus: 0, totalUnidades: 0 })));
const grande = Array.from({ length: 11520 }, (_, i) => `${100000 + i}:${i % 97};`).join('');
await teste(`sessão com 11.520 SKUs (${Math.round(grande.length / 1024)} KB)`, true, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_grande'), sessao('PC1', { itens: grande, totalSkus: 11520 })));
await teste('sessão grande com preço escondido no fim', false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_grande2'), sessao('PC1', { itens: grande + '999:1:12.50;' })));

console.log('\n— TESTE NEGATIVO: nada financeiro entra');
for (const campo of ['custo', 'venda', 'estoque', 'valorTotalCusto', 'markup', 'precoTabela']) {
  await teste(`sessão com campo "${campo}"`, false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_fin'), sessao('PC1', { [campo]: 12.5 })));
  await teste(`computador com campo "${campo}"`, false, setDoc(doc(pc1, 'dispositivos/PC1'), aparelho({ [campo]: 12.5 })));
  await teste(`gestor: sessão/balanço com "${campo}"`, false, setDoc(doc(gestor, 'balancos/B1'), { nome: 'x', iniciadoEm: 'y', [campo]: 12.5 }));
  await teste(`gestor: base com "${campo}"`, false, setDoc(doc(gestor, 'base/atual'), { versao: 'v', partes: 1, produtos: 1, codigos: 1, publicadoEm: 'x', [campo]: 12.5 }));
  await teste(`gestor: parte da base com "${campo}"`, false, setDoc(doc(gestor, 'baseParte/v_0'), { versao: 'v', n: 0, dados: '1\tA\tG\t789\n', [campo]: 12.5 }));
}
await teste('itens com coluna de custo (sku:qtd:custo)', false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_fin'), sessao('PC1', { itens: '1001:3:12.50;' })));
await teste('itens como objeto com custo', false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_fin'), sessao('PC1', { itens: { 1001: { qtd: 3, custo: 12.5 } } })));
await teste('base com 5a coluna (custo)', false, setDoc(doc(gestor, 'baseParte/v_0'), { versao: 'v', n: 0, dados: '1\tA\tG\t789\t12,50\n' }));
await teste('coleção qualquer com custo', false, setDoc(doc(gestor, 'precos/1'), { custo: 1 }));

console.log('\n— venda durante o balanço (3.1.0)');
const vendas = '1001|2|CUP100|1765000000000;1002|1||1765000001000;DESCONHECIDO%3a789|1|A-7|1765000002000;';
await teste('sessão com vendas (SKU|qtd|cupom|hora)', true, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_v1'), sessao('PC1', { vendas, vendasVersao: 3 })));
await teste('reenviar as mesmas vendas (sem duplicar)', true, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_v1'), sessao('PC1', { vendas, vendasVersao: 3 })));
await teste('venda com quantidade decimal (peso)', true, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_v2'), sessao('PC1', { vendas: '1001|0.75||1765000000000;', vendasVersao: 1 })));
await teste('sessão sem vendas (como na 3.0.x)', true, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_v3'), sessao('PC1')));
await teste('vendas vazias (todas desfeitas)', true, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_v4'), sessao('PC1', { vendas: '', vendasVersao: 4 })));
const muitas = Array.from({ length: 5000 }, (_, i) => `${100000 + i}|1|CUP${i}|${1765000000000 + i};`).join('');
await teste(`5.000 vendas numa sessão (${Math.round(muitas.length / 1024)} KB)`, true, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_v5'), sessao('PC1', { vendas: muitas, vendasVersao: 5000 })));
await teste('PC grava vendas no nome de outro', false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC2_v1'), sessao('PC1', { vendas, vendasVersao: 3 })));
await teste('PC2 sobrescreve vendas do PC1', false, setDoc(doc(pc2, 'balancos/B1/sessoes/PC1_v1'), sessao('PC2', { vendas, vendasVersao: 3 })));
await teste('PC lê as vendas das sessões', false, getDocs(collection(pc1, 'balancos/B1/sessoes')));
await teste('gestor lê as vendas', true, getDoc(doc(gestor, 'balancos/B1/sessoes/PC1_v1')));
await teste('vendas com preço (5º campo)', false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_vf'), sessao('PC1', { vendas: '1001|2|CUP100|1765000000000|12.50;', vendasVersao: 1 })));
await teste('vendas com preço no lugar da quantidade (1001|12,50)', false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_vf'), sessao('PC1', { vendas: '1001|12,50|CUP|1765000000000;', vendasVersao: 1 })));
await teste('vendas sem a hora (3 campos)', false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_vf'), sessao('PC1', { vendas: '1001|2|CUP;', vendasVersao: 1 })));
await teste('vendas com hora que não é número', false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_vf'), sessao('PC1', { vendas: '1001|2|CUP|ontem;', vendasVersao: 1 })));
await teste('vendas como objeto com custo', false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_vf'), sessao('PC1', { vendas: { 1001: { qtd: 2, custo: 12.5 } }, vendasVersao: 1 })));
await teste('vendas como lista', false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_vf'), sessao('PC1', { vendas: [{ sku: '1001', qtd: 2 }], vendasVersao: 1 })));
await teste('vendas sem o ";" final', false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_vf'), sessao('PC1', { vendas: '1001|2|CUP|1765000000000', vendasVersao: 1 })));
await teste('vendasVersao que não é número', false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_vf'), sessao('PC1', { vendas, vendasVersao: 'x' })));
for (const campo of ['custoVenda', 'precoVenda', 'estoqueOnepet', 'vendasValor', 'totalVendido', 'margem']) {
  await teste(`sessão com vendas e o campo "${campo}"`, false, setDoc(doc(pc1, 'balancos/B1/sessoes/PC1_vf'), sessao('PC1', { vendas, vendasVersao: 3, [campo]: 12.5 })));
}

console.log('\n— lista de produtos');
const parte = Array.from({ length: 500 }, (_, i) => `${1000 + i}\tRação Premium para Cães Adultos Sabor Carne e Arroz 15kg ${i}\tALIMENTAÇÃO\t7891234567${String(i).padStart(3, '0')},17891234567${String(i).padStart(3, '0')}\n`).join('');
await teste(`gestor publica parte com 500 produtos (${Math.round(parte.length / 1024)} KB)`, true, setDoc(doc(gestor, 'baseParte/v1_0'), { versao: 'v1', n: 0, dados: parte }));
await teste('gestor publica o índice da base', true, setDoc(doc(gestor, 'base/atual'), { versao: 'v1', partes: 1, produtos: 500, codigos: 1000, publicadoEm: 'x' }));
await teste('PC lê a lista de produtos', true, getDoc(doc(pc1, 'baseParte/v1_0')));
await teste('PC altera a lista de produtos', false, setDoc(doc(pc1, 'baseParte/v1_0'), { versao: 'v1', n: 0, dados: '' }));
await teste('estranho lê a lista de produtos', false, getDoc(doc(estranho, 'baseParte/v1_0')));

console.log('\n— acesso da gerente: correção de código pela nuvem (3.3.0)');
const H1 = 'a'.repeat(64); // hash da senha certa (o app usa SHA-256 com prefixo fixo)
const H2 = 'b'.repeat(64); // hash de uma senha errada
const correcao = (extra = {}) => ({ ean: '7890000000001', sku: '1001', descricao: 'Ração Premium 15kg', operador: 'Dona Lúcia', dispositivo: 'PC-1', criadoEm: serverTimestamp(), ...extra });
const chave = (hash) => ({ hash, criadoEm: serverTimestamp() });
const lote = (db, uid, id, hash, extra = {}) => {
  const b = writeBatch(db);
  b.set(doc(db, `chavesGerente/${uid}_${id}`), chave(hash));
  b.set(doc(db, `correcoesCodigo/${uid}_${id}`), correcao(extra));
  return b.commit();
};
await teste('PC cria o acesso da gerente', false, setDoc(doc(pc1, 'acessoGerente/atual'), { hash: H1, atualizadoEm: serverTimestamp() }));
await teste('gestor cria o acesso da gerente (hash)', true, setDoc(doc(gestor, 'acessoGerente/atual'), { hash: H1, atualizadoEm: serverTimestamp() }));
await teste('gestor grava senha em texto puro (não é hash)', false, setDoc(doc(gestor, 'acessoGerente/atual'), { hash: 'senha123', atualizadoEm: serverTimestamp() }));
await teste('gestor liga o aviso "acesso ligado"', true, setDoc(doc(gestor, 'gerenteStatus/atual'), { ativo: true, atualizadoEm: serverTimestamp() }));
await teste('PC lê o aviso "acesso ligado"', true, getDoc(doc(pc1, 'gerenteStatus/atual')));
await teste('PC lê o documento de acesso (hash)', false, getDoc(doc(pc1, 'acessoGerente/atual')));
await teste('PC lista o documento de acesso', false, getDocs(collection(pc1, 'acessoGerente')));
await teste('estranho lê o aviso de acesso', false, getDoc(doc(estranho, 'gerenteStatus/atual')));
await teste('gestor lê o documento de acesso', true, getDoc(doc(gestor, 'acessoGerente/atual')));
await teste('PC2 está pareado (para os testes seguintes)', true, setDoc(doc(pc2, 'dispositivos/PC2'), aparelho({ nome: 'PC-2' })));
await teste('conferir senha: documento-chave com o hash certo', true, setDoc(doc(pc1, 'chavesGerente/PC1_prova'), chave(H1)));
await teste('conferir senha: documento-chave com hash errado', false, setDoc(doc(pc1, 'chavesGerente/PC1_prova'), chave(H2)));
await teste('conferir senha de novo (regravar a prova)', true, setDoc(doc(pc1, 'chavesGerente/PC1_prova'), chave(H1)));
await teste('senha certa em lote: grava a correção', true, lote(pc1, 'PC1', 'c1', H1));
await teste('senha errada em lote: recusada', false, lote(pc1, 'PC1', 'c2', H2));
await teste('correção sem o documento-chave (sem lote)', false, setDoc(doc(pc1, 'correcoesCodigo/PC1_c3'), correcao()));
await teste('correção com chave de hash errado já gravada antes', false, (async () => { await assertFails(setDoc(doc(pc1, 'chavesGerente/PC1_c4'), chave(H2))); return setDoc(doc(pc1, 'correcoesCodigo/PC1_c4'), correcao()); })());
await teste('correção apontando para a chave de OUTRO computador', false, (async () => { const b = writeBatch(pc1); b.set(doc(pc1, 'chavesGerente/PC1_c5'), chave(H1)); b.set(doc(pc1, 'correcoesCodigo/PC1_c5x'), correcao()); return b.commit(); })());
await teste('PC2 cria correção no nome do PC1', false, lote(pc2, 'PC1', 'c6', H1));
await teste('PC2 com a senha certa grava a própria', true, lote(pc2, 'PC2', 'c7', H1, { dispositivo: 'PC-2' }));
await teste('estranho (sem parear) com a senha certa', false, lote(estranho, 'ESTRANHO', 'c8', H1));
await teste('sem login com a senha certa', false, lote(anonimo, 'X', 'c9', H1));
for (const campo of ['custo', 'venda', 'preco', 'estoque', 'precoVenda', 'markup']) {
  await teste(`correção com campo "${campo}"`, false, lote(pc1, 'PC1', `f${campo}`, H1, { [campo]: 12.5 }));
}
await teste('correção com descrição acima de 120 letras', false, lote(pc1, 'PC1', 'c10', H1, { descricao: 'x'.repeat(121) }));
await teste('correção com descrição de 120 letras', true, lote(pc1, 'PC1', 'c11', H1, { descricao: 'x'.repeat(120) }));
await teste('correção com código de barras vazio', false, lote(pc1, 'PC1', 'c12', H1, { ean: '' }));
await teste('correção com código de barras com espaço e símbolos', false, lote(pc1, 'PC1', 'c13', H1, { ean: '78 9;0' }));
await teste('correção sem SKU', false, lote(pc1, 'PC1', 'c14', H1, { sku: '' }));
await teste('correção com data falsa (criadoEm que não é a hora do servidor)', false, lote(pc1, 'PC1', 'c15', H1, { criadoEm: '2020-01-01' }));
await teste('PC lê as correções (para aplicar no próprio computador)', true, getDocs(collection(pc1, 'correcoesCodigo')));
await teste('estranho lê as correções', false, getDocs(collection(estranho, 'correcoesCodigo')));
await teste('PC lê os documentos-chave', false, getDoc(doc(pc1, 'chavesGerente/PC1_c1')));
await teste('PC lista os documentos-chave', false, getDocs(collection(pc1, 'chavesGerente')));
await teste('gestor lê os documentos-chave', true, getDoc(doc(gestor, 'chavesGerente/PC1_c1')));
await teste('PC apaga uma correção', false, deleteDoc(doc(pc1, 'correcoesCodigo/PC1_c1')));
await teste('PC altera uma correção já gravada', false, setDoc(doc(pc1, 'correcoesCodigo/PC1_c1'), correcao({ sku: '9999' })));
await teste('PC apaga um documento-chave', false, deleteDoc(doc(pc1, 'chavesGerente/PC1_c1')));
await teste('gestor lê e lista as correções', true, getDocs(collection(gestor, 'correcoesCodigo')));
await teste('gestor "desfaz": apaga a correção', true, deleteDoc(doc(gestor, 'correcoesCodigo/PC1_c1')));
await teste('gestor apaga o documento-chave', true, deleteDoc(doc(gestor, 'chavesGerente/PC1_c1')));
await teste('o dono troca a senha (novo hash)', true, setDoc(doc(gestor, 'acessoGerente/atual'), { hash: H2, atualizadoEm: serverTimestamp() }));
await teste('depois de trocar: a senha antiga é recusada', false, lote(pc1, 'PC1', 'c16', H1));
await teste('depois de trocar: a senha nova vale', true, lote(pc1, 'PC1', 'c17', H2));
await teste('o dono desliga o acesso (apaga o hash)', true, deleteDoc(doc(gestor, 'acessoGerente/atual')));
await teste('acesso desligado: nem a senha antiga nem a nova gravam', false, lote(pc1, 'PC1', 'c18', H2));
await teste('acesso desligado: documento-chave recusado', false, setDoc(doc(pc1, 'chavesGerente/PC1_prova'), chave(H2)));

console.log('\n— ajustes manuais da contagem (3.3.0)');
const ajusteDoc = (uid, extra = {}) => ({ uid, sessaoId: 's1', dispositivo: 'PC-1', ajustes: '1001|3|5|2026-12-19T10:00:00.000Z;DESCONHECIDO%3A789|2|0|2026-12-19T10:01:00.000Z;', versao: 7, atualizadoEm: serverTimestamp(), ...extra });
await teste('PC grava os próprios ajustes', true, setDoc(doc(pc1, 'balancos/B1/ajustes/PC1_s1'), ajusteDoc('PC1')));
await teste('PC reenvia os ajustes (sem duplicar)', true, setDoc(doc(pc1, 'balancos/B1/ajustes/PC1_s1'), ajusteDoc('PC1')));
await teste('ajustes vazios', true, setDoc(doc(pc1, 'balancos/B1/ajustes/PC1_s2'), ajusteDoc('PC1', { ajustes: '' })));
await teste('PC grava ajustes no nome de outro', false, setDoc(doc(pc1, 'balancos/B1/ajustes/PC2_s1'), ajusteDoc('PC1')));
await teste('PC2 sobrescreve ajustes do PC1', false, setDoc(doc(pc2, 'balancos/B1/ajustes/PC1_s1'), ajusteDoc('PC2')));
await teste('PC lê os ajustes', false, getDocs(collection(pc1, 'balancos/B1/ajustes')));
await teste('gestor lê os ajustes', true, getDocs(collection(gestor, 'balancos/B1/ajustes')));
await teste('ajustes com preço (5º campo)', false, setDoc(doc(pc1, 'balancos/B1/ajustes/PC1_s3'), ajusteDoc('PC1', { ajustes: '1001|3|5|hora|12.50;' })));
await teste('ajustes com letra no lugar da quantidade', false, setDoc(doc(pc1, 'balancos/B1/ajustes/PC1_s3'), ajusteDoc('PC1', { ajustes: '1001|tres|5|hora;' })));
for (const campo of ['custo', 'venda', 'estoque']) {
  await teste(`ajustes com campo "${campo}"`, false, setDoc(doc(pc1, 'balancos/B1/ajustes/PC1_s4'), ajusteDoc('PC1', { [campo]: 12.5 })));
}
await teste('PC apaga os próprios ajustes', true, deleteDoc(doc(pc1, 'balancos/B1/ajustes/PC1_s2')));
await teste('estranho grava ajustes', false, setDoc(doc(estranho, 'balancos/B1/ajustes/ESTRANHO_s1'), ajusteDoc('ESTRANHO')));

console.log('\n— revogação');
await teste('gestor remove um computador', true, deleteDoc(doc(gestor, 'dispositivos/PC2')));
await teste('computador removido grava sessão', false, setDoc(doc(pc2, 'balancos/B1/sessoes/PC2_s1'), sessao('PC2')));
await teste('PC apaga a própria sessão', true, deleteDoc(doc(pc1, 'balancos/B1/sessoes/PC1_s1')));

console.log(`\n${total - falhas}/${total} testes de regras passaram. FALHAS: ${falhas}`);
await env.cleanup();
process.exit(falhas ? 1 : 0);
