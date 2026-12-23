// Gerado automaticamente a partir de js/src/index.js — não editar direto. Ver js/src/.
(() => {
  // js/src/leitura.js
  var INVISIVEIS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u2064\uFEFF]/g;
  function chaveTexto(valor) {
    return String(valor ?? "").replace(INVISIVEIS, "").normalize("NFD").replace(/[\u0300-\u036F]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  }
  function limparCodigo(valor) {
    let s = String(valor ?? "").replace(INVISIVEIS, "").replace(/\s+/g, "");
    s = s.replace(/^=(?=")/, "");
    s = s.replace(/["“”]/g, "").replace(/^['’‘`´]+/, "");
    return s.toUpperCase();
  }
  function variacoesDeCodigo(codigo) {
    if (/^0\d{12}$/.test(codigo)) return [codigo.slice(1)];
    if (/^\d{12}$/.test(codigo)) return ["0" + codigo];
    return [];
  }

  // js/src/vendas.js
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
  async function procurarCodigo(t, codigo) {
    const direto = await reqProm(t.objectStore("produtos").get(codigo));
    if (direto) return { ...direto, viaCorrecao: false };
    const correcao = await reqProm(t.objectStore("correcoes").get(codigo));
    if (!correcao) return null;
    const porSku = await reqProm(t.objectStore("produtos").index("sku").getAll(IDBKeyRange.only(correcao.sku)));
    const atual = porSku[0];
    return {
      ean: codigo,
      sku: correcao.sku,
      descricao: atual ? atual.descricao : correcao.descricao,
      custo: atual ? atual.custo : 0,
      venda: atual ? atual.venda : 0,
      codigoRepetido: atual ? atual.codigoRepetido : false,
      viaCorrecao: true
    };
  }
  async function resolverEan(t, bruto) {
    const codigo = limparCodigo(bruto);
    const original = String(bruto).trim();
    const exato = await procurarCodigo(t, codigo) || (original !== codigo ? await procurarCodigo(t, original) : null);
    if (exato) return exato;
    const achados = [];
    for (const variacao of variacoesDeCodigo(codigo)) {
      const r = await procurarCodigo(t, variacao);
      if (r) achados.push(r);
    }
    if (new Set(achados.map((r) => r.sku)).size !== 1 || achados.some((r) => r.eanRepetido)) return null;
    return { ...achados[0], viaVariacao: true };
  }
  async function buscarProdutoPorEanComCorrecao(ean) {
    const db = await abrirDB();
    return tx(db, ["produtos", "correcoes"], "readonly", (t) => resolverEan(t, ean));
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
  async function listarSessoes({ maquina: maquina2 = null, status = null } = {}) {
    const db = await abrirDB();
    return tx(db, ["sessoes"], "readonly", async (t) => {
      const todas = await reqProm(t.objectStore("sessoes").getAll());
      return todas.filter((s) => (maquina2 ? s.maquina === maquina2 : true) && (status ? s.status === status : true));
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
  function escapar(texto) {
    return String(texto ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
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
  var milhar = (n) => Number(n).toLocaleString("pt-BR");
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

  // js/src/versao.js
  var VERSAO = "3.3.3";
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
  function textoVersao() {
    return `Versão ${VERSAO} (${BUILD})`;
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

  // js/src/parearTela.js
  function perguntarSessoesAntigas(sessoes) {
    return abrirModal(`
    <h3>Este computador já tem contagens</h3>
    <p>Marque as que são <b>deste balanço</b>. As desmarcadas ficam guardadas aqui, mas não entram na soma.</p>
    ${sessoes.map((s) => `<label class="opcao"><input type="checkbox" data-id="${escapar(s.id)}" checked>
      <span><b>${escapar(s.setor)}</b> — ${escapar(s.operador)} · ${formatarDataHora(s.inicio)} · ${escapar(s.status)}</span></label>`).join("")}
    <div class="row" style="margin-top:1em">
      <button data-acao="nao" class="ghost">Cancelar</button>
      <button data-acao="sim" class="primary">Continuar</button>
    </div>
  `, {
      onAbrir(overlay, fechar) {
        overlay.querySelector('[data-acao="sim"]').addEventListener("click", () => fechar([...overlay.querySelectorAll("[data-id]")].filter((c) => !c.checked).map((c) => c.dataset.id)));
        overlay.querySelector('[data-acao="nao"]').addEventListener("click", () => fechar(null));
      }
    });
  }
  function perguntarBase() {
    return abrirModal(`
    <h3>Este computador tem a base com preços</h3>
    <p>Computador de loja recebe a lista <b>sem preços</b> do gestor. Só o computador do gestor deve guardar custo e venda.</p>
    <div class="row" style="margin-top:1em">
      <button data-acao="loja" class="primary">É computador da loja (tirar os preços daqui)</button>
      <button data-acao="gestor" class="ghost">É o computador do gestor (manter)</button>
    </div>
  `, {
      onAbrir(overlay, fechar) {
        overlay.querySelector('[data-acao="loja"]').addEventListener("click", () => fechar("loja"));
        overlay.querySelector('[data-acao="gestor"]').addEventListener("click", () => fechar("gestor"));
      }
    });
  }
  async function ligarComputador(codigo, { ehGestor = false } = {}) {
    const nuvem2 = window.BipNuvem;
    const antigas = await nuvem2.sessoesSemBalanco();
    let deixarDeFora = [];
    if (antigas.length) {
      deixarDeFora = await perguntarSessoesAntigas(antigas);
      if (!deixarDeFora) return false;
    }
    let manterBase = ehGestor;
    if (!ehGestor && (await obterTodosProdutos()).some((p) => p.custo > 0)) {
      const escolha = await perguntarBase();
      if (!escolha) return false;
      manterBase = escolha === "gestor";
    }
    try {
      await nuvem2.parear(codigo, { deixarDeFora, manterBase });
      toast("Computador ligado ao balanço.", "");
      return true;
    } catch (e) {
      toast(e.message, "erro");
      return false;
    }
  }

  // js/src/gerenteHash.js
  var PREFIXO_SENHA = "bipabip-gerente-v1:";
  async function hashDaSenha(senha) {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(PREFIXO_SENHA + String(senha)));
    return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  // js/src/corrigirGerente.js
  var CHAVE = "bipabip_gerente_liberado";
  var MINUTOS_LIBERADO = 30;
  function liberacao() {
    try {
      const x = JSON.parse(sessionStorage.getItem(CHAVE) || "null");
      if (x && x.ate > Date.now()) return x;
    } catch (_) {
    }
    return null;
  }
  var liberar = (hash, nome) => sessionStorage.setItem(CHAVE, JSON.stringify({ hash, nome, ate: Date.now() + MINUTOS_LIBERADO * 6e4 }));
  function sairDoAcessoGerente() {
    sessionStorage.removeItem(CHAVE);
  }
  var botaoSair = () => liberacao() ? '<button data-acao="sair" class="ghost" style="margin-top:0.6em;width:100%">Sair do acesso da gerente</button>' : "";
  function ligarSair(overlay, fechar) {
    const b = overlay.querySelector('[data-acao="sair"]');
    if (b) b.addEventListener("click", () => {
      sairDoAcessoGerente();
      fechar(null);
    });
  }
  var aviso = (titulo, html, tipo = "atencao") => abrirModal(`
  <h3>${titulo}</h3>
  <div class="aviso-base ${tipo}">${html}</div>
  <div class="row"><button data-acao="ok" class="primary">Fechar</button></div>
`, { onAbrir(o, fechar) {
    const b = o.querySelector('[data-acao="ok"]');
    b.addEventListener("click", () => fechar(true));
    b.focus();
  } });
  async function etapaSenha(nuvem2) {
    const nomeSalvo = await getConfig("nomeGerente", "");
    return abrirModal(`
    <h3>Gerente: corrigir código</h3>
    <p>Digite a senha da gerente.</p>
    <div class="field"><label for="gSenha">Senha da gerente</label><input type="password" id="gSenha" autocomplete="off"></div>
    ${nomeSalvo ? "" : '<div class="field"><label for="gNome">Seu nome (aparece no Painel do dono)</label><input type="text" id="gNome" autocomplete="off"></div>'}
    <div id="gErro" style="color:var(--danger);font-weight:700"></div>
    <div class="row"><button data-acao="nao" class="ghost">Cancelar</button><button data-acao="sim" class="primary">Entrar</button></div>
  `, {
      onAbrir(overlay, fechar) {
        const q = (s) => overlay.querySelector(s);
        const entrar = async () => {
          const senha = q("#gSenha").value;
          const nome = (nomeSalvo || (q("#gNome") ? q("#gNome").value : "")).trim();
          if (!senha) {
            q("#gErro").textContent = "Digite a senha.";
            return;
          }
          if (!nome) {
            q("#gErro").textContent = "Digite o seu nome.";
            return;
          }
          q('[data-acao="sim"]').disabled = true;
          q("#gErro").textContent = "Conferindo…";
          try {
            const hash = await hashDaSenha(senha);
            if (!await nuvem2.provarSenhaGerente(hash)) {
              q("#gErro").textContent = "A senha não confere. Tente de novo.";
              q('[data-acao="sim"]').disabled = false;
              return;
            }
            if (!nomeSalvo) await setConfig("nomeGerente", nome);
            liberar(hash, nome);
            fechar(true);
          } catch (e) {
            q("#gErro").textContent = /resposta|internet|conex/i.test(e.message) ? "Sem internet agora. Tente de novo em instantes." : e.message;
            q('[data-acao="sim"]').disabled = false;
          }
        };
        q('[data-acao="sim"]').addEventListener("click", entrar);
        q('[data-acao="nao"]').addEventListener("click", () => fechar(null));
        q("#gSenha").addEventListener("keydown", (ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            entrar();
          }
        });
        q("#gSenha").focus();
      }
    });
  }
  var etapaCodigo = () => abrirModal(`
  <h3>Qual é o código de barras?</h3>
  <p>Bipe o produto aqui ou digite o código.</p>
  <div class="field"><label for="gCodigo">Código de barras</label><input type="text" id="gCodigo" inputmode="numeric" autocomplete="off" class="leitura-input"></div>
  <div class="row"><button data-acao="nao" class="ghost">Cancelar</button><button data-acao="sim" class="primary">Continuar</button></div>
  ${botaoSair()}
`, {
    onAbrir(overlay, fechar) {
      const campo = overlay.querySelector("#gCodigo");
      const ir = () => {
        const c = limparCodigo(campo.value);
        if (c) fechar(c);
      };
      overlay.querySelector('[data-acao="sim"]').addEventListener("click", ir);
      overlay.querySelector('[data-acao="nao"]').addEventListener("click", () => fechar(null));
      campo.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          ir();
        }
      });
      ligarSair(overlay, fechar);
      campo.focus();
    }
  });
  function etapaProduto(codigo, porSku) {
    return abrirModal(`
    <h3>Qual é o produto do código ${escapar(codigo)}?</h3>
    <div class="field"><label for="gBusca">Procurar por nome ou SKU</label><input type="text" id="gBusca" autocomplete="off"></div>
    <div id="gResultados" class="lista-escolha"></div>
    <div class="row"><button data-acao="nao" class="ghost">Voltar</button></div>
    ${botaoSair()}
  `, {
      onAbrir(overlay, fechar) {
        const campo = overlay.querySelector("#gBusca");
        const alvo = overlay.querySelector("#gResultados");
        const desenhar = () => {
          const termo = chaveTexto(campo.value);
          const achados = termo ? porSku.filter((p) => chaveTexto(p.sku).includes(termo) || chaveTexto(p.descricao).includes(termo)).slice(0, 30) : [];
          alvo.innerHTML = achados.length ? achados.map((p) => `<button class="escolha-produto" data-sku="${escapar(p.sku)}"><b>${escapar(p.descricao || "(sem nome)")}</b><small>SKU ${escapar(p.sku)}</small></button>`).join("") : `<p class="nota">${termo ? "Nenhum produto encontrado." : "Digite parte do nome ou o SKU."}</p>`;
        };
        campo.addEventListener("input", desenhar);
        alvo.addEventListener("click", (ev) => {
          const b = ev.target.closest("[data-sku]");
          if (b) fechar(porSku.find((p) => p.sku === b.dataset.sku));
        });
        overlay.querySelector('[data-acao="nao"]').addEventListener("click", () => fechar(null));
        ligarSair(overlay, fechar);
        desenhar();
        campo.focus();
      }
    });
  }
  var etapaConfirmar = (codigo, produto, jaTem) => abrirModal(`
  <h3>Ligar o código ${escapar(codigo)} a ${escapar(produto.descricao || "(sem nome)")} (SKU ${escapar(produto.sku)})?</h3>
  ${jaTem ? `<div class="aviso-base atencao">Este código já está ligado a <b>${escapar(jaTem.descricao || jaTem.sku)}</b> (SKU ${escapar(jaTem.sku)}). Se continuar, passa a valer o novo.</div>` : ""}
  <div class="row"><button data-acao="nao" class="ghost">Voltar</button><button data-acao="sim" class="primary">Ligar</button></div>
`, {
    onAbrir(overlay, fechar) {
      overlay.querySelector('[data-acao="sim"]').addEventListener("click", () => fechar(true));
      overlay.querySelector('[data-acao="nao"]').addEventListener("click", () => fechar(false));
      overlay.querySelector('[data-acao="sim"]').focus();
    }
  });
  async function corrigirCodigoGerente({ codigo = "" } = {}) {
    const nuvem2 = window.BipNuvem;
    if (!nuvem2 || !nuvem2.configurada || !nuvem2.situacao.aparelho) {
      await aviso("Gerente: corrigir código", "Este computador ainda não está ligado à loja. Ligue na tela inicial (código ou link do dono) e tente de novo.");
      return null;
    }
    let status;
    try {
      status = await nuvem2.statusGerente();
    } catch (_) {
      await aviso("Gerente: corrigir código", "Sem internet agora. A correção precisa de internet. Continue bipando: o código fica guardado e dá para corrigir depois.");
      return null;
    }
    if (status === "nao-liberada") {
      await aviso("Gerente: corrigir código", "<b>Correção pela nuvem ainda não liberada: peça ao dono.</b><br>Pode continuar bipando normalmente.");
      return null;
    }
    if (status === "desligado") {
      await aviso("Gerente: corrigir código", "<b>O acesso da gerente está desligado.</b> Peça ao dono para criar a senha no Painel.<br>Pode continuar bipando normalmente.");
      return null;
    }
    if (!liberacao() && !await etapaSenha(nuvem2)) return null;
    let ean = limparCodigo(codigo);
    const produtos = await obterTodosProdutos();
    const porSku = [...new Map(produtos.map((p) => [p.sku, p])).values()];
    for (; ; ) {
      if (!liberacao()) return null;
      if (!ean) {
        ean = await etapaCodigo();
        if (!ean) return null;
      }
      if (!/^[A-Za-z0-9._-]{1,40}$/.test(ean)) {
        await aviso("Código não aceito", `O código <b>${escapar(ean)}</b> tem letras ou símbolos que a correção não aceita (só números, letras, ponto, traço e sublinhado, até 40). Confira se leu direito.`, "erro");
        if (codigo) return null;
        ean = "";
        continue;
      }
      const produto = await etapaProduto(ean, porSku);
      if (!produto) {
        if (codigo) return null;
        ean = "";
        if (!liberacao()) return null;
        continue;
      }
      const jaTem = await buscarProdutoPorEanComCorrecao(ean).catch(() => null);
      const ok = await etapaConfirmar(ean, produto, jaTem && jaTem.sku !== produto.sku ? jaTem : null);
      if (!ok) continue;
      const { hash, nome } = liberacao();
      try {
        const r = await nuvem2.gravarCorrecaoGerente({ hash, ean, sku: produto.sku, descricao: produto.descricao, operador: nome });
        liberar(hash, nome);
        await abrirModal(`
        <div class="aviso-base ok aviso-grande" role="status"><b>Pronto. Este código agora é ${escapar(produto.descricao || produto.sku)}.</b><br>Os bips anteriores já contam certo no Painel.</div>
        ${r.enviado ? "" : '<div class="aviso-base atencao">Sem internet agora: a correção vale neste computador e vai para os outros quando a conexão voltar.</div>'}
        <div class="row"><button data-acao="ok" class="primary">Continuar contando</button></div>
      `, { onAbrir(o, fechar) {
          const b = o.querySelector('[data-acao="ok"]');
          b.addEventListener("click", () => fechar(true));
          b.focus();
        } });
        return { ean, sku: produto.sku, descricao: produto.descricao };
      } catch (e) {
        if (e.senhaMudou) sairDoAcessoGerente();
        await aviso("Não deu para gravar", escapar(e.message || "Tente de novo em instantes."), "erro");
        return null;
      }
    }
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
      const nuvem2 = window.BipNuvem;
      if (nuvem2 && nuvem2.pronto) await Promise.race([nuvem2.pronto, new Promise((r) => setTimeout(r, 3e3))]);
      let texto;
      if (nuvem2 && nuvem2.situacao.aparelho) {
        const enviado = await comPrazo(nuvem2.aguardarEnvio(id));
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

  // js/src/index.js
  var maquina = nomeDispositivoPadrao();
  document.getElementById("infoDispositivo").textContent = `Dispositivo: ${maquina}`;
  document.getElementById("infoVersao").textContent = textoVersao();
  var nuvem = window.BipNuvem;
  var codigoDoLink = new URLSearchParams(location.hash.slice(1)).get("parear");
  if (codigoDoLink) history.replaceState(null, "", location.pathname + location.search);
  function desenharNuvem() {
    const cartao = document.getElementById("cardNuvem");
    if (!nuvem || !nuvem.configurada) {
      cartao.classList.add("hidden");
      return;
    }
    cartao.classList.remove("hidden");
    const { aparelho, balanco, erro } = nuvem.situacao;
    document.getElementById("nuvemLigado").classList.toggle("hidden", !aparelho);
    document.getElementById("nuvemDesligado").classList.toggle("hidden", !!aparelho);
    if (aparelho) {
      document.getElementById("nuvemTexto").innerHTML = `<i class="ic ic-ok" aria-hidden="true"></i> Computador ligado${balanco ? ` ao <b>${escapar(balanco.nome)}</b>` : ""}. As contagens vão sozinhas para o gestor.`;
    } else {
      document.getElementById("nuvemErro").textContent = erro || "";
    }
  }
  document.getElementById("btnParear").addEventListener("click", async (ev) => {
    ev.target.disabled = true;
    await ligarComputador(document.getElementById("inputCodigo").value);
    ev.target.disabled = false;
    desenharNuvem();
  });
  document.getElementById("inputCodigo").addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") document.getElementById("btnParear").click();
  });
  window.addEventListener("bip:nuvem", desenharNuvem);
  window.addEventListener("bip:base", () => renderizarStatusBase([document.getElementById("statusBase")]));
  if (nuvem) {
    nuvem.pronto.then(async () => {
      desenharNuvem();
      if (codigoDoLink && !nuvem.situacao.aparelho) {
        document.getElementById("inputCodigo").value = codigoDoLink;
        await ligarComputador(codigoDoLink);
        desenharNuvem();
      }
    });
  }
  aoAcionar("[data-finalizar]", async (el) => {
    if (await finalizarPelaLista(el.getAttribute("data-finalizar"))) await desenharSessoesAbertas();
  });
  document.getElementById("btnCorrigirGerente").addEventListener("click", (ev) => {
    ev.preventDefault();
    corrigirCodigoGerente();
  });
  (async () => {
    const ultimoBackup = await getConfig("ultimoBackupEm", null);
    const umDiaMs = 24 * 60 * 60 * 1e3;
    if (!ultimoBackup || Date.now() - new Date(ultimoBackup).getTime() > umDiaMs) {
      document.getElementById("cardLembreteBackup").classList.remove("hidden");
    }
    await renderizarStatusBase([document.getElementById("statusBase")]);
    await desenharSessoesAbertas();
  })();
  async function desenharSessoesAbertas() {
    const abertas = await listarSessoes({ maquina, status: "aberta" });
    const pausadas = await listarSessoes({ maquina, status: "pausada" });
    const emAndamento = [...abertas, ...pausadas];
    const div = document.getElementById("statusSessoesAbertas");
    if (emAndamento.length === 0) {
      div.innerHTML = "";
      return;
    }
    div.innerHTML = '<p style="margin-top:0.8em">Sessões em andamento neste dispositivo:</p>' + emAndamento.map((s) => `<div class="sessao-aberta"><span><b>${escapar(s.setor)}</b> — ${escapar(s.operador)} (iniciada em ${formatarDataHora(s.inicio)})</span>
      <span class="sessao-botoes"><a href="coleta.html?sessao=${escapar(s.id)}" class="btn ghost">Continuar</a><button data-finalizar="${escapar(s.id)}" class="danger">Finalizar</button></span></div>`).join("");
  }
})();
