// CSV — geração (a leitura fica em leitura.js). Separador vírgula, aspas RFC4180.

export function paraCampoCSV(valor) {
  const s = valor === null || valor === undefined ? '' : String(valor);
  if (/[",\n\r;]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

export function gerarCSV(colunas, linhas) {
  const cabecalho = colunas.join(',');
  const corpo = linhas
    .map((linha) => colunas.map((c) => paraCampoCSV(linha[c])).join(','))
    .join('\r\n');
  return cabecalho + '\r\n' + corpo + (corpo ? '\r\n' : '');
}

