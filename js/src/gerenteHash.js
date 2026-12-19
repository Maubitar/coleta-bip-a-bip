// Senha da gerente: na nuvem fica só o HASH (SHA-256 com prefixo fixo do app), nunca a senha.
export const PREFIXO_SENHA = 'bipabip-gerente-v1:';

export async function hashDaSenha(senha) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(PREFIXO_SENHA + String(senha)));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
