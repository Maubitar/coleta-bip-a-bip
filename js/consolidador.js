// Gerado automaticamente a partir de js/src/consolidador.js — não editar direto. Ver js/src/.
(() => {
  // js/src/versao.js
  var BUILD = "6b59658";

  // js/src/marca.js
  function colocar(seletor, arquivo) {
    document.querySelectorAll(seletor).forEach((el) => {
      const img = new Image();
      img.className = "logo";
      img.alt = "Pet's Go";
      img.src = arquivo;
      el.prepend(img);
      el.classList.add("com-logo");
    });
  }
  colocar(".topbar .brand", "icons/logo-cabecalho.png");
  colocar(".so-imprimir", "icons/logo-cabecalho.png");

  // js/src/swRegistro.js
  var URL_PUBLICADA = "https://maubitar.github.io/coleta-bip-a-bip/";
  var INTERVALO_CHECAGEM_MS = 15 * 60 * 1e3;
  var viaArquivo = location.protocol === "file:";
  var registro = null;
  function ocupado() {
    if (document.querySelector(".modal-overlay")) return true;
    try {
      return typeof window.__bipOcupado === "function" && window.__bipOcupado();
    } catch (e) {
      return false;
    }
  }
  async function atualizarAgora() {
    try {
      if (registro) await registro.update();
      if (window.caches) {
        const nomes = await caches.keys();
        if (navigator.onLine) await Promise.all(nomes.filter((n) => n.startsWith("bipabip-")).map((n) => caches.delete(n)));
      }
    } catch (e) {
    }
    window.location.reload();
  }
  function mostrarAvisoNovaVersao(versaoNova) {
    if (document.getElementById("avisoNovaVersao")) return;
    const barra = document.createElement("div");
    barra.id = "avisoNovaVersao";
    barra.className = "aviso-versao";
    const texto = document.createElement("span");
    texto.textContent = viaArquivo ? `Nova versão disponível (${versaoNova}). Este computador abre o app de uma pasta — peça ao gerente para atualizar a pasta.` : "Nova versão disponível.";
    barra.appendChild(texto);
    if (!viaArquivo) {
      const botao = document.createElement("button");
      botao.className = "primary";
      botao.textContent = "Atualizar";
      botao.addEventListener("click", atualizarAgora);
      barra.appendChild(botao);
    }
    document.body.prepend(barra);
  }
  async function checarVersaoPublicada() {
    try {
      const url = (viaArquivo ? URL_PUBLICADA : "") + "versao.json";
      const resposta = await fetch(url, { cache: "no-store" });
      if (!resposta.ok) return;
      const publicada = await resposta.json();
      if (!publicada.build || publicada.build === BUILD) return;
      if (registro) registro.update().catch(() => {
      });
      mostrarAvisoNovaVersao(publicada.versao);
    } catch (e) {
    }
  }
  if ("serviceWorker" in navigator && !viaArquivo) {
    let tinhaControlador = !!navigator.serviceWorker.controller;
    let jaRecarregou = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!tinhaControlador) {
        tinhaControlador = true;
        return;
      }
      if (jaRecarregou) return;
      if (ocupado()) {
        mostrarAvisoNovaVersao("");
        return;
      }
      jaRecarregou = true;
      window.location.reload();
    });
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((reg) => {
        registro = reg;
        reg.update().catch(() => {
        });
      }).catch(() => {
      });
    });
  }
  window.addEventListener("load", () => {
    checarVersaoPublicada();
    setInterval(checarVersaoPublicada, INTERVALO_CHECAGEM_MS);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) checarVersaoPublicada();
    });
  });

  // js/src/csv.js
  function paraCampoCSV(valor) {
    const s = valor === null || valor === void 0 ? "" : String(valor);
    if (/[",\n\r;]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }
  function gerarCSV(colunas, linhas) {
    const cabecalho = colunas.join(",");
    const corpo = linhas.map((linha) => colunas.map((c) => paraCampoCSV(linha[c])).join(",")).join("\r\n");
    return cabecalho + "\r\n" + corpo + (corpo ? "\r\n" : "");
  }

  // js/src/leitura.js
  var INVISIVEIS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u2064\uFEFF]/g;
  var CP850 = "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜø£Ø×ƒáíóúñÑªº¿®¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ðÐÊËÈıÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµþÞÚÛÙýÝ¯´­±‗¾¶§÷¸°¨·¹³²■ ";
  function pareceDOS(b) {
    let dos = 0;
    let windows = 0;
    for (const c of b) {
      if (c === 128 || c === 130 || c === 135 || c === 136 || c === 144 || c >= 160 && c <= 163 || c === 198) dos++;
      else if (c === 225 || c === 227 || c === 231 || c === 233 || c === 234 || c === 237 || c === 243 || c === 244 || c === 245 || c === 250) windows++;
    }
    return dos >= 3 && dos > windows * 3;
  }
  function decodificar(dados) {
    const b = dados instanceof Uint8Array ? dados : new Uint8Array(dados);
    const avisos = [];
    let texto;
    let codificacao;
    if (b[0] === 239 && b[1] === 187 && b[2] === 191) {
      codificacao = "UTF-8 (com BOM)";
      texto = new TextDecoder("utf-8").decode(b.subarray(3));
    } else if (b[0] === 255 && b[1] === 254 || b[0] === 254 && b[1] === 255) {
      codificacao = "UTF-16";
      texto = new TextDecoder(b[0] === 255 ? "utf-16le" : "utf-16be").decode(b.subarray(2));
    } else {
      const utf8 = new TextDecoder("utf-8").decode(b);
      const ruins = (utf8.match(/\uFFFD/g) || []).length;
      const bons = (utf8.match(/[^\u0000-\u007F\uFFFD]/g) || []).length;
      if (ruins === 0 || bons > ruins) {
        codificacao = "UTF-8";
        texto = utf8;
      } else if (pareceDOS(b)) {
        codificacao = "DOS (CP850)";
        texto = Array.from(b, (c) => c < 128 ? String.fromCharCode(c) : CP850[c - 128]).join("");
      } else {
        codificacao = "Windows-1252 (ANSI)";
        texto = new TextDecoder("windows-1252").decode(b);
      }
    }
    if (/[\uFFFD\u0080-\u009F]/.test(texto)) avisos.push("O arquivo tem caracteres inválidos — algum nome pode aparecer quebrado.");
    else if (/Ã[\u0080-¿]|Â[\u00A0-¿]|ï¿½/.test(texto)) avisos.push("O arquivo parece ter acentos já quebrados (foi salvo com a codificação errada). Vale reexportar do Onepet.");
    return { texto, codificacao, avisos };
  }
  function chaveTexto(valor) {
    return String(valor ?? "").replace(INVISIVEIS, "").normalize("NFD").replace(/[\u0300-\u036F]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  }
  var limparTexto = (valor) => String(valor ?? "").replace(INVISIVEIS, "").trim();
  function limparCodigo(valor) {
    let s = String(valor ?? "").replace(INVISIVEIS, "").replace(/\s+/g, "");
    s = s.replace(/^=(?=")/, "");
    s = s.replace(/["“”]/g, "").replace(/^['’‘`´]+/, "");
    return s.toUpperCase();
  }
  var ehNotacaoCientifica = (codigo) => /^\d+([.,]\d+)?E\+?\d+$/i.test(String(codigo).trim());
  function lerQuantidade(valor) {
    const s = String(valor ?? "").replace(INVISIVEIS, "").replace(/\s+/g, "");
    if (s === "") return { valor: null, ilegivel: false };
    if (!/^-?[\d.,]+$/.test(s)) return { valor: null, ilegivel: true };
    let n = s;
    if (s.includes(",")) n = s.replace(/\./g, "").replace(",", ".");
    else if ((s.match(/\./g) || []).length > 1) n = s.replace(/\./g, "");
    const numero = Number(n);
    return Number.isFinite(numero) ? { valor: numero, ilegivel: false } : { valor: null, ilegivel: true };
  }
  function separarCampos(linha, sep, aspaFinalLiteral = false) {
    const campos = [];
    const n = linha.length;
    let i = 0;
    for (; ; ) {
      let valor = "";
      let j = i;
      while (linha[j] === " ") j++;
      if (linha[j] === '"') {
        i = j + 1;
        let fechou = false;
        while (i < n) {
          const c = linha[i];
          if (c === '"') {
            if (linha[i + 1] === '"') {
              if (aspaFinalLiteral && (i + 2 >= n || linha[i + 2] === sep)) {
                valor += '"';
                i += 2;
                fechou = true;
                break;
              }
              valor += '"';
              i += 2;
              continue;
            }
            let k = i + 1;
            while (linha[k] === " ") k++;
            if (k >= n || linha[k] === sep) {
              fechou = true;
              i = k;
              break;
            }
            valor += '"';
            i++;
            continue;
          }
          valor += c;
          i++;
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
    const total = { ",": 0, ";": 0, "	": 0 };
    for (const c of linha) {
      if (c === '"') dentro = !dentro;
      else if (!dentro && c in total) total[c]++;
    }
    return Object.entries(total).sort((a, b) => b[1] - a[1])[0][0];
  }
  var CABECALHOS_CONHECIDOS = ["cod", "codigo de barras", "sku", "ean", "sessao_id"];
  function lerTabela(texto) {
    const linhas = String(texto).split(/\r\n|\n|\r/);
    if (linhas[linhas.length - 1] === "") linhas.pop();
    const vazia = (l) => l.replace(INVISIVEIS, "").replace(/[;,\t\s"]/g, "") === "";
    let inicio = linhas.findIndex((l) => !vazia(l));
    if (inicio < 0) return { cabecalho: [], chaves: [], linhas: [], puladas: [], vazias: 0, titulos: 0, separador: ",", totalLinhas: 0 };
    for (let i = inicio; i < Math.min(linhas.length, inicio + 10); i++) {
      const campos = separarCampos(linhas[i], detectarSeparador(linhas[i])).campos.map((c) => chaveTexto(c).replace(/[.:]$/, ""));
      if (campos.some((c) => CABECALHOS_CONHECIDOS.includes(c))) {
        inicio = i;
        break;
      }
    }
    const titulos = linhas.slice(0, inicio).filter((l) => !vazia(l)).length;
    const separador = detectarSeparador(linhas[inicio]);
    const cabecalho = separarCampos(linhas[inicio], separador).campos.map(limparTexto);
    const chaves = cabecalho.map((c) => chaveTexto(c).replace(/[.:]$/, ""));
    const colunas = chaves.length;
    const serve = (r) => !r.aberto && (r.campos.length === colunas || r.campos.length > colunas && r.campos.slice(colunas).every((c) => c.trim() === ""));
    const boas = [];
    const puladas = [];
    let vazias = 0;
    let total = 0;
    for (let i = inicio + 1; i < linhas.length; i++) {
      const linha = linhas[i];
      if (vazia(linha)) {
        vazias++;
        continue;
      }
      const numero = i + 1;
      total++;
      let r = separarCampos(linha, separador);
      if (!serve(r)) {
        const outra = separarCampos(linha, separador, true);
        if (serve(outra)) r = outra;
      }
      if (r.aberto) {
        let junto = linha;
        for (let k = 1; k <= 5 && i + k < linhas.length; k++) {
          if (serve(separarCampos(linhas[i + k], separador))) break;
          junto += "\n" + linhas[i + k];
          const tentativa = separarCampos(junto, separador);
          if (serve(tentativa)) {
            r = tentativa;
            i += k;
            break;
          }
        }
      }
      if (!serve(r)) {
        puladas.push({
          linha: numero,
          motivo: r.aberto ? "aspas abertas e não fechadas" : r.campos.length > colunas ? "colunas a mais que o cabeçalho" : "colunas a menos que o cabeçalho",
          trecho: linha.slice(0, 80)
        });
        continue;
      }
      const v = {};
      chaves.forEach((chave, idx) => {
        if (!(chave in v)) v[chave] = r.campos[idx] ?? "";
      });
      boas.push({ linha: numero, v });
    }
    return { cabecalho, chaves, linhas: boas, puladas, vazias, titulos, separador, totalLinhas: total };
  }

  // js/src/util.js
  function carimboArquivo(data = /* @__PURE__ */ new Date()) {
    const p = (n) => String(n).padStart(2, "0");
    return data.getFullYear().toString() + p(data.getMonth() + 1) + p(data.getDate()) + "_" + p(data.getHours()) + p(data.getMinutes()) + p(data.getSeconds());
  }
  function formatarDataHora(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    const p = (n) => String(n).padStart(2, "0");
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
  function limparParaArquivo(texto) {
    return String(texto || "SEM_NOME").normalize("NFD").replace(/[\u0300-\u036F]/g, "").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").toUpperCase() || "SEM_NOME";
  }
  function baixarArquivo(nome, conteudo, tipo = "text/csv;charset=utf-8") {
    const blob = new Blob(["\uFEFF" + conteudo], { type: tipo });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1e4);
  }
  function escapar(texto) {
    return String(texto ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function formatarMoeda(valor) {
    return (Number(valor) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  // js/src/ui.js
  function toast(mensagem, tipo = "") {
    const container = document.getElementById("toastContainer") || document.body;
    const el = document.createElement("div");
    el.className = "toast" + (tipo ? " " + tipo : "");
    el.textContent = mensagem;
    container.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(() => {
      el.classList.remove("show");
      setTimeout(() => el.remove(), 250);
    }, 2600);
  }
  function abrirModal(htmlConteudo, { onAbrir } = {}) {
    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.className = "modal-overlay";
      overlay.innerHTML = `<div class="modal-box">${htmlConteudo}</div>`;
      document.body.appendChild(overlay);
      function fechar(valor) {
        overlay.remove();
        document.removeEventListener("keydown", onEsc, true);
        resolve(valor);
      }
      function onEsc(ev) {
        if (ev.key === "Escape") {
          ev.preventDefault();
          fechar(null);
        }
      }
      document.addEventListener("keydown", onEsc, true);
      overlay.addEventListener("click", (ev) => {
        if (ev.target === overlay) fechar(null);
      });
      if (onAbrir) onAbrir(overlay, fechar);
    });
  }

  // js/src/zip.js
  var enc = new TextEncoder();
  function crc32(bytes) {
    let c = ~0;
    for (let i = 0; i < bytes.length; i++) {
      c ^= bytes[i];
      for (let k = 0; k < 8; k++) c = c >>> 1 ^ 3988292384 & -(c & 1);
    }
    return ~c >>> 0;
  }
  function u16(n) {
    return new Uint8Array([n & 255, n >>> 8 & 255]);
  }
  function u32(n) {
    return new Uint8Array([n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24 & 255]);
  }
  function concatU8(arrays) {
    const total = arrays.reduce((s, a) => s + a.length, 0);
    const out = new Uint8Array(total);
    let o = 0;
    for (const a of arrays) {
      out.set(a, o);
      o += a.length;
    }
    return out;
  }
  function dosDateTime(d = /* @__PURE__ */ new Date()) {
    const time = (d.getHours() & 31) << 11 | (d.getMinutes() & 63) << 5 | d.getSeconds() >> 1 & 31;
    const date = (d.getFullYear() - 1980 & 127) << 9 | (d.getMonth() + 1 & 15) << 5 | d.getDate() & 31;
    return { time, date };
  }
  function criarZip(arquivos) {
    const { time, date } = dosDateTime();
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    for (const arq of arquivos) {
      const nameBytes = enc.encode(arq.nome);
      const dataBytes = enc.encode(arq.conteudo);
      const crc = crc32(dataBytes);
      const local = concatU8([
        u32(67324752),
        u16(20),
        u16(2048),
        u16(0),
        u16(time),
        u16(date),
        u32(crc),
        u32(dataBytes.length),
        u32(dataBytes.length),
        u16(nameBytes.length),
        u16(0),
        nameBytes
      ]);
      localParts.push(local, dataBytes);
      const central = concatU8([
        u32(33639248),
        u16(20),
        u16(20),
        u16(2048),
        u16(0),
        u16(time),
        u16(date),
        u32(crc),
        u32(dataBytes.length),
        u32(dataBytes.length),
        u16(nameBytes.length),
        u16(0),
        u16(0),
        u16(0),
        u16(0),
        u32(0),
        u32(offset),
        nameBytes
      ]);
      centralParts.push(central);
      offset += local.length + dataBytes.length;
    }
    const cdOffset = offset;
    const cdBytes = concatU8(centralParts);
    const eocd = concatU8([
      u32(101010256),
      u16(0),
      u16(0),
      u16(arquivos.length),
      u16(arquivos.length),
      u32(cdBytes.length),
      u32(cdOffset),
      u16(0)
    ]);
    return new Blob([...localParts, cdBytes, eocd], { type: "application/zip" });
  }
  async function lerZip(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    let eocdPos = -1;
    for (let i = bytes.length - 22; i >= 0 && i >= bytes.length - 22 - 65557; i--) {
      if (view.getUint32(i, true) === 101010256) {
        eocdPos = i;
        break;
      }
    }
    if (eocdPos === -1) throw new Error("Arquivo .zip inválido ou corrompido.");
    const totalEntradas = view.getUint16(eocdPos + 10, true);
    let cdOffset = view.getUint32(eocdPos + 16, true);
    const dec = new TextDecoder("utf-8");
    const resultado = [];
    for (let i = 0; i < totalEntradas; i++) {
      if (view.getUint32(cdOffset, true) !== 33639248) throw new Error("Diretório central do .zip corrompido.");
      const metodo = view.getUint16(cdOffset + 10, true);
      const tamanhoComprimido = view.getUint32(cdOffset + 20, true);
      const tamanhoOriginal = view.getUint32(cdOffset + 24, true);
      const nomeLen = view.getUint16(cdOffset + 28, true);
      const extraLen = view.getUint16(cdOffset + 30, true);
      const comentarioLen = view.getUint16(cdOffset + 32, true);
      const localHeaderOffset = view.getUint32(cdOffset + 42, true);
      const nome = dec.decode(bytes.slice(cdOffset + 46, cdOffset + 46 + nomeLen));
      if (metodo !== 0) {
        throw new Error(`Arquivo "${nome}" está compactado (não suportado). Reexporte pelo app ou extraia o .zip antes de importar.`);
      }
      const localNomeLen = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dadosInicio = localHeaderOffset + 30 + localNomeLen + localExtraLen;
      const dados = bytes.slice(dadosInicio, dadosInicio + tamanhoOriginal);
      resultado.push({ nome, bytes: dados });
      cdOffset += 46 + nomeLen + extraLen + comentarioLen;
    }
    return resultado;
  }

  // js/src/db.js
  var DB_NAME = "bipabip_db";
  var DB_VERSION = 2;
  var _dbPromise = null;
  function abrirDB() {
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (ev) => {
        const db = req.result;
        if (!db.objectStoreNames.contains("produtos")) {
          const s = db.createObjectStore("produtos", { keyPath: "ean" });
          s.createIndex("sku", "sku", { unique: false });
        }
        if (!db.objectStoreNames.contains("correcoes")) {
          const s = db.createObjectStore("correcoes", { keyPath: "ean" });
          s.createIndex("sku", "sku", { unique: false });
        }
        if (!db.objectStoreNames.contains("sessoes")) {
          const s = db.createObjectStore("sessoes", { keyPath: "id" });
          s.createIndex("status", "status", { unique: false });
          s.createIndex("maquina", "maquina", { unique: false });
        }
        if (!db.objectStoreNames.contains("log")) {
          const s = db.createObjectStore("log", { keyPath: "id", autoIncrement: true });
          s.createIndex("sessaoId", "sessaoId", { unique: false });
        }
        if (!db.objectStoreNames.contains("itens")) {
          const s = db.createObjectStore("itens", { keyPath: "id" });
          s.createIndex("sessaoId", "sessaoId", { unique: false });
        }
        if (!db.objectStoreNames.contains("config")) {
          db.createObjectStore("config", { keyPath: "key" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error("Upgrade do banco bloqueado por outra aba aberta."));
    });
    return _dbPromise;
  }
  function tx(db, stores, modo, executor) {
    return new Promise((resolve, reject) => {
      const t = db.transaction(stores, modo);
      let resultado;
      t.oncomplete = () => resolve(resultado);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error("Transação abortada"));
      Promise.resolve(executor(t)).then((r) => {
        resultado = r;
      }).catch((e) => {
        try {
          t.abort();
        } catch (_) {
        }
        reject(e);
      });
    });
  }
  function avisar(evento = "bip:mudou") {
    if (typeof window !== "undefined") window.dispatchEvent(new Event(evento));
  }
  function reqProm(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function getConfig(chave, padrao = null) {
    const db = await abrirDB();
    return tx(db, ["config"], "readonly", async (t) => {
      const r = await reqProm(t.objectStore("config").get(chave));
      return r ? r.value : padrao;
    });
  }
  async function setConfig(chave, valor) {
    const db = await abrirDB();
    return tx(db, ["config"], "readwrite", async (t) => {
      t.objectStore("config").put({ key: chave, value: valor });
    });
  }
  async function contarProdutos() {
    const db = await abrirDB();
    return tx(db, ["produtos"], "readonly", async (t) => {
      return await reqProm(t.objectStore("produtos").count());
    });
  }
  async function obterTodosProdutos() {
    const db = await abrirDB();
    return tx(db, ["produtos"], "readonly", async (t) => {
      return await reqProm(t.objectStore("produtos").getAll());
    });
  }
  async function listarCorrecoes() {
    const db = await abrirDB();
    return tx(db, ["correcoes"], "readonly", async (t) => {
      const todas = await reqProm(t.objectStore("correcoes").getAll());
      return todas.sort((a, b) => new Date(b.data_correcao) - new Date(a.data_correcao));
    });
  }
  async function listarSessoes({ maquina = null, status = null } = {}) {
    const db = await abrirDB();
    return tx(db, ["sessoes"], "readonly", async (t) => {
      const todas = await reqProm(t.objectStore("sessoes").getAll());
      return todas.filter((s) => (maquina ? s.maquina === maquina : true) && (status ? s.status === status : true));
    });
  }
  async function obterItensSessao(sessaoId) {
    const db = await abrirDB();
    return tx(db, ["itens"], "readonly", async (t) => {
      const idx = t.objectStore("itens").index("sessaoId");
      return await reqProm(idx.getAll(IDBKeyRange.only(sessaoId)));
    });
  }
  async function anotarExclusao(t, sessoes) {
    const alvo = sessoes.filter((s) => s && s.balancoId && s.balancoId !== "fora").map((s) => ({ sessaoId: s.id, balancoId: s.balancoId }));
    if (!alvo.length) return;
    const store = t.objectStore("config");
    const atual = await reqProm(store.get("nuvemExcluir"));
    store.put({ key: "nuvemExcluir", value: [...atual ? atual.value : [], ...alvo] });
  }
  async function resetarDadosDispositivo({ manterNoConsolidado = false } = {}) {
    const db = await abrirDB();
    const apagados = await tx(db, ["sessoes", "log", "itens", "config"], "readwrite", async (t) => {
      if (!manterNoConsolidado) await anotarExclusao(t, await reqProm(t.objectStore("sessoes").getAll()));
      t.objectStore("config").delete("consolidacaoAtual");
      const totalSessoes = await reqProm(t.objectStore("sessoes").count());
      const totalLog = await reqProm(t.objectStore("log").count());
      await reqProm(t.objectStore("sessoes").clear());
      await reqProm(t.objectStore("log").clear());
      await reqProm(t.objectStore("itens").clear());
      return { sessoesApagadas: totalSessoes, leiturasApagadas: totalLog };
    });
    avisar();
    return apagados;
  }

  // js/src/auth.js
  var CHAVE_HASH = "senhaGerenteHash";
  var CHAVE_SALT = "senhaGerenteSalt";
  function paraHex(buffer) {
    return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  function gerarSalt() {
    const arr = crypto.getRandomValues(new Uint8Array(16));
    return paraHex(arr.buffer);
  }
  async function hashSenha(senha, salt) {
    const dados = new TextEncoder().encode(`${salt}:${senha}`);
    const buffer = await crypto.subtle.digest("SHA-256", dados);
    return paraHex(buffer);
  }
  async function senhaGerenteConfigurada() {
    return await getConfig(CHAVE_HASH, null) !== null;
  }
  async function definirSenhaGerente(novaSenha) {
    const salt = gerarSalt();
    const hash = await hashSenha(novaSenha, salt);
    await setConfig(CHAVE_SALT, salt);
    await setConfig(CHAVE_HASH, hash);
  }
  async function verificarSenhaGerente(senha) {
    const salt = await getConfig(CHAVE_SALT, null);
    const hashArmazenado = await getConfig(CHAVE_HASH, null);
    if (!salt || !hashArmazenado) return false;
    const hash = await hashSenha(senha, salt);
    return hash === hashArmazenado;
  }

  // js/src/authGate.js
  function montarGateSenha({ viewLoginId = "view-login", onLiberado }) {
    const viewLogin = document.getElementById(viewLoginId);
    const inputSenha = document.getElementById("inputSenha");
    const inputSenhaConfirmar = document.getElementById("inputSenhaConfirmar");
    const campoConfirmarSenha = document.getElementById("campoConfirmarSenha");
    const loginInstrucao = document.getElementById("loginInstrucao");
    const lblSenha = document.getElementById("lblSenha");
    const loginErro = document.getElementById("loginErro");
    const btnEntrar = document.getElementById("btnEntrar");
    let modoDefinirSenha = false;
    async function iniciar() {
      modoDefinirSenha = !await senhaGerenteConfigurada();
      if (modoDefinirSenha) {
        loginInstrucao.textContent = "Nenhuma senha definida ainda. Crie a senha de acesso à área do Gerente (só ela mostra valores em R$).";
        lblSenha.textContent = "Nova senha";
        campoConfirmarSenha.classList.remove("hidden");
        btnEntrar.textContent = "Definir e entrar";
      } else {
        loginInstrucao.textContent = "Digite a senha do Gerente para continuar.";
        lblSenha.textContent = "Senha";
        campoConfirmarSenha.classList.add("hidden");
        btnEntrar.textContent = "Entrar";
      }
      inputSenha.value = "";
      inputSenhaConfirmar.value = "";
      loginErro.textContent = "";
      inputSenha.focus();
    }
    async function tentarEntrar() {
      loginErro.textContent = "";
      if (modoDefinirSenha && await senhaGerenteConfigurada()) {
        await iniciar();
        return;
      }
      const senha = inputSenha.value;
      if (!senha || senha.length < 4) {
        loginErro.textContent = "A senha precisa ter pelo menos 4 caracteres.";
        return;
      }
      if (modoDefinirSenha) {
        if (senha !== inputSenhaConfirmar.value) {
          loginErro.textContent = "As senhas não conferem.";
          return;
        }
        await definirSenhaGerente(senha);
        viewLogin.classList.add("hidden");
        onLiberado();
        return;
      }
      const ok = await verificarSenhaGerente(senha);
      if (ok) {
        viewLogin.classList.add("hidden");
        onLiberado();
        return;
      }
      loginErro.textContent = "Senha incorreta.";
      inputSenha.value = "";
      inputSenha.focus();
    }
    btnEntrar.addEventListener("click", tentarEntrar);
    inputSenha.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && campoConfirmarSenha.classList.contains("hidden")) tentarEntrar();
    });
    inputSenhaConfirmar.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") tentarEntrar();
    });
    iniciar();
  }

  // js/src/analise.js
  var formatarQtd = (n) => (Number(n) || 0).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  var formatarPct = (n) => `${(Number(n) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  var compararSku = (a, b) => chaveTexto(a).localeCompare(chaveTexto(b), "pt-BR", { numeric: true });
  function mapaBase(produtos) {
    const base = /* @__PURE__ */ new Map();
    produtos.forEach((p) => {
      if (base.has(p.sku)) return;
      base.set(p.sku, {
        sku: p.sku,
        descricao: p.descricao || "",
        grupoLinha: p.grupoLinha || "",
        subGrupo: p.subGrupo || "",
        custo: p.custo || 0,
        venda: p.venda || 0,
        estoque: p.estoque || 0,
        codigoRepetido: !!p.codigoRepetido
      });
    });
    return base;
  }
  function acumular(mapa, nome, item) {
    const chave = chaveTexto(nome);
    const linha = mapa.get(chave) || { nome, unidades: 0, custo: 0, venda: 0, margem: 0 };
    linha.unidades += item.qtd;
    linha.custo += item.custo;
    linha.venda += item.venda;
    linha.margem += item.margem;
    mapa.set(chave, linha);
  }
  var porValor = (mapa) => [...mapa.values()].sort((a, b) => b.custo - a.custo || compararSku(a.nome, b.nome));
  function analisar({ sessoes, produtos = [], desconhecidos = [], estoqueManual: estoqueManual2 = null }) {
    const base = mapaBase(produtos);
    const porSku = /* @__PURE__ */ new Map();
    const porSetor = /* @__PURE__ */ new Map();
    const porGrupo = /* @__PURE__ */ new Map();
    const porSubGrupo = /* @__PURE__ */ new Map();
    const totais = { unidades: 0, custo: 0, venda: 0, margem: 0, vendaComMargem: 0 };
    sessoes.forEach((s) => {
      s.itens.forEach((i) => {
        if (!i.sku || !i.qtd) return;
        const info = base.get(i.sku);
        const custo = i.valorTotalCusto || 0;
        const venda = i.valorTotalVenda || 0;
        const temMargem = custo > 0 && venda > 0;
        const item = { qtd: i.qtd, custo, venda, margem: temMargem ? venda - custo : 0 };
        totais.unidades += item.qtd;
        totais.custo += custo;
        totais.venda += venda;
        totais.margem += item.margem;
        if (temMargem) totais.vendaComMargem += venda;
        acumular(porSetor, s.setor || "Sem setor", item);
        const grupo = info && info.grupoLinha || "Sem grupo";
        acumular(porGrupo, grupo, item);
        acumular(porSubGrupo, `${grupo} › ${info && info.subGrupo || "Sem sub grupo"}`, item);
        const linha = porSku.get(i.sku) || {
          sku: i.sku,
          descricao: info && info.descricao || i.descricao || "",
          grupoLinha: info && info.grupoLinha || "",
          naBase: !!info,
          codigoRepetido: !!(info && info.codigoRepetido),
          qtd: 0,
          custoTotal: 0,
          vendaTotal: 0,
          setores: /* @__PURE__ */ new Map()
        };
        linha.qtd += i.qtd;
        linha.custoTotal += custo;
        linha.vendaTotal += venda;
        const origem = s.dispositivo ? `${s.setor} [${s.dispositivo}]` : s.setor;
        linha.setores.set(origem, (linha.setores.get(origem) || 0) + i.qtd);
        porSku.set(i.sku, linha);
      });
    });
    porSku.forEach((l) => {
      l.custoUnit = l.qtd ? l.custoTotal / l.qtd : 0;
      l.vendaUnit = l.qtd ? l.vendaTotal / l.qtd : 0;
      l.semCusto = !(l.custoTotal > 0);
      l.semVenda = !(l.vendaTotal > 0);
    });
    totais.skus = porSku.size;
    totais.margemPct = totais.vendaComMargem ? totais.margem / totais.vendaComMargem * 100 : 0;
    const contados = [...porSku.values()];
    const estoqueDe = (sku) => {
      if (estoqueManual2) return estoqueManual2.get(sku) ?? 0;
      const info = base.get(sku);
      return info ? info.estoque : 0;
    };
    const temReferenciaOnepet = !!estoqueManual2 || [...base.values()].some((p) => p.estoque !== 0);
    const cobertura = {
      skusBase: base.size,
      skusContados: 0,
      skusFora: 0,
      faltam: 0,
      faltamComEstoque: 0,
      valorBase: 0,
      valorContado: 0,
      valorFalta: 0
    };
    base.forEach((p, sku) => {
      const valor = Math.max(estoqueDe(sku), 0) * p.custo;
      cobertura.valorBase += valor;
      if (porSku.has(sku)) {
        cobertura.skusContados++;
        cobertura.valorContado += valor;
      } else {
        cobertura.faltam++;
        if (estoqueDe(sku) > 0) cobertura.faltamComEstoque++;
        cobertura.valorFalta += valor;
      }
    });
    cobertura.skusFora = porSku.size - cobertura.skusContados;
    cobertura.pctSkus = cobertura.skusBase ? cobertura.skusContados / cobertura.skusBase * 100 : 0;
    cobertura.pctValor = cobertura.valorBase ? cobertura.valorContado / cobertura.valorBase * 100 : 0;
    const comparacao = [];
    const universo = /* @__PURE__ */ new Set([...base.keys(), ...porSku.keys(), ...estoqueManual2 ? estoqueManual2.keys() : []]);
    const onepet = { disponivel: temReferenciaOnepet, valorSistema: 0, valorContado: totais.custo, sobras: 0, faltas: 0, naoContados: 0, negativos: 0, valorNegativos: 0 };
    universo.forEach((sku) => {
      const contado = porSku.get(sku);
      const info = base.get(sku);
      const qtdSistema = estoqueDe(sku);
      const qtdContada = contado ? contado.qtd : 0;
      const custoUnit = contado ? contado.custoUnit : info ? info.custo : 0;
      const valorSistema = qtdSistema * custoUnit;
      onepet.valorSistema += valorSistema;
      if (qtdSistema < 0) {
        onepet.negativos++;
        onepet.valorNegativos += valorSistema;
      }
      const diffQtd = qtdContada - qtdSistema;
      const diffValor = diffQtd * custoUnit;
      if (!contado) onepet.naoContados += diffValor;
      else if (diffValor > 0) onepet.sobras += diffValor;
      else onepet.faltas += diffValor;
      if (temReferenciaOnepet && Math.abs(diffQtd) > 1e-9) {
        comparacao.push({
          sku,
          contado: !!contado,
          codigoRepetido: !!(info && info.codigoRepetido),
          descricao: contado && contado.descricao || info && info.descricao || "",
          grupoLinha: info && info.grupoLinha || "",
          qtdContada,
          qtdSistema,
          diffQtd,
          custoUnit,
          diffValor,
          setores: contado ? textoSetores(contado.setores) : "—"
        });
      }
    });
    onepet.saldo = onepet.valorContado - onepet.valorSistema;
    comparacao.sort((a, b) => Math.abs(b.diffValor) - Math.abs(a.diffValor) || Math.abs(b.diffQtd) - Math.abs(a.diffQtd) || compararSku(a.sku, b.sku));
    const eans = /* @__PURE__ */ new Map();
    desconhecidos.forEach((d) => eans.set(d.ean, (eans.get(d.ean) || 0) + d.qtd));
    const listaDesconhecidos = [...eans.entries()].filter(([, qtd]) => qtd).map(([ean, qtd]) => ({ ean, qtd })).sort((a, b) => b.qtd - a.qtd || compararSku(a.ean, b.ean));
    return {
      totais,
      porSku,
      porSetor: porValor(porSetor),
      porGrupo: porValor(porGrupo),
      porSubGrupo: porValor(porSubGrupo),
      top20: contados.filter((l) => l.custoTotal > 0).sort((a, b) => b.custoTotal - a.custoTotal || compararSku(a.sku, b.sku)).slice(0, 20),
      cobertura,
      onepet,
      comparacao,
      semCusto: contados.filter((l) => l.semCusto).sort((a, b) => compararSku(a.sku, b.sku)),
      semVenda: contados.filter((l) => l.semVenda).sort((a, b) => compararSku(a.sku, b.sku)),
      codigoRepetido: contados.filter((l) => l.codigoRepetido).sort((a, b) => compararSku(a.sku, b.sku)),
      desconhecidos: { lista: listaDesconhecidos, distintos: listaDesconhecidos.length, unidades: listaDesconhecidos.reduce((a, d) => a + d.qtd, 0) },
      listaOnepet: contados.slice().sort((a, b) => compararSku(a.sku, b.sku)).map((l) => ({ sku: l.sku, descricao: l.descricao, qtd: l.qtd, codigoRepetido: l.codigoRepetido })),
      parcial: sessoes.some((s) => s.status && s.status !== "finalizada")
    };
  }
  function textoSetores(setores) {
    return [...setores.entries()].map(([setor, qtd]) => `${setor} ${formatarQtd(qtd)}`).join(" · ");
  }
  function prioridades(resultado, { incluirNaoContados = false } = {}) {
    return incluirNaoContados ? resultado.comparacao : resultado.comparacao.filter((l) => l.contado);
  }
  function textoResumo(r, { sessoes = 0, fonte = "" } = {}) {
    const sinal = (n) => n > 0 ? "+" : "";
    const linhas = [
      "RESUMO DO BALANÇO — Coleta Bip-a-Bip (Pet's Go)",
      `Gerado em: ${(/* @__PURE__ */ new Date()).toLocaleString("pt-BR")}`
    ];
    if (fonte) linhas.push(`Fonte: ${fonte}`);
    if (r.parcial) linhas.push("ATENÇÃO: VALORES PARCIAIS — há sessão ainda em andamento.");
    linhas.push(
      "",
      "NÚMEROS PRINCIPAIS",
      `- Sessões somadas: ${sessoes}`,
      `- Valor do estoque contado a CUSTO: ${formatarMoeda(r.totais.custo)}`,
      `- Valor do estoque contado a VENDA: ${formatarMoeda(r.totais.venda)}`,
      `- Margem potencial: ${formatarMoeda(r.totais.margem)} (${formatarPct(r.totais.margemPct)} sobre a venda)`,
      `- SKUs contados: ${r.totais.skus} · unidades: ${formatarQtd(r.totais.unidades)}`
    );
    if (r.cobertura.skusBase) {
      linhas.push(`- Cobertura: ${r.cobertura.skusContados} de ${r.cobertura.skusBase} SKUs da base (${formatarPct(r.cobertura.pctSkus)}); ${formatarPct(r.cobertura.pctValor)} do valor de custo da base; faltam ${r.cobertura.faltam}`);
    } else {
      linhas.push("- Cobertura: base de produtos não importada neste computador.");
    }
    linhas.push(`- EANs desconhecidos: ${r.desconhecidos.distintos} (${formatarQtd(r.desconhecidos.unidades)} unidades, fora do valor)`);
    linhas.push(`- Itens contados sem custo: ${r.semCusto.length} · sem preço de venda: ${r.semVenda.length}`);
    linhas.push("");
    if (r.onepet.disponivel) {
      const top = prioridades(r).slice(0, 10);
      linhas.push("MAIORES IMPACTOS (itens contados × Onepet, a custo)");
      if (!top.length) linhas.push("- Os itens contados batem com o Onepet.");
      top.forEach((d, i) => {
        linhas.push(`${i + 1}. SKU ${d.sku} ${d.descricao} — contado ${formatarQtd(d.qtdContada)}, Onepet ${formatarQtd(d.qtdSistema)} (${sinal(d.diffQtd)}${formatarQtd(d.diffQtd)} un., ${formatarMoeda(d.diffValor)}) — ${d.setores}`);
      });
    } else {
      linhas.push("MAIORES IMPACTOS: sem referência de estoque do Onepet neste computador.");
    }
    if (r.semCusto.length) {
      linhas.push("", "ITENS CONTADOS SEM CUSTO (não entram no valor)");
      r.semCusto.forEach((l) => linhas.push(`- SKU ${l.sku} ${l.descricao} (${formatarQtd(l.qtd)} un.)`));
    }
    if (r.codigoRepetido.length) {
      linhas.push("", "CÓDIGO DE BARRAS REPETIDO NO CADASTRO (revisar antes de lançar)");
      r.codigoRepetido.forEach((l) => linhas.push(`- SKU ${l.sku} ${l.descricao} (${formatarQtd(l.qtd)} un.)`));
    }
    return linhas.join("\n");
  }

  // js/src/fontes.js
  var CHAVE_CONSOLIDACAO = "consolidacaoAtual";
  var centavos = (n) => Math.round(n * 100) / 100;
  function precificar(sessoes, produtos) {
    const base = mapaBase(produtos);
    return sessoes.map((s) => ({
      ...s,
      itens: s.itens.map((i) => {
        const p = base.get(i.sku);
        const custoUnit = p && p.custo || 0;
        const vendaUnit = p && p.venda || 0;
        return { ...i, custoUnit, vendaUnit, valorTotalCusto: centavos(custoUnit * i.qtd), valorTotalVenda: centavos(vendaUnit * i.qtd) };
      })
    }));
  }
  async function carregarSessoesDoDispositivo() {
    const sessoes = (await listarSessoes({})).sort((a, b) => new Date(b.inicio) - new Date(a.inicio));
    return Promise.all(sessoes.map(async (s) => {
      const itens = (await obterItensSessao(s.id)).filter((i) => i.qtd !== 0);
      const desconhecido = (i) => String(i.chave).startsWith("DESCONHECIDO:");
      return {
        id: s.id,
        setor: s.setor,
        operador: s.operador,
        inicio: s.inicio,
        fim: s.fim,
        status: s.status,
        dispositivo: s.maquina,
        balancoId: s.balancoId,
        itens: itens.filter((i) => !desconhecido(i)).map((i) => ({
          sku: i.sku,
          descricao: i.descricao,
          qtd: i.qtd
        })),
        desconhecidos: itens.filter(desconhecido).map((i) => ({ ean: i.ean, qtd: i.qtd }))
      };
    }));
  }
  async function carregarConsolidadoAutomatico() {
    const nuvem = await getConfig("nuvemConsolidado", null);
    if (!nuvem || !nuvem.balanco) return null;
    const { balanco } = nuvem;
    const porId = /* @__PURE__ */ new Map();
    let zipDeOutroBalanco = 0;
    const zip = await obterConsolidacao();
    for (const s of zip ? zip.sessoes : []) {
      const id = s.sessao_id || s.id;
      if (s.inicio && s.inicio < balanco.iniciadoEm) {
        zipDeOutroBalanco++;
        continue;
      }
      porId.set(id, { ...s, id, desconhecidos: s.desconhecidos || [], fonte: "zip" });
    }
    for (const s of nuvem.sessoes) {
      const doZip = porId.get(s.id);
      if (doZip && s.status !== "finalizada") continue;
      porId.set(s.id, { ...s, fonte: "nuvem" });
    }
    for (const s of await carregarSessoesDoDispositivo()) {
      if (s.balancoId === balanco.balancoId || !s.balancoId && s.inicio >= balanco.iniciadoEm) porId.set(s.id, { ...s, fonte: "local" });
      else porId.delete(s.id);
    }
    for (const x of await getConfig("nuvemExcluir", [])) porId.delete(x.sessaoId);
    return {
      balanco,
      atualizadoEm: nuvem.atualizadoEm,
      dispositivos: nuvem.dispositivos,
      sessoes: [...porId.values()].sort((a, b) => a.inicio < b.inicio ? 1 : -1),
      estoqueManual: zip ? zip.estoqueManual : null,
      zipDeOutroBalanco
    };
  }
  async function salvarConsolidacao({ sessoes, desconhecidos, estoqueManual: estoqueManual2 }) {
    await setConfig(CHAVE_CONSOLIDACAO, {
      em: (/* @__PURE__ */ new Date()).toISOString(),
      sessoes: sessoes.map((s) => ({ ...s, status: "finalizada" })),
      desconhecidos,
      estoqueManual: estoqueManual2 ? [...estoqueManual2.entries()] : null
    });
  }
  async function obterConsolidacao() {
    const c = await getConfig(CHAVE_CONSOLIDACAO, null);
    if (!c) return null;
    const sessoes = c.sessoes.map((s) => ({ ...s, desconhecidos: s.desconhecidos || [], itens: s.itens.map((i) => ({ sku: i.sku, qtd: i.qtd })) }));
    return { ...c, sessoes, estoqueManual: c.estoqueManual ? new Map(c.estoqueManual) : null };
  }

  // js/src/problemasBase.js
  var TIPOS = {
    semCusto: { titulo: "Sem custo (vazio ou zero)", ajuda: "O valor a custo destes produtos não entra na conta. Complete no Onepet e importe de novo." },
    semVenda: { titulo: "Sem preço de venda (vazio ou zero)", ajuda: "O valor a venda destes produtos não entra na conta. Complete no Onepet e importe de novo." },
    negativos: { titulo: "Estoque do Onepet negativo", ajuda: "O Onepet diz que há menos que zero. A contagem vai mostrar o número certo." },
    inativos: { titulo: "Inativos ignorados", ajuda: "Estão inativos no Onepet e não entraram na base." },
    alternativos: { titulo: "Códigos alternativos (EAN 2 a 4)", ajuda: "Segundo, terceiro ou quarto código do mesmo produto. Todos bipam.", unidade: ["código", "códigos"] },
    repetidos: { titulo: "Códigos de barras repetidos", ajuda: "O mesmo código está em mais de um produto. Vale o primeiro do arquivo: confira na prateleira e corrija no Onepet.", unidade: ["código", "códigos"] },
    semCodigo: { titulo: "Produtos sem código de barras que bipe", ajuda: "O leitor não encontra estes produtos. Veja o motivo de cada um." },
    naoLidas: { titulo: "Linhas não lidas", ajuda: "Estas linhas do arquivo não entraram na base.", unidade: ["linha", "linhas"] },
    skuRepetido: { titulo: "SKU repetido no arquivo", ajuda: "O mesmo SKU aparece em mais de uma linha. Valem os dados da primeira.", unidade: ["linha", "linhas"] },
    ilegiveis: { titulo: "Valores ilegíveis", ajuda: "O valor não pôde ser lido e ficou em branco.", unidade: ["valor", "valores"] },
    cientifico: { titulo: "Códigos em notação científica (recusados)", ajuda: "O arquivo passou pelo Excel e o código se perdeu. Exporte de novo do Onepet." },
    semNome: { titulo: "Produtos sem nome", ajuda: "Na contagem aparecem sem descrição. Complete no Onepet." },
    quebrados: { titulo: "Linhas com acento ou caractere quebrado", ajuda: "O texto saiu estragado. Vale corrigir no Onepet e exportar de novo.", unidade: ["linha", "linhas"] }
  };
  function contarUnidade(chave, n) {
    const [um, varios] = TIPOS[chave].unidade || ["produto", "produtos"];
    return `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;
  }
  var aspasCSV = (s) => /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  var textoFixo = (v) => `="${v.replace(/"/g, '""')}"`;
  var celula = (v, comoCodigo) => {
    const s = String(v ?? "").replace(/[\r\n\t]+/g, " ");
    if (!s) return "";
    return aspasCSV(comoCodigo || /^[=+\-@]/.test(s) ? textoFixo(s) : s);
  };
  function csvDaLista(linhas) {
    const corpo = linhas.map((l) => [celula(l.sku, true), celula(l.ean, true), celula(l.nome), celula(l.fornecedor), celula(l.grupo), celula(l.motivo)].join(";"));
    return ["SKU;Código de barras;Nome;Fornecedor;Grupo;Motivo", ...corpo].join("\r\n") + "\r\n";
  }

  // js/src/listaProblema.js
  var COLUNAS = [["sku", "SKU"], ["ean", "Código de barras"], ["nome", "Nome"], ["fornecedor", "Fornecedor"], ["grupo", "Grupo"], ["dado", "Problema"]];
  var comparar = (a, b) => String(a).localeCompare(String(b), "pt-BR", { numeric: true, sensitivity: "base" });
  function abrirLista(chave, itens, { contados = null } = {}) {
    const tipo = TIPOS[chave];
    const emGrupos = chave === "repetidos";
    const grupos = itens.map((i) => emGrupos ? i.linhas : [i]);
    const estado = { busca: "", coluna: null, sentido: 1, soContados: !!contados };
    const overlay = document.createElement("div");
    overlay.className = "lista-overlay";
    overlay.innerHTML = `<div class="lista-caixa" role="dialog" aria-modal="true" aria-label="${escapar(tipo.titulo)}">
    <div class="so-imprimir"><img class="logo" src="icons/logo-cabecalho.png" alt="Pet's Go"><p>Impresso em ${escapar((/* @__PURE__ */ new Date()).toLocaleString("pt-BR"))}</p></div>
    <h2>${escapar(tipo.titulo)}</h2>
    <p class="lista-contagem" aria-live="polite"></p>
    <p class="nota">${escapar(tipo.ajuda)}</p>
    ${contados ? `<label class="opcao nao-imprimir"><input type="checkbox" data-so-contados checked> Só os que foram contados (${contados.size})</label>` : ""}
    <div class="row nao-imprimir lista-acoes">
      <input type="search" data-busca placeholder="Procurar por SKU, nome ou código" autocomplete="off">
      <button data-csv class="primary"><i class="ic ic-baixar" aria-hidden="true"></i>Exportar CSV</button>
      <button data-imprimir><i class="ic ic-imprimir" aria-hidden="true"></i>Imprimir</button>
      <button data-fechar class="ghost">Fechar</button>
    </div>
    <div class="tabela-scroll"><table><thead><tr>${COLUNAS.map(([k, rotulo]) => `<th data-col="${k}" tabindex="0" role="button">${rotulo}</th>`).join("")}</tr></thead><tbody></tbody></table></div>
  </div>`;
    document.body.appendChild(overlay);
    document.body.classList.add("lista-aberta");
    const corpo = overlay.querySelector("tbody");
    let visiveis = [];
    function desenhar() {
      const termo = chaveTexto(estado.busca);
      visiveis = grupos.filter((g) => (!estado.soContados || g.some((l) => contados.has(l.sku))) && (!termo || g.some((l) => chaveTexto(`${l.sku} ${l.nome} ${l.ean}`).includes(termo))));
      if (estado.coluna) visiveis.sort((a, b) => estado.sentido * comparar(a[0][estado.coluna], b[0][estado.coluna]));
      corpo.innerHTML = visiveis.map((g, i) => g.map((l, j) => `<tr class="${emGrupos && i % 2 ? "grupo-par" : ""}${j === 0 ? " grupo-inicio" : ""}">
      <td>${escapar(l.sku)}</td>${emGrupos ? j === 0 ? `<td rowspan="${g.length}"><b>${escapar(l.ean)}</b></td>` : "" : `<td>${escapar(l.ean)}</td>`}
      <td>${escapar(l.nome)}</td><td>${escapar(l.fornecedor)}</td><td>${escapar(l.grupo)}</td><td>${escapar(l.dado)}</td></tr>`).join("")).join("") || '<tr><td colspan="6">Nenhum produto com esse filtro.</td></tr>';
      const todos = contarUnidade(chave, grupos.length);
      const produtos = emGrupos ? `, usados por ${new Set(grupos.flat().map((l) => l.sku)).size} produtos` : "";
      overlay.querySelector(".lista-contagem").textContent = visiveis.length === grupos.length ? `${todos}${produtos}` : `Mostrando ${contarUnidade(chave, visiveis.length)} de ${grupos.length.toLocaleString("pt-BR")}`;
      overlay.querySelectorAll("th[data-col]").forEach((th) => {
        th.setAttribute("aria-sort", th.dataset.col !== estado.coluna ? "none" : estado.sentido > 0 ? "ascending" : "descending");
      });
    }
    function fechar() {
      overlay.remove();
      window.removeEventListener("keydown", aoTeclar, true);
      if (!document.querySelector(".lista-overlay")) document.body.classList.remove("lista-aberta");
    }
    function aoTeclar(ev) {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        fechar();
      }
    }
    window.addEventListener("keydown", aoTeclar, true);
    const ordenar = (th) => {
      estado.sentido = estado.coluna === th.dataset.col ? -estado.sentido : 1;
      estado.coluna = th.dataset.col;
      desenhar();
    };
    overlay.querySelectorAll("th[data-col]").forEach((th) => {
      th.addEventListener("click", () => ordenar(th));
      th.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          ordenar(th);
        }
      });
    });
    overlay.querySelector("[data-busca]").addEventListener("input", (ev) => {
      estado.busca = ev.target.value;
      desenhar();
    });
    const caixa = overlay.querySelector("[data-so-contados]");
    if (caixa) caixa.addEventListener("change", () => {
      estado.soContados = caixa.checked;
      desenhar();
    });
    overlay.querySelector("[data-csv]").addEventListener("click", () => {
      baixarArquivo(`BASE_${limparParaArquivo(tipo.titulo)}_${carimboArquivo()}.csv`, csvDaLista(visiveis.flat()));
    });
    overlay.querySelector("[data-imprimir]").addEventListener("click", () => window.print());
    overlay.querySelector("[data-fechar]").addEventListener("click", fechar);
    desenhar();
    overlay.querySelector("[data-fechar]").focus();
  }

  // js/src/avisoValores.js
  var CASOS = [
    ["semCusto", "sem custo", "custo", "Custo"],
    ["semVenda", "sem preço de venda", "venda", "Venda"]
  ];
  function linhasDaLista(chave, campo, rotulo, contados, produtos, daImportacao) {
    const porSku = /* @__PURE__ */ new Map();
    produtos.forEach((p) => {
      const x = porSku.get(p.sku) || { p, eans: [] };
      if (!String(p.ean).startsWith("SEM-EAN:")) x.eans.push(p.ean);
      porSku.set(p.sku, x);
    });
    const prontas = new Map((daImportacao || []).map((l) => [l.sku, l]));
    const doBalanco = contados.map((c) => {
      if (prontas.has(c.sku)) return prontas.get(c.sku);
      const x = porSku.get(c.sku) || { p: {}, eans: [] };
      const v = x.p[campo];
      return {
        sku: c.sku,
        ean: x.eans.join(" / "),
        nome: c.descricao || x.p.descricao || "",
        fornecedor: "",
        grupo: x.p.grupoLinha || "",
        dado: x.p.sku ? `${rotulo} = ${v === null || v === void 0 ? "vazio" : v}` : "Fora da base deste computador",
        motivo: rotulo === "Custo" ? "Sem custo" : "Sem preço de venda"
      };
    });
    const jaEstao = new Set(doBalanco.map((l) => l.sku));
    return [...doBalanco, ...(daImportacao || []).filter((l) => !jaEstao.has(l.sku))];
  }
  async function mostrarAvisoValores(blocos, resultado, produtos) {
    const info = await getConfig("baseImportInfo", null);
    const listas = info && info.listas || {};
    let html = "";
    if (info && info.origem === "nuvem") {
      if (resultado.semCusto.length || resultado.semVenda.length) {
        html = '<div class="aviso-base atencao">Este computador tem a lista de produtos sem preços: os valores em R$ estão incompletos aqui.<small>Veja os valores no computador do gestor, onde o CSV do Onepet foi importado. A contagem segue normal.</small></div>';
      }
    } else {
      html = CASOS.map(([chave, texto]) => {
        const n = resultado[chave].length;
        if (!n) return "";
        return `<div class="aviso-base atencao">${n === 1 ? "1 produto contado está" : `${n.toLocaleString("pt-BR")} produtos contados estão`} ${texto}: o valor em R$ está incompleto.
        <button type="button" class="ghost ver-lista nao-imprimir" data-valores="${chave}">Ver quais são</button>
        <small>É só um aviso: você pode continuar normalmente. Para completar, corrija no Onepet e importe o CSV de novo.</small></div>`;
      }).join("");
    }
    blocos.filter(Boolean).forEach((bloco) => {
      bloco.innerHTML = html;
      bloco.querySelectorAll("[data-valores]").forEach((botao) => {
        const [chave, , campo, rotulo] = CASOS.find((c) => c[0] === botao.dataset.valores);
        botao.addEventListener("click", () => abrirLista(
          chave,
          linhasDaLista(chave, campo, rotulo, resultado[chave], produtos, listas[chave]),
          { contados: new Set(resultado[chave].map((l) => l.sku)) }
        ));
      });
    });
  }

  // js/src/consolidador.js
  montarGateSenha({ onLiberado: () => document.getElementById("view-consolidador").classList.remove("hidden") });
  var PALAVRA_CONFIRMACAO = "APAGAR";
  document.getElementById("btnResetarDispositivo").addEventListener("click", async () => {
    const [totalProdutos, correcoes] = await Promise.all([contarProdutos(), listarCorrecoes()]);
    let tirarDaNuvem = true;
    const confirmado = await abrirModal(`
    <h3 style="color:var(--danger)"><i class="ic ic-lixeira" aria-hidden="true"></i>Resetar dados deste dispositivo</h3>
    <p style="color:var(--text-dim)">Isso apaga <b>todas as sessões de contagem</b> (finalizadas ou em andamento) e o log deste dispositivo — como se o app tivesse acabado de ser instalado.</p>
    <p style="color:var(--text-dim)">A base de produtos (<b>${totalProdutos}</b> códigos), as correções de EAN (<b>${correcoes.length}</b>) e as configurações do dispositivo <b>não são apagadas</b>.</p>
    <p style="color:var(--danger);font-weight:700">Esta ação não pode ser desfeita. Outros PCs e arquivos já exportados não são alterados.</p>
    <label class="opcao"><input type="checkbox" id="checkTirarNuvem" checked> Tirar também estas contagens do consolidado automático</label>
    <div class="field">
      <label>Digite <b>${PALAVRA_CONFIRMACAO}</b> para confirmar</label>
      <input type="text" id="inputConfirmarReset" autocomplete="off">
    </div>
    <div class="row" style="margin-top:1em">
      <button data-acao="nao" class="ghost">Cancelar</button>
      <button data-acao="sim" class="danger" disabled>Resetar agora</button>
    </div>
  `, {
      onAbrir(overlay, fechar) {
        const inputConfirmar = overlay.querySelector("#inputConfirmarReset");
        const btnConfirmar = overlay.querySelector('[data-acao="sim"]');
        inputConfirmar.addEventListener("input", () => {
          btnConfirmar.disabled = inputConfirmar.value.trim() !== PALAVRA_CONFIRMACAO;
        });
        overlay.querySelector('[data-acao="nao"]').addEventListener("click", () => fechar(false));
        btnConfirmar.addEventListener("click", () => {
          if (btnConfirmar.disabled) return;
          tirarDaNuvem = overlay.querySelector("#checkTirarNuvem").checked;
          fechar(true);
        });
        inputConfirmar.focus();
      }
    });
    if (!confirmado) return;
    const resultado = await resetarDadosDispositivo({ manterNoConsolidado: !tirarDaNuvem });
    document.getElementById("statusResetDispositivo").innerHTML = `<i class="ic ic-ok" aria-hidden="true"></i> Resetado em ${(/* @__PURE__ */ new Date()).toLocaleString("pt-BR")}: <b>${resultado.sessoesApagadas}</b> sessão(ões) e <b>${resultado.leiturasApagadas}</b> leitura(s) de log apagadas. Mantidos: base de produtos (${totalProdutos} códigos) e correções de EAN (${correcoes.length}).`;
    toast("Dados de contagem deste dispositivo foram resetados.", "");
  });
  var sessoesImportadas = [];
  var modoAutomatico = false;
  var desconhecidosImportados = [];
  var estoqueOnepet = null;
  var produtosPorSku = /* @__PURE__ */ new Map();
  var produtosBase = [];
  var estoqueManual = null;
  window.__bipOcupado = () => !modoAutomatico && sessoesImportadas.length > 0;
  var analisarImportados = () => analisar({ sessoes: sessoesImportadas, produtos: produtosBase, desconhecidos: desconhecidosImportados, estoqueManual });
  async function guardarParaDashboard() {
    if (!modoAutomatico) return salvarConsolidacao({ sessoes: sessoesImportadas, desconhecidos: desconhecidosImportados, estoqueManual });
    const anterior = await obterConsolidacao();
    return salvarConsolidacao({ sessoes: anterior ? anterior.sessoes : [], desconhecidos: anterior ? anterior.desconhecidos : [], estoqueManual });
  }
  var nomeDaFonte = () => modoAutomatico ? "consolidado automático de todos os computadores" : "arquivos .zip importados no Consolidador";
  var inputArquivos = document.getElementById("inputArquivos");
  var resumoArquivos = document.getElementById("resumoArquivos");
  var cardResumo = document.getElementById("cardResumo");
  var produtosLocaisPromise = (async () => {
    const produtos = await obterTodosProdutos();
    produtosBase = produtos;
    produtos.forEach((p) => {
      if (!produtosPorSku.has(p.sku)) {
        produtosPorSku.set(p.sku, {
          descricao: p.descricao || "",
          grupoLinha: p.grupoLinha || "",
          subGrupo: p.subGrupo || "",
          estoque: p.estoque || 0
        });
      }
    });
    if (produtosPorSku.size > 0) {
      estoqueOnepet = new Map([...produtosPorSku.entries()].map(([sku, info]) => [sku, info.estoque]));
      document.getElementById("resumoOnepet").textContent = `Referência carregada automaticamente da base local: ${produtosPorSku.size} produtos com estoque do Onepet.`;
    }
  })();
  var montando = null;
  async function mostrarAutomatico() {
    if (!modoAutomatico && sessoesImportadas.length) return;
    await produtosLocaisPromise;
    const c = await carregarConsolidadoAutomatico();
    if (!c || !c.sessoes.length) return;
    modoAutomatico = true;
    sessoesImportadas = precificar(c.sessoes.map((s) => ({ ...s, sessao_id: s.id, arquivo: s.fonte === "zip" ? ".zip" : "automático" })), produtosBase);
    desconhecidosImportados = c.sessoes.flatMap((s) => s.desconhecidos || []);
    estoqueManual = c.estoqueManual;
    if (estoqueManual) estoqueOnepet = estoqueManual;
    const aviso = document.getElementById("avisoAutomatico");
    aviso.textContent = `Mostrando o consolidado automático de "${c.balanco.nome}": ${c.sessoes.length} sessão(ões) de todos os computadores, atualizado sozinho.`;
    aviso.classList.remove("hidden");
    document.getElementById("avisoSemBase").classList.toggle("hidden", produtosBase.length > 0);
    renderizarResumo();
  }
  var atualizarAutomatico = () => {
    clearTimeout(montando);
    montando = setTimeout(mostrarAutomatico, 700);
  };
  window.addEventListener("bip:consolidado", atualizarAutomatico);
  mostrarAutomatico();
  function categoriaDoSku(sku) {
    const info = produtosPorSku.get(sku);
    return info && info.grupoLinha ? info.grupoLinha : "Sem categoria";
  }
  inputArquivos.addEventListener("change", async () => {
    const arquivos = Array.from(inputArquivos.files);
    if (arquivos.length === 0) return;
    await produtosLocaisPromise;
    modoAutomatico = false;
    document.getElementById("avisoAutomatico").classList.add("hidden");
    sessoesImportadas = [];
    desconhecidosImportados = [];
    const idsVistos = /* @__PURE__ */ new Set();
    const desconhecidosVistos = /* @__PURE__ */ new Set();
    let ignorados = [];
    resumoArquivos.innerHTML = '<span class="carregando">Lendo os arquivos…</span>';
    const entradas = [];
    for (const file of arquivos) {
      if (/\.zip$/i.test(file.name)) {
        try {
          entradas.push(...await lerZip(await file.arrayBuffer()));
        } catch (e) {
          ignorados.push(`${file.name} (erro ao abrir zip: ${e.message})`);
        }
      } else {
        entradas.push({ nome: file.name, bytes: new Uint8Array(await file.arrayBuffer()) });
      }
    }
    const problemas = [];
    const desconhecidosPorArquivo = /* @__PURE__ */ new Map();
    let temCientifica = false;
    for (const { nome, bytes } of entradas) {
      const eSessao = /_sessao\.csv$/i.test(nome);
      const eDesconhecidos = /_desconhecidos\.csv$/i.test(nome);
      if (!eSessao && !eDesconhecidos) {
        if (!/_log\.csv$/i.test(nome)) ignorados.push(nome + " (tipo não reconhecido)");
        continue;
      }
      const { texto, avisos } = decodificar(bytes);
      avisos.forEach((a) => problemas.push(`${nome}: ${a}`));
      if (eDesconhecidos) {
        if (desconhecidosVistos.has(nome + texto)) continue;
        desconhecidosVistos.add(nome + texto);
      }
      const tabela = lerTabela(texto);
      const obrigatorias = eSessao ? ["sessao_id", "sku", "qtd", "setor"] : ["ean", "qtd"];
      const faltando = obrigatorias.filter((c) => !tabela.chaves.includes(c));
      if (faltando.length) {
        ignorados.push(`${nome} (não importado: esperava as colunas ${obrigatorias.join(", ")}; encontrei ${tabela.cabecalho.join(", ") || "nenhuma"})`);
        continue;
      }
      tabela.puladas.forEach((p) => problemas.push(`${nome}, linha ${p.linha}: ${p.motivo}`));
      const linhas = [];
      for (const { linha, v } of tabela.linhas) {
        const codigo = limparCodigo(eSessao ? v["sku"] : v["ean"]);
        const qtd = lerQuantidade(v["qtd"]);
        if (!codigo) problemas.push(`${nome}, linha ${linha}: sem ${eSessao ? "SKU" : "código"}`);
        else if (ehNotacaoCientifica(codigo)) {
          temCientifica = true;
          problemas.push(`${nome}, linha ${linha}: código em notação científica (${codigo}) — recusado`);
        } else if (qtd.valor === null) problemas.push(`${nome}, linha ${linha}: quantidade ilegível "${v["qtd"]}"`);
        else linhas.push({ v, codigo, qtd: qtd.valor });
      }
      if (eDesconhecidos) {
        linhas.forEach((l) => desconhecidosImportados.push({ ean: l.codigo, qtd: l.qtd, arquivo: nome }));
        desconhecidosPorArquivo.set(nome.replace(/_desconhecidos\.csv$/i, ""), linhas.map((l) => ({ ean: l.codigo, qtd: l.qtd })));
        continue;
      }
      if (!linhas.length) {
        ignorados.push(nome + " (sem itens)");
        continue;
      }
      const primeira = linhas[0].v;
      const sessaoId = primeira["sessao_id"];
      if (idsVistos.has(sessaoId)) {
        ignorados.push(nome + " (sessão duplicada, ignorada)");
        continue;
      }
      idsVistos.add(sessaoId);
      sessoesImportadas.push({
        sessao_id: sessaoId,
        setor: primeira["setor"],
        operador: primeira["operador"],
        inicio: primeira["inicio"],
        fim: primeira["fim"],
        dispositivo: primeira["dispositivo"],
        arquivo: nome,
        // Só SKU e quantidade: custo e venda que venham no arquivo são ignorados (vale a base).
        itens: linhas.map((l) => ({ sku: l.codigo, qtd: l.qtd }))
      });
    }
    resumoArquivos.innerHTML = `${sessoesImportadas.length} sessão(ões) e ${desconhecidosImportados.length} linha(s) de desconhecidos carregadas.` + (ignorados.length ? `<br><span style="color:var(--warn)">Ignorados: ${ignorados.map(escapar).join(", ")}</span>` : "") + (problemas.length ? `<div class="aviso-base ${temCientifica ? "erro" : "atencao"}">${problemas.length} problema(s) nos arquivos${temCientifica ? " — códigos estragados pelo Excel: peça o .zip original ao operador" : ""}:<small>${problemas.slice(0, 20).map(escapar).join("<br>")}${problemas.length > 20 ? "<br>…" : ""}</small></div>` : "");
    sessoesImportadas.forEach((s) => {
      s.desconhecidos = desconhecidosPorArquivo.get(s.arquivo.replace(/_sessao\.csv$/i, "")) || [];
    });
    sessoesImportadas = precificar(sessoesImportadas, produtosBase);
    document.getElementById("avisoSemBase").classList.toggle("hidden", produtosBase.length > 0);
    renderizarResumo();
    if (sessoesImportadas.length) await guardarParaDashboard();
  });
  var inputEstoqueOnepet = document.getElementById("inputEstoqueOnepet");
  inputEstoqueOnepet.addEventListener("change", async () => {
    const file = inputEstoqueOnepet.files[0];
    if (!file) return;
    const { texto, codificacao, avisos } = decodificar(await file.arrayBuffer());
    const tabela = lerTabela(texto);
    const colunaQtd = tabela.chaves.find((c) => chaveTexto(c).replace(/[_ ]/g, "") === "qtdsistema");
    const resumo = document.getElementById("resumoOnepet");
    if (!tabela.chaves.includes("sku") || !colunaQtd) {
      resumo.innerHTML = `<div class="aviso-base erro">NÃO IMPORTADO — colunas esperadas: sku, qtd_sistema<small>Encontradas: ${escapar(tabela.cabecalho.join(", ") || "(nenhuma)")}. A referência anterior continua valendo.</small></div>`;
      return;
    }
    const novo = /* @__PURE__ */ new Map();
    const problemas = [...avisos, ...tabela.puladas.map((l) => `Linha ${l.linha}: ${l.motivo}`)];
    for (const { linha, v } of tabela.linhas) {
      const sku = limparCodigo(v["sku"]);
      const qtd = lerQuantidade(v[colunaQtd]);
      if (!sku) problemas.push(`Linha ${linha}: sem SKU`);
      else if (ehNotacaoCientifica(sku)) problemas.push(`Linha ${linha}: SKU em notação científica (${sku}) — recusado. Reexporte sem abrir no Excel.`);
      else if (qtd.ilegivel) problemas.push(`Linha ${linha}: quantidade ilegível "${v[colunaQtd]}"`);
      else if (novo.has(sku)) problemas.push(`Linha ${linha}: SKU ${sku} repetido — valeu a primeira linha`);
      else novo.set(sku, qtd.valor ?? 0);
    }
    estoqueOnepet = novo;
    estoqueManual = estoqueOnepet;
    if (sessoesImportadas.length) await guardarParaDashboard();
    resumo.innerHTML = `Referência substituída: ${estoqueOnepet.size} SKUs de ${tabela.totalLinhas} linhas (${escapar(codificacao)}).` + (problemas.length ? `<div class="aviso-base atencao">${problemas.slice(0, 20).map(escapar).join("<br>")}${problemas.length > 20 ? "<br>…" : ""}</div>` : "");
    renderizarPrioridadeAjuste();
  });
  var MAX_LINHAS_PRIORIDADE = 500;
  var checkNaoContados = document.getElementById("checkNaoContados");
  checkNaoContados.addEventListener("change", () => renderizarPrioridadeAjuste());
  function renderizarPrioridadeAjuste() {
    const card = document.getElementById("cardDivergencia");
    if (!estoqueOnepet || sessoesImportadas.length === 0) {
      card.classList.add("hidden");
      return;
    }
    const linhas = prioridades(analisarImportados(), { incluirNaoContados: checkNaoContados.checked });
    card.classList.remove("hidden");
    document.getElementById("tabelaDivergencia").innerHTML = linhas.slice(0, MAX_LINHAS_PRIORIDADE).map((l) => `
    <tr>
      <td>${escapar(l.sku)}</td><td>${escapar(l.descricao)}</td><td>${formatarQtd(l.qtdContada)}</td><td>${formatarQtd(l.qtdSistema)}</td>
      <td style="font-weight:700">${l.diffQtd > 0 ? "+" : ""}${formatarQtd(l.diffQtd)}</td>
      <td style="font-weight:700">${formatarMoeda(l.diffValor)}</td>
      <td>${l.setores}</td>
    </tr>
  `).join("") || '<tr><td colspan="7" style="color:var(--text-dim)">Os itens contados batem com o Onepet — nenhum ajuste prioritário agora.</td></tr>';
    document.getElementById("avisoLimitePrioridade").textContent = linhas.length > MAX_LINHAS_PRIORIDADE ? `Mostrando os ${MAX_LINHAS_PRIORIDADE} de maior impacto, de ${linhas.length}. A lista completa está no CSV do Dashboard.` : "";
    const porCategoria = /* @__PURE__ */ new Map();
    linhas.forEach((l) => {
      const nome = l.grupoLinha || "Sem categoria";
      porCategoria.set(nome, (porCategoria.get(nome) || 0) + l.diffValor);
    });
    document.getElementById("tabelaPrioridadeCategoria").innerHTML = [...porCategoria.entries()].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([nome, impacto]) => `<tr><td>${nome}</td><td style="font-weight:700">${formatarMoeda(impacto)}</td></tr>`).join("") || '<tr><td colspan="2" style="color:var(--text-dim)">Nada para mostrar nesta consolidação.</td></tr>';
  }
  function renderizarResumo() {
    if (sessoesImportadas.length === 0) {
      cardResumo.classList.add("hidden");
      ["avisoValoresTopo", "avisoValoresPrioridade"].forEach((id) => {
        document.getElementById(id).innerHTML = "";
      });
      return;
    }
    cardResumo.classList.remove("hidden");
    const totalSkus = /* @__PURE__ */ new Set();
    let totalUnidades = 0;
    sessoesImportadas.forEach((s) => s.itens.forEach((i) => {
      totalSkus.add(i.sku);
      totalUnidades += i.qtd;
    }));
    document.getElementById("resSessoes").textContent = sessoesImportadas.length;
    document.getElementById("resSkus").textContent = totalSkus.size;
    document.getElementById("resUnidades").textContent = totalUnidades;
    document.getElementById("resDesconhecidos").textContent = new Set(desconhecidosImportados.map((d) => d.ean)).size;
    document.getElementById("tabelaAuditoria").innerHTML = sessoesImportadas.map((s) => `
    <tr>
      <td>${escapar(s.setor)}</td><td>${escapar(s.operador)}</td><td>${s.inicio ? formatarDataHora(s.inicio) : ""}</td><td>${s.fim ? formatarDataHora(s.fim) : ""}</td>
      <td>${s.itens.length}</td><td>${s.itens.reduce((a, i) => a + i.qtd, 0)}</td>
      <td>${s.dispositivo}</td><td style="font-size:0.95rem">${s.sessao_id}</td><td>${s.arquivo}</td>
    </tr>
  `).join("");
    renderizarValorizacao();
    renderizarPrioridadeAjuste();
    produtosLocaisPromise.then(() => mostrarAvisoValores(
      [document.getElementById("avisoValoresTopo"), document.getElementById("avisoValoresPrioridade")],
      analisarImportados(),
      produtosBase
    ));
    document.getElementById("cardResumoIA").classList.remove("hidden");
  }
  function renderizarValorizacao() {
    let totalCusto = 0;
    let totalVenda = 0;
    const porSetor = /* @__PURE__ */ new Map();
    const porCategoria = /* @__PURE__ */ new Map();
    sessoesImportadas.forEach((s) => {
      s.itens.forEach((i) => {
        totalCusto += i.valorTotalCusto;
        totalVenda += i.valorTotalVenda;
        const atualSetor = porSetor.get(s.setor) || { setor: s.setor, custo: 0, venda: 0 };
        atualSetor.custo += i.valorTotalCusto;
        atualSetor.venda += i.valorTotalVenda;
        porSetor.set(s.setor, atualSetor);
        const categoria = categoriaDoSku(i.sku);
        const atualCat = porCategoria.get(categoria) || { categoria, custo: 0, venda: 0 };
        atualCat.custo += i.valorTotalCusto;
        atualCat.venda += i.valorTotalVenda;
        porCategoria.set(categoria, atualCat);
      });
    });
    document.getElementById("cardFinanceiro").classList.remove("hidden");
    document.getElementById("valorTotalCusto").textContent = formatarMoeda(totalCusto);
    document.getElementById("valorTotalVenda").textContent = formatarMoeda(totalVenda);
    document.getElementById("tabelaValorPorSetor").innerHTML = [...porSetor.values()].sort((a, b) => b.custo - a.custo).map((s) => `<tr><td>${s.setor}</td><td>${formatarMoeda(s.custo)}</td><td>${formatarMoeda(s.venda)}</td></tr>`).join("") || '<tr><td colspan="3" style="color:var(--text-dim)">Nada para mostrar nesta consolidação.</td></tr>';
    document.getElementById("tabelaValorPorCategoria").innerHTML = [...porCategoria.values()].sort((a, b) => b.custo - a.custo).map((c) => `<tr><td>${c.categoria}</td><td>${formatarMoeda(c.custo)}</td><td>${formatarMoeda(c.venda)}</td></tr>`).join("") || '<tr><td colspan="3" style="color:var(--text-dim)">Nada para mostrar nesta consolidação.</td></tr>';
  }
  document.getElementById("btnGerar").addEventListener("click", () => {
    if (sessoesImportadas.length === 0) {
      toast("Nenhuma sessão importada.", "erro");
      return;
    }
    const carimbo = carimboArquivo();
    const totalPorSku = /* @__PURE__ */ new Map();
    const porSetor = /* @__PURE__ */ new Map();
    sessoesImportadas.forEach((s) => {
      s.itens.forEach((i) => {
        totalPorSku.set(i.sku, (totalPorSku.get(i.sku) || 0) + i.qtd);
        const chave = `${i.sku}::${s.setor}`;
        const atual = porSetor.get(chave) || { sku: i.sku, setor: s.setor, qtd: 0 };
        atual.qtd += i.qtd;
        porSetor.set(chave, atual);
      });
    });
    const csvTotal = gerarCSV(
      ["sku", "qtd_total"],
      [...totalPorSku.entries()].sort((a2, b) => a2[0].localeCompare(b[0])).map(([sku, qtd_total]) => ({ sku, qtd_total }))
    );
    const csvPorSetor = gerarCSV(
      ["sku", "setor", "qtd"],
      [...porSetor.values()].sort((a2, b) => a2.sku.localeCompare(b.sku) || a2.setor.localeCompare(b.setor))
    );
    const csvAuditoria = gerarCSV(
      ["setor", "operador", "inicio", "fim", "itens_unicos", "total_bips", "dispositivo", "sessao_id", "arquivo"],
      sessoesImportadas.map((s) => ({
        setor: s.setor,
        operador: s.operador,
        inicio: s.inicio,
        fim: s.fim,
        itens_unicos: s.itens.length,
        total_bips: s.itens.reduce((a2, i) => a2 + i.qtd, 0),
        dispositivo: s.dispositivo,
        sessao_id: s.sessao_id,
        arquivo: s.arquivo
      }))
    );
    const totalPorEan = /* @__PURE__ */ new Map();
    desconhecidosImportados.forEach((d) => totalPorEan.set(d.ean, (totalPorEan.get(d.ean) || 0) + d.qtd));
    const csvDesconhecidosGeral = gerarCSV(
      ["ean", "qtd_total"],
      [...totalPorEan.entries()].sort((a2, b) => a2[0].localeCompare(b[0])).map(([ean, qtd_total]) => ({ ean, qtd_total }))
    );
    const zip = criarZip([
      { nome: `CONSOLIDADO_TOTAL_${carimbo}.csv`, conteudo: csvTotal },
      { nome: `CONSOLIDADO_POR_SETOR_${carimbo}.csv`, conteudo: csvPorSetor },
      { nome: `AUDITORIA_SESSOES_${carimbo}.csv`, conteudo: csvAuditoria },
      { nome: `DESCONHECIDOS_GERAL_${carimbo}.csv`, conteudo: csvDesconhecidosGeral }
    ]);
    const url = URL.createObjectURL(zip);
    const a = document.createElement("a");
    a.href = url;
    a.download = `CONSOLIDACAO_${carimbo}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1e4);
    toast("4 arquivos gerados dentro de CONSOLIDACAO_" + carimbo + ".zip", "");
  });
  document.getElementById("btnResumoIA").addEventListener("click", async () => {
    if (sessoesImportadas.length === 0) {
      toast("Nenhuma sessão importada.", "erro");
      return;
    }
    await produtosLocaisPromise;
    const textarea = document.getElementById("textoResumoIA");
    textarea.value = textoResumo(analisarImportados(), { sessoes: sessoesImportadas.length, fonte: nomeDaFonte() });
    textarea.classList.remove("hidden");
    document.getElementById("acoesResumoIA").classList.remove("hidden");
  });
  document.getElementById("btnCopiarResumoIA").addEventListener("click", async () => {
    const texto = document.getElementById("textoResumoIA").value;
    try {
      await navigator.clipboard.writeText(texto);
      toast("Texto copiado.", "");
    } catch (e) {
      toast("Não foi possível copiar automaticamente — selecione o texto manualmente.", "erro");
    }
  });
  document.getElementById("btnBaixarResumoIA").addEventListener("click", () => {
    const texto = document.getElementById("textoResumoIA").value;
    baixarArquivo(`RESUMO_BALANCO_${carimboArquivo()}.txt`, texto, "text/plain;charset=utf-8");
  });
})();
