// Gerado automaticamente a partir de js/src/index.js — não editar direto. Ver js/src/.
(() => {
  // js/src/db.js
  var DB_NAME = "bipabip_db";
  var DB_VERSION = 3;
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
        if (!db.objectStoreNames.contains("vendas")) {
          const s = db.createObjectStore("vendas", { keyPath: "id", autoIncrement: true });
          s.createIndex("sessaoId", "sessaoId", { unique: false });
          s.createIndex("chave", "chave", { unique: false });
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
  async function listarSessoes({ maquina: maquina2 = null, status = null } = {}) {
    const db = await abrirDB();
    return tx(db, ["sessoes"], "readonly", async (t) => {
      const todas = await reqProm(t.objectStore("sessoes").getAll());
      return todas.filter((s) => (maquina2 ? s.maquina === maquina2 : true) && (status ? s.status === status : true));
    });
  }

  // js/src/util.js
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
  var VERSAO = "3.2.0";
  var BUILD = "cb2ed77";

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
  (async () => {
    const ultimoBackup = await getConfig("ultimoBackupEm", null);
    const umDiaMs = 24 * 60 * 60 * 1e3;
    if (!ultimoBackup || Date.now() - new Date(ultimoBackup).getTime() > umDiaMs) {
      document.getElementById("cardLembreteBackup").classList.remove("hidden");
    }
    await renderizarStatusBase([document.getElementById("statusBase")]);
    const abertas = await listarSessoes({ maquina, status: "aberta" });
    const pausadas = await listarSessoes({ maquina, status: "pausada" });
    const emAndamento = [...abertas, ...pausadas];
    const div = document.getElementById("statusSessoesAbertas");
    if (emAndamento.length > 0) {
      div.innerHTML = '<p style="margin-top:0.8em">Sessões em andamento neste dispositivo:</p>' + emAndamento.map((s) => `<div>• <b>${s.setor}</b> — ${s.operador} (iniciada em ${formatarDataHora(s.inicio)}) <a href="coleta.html?sessao=${s.id}">continuar</a></div>`).join("");
    }
  })();
})();
