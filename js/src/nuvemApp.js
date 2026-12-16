// Ligação com o Firebase. Duas entradas separadas no mesmo navegador:
//   'aparelho' — login anônimo do computador da loja (envia contagens, recebe a lista de produtos);
//   'gestor'   — e-mail e senha do gestor (vê o consolidado e publica a lista).
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, connectAuthEmulator } from 'firebase/auth';
import { initializeFirestore, connectFirestoreEmulator, setLogLevel } from 'firebase/firestore';

// Só em localhost: os testes automáticos usam o emulador, nunca o projeto de verdade.
function emTeste() {
  try {
    return ['localhost', '127.0.0.1'].includes(location.hostname) && localStorage.getItem('bipabip_emulador') === '1';
  } catch (e) { return false; }
}

export const configuracao = emTeste()
  ? { apiKey: 'demo', authDomain: 'demo-bipabip.firebaseapp.com', projectId: 'demo-bipabip', appId: 'demo' }
  : window.BIPABIP_FIREBASE || null;

const abertos = new Map();

export function abrirNuvem(papel) {
  if (!configuracao) return null;
  if (abertos.has(papel)) return abertos.get(papel);
  setLogLevel('silent'); // sem internet o SDK reclama a cada tentativa; o app mostra o indicador
  const app = initializeApp(configuracao, papel);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  const banco = initializeFirestore(app, {});
  if (emTeste()) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(banco, '127.0.0.1', 8080);
  }
  const aberto = { auth, banco };
  abertos.set(papel, aberto);
  return aberto;
}

export const comPrazo = (promessa, ms = 15000) => Promise.race([
  promessa,
  new Promise((_, rejeitar) => setTimeout(() => rejeitar(Object.assign(new Error('sem resposta'), { code: 'unavailable' })), ms)),
]);

export function explicarErro(e) {
  const codigo = (e && e.code) || '';
  if (/unavailable|network/.test(codigo)) return 'Sem internet (ou o Firebase não respondeu). Tente de novo.';
  if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(codigo)) return 'E-mail ou senha não conferem.';
  if (/too-many-requests/.test(codigo)) return 'Muitas tentativas. Espere alguns minutos.';
  if (/operation-not-allowed|admin-restricted/.test(codigo)) return 'O tipo de login não está ativado no console do Firebase (ver o guia).';
  if (/permission-denied/.test(codigo)) return 'Sem permissão — confira o código, o cadastro do gestor e as regras publicadas.';
  if (/resource-exhausted/.test(codigo)) return 'A cota gratuita de hoje do Firebase acabou. Use o plano B (.zip).';
  return `Erro: ${(e && e.message) || e}`;
}
