// Gerado automaticamente a partir de js/src/diagnostico.js — não editar direto. Ver js/src/.
(() => {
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
  async function contarProdutos() {
    const db = await abrirDB();
    return tx(db, ["produtos"], "readonly", async (t) => {
      return await reqProm(t.objectStore("produtos").count());
    });
  }

  // js/src/util.js
  function escapar(texto) {
    return String(texto ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // js/src/teclas.js
  var TECLAS_DO_APP = ["F2", "F8", "F12"];
  var AVISO_EXTENSAO = "Uma extensão do Chrome pode estar atrapalhando o app. Desligue as extensões em chrome://extensions e recarregue pela setinha do Chrome.";
  var CHAVE = "bipabip_tecla_perdida";
  var VALIDADE_MS = 7 * 24 * 60 * 60 * 1e3;
  function anotarTeclaPerdida(tecla) {
    try {
      localStorage.setItem(CHAVE, JSON.stringify({ tecla, ts: Date.now() }));
    } catch (_) {
    }
  }
  function esquecerTeclaPerdida() {
    try {
      localStorage.removeItem(CHAVE);
    } catch (_) {
    }
  }
  function teclaPerdida() {
    try {
      const r = JSON.parse(localStorage.getItem(CHAVE));
      return r && Date.now() - r.ts < VALIDADE_MS ? r.tecla : null;
    } catch (_) {
      return null;
    }
  }
  function eventosAlterados() {
    const funcoes = [EventTarget.prototype.addEventListener, Event.prototype.preventDefault, Event.prototype.stopPropagation, Event.prototype.stopImmediatePropagation];
    if (funcoes.some((f) => !/\[native code\]/.test(Function.prototype.toString.call(f)))) return true;
    const alvo = document.createElement("span");
    alvo.hidden = true;
    document.body.appendChild(alvo);
    let chegaram = 0;
    alvo.addEventListener("keydown", (ev) => {
      if (!ev.defaultPrevented) chegaram++;
    });
    alvo.addEventListener("click", (ev) => {
      if (!ev.defaultPrevented) chegaram++;
    });
    alvo.dispatchEvent(new KeyboardEvent("keydown", { key: "F12", code: "F12", bubbles: true, cancelable: true }));
    alvo.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    alvo.remove();
    return chegaram < 2;
  }

  // js/src/diagnostico.js
  var $ = (id) => document.getElementById(id);
  var nuvem = window.BipNuvem;
  var ROTULO = { verde: "Tudo certo", amarelo: "Atenção", vermelho: "Problema" };
  async function conferirInternet() {
    if (!navigator.onLine) return { titulo: "Internet", nivel: "vermelho", frase: "Sem internet. Pode continuar contando: tudo é enviado quando ela voltar. Confira o Wi-Fi do computador." };
    try {
      const controle = new AbortController();
      const t = setTimeout(() => controle.abort(), 6e3);
      const r = await fetch((location.protocol === "file:" ? URL_PUBLICADA : "") + "versao.json?x=" + Date.now(), { cache: "no-store", signal: controle.signal });
      clearTimeout(t);
      if (!r.ok) throw new Error("resposta ruim");
      return { titulo: "Internet", nivel: "verde", frase: "Internet funcionando.", versaoPublicada: await r.json() };
    } catch (_) {
      return { titulo: "Internet", nivel: "amarelo", frase: "A internet está fraca ou lenta. Pode continuar contando; o envio acontece quando melhorar." };
    }
  }
  function conferirNuvem() {
    if (!nuvem || !nuvem.configurada) return { titulo: "Nuvem", nivel: "vermelho", frase: "A nuvem não está configurada neste app. Avise o gestor; enquanto isso conte e use o plano B (.zip)." };
    const s = nuvem.situacao;
    const gestorLogado = nuvem.gestor && nuvem.gestor.ativo;
    if (s.erro) return { titulo: "Nuvem", nivel: "vermelho", frase: `${s.erro} A contagem continua guardada neste computador.` };
    if (!s.aparelho && !gestorLogado) return { titulo: "Nuvem", nivel: "amarelo", frase: "Este computador ainda não fala com a nuvem. Veja o próximo item." };
    if (s.tipo === "offline") return { titulo: "Nuvem", nivel: "amarelo", frase: "Sem conversa com a nuvem agora. Deixe o app aberto: ele tenta de novo sozinho." };
    return { titulo: "Nuvem", nivel: "verde", frase: "Conversando com a nuvem." };
  }
  function conferirLigacao() {
    const s = nuvem ? nuvem.situacao : {};
    if (nuvem && nuvem.gestor && nuvem.gestor.ativo) return { titulo: "Computador ligado à loja", nivel: "verde", frase: "Este é o computador do gestor, com a conta entrada." };
    if (s.aparelho) return { titulo: "Computador ligado à loja", nivel: "verde", frase: `Ligado${s.balanco ? ` ao ${s.balanco.nome}` : " à loja"}.` };
    return { titulo: "Computador ligado à loja", nivel: "vermelho", frase: "Este computador não está ligado à loja. Abra o link ou o QR que o gestor mostra no Painel, ou digite o código na tela inicial." };
  }
  async function conferirLista() {
    const total = await contarProdutos();
    const ligado = !!(nuvem && nuvem.situacao.aparelho);
    const gestor = !!await getConfig("nuvemGestor", false);
    if (total > 0) return { titulo: "Lista de produtos", nivel: "verde", frase: `${total.toLocaleString("pt-BR")} códigos de barras na lista.` };
    if (ligado && !gestor) return { titulo: "Lista de produtos", nivel: "amarelo", frase: "A lista ainda não chegou. Pode contar: os códigos ficam guardados e são reconhecidos sozinhos quando ela chegar." };
    return { titulo: "Lista de produtos", nivel: "vermelho", frase: gestor || !ligado ? "Não há lista de produtos aqui. No computador do gestor: Configurações → importar o CSV do Onepet." : "Sem lista." };
  }
  function conferirEnvio() {
    const s = nuvem ? nuvem.situacao : { pendentes: 0 };
    if (!s.aparelho) return { titulo: "Leituras esperando envio", nivel: "amarelo", frase: "Sem ligação com a loja, nada é enviado. As leituras ficam guardadas aqui." };
    if (s.erro) return { titulo: "Leituras esperando envio", nivel: "vermelho", frase: `${s.pendentes || 0} esperando. Deixe o app aberto e confira a internet; se continuar, avise o gestor.` };
    if (s.pendentes > 0) return { titulo: "Leituras esperando envio", nivel: "amarelo", frase: `${s.pendentes} esperando para ir ao gestor. É normal por alguns segundos; se a internet caiu, é enviado quando voltar.` };
    return { titulo: "Leituras esperando envio", nivel: "verde", frase: "Nenhuma: tudo que foi bipado já foi enviado." };
  }
  function conferirVersao(publicada) {
    const minha = `Versão ${VERSAO}`;
    if (!publicada) return { titulo: "Versão do app", nivel: "amarelo", frase: `${minha}. Não consegui conferir se há versão nova (sem internet).` };
    if (publicada.build === BUILD) return { titulo: "Versão do app", nivel: "verde", frase: `${minha}: é a mais nova.` };
    return { titulo: "Versão do app", nivel: "vermelho", frase: `${minha}, mas já existe a ${publicada.versao}. Feche o app e abra de novo com internet para atualizar.` };
  }
  function conferirTeclas() {
    const titulo = "Teclas e cliques do app";
    const perdida = teclaPerdida();
    if (eventosAlterados()) return { titulo, nivel: "amarelo", frase: AVISO_EXTENSAO };
    if (perdida) return { titulo, nivel: "amarelo", frase: `${perdida.includes(",") ? `As teclas ${perdida} não chegaram` : `A tecla ${perdida} não chegou`} ao app. ${AVISO_EXTENSAO} Em notebook, tente também segurar a tecla Fn junto.` };
    return { titulo, nivel: "verde", frase: 'Nada atrapalhando. Se uma tecla não responder, toque em "Testar teclas".' };
  }
  function esperarTecla(tecla, ms = 7e3) {
    return new Promise((resolve) => {
      const fim = (chegou) => {
        clearTimeout(prazo);
        window.removeEventListener("keydown", ouvir, true);
        resolve(chegou);
      };
      const ouvir = (ev) => {
        if (ev.key === tecla) {
          ev.preventDefault();
          fim(true);
        }
      };
      const prazo = setTimeout(() => fim(false), ms);
      window.addEventListener("keydown", ouvir, true);
    });
  }
  var testando = false;
  async function testarTeclas() {
    if (testando) return;
    testando = true;
    const saida = $("testeTeclas");
    const faltaram = [];
    for (const tecla of TECLAS_DO_APP) {
      saida.textContent = `Aperte a tecla ${tecla} agora…`;
      if (!await esperarTecla(tecla)) faltaram.push(tecla);
    }
    if (faltaram.length) {
      anotarTeclaPerdida(faltaram.join(", "));
      saida.textContent = `Não chegou ao app: ${faltaram.join(", ")}.`;
    } else {
      esquecerTeclaPerdida();
      saida.textContent = "F2, F8 e F12 chegaram ao app.";
    }
    testando = false;
    await conferir();
  }
  async function conferir() {
    $("resumoDiagnostico").textContent = "Conferindo…";
    if (nuvem) await nuvem.pronto.catch(() => {
    });
    const internet = await conferirInternet();
    const itens = [internet, conferirNuvem(), conferirLigacao(), await conferirLista(), conferirEnvio(), conferirVersao(internet.versaoPublicada), conferirTeclas()];
    const pior = itens.some((i) => i.nivel === "vermelho") ? "vermelho" : itens.some((i) => i.nivel === "amarelo") ? "amarelo" : "verde";
    const resumo = $("resumoDiagnostico");
    resumo.className = `resumo-semaforo ${pior}`;
    resumo.textContent = pior === "verde" ? "Está tudo certo. Pode contar." : pior === "amarelo" ? "Dá para contar, mas veja os avisos amarelos." : "Tem problema. Veja o que fazer nos itens vermelhos.";
    $("listaDiagnostico").innerHTML = itens.map((i) => `
    <div class="item-semaforo ${i.nivel}" data-nivel="${i.nivel}">
      <span class="luz" aria-hidden="true"></span>
      <div><div class="item-titulo">${escapar(i.titulo)} <span class="item-rotulo">${ROTULO[i.nivel]}</span></div><div class="item-frase">${escapar(i.frase)}</div></div>
    </div>`).join("");
  }
  $("btnConferir").addEventListener("click", conferir);
  $("btnTestarTeclas").addEventListener("click", testarTeclas);
  ["bip:nuvem", "bip:base"].forEach((e) => window.addEventListener(e, () => setTimeout(conferir, 300)));
  window.addEventListener("online", conferir);
  window.addEventListener("offline", conferir);
  conferir();
})();
