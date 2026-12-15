// Gerado automaticamente a partir de js/src/config.js — não editar direto. Ver js/src/.
(() => {
  // js/src/versao.js
  var BUILD = "cb12797";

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
  function parseNumeroBR(valor) {
    if (valor === null || valor === void 0) return 0;
    let s = String(valor).trim();
    if (s === "") return 0;
    s = s.replace(/[^\d,.-]/g, "");
    if (s.includes(",") && s.includes(".")) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else if (s.includes(",")) {
      s = s.replace(",", ".");
    }
    const n = parseFloat(s);
    return Number.isFinite(n) ? n : 0;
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
  async function importarProdutos(lista) {
    const db = await abrirDB();
    return tx(db, ["produtos"], "readwrite", async (t) => {
      const store = t.objectStore("produtos");
      await reqProm(store.clear());
      for (const p of lista) {
        store.put({
          ean: String(p.ean).trim(),
          sku: String(p.sku).trim(),
          descricao: p.descricao ? String(p.descricao).trim() : "",
          custo: parseNumeroBR(p.custo),
          venda: parseNumeroBR(p.venda),
          estoque: parseNumeroBR(p.estoque),
          grupoLinha: p.grupoLinha ? String(p.grupoLinha).trim() : "",
          subGrupo: p.subGrupo ? String(p.subGrupo).trim() : ""
        });
      }
      return lista.length;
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
    const nomes = ["produtos", "correcoes", "sessoes", "log", "itens", "config"];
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

  // js/src/csv.js
  function parseCSV(texto) {
    if (texto.charCodeAt(0) === 65279) texto = texto.slice(1);
    const linhas = [];
    let linhaAtual = [];
    let campoAtual = "";
    let dentroAspas = false;
    let i = 0;
    const n = texto.length;
    function fimCampo() {
      linhaAtual.push(campoAtual);
      campoAtual = "";
    }
    function fimLinha() {
      fimCampo();
      linhas.push(linhaAtual);
      linhaAtual = [];
    }
    while (i < n) {
      const c = texto[i];
      if (dentroAspas) {
        if (c === '"') {
          if (texto[i + 1] === '"') {
            campoAtual += '"';
            i += 2;
            continue;
          }
          dentroAspas = false;
          i++;
          continue;
        }
        campoAtual += c;
        i++;
        continue;
      }
      if (c === '"') {
        dentroAspas = true;
        i++;
        continue;
      }
      if (c === ",") {
        fimCampo();
        i++;
        continue;
      }
      if (c === "\r") {
        i++;
        continue;
      }
      if (c === "\n") {
        fimLinha();
        i++;
        continue;
      }
      campoAtual += c;
      i++;
    }
    if (campoAtual.length > 0 || linhaAtual.length > 0) fimLinha();
    const linhasNaoVazias = linhas.filter((l) => !(l.length === 1 && l[0] === ""));
    if (linhasNaoVazias.length === 0) return [];
    const cabecalho = linhasNaoVazias[0].map((h) => h.trim());
    const registros = [];
    for (let li = 1; li < linhasNaoVazias.length; li++) {
      const l = linhasNaoVazias[li];
      const obj = {};
      cabecalho.forEach((h, idx) => {
        obj[h] = l[idx] !== void 0 ? l[idx] : "";
      });
      registros.push(obj);
    }
    return registros;
  }
  function lerArquivoComoTexto(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file, "utf-8");
    });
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
  function confirmar(mensagem) {
    return new Promise((resolve) => {
      abrirModal(`
      <h3>${mensagem}</h3>
      <div class="row" style="margin-top:1em">
        <button data-acao="nao" class="ghost">Cancelar</button>
        <button data-acao="sim" class="danger">Confirmar</button>
      </div>
    `, {
        onAbrir(overlay, fechar) {
          overlay.querySelector('[data-acao="sim"]').addEventListener("click", () => fechar(true));
          overlay.querySelector('[data-acao="nao"]').addEventListener("click", () => fechar(false));
        }
      }).then(resolve);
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

  // js/src/baseProdutos.js
  var COLUNAS_ONEPET = ["Cód", "Código de barras", "Nome", "Preço Tabela", "Custo", "Estoque", "Status"];
  function detectarFormatoBase(linhas) {
    if (!linhas || linhas.length === 0) return "desconhecido";
    const colunas = Object.keys(linhas[0]);
    if (COLUNAS_ONEPET.every((c) => colunas.includes(c))) return "onepet";
    if (["ean", "sku"].every((c) => colunas.includes(c))) return "simples";
    return "desconhecido";
  }
  function montarBase(registros) {
    const porSku = /* @__PURE__ */ new Map();
    registros.forEach((r) => {
      const atual = porSku.get(r.sku);
      if (atual) atual.eans.push(...r.eans);
      else porSku.set(r.sku, { ...r, eans: [...r.eans] });
    });
    const donoDoEan = /* @__PURE__ */ new Map();
    const repetidos = /* @__PURE__ */ new Set();
    porSku.forEach((r, sku) => r.eans.forEach((ean) => {
      if (donoDoEan.has(ean) && donoDoEan.get(ean) !== sku) repetidos.add(ean);
      donoDoEan.set(ean, sku);
    }));
    const produtos = [];
    const skusComEan = /* @__PURE__ */ new Set();
    donoDoEan.forEach((sku, ean) => {
      const { eans, ...dados } = porSku.get(sku);
      produtos.push({ ean, ...dados });
      skusComEan.add(sku);
    });
    let semCodigo = 0;
    porSku.forEach((r, sku) => {
      if (skusComEan.has(sku)) return;
      semCodigo++;
      const { eans, ...dados } = r;
      produtos.push({ ean: `SEM-EAN:${sku}`, ...dados });
    });
    const lista = [...porSku.values()];
    const semCusto = lista.filter((r) => !(r.custo > 0)).length;
    const semVenda = lista.filter((r) => !(r.venda > 0)).length;
    return {
      produtos,
      resumo: {
        totalSkus: porSku.size,
        comCusto: porSku.size - semCusto,
        comVenda: porSku.size - semVenda,
        semCusto,
        semVenda,
        totalEans: donoDoEan.size,
        eansAlternativos: donoDoEan.size - skusComEan.size,
        semCodigo,
        eansRepetidos: [...repetidos]
      }
    };
  }
  function normalizarOnepet(linhas) {
    const registros = [];
    let ignoradosInativos = 0;
    let ignoradosSemSku = 0;
    for (const l of linhas) {
      const status = (l["Status"] || "").trim();
      if (status && status.toLowerCase() !== "ativo") {
        ignoradosInativos++;
        continue;
      }
      const sku = String(l["Cód"] || "").trim();
      if (!sku) {
        ignoradosSemSku++;
        continue;
      }
      registros.push({
        sku,
        descricao: (l["Nome"] || "").trim(),
        custo: parseNumeroBR(l["Custo"]),
        venda: parseNumeroBR(l["Preço Tabela"]),
        estoque: parseNumeroBR(l["Estoque"]),
        grupoLinha: (l["Grupo linha"] || "").trim(),
        subGrupo: (l["Sub grupo"] || "").trim(),
        eans: [l["Código de barras"], l["Código de barras 2"], l["Código de barras 3"], l["Código de barras 4"]].map((e) => (e || "").trim()).filter(Boolean)
      });
    }
    return { ...montarBase(registros), ignoradosInativos, ignoradosSemSku };
  }
  function normalizarSimples(linhas) {
    const registros = [];
    let ignoradosSemSku = 0;
    for (const l of linhas) {
      if (!l.ean || !l.sku) {
        ignoradosSemSku++;
        continue;
      }
      registros.push({
        sku: String(l.sku).trim(),
        descricao: l.descricao || "",
        custo: parseNumeroBR(l.custo),
        venda: parseNumeroBR(l.venda),
        estoque: 0,
        grupoLinha: "",
        subGrupo: "",
        eans: [String(l.ean).trim()]
      });
    }
    return { ...montarBase(registros), ignoradosInativos: 0, ignoradosSemSku };
  }
  function normalizarBaseProdutos(linhas) {
    const formato = detectarFormatoBase(linhas);
    const totalLinhasOriginais = linhas.length;
    if (formato === "onepet") return { formato, totalLinhasOriginais, ...normalizarOnepet(linhas) };
    if (formato === "simples") return { formato, totalLinhasOriginais, ...normalizarSimples(linhas) };
    return { formato: "desconhecido", totalLinhasOriginais, produtos: [], resumo: null, ignoradosInativos: 0, ignoradosSemSku: 0 };
  }

  // js/src/statusBase.js
  var DIAS_BASE_ANTIGA = 7;
  async function obterStatusBase() {
    const total = await contarProdutos();
    if (total === 0) return { tipo: "sem-base", produtos: 0, em: null };
    const info = await getConfig("baseImportInfo", null);
    if (!info) {
      const produtos = new Set((await obterTodosProdutos()).map((p) => p.sku)).size;
      return { tipo: "sem-data", produtos, em: null };
    }
    const dias = (Date.now() - new Date(info.em).getTime()) / 864e5;
    return { tipo: dias > DIAS_BASE_ANTIGA ? "antiga" : "ok", produtos: info.totalSkus, em: info.em, dias: Math.floor(dias) };
  }
  var milhar = (n) => Number(n).toLocaleString("pt-BR");
  var dataCurta = (iso) => formatarDataHora(iso).slice(0, 16);
  function htmlStatusBase(status, { somenteProblemas = false } = {}) {
    if (status.tipo === "sem-base") {
      return '<div class="aviso-base erro">⚠ BASE NÃO IMPORTADA — tudo vai cair como desconhecido.<small>Peça ao gerente para importar a base em Configurações.</small></div>';
    }
    if (status.tipo === "antiga") {
      return `<div class="aviso-base atencao">Base importada em ${dataCurta(status.em)} — ${milhar(status.produtos)} produtos.<small>Ela tem ${status.dias} dias. Vale a pena reimportar do Onepet.</small></div>`;
    }
    if (status.tipo === "sem-data") {
      return `<div class="aviso-base atencao">Base com ${milhar(status.produtos)} produtos, sem data de importação registrada.<small>Reimporte do Onepet em Configurações para registrar a data.</small></div>`;
    }
    if (somenteProblemas) return "";
    return `<div class="aviso-base ok">✓ Base importada em ${dataCurta(status.em)} — ${milhar(status.produtos)} produtos.</div>`;
  }
  async function renderizarStatusBase(elementos, opcoes) {
    const html = htmlStatusBase(await obterStatusBase(), opcoes);
    elementos.filter(Boolean).forEach((el) => {
      el.innerHTML = html;
    });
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
    btnEntrar.addEventListener("click", tentarEntrar);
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
  async function renderizarBase() {
    await renderizarStatusBase([document.getElementById("statusBaseAtual")]);
    const info = await getConfig("baseImportInfo", null);
    const el = document.getElementById("resumoImportacao");
    el.classList.toggle("hidden", !info || await contarProdutos() === 0);
    if (!info) return;
    const n = (v) => Number(v || 0).toLocaleString("pt-BR");
    const linhas = [
      ["Total de SKUs", info.totalSkus],
      ["Com custo", info.comCusto],
      ["Com preço de venda", info.comVenda],
      ["Sem custo", info.semCusto],
      ["Sem preço de venda", info.semVenda],
      ["Inativos ignorados", info.inativosIgnorados],
      ["Códigos de barras (total)", info.totalEans],
      ["Códigos alternativos (EAN 2 a 4)", info.eansAlternativos]
    ];
    if (info.semSkuIgnorados) linhas.push(["Linhas sem código interno ou EAN (ignoradas)", info.semSkuIgnorados]);
    if (info.semCodigo) linhas.push(["Produtos sem código de barras que bipe", info.semCodigo]);
    let html = `<h3>Resumo da última importação</h3><p style="color:var(--text-dim)">${formatarDataHora(info.em)} — ${info.arquivo}</p><table class="tabela-resumo"><tbody>` + linhas.map(([r, v]) => `<tr><td>${r}</td><td><b>${n(v)}</b></td></tr>`).join("") + "</tbody></table>";
    if (info.eansRepetidos && info.eansRepetidos.length) {
      html += `<p style="color:var(--warn);margin-top:0.8em">${info.eansRepetidos.length} código(s) de barras aparecem em mais de um produto no Onepet: ${info.eansRepetidos.join(", ")}. Vale a pena conferir o cadastro.</p>`;
    }
    el.innerHTML = html;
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
  document.getElementById("inputBaseProdutos").addEventListener("change", async (ev) => {
    const file = ev.target.files[0];
    if (!file) return;
    const texto = await lerArquivoComoTexto(file);
    const linhas = parseCSV(texto);
    if (linhas.length === 0) {
      toast("Arquivo vazio.", "erro");
      ev.target.value = "";
      return;
    }
    const resultado = normalizarBaseProdutos(linhas);
    if (resultado.formato === "desconhecido") {
      toast("Não reconheci as colunas do arquivo. Esperado o export nativo do Onepet, ou o formato simples ean,sku,descricao,custo,venda.", "erro");
      ev.target.value = "";
      return;
    }
    const skusDistintos = resultado.resumo.totalSkus;
    const nomeFormato = resultado.formato === "onepet" ? "Onepet (nativo)" : "simples (ean,sku,descricao,custo,venda)";
    let msg = `Formato detectado: ${nomeFormato}. Importar ${skusDistintos} produtos (${resultado.resumo.totalEans} códigos de barras, incluindo alternativos)? Isso substitui totalmente a base atual. As contagens já feitas não são apagadas.`;
    if (resultado.ignoradosInativos > 0) msg += ` ${resultado.ignoradosInativos} linha(s) com status diferente de "Ativo" foram ignoradas.`;
    if (resultado.ignoradosSemSku > 0) msg += ` ${resultado.ignoradosSemSku} linha(s) sem SKU/EAN foram ignoradas.`;
    const ok = await confirmar(msg);
    if (!ok) {
      ev.target.value = "";
      return;
    }
    await importarProdutos(resultado.produtos);
    await setConfig("baseImportInfo", {
      ...resultado.resumo,
      em: (/* @__PURE__ */ new Date()).toISOString(),
      arquivo: file.name,
      formato: resultado.formato,
      inativosIgnorados: resultado.ignoradosInativos,
      semSkuIgnorados: resultado.ignoradosSemSku
    });
    toast(`${skusDistintos} produtos importados (${resultado.resumo.totalEans} códigos de barras).`, "");
    await renderizarBase();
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
    div.innerHTML = custom.length ? custom.map((s, idx) => `<span class="pill finalizada" style="margin:0.2em">${s} <button data-remover="${idx}" class="ghost" style="padding:0 0.4em;font-size:0.7rem">✕</button></span>`).join("") : '<span style="color:var(--text-dim)">Nenhum setor adicional (usando os padrões: Depósito, Loja, Banho e Tosa, Outros).</span>';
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
})();
