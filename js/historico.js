// Gerado automaticamente a partir de js/src/historico.js — não editar direto. Ver js/src/.
(() => {
  // js/src/versao.js
  var BUILD = "d7b4acf";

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

  // js/src/vendas.js
  var PREFIXO_DESCONHECIDO = "DESCONHECIDO:";
  var ehDesconhecido = (chave) => String(chave).startsWith(PREFIXO_DESCONHECIDO);
  var codigoDoDesconhecido = (chave) => String(chave).slice(PREFIXO_DESCONHECIDO.length);
  function vendasAtivas(registros) {
    const desfeitos = new Set(registros.filter((r) => r.tipo === "desfazer").map((r) => r.revertsId));
    return registros.filter((r) => r.tipo === "venda" && !desfeitos.has(r.id));
  }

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
  async function atualizarSessao(id, patch) {
    const db = await abrirDB();
    const atualizada = await tx(db, ["sessoes"], "readwrite", async (t) => {
      const store = t.objectStore("sessoes");
      const atual = await reqProm(store.get(id));
      if (!atual) throw new Error("Sessão não encontrada: " + id);
      const nova = { ...atual, ...patch };
      store.put(nova);
      return nova;
    });
    avisar();
    return atualizada;
  }
  async function obterSessao(id) {
    const db = await abrirDB();
    return tx(db, ["sessoes"], "readonly", async (t) => {
      return await reqProm(t.objectStore("sessoes").get(id));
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
  async function obterVendasSessao(sessaoId) {
    const db = await abrirDB();
    return tx(db, ["vendas"], "readonly", async (t) => {
      const todos = await reqProm(t.objectStore("vendas").index("sessaoId").getAll(IDBKeyRange.only(sessaoId)));
      return todos.sort((a, b) => a.id - b.id);
    });
  }
  async function obterLogSessao(sessaoId) {
    const db = await abrirDB();
    return tx(db, ["log"], "readonly", async (t) => {
      const idx = t.objectStore("log").index("sessaoId");
      const registros = await reqProm(idx.getAll(IDBKeyRange.only(sessaoId)));
      registros.sort((a, b) => a.id - b.id);
      return registros;
    });
  }
  async function anotarExclusao(t, sessoes) {
    const alvo = sessoes.filter((s) => s && s.balancoId && s.balancoId !== "fora").map((s) => ({ sessaoId: s.id, balancoId: s.balancoId }));
    if (!alvo.length) return;
    const store = t.objectStore("config");
    const atual = await reqProm(store.get("nuvemExcluir"));
    store.put({ key: "nuvemExcluir", value: [...atual ? atual.value : [], ...alvo] });
  }
  async function excluirSessao(sessaoId, { manterNoConsolidado = false } = {}) {
    const db = await abrirDB();
    const apagados = await tx(db, ["sessoes", "log", "itens", "vendas", "config"], "readwrite", async (t) => {
      if (!manterNoConsolidado) await anotarExclusao(t, [await reqProm(t.objectStore("sessoes").get(sessaoId))]);
      t.objectStore("sessoes").delete(sessaoId);
      const logStore = t.objectStore("log");
      const logIdx = logStore.index("sessaoId");
      const logIds = await reqProm(logIdx.getAllKeys(IDBKeyRange.only(sessaoId)));
      logIds.forEach((id) => logStore.delete(id));
      const itensStore = t.objectStore("itens");
      const itensIdx = itensStore.index("sessaoId");
      const itensIds = await reqProm(itensIdx.getAllKeys(IDBKeyRange.only(sessaoId)));
      itensIds.forEach((id) => itensStore.delete(id));
      const vendasStore = t.objectStore("vendas");
      const vendasIds = await reqProm(vendasStore.index("sessaoId").getAllKeys(IDBKeyRange.only(sessaoId)));
      vendasIds.forEach((id) => vendasStore.delete(id));
      return { logApagados: logIds.length, itensApagados: itensIds.length, vendasApagadas: vendasIds.length };
    });
    avisar();
    return apagados;
  }

  // js/src/util.js
  function agoraISO() {
    return (/* @__PURE__ */ new Date()).toISOString();
  }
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
  function escapar(texto) {
    return String(texto ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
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

  // js/src/exportarSessao.js
  function nomeBaseSessao(sessao) {
    return `SESSAO_${limparParaArquivo(sessao.setor)}_${limparParaArquivo(sessao.operador)}_${carimboArquivo(new Date(sessao.fim || sessao.inicio))}`;
  }
  async function exportarArquivosSessao(sessao) {
    const itens = (await obterItensSessao(sessao.id)).filter((i) => i.qtd !== 0);
    const skus = itens.filter((i) => !String(i.chave).startsWith("DESCONHECIDO:"));
    const desconhecidos = itens.filter((i) => String(i.chave).startsWith("DESCONHECIDO:"));
    const log = await obterLogSessao(sessao.id);
    const base = nomeBaseSessao(sessao);
    const csvSessao = gerarCSV(
      ["sku", "qtd", "setor", "operador", "dispositivo", "inicio", "fim", "sessao_id"],
      skus.map((i) => ({
        sku: i.sku,
        qtd: i.qtd,
        setor: sessao.setor,
        operador: sessao.operador,
        dispositivo: sessao.maquina,
        inicio: sessao.inicio,
        fim: sessao.fim,
        sessao_id: sessao.id
      }))
    );
    const csvLog = gerarCSV(
      ["ts", "sku_ou_desconhecido", "delta", "origem", "setor", "operador", "dispositivo", "sessao_id", "observacao"],
      log.map((r) => ({ ts: r.ts, sku_ou_desconhecido: r.chave || "", delta: r.delta, origem: r.origem, setor: r.setor, operador: r.operador, dispositivo: r.maquina, sessao_id: sessao.id, observacao: r.viaVariacao ? "achado pela variacao do zero a esquerda" : "" }))
    );
    const csvDesconhecidos = gerarCSV(
      ["ean", "qtd"],
      desconhecidos.map((i) => ({ ean: i.ean, qtd: i.qtd }))
    );
    const arquivos = [
      { nome: `${base}_sessao.csv`, conteudo: csvSessao },
      { nome: `${base}_log.csv`, conteudo: csvLog },
      { nome: `${base}_desconhecidos.csv`, conteudo: csvDesconhecidos }
    ];
    const vendas = vendasAtivas(await obterVendasSessao(sessao.id));
    if (vendas.length) {
      arquivos.push({
        nome: `${base}_vendas.csv`,
        conteudo: gerarCSV(
          ["ts", "sku_ou_desconhecido", "qtd", "cupom", "setor", "operador", "dispositivo", "sessao_id"],
          vendas.map((v) => ({ ts: new Date(v.ts).toISOString(), sku_ou_desconhecido: v.chave, qtd: v.qtd, cupom: v.cupom || "", setor: sessao.setor, operador: sessao.operador, dispositivo: sessao.maquina, sessao_id: sessao.id }))
        )
      });
    }
    const zip = criarZip(arquivos);
    baixarArquivoBlob(`${base}.zip`, zip);
  }
  function baixarArquivoBlob(nome, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1e4);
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
    aoAcionar("#btnEntrar", tentarEntrar);
    inputSenha.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && campoConfirmarSenha.classList.contains("hidden")) tentarEntrar();
    });
    inputSenhaConfirmar.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") tentarEntrar();
    });
    iniciar();
  }

  // js/src/finalizarSessao.js
  var PRAZO_POS_MS = 1e4;
  var SEM_RESPOSTA = /* @__PURE__ */ Symbol("sem resposta");
  function comPrazo(promessa, ms = PRAZO_POS_MS) {
    let prazo;
    return Promise.race([promessa, new Promise((r) => {
      prazo = setTimeout(r, ms, SEM_RESPOSTA);
    })]).finally(() => clearTimeout(prazo));
  }
  async function marcarSessaoFinalizada(id) {
    const fim = agoraISO();
    await atualizarSessao(id, { status: "finalizada", fim });
    console.log("finalizar: sessão marcada como finalizada");
    return fim;
  }
  var fecharAtual = null;
  var ouvindo = false;
  function perguntar(html, aoAbrir) {
    if (!ouvindo) {
      ouvindo = true;
      aoAcionar(".modal-final [data-acao]", (el) => {
        if (fecharAtual) fecharAtual(el.getAttribute("data-acao"));
      });
    }
    return abrirModal(`<div class="modal-final">${html}</div>`, {
      onAbrir(overlay, fechar) {
        fecharAtual = fechar;
        if (aoAbrir) aoAbrir(fechar);
      }
    });
  }
  async function finalizarPelaLista(id) {
    try {
      const sessao = await obterSessao(id);
      if (!sessao) {
        toast("Sessão não encontrada.", "erro");
        return false;
      }
      if (sessao.status === "finalizada") {
        toast("Esta sessão já foi finalizada.", "aviso");
        return true;
      }
      const resposta = await perguntar(`
      <h3>Finalizar a contagem de ${escapar(sessao.setor)} — ${escapar(sessao.operador)}?</h3>
      <p>Depois disso ela vira somente leitura.</p>
      <div class="row">
        <button data-acao="nao" class="ghost">Cancelar</button>
        <button data-acao="sim" class="danger">Finalizar</button>
      </div>
    `);
      if (resposta !== "sim") return false;
      sessao.fim = await marcarSessaoFinalizada(id);
      sessao.status = "finalizada";
      const nuvem = window.BipNuvem;
      if (nuvem && nuvem.pronto) await Promise.race([nuvem.pronto, new Promise((r) => setTimeout(r, 3e3))]);
      let texto;
      if (nuvem && nuvem.situacao.aparelho) {
        const enviado = await comPrazo(nuvem.aguardarEnvio(id));
        texto = enviado === true ? "Contagem enviada ao painel do gestor. Não precisa fazer mais nada." : enviado === SEM_RESPOSTA ? "O envio ao gestor ficou pendente: o banco deste computador não respondeu a tempo. A contagem está salva; deixe o app aberto." : "Sem internet agora. A contagem está salva e será enviada sozinha quando a conexão voltar (deixe o app aberto).";
      } else {
        texto = await comPrazo(exportarArquivosSessao(sessao)) === SEM_RESPOSTA ? "Não consegui gerar o arquivo .zip agora. A contagem está salva; baixe depois no Histórico." : "O arquivo .zip desta sessão foi baixado. Envie para o computador do gestor.";
      }
      await perguntar(`
      <div class="aviso-base ok aviso-grande" role="status">Sessão finalizada. ${texto}</div>
      <div class="row"><button data-acao="ok" class="primary">OK</button></div>
    `);
      return true;
    } catch (erro) {
      console.error("finalizar:", erro);
      await perguntar(`
      <div class="aviso-base erro aviso-grande" role="alert">Deu um erro ao finalizar. A contagem está salva neste computador.</div>
      <p class="detalhe-tecnico">Detalhe técnico: ${escapar(erro && erro.message || erro)}</p>
      <div class="row"><button data-acao="ok" class="ghost">Fechar</button></div>
    `);
      return false;
    }
  }

  // js/src/historico.js
  var todasSessoes = [];
  var sessaoSelecionada = null;
  var viewLista = document.getElementById("view-lista");
  var viewDetalhe = document.getElementById("view-detalhe");
  aoAcionar("[data-finalizar]", async (el) => {
    if (await finalizarPelaLista(el.getAttribute("data-finalizar"))) await carregar();
  });
  montarGateSenha({ onLiberado: () => {
    viewLista.classList.remove("hidden");
    carregar();
  } });
  async function carregar() {
    todasSessoes = (await listarSessoes({})).sort((a, b) => new Date(b.inicio) - new Date(a.inicio));
    const setores = [...new Set(todasSessoes.map((s) => s.setor))];
    const operadores = [...new Set(todasSessoes.map((s) => s.operador))];
    document.getElementById("filtroSetor").innerHTML = '<option value="">Todos</option>' + setores.map((s) => `<option>${s}</option>`).join("");
    document.getElementById("filtroOperador").innerHTML = '<option value="">Todos</option>' + operadores.map((o) => `<option>${o}</option>`).join("");
    renderizarLista();
  }
  function renderizarLista() {
    const fSetor = document.getElementById("filtroSetor").value;
    const fOperador = document.getElementById("filtroOperador").value;
    const fStatus = document.getElementById("filtroStatus").value;
    const filtradas = todasSessoes.filter(
      (s) => (!fSetor || s.setor === fSetor) && (!fOperador || s.operador === fOperador) && (!fStatus || s.status === fStatus)
    );
    document.getElementById("tabelaSessoes").innerHTML = filtradas.map((s) => `
    <tr>
      <td><span class="pill ${s.status}">${s.status}</span></td>
      <td>${s.setor}</td><td>${s.operador}</td>
      <td>${formatarDataHora(s.inicio)}</td><td>${formatarDataHora(s.fim)}</td>
      <td>${s.maquina}</td>
      <td><button data-abrir="${s.id}" class="ghost">Abrir</button>${s.status !== "finalizada" ? ` <button data-finalizar="${s.id}" class="primary">Finalizar</button>` : ""}</td>
      <td><button data-excluir="${s.id}" class="danger"><i class="ic ic-lixeira" aria-hidden="true"></i>Excluir</button></td>
    </tr>
  `).join("") || '<tr><td colspan="8" style="color:var(--text-dim)">Nenhuma sessão encontrada.</td></tr>';
    document.querySelectorAll("[data-abrir]").forEach((btn) => {
      btn.addEventListener("click", () => abrirDetalhe(btn.getAttribute("data-abrir")));
    });
    document.querySelectorAll("[data-excluir]").forEach((btn) => {
      btn.addEventListener("click", () => excluirSessaoDaLista(btn.getAttribute("data-excluir")));
    });
  }
  ["filtroSetor", "filtroOperador", "filtroStatus"].forEach((id) => {
    document.getElementById(id).addEventListener("change", renderizarLista);
  });
  async function abrirDetalhe(sessaoId) {
    const sessao = todasSessoes.find((s) => s.id === sessaoId);
    if (!sessao) return;
    sessaoSelecionada = sessao;
    const itens = (await obterItensSessao(sessaoId)).filter((i) => i.qtd !== 0);
    const skus = itens.filter((i) => !String(i.chave).startsWith("DESCONHECIDO:")).sort((a, b) => String(a.sku ?? "").localeCompare(String(b.sku ?? "")));
    const desconhecidos = itens.filter((i) => String(i.chave).startsWith("DESCONHECIDO:"));
    const log = await obterLogSessao(sessaoId);
    const vendasTodas = (await obterVendasSessao(sessaoId)).filter((v) => v.tipo === "venda");
    const valem = new Set(vendasAtivas(await obterVendasSessao(sessaoId)).map((v) => v.id));
    document.getElementById("detalheResumo").innerHTML = `
    <h2>${sessao.setor} — ${sessao.operador}</h2>
    <span class="pill ${sessao.status}">${sessao.status}</span>
    <p style="color:var(--text-dim);margin-top:0.6em">
      Início: ${formatarDataHora(sessao.inicio)} · Fim: ${formatarDataHora(sessao.fim)} · Dispositivo: ${sessao.maquina}<br>
      ID da sessão: <code>${sessao.id}</code>
    </p>
    <p><b>${skus.length}</b> SKUs distintos · <b>${skus.reduce((a, i) => a + i.qtd, 0)}</b> unidades · <b>${desconhecidos.length}</b> desconhecidos</p>
  `;
    document.getElementById("detalheItens").innerHTML = skus.map((i) => `<tr><td>${i.sku}</td><td>${i.descricao || ""}</td><td>${i.qtd}</td></tr>`).join("") || '<tr><td colspan="3" style="color:var(--text-dim)">Nenhum item.</td></tr>';
    document.getElementById("detalheDesconhecidos").innerHTML = desconhecidos.map((i) => `<tr><td>${i.ean}</td><td>${i.qtd}</td></tr>`).join("") || '<tr><td colspan="2" style="color:var(--text-dim)">Nenhum desconhecido.</td></tr>';
    document.getElementById("detalheLog").innerHTML = log.map((r) => `<tr><td>${formatarDataHora(r.ts)}</td><td>${r.chave || "—"}</td><td>${r.delta}</td><td>${r.origem}${r.viaVariacao ? " (variação do zero à esquerda)" : ""}</td></tr>`).join("") || '<tr><td colspan="4" style="color:var(--text-dim)">Sem eventos.</td></tr>';
    document.getElementById("cardDetalheVendas").classList.toggle("hidden", vendasTodas.length === 0);
    document.getElementById("detalheVendas").innerHTML = vendasTodas.map((v) => `<tr><td>${formatarDataHora(new Date(v.ts).toISOString())}</td><td>${escapar(v.operador)}</td><td>${escapar(v.maquina)}</td><td>${escapar(ehDesconhecido(v.chave) ? `Desconhecido: ${codigoDoDesconhecido(v.chave)}` : `${v.sku} ${v.descricao || ""}`)}</td><td>−${v.qtd}</td><td>${escapar(v.cupom || "—")}</td><td>${valem.has(v.id) ? "vale" : "desfeita"}</td></tr>`).join("");
    viewLista.classList.add("hidden");
    viewDetalhe.classList.remove("hidden");
  }
  document.getElementById("btnVoltarLista").addEventListener("click", () => {
    viewDetalhe.classList.add("hidden");
    viewLista.classList.remove("hidden");
  });
  document.getElementById("btnReexportar").addEventListener("click", async () => {
    if (!sessaoSelecionada) return;
    await exportarArquivosSessao(sessaoSelecionada);
    toast("Arquivos reexportados.", "");
  });
  document.getElementById("btnExcluirEsta").addEventListener("click", async () => {
    if (!sessaoSelecionada) return;
    if (!await excluirSessaoDaLista(sessaoSelecionada.id)) return;
    sessaoSelecionada = null;
    viewDetalhe.classList.add("hidden");
    viewLista.classList.remove("hidden");
  });
  var PALAVRA_CONFIRMACAO = "APAGAR";
  async function confirmarExclusaoSessao(sessao) {
    const avisoConsolidacao = '<p style="color:var(--danger)">Arquivos .zip já exportados <b>não são desfeitos</b>.</p><label class="opcao"><input type="checkbox" id="checkTirarNuvem" checked> Tirar também esta contagem do consolidado automático</label>';
    let tirarDaNuvem = true;
    const confirmado = await abrirModal(`
    <h3 style="color:var(--danger)"><i class="ic ic-lixeira" aria-hidden="true"></i>Excluir esta sessão</h3>
    <p style="color:var(--text-dim)">
      <b>${sessao.setor}</b> — ${sessao.operador} (${formatarDataHora(sessao.inicio)}, status: ${sessao.status})
    </p>
    <p style="color:var(--text-dim)">Apaga a contagem e o log desta sessão específica. Nenhuma outra sessão, nem a base de produtos, é afetada.</p>
    ${avisoConsolidacao}
    <p style="color:var(--danger);font-weight:700">Esta ação não pode ser desfeita.</p>
    <div class="field">
      <label>Digite <b>${PALAVRA_CONFIRMACAO}</b> para confirmar</label>
      <input type="text" id="inputConfirmarExclusao" autocomplete="off">
    </div>
    <div class="row" style="margin-top:1em">
      <button data-acao="nao" class="ghost">Cancelar</button>
      <button data-acao="sim" class="danger" disabled>Excluir sessão</button>
    </div>
  `, {
      onAbrir(overlay, fechar) {
        const inputConfirmar = overlay.querySelector("#inputConfirmarExclusao");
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
    return confirmado ? { tirarDaNuvem } : null;
  }
  async function excluirSessaoDaLista(sessaoId) {
    const sessao = todasSessoes.find((s) => s.id === sessaoId);
    if (!sessao) return false;
    const ok = await confirmarExclusaoSessao(sessao);
    if (!ok) return false;
    await excluirSessao(sessaoId, { manterNoConsolidado: !ok.tirarDaNuvem });
    toast("Sessão excluída.", "");
    await carregar();
    return true;
  }
})();
