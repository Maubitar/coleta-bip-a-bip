// Gerado automaticamente a partir de js/src/coleta.js — não editar direto. Ver js/src/.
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
  function limparCupom(valor) {
    return String(valor ?? "").replace(/[^\p{L}\p{N} ._/-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 30);
  }
  function lerQuantidadeVenda(valor) {
    const s = String(valor ?? "").trim().replace(",", ".");
    if (!/^\d{1,9}(\.\d{1,3})?$/.test(s)) return null;
    const n = Number(s);
    return n > 0 ? n : null;
  }
  function vendasAtivas(registros) {
    const desfeitos = new Set(registros.filter((r) => r.tipo === "desfazer").map((r) => r.revertsId));
    return registros.filter((r) => r.tipo === "venda" && !desfeitos.has(r.id));
  }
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
  async function criarSessao(sessao) {
    const db = await abrirDB();
    await tx(db, ["sessoes"], "readwrite", async (t) => {
      t.objectStore("sessoes").put(sessao);
    });
    avisar();
    return sessao;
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
  function idItem(sessaoId, chave) {
    return `${sessaoId}::${chave}`;
  }
  async function obterItensSessao(sessaoId) {
    const db = await abrirDB();
    return tx(db, ["itens"], "readonly", async (t) => {
      const idx = t.objectStore("itens").index("sessaoId");
      return await reqProm(idx.getAll(IDBKeyRange.only(sessaoId)));
    });
  }
  async function mudarConfig(chave, padrao, mudar) {
    const db = await abrirDB();
    return tx(db, ["config"], "readwrite", async (t) => {
      const store = t.objectStore("config");
      const atual = await reqProm(store.get(chave));
      const novo = mudar(atual ? atual.value : padrao);
      store.put({ key: chave, value: novo });
      return novo;
    });
  }
  async function identificarCodigoVenda(t, bruto) {
    const codigo = limparCodigo(bruto);
    const porEan = await resolverEan(t, bruto);
    if (porEan) return { desconhecido: false, chave: porEan.sku, sku: porEan.sku, ean: codigo, descricao: porEan.descricao || "", codigoRepetido: !!porEan.codigoRepetido, viaVariacao: !!porEan.viaVariacao, pelo: "codigo" };
    const indice = t.objectStore("produtos").index("sku");
    for (const candidato of [String(bruto).trim(), codigo]) {
      if (!candidato) continue;
      const achados = await reqProm(indice.getAll(IDBKeyRange.only(candidato)));
      if (achados[0]) return { desconhecido: false, chave: achados[0].sku, sku: achados[0].sku, ean: "", descricao: achados[0].descricao || "", codigoRepetido: !!achados[0].codigoRepetido, viaVariacao: false, pelo: "sku" };
    }
    return { desconhecido: true, chave: `${PREFIXO_DESCONHECIDO}${codigo}`, sku: null, ean: codigo, descricao: "", codigoRepetido: false, viaVariacao: false, pelo: "nenhum" };
  }
  async function identificarVenda(codigo) {
    const db = await abrirDB();
    return tx(db, ["produtos", "correcoes"], "readonly", (t) => identificarCodigoVenda(t, codigo));
  }
  async function registrarVenda(sessaoId, ident, { qtd = 1, cupom = "", setor, operador, maquina: maquina2 } = {}) {
    const db = await abrirDB();
    const registro2 = {
      sessaoId,
      tipo: "venda",
      ts: Date.now(),
      chave: ident.chave,
      ean: ident.ean || null,
      sku: ident.sku,
      descricao: ident.descricao || "",
      qtd: Number(qtd),
      cupom: limparCupom(cupom),
      revertsId: null,
      setor,
      operador,
      maquina: maquina2
    };
    const id = await tx(db, ["vendas"], "readwrite", async (t) => reqProm(t.objectStore("vendas").add(registro2)));
    avisar();
    return { ...registro2, id };
  }
  async function obterVendasSessao(sessaoId) {
    const db = await abrirDB();
    return tx(db, ["vendas"], "readonly", async (t) => {
      const todos = await reqProm(t.objectStore("vendas").index("sessaoId").getAll(IDBKeyRange.only(sessaoId)));
      return todos.sort((a, b) => a.id - b.id);
    });
  }
  async function vendasDaChave(chave) {
    const db = await abrirDB();
    return tx(db, ["vendas"], "readonly", async (t) => reqProm(t.objectStore("vendas").index("chave").getAll(IDBKeyRange.only(chave))));
  }
  async function desfazerUltimaVenda(sessaoId, { setor, operador, maquina: maquina2 } = {}) {
    const db = await abrirDB();
    const desfeita = await tx(db, ["vendas"], "readwrite", async (t) => {
      const store = t.objectStore("vendas");
      const todos = await reqProm(store.index("sessaoId").getAll(IDBKeyRange.only(sessaoId)));
      const ativas = vendasAtivas(todos);
      const ultima = ativas.sort((a, b) => a.id - b.id).pop();
      if (!ultima) return null;
      await reqProm(store.add({ sessaoId, tipo: "desfazer", ts: Date.now(), chave: ultima.chave, ean: ultima.ean, sku: ultima.sku, descricao: ultima.descricao, qtd: -ultima.qtd, cupom: ultima.cupom, revertsId: ultima.id, setor, operador, maquina: maquina2 }));
      return ultima;
    });
    if (desfeita) avisar();
    return desfeita;
  }
  async function contadoLocal(chave) {
    const db = await abrirDB();
    return tx(db, ["sessoes", "itens"], "readonly", async (t) => {
      const sessoes = await reqProm(t.objectStore("sessoes").getAll());
      let soma = 0;
      for (const s of sessoes) {
        if (s.balancoId === "fora") continue;
        const item = await reqProm(t.objectStore("itens").get(idItem(s.id, chave)));
        if (item) soma += item.qtd;
      }
      return soma;
    });
  }
  async function aplicarDelta(t, { sessaoId, chave, ean, sku, descricao, custo, venda, delta, origem, revertsId, setor, operador, maquina: maquina2, viaVariacao }) {
    const logStore = t.objectStore("log");
    const itensStore = t.objectStore("itens");
    const entradaLog = {
      ts: (/* @__PURE__ */ new Date()).toISOString(),
      sessaoId,
      chave,
      ean: ean || null,
      delta,
      origem,
      revertsId: revertsId || null,
      setor,
      operador,
      maquina: maquina2
    };
    if (viaVariacao) entradaLog.viaVariacao = true;
    const logId = await reqProm(logStore.add(entradaLog));
    const id = idItem(sessaoId, chave);
    const existente = await reqProm(itensStore.get(id));
    const novaQtd = (existente ? existente.qtd : 0) + delta;
    const registro2 = {
      id,
      sessaoId,
      chave,
      sku: sku !== void 0 ? sku : existente ? existente.sku : null,
      ean: ean || (existente ? existente.ean : null),
      descricao: descricao !== void 0 ? descricao : existente ? existente.descricao : "",
      custo: custo !== void 0 ? custo : existente ? existente.custo : 0,
      venda: venda !== void 0 ? venda : existente ? existente.venda : 0,
      qtd: novaQtd
    };
    itensStore.put(registro2);
    return { logId, ...entradaLog, novaQtd };
  }
  async function registrarLeitura(sessaoId, ean, meta) {
    const db = await abrirDB();
    const gravado = await tx(db, ["produtos", "correcoes", "log", "itens"], "readwrite", async (t) => {
      const eanLimpo = limparCodigo(ean);
      const produto = await resolverEan(t, ean);
      const desconhecido = !produto;
      const chave = desconhecido ? `DESCONHECIDO:${eanLimpo}` : produto.sku;
      const resultado = await aplicarDelta(t, {
        sessaoId,
        chave,
        ean: eanLimpo,
        sku: desconhecido ? null : produto.sku,
        descricao: desconhecido ? "" : produto.descricao,
        custo: desconhecido ? 0 : produto.custo || 0,
        venda: desconhecido ? 0 : produto.venda || 0,
        delta: 1,
        origem: "bip",
        viaVariacao: !!(produto && produto.viaVariacao),
        ...meta
      });
      return {
        ...resultado,
        desconhecido,
        sku: desconhecido ? null : produto.sku,
        descricao: desconhecido ? "" : produto.descricao,
        ean: eanLimpo,
        viaVariacao: !!(produto && produto.viaVariacao),
        codigoRepetido: !!(produto && produto.codigoRepetido)
      };
    });
    avisar();
    return gravado;
  }
  async function definirQuantidadeManual(sessaoId, chave, novoValor, modo, meta) {
    const db = await abrirDB();
    const gravado = await tx(db, ["log", "itens"], "readwrite", async (t) => {
      const itensStore = t.objectStore("itens");
      const id = idItem(sessaoId, chave);
      const existente = await reqProm(itensStore.get(id));
      const qtdAtual = existente ? existente.qtd : 0;
      const delta = modo === "somar" ? novoValor : novoValor - qtdAtual;
      const resultado = await aplicarDelta(t, {
        sessaoId,
        chave,
        ean: existente ? existente.ean : null,
        sku: existente ? existente.sku : String(chave).startsWith("DESCONHECIDO:") ? null : chave,
        descricao: existente ? existente.descricao : "",
        delta,
        origem: "manual",
        ...meta
      });
      return resultado;
    });
    avisar();
    return gravado;
  }
  async function desfazerUltimaLeitura(sessaoId, ultimoLogId, meta) {
    const db = await abrirDB();
    const gravado = await tx(db, ["log", "itens"], "readwrite", async (t) => {
      const logStore = t.objectStore("log");
      const original = await reqProm(logStore.get(ultimoLogId));
      if (!original || original.sessaoId !== sessaoId) throw new Error("Leitura original não encontrada para desfazer.");
      const resultado = await aplicarDelta(t, {
        sessaoId,
        chave: original.chave,
        ean: original.ean,
        delta: -original.delta,
        origem: "undo",
        revertsId: original.id,
        ...meta
      });
      return { ...resultado, chaveDesfeita: original.chave, origemOriginal: original.origem };
    });
    avisar();
    return gravado;
  }
  async function registrarMarcador(sessaoId, origem, meta) {
    const db = await abrirDB();
    return tx(db, ["log"], "readwrite", async (t) => {
      const entrada = {
        ts: (/* @__PURE__ */ new Date()).toISOString(),
        sessaoId,
        chave: null,
        ean: null,
        delta: 0,
        origem,
        revertsId: null,
        ...meta
      };
      const id = await reqProm(t.objectStore("log").add(entrada));
      return { id, ...entrada };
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
  function uuid() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      const v = c === "x" ? r : r & 3 | 8;
      return v.toString(16);
    });
  }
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
  function tocarAlerta() {
    try {
      const ctx = tocarBip._ctx || (tocarBip._ctx = new (window.AudioContext || window.webkitAudioContext)());
      [0, 0.14].forEach((atraso) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.value = 420;
        gain.gain.setValueAtTime(1e-3, ctx.currentTime + atraso);
        gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + atraso + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, ctx.currentTime + atraso + 0.12);
        osc.connect(gain).connect(ctx.destination);
        osc.start(ctx.currentTime + atraso);
        osc.stop(ctx.currentTime + atraso + 0.13);
      });
    } catch (e) {
    }
  }
  function tocarVenda() {
    try {
      const ctx = tocarBip._ctx || (tocarBip._ctx = new (window.AudioContext || window.webkitAudioContext)());
      [[392, 0], [262, 0.13]].forEach(([freq, atraso]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.18, ctx.currentTime + atraso);
        gain.gain.exponentialRampToValueAtTime(1e-3, ctx.currentTime + atraso + 0.15);
        osc.connect(gain).connect(ctx.destination);
        osc.start(ctx.currentTime + atraso);
        osc.stop(ctx.currentTime + atraso + 0.16);
      });
    } catch (e) {
    }
  }
  function tocarBip(sucesso = true) {
    try {
      const ctx = tocarBip._ctx || (tocarBip._ctx = new (window.AudioContext || window.webkitAudioContext)());
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = sucesso ? 880 : 220;
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(1e-3, ctx.currentTime + 0.12);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch (e) {
    }
  }
  function escapar(texto) {
    return String(texto ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function distanciaEdicaoAteUm(a, b) {
    if (a === b) return true;
    const la = a.length;
    const lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    if (la === lb) {
      let diferencas = 0;
      for (let i2 = 0; i2 < la; i2++) {
        if (a[i2] !== b[i2]) {
          diferencas++;
          if (diferencas > 1) return false;
        }
      }
      return diferencas <= 1;
    }
    const menor = la < lb ? a : b;
    const maior = la < lb ? b : a;
    let i = 0;
    let j = 0;
    let pulos = 0;
    while (i < menor.length && j < maior.length) {
      if (menor[i] === maior[j]) {
        i++;
        j++;
      } else {
        j++;
        pulos++;
        if (pulos > 1) return false;
      }
    }
    return true;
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
    const nuvem = window.BipNuvem;
    const antigas = await nuvem.sessoesSemBalanco();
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
      await nuvem.parear(codigo, { deixarDeFora, manterBase });
      toast("Computador ligado ao balanço.", "");
      return true;
    } catch (e) {
      toast(e.message, "erro");
      return false;
    }
  }

  // js/src/parearLink.js
  function codigoDoLink() {
    const params = new URLSearchParams(location.hash.slice(1));
    const codigo = params.get("loja") || params.get("parear") || "";
    if (params.has("loja") || params.has("parear")) history.replaceState(null, "", location.pathname + location.search);
    return codigo.toUpperCase().replace(/[^A-Z0-9]/g, "");
  }
  async function ligarPeloLink(codigo, avisar2) {
    const nuvem = window.BipNuvem;
    if (!codigo) return;
    if (!nuvem || !nuvem.configurada) {
      avisar2({ tipo: "erro", texto: "A nuvem ainda não foi configurada neste app. Avise o gestor." });
      return;
    }
    await nuvem.pronto;
    if (nuvem.situacao.aparelho) {
      avisar2({ tipo: "ja", texto: "Este computador já está ligado à loja. Pode contar." });
      return;
    }
    avisar2({ tipo: "ligando", texto: "Ligando este computador à loja…" });
    const ok = await ligarComputador(codigo);
    if (ok) avisar2({ tipo: "ok", texto: "Computador ligado à loja. Pode começar a contar: a lista de produtos chega sozinha." });
    else avisar2({ tipo: "erro", texto: "Não consegui ligar. Confira a internet e peça ao gestor um link ou código novo.", repetir: () => ligarPeloLink(codigo, avisar2) });
  }

  // js/src/reconhecer.js
  function criarResolvedor(produtos = []) {
    const porCodigo = /* @__PURE__ */ new Map();
    const repetido = /* @__PURE__ */ new Set();
    produtos.forEach((p) => {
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

  // js/src/fontes.js
  var CHAVE_CONSOLIDACAO = "consolidacaoAtual";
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

  // js/src/ajustes.js
  async function ajustarItem(sessaoId, chave, valor, modo, meta) {
    const resultado = await definirQuantidadeManual(sessaoId, chave, valor, modo, meta);
    await mudarConfig("sessoesComAjuste", {}, (m) => ({ ...m, [sessaoId]: true }));
    return resultado;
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
  async function etapaSenha(nuvem) {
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
            if (!await nuvem.provarSenhaGerente(hash)) {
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
    const nuvem = window.BipNuvem;
    if (!nuvem || !nuvem.configurada || !nuvem.situacao.aparelho) {
      await aviso("Gerente: corrigir código", "Este computador ainda não está ligado à loja. Ligue na tela inicial (código ou link do dono) e tente de novo.");
      return null;
    }
    let status;
    try {
      status = await nuvem.statusGerente();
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
    if (!liberacao() && !await etapaSenha(nuvem)) return null;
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
        const r = await nuvem.gravarCorrecaoGerente({ hash, ean, sku: produto.sku, descricao: produto.descricao, operador: nome });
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

  // js/src/teclas.js
  var TECLAS_DO_APP = ["F2", "F8", "F12"];
  var CHAVE2 = "bipabip_tecla_perdida";
  var VALIDADE_MS = 7 * 24 * 60 * 60 * 1e3;
  function anotarTeclaPerdida(tecla) {
    try {
      localStorage.setItem(CHAVE2, JSON.stringify({ tecla, ts: Date.now() }));
    } catch (_) {
    }
  }
  function vigiarTeclas() {
    const baixadas = /* @__PURE__ */ new Set();
    window.addEventListener("keydown", (ev) => {
      if (TECLAS_DO_APP.includes(ev.key)) baixadas.add(ev.key);
    }, true);
    window.addEventListener("keyup", (ev) => {
      if (!TECLAS_DO_APP.includes(ev.key)) return;
      if (!baixadas.delete(ev.key)) {
        console.warn(`teclas: ${ev.key} não chegou ao app`);
        anotarTeclaPerdida(ev.key);
      }
    }, true);
  }

  // js/src/coleta.js
  var JANELA_REPETICAO_MS = 1e4;
  var LIMITE_REPETICAO = 15;
  var MAX_LINHAS_LISTA = 500;
  var SETORES_PADRAO = ["Depósito", "Loja", "Banho e Tosa", "Outros"];
  var maquina = nomeDispositivoPadrao();
  window.__bipOcupado = () => !views.contagem.classList.contains("hidden") || !views.finalizacao.classList.contains("hidden");
  var views = {
    sessao: document.getElementById("view-sessao"),
    contagem: document.getElementById("view-contagem"),
    finalizacao: document.getElementById("view-finalizacao"),
    concluido: document.getElementById("view-concluido")
  };
  function mostrarView(nome) {
    Object.entries(views).forEach(([k, el]) => el.classList.toggle("hidden", k !== nome));
    if (nome === "finalizacao" || nome === "concluido") window.scrollTo(0, 0);
    if (nome !== "contagem" && modoVenda) definirModoVenda(false, { silencioso: true });
  }
  var sessaoAtual = null;
  var pilhaDesfazer = [];
  var totalBipsAtivos = 0;
  var chavesComQtd = /* @__PURE__ */ new Set();
  var chavesDesconhecidas = /* @__PURE__ */ new Set();
  var itemAtualChave = null;
  var chaveMarcada = null;
  var resolverLocal = null;
  var historicoLeiturasPorEan = /* @__PURE__ */ new Map();
  var indiceEansConhecidos = [];
  var skusComCodigoRepetido = /* @__PURE__ */ new Set();
  var sugestaoPendente = null;
  var elementosListaItens = /* @__PURE__ */ new Map();
  var elInputLeitura = document.getElementById("inputLeitura");
  var elListaItens = document.getElementById("listaItensCorpo");
  var elListaItensVazia = document.getElementById("listaItensVazia");
  function atualizarItemNaLista(chave, item) {
    if (!chave) return;
    const entrada = elementosListaItens.get(chave);
    if (!item || item.qtd <= 0) {
      if (entrada) {
        entrada.linha.remove();
        elementosListaItens.delete(chave);
      }
      atualizarListaVazia();
      if (chave === chaveMarcada) {
        chaveMarcada = null;
        document.getElementById("painelMarcado").classList.add("hidden");
      }
      return;
    }
    const desconhecido = String(chave).startsWith("DESCONHECIDO:");
    const textoDescricao = textoDaLinha(chave, item);
    if (chave === chaveMarcada) desenharMarcado(item);
    if (entrada) {
      entrada.elQtd.textContent = `${item.qtd}x`;
      if (elListaItens.firstElementChild !== entrada.linha) {
        elListaItens.insertBefore(entrada.linha, elListaItens.firstElementChild);
      }
      atualizarListaVazia();
      return;
    }
    const linha = document.createElement("li");
    linha.className = "item-lista-linha" + (desconhecido ? " desconhecido" : "") + (chave === chaveMarcada ? " marcado" : "");
    linha.dataset.chave = chave;
    const elQtd = document.createElement("span");
    elQtd.className = "item-lista-qtd";
    elQtd.textContent = `${item.qtd}x`;
    const elDesc = document.createElement("span");
    elDesc.className = "item-lista-desc";
    elDesc.textContent = textoDescricao;
    elDesc.title = textoDescricao;
    linha.appendChild(elQtd);
    linha.appendChild(elDesc);
    elListaItens.insertBefore(linha, elListaItens.firstElementChild);
    elementosListaItens.set(chave, { linha, elQtd, elDesc });
    if (desconhecido) pintarDesconhecido(chave, { linha, elDesc });
    if (elementosListaItens.size > MAX_LINHAS_LISTA) {
      const ultimaLinha = elListaItens.lastElementChild;
      if (ultimaLinha) {
        elementosListaItens.delete(ultimaLinha.dataset.chave);
        ultimaLinha.remove();
      }
    }
    atualizarListaVazia();
  }
  function produtoReconhecido(chave) {
    if (!String(chave).startsWith("DESCONHECIDO:") || !resolverLocal) return null;
    return resolverLocal(codigoDoDesconhecido(chave)) || null;
  }
  function textoDaLinha(chave, item) {
    if (!String(chave).startsWith("DESCONHECIDO:")) return item.descricao || `SKU ${item.sku}`;
    const r = produtoReconhecido(chave);
    return r ? `${r.descricao || `SKU ${r.sku}`} (${r.sku}) — bipado antes da lista; já conta certo no Painel` : `Desconhecido: ${chave.replace("DESCONHECIDO:", "")}`;
  }
  function pintarDesconhecido(chave, { linha, elDesc }) {
    const r = produtoReconhecido(chave);
    const texto = r ? `${r.descricao || `SKU ${r.sku}`} (${r.sku}) — bipado antes da lista; já conta certo no Painel` : `Desconhecido: ${chave.replace("DESCONHECIDO:", "")}`;
    elDesc.textContent = texto;
    elDesc.title = texto;
    linha.classList.toggle("desconhecido", !r);
    linha.classList.toggle("reconhecido", !!r);
  }
  function contarDesconhecidos() {
    let n = 0;
    chavesDesconhecidas.forEach((c) => {
      if (!produtoReconhecido(c)) n++;
    });
    return n;
  }
  async function redesenharDesconhecidos() {
    elementosListaItens.forEach((entrada, chave) => {
      if (String(chave).startsWith("DESCONHECIDO:")) pintarDesconhecido(chave, entrada);
    });
    if (sessaoAtual) {
      atualizarContadores();
      if (itemAtualChave && String(itemAtualChave).startsWith("DESCONHECIDO:")) {
        const item = (await obterItensSessao(sessaoAtual.id)).find((i) => i.chave === itemAtualChave);
        if (item) atualizarPainelAtual(item);
      }
      if (chaveMarcada) {
        const item = (await obterItensSessao(sessaoAtual.id)).find((i) => i.chave === chaveMarcada);
        if (item) desenharMarcado(item);
      }
    }
  }
  function atualizarListaVazia() {
    elListaItensVazia.classList.toggle("hidden", elementosListaItens.size > 0);
  }
  function limparListaItens() {
    elListaItens.innerHTML = "";
    elementosListaItens = /* @__PURE__ */ new Map();
    atualizarListaVazia();
  }
  async function popularSetores() {
    const custom = await getConfig("setoresCustom", []);
    const select = document.getElementById("selectSetor");
    select.innerHTML = "";
    [...SETORES_PADRAO, ...custom].forEach((s) => {
      const op = document.createElement("option");
      op.value = s;
      op.textContent = s;
      select.appendChild(op);
    });
  }
  async function popularOperadores() {
    const todas = await listarSessoes({});
    const nomes = [...new Set(todas.map((s) => s.operador).filter(Boolean))];
    const datalist = document.getElementById("listaOperadores");
    datalist.innerHTML = nomes.map((n) => `<option value="${n.replace(/"/g, "&quot;")}">`).join("");
  }
  async function popularSessoesAbertas() {
    const abertas = await listarSessoes({ maquina, status: "aberta" });
    const pausadas = await listarSessoes({ maquina, status: "pausada" });
    const emAndamento = [...abertas, ...pausadas].sort((a, b) => new Date(b.inicio) - new Date(a.inicio));
    const div = document.getElementById("listaSessoesAbertas");
    if (emAndamento.length === 0) {
      div.innerHTML = '<p class="vazio-msg"><i class="ic ic-relogio" aria-hidden="true"></i>Nenhuma sessão em andamento. Preencha abaixo para começar.</p>';
      return;
    }
    div.innerHTML = emAndamento.map((s) => `
    <div class="row" style="align-items:center;border-bottom:1px solid var(--border);padding:0.6em 0">
      <div style="flex:2">
        <span class="pill ${s.status}">${s.status}</span>
        <b>${s.setor}</b> — ${s.operador}
        <div style="color:var(--text-dim);font-size:1rem">Início: ${formatarDataHora(s.inicio)}</div>
      </div>
      <button data-continuar="${s.id}" class="primary" style="flex:0 0 auto">Continuar</button>
      <button data-finalizar="${s.id}" class="danger" style="flex:0 0 auto">Finalizar</button>
    </div>
  `).join("");
    div.querySelectorAll("[data-continuar]").forEach((btn) => {
      btn.addEventListener("click", () => entrarNaSessao(btn.getAttribute("data-continuar")));
    });
  }
  function pedirNomeSetor() {
    return abrirModal(`
    <h3>Novo setor</h3>
    <div class="field"><label for="novoSetorNome">Nome do setor</label><input type="text" id="novoSetorNome" autocomplete="off"></div>
    <div class="row">
      <button data-acao="nao" class="ghost">Cancelar</button>
      <button data-acao="sim" class="primary">Adicionar</button>
    </div>
  `, {
      onAbrir(overlay, fechar) {
        const campo = overlay.querySelector("#novoSetorNome");
        overlay.querySelector('[data-acao="sim"]').addEventListener("click", () => fechar(campo.value));
        overlay.querySelector('[data-acao="nao"]').addEventListener("click", () => fechar(null));
        campo.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            fechar(campo.value);
          }
        });
        campo.focus();
      }
    });
  }
  document.getElementById("btnNovoSetor").addEventListener("click", async () => {
    const nome = await pedirNomeSetor();
    if (!nome || !nome.trim()) return;
    const custom = await getConfig("setoresCustom", []);
    if (!custom.includes(nome.trim())) {
      custom.push(nome.trim());
      await setConfig("setoresCustom", custom);
    }
    await popularSetores();
    document.getElementById("selectSetor").value = nome.trim();
  });
  document.getElementById("btnIniciarSessao").addEventListener("click", async () => {
    const operador = document.getElementById("inputOperador").value.trim();
    const setor = document.getElementById("selectSetor").value;
    if (!operador) {
      toast("Informe o nome do operador.", "erro");
      return;
    }
    if (!setor) {
      toast("Selecione um setor.", "erro");
      return;
    }
    const modoQtdManualPadrao = await getConfig("modoQtdManualPadrao", "substituir");
    const sessao = {
      id: uuid(),
      setor,
      operador,
      maquina,
      inicio: agoraISO(),
      fim: null,
      status: "aberta",
      modoQtdManualPadrao
    };
    await criarSessao(sessao);
    await setConfig("ultimaContagem", { operador, setor });
    await entrarNaSessao(sessao.id);
  });
  async function entrarNaSessao(sessaoId) {
    const sessao = await obterSessao(sessaoId);
    if (!sessao) {
      toast("Sessão não encontrada.", "erro");
      return;
    }
    if (sessao.status === "finalizada") {
      toast("Esta sessão já foi finalizada.", "erro");
      return;
    }
    sessaoAtual = sessao;
    if (sessao.status === "pausada") {
      await atualizarSessao(sessao.id, { status: "aberta" });
      sessaoAtual.status = "aberta";
    }
    const log = await obterLogSessao(sessaoId);
    pilhaDesfazer = [];
    totalBipsAtivos = 0;
    for (const r of log) {
      if (r.origem === "bip" || r.origem === "manual") {
        pilhaDesfazer.push(r.id);
        if (r.origem === "bip") totalBipsAtivos++;
      } else if (r.origem === "undo") {
        pilhaDesfazer.pop();
        const original = log.find((x) => x.id === r.revertsId);
        if (original && original.origem === "bip") totalBipsAtivos--;
      }
    }
    const ultimaLeituraValida = [...log].reverse().find((r) => r.origem === "bip" || r.origem === "manual");
    itemAtualChave = ultimaLeituraValida ? ultimaLeituraValida.chave : null;
    const itens = itensEmTexto(await obterItensSessao(sessaoId));
    chavesComQtd = new Set(itens.filter((i) => i.qtd > 0).map((i) => i.chave));
    chavesDesconhecidas = new Set([...chavesComQtd].filter((c) => String(c).startsWith("DESCONHECIDO:")));
    chaveMarcada = null;
    document.getElementById("painelMarcado").classList.add("hidden");
    await carregarIndiceDaBase();
    limparListaItens();
    const itensPorChave = new Map(itens.filter((i) => i.qtd > 0).map((i) => [i.chave, i]));
    const ordemRecente = [];
    const chavesVistas = /* @__PURE__ */ new Set();
    for (let i = log.length - 1; i >= 0; i--) {
      const chave = log[i].chave;
      if (chave && !chavesVistas.has(chave) && itensPorChave.has(chave)) {
        chavesVistas.add(chave);
        ordemRecente.push(chave);
      }
    }
    for (let i = ordemRecente.length - 1; i >= 0; i--) {
      atualizarItemNaLista(ordemRecente[i], itensPorChave.get(ordemRecente[i]));
    }
    historicoLeiturasPorEan = /* @__PURE__ */ new Map();
    sugestaoPendente = null;
    document.getElementById("cardSugestaoEan").classList.add("hidden");
    document.getElementById("painelAtual").classList.remove("alerta-repeticao");
    document.getElementById("avisoRepeticao").classList.add("hidden");
    document.getElementById("hdrSetor").textContent = sessao.setor;
    document.getElementById("hdrOperador").textContent = sessao.operador;
    document.getElementById("hdrMaquina").textContent = `Dispositivo: ${maquina}`;
    atualizarContadores();
    if (itemAtualChave) {
      const item = itens.find((i) => i.chave === itemAtualChave);
      if (item) atualizarPainelAtual(item);
    } else {
      document.getElementById("painelEan").textContent = "Aguardando primeira leitura…";
      document.getElementById("painelDescricao").textContent = "—";
      document.getElementById("painelSku").textContent = "";
      document.getElementById("painelQtd").textContent = "0";
    }
    mostrarView("contagem");
    if (modoVenda) definirModoVenda(false, { silencioso: true });
    await carregarVendasDaSessao();
    elInputLeitura.value = "";
    elInputLeitura.focus();
  }
  async function carregarIndiceDaBase() {
    const [produtos, correcoes] = await Promise.all([obterTodosProdutos(), listarCorrecoes()]);
    skusComCodigoRepetido = new Set(produtos.filter((p) => p.codigoRepetido).map((p) => p.sku));
    const daBase = produtos.filter((p) => !p.ean.startsWith("SEM-EAN:")).map((p) => ({ ean: p.ean, sku: p.sku, descricao: p.descricao }));
    const codigosDaBase = new Set(daBase.map((p) => p.ean));
    const nomePorSku = new Map(produtos.map((p) => [p.sku, p.descricao]));
    indiceEansConhecidos = [
      ...daBase,
      // a base tem prioridade (igual ao registrarLeitura); o nome vem do produto atual quando existe
      ...correcoes.filter((c) => !codigosDaBase.has(c.ean)).map((c) => ({ ean: c.ean, sku: c.sku, descricao: nomePorSku.get(c.sku) || c.descricao }))
    ];
    resolverLocal = criarResolvedor(indiceEansConhecidos);
  }
  var aguardandoLista = () => indiceEansConhecidos.length === 0;
  var avisarSobreBase = () => renderizarStatusBase([document.getElementById("avisoBaseSessao"), document.getElementById("avisoBaseContagem")], { somenteProblemas: true });
  window.addEventListener("bip:base", async () => {
    await carregarIndiceDaBase();
    await redesenharDesconhecidos();
    await avisarSobreBase();
    toast("Lista de produtos atualizada pelo gestor.", "");
  });
  window.addEventListener("bip:correcoes", async () => {
    await carregarIndiceDaBase();
    await redesenharDesconhecidos();
  });
  async function conferirBalanco() {
    const balanco = window.BipNuvem && window.BipNuvem.situacao.aparelho && window.BipNuvem.situacao.balanco;
    const s = balanco && sessaoAtual ? await obterSessao(sessaoAtual.id) : null;
    document.getElementById("avisoBalancoAntigo").classList.toggle("hidden", !(s && s.balancoId && s.balancoId !== balanco.balancoId));
  }
  window.addEventListener("bip:nuvem", conferirBalanco);
  window.addEventListener("bip:nuvem", () => {
    const n = window.BipNuvem && window.BipNuvem.situacao;
    document.getElementById("avisoRegrasVendas").classList.toggle("hidden", !(n && n.regrasAntigas));
  });
  function metaAtual() {
    return { setor: sessaoAtual.setor, operador: sessaoAtual.operador, maquina };
  }
  function atualizarContadores() {
    document.getElementById("totalBips").textContent = totalBipsAtivos;
    document.getElementById("totalUnicos").textContent = chavesComQtd.size;
    document.getElementById("totalDesconhecidos").textContent = contarDesconhecidos();
  }
  function marcarPainel(estado) {
    const painel = document.getElementById("painelAtual");
    painel.classList.toggle("lido-ok", estado === "ok");
    painel.classList.toggle("lido-desconhecido", estado === "desconhecido");
    document.getElementById("painelStatus").textContent = estado === "ok" ? "Produto reconhecido" : estado === "desconhecido" ? aguardandoLista() ? "Aguardando a lista de produtos" : "Código desconhecido" : "";
  }
  function atualizarPainelAtual(item) {
    const bruto = String(item.chave).startsWith("DESCONHECIDO:");
    const reconhecido = bruto ? produtoReconhecido(item.chave) : null;
    const desconhecido = bruto && !reconhecido;
    document.getElementById("painelEan").textContent = item.ean ? `EAN: ${item.ean}` : "";
    document.getElementById("painelDescricao").textContent = reconhecido ? `${reconhecido.descricao || `SKU ${reconhecido.sku}`} — bipado antes da lista; já conta certo no Painel` : desconhecido ? aguardandoLista() ? "Aguardando a lista de produtos: será reconhecido sozinho" : "EAN não cadastrado na base" : item.descricao || "(sem descrição)";
    document.getElementById("painelSku").textContent = reconhecido ? `SKU: ${reconhecido.sku}` : desconhecido ? `Desconhecido: ${item.chave.replace("DESCONHECIDO:", "")}` : `SKU: ${item.sku}`;
    const qtdEl = document.getElementById("painelQtd");
    qtdEl.textContent = item.qtd;
    qtdEl.classList.toggle("desconhecido", desconhecido);
    marcarPainel(desconhecido ? "desconhecido" : "ok");
    document.getElementById("btnGerenteCorrigir").classList.toggle("hidden", !desconhecido || aguardandoLista());
    document.getElementById("avisoCodigoRepetido").classList.toggle("hidden", desconhecido || !skusComCodigoRepetido.has(item.sku));
  }
  function verificarRepeticaoAnormal(ean) {
    const agora = Date.now();
    const lista = (historicoLeiturasPorEan.get(ean) || []).filter((t) => agora - t < JANELA_REPETICAO_MS);
    lista.push(agora);
    historicoLeiturasPorEan.set(ean, lista);
    const painel = document.getElementById("painelAtual");
    const aviso2 = document.getElementById("avisoRepeticao");
    if (lista.length > LIMITE_REPETICAO) {
      painel.classList.add("alerta-repeticao");
      document.getElementById("painelStatus").textContent = "Leitura repetida — confira";
      aviso2.classList.remove("hidden");
      tocarAlerta();
    } else {
      painel.classList.remove("alerta-repeticao");
      aviso2.classList.add("hidden");
    }
  }
  function buscarSugestaoProximaEan(eanDigitado) {
    return indiceEansConhecidos.find((p) => distanciaEdicaoAteUm(eanDigitado, p.ean)) || null;
  }
  function mostrarSugestao(eanDigitado, sugestao, logId) {
    sugestaoPendente = { eanDigitado, sugestao, logId };
    document.getElementById("sugestaoTexto").textContent = `${sugestao.ean} — ${sugestao.descricao || sugestao.sku}`;
    document.getElementById("cardSugestaoEan").classList.remove("hidden");
  }
  function esconderSugestao() {
    sugestaoPendente = null;
    document.getElementById("cardSugestaoEan").classList.add("hidden");
  }
  document.getElementById("btnIgnorarSugestao").addEventListener("click", esconderSugestao);
  document.getElementById("btnAceitarSugestao").addEventListener("click", async () => {
    if (!sugestaoPendente) return;
    const { sugestao, logId } = sugestaoPendente;
    esconderSugestao();
    if (pilhaDesfazer.length > 0 && pilhaDesfazer[pilhaDesfazer.length - 1] === logId) {
      await executarDesfazer();
    }
    await processarLeitura(sugestao.ean);
    toast("Corrigido para o item sugerido.", "");
  });
  async function processarLeitura(eanBruto) {
    const ean = eanBruto.trim();
    if (!ean) return;
    if (sugestaoPendente) esconderSugestao();
    try {
      const resultado = await registrarLeitura(sessaoAtual.id, ean, metaAtual());
      pilhaDesfazer.push(resultado.logId);
      totalBipsAtivos++;
      if (resultado.novaQtd === 1) chavesComQtd.add(resultado.chave);
      if (resultado.desconhecido) chavesDesconhecidas.add(resultado.chave);
      itemAtualChave = resultado.chave;
      atualizarPainelAtual({
        chave: resultado.chave,
        ean: resultado.ean,
        sku: resultado.sku,
        descricao: resultado.descricao,
        qtd: resultado.novaQtd
      });
      atualizarContadores();
      atualizarItemNaLista(resultado.chave, { qtd: resultado.novaQtd, sku: resultado.sku, descricao: resultado.descricao });
      tocarBip(true);
      verificarRepeticaoAnormal(ean);
      if (resultado.viaVariacao) toast("Produto achado pela variação do zero à esquerda do código.", "aviso");
      if (resultado.desconhecido) {
        toast(aguardandoLista() ? `Código ${ean} guardado: a lista de produtos ainda não chegou. Ele é reconhecido sozinho quando ela chegar.` : `EAN ${ean} não encontrado na base — registrado como desconhecido.`, "aviso");
        const sugestao = buscarSugestaoProximaEan(ean);
        if (sugestao) mostrarSugestao(ean, sugestao, resultado.logId);
        else esconderSugestao();
      } else {
        esconderSugestao();
      }
    } catch (e) {
      tocarBip(false);
      toast("Erro ao registrar leitura: " + e.message, "erro");
    }
  }
  elInputLeitura.addEventListener("keydown", async (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      const valor = elInputLeitura.value;
      elInputLeitura.value = "";
      if (modoVenda) await processarVenda(valor);
      else await processarLeitura(valor);
    } else if (ev.key === "Backspace" && elInputLeitura.value === "") {
      ev.preventDefault();
      if (modoVenda) await executarDesfazerVenda();
      else await executarDesfazer();
    }
  });
  function focarLeituraSemRolar() {
    elInputLeitura.focus({ preventScroll: true });
  }
  elInputLeitura.addEventListener("blur", () => {
    if (!views.contagem.classList.contains("hidden")) {
      setTimeout(() => {
        if (!document.querySelector(".modal-overlay") && !(document.activeElement && document.activeElement.hasAttribute("data-livre"))) focarLeituraSemRolar();
      }, 50);
    }
  });
  async function executarDesfazer() {
    if (pilhaDesfazer.length === 0) {
      toast("Nada para desfazer.", "aviso");
      return;
    }
    if (sugestaoPendente && pilhaDesfazer[pilhaDesfazer.length - 1] !== sugestaoPendente.logId) esconderSugestao();
    const ultimoId = pilhaDesfazer.pop();
    try {
      const resultado = await desfazerUltimaLeitura(sessaoAtual.id, ultimoId, metaAtual());
      const itens = await obterItensSessao(sessaoAtual.id);
      const item = itens.find((i) => i.chave === resultado.chaveDesfeita);
      const novaQtd = item ? item.qtd : 0;
      if (novaQtd <= 0) {
        chavesComQtd.delete(resultado.chaveDesfeita);
        chavesDesconhecidas.delete(resultado.chaveDesfeita);
      } else {
        chavesComQtd.add(resultado.chaveDesfeita);
        if (String(resultado.chaveDesfeita).startsWith("DESCONHECIDO:")) chavesDesconhecidas.add(resultado.chaveDesfeita);
      }
      if (resultado.origemOriginal === "bip") totalBipsAtivos--;
      itemAtualChave = resultado.chaveDesfeita;
      if (item) atualizarPainelAtual(item);
      atualizarContadores();
      atualizarItemNaLista(resultado.chaveDesfeita, item);
      toast("Última leitura desfeita.", "");
    } catch (e) {
      toast("Erro ao desfazer: " + e.message, "erro");
    }
  }
  document.getElementById("btnDesfazer").addEventListener("click", () => modoVenda ? executarDesfazerVenda() : executarDesfazer());
  async function abrirModalQtdManual() {
    if (modoVenda) {
      elQtdVenda.focus();
      elQtdVenda.select();
      return;
    }
    if (!itemAtualChave) {
      toast("Nenhum item selecionado ainda.", "aviso");
      return;
    }
    await ajustarQuantidade(itemAtualChave);
  }
  async function ajustarQuantidade(chaveItem) {
    if (sugestaoPendente) esconderSugestao();
    const itens = await obterItensSessao(sessaoAtual.id);
    const item = itens.find((i) => i.chave === chaveItem) || { qtd: 0, chave: chaveItem };
    const modoPadrao = sessaoAtual.modoQtdManualPadrao || "substituir";
    const valor = await abrirModal(`
    <h3>Quantidade manual</h3>
    <p style="color:var(--text-dim)">Item atual: <b>${item.descricao || item.chave}</b> (qtd. atual: ${item.qtd})</p>
    <div class="field">
      <label>Modo</label>
      <select id="mqModo">
        <option value="substituir" ${modoPadrao === "substituir" ? "selected" : ""}>Substituir quantidade total</option>
        <option value="somar" ${modoPadrao === "somar" ? "selected" : ""}>Somar à quantidade atual</option>
      </select>
    </div>
    <div class="field">
      <label>Valor</label>
      <input type="number" id="mqValor" value="${item.qtd}" autofocus>
    </div>
    <div class="row">
      <button data-acao="cancelar" class="ghost">Cancelar</button>
      <button data-acao="confirmar" class="primary">Aplicar</button>
    </div>
  `, {
      onAbrir(overlay, fechar) {
        const input = overlay.querySelector("#mqValor");
        input.focus();
        input.select();
        overlay.querySelector('[data-acao="cancelar"]').addEventListener("click", () => fechar(null));
        overlay.querySelector('[data-acao="confirmar"]').addEventListener("click", () => {
          fechar({ valor: Number(overlay.querySelector("#mqValor").value), modo: overlay.querySelector("#mqModo").value });
        });
        input.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            overlay.querySelector('[data-acao="confirmar"]').click();
          }
        });
      }
    });
    if (!valor || Number.isNaN(valor.valor)) return;
    await aplicarAjuste(chaveItem, valor.valor, valor.modo);
    toast("Quantidade manual aplicada.", "");
  }
  async function aplicarAjuste(chaveItem, valor, modo) {
    const resultado = await ajustarItem(sessaoAtual.id, chaveItem, valor, modo, metaAtual());
    pilhaDesfazer.push(resultado.logId);
    const itens2 = await obterItensSessao(sessaoAtual.id);
    const item2 = itens2.find((i) => i.chave === chaveItem) || { chave: chaveItem, qtd: 0, sku: null, descricao: "", ean: null };
    if (item2.qtd > 0) {
      chavesComQtd.add(chaveItem);
      if (String(chaveItem).startsWith("DESCONHECIDO:")) chavesDesconhecidas.add(chaveItem);
    } else {
      chavesComQtd.delete(chaveItem);
      chavesDesconhecidas.delete(chaveItem);
    }
    if (chaveItem === itemAtualChave || !itemAtualChave) {
      itemAtualChave = chaveItem;
      atualizarPainelAtual(item2);
    }
    atualizarContadores();
    atualizarItemNaLista(chaveItem, item2);
    return item2;
  }
  document.getElementById("btnQtdManual").addEventListener("click", () => abrirModalQtdManual());
  async function marcarPausa() {
    await registrarMarcador(sessaoAtual.id, "pausa", metaAtual());
    const banner = document.getElementById("bannerPausa");
    banner.classList.remove("hidden");
    toast("Pausa marcada no log. A contagem continua liberada.", "");
    setTimeout(() => banner.classList.add("hidden"), 4e3);
  }
  document.getElementById("btnPausa").addEventListener("click", marcarPausa);
  var emTexto = (v) => String(v ?? "");
  var itensEmTexto = (itens) => itens.map((i) => ({ ...i, sku: emTexto(i.sku), ean: emTexto(i.ean), descricao: emTexto(i.descricao) }));
  async function irParaChecagem() {
    if (finalizandoSemResumo) return;
    console.log("finalizar: início");
    armarVigiaDoResumo();
    try {
      await montarChecagem();
      desarmarVigiaDoResumo();
    } catch (erro) {
      desarmarVigiaDoResumo();
      await avisarErroFinalizacao(erro);
    }
  }
  var PRAZO_RESUMO_MS = 3e3;
  var vigiaResumo = null;
  var fecharAvisoDemora = null;
  function armarVigiaDoResumo() {
    if (vigiaResumo || fecharAvisoDemora || avisoFinalizacaoAberto) return;
    vigiaResumo = setTimeout(avisarDemora, PRAZO_RESUMO_MS);
  }
  function desarmarVigiaDoResumo() {
    clearTimeout(vigiaResumo);
    vigiaResumo = null;
    if (fecharAvisoDemora) fecharAvisoDemora("pronto");
  }
  async function avisarDemora() {
    vigiaResumo = null;
    if (views.contagem.classList.contains("hidden")) return;
    console.warn("finalizar: a tela de resumo está demorando");
    const escolha = await perguntar(`
    <div class="aviso-base atencao aviso-grande" role="alert">A tela de resumo está demorando.</div>
    <p class="detalhe-tecnico">A contagem está salva neste computador.</p>
    <div class="row">
      <button data-acao="esperar" class="ghost">Esperar</button>
      <button data-acao="finalizar" class="danger">Finalizar mesmo assim</button>
    </div>
  `, (fechar) => {
      fecharAvisoDemora = fechar;
    });
    fecharAvisoDemora = null;
    if (escolha === "finalizar") await finalizarSemResumo();
    else if (escolha !== "pronto") armarVigiaDoResumo();
  }
  async function montarChecagem() {
    if (sugestaoPendente) esconderSugestao();
    const itens = itensEmTexto((await obterItensSessao(sessaoAtual.id)).filter((i) => i.qtd !== 0));
    console.log(`finalizar: itens lidos (${itens.length})`);
    const skus = itens.filter((i) => !ehDesconhecido(i.chave)).sort((a, b) => String(a.sku ?? "").localeCompare(String(b.sku ?? "")));
    const todosDesconhecidos = itens.filter((i) => ehDesconhecido(i.chave));
    const desconhecidos = todosDesconhecidos.filter((i) => !produtoReconhecido(i.chave));
    document.getElementById("chkTotalSkus").textContent = skus.length;
    document.getElementById("chkTotalUnidades").textContent = skus.reduce((s, i) => s + (Number(i.qtd) || 0), 0);
    document.getElementById("chkTotalDesconhecidos").textContent = desconhecidos.length;
    document.getElementById("tabelaItens").innerHTML = skus.map((i) => `<tr><td>${escapar(i.sku || "(sem SKU)")}</td><td>${escapar(i.descricao)}</td><td>${escapar(i.qtd)}</td></tr>`).join("") || '<tr><td colspan="3" style="color:var(--text-dim)">Nenhum item contado.</td></tr>';
    document.getElementById("tabelaDesconhecidos").innerHTML = todosDesconhecidos.map((i) => {
      const r = produtoReconhecido(i.chave);
      return `<tr><td>${escapar(i.ean || codigoDoDesconhecido(i.chave))}${r ? `<br><small style="color:var(--ok)">já reconhecido: ${escapar(r.descricao || r.sku)} (${escapar(r.sku)})</small>` : ""}</td><td>${escapar(i.qtd)}</td></tr>`;
    }).join("") || '<tr><td colspan="2" style="color:var(--text-dim)">Nenhum desconhecido.</td></tr>';
    console.log("finalizar: resumo montado");
    if (sessaoAtual.status === "finalizada") return;
    mostrarView("finalizacao");
  }
  var avisoFinalizacaoAberto = false;
  async function avisarErroFinalizacao(erro) {
    console.error("finalizar:", erro);
    if (avisoFinalizacaoAberto) return;
    avisoFinalizacaoAberto = true;
    const escolha = await perguntar(`
    <div class="aviso-base erro aviso-grande" role="alert">Deu um erro ao finalizar. A contagem está salva neste computador.</div>
    <p class="detalhe-tecnico">Detalhe técnico: ${escapar(erro && erro.message || erro)}</p>
    <div class="row">
      <button data-acao="voltar" class="ghost">Voltar</button>
      <button data-acao="finalizar" class="danger">Finalizar mesmo assim</button>
    </div>
  `);
    avisoFinalizacaoAberto = false;
    if (escolha === "finalizar") await finalizarSemResumo();
    else if (!views.contagem.classList.contains("hidden")) elInputLeitura.focus();
  }
  var finalizandoSemResumo = false;
  async function finalizarSemResumo() {
    if (finalizandoSemResumo) return;
    finalizandoSemResumo = true;
    toast("Finalizando a contagem…", "");
    try {
      await marcarFinalizada();
      await concluir();
    } catch (erro) {
      console.error("finalizar mesmo assim:", erro);
      if (sessaoAtual.status !== "finalizada") {
        toast("Não foi possível finalizar. A contagem continua salva: feche o app, abra de novo e tente outra vez.", "erro");
        return;
      }
      mostrarView("concluido");
      document.getElementById("concluidoTitulo").textContent = "Sessão finalizada";
      document.getElementById("concluidoTexto").textContent = "A contagem está salva neste computador. Se o gestor não a receber, avise-o.";
    } finally {
      finalizandoSemResumo = false;
    }
  }
  async function marcarFinalizada() {
    if (sessaoAtual.status === "finalizada") return;
    sessaoAtual.fim = await marcarSessaoFinalizada(sessaoAtual.id);
    sessaoAtual.status = "finalizada";
  }
  aoAcionar("#btnFinalizar", () => irParaChecagem());
  aoAcionar("[data-finalizar]", async (el) => {
    if (await finalizarPelaLista(el.getAttribute("data-finalizar"))) await popularSessoesAbertas();
  });
  vigiarTeclas();
  document.getElementById("btnVoltarContagem").addEventListener("click", () => {
    mostrarView("contagem");
    elInputLeitura.focus();
  });
  async function confirmarFinalizacao() {
    try {
      const resposta = await perguntar(`
      <h3>Finalizar sessão? Depois disso ela vira somente leitura.</h3>
      <div class="row">
        <button data-acao="nao" class="ghost">Cancelar</button>
        <button data-acao="sim" class="primary">Confirmar</button>
      </div>
    `);
      if (resposta !== "sim") return;
      await marcarFinalizada();
      await concluir();
    } catch (erro) {
      await avisarErroFinalizacao(erro);
    }
  }
  async function concluir() {
    const nuvem = window.BipNuvem;
    const ligado = !!(nuvem && nuvem.situacao.aparelho);
    const titulo = document.getElementById("concluidoTitulo");
    const texto = document.getElementById("concluidoTexto");
    const botao = document.getElementById("btnBaixarZip");
    mostrarView("concluido");
    if (!ligado) {
      titulo.textContent = "Sessão finalizada";
      texto.textContent = "Gerando o arquivo…";
      if (await comPrazo(exportarArquivosSessao(sessaoAtual)) === SEM_RESPOSTA) {
        texto.textContent = "Não consegui gerar o arquivo .zip agora. A contagem está salva; baixe depois no Histórico.";
        botao.textContent = "Tentar baixar o .zip";
        return;
      }
      titulo.textContent = "Sessão finalizada e exportada";
      texto.textContent = "O arquivo .zip desta sessão foi baixado. Envie para o computador do gestor.";
      botao.textContent = "Baixar o .zip de novo";
      return;
    }
    titulo.textContent = "Sessão finalizada";
    texto.textContent = "Enviando para o painel do gestor…";
    botao.textContent = "Baixar .zip (plano B, sem internet)";
    const enviado = await comPrazo(nuvem.aguardarEnvio(sessaoAtual.id));
    texto.textContent = enviado === true ? "Contagem enviada ao painel do gestor. Não precisa fazer mais nada." : enviado === SEM_RESPOSTA ? "O envio ao gestor ficou pendente: o banco deste computador não respondeu a tempo. A contagem está salva; deixe o app aberto e avise o gestor." : "Sem internet agora. A contagem está salva e será enviada sozinha quando a conexão voltar (deixe o app aberto). Se não houver internet hoje, baixe o .zip e entregue ao gestor.";
  }
  document.getElementById("btnBaixarZip").addEventListener("click", () => exportarArquivosSessao(sessaoAtual));
  aoAcionar("#btnConfirmarFinalizar", () => confirmarFinalizacao());
  var modoVenda = false;
  var vendasSessao = [];
  var vendaPendente = null;
  var $ = (id) => document.getElementById(id);
  var elQtdVenda = $("inputQtdVenda");
  var elCupom = $("inputCupom");
  var MAX_LINHAS_VENDAS = 60;
  var fmt = (n) => (Number(n) || 0).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  async function carregarVendasDaSessao() {
    vendasSessao = sessaoAtual ? vendasAtivas(await obterVendasSessao(sessaoAtual.id)) : [];
    desenharVendas();
    const visiveis = vendasSessao.slice(-MAX_LINHAS_VENDAS);
    const estados = /* @__PURE__ */ new Map();
    for (const v of visiveis) {
      if (!estados.has(v.chave)) estados.set(v.chave, await situacaoDoItem(v.chave).catch(() => null));
      const st = estados.get(v.chave);
      if (st) v.contadoTexto = `contado até agora${st.fonte === "local" ? " neste computador" : ""}: ${fmt(st.contado)}`;
    }
    desenharVendas();
  }
  function nomeDaVenda(v) {
    return ehDesconhecido(v.chave) ? `Desconhecido: ${codigoDoDesconhecido(v.chave)}` : v.descricao || `SKU ${v.sku}`;
  }
  function desenharVendas() {
    const total = vendasSessao.reduce((a, v) => a + v.qtd, 0);
    $("totalVendas").textContent = fmt(total);
    $("boxVendas").classList.toggle("hidden", !modoVenda && vendasSessao.length === 0);
    $("resumoVendas").textContent = `${fmt(total)} unidade(s) em ${vendasSessao.length} registro(s). Cada uma já foi descontada da contagem.`;
    $("listaVendasVazia").classList.toggle("hidden", vendasSessao.length > 0);
    const lista = $("listaVendasCorpo");
    lista.innerHTML = "";
    vendasSessao.slice(-MAX_LINHAS_VENDAS).reverse().forEach((v) => {
      const li = document.createElement("li");
      li.className = "item-lista-linha";
      li.dataset.id = v.id;
      const qtd = document.createElement("span");
      qtd.className = "item-lista-qtd";
      qtd.textContent = `−${fmt(v.qtd)}`;
      const desc = document.createElement("span");
      desc.className = "item-lista-desc venda-desc";
      desc.textContent = `${nomeDaVenda(v)}${v.cupom ? ` · cupom ${v.cupom}` : ""}`;
      desc.title = desc.textContent;
      const sub = document.createElement("small");
      sub.className = "venda-contado";
      sub.textContent = v.contadoTexto || "";
      desc.appendChild(sub);
      li.append(qtd, desc);
      lista.appendChild(li);
    });
  }
  function definirModoVenda(ligado, { silencioso = false } = {}) {
    modoVenda = !!ligado;
    document.body.classList.toggle("modo-venda", modoVenda);
    $("faixaVenda").classList.toggle("hidden", !modoVenda);
    $("blocoVenda").classList.toggle("hidden", !modoVenda);
    $("cardVendas").classList.toggle("hidden", !modoVenda);
    $("cardItensContados").classList.toggle("hidden", modoVenda);
    $("painelAtual").classList.toggle("hidden", modoVenda);
    $("btnQtdManual").classList.toggle("hidden", modoVenda);
    $("btnModoVenda").classList.toggle("hidden", modoVenda);
    $("rotuloDesfazer").textContent = modoVenda ? "Desfazer venda (Backspace)" : "Desfazer última (Backspace)";
    elInputLeitura.placeholder = modoVenda ? "Bipe ou digite o código ou SKU do cupom…" : "Bipe o EAN…";
    if (!modoVenda) cancelarVendaPendente({ silencioso: true });
    desenharVendas();
    if (!silencioso) {
      if (modoVenda) {
        tocarVenda();
        toast("MODO VENDA ligado: o que for bipado será DESCONTADO da contagem.", "aviso");
      } else {
        tocarBip(true);
        toast("Voltou para a contagem normal.", "");
      }
      elInputLeitura.focus();
    }
  }
  $("btnModoVenda").addEventListener("click", () => definirModoVenda(true));
  $("btnSairVenda").addEventListener("click", () => definirModoVenda(false));
  var ehGestorPC = null;
  var consolidadoCache = { em: 0, dados: null };
  async function consolidadoParaAviso() {
    if (ehGestorPC === null) ehGestorPC = !!await getConfig("nuvemGestor", false);
    if (!ehGestorPC) return null;
    if (Date.now() - consolidadoCache.em < 1e4) return consolidadoCache.dados;
    const c = await carregarConsolidadoAutomatico().catch(() => null);
    consolidadoCache = { em: Date.now(), dados: c ? aplicarVendas(c.sessoes) : null };
    return consolidadoCache.dados;
  }
  async function situacaoDoItem(chave) {
    const todos = ehDesconhecido(chave) ? null : await consolidadoParaAviso();
    if (todos) return { contado: todos.contado.get(chave) || 0, vendido: todos.vendido.get(chave) || 0, fonte: "consolidado" };
    const registros = await vendasDaChave(chave);
    return { contado: await contadoLocal(chave), vendido: registros.reduce((a, r) => a + r.qtd, 0), fonte: "local" };
  }
  async function avisosDaVenda(ident, qtd, cupom) {
    const avisos = [];
    if (ident.desconhecido) avisos.push(`O código ${ident.ean} não está na lista de produtos. A venda fica registrada como "desconhecido" e aparece no consolidado.`);
    if (ident.codigoRepetido) avisos.push("Este código de barras está repetido no cadastro: confira se é o produto certo.");
    const st = await situacaoDoItem(ident.chave);
    const onde = st.fonte === "local" ? " neste computador" : "";
    if (!ident.desconhecido) {
      if (!(st.contado > 0)) avisos.push(`Ainda não há contagem deste item${onde}. A venda fica registrada e será descontada quando houver.`);
      else if (st.vendido + qtd > st.contado) avisos.push(`A quantidade vendida (${fmt(st.vendido + qtd)} no total) é maior que a contada${onde} (${fmt(st.contado)}). O Final fica em 0 e o item vai para a lista de conferência.`);
    }
    if (cupom) {
      const mesmos = vendasAtivas(await vendasDaChave(ident.chave)).filter((r) => r.cupom === cupom);
      if (mesmos.length) avisos.push(`Este cupom já foi lançado para este produto (${fmt(mesmos.reduce((a, r) => a + r.qtd, 0))} un.). Registrar de novo?`);
    }
    return avisos;
  }
  function cancelarVendaPendente({ silencioso = false } = {}) {
    if (!vendaPendente) return;
    vendaPendente = null;
    $("avisoVenda").classList.add("hidden");
    if (!silencioso) {
      toast("Venda NÃO registrada.", "");
      elInputLeitura.focus();
    }
  }
  async function gravarVenda({ ident, qtd, cupom }) {
    const registro2 = await registrarVenda(sessaoAtual.id, ident, { qtd, cupom, ...metaAtual() });
    vendasSessao.push(registro2);
    tocarVenda();
    $("vendaStatus").textContent = "Venda registrada";
    $("painelVenda").classList.add("lido-ok");
    $("vendaDescricao").textContent = ident.desconhecido ? "Código que não está na lista" : ident.descricao || "(sem descrição)";
    $("vendaSku").textContent = ident.desconhecido ? `Desconhecido: ${ident.ean}` : `SKU: ${ident.sku}${cupom ? ` · cupom ${cupom}` : ""}`;
    $("vendaQtd").textContent = `−${fmt(qtd)}`;
    $("vendaContado").textContent = "";
    elQtdVenda.value = "1";
    desenharVendas();
    if (ident.viaVariacao) toast("Produto achado pela variação do zero à esquerda do código.", "aviso");
    situacaoDoItem(ident.chave).then((st) => {
      const texto = `contado até agora${st.fonte === "local" ? " neste computador" : ""}: ${fmt(st.contado)}`;
      registro2.contadoTexto = texto;
      if (vendasSessao[vendasSessao.length - 1] === registro2) $("vendaContado").textContent = texto;
      const li = $("listaVendasCorpo").querySelector(`[data-id="${registro2.id}"] .venda-contado`);
      if (li) li.textContent = texto;
    }).catch(() => {
    });
  }
  async function processarVenda(valor) {
    const codigo = valor.trim();
    if (!codigo) {
      if (vendaPendente) {
        const p = vendaPendente;
        cancelarVendaPendente({ silencioso: true });
        await gravarVenda(p);
      }
      return;
    }
    if (vendaPendente) {
      tocarAlerta();
      toast("Primeiro confirme (Enter) ou cancele (Esc) o aviso acima.", "aviso");
      return;
    }
    try {
      const qtd = lerQuantidadeVenda(elQtdVenda.value);
      if (qtd === null) {
        tocarBip(false);
        toast("Quantidade inválida: digite um número maior que zero.", "erro");
        elQtdVenda.focus();
        elQtdVenda.select();
        return;
      }
      const cupom = limparCupom(elCupom.value);
      const ident = await identificarVenda(codigo);
      const avisos = await avisosDaVenda(ident, qtd, cupom);
      if (avisos.length) {
        vendaPendente = { ident, qtd, cupom };
        $("avisoVendaTexto").innerHTML = `<b>${nomeDaVenda({ chave: ident.chave, sku: ident.sku, descricao: ident.descricao }).replace(/[<>&]/g, "")} (−${fmt(qtd)})</b><br>${avisos.map((a) => a.replace(/[<>&]/g, "")).join("<br>")}`;
        $("avisoVenda").classList.remove("hidden");
        tocarAlerta();
        return;
      }
      await gravarVenda({ ident, qtd, cupom });
    } catch (e) {
      tocarBip(false);
      toast("Erro ao registrar a venda: " + e.message, "erro");
    }
  }
  async function executarDesfazerVenda() {
    if (vendaPendente) {
      cancelarVendaPendente();
      return;
    }
    try {
      const desfeita = await desfazerUltimaVenda(sessaoAtual.id, metaAtual());
      if (!desfeita) {
        toast("Nenhuma venda para desfazer.", "aviso");
        return;
      }
      vendasSessao = vendasSessao.filter((v) => v.id !== desfeita.id);
      desenharVendas();
      $("vendaStatus").textContent = "Venda desfeita";
      $("vendaDescricao").textContent = nomeDaVenda(desfeita);
      $("vendaQtd").textContent = `+${fmt(desfeita.qtd)}`;
      $("vendaContado").textContent = "a quantidade voltou para a contagem";
      toast("Última venda desfeita.", "");
    } catch (e) {
      toast("Erro ao desfazer a venda: " + e.message, "erro");
    }
  }
  $("btnVendaMesmoAssim").addEventListener("click", async () => {
    const p = vendaPendente;
    if (!p) return;
    cancelarVendaPendente({ silencioso: true });
    await gravarVenda(p);
    elInputLeitura.focus();
  });
  $("btnVendaCancelar").addEventListener("click", () => cancelarVendaPendente());
  [elCupom, elQtdVenda].forEach((campo) => campo.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      elInputLeitura.focus();
    }
  }));
  var nomeDoItem = (chave, item) => String(chave).startsWith("DESCONHECIDO:") ? produtoReconhecido(chave) ? textoDaLinha(chave, item) : `Desconhecido: ${chave.replace("DESCONHECIDO:", "")}` : item.descricao || `SKU ${item.sku}`;
  var textoUnidades = (n) => `${fmt(n)} ${Number(n) === 1 ? "unidade" : "unidades"}`;
  function desenharMarcado(item) {
    if (!chaveMarcada || !item || item.qtd <= 0) return;
    const bruto = String(chaveMarcada).startsWith("DESCONHECIDO:");
    const reconhecido = bruto ? produtoReconhecido(chaveMarcada) : null;
    $("marcadoNome").textContent = nomeDoItem(chaveMarcada, item);
    $("marcadoQtd").textContent = `${textoUnidades(item.qtd)} nesta contagem`;
    $("marcadoAvisoDesc").classList.toggle("hidden", !(bruto && !reconhecido));
    $("btnMarcadoGerente").classList.toggle("hidden", !(bruto && !reconhecido) || aguardandoLista());
  }
  function marcarLinhaNaTela(chave) {
    elementosListaItens.forEach((e2) => e2.linha.classList.remove("marcado"));
    const e = chave ? elementosListaItens.get(chave) : null;
    if (e) e.linha.classList.add("marcado");
  }
  async function marcarItem(chaveTocada) {
    if (modoVenda || !sessaoAtual) return;
    const item = (await obterItensSessao(sessaoAtual.id)).find((i) => String(i.chave) === String(chaveTocada) && i.qtd > 0);
    if (!item) {
      toast("Esse item não está mais na contagem.", "aviso");
      return;
    }
    if (item.chave === null || item.chave === void 0) {
      toast("Este item está sem SKU: não dá para ajustar nem excluir pela lista.", "aviso");
      return;
    }
    const chave = item.chave;
    chaveMarcada = chave;
    marcarLinhaNaTela(chave);
    $("painelMarcado").classList.remove("hidden");
    desenharMarcado(item);
    $("painelMarcado").scrollIntoView({ block: "nearest" });
  }
  function fecharMarcado() {
    chaveMarcada = null;
    marcarLinhaNaTela(null);
    $("painelMarcado").classList.add("hidden");
    elInputLeitura.focus();
  }
  elListaItens.addEventListener("click", (ev) => {
    const linha = ev.target.closest(".item-lista-linha");
    if (linha && linha.dataset.chave) marcarItem(linha.dataset.chave);
  });
  $("btnMarcadoVoltar").addEventListener("click", fecharMarcado);
  $("btnMarcadoAjustar").addEventListener("click", async () => {
    if (!chaveMarcada) return;
    const chave = chaveMarcada;
    await ajustarQuantidade(chave);
    const item = (await obterItensSessao(sessaoAtual.id)).find((i) => i.chave === chave && i.qtd > 0);
    if (!item) fecharMarcado();
    else {
      desenharMarcado(item);
      elInputLeitura.focus();
    }
  });
  $("btnMarcadoGerente").addEventListener("click", async () => {
    if (!chaveMarcada) return;
    await corrigirCodigoGerente({ codigo: codigoDoDesconhecido(chaveMarcada) });
    if (chaveMarcada) {
      const item = (await obterItensSessao(sessaoAtual.id)).find((i) => i.chave === chaveMarcada && i.qtd > 0);
      if (item) desenharMarcado(item);
    }
    elInputLeitura.focus();
  });
  $("btnGerenteCorrigir").addEventListener("click", async () => {
    if (!itemAtualChave || !String(itemAtualChave).startsWith("DESCONHECIDO:")) return;
    await corrigirCodigoGerente({ codigo: codigoDoDesconhecido(itemAtualChave) });
    elInputLeitura.focus();
  });
  $("btnMarcadoExcluir").addEventListener("click", async () => {
    if (!chaveMarcada) return;
    const chave = chaveMarcada;
    const item = (await obterItensSessao(sessaoAtual.id)).find((i) => i.chave === chave && i.qtd > 0);
    if (!item) {
      fecharMarcado();
      return;
    }
    const nome = nomeDoItem(chave, item).replace(/[<>&]/g, "");
    const r = produtoReconhecido(chave);
    const ok = await abrirModal(`
    <h3>Excluir ${nome} (${textoUnidades(item.qtd)}) desta contagem?</h3>
    ${r ? `<div class="aviso-base atencao">Estes bips <b>JÁ contam</b> no produto ${String(r.descricao || r.sku).replace(/[<>&]/g, "")}. Só exclua se as mesmas unidades foram bipadas de novo.</div>` : ""}
    <div class="row"><button data-acao="nao" class="ghost">Cancelar</button><button data-acao="sim" class="danger">${r ? "Excluir mesmo assim" : "Excluir"}</button></div>
  `, {
      onAbrir(overlay, fechar) {
        overlay.querySelector('[data-acao="sim"]').addEventListener("click", () => fechar(true));
        overlay.querySelector('[data-acao="nao"]').addEventListener("click", () => fechar(false));
        overlay.querySelector('[data-acao="nao"]').focus();
      }
    });
    if (!ok) {
      elInputLeitura.focus();
      return;
    }
    await aplicarAjuste(chave, 0, "substituir");
    toast(`${nome} excluído desta contagem.`, "");
    fecharMarcado();
  });
  var elProcura = $("inputProcurarLista");
  var elResultadosProcura = $("resultadosProcura");
  var temporizadorProcura = null;
  async function procurarNaLista() {
    const termo = chaveTexto(elProcura.value);
    if (!termo || !sessaoAtual) {
      elResultadosProcura.classList.add("hidden");
      elResultadosProcura.innerHTML = "";
      return;
    }
    const itens = (await obterItensSessao(sessaoAtual.id)).filter((i) => i.qtd > 0);
    const achados = itens.filter((i) => {
      const r = produtoReconhecido(i.chave);
      return [i.chave, i.sku, i.ean, i.descricao, r && r.descricao, r && r.sku].some((t) => t && chaveTexto(t).includes(termo));
    }).slice(0, 20);
    elResultadosProcura.classList.remove("hidden");
    elResultadosProcura.innerHTML = achados.length ? achados.map((i) => `<li class="item-lista-linha achado" data-achado="${String(i.chave).replace(/"/g, "&quot;")}" tabindex="0"><span class="item-lista-qtd">${fmt(i.qtd)}x</span><span class="item-lista-desc">${String(nomeDoItem(i.chave, i)).replace(/[<>&]/g, "")}</span></li>`).join("") : '<li class="vazio-msg">Nada encontrado na contagem.</li>';
  }
  elProcura.addEventListener("input", () => {
    clearTimeout(temporizadorProcura);
    temporizadorProcura = setTimeout(procurarNaLista, 150);
  });
  elResultadosProcura.addEventListener("click", async (ev) => {
    const li = ev.target.closest("[data-achado]");
    if (!li) return;
    elProcura.value = "";
    elResultadosProcura.classList.add("hidden");
    await marcarItem(li.dataset.achado);
    elInputLeitura.focus();
  });
  elProcura.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      elProcura.value = "";
      procurarNaLista();
      elInputLeitura.focus();
    }
  });
  elProcura.addEventListener("blur", () => setTimeout(() => {
    if (document.activeElement === document.body && !document.querySelector(".modal-overlay") && !views.contagem.classList.contains("hidden")) focarLeituraSemRolar();
  }, 250));
  window.addEventListener("keydown", (ev) => {
    if (views.contagem.classList.contains("hidden")) return;
    if (ev.key === "F2") {
      ev.preventDefault();
      abrirModalQtdManual();
    } else if (ev.key === "F8") {
      ev.preventDefault();
      definirModoVenda(!modoVenda);
    } else if (ev.key === "F9") {
      ev.preventDefault();
      marcarPausa();
    } else if (ev.key === "F12") {
      ev.preventDefault();
      irParaChecagem();
    }
  }, true);
  document.addEventListener("keydown", (ev) => {
    if (views.contagem.classList.contains("hidden")) return;
    if (ev.key === "Escape" && vendaPendente) {
      ev.preventDefault();
      cancelarVendaPendente();
    } else if (ev.key === "Escape" && chaveMarcada && !document.querySelector(".modal-overlay")) {
      ev.preventDefault();
      fecharMarcado();
    }
  });
  function mostrarAvisoLoja({ tipo, texto, repetir }) {
    const el = document.getElementById("avisoLoja");
    el.className = `aviso-base ${tipo === "ok" || tipo === "ja" ? "ok" : tipo === "erro" ? "erro" : "atencao"}`;
    el.textContent = texto;
    if (repetir) {
      const b = document.createElement("button");
      b.className = "primary";
      b.style.marginTop = "0.6em";
      b.textContent = "Tentar de novo";
      b.addEventListener("click", repetir);
      el.appendChild(document.createElement("br"));
      el.appendChild(b);
    }
  }
  async function preencherUltimos() {
    const ultimo = await getConfig("ultimaContagem", null);
    if (!ultimo) return;
    const op = document.getElementById("inputOperador");
    if (!op.value && ultimo.operador) op.value = ultimo.operador;
    const sel = document.getElementById("selectSetor");
    if (ultimo.setor && [...sel.options].some((o) => o.value === ultimo.setor)) sel.value = ultimo.setor;
  }
  (async () => {
    const codigoLoja = codigoDoLink();
    if (codigoLoja) ligarPeloLink(codigoLoja, mostrarAvisoLoja).catch((e) => mostrarAvisoLoja({ tipo: "erro", texto: e.message }));
    avisarSobreBase();
    await popularSetores();
    await popularOperadores();
    await preencherUltimos();
    await popularSessoesAbertas();
    const params = new URLSearchParams(location.search);
    const sessaoParam = params.get("sessao");
    if (sessaoParam) {
      await entrarNaSessao(sessaoParam);
    } else {
      mostrarView("sessao");
    }
  })();
})();
