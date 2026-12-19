// Testa o firestore.rules no emulador. Rodar:
//   npx firebase-tools emulators:exec --only firestore --project demo-bipabip "node tests/regras.mjs"
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, deleteDoc, collection, serverTimestamp, setLogLevel } from 'firebase/firestore';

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

console.log('\n— revogação');
await teste('gestor remove um computador', true, deleteDoc(doc(gestor, 'dispositivos/PC2')));
await teste('computador removido grava sessão', false, setDoc(doc(pc2, 'balancos/B1/sessoes/PC2_s1'), sessao('PC2')));
await teste('PC apaga a própria sessão', true, deleteDoc(doc(pc1, 'balancos/B1/sessoes/PC1_s1')));

console.log(`\n${total - falhas}/${total} testes de regras passaram. FALHAS: ${falhas}`);
await env.cleanup();
process.exit(falhas ? 1 : 0);
