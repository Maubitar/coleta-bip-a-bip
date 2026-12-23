// Gerado automaticamente a partir de js/src/corrigir.js — não editar direto. Ver js/src/.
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
  async function obterTodosProdutos() {
    const db = await abrirDB();
    return tx(db, ["produtos"], "readonly", async (t) => {
      return await reqProm(t.objectStore("produtos").getAll());
    });
  }
  async function salvarCorrecaoEan({ ean, sku, descricao, operador }) {
    const db = await abrirDB();
    const salvo = await tx(db, ["correcoes"], "readwrite", async (t) => {
      const registro2 = {
        ean: limparCodigo(ean),
        sku: String(sku).trim(),
        descricao: descricao || "",
        data_correcao: (/* @__PURE__ */ new Date()).toISOString(),
        operador: operador || ""
      };
      t.objectStore("correcoes").put(registro2);
      return registro2;
    });
    avisar("bip:base-importada");
    return salvo;
  }
  async function listarCorrecoes() {
    const db = await abrirDB();
    return tx(db, ["correcoes"], "readonly", async (t) => {
      const todas = await reqProm(t.objectStore("correcoes").getAll());
      return todas.sort((a, b) => new Date(b.data_correcao) - new Date(a.data_correcao));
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

  // js/src/corrigir.js
  var CHAVE_OPERADOR_LS = "bipabip_operador_correcao";
  var todosProdutos = [];
  var eanEmCorrecao = null;
  montarGateSenha({
    onLiberado: () => {
      document.getElementById("view-corrigir").classList.remove("hidden");
      inicializar();
    }
  });
  async function inicializar() {
    const inputOperador = document.getElementById("inputOperadorCorrecao");
    try {
      inputOperador.value = localStorage.getItem(CHAVE_OPERADOR_LS) || "";
    } catch (e) {
    }
    inputOperador.addEventListener("change", () => {
      try {
        localStorage.setItem(CHAVE_OPERADOR_LS, inputOperador.value.trim());
      } catch (e) {
      }
    });
    todosProdutos = await obterTodosProdutos();
    await renderizarCorrecoes();
  }
  var inputEan = document.getElementById("inputEanCorrigir");
  var resultadoBusca = document.getElementById("resultadoBusca");
  var cardBusca = document.getElementById("cardBuscaProduto");
  var inputBuscaProduto = document.getElementById("inputBuscaProduto");
  inputEan.addEventListener("keydown", async (ev) => {
    if (ev.key !== "Enter") return;
    ev.preventDefault();
    const ean = limparCodigo(inputEan.value);
    if (!ean) return;
    await consultarEan(ean);
  });
  async function consultarEan(ean) {
    eanEmCorrecao = ean;
    const produto = await buscarProdutoPorEanComCorrecao(ean);
    if (produto) {
      const origem = produto.viaCorrecao ? "via correção já cadastrada" : "na base original";
      resultadoBusca.innerHTML = `
      <div class="card" style="border-color:var(--ok)">
        <i class="ic ic-ok" aria-hidden="true"></i> EAN <b>${escapar(ean)}</b> já resolve para <b>SKU ${escapar(produto.sku)}</b> — ${escapar(produto.descricao || "(sem descrição)")} (${origem}).
        <div style="margin-top:0.6em"><button id="btnCorrigirMesmoAssim" class="ghost">Não é esse o produto certo? Corrigir manualmente</button></div>
      </div>`;
      document.getElementById("btnCorrigirMesmoAssim").addEventListener("click", () => abrirBusca());
      cardBusca.classList.add("hidden");
    } else {
      resultadoBusca.innerHTML = `<div class="card" style="border-color:var(--warn)"><i class="ic ic-alerta" aria-hidden="true"></i> EAN <b>${escapar(ean)}</b> não encontrado — nem na base original, nem em correções já feitas. Busque o produto certo abaixo.</div>`;
      abrirBusca();
    }
  }
  function abrirBusca() {
    cardBusca.classList.remove("hidden");
    inputBuscaProduto.value = "";
    inputBuscaProduto.focus();
    renderizarResultadosBusca("");
  }
  inputBuscaProduto.addEventListener("input", () => renderizarResultadosBusca(chaveTexto(inputBuscaProduto.value)));
  function renderizarResultadosBusca(termo) {
    const tbody = document.getElementById("tabelaBuscaProduto");
    const porSku = [...new Map(todosProdutos.map((p) => [p.sku, p])).values()];
    const filtrados = termo ? porSku.filter((p) => chaveTexto(p.sku).includes(termo) || chaveTexto(p.descricao).includes(termo)) : porSku.slice(0, 50);
    tbody.innerHTML = filtrados.slice(0, 50).map((p) => `
    <tr>
      <td>${escapar(p.sku)}</td><td>${escapar(p.descricao)}</td>
      <td><button data-sku="${escapar(p.sku)}" class="primary">Selecionar</button></td>
    </tr>
  `).join("") || '<tr><td colspan="3" style="color:var(--text-dim)">Nenhum produto encontrado.</td></tr>';
    tbody.querySelectorAll("[data-sku]").forEach((btn) => {
      btn.addEventListener("click", () => selecionarProduto(btn.getAttribute("data-sku")));
    });
  }
  async function selecionarProduto(sku) {
    const produto = todosProdutos.find((p) => p.sku === sku);
    if (!produto || !eanEmCorrecao) return;
    const operador = document.getElementById("inputOperadorCorrecao").value.trim();
    if (!operador) {
      toast("Informe o operador responsável pela correção.", "erro");
      return;
    }
    const ok = await confirmar(`Mapear EAN ${eanEmCorrecao} para SKU ${produto.sku} — ${produto.descricao || "(sem descrição)"}?`);
    if (!ok) return;
    await salvarCorrecaoEan({ ean: eanEmCorrecao, sku: produto.sku, descricao: produto.descricao, operador });
    toast("Correção salva.", "");
    const aviso = document.getElementById("avisoCorrecaoSalva");
    aviso.textContent = "Pronto: os computadores da loja recebem em até 1 minuto, e os bips antigos deste código já entram no produto certo no Painel e no Dashboard.";
    aviso.classList.remove("hidden");
    inputEan.value = "";
    resultadoBusca.innerHTML = "";
    cardBusca.classList.add("hidden");
    eanEmCorrecao = null;
    inputEan.focus();
    await renderizarCorrecoes();
  }
  async function renderizarCorrecoes() {
    const correcoes = await listarCorrecoes();
    document.getElementById("tabelaCorrecoes").innerHTML = correcoes.map((c) => `
    <tr>
      <td>${escapar(c.ean)}</td><td>${escapar(c.sku)}</td><td>${escapar(c.descricao)}</td>
      <td>${formatarDataHora(c.data_correcao)}</td><td>${escapar(c.operador)}</td>
    </tr>
  `).join("") || '<tr><td colspan="5" style="color:var(--text-dim)">Nenhuma correção feita ainda.</td></tr>';
  }
  document.getElementById("btnExportarCorrecoes").addEventListener("click", async () => {
    const correcoes = await listarCorrecoes();
    if (correcoes.length === 0) {
      toast("Nenhuma correção para exportar.", "aviso");
      return;
    }
    const csv = gerarCSV(
      ["ean_correto", "sku", "descricao", "data_correcao", "operador"],
      correcoes.map((c) => ({ ean_correto: c.ean, sku: c.sku, descricao: c.descricao, data_correcao: c.data_correcao, operador: c.operador }))
    );
    baixarArquivo(`correcoes_ean_${carimboArquivo()}.csv`, csv);
  });
})();
