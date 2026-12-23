// Gerado automaticamente a partir de js/src/dashboard.js — não editar direto. Ver js/src/.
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
    const texto2 = document.createElement("span");
    texto2.textContent = viaArquivo ? `Nova versão disponível (${versaoNova}). Este computador abre o app de uma pasta — peça ao gerente para atualizar a pasta.` : "Nova versão disponível.";
    barra.appendChild(texto2);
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

  // js/src/vendas.js
  var PREFIXO_DESCONHECIDO = "DESCONHECIDO:";
  var ehDesconhecido = (chave) => String(chave).startsWith(PREFIXO_DESCONHECIDO);
  var codigoDoDesconhecido = (chave) => String(chave).slice(PREFIXO_DESCONHECIDO.length);
  var arredondar = (n) => Math.round(Number(n) * 1e3) / 1e3;
  function vendasAtivas(registros) {
    const desfeitos = new Set(registros.filter((r) => r.tipo === "desfazer").map((r) => r.revertsId));
    return registros.filter((r) => r.tipo === "venda" && !desfeitos.has(r.id));
  }
  var compararTexto = (a, b) => String(a).localeCompare(String(b), "pt-BR", { numeric: true });
  function aplicarVendas(sessoes) {
    const vendido = /* @__PURE__ */ new Map();
    const registros = [];
    sessoes.forEach((s) => (s.vendas || []).forEach((v) => {
      vendido.set(v.chave, arredondar((vendido.get(v.chave) || 0) + v.qtd));
      registros.push({ ...v, sessaoId: s.id, setor: s.setor, operador: s.operador, dispositivo: s.dispositivo });
    }));
    const contado = /* @__PURE__ */ new Map();
    sessoes.forEach((s) => s.itens.forEach((i) => {
      if (i.sku && i.qtd) contado.set(i.sku, arredondar((contado.get(i.sku) || 0) + i.qtd));
    }));
    const restante = /* @__PURE__ */ new Map();
    vendido.forEach((v, chave) => {
      if (ehDesconhecido(chave)) return;
      const c = contado.get(chave) || 0;
      if (c > 0 && v > 0) restante.set(chave, Math.min(v, c));
    });
    const sessoesFinais = sessoes.map((s) => ({
      ...s,
      itens: s.itens.map((i) => {
        const falta = restante.get(i.sku) || 0;
        if (!i.sku || !falta || !(i.qtd > 0)) return { ...i, bruto: i.qtd };
        const tira = Math.min(falta, i.qtd);
        restante.set(i.sku, arredondar(falta - tira));
        return { ...i, bruto: i.qtd, qtd: arredondar(i.qtd - tira) };
      })
    }));
    return { sessoes: sessoesFinais, vendido, contado, registros };
  }
  var finalDe = (contado, vendido) => contado > 0 ? Math.max(arredondar(contado - vendido), 0) : contado;
  function listasDeVendas({ vendido, contado, registros }, descricoes = /* @__PURE__ */ new Map(), desconhecidosContados = /* @__PURE__ */ new Map()) {
    const porChave = /* @__PURE__ */ new Map();
    registros.forEach((r) => {
      const x = porChave.get(r.chave) || { cupons: /* @__PURE__ */ new Set(), registros: 0, ultima: 0 };
      if (r.cupom) x.cupons.add(r.cupom);
      x.registros++;
      x.ultima = Math.max(x.ultima, r.ts || 0);
      porChave.set(r.chave, x);
    });
    const linhas = [];
    vendido.forEach((v, chave) => {
      if (!(v > 0) && !(v < 0)) return;
      const desconhecido = ehDesconhecido(chave);
      const info = descricoes.get(chave) || {};
      const c = desconhecido ? desconhecidosContados.get(codigoDoDesconhecido(chave)) || 0 : contado.get(chave) || 0;
      const x = porChave.get(chave);
      linhas.push({
        chave,
        sku: desconhecido ? "(desconhecido)" : chave,
        codigo: desconhecido ? codigoDoDesconhecido(chave) : info.codigos || "",
        nome: desconhecido ? "Código que não está na base" : info.descricao || "",
        grupo: info.grupoLinha || "",
        contado: c,
        vendido: v,
        final: finalDe(c, v),
        diferenca: v > Math.max(c, 0) ? arredondar(v - Math.max(c, 0)) : 0,
        cupons: [...x.cupons].sort(compararTexto),
        registros: x.registros,
        ultima: x.ultima,
        desconhecido
      });
    });
    linhas.sort((a, b) => compararTexto(a.sku, b.sku) || compararTexto(a.codigo, b.codigo));
    return { vendas: linhas, maiores: linhas.filter((l) => l.diferenca > 0).sort((a, b) => b.diferenca - a.diferenca || compararTexto(a.sku, b.sku)) };
  }
  var campoCSV = (v) => {
    let s = typeof v === "number" ? String(arredondar(v)).replace(".", ",") : String(v ?? "");
    if (typeof v !== "number" && /^[=+\-@]/.test(s)) s = `'${s}`;
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  var texto = (codigo) => codigo ? `="${String(codigo).replace(/"/g, "")}"` : "";
  var COLUNAS_CSV_VENDAS = ["SKU", "Código de barras", "Nome", "Grupo", "Contado", "Vendido", "Final", "Diferença", "Cupons"];
  function csvDeVendas(linhas) {
    const corpo = linhas.map((l) => [texto(l.desconhecido ? "" : l.sku), texto(l.codigo), l.nome, l.grupo, l.contado, l.vendido, l.final, l.diferenca, l.cupons.join(" / ")].map((c, i) => i === 1 || i === 0 ? c : campoCSV(c)).join(";"));
    return `${COLUNAS_CSV_VENDAS.join(";")}\r
${corpo.join("\r\n")}${corpo.length ? "\r\n" : ""}`;
  }

  // js/src/avisoBanco.js
  var PRAZO_MS = 8e3;
  var AVISO_DEMORA = "O banco de dados deste computador está demorando. Feche as outras abas do app e toque em Tentar de novo.";
  var AVISO_PRESO = "Outra aba ou janela do app está segurando o banco de dados. Feche as outras abas do app e toque em Tentar de novo.";
  var demoradas = 0;
  var preso = false;
  function mostrar(texto2) {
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
    caixa.querySelector("p").textContent = texto2;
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
      let resultado2;
      t.oncomplete = () => resolve(resultado2);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error("Transação abortada"));
      Promise.resolve(executor(t)).then((r) => {
        resultado2 = r;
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
  async function obterProdutosComCorrecoes() {
    const [produtos2, correcoes] = await Promise.all([obterTodosProdutos(), listarCorrecoes()]);
    if (!correcoes.length) return produtos2;
    const porSku = /* @__PURE__ */ new Map();
    const codigos = /* @__PURE__ */ new Set();
    produtos2.forEach((p) => {
      codigos.add(p.ean);
      if (!porSku.has(p.sku)) porSku.set(p.sku, p);
    });
    const extras = [];
    correcoes.forEach((c) => {
      const destino = porSku.get(String(c.sku));
      if (!destino || codigos.has(c.ean)) return;
      codigos.add(c.ean);
      extras.push({ ...destino, ean: c.ean });
    });
    return extras.length ? [...produtos2, ...extras] : produtos2;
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
  function limparParaArquivo(texto2) {
    return String(texto2 || "SEM_NOME").normalize("NFD").replace(/[\u0300-\u036F]/g, "").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").toUpperCase() || "SEM_NOME";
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
  function escapar(texto2) {
    return String(texto2 ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function formatarMoeda(valor) {
    return (Number(valor) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  // js/src/reconhecer.js
  function criarResolvedor(produtos2 = []) {
    const porCodigo = /* @__PURE__ */ new Map();
    const repetido = /* @__PURE__ */ new Set();
    produtos2.forEach((p) => {
      const cod = String(p.ean);
      if (cod.startsWith("SEM-EAN:")) return;
      if (porCodigo.has(cod) && porCodigo.get(cod).sku !== p.sku) repetido.add(cod);
      if (!porCodigo.has(cod)) porCodigo.set(cod, p);
    });
    const procurar = (cod) => repetido.has(cod) ? null : porCodigo.get(cod) || null;
    return (bruto) => {
      const codigo = limparCodigo(bruto);
      if (!codigo || porCodigo.size === 0) return null;
      const exato = procurar(codigo);
      if (exato) return exato;
      const achados = variacoesDeCodigo(codigo).map(procurar).filter(Boolean);
      return achados.length && new Set(achados.map((a) => a.sku)).size === 1 ? achados[0] : null;
    };
  }
  function reconhecerPelaLista(sessoes, produtos2, desconhecidos = []) {
    const resolver = criarResolvedor(produtos2);
    let reconhecidos = 0;
    const cache = /* @__PURE__ */ new Map();
    const achar = (codigo) => {
      if (!cache.has(codigo)) cache.set(codigo, resolver(codigo));
      return cache.get(codigo);
    };
    const saida = sessoes.map((s) => {
      const sobram = [];
      const novos = [];
      (s.desconhecidos || []).forEach((d) => {
        const p = achar(d.ean);
        if (!p || !d.qtd) {
          sobram.push(d);
          return;
        }
        reconhecidos += d.qtd;
        novos.push({ sku: p.sku, descricao: p.descricao || "", qtd: d.qtd, ean: d.ean });
      });
      const vendas = (s.vendas || []).map((v) => {
        if (!ehDesconhecido(v.chave)) return v;
        const p = achar(codigoDoDesconhecido(v.chave));
        return p ? { ...v, chave: p.sku } : v;
      });
      if (!novos.length && vendas.every((v, i) => v === (s.vendas || [])[i])) return s;
      return { ...s, itens: [...s.itens, ...novos], desconhecidos: sobram, vendas };
    });
    const restantes = desconhecidos.filter((d) => !achar(d.ean));
    return { sessoes: saida, desconhecidos: restantes, reconhecidos };
  }

  // js/src/analise.js
  var formatarQtd = (n) => (Number(n) || 0).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  var formatarPct = (n) => `${(Number(n) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  var compararSku = (a, b) => chaveTexto(a).localeCompare(chaveTexto(b), "pt-BR", { numeric: true });
  function mapaBase(produtos2) {
    const base = /* @__PURE__ */ new Map();
    produtos2.forEach((p) => {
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
  function resumoDeVendas(descontado, base, produtos2, desconhecidosContados, nomesContados = /* @__PURE__ */ new Map()) {
    const codigosPorSku = /* @__PURE__ */ new Map();
    produtos2.forEach((p) => {
      if (!String(p.ean).startsWith("SEM-EAN:")) codigosPorSku.set(p.sku, [...codigosPorSku.get(p.sku) || [], p.ean]);
    });
    const descricoes = /* @__PURE__ */ new Map();
    descontado.vendido.forEach((v, sku) => {
      const info = base.get(sku);
      descricoes.set(sku, { descricao: info && info.descricao || nomesContados.get(sku) || "", grupoLinha: info && info.grupoLinha || "", codigos: (codigosPorSku.get(sku) || []).join(" / ") });
    });
    const resumo = listasDeVendas(descontado, descricoes, desconhecidosContados);
    resumo.unidades = resumo.vendas.reduce((a, l) => a + l.vendido, 0);
    return resumo;
  }
  function analisar({ sessoes: sessoesEntrada, produtos: produtos2 = [], desconhecidos: desconhecidosEntrada = [], estoqueManual = null }) {
    const base = mapaBase(produtos2);
    const reconhecido = reconhecerPelaLista(sessoesEntrada, produtos2, desconhecidosEntrada);
    const desconhecidos = reconhecido.desconhecidos;
    const sessoesBrutas = reconhecido.sessoes.map((s) => ({
      ...s,
      itens: s.itens.map((i) => {
        if (i.valorTotalCusto !== void 0 || !i.sku) return i;
        const p = base.get(i.sku);
        const custoUnit = p && p.custo || 0;
        const vendaUnit = p && p.venda || 0;
        return { ...i, custoUnit, vendaUnit, valorTotalCusto: Math.round(custoUnit * i.qtd * 100) / 100, valorTotalVenda: Math.round(vendaUnit * i.qtd * 100) / 100 };
      })
    }));
    const descontado = aplicarVendas(sessoesBrutas);
    const sessoes = descontado.sessoes;
    const porSku = /* @__PURE__ */ new Map();
    const porSetor = /* @__PURE__ */ new Map();
    const porGrupo = /* @__PURE__ */ new Map();
    const porSubGrupo = /* @__PURE__ */ new Map();
    const totais = { unidades: 0, custo: 0, venda: 0, margem: 0, vendaComMargem: 0 };
    sessoes.forEach((s) => {
      s.itens.forEach((i) => {
        if (!i.sku || !i.bruto) return;
        const info = base.get(i.sku);
        const fator = i.bruto ? i.qtd / i.bruto : 1;
        const custo = (i.valorTotalCusto || 0) * fator;
        const venda = (i.valorTotalVenda || 0) * fator;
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
          contado: 0,
          vendido: descontado.vendido.get(i.sku) || 0,
          custoTotal: 0,
          vendaTotal: 0,
          setores: /* @__PURE__ */ new Map()
        };
        linha.qtd += i.qtd;
        linha.contado += i.bruto;
        linha.custoTotal += custo;
        linha.vendaTotal += venda;
        if (i.custoUnit > 0) linha.custoUnitBase = i.custoUnit;
        if (i.vendaUnit > 0) linha.vendaUnitBase = i.vendaUnit;
        const origem = s.dispositivo ? `${s.setor} [${s.dispositivo}]` : s.setor;
        linha.setores.set(origem, (linha.setores.get(origem) || 0) + i.qtd);
        porSku.set(i.sku, linha);
      });
    });
    porSku.forEach((l) => {
      l.custoUnit = l.qtd ? l.custoTotal / l.qtd : l.custoUnitBase || 0;
      l.vendaUnit = l.qtd ? l.vendaTotal / l.qtd : l.vendaUnitBase || 0;
      l.semCusto = !(l.custoUnit > 0);
      l.semVenda = !(l.vendaUnit > 0);
    });
    totais.skus = porSku.size;
    totais.margemPct = totais.vendaComMargem ? totais.margem / totais.vendaComMargem * 100 : 0;
    const contados = [...porSku.values()];
    const estoqueDe = (sku) => {
      if (estoqueManual) return estoqueManual.get(sku) ?? 0;
      const info = base.get(sku);
      return info ? info.estoque : 0;
    };
    const temReferenciaOnepet = !!estoqueManual || [...base.values()].some((p) => p.estoque !== 0);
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
    const universo = /* @__PURE__ */ new Set([...base.keys(), ...porSku.keys(), ...estoqueManual ? estoqueManual.keys() : []]);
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
    const desconhecidosContados = new Map(eans);
    descontado.vendido.forEach((v, chave) => {
      if (!chave.startsWith("DESCONHECIDO:")) return;
      const ean = chave.slice("DESCONHECIDO:".length);
      const c = eans.get(ean) || 0;
      if (c > 0) eans.set(ean, Math.max(c - v, 0));
    });
    const listaDesconhecidos = [...eans.entries()].filter(([, qtd]) => qtd).map(([ean, qtd]) => ({ ean, qtd })).sort((a, b) => b.qtd - a.qtd || compararSku(a.ean, b.ean));
    const vendasResumo = resumoDeVendas(descontado, base, produtos2, desconhecidosContados, new Map([...porSku].map(([sku, l]) => [sku, l.descricao])));
    return {
      vendas: vendasResumo,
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
  var QUANTIDADE_ABSURDA = 5e3;
  function avisosContagem(sessoes, produtos2 = []) {
    const base = mapaBase(produtos2);
    const avisos = [];
    const lista = (itens) => `${itens.slice(0, 8).join(", ")}${itens.length > 8 ? ` e mais ${itens.length - 8}` : ""}`;
    const totais = /* @__PURE__ */ new Map();
    const absurdas = [];
    const vazias = [];
    sessoes.forEach((s) => {
      if (!s.itens.length && !(s.desconhecidos || []).length) vazias.push(`${s.setor} (${s.operador})`);
      s.itens.forEach((i) => {
        totais.set(i.sku, (totais.get(i.sku) || 0) + i.qtd);
        if (Math.abs(i.qtd) >= QUANTIDADE_ABSURDA) absurdas.push(`SKU ${i.sku}: ${formatarQtd(i.qtd)} (${s.setor})`);
      });
    });
    const negativos = [...totais].filter(([, q]) => q < 0).map(([sku]) => `SKU ${sku}`);
    const foraDaBase = base.size ? [...totais.keys()].filter((sku) => !base.has(sku)).map((sku) => `SKU ${sku}`) : [];
    if (negativos.length) avisos.push(`Quantidade total NEGATIVA: ${lista(negativos)}.`);
    if (absurdas.length) avisos.push(`Quantidade muito alta, confira: ${lista(absurdas)}.`);
    if (foraDaBase.length) avisos.push(`Contado mas fora da base deste computador: ${lista(foraDaBase)}.`);
    if (vazias.length) avisos.push(`Sessão sem nenhuma leitura: ${lista(vazias)}.`);
    return avisos;
  }
  function prioridades(resultado2, { incluirNaoContados = false } = {}) {
    return incluirNaoContados ? resultado2.comparacao : resultado2.comparacao.filter((l) => l.contado);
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
    if (r.vendas && r.vendas.vendas.length) {
      linhas.push(`- Venda durante o balanço: ${formatarQtd(r.vendas.unidades)} unidade(s) de ${r.vendas.vendas.length} produto(s) descontadas (Final = Contado − Vendido); ${r.vendas.maiores.length} com venda maior que a contagem`);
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
  function precificar(sessoes, produtos2) {
    const base = mapaBase(produtos2);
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
      const vendas = vendasAtivas(await obterVendasSessao(s.id)).map((v) => ({ chave: v.chave, qtd: v.qtd, cupom: v.cupom, ts: v.ts }));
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
        desconhecidos: itens.filter(desconhecido).map((i) => ({ ean: i.ean, qtd: i.qtd })),
        vendas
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
      porId.set(id, { ...s, id, desconhecidos: s.desconhecidos || [], vendas: s.vendas || [], fonte: "zip" });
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
      ajustes: nuvem.ajustes || [],
      sessoes: [...porId.values()].sort((a, b) => a.inicio < b.inicio ? 1 : -1),
      estoqueManual: zip ? zip.estoqueManual : null,
      zipDeOutroBalanco
    };
  }
  async function obterConsolidacao() {
    const c = await getConfig(CHAVE_CONSOLIDACAO, null);
    if (!c) return null;
    const sessoes = c.sessoes.map((s) => ({ ...s, desconhecidos: s.desconhecidos || [], vendas: s.vendas || [], itens: s.itens.map((i) => ({ sku: i.sku, qtd: i.qtd })) }));
    return { ...c, sessoes, estoqueManual: c.estoqueManual ? new Map(c.estoqueManual) : null };
  }

  // js/src/statusBase.js
  var DIAS_BASE_ANTIGA = 7;
  async function obterStatusBase() {
    const total = await contarProdutos();
    if (total === 0) return { tipo: "sem-base", produtos: 0, em: null, pareado: !!await getConfig("nuvemAparelho", null) };
    const info = await getConfig("baseImportInfo", null);
    if (!info) {
      const produtos2 = new Set((await obterTodosProdutos()).map((p) => p.sku)).size;
      return { tipo: "sem-data", produtos: produtos2, em: null };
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
      const produtos2 = emGrupos ? `, usados por ${new Set(grupos.flat().map((l) => l.sku)).size} produtos` : "";
      overlay.querySelector(".lista-contagem").textContent = visiveis.length === grupos.length ? `${todos}${produtos2}` : `Mostrando ${contarUnidade(chave, visiveis.length)} de ${grupos.length.toLocaleString("pt-BR")}`;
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
  function linhasDaLista(chave, campo2, rotulo, contados, produtos2, daImportacao) {
    const porSku = /* @__PURE__ */ new Map();
    produtos2.forEach((p) => {
      const x = porSku.get(p.sku) || { p, eans: [] };
      if (!String(p.ean).startsWith("SEM-EAN:")) x.eans.push(p.ean);
      porSku.set(p.sku, x);
    });
    const prontas = new Map((daImportacao || []).map((l) => [l.sku, l]));
    const doBalanco = contados.map((c) => {
      if (prontas.has(c.sku)) return prontas.get(c.sku);
      const x = porSku.get(c.sku) || { p: {}, eans: [] };
      const v = x.p[campo2];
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
  async function mostrarAvisoValores(blocos, resultado2, produtos2) {
    const info = await getConfig("baseImportInfo", null);
    const listas = info && info.listas || {};
    let html = "";
    if (info && info.origem === "nuvem") {
      if (resultado2.semCusto.length || resultado2.semVenda.length) {
        html = '<div class="aviso-base atencao">Este computador tem a lista de produtos sem preços: os valores em R$ estão incompletos aqui.<small>Veja os valores no computador do gestor, onde o CSV do Onepet foi importado. A contagem segue normal.</small></div>';
      }
    } else {
      html = CASOS.map(([chave, texto2]) => {
        const n = resultado2[chave].length;
        if (!n) return "";
        return `<div class="aviso-base atencao">${n === 1 ? "1 produto contado está" : `${n.toLocaleString("pt-BR")} produtos contados estão`} ${texto2}: o valor em R$ está incompleto.
        <button type="button" class="ghost ver-lista nao-imprimir" data-valores="${chave}">Ver quais são</button>
        <small>É só um aviso: você pode continuar normalmente. Para completar, corrija no Onepet e importe o CSV de novo.</small></div>`;
      }).join("");
    }
    blocos.filter(Boolean).forEach((bloco) => {
      bloco.innerHTML = html;
      bloco.querySelectorAll("[data-valores]").forEach((botao) => {
        const [chave, , campo2, rotulo] = CASOS.find((c) => c[0] === botao.dataset.valores);
        botao.addEventListener("click", () => abrirLista(
          chave,
          linhasDaLista(chave, campo2, rotulo, resultado2[chave], produtos2, listas[chave]),
          { contados: new Set(resultado2[chave].map((l) => l.sku)) }
        ));
      });
    });
  }

  // js/src/listaVendas.js
  var fmt = (n) => (Number(n) || 0).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  var comparar2 = (a, b) => String(a).localeCompare(String(b), "pt-BR", { numeric: true, sensitivity: "base" });
  var LISTAS = {
    vendas: {
      titulo: "Vendas durante o balanço",
      ajuda: "Cada produto vendido enquanto se contava. Final = Contado − Vendido, somando todos os computadores. O estoque do Onepet não entra na conta.",
      unidade: ["produto", "produtos"],
      colunas: [["sku", "SKU"], ["codigo", "Código de barras"], ["nome", "Nome"], ["grupo", "Grupo"], ["contado", "Contado"], ["vendido", "Vendido"], ["final", "Final"], ["cupons", "Cupons"]]
    },
    maiores: {
      titulo: "Vendas maiores que a contagem",
      ajuda: "Foi vendido mais do que foi contado: o Final fica em 0 e a diferença abaixo precisa de conferência (item contado a menos, venda lançada a mais ou cupom repetido).",
      unidade: ["produto", "produtos"],
      colunas: [["sku", "SKU"], ["codigo", "Código de barras"], ["nome", "Nome"], ["contado", "Contado"], ["vendido", "Vendido"], ["diferenca", "Diferença"], ["cupons", "Cupons"]]
    }
  };
  var NUMERICAS = /* @__PURE__ */ new Set(["contado", "vendido", "final", "diferenca"]);
  var valorCelula = (l, k) => k === "cupons" ? l.cupons.join(" / ") : k === "sku" ? l.sku : l[k];
  var textoCelula = (l, k) => NUMERICAS.has(k) ? fmt(l[k]) : escapar(valorCelula(l, k));
  function abrirListaVendas(chave, linhas) {
    const lista = LISTAS[chave];
    const estado = { busca: "", coluna: null, sentido: 1 };
    const overlay = document.createElement("div");
    overlay.className = "lista-overlay";
    overlay.innerHTML = `<div class="lista-caixa" role="dialog" aria-modal="true" aria-label="${escapar(lista.titulo)}">
    <div class="so-imprimir"><img class="logo" src="icons/logo-cabecalho.png" alt="Pet's Go"><p>Impresso em ${escapar((/* @__PURE__ */ new Date()).toLocaleString("pt-BR"))}</p></div>
    <h2>${escapar(lista.titulo)}</h2>
    <p class="lista-contagem" aria-live="polite"></p>
    <p class="nota">${escapar(lista.ajuda)}</p>
    <div class="row nao-imprimir lista-acoes">
      <input type="search" data-busca placeholder="Procurar por SKU, nome, código ou cupom" autocomplete="off">
      <button data-csv class="primary"><i class="ic ic-baixar" aria-hidden="true"></i>Exportar CSV</button>
      <button data-imprimir><i class="ic ic-imprimir" aria-hidden="true"></i>Imprimir</button>
      <button data-fechar class="ghost">Fechar</button>
    </div>
    <div class="tabela-scroll"><table><thead><tr>${lista.colunas.map(([k, r]) => `<th data-col="${k}" tabindex="0" role="button">${r}</th>`).join("")}</tr></thead><tbody></tbody></table></div>
  </div>`;
    document.body.appendChild(overlay);
    document.body.classList.add("lista-aberta");
    const corpo = overlay.querySelector("tbody");
    let visiveis = [];
    function desenhar() {
      const termo = chaveTexto(estado.busca);
      visiveis = linhas.filter((l) => !termo || chaveTexto(`${l.sku} ${l.nome} ${l.codigo} ${l.cupons.join(" ")}`).includes(termo));
      if (estado.coluna) {
        const k = estado.coluna;
        visiveis = visiveis.slice().sort((a, b) => estado.sentido * (NUMERICAS.has(k) ? a[k] - b[k] : comparar2(valorCelula(a, k), valorCelula(b, k))));
      }
      corpo.innerHTML = visiveis.map((l) => `<tr>${lista.colunas.map(([k]) => `<td${NUMERICAS.has(k) ? ' style="text-align:right"' : ""}>${textoCelula(l, k)}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="${lista.colunas.length}">Nenhum produto com esse filtro.</td></tr>`;
      const n = (x) => `${x.toLocaleString("pt-BR")} ${x === 1 ? lista.unidade[0] : lista.unidade[1]}`;
      overlay.querySelector(".lista-contagem").textContent = visiveis.length === linhas.length ? n(linhas.length) : `Mostrando ${n(visiveis.length)} de ${linhas.length.toLocaleString("pt-BR")}`;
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
    overlay.querySelector("[data-csv]").addEventListener("click", () => baixarArquivo(`VENDAS_BALANCO_${chave}_${carimboArquivo()}.csv`, csvDeVendas(visiveis)));
    overlay.querySelector("[data-imprimir]").addEventListener("click", () => window.print());
    overlay.querySelector("[data-fechar]").addEventListener("click", fechar);
    desenhar();
    overlay.querySelector("[data-fechar]").focus();
  }
  function mostrarBlocoVendas(blocos, resultado2) {
    const v = resultado2.vendas;
    let html = "";
    if (v && v.vendas.length) {
      html = `<div class="aviso-base ok bloco-vendas">Venda durante o balanço: ${fmt(v.unidades)} unidade(s) de ${v.vendas.length.toLocaleString("pt-BR")} produto(s) já descontadas da contagem (Final = Contado − Vendido).
      <button type="button" class="ghost ver-lista nao-imprimir" data-vendas="vendas">Ver as vendas</button></div>`;
      if (v.maiores.length) {
        html += `<div class="aviso-base atencao bloco-vendas">${v.maiores.length === 1 ? "1 produto teve" : `${v.maiores.length.toLocaleString("pt-BR")} produtos tiveram`} venda maior que a contagem: o Final fica em 0.
        <button type="button" class="ghost ver-lista nao-imprimir" data-vendas="maiores">Ver quais são</button>
        <small>É só um aviso: nada foi bloqueado. Confira a contagem desses itens e os cupons.</small></div>`;
      }
    }
    blocos.filter(Boolean).forEach((bloco) => {
      bloco.innerHTML = html;
      bloco.querySelectorAll("[data-vendas]").forEach((b) => {
        b.addEventListener("click", () => abrirListaVendas(b.dataset.vendas, b.dataset.vendas === "maiores" ? v.maiores : v.vendas));
      });
    });
  }

  // js/src/dashboard.js
  var MAX_PRIORIDADE_TELA = 500;
  var MAX_PRIORIDADE_IMPRESSAO = 50;
  var $ = (id) => document.getElementById(id);
  var selo = (l) => l.codigoRepetido ? ' <span class="selo-repetido">código repetido</span>' : "";
  var produtos = [];
  var sessoesDispositivo = [];
  var consolidacao = null;
  var automatico = null;
  var liberado = false;
  var desmarcadas = /* @__PURE__ */ new Set();
  var resultado = null;
  var contexto = { sessoes: 0, fonte: "" };
  montarGateSenha({
    onLiberado: async () => {
      $("view-dashboard").classList.remove("hidden");
      await carregar();
      $("selectFonte").value = automatico ? "automatico" : consolidacao ? "consolidado" : "dispositivo";
      await renderizar();
      liberado = true;
    }
  });
  var atualizacao = null;
  function atualizarSozinho() {
    if (!liberado) return;
    clearTimeout(atualizacao);
    atualizacao = setTimeout(async () => {
      const primeiraVez = !automatico;
      await carregar();
      if (primeiraVez && automatico) $("selectFonte").value = "automatico";
      await renderizar();
    }, 700);
  }
  window.addEventListener("bip:consolidado", atualizarSozinho);
  window.addEventListener("bip:mudou", atualizarSozinho);
  window.addEventListener("bip:base-importada", atualizarSozinho);
  window.addEventListener("bip:correcoes", atualizarSozinho);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) atualizarSozinho();
  });
  async function carregar() {
    [produtos, sessoesDispositivo, consolidacao, automatico] = await Promise.all([
      obterProdutosComCorrecoes(),
      carregarSessoesDoDispositivo(),
      obterConsolidacao(),
      carregarConsolidadoAutomatico()
    ]);
    $("selectFonte").querySelector('[value="automatico"]').disabled = !automatico;
  }
  function sessoesDaFonte() {
    const fonte = $("selectFonte").value;
    if (fonte === "consolidado") return consolidacao ? consolidacao.sessoes : [];
    if (fonte === "automatico") return automatico ? automatico.sessoes : [];
    return sessoesDispositivo;
  }
  var sessoesSelecionadas = () => $("selectFonte").value === "consolidado" ? sessoesDaFonte() : sessoesDaFonte().filter((s) => !desmarcadas.has(s.id));
  function renderizarFonte() {
    const zip = $("selectFonte").value === "consolidado";
    const nuvem = $("selectFonte").value === "automatico";
    $("listaSessoes").classList.toggle("hidden", zip);
    $("infoConsolidado").classList.toggle("hidden", !zip && !nuvem);
    if (nuvem) {
      $("infoConsolidado").innerHTML = `<b>${escapar(automatico.balanco.nome)}</b> · ${automatico.sessoes.length} sessão(ões) de todos os computadores · última atualização da nuvem: ${formatarDataHora(automatico.atualizadoEm)}.`;
    }
    if (zip) {
      $("infoConsolidado").innerHTML = consolidacao ? `${consolidacao.sessoes.length} sessão(ões) importadas em ${formatarDataHora(consolidacao.em)}. Para trocar, selecione os arquivos de novo no <a href="consolidador.html">Consolidador</a>.` : 'Nada importado ainda. Selecione os arquivos .zip no <a href="consolidador.html">Consolidador</a> e volte aqui.';
      return;
    }
    $("listaSessoes").innerHTML = sessoesDaFonte().map((s) => `
    <label class="opcao">
      <input type="checkbox" data-sessao="${escapar(s.id)}" ${desmarcadas.has(s.id) ? "" : "checked"}>
      <span><span class="pill ${escapar(s.status)}">${escapar(s.status)}</span> <b>${escapar(s.setor)}</b> — ${escapar(s.operador)} · ${escapar(s.dispositivo || "")} · ${formatarDataHora(s.inicio)}</span>
    </label>`).join("") || '<p class="vazio-msg">Nenhuma sessão neste computador. Faça uma contagem ou importe os .zip no Consolidador.</p>';
    $("listaSessoes").querySelectorAll("[data-sessao]").forEach((el) => {
      el.addEventListener("change", () => {
        if (el.checked) desmarcadas.delete(el.dataset.sessao);
        else desmarcadas.add(el.dataset.sessao);
        renderizar();
      });
    });
  }
  var tabela = (id, linhas, colunas, vazio = "Nada para mostrar nesta contagem.") => {
    $(id).innerHTML = linhas.join("") || `<tr><td colspan="${colunas}" style="color:var(--text-dim)">${vazio}</td></tr>`;
  };
  var linhaValor = (l, classe = "") => `<tr class="${classe}"><td>${escapar(l.nome)}</td><td>${formatarQtd(l.unidades)}</td><td>${formatarMoeda(l.custo)}</td><td>${formatarMoeda(l.venda)}</td><td>${formatarMoeda(l.margem)}</td></tr>`;
  var blocoNumeros = (pares) => `<div class="numeros">${pares.map(([rotulo, valor]) => `<div><div class="rotulo">${rotulo}</div><div class="valor">${valor}</div></div>`).join("")}</div>`;
  async function renderizar() {
    renderizarFonte();
    const fonte = $("selectFonte").value;
    const sessoes = sessoesSelecionadas();
    const nomes = { automatico: "consolidado automático de todos os computadores", consolidado: "arquivos .zip importados no Consolidador", dispositivo: "sessões deste computador" };
    contexto = { sessoes: sessoes.length, fonte: nomes[fonte] };
    const desconhecidos = fonte === "consolidado" ? consolidacao ? consolidacao.desconhecidos : [] : sessoes.flatMap((s) => s.desconhecidos || []);
    const estoqueManual = fonte === "consolidado" && consolidacao ? consolidacao.estoqueManual : fonte === "automatico" && automatico ? automatico.estoqueManual : null;
    resultado = analisar({
      sessoes: precificar(sessoes, produtos),
      produtos,
      desconhecidos,
      estoqueManual
    });
    const r = resultado;
    const temAlgo = r.totais.skus > 0 || r.desconhecidos.distintos > 0;
    $("conteudo").classList.toggle("hidden", !temAlgo);
    $("vazio").classList.toggle("hidden", temAlgo);
    $("cabecalhoImpressao").textContent = `Gerado em ${(/* @__PURE__ */ new Date()).toLocaleString("pt-BR")} · ${sessoes.length} sessão(ões) · fonte: ${contexto.fonte}${r.parcial ? " · VALORES PARCIAIS" : ""}`;
    const status = await obterStatusBase();
    let avisos = status.tipo === "sem-base" ? '<div class="aviso-base erro">BASE NÃO IMPORTADA neste computador.<small>Sem a base não há descrição, grupo, cobertura nem referência do Onepet. Importe em Configurações.</small></div>' : htmlStatusBase(status, { somenteProblemas: true });
    if (r.parcial) avisos += '<div class="aviso-base atencao">Valores PARCIAIS: há sessão ainda em andamento na soma.</div>';
    const estranhos = avisosContagem(sessoes, produtos);
    if (fonte === "automatico" && automatico.zipDeOutroBalanco) estranhos.push(`${automatico.zipDeOutroBalanco} arquivo(s) .zip de um balanço anterior ficaram de fora.`);
    if (estranhos.length) avisos += `<div class="aviso-base atencao">Vale conferir:<small>${estranhos.map(escapar).join("<br>")}</small></div>`;
    $("avisos").innerHTML = `${avisos}<div id="blocoVendasTopo"></div><div id="avisoValoresTopo"></div>`;
    if (!temAlgo) return;
    mostrarBlocoVendas([$("blocoVendasTopo")], r);
    await mostrarAvisoValores([$("avisoValoresTopo"), $("avisoValoresPrioridade")], r, produtos);
    $("seloParcial").classList.toggle("hidden", !r.parcial);
    $("vCusto").textContent = formatarMoeda(r.totais.custo);
    $("vVenda").textContent = formatarMoeda(r.totais.venda);
    $("vMargem").textContent = formatarMoeda(r.totais.margem);
    $("vMargemPct").textContent = formatarPct(r.totais.margemPct);
    const c = r.cobertura;
    $("blocoCobertura").innerHTML = c.skusBase ? blocoNumeros([
      ["SKUs contados", `${formatarQtd(c.skusContados)} de ${formatarQtd(c.skusBase)} (${formatarPct(c.pctSkus)})`],
      ["SKUs que faltam", formatarQtd(c.faltam)],
      ["Valor de custo da base já contado", formatarPct(c.pctValor)],
      ["Falta contar (valor no Onepet)", formatarMoeda(c.valorFalta)]
    ]) + `<p class="nota">Dos que faltam, ${formatarQtd(c.faltamComEstoque)} têm estoque no Onepet. Valor da base: ${formatarMoeda(c.valorBase)} (estoque negativo conta como zero).${c.skusFora ? ` ${c.skusFora} SKU(s) contados não estão na base deste computador.` : ""}</p>` : '<p class="nota">Base de produtos não importada neste computador.</p>';
    const o = r.onepet;
    $("blocoOnepet").innerHTML = o.disponivel ? blocoNumeros([
      ["Estoque segundo o Onepet", formatarMoeda(o.valorSistema)],
      ["Estoque contado", formatarMoeda(o.valorContado)],
      ["Sobras (itens contados)", `+${formatarMoeda(o.sobras)}`],
      ["Faltas (itens contados)", formatarMoeda(o.faltas)],
      ["Ainda não contados", formatarMoeda(o.naoContados)],
      ["Saldo líquido (contado − Onepet)", `${o.saldo > 0 ? "+" : ""}${formatarMoeda(o.saldo)}`]
    ]) + `<p class="nota">Saldo líquido = sobras + faltas + ainda não contados. Enquanto o balanço não termina, "ainda não contados" é só o que falta passar no leitor.${o.negativos ? ` ${o.negativos} produto(s) estão com estoque negativo no Onepet (${formatarMoeda(o.valorNegativos)}).` : ""}</p>` : '<p class="nota">Sem a coluna Estoque do Onepet neste computador — importe o relatório nativo em Configurações.</p>';
    const total = { nome: "TOTAL", unidades: r.totais.unidades, custo: r.totais.custo, venda: r.totais.venda, margem: r.totais.margem };
    tabela("tSetor", r.porSetor.length ? [...r.porSetor.map((l) => linhaValor(l)), linhaValor(total, "linha-total")] : [], 5);
    tabela("tGrupo", r.porGrupo.map((l) => linhaValor(l)), 5);
    tabela("tSubGrupo", r.porSubGrupo.map((l) => linhaValor(l)), 5);
    tabela("tTop", r.top20.map((l, i) => `<tr><td>${i + 1}</td><td>${escapar(l.sku)}</td><td>${escapar(l.descricao)}</td><td>${formatarQtd(l.qtd)}</td><td>${formatarMoeda(l.custoUnit)}</td><td>${formatarMoeda(l.custoTotal)}</td></tr>`), 6);
    renderizarPrioridade();
    const semPreco = [...new Map([...r.semCusto, ...r.semVenda].map((l) => [l.sku, l])).values()];
    tabela("tSemPreco", semPreco.map((l) => `<tr><td>${escapar(l.sku)}</td><td>${escapar(l.descricao)}</td><td>${formatarQtd(l.qtd)}</td><td>${[l.semCusto ? "custo" : "", l.semVenda ? "preço de venda" : ""].filter(Boolean).join(" e ")}</td></tr>`), 4, "Todos os itens contados têm custo e preço de venda.");
    $("resumoDesconhecidos").textContent = `${r.desconhecidos.distintos} código(s) diferentes, ${formatarQtd(r.desconhecidos.unidades)} unidade(s). Ficam fora do valor.`;
    tabela("tDesconhecidos", r.desconhecidos.lista.map((d) => `<tr><td>${escapar(d.ean)}</td><td>${formatarQtd(d.qtd)}</td></tr>`), 2, "Nenhum desconhecido.");
    $("cardRepetidos").classList.toggle("hidden", !r.codigoRepetido.length);
    tabela("tRepetidos", r.codigoRepetido.map((l) => `<tr><td>${escapar(l.sku)}</td><td>${escapar(l.descricao)}</td><td>${formatarQtd(l.qtd)}</td></tr>`), 3);
    $("textoResumo").value = textoResumo(r, contexto);
    $("notaLancar").textContent = `${r.listaOnepet.length} SKU(s), quantidade final somando todos os setores.${r.parcial ? " ATENÇÃO: a contagem ainda não terminou — não lance estes números no Onepet." : ""}`;
    tabela("tLancar", r.listaOnepet.map((l) => `<tr><td>${escapar(l.sku)}</td><td><b>${formatarQtd(l.qtd)}</b></td><td>${escapar(l.descricao)}${selo(l)}</td></tr>`), 3);
  }
  function renderizarPrioridade() {
    if (!resultado.onepet.disponivel) {
      tabela("tPrioridade", [], 7, "Sem referência de estoque do Onepet neste computador.");
      $("notaPrioridade").textContent = "";
      return;
    }
    const linhas = prioridades(resultado, { incluirNaoContados: $("checkNaoContados").checked });
    tabela("tPrioridade", linhas.slice(0, MAX_PRIORIDADE_TELA).map((l, i) => `<tr class="${i >= MAX_PRIORIDADE_IMPRESSAO ? "nao-imprimir" : ""}"><td>${escapar(l.sku)}</td><td>${escapar(l.descricao)}${selo(l)}</td><td>${formatarQtd(l.qtdContada)}</td><td>${formatarQtd(l.qtdSistema)}</td><td>${l.diffQtd > 0 ? "+" : ""}${formatarQtd(l.diffQtd)}</td><td><b>${formatarMoeda(l.diffValor)}</b></td><td>${escapar(l.setores)}</td></tr>`), 7, "Os itens contados batem com o Onepet.");
    $("notaPrioridade").textContent = linhas.length > MAX_PRIORIDADE_IMPRESSAO ? `${linhas.length} itens no total. A impressão/PDF leva os ${MAX_PRIORIDADE_IMPRESSAO} de maior impacto; o CSV leva todos.` : "";
  }
  var campo = (v) => {
    const s = typeof v === "number" ? String(Math.round(v * 1e3) / 1e3).replace(".", ",") : String(v ?? "");
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  var paraCSV = (linhas) => linhas.map((l) => l.map(campo).join(";")).join("\r\n") + "\r\n";
  var reais = (n) => Math.round(n * 100) / 100;
  function csvDashboard() {
    const r = resultado;
    const l = [
      ["Dashboard do Estoque", "Pet's Go"],
      ["Gerado em", (/* @__PURE__ */ new Date()).toLocaleString("pt-BR")],
      ["Fonte", contexto.fonte],
      ["Situação", r.parcial ? "PARCIAL (sessão em andamento)" : "Sessões finalizadas"],
      [],
      ["TOTAIS"],
      ["Valor a custo", reais(r.totais.custo)],
      ["Valor a venda", reais(r.totais.venda)],
      ["Margem potencial (R$)", reais(r.totais.margem)],
      ["Margem potencial (%)", reais(r.totais.margemPct)],
      ["SKUs contados", r.totais.skus],
      ["Unidades contadas", r.totais.unidades],
      [],
      ["COBERTURA"],
      ["SKUs na base", r.cobertura.skusBase],
      ["SKUs contados", r.cobertura.skusContados],
      ["SKUs que faltam", r.cobertura.faltam],
      ["% dos SKUs", reais(r.cobertura.pctSkus)],
      ["% do valor de custo da base", reais(r.cobertura.pctValor)]
    ];
    if (r.onepet.disponivel) {
      l.push(
        [],
        ["REFERÊNCIA ONEPET (custo)"],
        ["Segundo o Onepet", reais(r.onepet.valorSistema)],
        ["Contado", reais(r.onepet.valorContado)],
        ["Sobras (itens contados)", reais(r.onepet.sobras)],
        ["Faltas (itens contados)", reais(r.onepet.faltas)],
        ["Ainda não contados", reais(r.onepet.naoContados)],
        ["Saldo líquido", reais(r.onepet.saldo)]
      );
    }
    const bloco = (titulo, dados) => {
      l.push([], [titulo], ["Nome", "Unidades", "A custo", "A venda", "Margem"]);
      dados.forEach((d) => l.push([d.nome, d.unidades, reais(d.custo), reais(d.venda), reais(d.margem)]));
    };
    bloco("POR SETOR", [...r.porSetor, { nome: "TOTAL", unidades: r.totais.unidades, custo: r.totais.custo, venda: r.totais.venda, margem: r.totais.margem }]);
    bloco("POR GRUPO LINHA", r.porGrupo);
    bloco("POR SUB GRUPO", r.porSubGrupo);
    l.push([], ["TOP 20 POR VALOR A CUSTO"], ["SKU", "Descrição", "Qtd", "Custo unit", "A custo"]);
    r.top20.forEach((d) => l.push([d.sku, d.descricao, d.qtd, reais(d.custoUnit), reais(d.custoTotal)]));
    l.push([], ["PRIORIDADE DE AJUSTE"], ["SKU", "Descrição", "Contado", "Onepet", "Diferença un", "Diferença R$", "Setor"]);
    prioridades(r, { incluirNaoContados: $("checkNaoContados").checked }).forEach((d) => l.push([d.sku, d.descricao, d.qtdContada, d.qtdSistema, d.diffQtd, reais(d.diffValor), d.setores]));
    if (r.vendas.vendas.length) {
      l.push([], ["VENDAS DURANTE O BALANÇO (Final = Contado − Vendido)"], ["SKU", "Descrição", "Contado", "Vendido", "Final", "Cupons"]);
      r.vendas.vendas.forEach((d) => l.push([d.sku, d.nome, d.contado, d.vendido, d.final, d.cupons.join(" / ")]));
      l.push([], ["VENDAS MAIORES QUE A CONTAGEM"], ["SKU", "Descrição", "Contado", "Vendido", "Diferença"]);
      r.vendas.maiores.forEach((d) => l.push([d.sku, d.nome, d.contado, d.vendido, d.diferenca]));
    }
    l.push([], ["CONTADOS SEM CUSTO"], ["SKU", "Descrição", "Qtd"]);
    r.semCusto.forEach((d) => l.push([d.sku, d.descricao, d.qtd]));
    l.push([], ["CONTADOS SEM PREÇO DE VENDA"], ["SKU", "Descrição", "Qtd"]);
    r.semVenda.forEach((d) => l.push([d.sku, d.descricao, d.qtd]));
    l.push([], ["CÓDIGO REPETIDO NO CADASTRO"], ["SKU", "Descrição", "Qtd"]);
    r.codigoRepetido.forEach((d) => l.push([d.sku, d.descricao, d.qtd]));
    l.push([], ["DESCONHECIDOS (fora do valor)"], ["EAN", "Qtd"]);
    r.desconhecidos.lista.forEach((d) => l.push([d.ean, d.qtd]));
    l.push([], ["TODOS OS SKUS CONTADOS"], ["SKU", "Descrição", "Qtd", "A custo", "A venda", "Setor"]);
    [...r.porSku.values()].sort((a, b) => b.custoTotal - a.custoTotal).forEach((d) => l.push([d.sku, d.descricao, d.qtd, reais(d.custoTotal), reais(d.vendaTotal), textoSetores(d.setores)]));
    return paraCSV(l);
  }
  $("selectFonte").addEventListener("change", () => renderizar());
  $("checkNaoContados").addEventListener("change", () => renderizarPrioridade());
  $("btnAtualizar").addEventListener("click", async () => {
    await carregar();
    await renderizar();
    toast("Números atualizados.", "");
  });
  $("btnImprimir").addEventListener("click", () => window.print());
  $("btnExportarCSV").addEventListener("click", () => {
    if (!resultado || !(resultado.totais.skus || resultado.desconhecidos.distintos)) {
      toast("Nada para exportar.", "aviso");
      return;
    }
    baixarArquivo(`DASHBOARD_ESTOQUE_${resultado.parcial ? "PARCIAL_" : ""}${carimboArquivo()}.csv`, csvDashboard());
  });
  $("btnExportarOnepet").addEventListener("click", () => {
    if (!resultado || !resultado.listaOnepet.length) {
      toast("Nada para exportar.", "aviso");
      return;
    }
    const csv = paraCSV([["sku", "quantidade", "descricao", "observacao"], ...resultado.listaOnepet.map((d) => [d.sku, d.qtd, d.descricao, d.codigoRepetido ? "codigo repetido - revisar" : ""])]);
    baixarArquivo(`LANCAR_NO_ONEPET_${resultado.parcial ? "PARCIAL_" : ""}${carimboArquivo()}.csv`, csv);
  });
  $("btnCopiarResumo").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("textoResumo").value);
      toast("Texto copiado.", "");
    } catch (e) {
      $("textoResumo").select();
      toast("Selecionei o texto — use Ctrl+C.", "aviso");
    }
  });
  $("btnBaixarResumo").addEventListener("click", () => {
    baixarArquivo(`RESUMO_BALANCO_${carimboArquivo()}.txt`, $("textoResumo").value, "text/plain;charset=utf-8");
  });
})();
