// Quem está por trás de cada número do resumo da importação. Funções puras, sem tela e sem banco.
// Regra: se o app acusa um problema na base, existe a lista dos produtos.
// "dado" aparece na tela (pode ter custo, venda ou estoque); "motivo" vai para o CSV e nunca tem.

const numero = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
const valorLido = (rotulo, v) => `${rotulo} = ${v === null || v === undefined ? 'vazio' : numero(v)}`;

// Acento ou caractere estragado (mesma regra do aviso de codificação).
export const temCaractereQuebrado = (t) => /[�\u0080-\u009F]|Ã[\u0080-¿]|Â[ -¿]|ï¿½/.test(String(t ?? ''));

// Título, texto de apoio e unidade de cada lista. A ordem é a do resumo.
export const TIPOS = {
  semCusto: { titulo: 'Sem custo (vazio ou zero)', ajuda: 'O valor a custo destes produtos não entra na conta. Complete no Onepet e importe de novo.' },
  semVenda: { titulo: 'Sem preço de venda (vazio ou zero)', ajuda: 'O valor a venda destes produtos não entra na conta. Complete no Onepet e importe de novo.' },
  negativos: { titulo: 'Estoque do Onepet negativo', ajuda: 'O Onepet diz que há menos que zero. A contagem vai mostrar o número certo.' },
  inativos: { titulo: 'Inativos ignorados', ajuda: 'Estão inativos no Onepet e não entraram na base.' },
  alternativos: { titulo: 'Códigos alternativos (EAN 2 a 4)', ajuda: 'Segundo, terceiro ou quarto código do mesmo produto. Todos bipam.', unidade: ['código', 'códigos'] },
  repetidos: { titulo: 'Códigos de barras repetidos', ajuda: 'O mesmo código está em mais de um produto. Vale o primeiro do arquivo: confira na prateleira e corrija no Onepet.', unidade: ['código', 'códigos'] },
  semCodigo: { titulo: 'Produtos sem código de barras que bipe', ajuda: 'O leitor não encontra estes produtos. Veja o motivo de cada um.' },
  naoLidas: { titulo: 'Linhas não lidas', ajuda: 'Estas linhas do arquivo não entraram na base.', unidade: ['linha', 'linhas'] },
  skuRepetido: { titulo: 'SKU repetido no arquivo', ajuda: 'O mesmo SKU aparece em mais de uma linha. Valem os dados da primeira.', unidade: ['linha', 'linhas'] },
  ilegiveis: { titulo: 'Valores ilegíveis', ajuda: 'O valor não pôde ser lido e ficou em branco.', unidade: ['valor', 'valores'] },
  cientifico: { titulo: 'Códigos em notação científica (recusados)', ajuda: 'O arquivo passou pelo Excel e o código se perdeu. Exporte de novo do Onepet.' },
  semNome: { titulo: 'Produtos sem nome', ajuda: 'Na contagem aparecem sem descrição. Complete no Onepet.' },
  quebrados: { titulo: 'Linhas com acento ou caractere quebrado', ajuda: 'O texto saiu estragado. Vale corrigir no Onepet e exportar de novo.', unidade: ['linha', 'linhas'] },
};

export function contarUnidade(chave, n) {
  const [um, varios] = TIPOS[chave].unidade || ['produto', 'produtos'];
  return `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;
}

export function montarListas({ porSku, donos, registros, inativos, puladas, notacaoCientifica, skusRepetidos, ilegiveis, quebrados }) {
  const codigos = new Map(); // sku -> Set de códigos (somando todas as linhas do produto)
  registros.forEach((r) => {
    const s = codigos.get(r.sku) || new Set();
    r.eans.forEach((e) => s.add(e));
    codigos.set(r.sku, s);
  });
  const vencidos = new Map(); // sku -> códigos que bipam este produto
  donos.forEach((skus, ean) => {
    const lista = vencidos.get(skus[0]) || [];
    lista.push(ean);
    vencidos.set(skus[0], lista);
  });

  const ficha = (r, extra) => ({
    sku: r.sku || '', ean: [...(codigos.get(r.sku) || [])].join(' / '), nome: r.descricao || '',
    fornecedor: r.fornecedor || '', grupo: r.grupoLinha || '', ...extra,
  });
  const ilegivel = (sku, coluna) => ilegiveis.find((i) => i.sku === sku && i.coluna === coluna);

  const listas = Object.fromEntries(Object.keys(TIPOS).map((k) => [k, []]));

  porSku.forEach((r) => {
    if (!(r.custo > 0)) {
      const x = ilegivel(r.sku, 'Custo');
      listas.semCusto.push(ficha(r, { dado: x ? `Custo = "${x.texto}" (ilegível)` : valorLido('Custo', r.custo), motivo: 'Sem custo' }));
    }
    if (!(r.venda > 0)) {
      const x = ilegivel(r.sku, 'Preço Tabela') || ilegivel(r.sku, 'Venda');
      listas.semVenda.push(ficha(r, { dado: x ? `Venda = "${x.texto}" (ilegível)` : valorLido('Venda', r.venda), motivo: 'Sem preço de venda' }));
    }
    if (!r.descricao) listas.semNome.push(ficha(r, { dado: 'Nome vazio', motivo: 'Nome vazio' }));

    if (vencidos.has(r.sku)) {
      vencidos.get(r.sku).slice(1).forEach((ean) => listas.alternativos.push({
        ...ficha(r, { dado: `Código principal: ${vencidos.get(r.sku)[0]}`, motivo: 'Código alternativo do produto' }), ean,
      }));
      return;
    }
    const meus = [...(codigos.get(r.sku) || [])];
    let motivo;
    if (meus.length) motivo = `Código repetido: ${meus.map((e) => `${e} ficou com o SKU ${donos.get(e)[0]}`).join('; ')}`;
    else if (r.codigoInvalido) motivo = `Código inválido no cadastro: ${r.codigoInvalido}`;
    else motivo = 'Código de barras vazio no cadastro';
    listas.semCodigo.push(ficha(r, { dado: motivo, motivo }));
  });

  registros.forEach((r) => {
    const n = r.estoqueLido;
    if (n < 0) listas.negativos.push(ficha(r, { dado: valorLido('Estoque', n), motivo: 'Estoque negativo no Onepet' }));
  });

  donos.forEach((skus, ean) => {
    if (skus.length < 2) return;
    listas.repetidos.push({
      ean,
      linhas: skus.map((sku, i) => {
        let situacao = 'VENCEU: é este produto que o código bipa';
        if (i > 0) {
          const outro = (vencidos.get(sku) || [])[0];
          situacao = outro ? `Perdeu este código; ainda bipa pelo código ${outro}` : 'Perdeu: ficou SEM código que bipe';
        }
        return { ...ficha(porSku.get(sku), { dado: situacao, motivo: situacao }), ean };
      }),
    });
  });

  listas.inativos = inativos;
  listas.naoLidas = puladas.map((p) => ({
    sku: p.sku || '', ean: p.ean || '', nome: p.trecho || '', fornecedor: p.fornecedor || '', grupo: p.grupo || '',
    dado: `Linha ${p.linha}: ${p.motivo}`, motivo: `Linha ${p.linha}: ${p.motivo}`,
  }));
  listas.cientifico = notacaoCientifica.map((c) => ({
    sku: c.sku, ean: c.codigo, nome: c.nome, fornecedor: c.fornecedor || '', grupo: c.grupo || '',
    dado: `Linha ${c.linha}: código ${c.codigo}`, motivo: `Linha ${c.linha}: código em notação científica`,
  }));
  listas.skuRepetido = skusRepetidos.map((s) => ({
    ...ficha(porSku.get(s.sku), { dado: `Linha ${s.linha}: SKU repetido`, motivo: `Linha ${s.linha}: SKU repetido` }), nome: s.nome,
  }));
  listas.ilegiveis = ilegiveis.map((i) => ({
    sku: i.sku, ean: [...(codigos.get(i.sku) || [])].join(' / '), nome: i.nome, fornecedor: (porSku.get(i.sku) || {}).fornecedor || '', grupo: (porSku.get(i.sku) || {}).grupoLinha || '',
    dado: `Linha ${i.linha}: ${i.coluna} = "${i.texto}"`, motivo: `Linha ${i.linha}: valor ilegível na coluna ${i.coluna}`,
  }));
  listas.quebrados = quebrados;
  return listas;
}

// ---------------- CSV para o Excel em português ----------------
// Separador ";", e SKU/código como ="0001" para o Excel não comer o zero nem virar 7,89E+12.
// Só estas colunas: nada de custo, venda ou estoque.
const aspasCSV = (s) => (/[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const textoFixo = (v) => `="${v.replace(/"/g, '""')}"`;
const celula = (v, comoCodigo) => {
  const s = String(v ?? '').replace(/[\r\n\t]+/g, ' ');
  if (!s) return '';
  return aspasCSV(comoCodigo || /^[=+\-@]/.test(s) ? textoFixo(s) : s);
};

export function csvDaLista(linhas) {
  const corpo = linhas.map((l) => [celula(l.sku, true), celula(l.ean, true), celula(l.nome), celula(l.fornecedor), celula(l.grupo), celula(l.motivo)].join(';'));
  return ['SKU;Código de barras;Nome;Fornecedor;Grupo;Motivo', ...corpo].join('\r\n') + '\r\n';
}
