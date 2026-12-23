// Gerado automaticamente a partir de js/src/config.js — não editar direto. Ver js/src/.
(() => {
  // js/src/versao.js
  var BUILD = "651f18f";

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
        if (navigator.onLine) await Promise.all(nomes.filter((n2) => n2.startsWith("bipabip-")).map((n2) => caches.delete(n2)));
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
  function lerPreco(valor) {
    const s = String(valor ?? "").replace(INVISIVEIS, "").replace(/\s+/g, "").replace(/^R\$/i, "");
    if (s === "") return { valor: null, ilegivel: false };
    if (!/^[\d.,]+$/.test(s)) return { valor: null, ilegivel: true };
    const virgula = s.lastIndexOf(",");
    const ponto = s.lastIndexOf(".");
    let n2;
    if (virgula >= 0 && ponto >= 0) {
      n2 = virgula > ponto ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
    } else if (virgula >= 0) {
      n2 = s.indexOf(",") === virgula ? s.replace(",", ".") : s.replace(/,/g, "");
    } else {
      n2 = /^[1-9]\d{0,2}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s;
    }
    const numero2 = Number(n2);
    return Number.isFinite(numero2) ? { valor: numero2, ilegivel: false } : { valor: null, ilegivel: true };
  }
  function lerQuantidade(valor) {
    const s = String(valor ?? "").replace(INVISIVEIS, "").replace(/\s+/g, "");
    if (s === "") return { valor: null, ilegivel: false };
    if (!/^-?[\d.,]+$/.test(s)) return { valor: null, ilegivel: true };
    let n2 = s;
    if (s.includes(",")) n2 = s.replace(/\./g, "").replace(",", ".");
    else if ((s.match(/\./g) || []).length > 1) n2 = s.replace(/\./g, "");
    const numero2 = Number(n2);
    return Number.isFinite(numero2) ? { valor: numero2, ilegivel: false } : { valor: null, ilegivel: true };
  }
  function separarCampos(linha, sep, aspaFinalLiteral = false) {
    const campos = [];
    const n2 = linha.length;
    let i = 0;
    for (; ; ) {
      let valor = "";
      let j = i;
      while (linha[j] === " ") j++;
      if (linha[j] === '"') {
        i = j + 1;
        let fechou = false;
        while (i < n2) {
          const c = linha[i];
          if (c === '"') {
            if (linha[i + 1] === '"') {
              if (aspaFinalLiteral && (i + 2 >= n2 || linha[i + 2] === sep)) {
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
            if (k >= n2 || linha[k] === sep) {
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
        while (i < n2 && linha[i] !== sep) valor += linha[i++];
      }
      campos.push(valor);
      if (i >= n2) return { campos, aberto: false };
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
      const numero2 = i + 1;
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
          linha: numero2,
          motivo: r.aberto ? "aspas abertas e não fechadas" : r.campos.length > colunas ? "colunas a mais que o cabeçalho" : "colunas a menos que o cabeçalho",
          trecho: linha.slice(0, 80)
        });
        continue;
      }
      const v = {};
      chaves.forEach((chave, idx) => {
        if (!(chave in v)) v[chave] = r.campos[idx] ?? "";
      });
      boas.push({ linha: numero2, v });
    }
    return { cabecalho, chaves, linhas: boas, puladas, vazias, titulos, separador, totalLinhas: total };
  }
  var nomeSeparador = (s) => ({ ",": "vírgula", ";": "ponto e vírgula", "	": "tabulação" })[s] || s;

  // js/src/avisoBanco.js
  var PRAZO_MS = 8e3;
  var AVISO_DEMORA = "O banco de dados deste computador está demorando. Feche as outras abas do app e toque em Tentar de novo.";
  var AVISO_PRESO = "Outra aba ou janela do app está segurando o banco de dados. Feche as outras abas do app e toque em Tentar de novo.";
  var demoradas = 0;
  var preso = false;
  function mostrar(texto) {
    if (typeof document === "undefined" || !document.body) return;
    let caixa = document.getElementById("avisoBanco");
    if (!caixa) {
      caixa = document.createElement("div");
      caixa.id = "avisoBanco";
      caixa.className = "aviso-base erro aviso-banco";
      caixa.setAttribute("role", "alert");
      const frase = document.createElement("p");
      const botao = document.createElement("button");
      botao.className = "danger";
      botao.textContent = "Tentar de novo";
      botao.addEventListener("click", () => window.location.reload());
      caixa.append(frase, botao);
      document.body.appendChild(caixa);
    }
    caixa.querySelector("p").textContent = texto;
  }
  function esconder() {
    if (typeof document === "undefined" || preso || demoradas > 0) return;
    const caixa = document.getElementById("avisoBanco");
    if (caixa) caixa.remove();
  }
  function avisarBancoPreso() {
    preso = true;
    console.warn("banco: outra aba está segurando o banco de dados");
    mostrar(AVISO_PRESO);
  }
  function bancoLiberado() {
    preso = false;
    esconder();
  }
  function comAvisoDeDemora(promessa, ms = PRAZO_MS) {
    let avisou = false;
    const prazo = setTimeout(() => {
      avisou = true;
      demoradas++;
      console.warn("banco: sem resposta há mais de " + ms / 1e3 + " s");
      if (!preso) mostrar(AVISO_DEMORA);
    }, ms);
    const terminou = () => {
      clearTimeout(prazo);
      if (avisou) {
        demoradas--;
        esconder();
      }
    };
    promessa.then(terminou, terminou);
    return promessa;
  }

  // js/src/db.js
  var DB_NAME = "bipabip_db";
  var DB_VERSION = 3;
  var _dbPromise = null;
  function abrirDB() {
    if (_dbPromise) return _dbPromise;
    _dbPromise = comAvisoDeDemora(new Promise((resolve, reject) => {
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
        if (!db.objectStoreNames.contains("vendas")) {
          const s = db.createObjectStore("vendas", { keyPath: "id", autoIncrement: true });
          s.createIndex("sessaoId", "sessaoId", { unique: false });
          s.createIndex("chave", "chave", { unique: false });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          _dbPromise = null;
          avisarBancoPreso();
        };
        bancoLiberado();
        resolve(db);
      };
      req.onerror = () => {
        _dbPromise = null;
        reject(req.error);
      };
      req.onblocked = () => avisarBancoPreso();
    }));
    return _dbPromise;
  }
  function tx(db, stores, modo, executor) {
    return comAvisoDeDemora(new Promise((resolve, reject) => {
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
    }));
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
  async function importarProdutos(lista2) {
    const db = await abrirDB();
    return tx(db, ["produtos"], "readwrite", async (t) => {
      const store = t.objectStore("produtos");
      await reqProm(store.clear());
      for (const p of lista2) {
        store.put({
          ean: String(p.ean).trim(),
          sku: String(p.sku).trim(),
          descricao: p.descricao ? String(p.descricao).trim() : "",
          custo: p.custo ?? null,
          // null = sem custo cadastrado (nunca vira zero em silêncio)
          venda: p.venda ?? null,
          estoque: p.estoque ?? 0,
          grupoLinha: p.grupoLinha ? String(p.grupoLinha).trim() : "",
          subGrupo: p.subGrupo ? String(p.subGrupo).trim() : "",
          codigoRepetido: !!p.codigoRepetido,
          eanRepetido: !!p.eanRepetido
        });
      }
      return lista2.length;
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
  async function exportarBancoCompleto() {
    const db = await abrirDB();
    const nomes = ["produtos", "correcoes", "sessoes", "log", "itens", "vendas", "config"];
    return tx(db, nomes, "readonly", async (t) => {
      const saida = {};
      for (const nome of nomes) {
        saida[nome] = await reqProm(t.objectStore(nome).getAll());
      }
      saida._exportadoEm = (/* @__PURE__ */ new Date()).toISOString();
      saida._versao = DB_VERSION;
      return saida;
    });
  }

  // js/src/util.js
  function carimboArquivo(data = /* @__PURE__ */ new Date()) {
    const p = (n2) => String(n2).padStart(2, "0");
    return data.getFullYear().toString() + p(data.getMonth() + 1) + p(data.getDate()) + "_" + p(data.getHours()) + p(data.getMinutes()) + p(data.getSeconds());
  }
  function formatarDataHora(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    const p = (n2) => String(n2).padStart(2, "0");
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
  function limparParaArquivo(texto) {
    return String(texto || "SEM_NOME").normalize("NFD").replace(/[\u0300-\u036F]/g, "").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").toUpperCase() || "SEM_NOME";
  }
  var CHAVE_DISPOSITIVO = "bipabip_maquina_id";
  function nomeDispositivoPadrao() {
    let existente = null;
    try {
      existente = localStorage.getItem(CHAVE_DISPOSITIVO);
    } catch (e) {
      existente = null;
    }
    if (existente) return existente;
    const sufixo = Math.random().toString(16).slice(2, 6).toUpperCase();
    const gerado = `PC-${sufixo}`;
    try {
      localStorage.setItem(CHAVE_DISPOSITIVO, gerado);
    } catch (e) {
    }
    return gerado;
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

  // js/src/backup.js
  async function exportarBackupAgora() {
    const dump = await exportarBancoCompleto();
    baixarArquivo(`BACKUP_BIPABIP_${carimboArquivo()}.json`, JSON.stringify(dump), "application/json;charset=utf-8");
    await setConfig("ultimoBackupEm", (/* @__PURE__ */ new Date()).toISOString());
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

  // js/src/problemasBase.js
  var numero = (v) => v.toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  var valorLido = (rotulo, v) => `${rotulo} = ${v === null || v === void 0 ? "vazio" : numero(v)}`;
  var temCaractereQuebrado = (t) => /[�\u0080-\u009F]|Ã[\u0080-¿]|Â[ -¿]|ï¿½/.test(String(t ?? ""));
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
  function contarUnidade(chave, n2) {
    const [um, varios] = TIPOS[chave].unidade || ["produto", "produtos"];
    return `${n2.toLocaleString("pt-BR")} ${n2 === 1 ? um : varios}`;
  }
  function montarListas({ porSku, donos, registros, inativos, puladas, notacaoCientifica, skusRepetidos, ilegiveis, quebrados }) {
    const codigos = /* @__PURE__ */ new Map();
    registros.forEach((r) => {
      const s = codigos.get(r.sku) || /* @__PURE__ */ new Set();
      r.eans.forEach((e) => s.add(e));
      codigos.set(r.sku, s);
    });
    const vencidos = /* @__PURE__ */ new Map();
    donos.forEach((skus, ean) => {
      const lista2 = vencidos.get(skus[0]) || [];
      lista2.push(ean);
      vencidos.set(skus[0], lista2);
    });
    const ficha = (r, extra) => ({
      sku: r.sku || "",
      ean: [...codigos.get(r.sku) || []].join(" / "),
      nome: r.descricao || "",
      fornecedor: r.fornecedor || "",
      grupo: r.grupoLinha || "",
      ...extra
    });
    const ilegivel = (sku, coluna) => ilegiveis.find((i) => i.sku === sku && i.coluna === coluna);
    const listas = Object.fromEntries(Object.keys(TIPOS).map((k) => [k, []]));
    porSku.forEach((r) => {
      if (!(r.custo > 0)) {
        const x = ilegivel(r.sku, "Custo");
        listas.semCusto.push(ficha(r, { dado: x ? `Custo = "${x.texto}" (ilegível)` : valorLido("Custo", r.custo), motivo: "Sem custo" }));
      }
      if (!(r.venda > 0)) {
        const x = ilegivel(r.sku, "Preço Tabela") || ilegivel(r.sku, "Venda");
        listas.semVenda.push(ficha(r, { dado: x ? `Venda = "${x.texto}" (ilegível)` : valorLido("Venda", r.venda), motivo: "Sem preço de venda" }));
      }
      if (!r.descricao) listas.semNome.push(ficha(r, { dado: "Nome vazio", motivo: "Nome vazio" }));
      if (vencidos.has(r.sku)) {
        vencidos.get(r.sku).slice(1).forEach((ean) => listas.alternativos.push({
          ...ficha(r, { dado: `Código principal: ${vencidos.get(r.sku)[0]}`, motivo: "Código alternativo do produto" }),
          ean
        }));
        return;
      }
      const meus = [...codigos.get(r.sku) || []];
      let motivo;
      if (meus.length) motivo = `Código repetido: ${meus.map((e) => `${e} ficou com o SKU ${donos.get(e)[0]}`).join("; ")}`;
      else if (r.codigoInvalido) motivo = `Código inválido no cadastro: ${r.codigoInvalido}`;
      else motivo = "Código de barras vazio no cadastro";
      listas.semCodigo.push(ficha(r, { dado: motivo, motivo }));
    });
    registros.forEach((r) => {
      const n2 = r.estoqueLido;
      if (n2 < 0) listas.negativos.push(ficha(r, { dado: valorLido("Estoque", n2), motivo: "Estoque negativo no Onepet" }));
    });
    donos.forEach((skus, ean) => {
      if (skus.length < 2) return;
      listas.repetidos.push({
        ean,
        linhas: skus.map((sku, i) => {
          let situacao = "VENCEU: é este produto que o código bipa";
          if (i > 0) {
            const outro = (vencidos.get(sku) || [])[0];
            situacao = outro ? `Perdeu este código; ainda bipa pelo código ${outro}` : "Perdeu: ficou SEM código que bipe";
          }
          return { ...ficha(porSku.get(sku), { dado: situacao, motivo: situacao }), ean };
        })
      });
    });
    listas.inativos = inativos;
    listas.naoLidas = puladas.map((p) => ({
      sku: p.sku || "",
      ean: p.ean || "",
      nome: p.trecho || "",
      fornecedor: p.fornecedor || "",
      grupo: p.grupo || "",
      dado: `Linha ${p.linha}: ${p.motivo}`,
      motivo: `Linha ${p.linha}: ${p.motivo}`
    }));
    listas.cientifico = notacaoCientifica.map((c) => ({
      sku: c.sku,
      ean: c.codigo,
      nome: c.nome,
      fornecedor: c.fornecedor || "",
      grupo: c.grupo || "",
      dado: `Linha ${c.linha}: código ${c.codigo}`,
      motivo: `Linha ${c.linha}: código em notação científica`
    }));
    listas.skuRepetido = skusRepetidos.map((s) => ({
      ...ficha(porSku.get(s.sku), { dado: `Linha ${s.linha}: SKU repetido`, motivo: `Linha ${s.linha}: SKU repetido` }),
      nome: s.nome
    }));
    listas.ilegiveis = ilegiveis.map((i) => ({
      sku: i.sku,
      ean: [...codigos.get(i.sku) || []].join(" / "),
      nome: i.nome,
      fornecedor: (porSku.get(i.sku) || {}).fornecedor || "",
      grupo: (porSku.get(i.sku) || {}).grupoLinha || "",
      dado: `Linha ${i.linha}: ${i.coluna} = "${i.texto}"`,
      motivo: `Linha ${i.linha}: valor ilegível na coluna ${i.coluna}`
    }));
    listas.quebrados = quebrados;
    return listas;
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

  // js/src/baseProdutos.js
  var OBRIGATORIAS_ONEPET = [["cod", "Cód"], ["codigo de barras", "Código de barras"], ["nome", "Nome"], ["preco tabela", "Preço Tabela"], ["custo", "Custo"]];
  var COLUNAS_EAN_ONEPET = ["codigo de barras", "codigo de barras 2", "codigo de barras 3", "codigo de barras 4"];
  function detectarFormatoBase(chaves) {
    if (OBRIGATORIAS_ONEPET.every(([c]) => chaves.includes(c))) return "onepet";
    if (chaves.includes("ean") && chaves.includes("sku")) return "simples";
    return "desconhecido";
  }
  function lerRegistro(linha, v, formato, ctx) {
    const onepet = formato === "onepet";
    const nome = limparTexto(onepet ? v["nome"] : v["descricao"]);
    const sku = limparCodigo(onepet ? v["cod"] : v["sku"]);
    const eans = (onepet ? COLUNAS_EAN_ONEPET : ["ean"]).map((c) => limparCodigo(v[c])).filter(Boolean);
    const fornecedor = limparTexto(v["fornecedor"]);
    const ficha = { sku, ean: eans.join(" / "), fornecedor, grupo: limparTexto(v["grupo linha"]) };
    if (!sku) {
      ctx.puladas.push({ linha, motivo: onepet ? "sem código interno (Cód)" : "sem SKU", trecho: nome, ...ficha });
      return null;
    }
    const cientifico = [sku, ...eans].find(ehNotacaoCientifica);
    if (cientifico) {
      ctx.notacaoCientifica.push({ linha, sku, nome, codigo: cientifico, fornecedor, grupo: ficha.grupo });
      ctx.puladas.push({ linha, motivo: "código em notação científica (arquivo passou pelo Excel)", trecho: `${nome} — ${cientifico}`, ...ficha });
      return null;
    }
    if (!onepet && !eans.length) {
      ctx.puladas.push({ linha, motivo: "sem EAN", trecho: nome, ...ficha });
      return null;
    }
    const unicos = [...new Set(eans)];
    if (unicos.length < eans.length) ctx.mesmoEanNaLinha.push({ linha, sku, nome });
    const preco2 = (coluna, rotulo) => {
      const r = lerPreco(v[coluna]);
      if (r.ilegivel) ctx.ilegiveis.push({ linha, sku, nome, coluna: rotulo, texto: v[coluna] });
      return r.valor;
    };
    const est = lerQuantidade(onepet ? v["estoque"] : "");
    if (est.ilegivel) ctx.ilegiveis.push({ linha, sku, nome, coluna: "Estoque", texto: v["estoque"] });
    if (est.valor < 0) ctx.negativos.push({ sku, nome, estoque: est.valor });
    const codigoInvalido = (onepet ? COLUNAS_EAN_ONEPET : ["ean"]).map((c) => limparTexto(v[c])).filter((t) => t && !limparCodigo(t)).join(", ");
    return {
      linha,
      sku,
      fornecedor,
      codigoInvalido,
      estoqueLido: est.valor,
      descricao: nome,
      custo: preco2("custo", "Custo"),
      venda: preco2(onepet ? "preco tabela" : "venda", onepet ? "Preço Tabela" : "Venda"),
      estoque: est.valor ?? 0,
      grupoLinha: limparTexto(v["grupo linha"]),
      subGrupo: limparTexto(v["sub grupo"]),
      eans: unicos
    };
  }
  function montarBase(registros, formato) {
    const porSku = /* @__PURE__ */ new Map();
    const skusRepetidos = [];
    const linhasExtras = [];
    const donos = /* @__PURE__ */ new Map();
    registros.forEach((r) => {
      if (!porSku.has(r.sku)) porSku.set(r.sku, r);
      else (formato === "onepet" ? skusRepetidos : linhasExtras).push({ linha: r.linha, sku: r.sku, nome: r.descricao });
      r.eans.forEach((ean) => {
        const lista3 = donos.get(ean) || [];
        if (!lista3.includes(r.sku)) lista3.push(r.sku);
        donos.set(ean, lista3);
      });
    });
    const eansRepetidos = [];
    const marcados = /* @__PURE__ */ new Set();
    donos.forEach((skus, ean) => {
      if (skus.length < 2) return;
      skus.forEach((s) => marcados.add(s));
      eansRepetidos.push({ ean, produtos: skus.map((s) => ({ sku: s, nome: porSku.get(s).descricao })) });
    });
    const dados = (r) => ({
      sku: r.sku,
      descricao: r.descricao,
      custo: r.custo,
      venda: r.venda,
      estoque: r.estoque,
      grupoLinha: r.grupoLinha,
      subGrupo: r.subGrupo,
      codigoRepetido: marcados.has(r.sku)
    });
    const produtos = [];
    const comCodigo = /* @__PURE__ */ new Set();
    donos.forEach((skus, ean) => {
      produtos.push({ ean, ...dados(porSku.get(skus[0])), eanRepetido: skus.length > 1 });
      comCodigo.add(skus[0]);
    });
    let semCodigo = 0;
    porSku.forEach((r, sku) => {
      if (comCodigo.has(sku)) return;
      semCodigo++;
      produtos.push({ ean: `SEM-EAN:${sku}`, ...dados(r), eanRepetido: false });
    });
    const lista2 = [...porSku.values()];
    const semCusto = lista2.filter((r) => !(r.custo > 0)).length;
    const semVenda = lista2.filter((r) => !(r.venda > 0)).length;
    return {
      produtos,
      porSku,
      donos,
      skusRepetidos,
      linhasExtras,
      resumo: {
        totalSkus: porSku.size,
        comCusto: porSku.size - semCusto,
        comVenda: porSku.size - semVenda,
        semCusto,
        semVenda,
        totalEans: donos.size,
        eansAlternativos: donos.size - comCodigo.size,
        semCodigo,
        eansRepetidos,
        amostra: lista2.slice(0, 5).map((r) => ({ sku: r.sku, ean: r.eans[0] || "", nome: r.descricao, custo: r.custo, venda: r.venda }))
      }
    };
  }
  function normalizarBaseProdutos(tabela) {
    const formato = detectarFormatoBase(tabela.chaves);
    if (formato === "desconhecido") {
      return {
        formato,
        esperadas: OBRIGATORIAS_ONEPET.map(([, rotulo]) => rotulo),
        encontradas: tabela.cabecalho,
        faltando: OBRIGATORIAS_ONEPET.filter(([c]) => !tabela.chaves.includes(c)).map(([, rotulo]) => rotulo),
        produtos: [],
        resumo: null
      };
    }
    const ctx = { puladas: [...tabela.puladas], notacaoCientifica: [], ilegiveis: [], negativos: [], mesmoEanNaLinha: [] };
    const registros = [];
    const inativos = [];
    const quebrados = [];
    for (const { linha, v } of tabela.linhas) {
      const ficha = () => ({
        sku: limparCodigo(v["cod"] || v["sku"]),
        ean: COLUNAS_EAN_ONEPET.concat("ean").map((c) => limparCodigo(v[c])).filter(Boolean).join(" / "),
        nome: limparTexto(v["nome"] ?? v["descricao"]),
        fornecedor: limparTexto(v["fornecedor"]),
        grupo: limparTexto(v["grupo linha"])
      });
      const estragada = Object.keys(v).find((c) => temCaractereQuebrado(v[c]));
      if (estragada) {
        const coluna = tabela.cabecalho[tabela.chaves.indexOf(estragada)] || estragada;
        quebrados.push({ ...ficha(), dado: `Linha ${linha}, coluna ${coluna}: ${limparTexto(v[estragada])}`, motivo: `Linha ${linha}: caractere quebrado na coluna ${coluna}` });
      }
      const status = formato === "onepet" ? limparTexto(v["status"]).toLowerCase() : "";
      if (status && status !== "ativo") {
        inativos.push({ ...ficha(), dado: `Status = ${limparTexto(v["status"])}`, motivo: `Linha ${linha}: inativo no Onepet` });
        continue;
      }
      const r = lerRegistro(linha, v, formato, ctx);
      if (r) registros.push(r);
    }
    const base = montarBase(registros, formato);
    const listas = montarListas({
      porSku: base.porSku,
      donos: base.donos,
      registros,
      inativos,
      quebrados,
      puladas: ctx.puladas,
      notacaoCientifica: ctx.notacaoCientifica,
      skusRepetidos: base.skusRepetidos,
      ilegiveis: ctx.ilegiveis
    });
    const colunasAusentes = formato === "onepet" ? [["estoque", "Estoque"], ["status", "Status"]].filter(([c]) => !tabela.chaves.includes(c)).map(([, r]) => r) : [];
    return {
      formato,
      produtos: base.produtos,
      resumo: {
        ...base.resumo,
        // Conferência: linhasNoArquivo = totalSkus + inativos + puladas + skusRepetidos + linhasExtras
        linhasNoArquivo: tabela.totalLinhas,
        linhasVazias: tabela.vazias,
        inativosIgnorados: inativos.length,
        listas,
        puladas: ctx.puladas.sort((a, b) => a.linha - b.linha),
        skusRepetidos: base.skusRepetidos,
        linhasExtras: base.linhasExtras.length,
        notacaoCientifica: ctx.notacaoCientifica,
        ilegiveis: ctx.ilegiveis,
        negativos: ctx.negativos,
        mesmoEanNaLinha: ctx.mesmoEanNaLinha.length,
        colunasAusentes
      }
    };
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
  function ligarBotoesDeLista(bloco, listas) {
    bloco.querySelectorAll("[data-lista]").forEach((b) => {
      b.addEventListener("click", () => abrirLista(b.dataset.lista, listas[b.dataset.lista]));
    });
  }
  function botaoLista(chave, listas) {
    const n2 = listas && listas[chave] ? listas[chave].length : 0;
    if (!n2) return "";
    const unidade = chave in TIPOS && TIPOS[chave].unidade;
    const rotulo = unidade ? `Ver ${unidade[1].endsWith("as") ? n2 === 1 ? "a" : "as" : n2 === 1 ? "o" : "os"} ${contarUnidade(chave, n2)}` : `Ver ${n2 === 1 ? "o" : "os"} ${n2.toLocaleString("pt-BR")} ${n2 === 1 ? "SKU" : "SKUs"}`;
    return `<button type="button" class="ghost ver-lista" data-lista="${chave}">${rotulo}</button>`;
  }

  // js/src/statusBase.js
  var DIAS_BASE_ANTIGA = 7;
  async function obterStatusBase() {
    const total = await contarProdutos();
    if (total === 0) return { tipo: "sem-base", produtos: 0, em: null, pareado: !!await getConfig("nuvemAparelho", null) };
    const info = await getConfig("baseImportInfo", null);
    if (!info) {
      const produtos = new Set((await obterTodosProdutos()).map((p) => p.sku)).size;
      return { tipo: "sem-data", produtos, em: null };
    }
    if (info.origem === "nuvem") return { tipo: "nuvem", produtos: info.totalSkus, em: info.em };
    const dias = (Date.now() - new Date(info.em).getTime()) / 864e5;
    return { tipo: dias > DIAS_BASE_ANTIGA ? "antiga" : "ok", produtos: info.totalSkus, em: info.em, dias: Math.floor(dias) };
  }
  var milhar = (n2) => Number(n2).toLocaleString("pt-BR");
  var dataCurta = (iso) => formatarDataHora(iso).slice(0, 16);
  function htmlStatusBase(status, { somenteProblemas = false } = {}) {
    if (status.tipo === "sem-base" && status.pareado) {
      return '<div class="aviso-base atencao">Aguardando a lista de produtos do gestor — por enquanto tudo cai como desconhecido.<small>Ela chega sozinha. Se demorar, confira a internet e peça ao gestor para abrir o Painel ao vivo.</small></div>';
    }
    if (status.tipo === "nuvem") {
      return somenteProblemas ? "" : `<div class="aviso-base ok">Lista de produtos recebida do gestor em ${dataCurta(status.em)} — ${milhar(status.produtos)} produtos.</div>`;
    }
    if (status.tipo === "sem-base") {
      return '<div class="aviso-base erro">BASE NÃO IMPORTADA — tudo vai cair como desconhecido.<small>Peça ao gerente para importar a base em Configurações.</small></div>';
    }
    if (status.tipo === "antiga") {
      return `<div class="aviso-base atencao">Base importada em ${dataCurta(status.em)} — ${milhar(status.produtos)} produtos.<small>Ela tem ${status.dias} dias. Vale a pena reimportar do Onepet.</small></div>`;
    }
    if (status.tipo === "sem-data") {
      return `<div class="aviso-base atencao">Base com ${milhar(status.produtos)} produtos, sem data de importação registrada.<small>Reimporte do Onepet em Configurações para registrar a data.</small></div>`;
    }
    if (somenteProblemas) return "";
    return `<div class="aviso-base ok">Base importada em ${dataCurta(status.em)} — ${milhar(status.produtos)} produtos.</div>`;
  }
  async function renderizarStatusBase(elementos, opcoes) {
    const html = htmlStatusBase(await obterStatusBase(), opcoes);
    elementos.filter(Boolean).forEach((el) => {
      el.innerHTML = html;
    });
  }

  // js/src/toque.js
  var ESPERA_CLIQUE_MS = 250;
  function aoAcionar(seletor, acao) {
    let apertado = null;
    let reserva = null;
    const alvo = (ev) => ev.target instanceof Element ? ev.target.closest(seletor) : null;
    window.addEventListener("pointerdown", (ev) => {
      apertado = ev.button === 0 ? alvo(ev) : null;
    }, true);
    window.addEventListener("pointerup", (ev) => {
      const el = alvo(ev);
      if (!el || el !== apertado || el.disabled) return;
      apertado = null;
      reserva = setTimeout(() => {
        reserva = null;
        if (!el.isConnected) return;
        console.warn("toque: o clique não chegou ao app; seguindo pelo botão do mouse");
        acao(el);
      }, ESPERA_CLIQUE_MS);
    }, true);
    window.addEventListener("click", (ev) => {
      const el = alvo(ev);
      if (!el || el.disabled) return;
      clearTimeout(reserva);
      reserva = null;
      acao(el);
    }, true);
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
    async function iniciar2() {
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
        await iniciar2();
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
    aoAcionar("#btnEntrar", tentarEntrar);
    inputSenha.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && campoConfirmarSenha.classList.contains("hidden")) tentarEntrar();
    });
    inputSenhaConfirmar.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") tentarEntrar();
    });
    iniciar2();
  }

  // js/src/config.js
  var CHAVE_DISPOSITIVO_LS = "bipabip_maquina_id";
  var n = (v) => Number(v || 0).toLocaleString("pt-BR");
  var preco = (v, falta) => v > 0 ? formatarMoeda(v) : falta;
  function tabelaAmostra(amostra) {
    if (!amostra || !amostra.length) return "";
    return '<h3>Cinco linhas lidas — confira se batem com o Onepet</h3><div class="tabela-scroll"><table><thead><tr><th>SKU</th><th>Código de barras</th><th>Nome</th><th class="num">Custo</th><th class="num">Venda</th></tr></thead><tbody>' + amostra.map((a) => `<tr><td>${escapar(a.sku)}</td><td>${escapar(a.ean)}</td><td>${escapar(a.nome)}</td><td class="num">${preco(a.custo, "sem custo")}</td><td class="num">${preco(a.venda, "sem venda")}</td></tr>`).join("") + "</tbody></table></div>";
  }
  var lista = (titulo, itens, linha) => itens && itens.length ? `<details><summary>${titulo} (${n(itens.length)})</summary><ul class="lista-detalhe">${itens.map((i) => `<li>${linha(i)}</li>`).join("")}</ul></details>` : "";
  function avisosImportacao(r) {
    let html = "";
    if (r.notacaoCientifica && r.notacaoCientifica.length) {
      html += `<div class="aviso-base erro">${n(r.notacaoCientifica.length)} produto(s) RECUSADO(S): o código está em notação científica (ex.: 7,89E+12).<small>Isso acontece quando o arquivo é aberto e salvo no Excel — os últimos dígitos se perdem. Exporte de novo do Onepet e importe o arquivo sem abrir no Excel.</small></div>`;
    }
    const outros = (r.avisos || []).map((t) => [t, /caracteres|acentos/.test(t) ? "quebrados" : ""]);
    if (r.colunasAusentes && r.colunasAusentes.length) outros.push([`O arquivo não tem a(s) coluna(s) ${r.colunasAusentes.join(" e ")}.`, ""]);
    const outrasPuladas = (r.puladas || []).length - (r.notacaoCientifica || []).length;
    if (outrasPuladas > 0) outros.push([`${n(outrasPuladas)} linha(s) não puderam ser lidas.`, "naoLidas"]);
    if (r.ilegiveis && r.ilegiveis.length) outros.push([`${n(r.ilegiveis.length)} valor(es) ilegível(is) ficaram em branco ("sem custo"/"sem venda").`, "ilegiveis"]);
    if (outros.length) html += `<div class="aviso-base atencao">${outros.map(([t, chave]) => `${escapar(t)} ${chave ? botaoLista(chave, r.listas) : ""}`).join("<br>")}</div>`;
    return html;
  }
  function conferencia(r) {
    if (r.linhasNoArquivo === void 0) return "";
    const partes = [[r.totalSkus, "produtos importados"]];
    if (r.inativosIgnorados) partes.push([r.inativosIgnorados, "inativos"]);
    if (r.puladas.length) partes.push([r.puladas.length, "linhas não lidas"]);
    if (r.skusRepetidos.length) partes.push([r.skusRepetidos.length, "linhas de SKU repetido"]);
    if (r.linhasExtras) partes.push([r.linhasExtras, "linhas com outro código do mesmo SKU"]);
    const soma = partes.reduce((a, [v]) => a + v, 0);
    const fecha = soma === r.linhasNoArquivo;
    return `<div class="aviso-base ${fecha ? "ok" : "erro"}">Linhas de produto no arquivo: ${n(r.linhasNoArquivo)} = ${partes.map(([v, t]) => `${n(v)} ${t}`).join(" + ")}${fecha ? "" : ` <small>A soma dá ${n(soma)} — há diferença sem explicação.</small>`}${r.linhasVazias ? `<small>${n(r.linhasVazias)} linha(s) em branco ignorada(s).</small>` : ""}</div>`;
  }
  function detalhesImportacao(r) {
    return lista("Linhas não lidas", r.puladas, (p) => `Linha ${p.linha}: ${escapar(p.motivo)} <small>${escapar(p.trecho)}</small>`) + lista("Códigos de barras repetidos em mais de um produto", r.eansRepetidos, (e) => typeof e === "string" ? escapar(e) : `<b>${escapar(e.ean)}</b> — ficou com o primeiro: ${e.produtos.map((p) => `SKU ${escapar(p.sku)} ${escapar(p.nome)}`).join(" | ")}`) + lista("SKU repetido no arquivo (valem os dados da primeira linha)", r.skusRepetidos, (s) => `Linha ${s.linha}: SKU ${escapar(s.sku)} ${escapar(s.nome)}`) + lista("Estoque negativo no Onepet (mantido)", r.negativos, (s) => `SKU ${escapar(s.sku)} ${escapar(s.nome)}: ${n(s.estoque)}`) + lista("Valores ilegíveis", r.ilegiveis, (s) => `Linha ${s.linha}: ${escapar(s.coluna)} "${escapar(s.texto)}" — SKU ${escapar(s.sku)} ${escapar(s.nome)}`);
  }
  async function renderizarBase() {
    await renderizarStatusBase([document.getElementById("statusBaseAtual")]);
    const info = await getConfig("baseImportInfo", null);
    const el = document.getElementById("resumoImportacao");
    el.classList.toggle("hidden", !info || await contarProdutos() === 0);
    if (!info) return;
    if (info.origem === "nuvem") {
      el.innerHTML = `<p style="color:var(--text-dim)">Este computador recebe a lista de produtos pronta do gestor (${n(info.totalSkus)} produtos, ${formatarDataHora(info.em)}). <b>Não precisa importar CSV aqui.</b></p>`;
      return;
    }
    const listas = info.listas;
    const linhas = [
      ["Total de SKUs", info.totalSkus],
      ["Com custo", info.comCusto],
      ["Com preço de venda", info.comVenda],
      ["Sem custo (vazio ou zero)", info.semCusto, "semCusto"],
      ["Sem preço de venda (vazio ou zero)", info.semVenda, "semVenda"],
      ["Estoque do Onepet negativo", (info.negativos || []).length, "negativos"],
      ["Inativos ignorados", info.inativosIgnorados, "inativos"],
      ["Códigos de barras (total)", info.totalEans],
      ["Códigos alternativos (EAN 2 a 4)", info.eansAlternativos, "alternativos"],
      ["Códigos de barras repetidos", (info.eansRepetidos || []).length, "repetidos"],
      ["Produtos sem código de barras que bipe", info.semCodigo, "semCodigo"]
    ];
    [
      ["Linhas não lidas", (info.puladas || []).length, "naoLidas"],
      ["Linhas de SKU repetido", (info.skusRepetidos || []).length, "skuRepetido"],
      ["Valores ilegíveis", (info.ilegiveis || []).length, "ilegiveis"],
      ["Códigos em notação científica (recusados)", (info.notacaoCientifica || []).length, "cientifico"],
      ["Produtos sem nome", listas ? listas.semNome.length : 0, "semNome"],
      ["Linhas com acento ou caractere quebrado", listas ? listas.quebrados.length : 0, "quebrados"]
    ].forEach((l) => {
      if (l[1]) linhas.push(l);
    });
    const semListas = listas ? "" : '<div class="aviso-base atencao">Para abrir as listas, importe o CSV do Onepet mais uma vez.<small>Esta importação foi feita antes desta versão.</small></div>';
    const leitura = info.codificacao ? ` · ${escapar(info.codificacao)}, separado por ${escapar(nomeSeparador(info.separador))}` : "";
    el.innerHTML = `<h3>Resumo da última importação</h3><p style="color:var(--text-dim)">${formatarDataHora(info.em)} — ${escapar(info.arquivo)}${leitura}</p>` + semListas + avisosImportacao(info) + conferencia(info) + '<div class="resumo-rolagem"><table class="tabela-resumo"><tbody>' + linhas.map(([r, v, chave]) => `<tr><td>${r}</td><td class="num"><b>${n(v)}</b></td><td>${chave ? botaoLista(chave, listas) : ""}</td></tr>`).join("") + "</tbody></table></div>" + tabelaAmostra(info.amostra) + (listas ? "" : detalhesImportacao(info));
    if (listas) ligarBotoesDeLista(el, listas);
  }
  async function iniciar() {
    await renderizarBase();
    document.getElementById("inputNomeDispositivo").value = nomeDispositivoPadrao();
    const modoQtd = await getConfig("modoQtdManualPadrao", "substituir");
    document.getElementById("selectModoQtd").value = modoQtd;
    const travarSetor = await getConfig("travarSetorNaSessao", true);
    document.getElementById("checkTravarSetor").checked = travarSetor;
    const ultimoBackup = await getConfig("ultimoBackupEm", null);
    document.getElementById("infoUltimoBackup").textContent = ultimoBackup ? `Último backup: ${formatarDataHora(ultimoBackup)}` : "Nenhum backup realizado ainda.";
    await renderizarSetoresCustom();
    await renderizarStatusSenhaGerente();
  }
  async function renderizarStatusSenhaGerente() {
    const configurada = await senhaGerenteConfigurada();
    document.getElementById("statusSenhaGerente").textContent = configurada ? "Senha configurada. Para trocar, informe a senha atual e a nova." : "Nenhuma senha configurada — a Área do Gerente pedirá para criar uma na primeira vez que for aberta.";
    document.getElementById("campoSenhaAtualConfig").classList.toggle("hidden", !configurada);
    document.getElementById("lblSenhaNovaConfig").textContent = configurada ? "Nova senha" : "Senha";
  }
  document.getElementById("btnSalvarSenhaConfig").addEventListener("click", async () => {
    const erroEl = document.getElementById("senhaConfigErro");
    erroEl.textContent = "";
    const configurada = await senhaGerenteConfigurada();
    const nova = document.getElementById("inputSenhaNovaConfig").value;
    const novaConfirmar = document.getElementById("inputSenhaNovaConfirmarConfig").value;
    if (!nova || nova.length < 4) {
      erroEl.textContent = "A senha precisa ter pelo menos 4 caracteres.";
      return;
    }
    if (nova !== novaConfirmar) {
      erroEl.textContent = "As senhas não conferem.";
      return;
    }
    if (configurada) {
      const atual = document.getElementById("inputSenhaAtualConfig").value;
      const ok = await verificarSenhaGerente(atual);
      if (!ok) {
        erroEl.textContent = "Senha atual incorreta.";
        return;
      }
    }
    await definirSenhaGerente(nova);
    document.getElementById("inputSenhaAtualConfig").value = "";
    document.getElementById("inputSenhaNovaConfig").value = "";
    document.getElementById("inputSenhaNovaConfirmarConfig").value = "";
    await renderizarStatusSenhaGerente();
    toast("Senha do Gerente salva.", "");
  });
  function recusar(titulo, corpo) {
    document.getElementById("alertaImportacao").innerHTML = `<div class="aviso-base erro">NÃO IMPORTADO — ${titulo}<small>${corpo}</small></div>`;
    toast("Arquivo não importado.", "erro");
  }
  function confirmarImportacao(resultado, info) {
    return abrirModal(`
    <h3>Conferir antes de importar</h3>
    <p>${info.formato === "onepet" ? "Relatório do Onepet" : "Planilha simples"}: <b>${n(info.totalSkus)}</b> produtos e <b>${n(info.totalEans)}</b> códigos de barras. Isso substitui a base atual; as contagens feitas não são apagadas.</p>
    ${window.BipNuvem && window.BipNuvem.configurada ? '<p class="nota">Depois de importar, os outros computadores recebem sozinhos código, nome, grupo e códigos de barras. Preços e estoque ficam só aqui.</p>' : ""}
    ${avisosImportacao(info)}${conferencia(info)}${tabelaAmostra(info.amostra)}${detalhesImportacao(info)}
    <div class="row" style="margin-top:1em">
      <button data-acao="nao" class="ghost">Cancelar</button>
      <button data-acao="sim" class="primary">Importar</button>
    </div>
  `, {
      onAbrir(overlay, fechar) {
        overlay.querySelector(".modal-box").classList.add("larga");
        ligarBotoesDeLista(overlay, info.listas);
        overlay.querySelector('[data-acao="sim"]').addEventListener("click", () => fechar(true));
        overlay.querySelector('[data-acao="nao"]').addEventListener("click", () => fechar(false));
      }
    });
  }
  async function importarArquivo(file) {
    const alerta = document.getElementById("alertaImportacao");
    alerta.innerHTML = '<div class="carregando">Lendo o arquivo…</div>';
    const { texto, codificacao, avisos } = decodificar(await file.arrayBuffer());
    const tabela = lerTabela(texto);
    const resultado = normalizarBaseProdutos(tabela);
    alerta.innerHTML = "";
    if (resultado.formato === "desconhecido") {
      recusar(
        "faltam colunas no arquivo.",
        `Faltando: <b>${resultado.faltando.map(escapar).join(", ")}</b><br>Esperadas: ${resultado.esperadas.map(escapar).join(", ")}<br>Encontradas: ${resultado.encontradas.length ? resultado.encontradas.map(escapar).join(", ") : "(nenhuma)"}`
      );
      return;
    }
    const info = { ...resultado.resumo, codificacao, separador: tabela.separador, avisos, arquivo: file.name, formato: resultado.formato };
    if (!resultado.produtos.length) {
      recusar("nenhum produto pôde ser lido.", "A base anterior continua como estava.");
      alerta.innerHTML += avisosImportacao(info) + detalhesImportacao(info);
      ligarBotoesDeLista(alerta, info.listas);
      return;
    }
    if (!await confirmarImportacao(resultado, info)) return;
    alerta.innerHTML = '<div class="carregando">Gravando a base…</div>';
    await importarProdutos(resultado.produtos);
    await setConfig("baseImportInfo", { ...info, em: (/* @__PURE__ */ new Date()).toISOString() });
    window.dispatchEvent(new Event("bip:base-importada"));
    alerta.innerHTML = "";
    toast(`${n(info.totalSkus)} produtos importados (${n(info.totalEans)} códigos de barras).`, "");
    await renderizarBase();
  }
  document.getElementById("inputBaseProdutos").addEventListener("change", async (ev) => {
    const file = ev.target.files[0];
    if (!file) return;
    try {
      await importarArquivo(file);
    } catch (e) {
      recusar("erro ao ler o arquivo.", escapar(e.message));
    }
    ev.target.value = "";
  });
  document.getElementById("btnSalvarDispositivo").addEventListener("click", () => {
    const nome = document.getElementById("inputNomeDispositivo").value.trim();
    if (!nome) {
      toast("Nome não pode ser vazio.", "erro");
      return;
    }
    try {
      localStorage.setItem(CHAVE_DISPOSITIVO_LS, nome);
    } catch (e) {
    }
    toast("Nome do dispositivo salvo. Sessões futuras usarão este nome.", "");
  });
  document.getElementById("btnSalvarPrefs").addEventListener("click", async () => {
    await setConfig("modoQtdManualPadrao", document.getElementById("selectModoQtd").value);
    await setConfig("travarSetorNaSessao", document.getElementById("checkTravarSetor").checked);
    toast("Preferências salvas.", "");
  });
  document.getElementById("btnBackupAgora").addEventListener("click", async () => {
    await exportarBackupAgora();
    document.getElementById("infoUltimoBackup").textContent = `Último backup: ${formatarDataHora((/* @__PURE__ */ new Date()).toISOString())}`;
    toast("Backup exportado.", "");
  });
  async function renderizarSetoresCustom() {
    const custom = await getConfig("setoresCustom", []);
    const div = document.getElementById("listaSetoresCustom");
    div.innerHTML = custom.length ? custom.map((s, idx) => `<span class="pill finalizada" style="margin:0.2em">${s} <button data-remover="${idx}" class="ghost" style="padding:0 0.4em;font-size:0.95rem">✕</button></span>`).join("") : '<span style="color:var(--text-dim)">Nenhum setor adicional (usando os padrões: Depósito, Loja, Banho e Tosa, Outros).</span>';
    div.querySelectorAll("[data-remover]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-remover"));
        const atual = await getConfig("setoresCustom", []);
        atual.splice(idx, 1);
        await setConfig("setoresCustom", atual);
        renderizarSetoresCustom();
      });
    });
  }
  document.getElementById("btnAdicionarSetorConfig").addEventListener("click", async () => {
    const input = document.getElementById("inputNovoSetorConfig");
    const nome = input.value.trim();
    if (!nome) return;
    const custom = await getConfig("setoresCustom", []);
    if (!custom.includes(nome)) {
      custom.push(nome);
      await setConfig("setoresCustom", custom);
    }
    input.value = "";
    renderizarSetoresCustom();
  });
  montarGateSenha({
    onLiberado: () => {
      document.querySelectorAll(".so-gerente").forEach((el) => el.classList.remove("hidden"));
      renderizarStatusSenhaGerente();
    }
  });
  iniciar();
  window.addEventListener("bip:base", renderizarBase);
})();
