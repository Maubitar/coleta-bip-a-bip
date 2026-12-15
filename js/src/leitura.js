// Leitura blindada de arquivos — funções puras, sem tela e sem banco. Todo CSV que entra no app
// (base do Onepet, estoque_onepet_atual.csv, arquivos das sessões) passa por aqui.
// Princípio: nada é descartado em silêncio. O que não dá para ler volta com o motivo.

// Caracteres que não aparecem na tela mas estragam comparação (controle, zero-width, BOM...).
const INVISIVEIS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u2064\uFEFF]/g;

// ---------------- Codificação ----------------

// Relatórios antigos saem na codificação do DOS (CP850), que o navegador não traz pronta.
const CP850 = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜø£Ø×ƒáíóúñÑªº¿®¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ðÐÊËÈıÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµþÞÚÛÙýÝ¯´\u00AD±‗¾¶§÷¸°¨·¹³²■\u00A0';

function pareceDOS(b) {
  let dos = 0;
  let windows = 0;
  for (const c of b) {
    if (c === 0x80 || c === 0x82 || c === 0x87 || c === 0x88 || c === 0x90 || (c >= 0xa0 && c <= 0xa3) || c === 0xc6) dos++;
    else if (c === 0xe1 || c === 0xe3 || c === 0xe7 || c === 0xe9 || c === 0xea || c === 0xed || c === 0xf3 || c === 0xf4 || c === 0xf5 || c === 0xfa) windows++;
  }
  return dos >= 3 && dos > windows * 3;
}

export function decodificar(dados) {
  const b = dados instanceof Uint8Array ? dados : new Uint8Array(dados);
  const avisos = [];
  let texto;
  let codificacao;

  if (b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) {
    codificacao = 'UTF-8 (com BOM)';
    texto = new TextDecoder('utf-8').decode(b.subarray(3));
  } else if ((b[0] === 0xff && b[1] === 0xfe) || (b[0] === 0xfe && b[1] === 0xff)) {
    codificacao = 'UTF-16';
    texto = new TextDecoder(b[0] === 0xff ? 'utf-16le' : 'utf-16be').decode(b.subarray(2));
  } else {
    const utf8 = new TextDecoder('utf-8').decode(b);
    const ruins = (utf8.match(/\uFFFD/g) || []).length;
    const bons = (utf8.match(/[^\u0000-\u007F\uFFFD]/g) || []).length;
    // Sem byte inválido, ou quase tudo válido (um ou outro estragado): é UTF-8.
    if (ruins === 0 || bons > ruins) {
      codificacao = 'UTF-8';
      texto = utf8;
    } else if (pareceDOS(b)) {
      codificacao = 'DOS (CP850)';
      texto = Array.from(b, (c) => (c < 128 ? String.fromCharCode(c) : CP850[c - 128])).join('');
    } else {
      codificacao = 'Windows-1252 (ANSI)';
      texto = new TextDecoder('windows-1252').decode(b);
    }
  }

  if (/[\uFFFD\u0080-\u009F]/.test(texto)) avisos.push('O arquivo tem caracteres inválidos — algum nome pode aparecer quebrado.');
  else if (/Ã[\u0080-¿]|Â[\u00A0-¿]|ï¿½/.test(texto)) avisos.push('O arquivo parece ter acentos já quebrados (foi salvo com a codificação errada). Vale reexportar do Onepet.');

  return { texto, codificacao, avisos };
}

// ---------------- Texto, códigos e números ----------------

// Para comparar nomes e cabeçalhos: sem acento, sem maiúscula, sem espaço sobrando ou duplo.
// Só para comparar — na tela aparece sempre o texto original.
export function chaveTexto(valor) {
  return String(valor ?? '')
    .replace(INVISIVEIS, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export const limparTexto = (valor) => String(valor ?? '').replace(INVISIVEIS, '').trim();

// EAN e SKU são sempre TEXTO (zeros à esquerda ficam).
export function limparCodigo(valor) {
  let s = String(valor ?? '').replace(INVISIVEIS, '').replace(/\s+/g, '');
  s = s.replace(/^=(?=")/, ''); // ="000123" (fórmula que o Excel usa para segurar o zero)
  s = s.replace(/["“”]/g, '').replace(/^['’‘`´]+/, '');
  return s.toUpperCase();
}

// 7,89784E+12 = o Excel transformou o código em número e os dígitos finais se perderam.
export const ehNotacaoCientifica = (codigo) => /^\d+([.,]\d+)?E\+?\d+$/i.test(String(codigo).trim());

// Variações aceitas entre EAN-13 e UPC-A (12 dígitos): o zero à esquerda a mais ou a menos.
export function variacoesDeCodigo(codigo) {
  if (/^0\d{12}$/.test(codigo)) return [codigo.slice(1)];
  if (/^\d{12}$/.test(codigo)) return ['0' + codigo];
  return [];
}

// Preço: "R$ 1.234,56", "1234,56", "1234.56", "0,00". Vazio ou ilegível volta null — nunca zero.
export function lerPreco(valor) {
  const s = String(valor ?? '').replace(INVISIVEIS, '').replace(/\s+/g, '').replace(/^R\$/i, '');
  if (s === '') return { valor: null, ilegivel: false };
  if (!/^[\d.,]+$/.test(s)) return { valor: null, ilegivel: true };
  const virgula = s.lastIndexOf(',');
  const ponto = s.lastIndexOf('.');
  let n;
  if (virgula >= 0 && ponto >= 0) {
    n = virgula > ponto ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (virgula >= 0) {
    n = s.indexOf(',') === virgula ? s.replace(',', '.') : s.replace(/,/g, '');
  } else {
    n = /^[1-9]\d{0,2}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s;
  }
  const numero = Number(n);
  return Number.isFinite(numero) ? { valor: numero, ilegivel: false } : { valor: null, ilegivel: true };
}

// Quantidade: no Onepet o ponto é decimal ("8.866" kg). Aceita negativo.
export function lerQuantidade(valor) {
  const s = String(valor ?? '').replace(INVISIVEIS, '').replace(/\s+/g, '');
  if (s === '') return { valor: null, ilegivel: false };
  if (!/^-?[\d.,]+$/.test(s)) return { valor: null, ilegivel: true };
  let n = s;
  if (s.includes(',')) n = s.replace(/\./g, '').replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1) n = s.replace(/\./g, '');
  const numero = Number(n);
  return Number.isFinite(numero) ? { valor: numero, ilegivel: false } : { valor: null, ilegivel: true };
}

// ---------------- Tabela ----------------

// Separa uma linha em campos. Aspas soltas no meio do nome (1/2" PET) ficam como texto.
// aspaFinalLiteral: segunda tentativa para o caso "TUBO 1/2"" (aspa do nome colada na de fechar).
function separarCampos(linha, sep, aspaFinalLiteral = false) {
  const campos = [];
  const n = linha.length;
  let i = 0;
  for (;;) {
    let valor = '';
    let j = i;
    while (linha[j] === ' ') j++;
    if (linha[j] === '"') {
      i = j + 1;
      let fechou = false;
      while (i < n) {
        const c = linha[i];
        if (c === '"') {
          if (linha[i + 1] === '"') {
            if (aspaFinalLiteral && (i + 2 >= n || linha[i + 2] === sep)) { valor += '"'; i += 2; fechou = true; break; }
            valor += '"'; i += 2; continue;
          }
          let k = i + 1;
          while (linha[k] === ' ') k++;
          if (k >= n || linha[k] === sep) { fechou = true; i = k; break; }
          valor += '"'; i++; continue;
        }
        valor += c; i++;
      }
      if (!fechou) return { campos, aberto: true };
    } else {
      while (i < n && linha[i] !== sep) valor += linha[i++];
    }
    campos.push(valor);
    if (i >= n) return { campos, aberto: false };
    i++;
  }
}

function detectarSeparador(linha) {
  let dentro = false;
  const total = { ',': 0, ';': 0, '\t': 0 };
  for (const c of linha) {
    if (c === '"') dentro = !dentro;
    else if (!dentro && c in total) total[c]++;
  }
  return Object.entries(total).sort((a, b) => b[1] - a[1])[0][0];
}

const CABECALHOS_CONHECIDOS = ['cod', 'codigo de barras', 'sku', 'ean', 'sessao_id'];

// Lê um CSV inteiro. Devolve o cabeçalho original, o cabeçalho normalizado (chaves), as linhas
// boas (com o número da linha no arquivo) e as puladas, cada uma com o motivo.
export function lerTabela(texto) {
  const linhas = String(texto).split(/\r\n|\n|\r/);
  if (linhas[linhas.length - 1] === '') linhas.pop();
  const vazia = (l) => l.replace(INVISIVEIS, '').replace(/[;,\t\s"]/g, '') === '';

  // O cabeçalho é a primeira das 10 primeiras linhas com um nome de coluna conhecido
  // (alguns relatórios têm um título antes); se nenhuma tiver, a primeira não vazia.
  let inicio = linhas.findIndex((l) => !vazia(l));
  if (inicio < 0) return { cabecalho: [], chaves: [], linhas: [], puladas: [], vazias: 0, titulos: 0, separador: ',', totalLinhas: 0 };
  for (let i = inicio; i < Math.min(linhas.length, inicio + 10); i++) {
    const campos = separarCampos(linhas[i], detectarSeparador(linhas[i])).campos.map((c) => chaveTexto(c).replace(/[.:]$/, ''));
    if (campos.some((c) => CABECALHOS_CONHECIDOS.includes(c))) { inicio = i; break; }
  }
  const titulos = linhas.slice(0, inicio).filter((l) => !vazia(l)).length;

  const separador = detectarSeparador(linhas[inicio]);
  const cabecalho = separarCampos(linhas[inicio], separador).campos.map(limparTexto);
  const chaves = cabecalho.map((c) => chaveTexto(c).replace(/[.:]$/, ''));
  const colunas = chaves.length;
  const serve = (r) => !r.aberto && (r.campos.length === colunas || (r.campos.length > colunas && r.campos.slice(colunas).every((c) => c.trim() === '')));

  const boas = [];
  const puladas = [];
  let vazias = 0;
  let total = 0;
  for (let i = inicio + 1; i < linhas.length; i++) {
    const linha = linhas[i];
    if (vazia(linha)) { vazias++; continue; }
    const numero = i + 1;
    total++;

    let r = separarCampos(linha, separador);
    if (!serve(r)) {
      const outra = separarCampos(linha, separador, true);
      if (serve(outra)) r = outra;
    }
    // Campo entre aspas com quebra de linha dentro: junta as linhas seguintes — mas nunca
    // "engole" uma linha que sozinha já é um registro completo.
    if (r.aberto) {
      let junto = linha;
      for (let k = 1; k <= 5 && i + k < linhas.length; k++) {
        if (serve(separarCampos(linhas[i + k], separador))) break;
        junto += '\n' + linhas[i + k];
        const tentativa = separarCampos(junto, separador);
        if (serve(tentativa)) { r = tentativa; i += k; break; }
      }
    }

    if (!serve(r)) {
      puladas.push({
        linha: numero,
        motivo: r.aberto ? 'aspas abertas e não fechadas' : r.campos.length > colunas ? 'colunas a mais que o cabeçalho' : 'colunas a menos que o cabeçalho',
        trecho: linha.slice(0, 80),
      });
      continue;
    }
    const v = {};
    chaves.forEach((chave, idx) => { if (!(chave in v)) v[chave] = r.campos[idx] ?? ''; });
    boas.push({ linha: numero, v });
  }

  return { cabecalho, chaves, linhas: boas, puladas, vazias, titulos, separador, totalLinhas: total };
}

export const nomeSeparador = (s) => ({ ',': 'vírgula', ';': 'ponto e vírgula', '\t': 'tabulação' })[s] || s;
