// Gerado automaticamente a partir de js/src/painel.js — não editar direto. Ver js/src/.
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

  // node_modules/qrcode-generator/dist/qrcode.mjs
  var qrcode = function(typeNumber, errorCorrectionLevel) {
    const PAD0 = 236;
    const PAD1 = 17;
    let _typeNumber = typeNumber;
    const _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    let _modules = null;
    let _moduleCount = 0;
    let _dataCache = null;
    const _dataList = [];
    const _this = {};
    const makeImpl = function(test, maskPattern) {
      _moduleCount = _typeNumber * 4 + 17;
      _modules = (function(moduleCount) {
        const modules = new Array(moduleCount);
        for (let row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (let col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      })(_moduleCount);
      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);
      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }
      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }
      mapData(_dataCache, maskPattern);
    };
    const setupPositionProbePattern = function(row, col) {
      for (let r = -1; r <= 7; r += 1) {
        if (row + r <= -1 || _moduleCount <= row + r) continue;
        for (let c = -1; c <= 7; c += 1) {
          if (col + c <= -1 || _moduleCount <= col + c) continue;
          if (0 <= r && r <= 6 && (c == 0 || c == 6) || 0 <= c && c <= 6 && (r == 0 || r == 6) || 2 <= r && r <= 4 && 2 <= c && c <= 4) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };
    const getBestMaskPattern = function() {
      let minLostPoint = 0;
      let pattern = 0;
      for (let i = 0; i < 8; i += 1) {
        makeImpl(true, i);
        const lostPoint = QRUtil.getLostPoint(_this);
        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }
      return pattern;
    };
    const setupTimingPattern = function() {
      for (let r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = r % 2 == 0;
      }
      for (let c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = c % 2 == 0;
      }
    };
    const setupPositionAdjustPattern = function() {
      const pos = QRUtil.getPatternPosition(_typeNumber);
      for (let i = 0; i < pos.length; i += 1) {
        for (let j = 0; j < pos.length; j += 1) {
          const row = pos[i];
          const col = pos[j];
          if (_modules[row][col] != null) {
            continue;
          }
          for (let r = -2; r <= 2; r += 1) {
            for (let c = -2; c <= 2; c += 1) {
              if (r == -2 || r == 2 || c == -2 || c == 2 || r == 0 && c == 0) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };
    const setupTypeNumber = function(test) {
      const bits = QRUtil.getBCHTypeNumber(_typeNumber);
      for (let i = 0; i < 18; i += 1) {
        const mod = !test && (bits >> i & 1) == 1;
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }
      for (let i = 0; i < 18; i += 1) {
        const mod = !test && (bits >> i & 1) == 1;
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };
    const setupTypeInfo = function(test, maskPattern) {
      const data = _errorCorrectionLevel << 3 | maskPattern;
      const bits = QRUtil.getBCHTypeInfo(data);
      for (let i = 0; i < 15; i += 1) {
        const mod = !test && (bits >> i & 1) == 1;
        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }
      for (let i = 0; i < 15; i += 1) {
        const mod = !test && (bits >> i & 1) == 1;
        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }
      _modules[_moduleCount - 8][8] = !test;
    };
    const mapData = function(data, maskPattern) {
      let inc = -1;
      let row = _moduleCount - 1;
      let bitIndex = 7;
      let byteIndex = 0;
      const maskFunc = QRUtil.getMaskFunction(maskPattern);
      for (let col = _moduleCount - 1; col > 0; col -= 2) {
        if (col == 6) col -= 1;
        while (true) {
          for (let c = 0; c < 2; c += 1) {
            if (_modules[row][col - c] == null) {
              let dark = false;
              if (byteIndex < data.length) {
                dark = (data[byteIndex] >>> bitIndex & 1) == 1;
              }
              const mask = maskFunc(row, col - c);
              if (mask) {
                dark = !dark;
              }
              _modules[row][col - c] = dark;
              bitIndex -= 1;
              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }
          row += inc;
          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };
    const createBytes = function(buffer, rsBlocks) {
      let offset = 0;
      let maxDcCount = 0;
      let maxEcCount = 0;
      const dcdata = new Array(rsBlocks.length);
      const ecdata = new Array(rsBlocks.length);
      for (let r = 0; r < rsBlocks.length; r += 1) {
        const dcCount = rsBlocks[r].dataCount;
        const ecCount = rsBlocks[r].totalCount - dcCount;
        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);
        dcdata[r] = new Array(dcCount);
        for (let i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 255 & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;
        const rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        const rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);
        const modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (let i = 0; i < ecdata[r].length; i += 1) {
          const modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = modIndex >= 0 ? modPoly.getAt(modIndex) : 0;
        }
      }
      let totalCodeCount = 0;
      for (let i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }
      const data = new Array(totalCodeCount);
      let index = 0;
      for (let i = 0; i < maxDcCount; i += 1) {
        for (let r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }
      for (let i = 0; i < maxEcCount; i += 1) {
        for (let r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }
      return data;
    };
    const createData = function(typeNumber2, errorCorrectionLevel2, dataList) {
      const rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, errorCorrectionLevel2);
      const buffer = qrBitBuffer();
      for (let i = 0; i < dataList.length; i += 1) {
        const data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
        data.write(buffer);
      }
      let totalDataCount = 0;
      for (let i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }
      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw "code length overflow. (" + buffer.getLengthInBits() + ">" + totalDataCount * 8 + ")";
      }
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }
      while (true) {
        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);
        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }
      return createBytes(buffer, rsBlocks);
    };
    _this.addData = function(data, mode) {
      mode = mode || "Byte";
      let newData = null;
      switch (mode) {
        case "Numeric":
          newData = qrNumber(data);
          break;
        case "Alphanumeric":
          newData = qrAlphaNum(data);
          break;
        case "Byte":
          newData = qr8BitByte(data);
          break;
        case "Kanji":
          newData = qrKanji(data);
          break;
        default:
          throw "mode:" + mode;
      }
      _dataList.push(newData);
      _dataCache = null;
    };
    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + "," + col;
      }
      return _modules[row][col];
    };
    _this.getModuleCount = function() {
      return _moduleCount;
    };
    _this.make = function() {
      if (_typeNumber < 1) {
        let typeNumber2 = 1;
        for (; typeNumber2 < 40; typeNumber2++) {
          const rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, _errorCorrectionLevel);
          const buffer = qrBitBuffer();
          for (let i = 0; i < _dataList.length; i++) {
            const data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
            data.write(buffer);
          }
          let totalDataCount = 0;
          for (let i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }
          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }
        _typeNumber = typeNumber2;
      }
      makeImpl(false, getBestMaskPattern());
    };
    _this.createTableTag = function(cellSize, margin) {
      cellSize = cellSize || 2;
      margin = typeof margin == "undefined" ? cellSize * 4 : margin;
      let qrHtml = "";
      qrHtml += '<table style="';
      qrHtml += " border-width: 0px; border-style: none;";
      qrHtml += " border-collapse: collapse;";
      qrHtml += " padding: 0px; margin: " + margin + "px;";
      qrHtml += '">';
      qrHtml += "<tbody>";
      for (let r = 0; r < _this.getModuleCount(); r += 1) {
        qrHtml += "<tr>";
        for (let c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += " border-width: 0px; border-style: none;";
          qrHtml += " border-collapse: collapse;";
          qrHtml += " padding: 0px; margin: 0px;";
          qrHtml += " width: " + cellSize + "px;";
          qrHtml += " height: " + cellSize + "px;";
          qrHtml += " background-color: ";
          qrHtml += _this.isDark(r, c) ? "#000000" : "#ffffff";
          qrHtml += ";";
          qrHtml += '"/>';
        }
        qrHtml += "</tr>";
      }
      qrHtml += "</tbody>";
      qrHtml += "</table>";
      return qrHtml;
    };
    _this.createSvgTag = function(cellSize, margin, alt, title) {
      let opts = {};
      if (typeof arguments[0] == "object") {
        opts = arguments[0];
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }
      cellSize = cellSize || 2;
      margin = typeof margin == "undefined" ? cellSize * 4 : margin;
      alt = typeof alt === "string" ? { text: alt } : alt || {};
      alt.text = alt.text || null;
      alt.id = alt.text ? alt.id || "qrcode-description" : null;
      title = typeof title === "string" ? { text: title } : title || {};
      title.text = title.text || null;
      title.id = title.text ? title.id || "qrcode-title" : null;
      const size = _this.getModuleCount() * cellSize + margin * 2;
      let c, mc, r, mr, qrSvg = "", rect;
      rect = "l" + cellSize + ",0 0," + cellSize + " -" + cellSize + ",0 0,-" + cellSize + "z ";
      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : "";
      qrSvg += ' viewBox="0 0 ' + size + " " + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += title.text || alt.text ? ' role="img" aria-labelledby="' + escapeXml([title.id, alt.id].join(" ").trim()) + '"' : "";
      qrSvg += ">";
      qrSvg += title.text ? '<title id="' + escapeXml(title.id) + '">' + escapeXml(title.text) + "</title>" : "";
      qrSvg += alt.text ? '<description id="' + escapeXml(alt.id) + '">' + escapeXml(alt.text) + "</description>" : "";
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';
      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c)) {
            mc = c * cellSize + margin;
            qrSvg += "M" + mc + "," + mr + rect;
          }
        }
      }
      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += "</svg>";
      return qrSvg;
    };
    _this.createDataURL = function(cellSize, margin) {
      cellSize = cellSize || 2;
      margin = typeof margin == "undefined" ? cellSize * 4 : margin;
      const size = _this.getModuleCount() * cellSize + margin * 2;
      const min = margin;
      const max = size - margin;
      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          const c = Math.floor((x - min) / cellSize);
          const r = Math.floor((y - min) / cellSize);
          return _this.isDark(r, c) ? 0 : 1;
        } else {
          return 1;
        }
      });
    };
    _this.createImgTag = function(cellSize, margin, alt) {
      cellSize = cellSize || 2;
      margin = typeof margin == "undefined" ? cellSize * 4 : margin;
      const size = _this.getModuleCount() * cellSize + margin * 2;
      let img = "";
      img += "<img";
      img += ' src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += ' width="';
      img += size;
      img += '"';
      img += ' height="';
      img += size;
      img += '"';
      if (alt) {
        img += ' alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += "/>";
      return img;
    };
    const escapeXml = function(s) {
      let escaped = "";
      for (let i = 0; i < s.length; i += 1) {
        const c = s.charAt(i);
        switch (c) {
          case "<":
            escaped += "&lt;";
            break;
          case ">":
            escaped += "&gt;";
            break;
          case "&":
            escaped += "&amp;";
            break;
          case '"':
            escaped += "&quot;";
            break;
          default:
            escaped += c;
            break;
        }
      }
      return escaped;
    };
    const _createHalfASCII = function(margin) {
      const cellSize = 1;
      margin = typeof margin == "undefined" ? cellSize * 2 : margin;
      const size = _this.getModuleCount() * cellSize + margin * 2;
      const min = margin;
      const max = size - margin;
      let y, x, r1, r2, p;
      const blocks = {
        "██": "█",
        "█ ": "▀",
        " █": "▄",
        "  ": " "
      };
      const blocksLastLineNoMargin = {
        "██": "▀",
        "█ ": "▀",
        " █": " ",
        "  ": " "
      };
      let ascii = "";
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = "█";
          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = " ";
          }
          if (min <= x && x < max && min <= y + 1 && y + 1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += " ";
          } else {
            p += "█";
          }
          ascii += margin < 1 && y + 1 >= max ? blocksLastLineNoMargin[p] : blocks[p];
        }
        ascii += "\n";
      }
      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size + 1).join("▀");
      }
      return ascii.substring(0, ascii.length - 1);
    };
    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;
      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }
      cellSize -= 1;
      margin = typeof margin == "undefined" ? cellSize * 2 : margin;
      const size = _this.getModuleCount() * cellSize + margin * 2;
      const min = margin;
      const max = size - margin;
      let y, x, r, p;
      const white = Array(cellSize + 1).join("██");
      const black = Array(cellSize + 1).join("  ");
      let ascii = "";
      let line = "";
      for (y = 0; y < size; y += 1) {
        r = Math.floor((y - min) / cellSize);
        line = "";
        for (x = 0; x < size; x += 1) {
          p = 1;
          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }
          line += p ? white : black;
        }
        for (r = 0; r < cellSize; r += 1) {
          ascii += line + "\n";
        }
      }
      return ascii.substring(0, ascii.length - 1);
    };
    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      const length = _this.getModuleCount();
      for (let row = 0; row < length; row++) {
        for (let col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? "black" : "white";
          context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
        }
      }
    };
    return _this;
  };
  qrcode.stringToBytes = function(s) {
    const bytes = [];
    for (let i = 0; i < s.length; i += 1) {
      const c = s.charCodeAt(i);
      bytes.push(c & 255);
    }
    return bytes;
  };
  qrcode.createStringToBytes = function(unicodeData, numChars) {
    const unicodeMap = (function() {
      const bin = base64DecodeInputStream(unicodeData);
      const read = function() {
        const b = bin.read();
        if (b == -1) throw "eof";
        return b;
      };
      let count = 0;
      const unicodeMap2 = {};
      while (true) {
        const b0 = bin.read();
        if (b0 == -1) break;
        const b1 = read();
        const b2 = read();
        const b3 = read();
        const k = String.fromCharCode(b0 << 8 | b1);
        const v = b2 << 8 | b3;
        unicodeMap2[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + " != " + numChars;
      }
      return unicodeMap2;
    })();
    const unknownChar = "?".charCodeAt(0);
    return function(s) {
      const bytes = [];
      for (let i = 0; i < s.length; i += 1) {
        const c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          const b = unicodeMap[s.charAt(i)];
          if (typeof b == "number") {
            if ((b & 255) == b) {
              bytes.push(b);
            } else {
              bytes.push(b >>> 8);
              bytes.push(b & 255);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };
  var QRMode = {
    MODE_NUMBER: 1 << 0,
    MODE_ALPHA_NUM: 1 << 1,
    MODE_8BIT_BYTE: 1 << 2,
    MODE_KANJI: 1 << 3
  };
  var QRErrorCorrectionLevel = {
    L: 1,
    M: 0,
    Q: 3,
    H: 2
  };
  var QRMaskPattern = {
    PATTERN000: 0,
    PATTERN001: 1,
    PATTERN010: 2,
    PATTERN011: 3,
    PATTERN100: 4,
    PATTERN101: 5,
    PATTERN110: 6,
    PATTERN111: 7
  };
  var QRUtil = (function() {
    const PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    const G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
    const G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
    const G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
    const _this = {};
    const getBCHDigit = function(data) {
      let digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };
    _this.getBCHTypeInfo = function(data) {
      let d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= G15 << getBCHDigit(d) - getBCHDigit(G15);
      }
      return (data << 10 | d) ^ G15_MASK;
    };
    _this.getBCHTypeNumber = function(data) {
      let d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= G18 << getBCHDigit(d) - getBCHDigit(G18);
      }
      return data << 12 | d;
    };
    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };
    _this.getMaskFunction = function(maskPattern) {
      switch (maskPattern) {
        case QRMaskPattern.PATTERN000:
          return function(i, j) {
            return (i + j) % 2 == 0;
          };
        case QRMaskPattern.PATTERN001:
          return function(i, j) {
            return i % 2 == 0;
          };
        case QRMaskPattern.PATTERN010:
          return function(i, j) {
            return j % 3 == 0;
          };
        case QRMaskPattern.PATTERN011:
          return function(i, j) {
            return (i + j) % 3 == 0;
          };
        case QRMaskPattern.PATTERN100:
          return function(i, j) {
            return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 == 0;
          };
        case QRMaskPattern.PATTERN101:
          return function(i, j) {
            return i * j % 2 + i * j % 3 == 0;
          };
        case QRMaskPattern.PATTERN110:
          return function(i, j) {
            return (i * j % 2 + i * j % 3) % 2 == 0;
          };
        case QRMaskPattern.PATTERN111:
          return function(i, j) {
            return (i * j % 3 + (i + j) % 2) % 2 == 0;
          };
        default:
          throw "bad maskPattern:" + maskPattern;
      }
    };
    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      let a = qrPolynomial([1], 0);
      for (let i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0));
      }
      return a;
    };
    _this.getLengthInBits = function(mode, type) {
      if (1 <= type && type < 10) {
        switch (mode) {
          case QRMode.MODE_NUMBER:
            return 10;
          case QRMode.MODE_ALPHA_NUM:
            return 9;
          case QRMode.MODE_8BIT_BYTE:
            return 8;
          case QRMode.MODE_KANJI:
            return 8;
          default:
            throw "mode:" + mode;
        }
      } else if (type < 27) {
        switch (mode) {
          case QRMode.MODE_NUMBER:
            return 12;
          case QRMode.MODE_ALPHA_NUM:
            return 11;
          case QRMode.MODE_8BIT_BYTE:
            return 16;
          case QRMode.MODE_KANJI:
            return 10;
          default:
            throw "mode:" + mode;
        }
      } else if (type < 41) {
        switch (mode) {
          case QRMode.MODE_NUMBER:
            return 14;
          case QRMode.MODE_ALPHA_NUM:
            return 13;
          case QRMode.MODE_8BIT_BYTE:
            return 16;
          case QRMode.MODE_KANJI:
            return 12;
          default:
            throw "mode:" + mode;
        }
      } else {
        throw "type:" + type;
      }
    };
    _this.getLostPoint = function(qrcode2) {
      const moduleCount = qrcode2.getModuleCount();
      let lostPoint = 0;
      for (let row = 0; row < moduleCount; row += 1) {
        for (let col = 0; col < moduleCount; col += 1) {
          let sameCount = 0;
          const dark = qrcode2.isDark(row, col);
          for (let r = -1; r <= 1; r += 1) {
            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }
            for (let c = -1; c <= 1; c += 1) {
              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }
              if (r == 0 && c == 0) {
                continue;
              }
              if (dark == qrcode2.isDark(row + r, col + c)) {
                sameCount += 1;
              }
            }
          }
          if (sameCount > 5) {
            lostPoint += 3 + sameCount - 5;
          }
        }
      }
      ;
      for (let row = 0; row < moduleCount - 1; row += 1) {
        for (let col = 0; col < moduleCount - 1; col += 1) {
          let count = 0;
          if (qrcode2.isDark(row, col)) count += 1;
          if (qrcode2.isDark(row + 1, col)) count += 1;
          if (qrcode2.isDark(row, col + 1)) count += 1;
          if (qrcode2.isDark(row + 1, col + 1)) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }
      for (let row = 0; row < moduleCount; row += 1) {
        for (let col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode2.isDark(row, col) && !qrcode2.isDark(row, col + 1) && qrcode2.isDark(row, col + 2) && qrcode2.isDark(row, col + 3) && qrcode2.isDark(row, col + 4) && !qrcode2.isDark(row, col + 5) && qrcode2.isDark(row, col + 6)) {
            lostPoint += 40;
          }
        }
      }
      for (let col = 0; col < moduleCount; col += 1) {
        for (let row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode2.isDark(row, col) && !qrcode2.isDark(row + 1, col) && qrcode2.isDark(row + 2, col) && qrcode2.isDark(row + 3, col) && qrcode2.isDark(row + 4, col) && !qrcode2.isDark(row + 5, col) && qrcode2.isDark(row + 6, col)) {
            lostPoint += 40;
          }
        }
      }
      let darkCount = 0;
      for (let col = 0; col < moduleCount; col += 1) {
        for (let row = 0; row < moduleCount; row += 1) {
          if (qrcode2.isDark(row, col)) {
            darkCount += 1;
          }
        }
      }
      const ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;
      return lostPoint;
    };
    return _this;
  })();
  var QRMath = (function() {
    const EXP_TABLE = new Array(256);
    const LOG_TABLE = new Array(256);
    for (let i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (let i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
    }
    for (let i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i]] = i;
    }
    const _this = {};
    _this.glog = function(n) {
      if (n < 1) {
        throw "glog(" + n + ")";
      }
      return LOG_TABLE[n];
    };
    _this.gexp = function(n) {
      while (n < 0) {
        n += 255;
      }
      while (n >= 256) {
        n -= 255;
      }
      return EXP_TABLE[n];
    };
    return _this;
  })();
  var qrPolynomial = function(num, shift) {
    if (typeof num.length == "undefined") {
      throw num.length + "/" + shift;
    }
    const _num = (function() {
      let offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      const _num2 = new Array(num.length - offset + shift);
      for (let i = 0; i < num.length - offset; i += 1) {
        _num2[i] = num[i + offset];
      }
      return _num2;
    })();
    const _this = {};
    _this.getAt = function(index) {
      return _num[index];
    };
    _this.getLength = function() {
      return _num.length;
    };
    _this.multiply = function(e) {
      const num2 = new Array(_this.getLength() + e.getLength() - 1);
      for (let i = 0; i < _this.getLength(); i += 1) {
        for (let j = 0; j < e.getLength(); j += 1) {
          num2[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i)) + QRMath.glog(e.getAt(j)));
        }
      }
      return qrPolynomial(num2, 0);
    };
    _this.mod = function(e) {
      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }
      const ratio = QRMath.glog(_this.getAt(0)) - QRMath.glog(e.getAt(0));
      const num2 = new Array(_this.getLength());
      for (let i = 0; i < _this.getLength(); i += 1) {
        num2[i] = _this.getAt(i);
      }
      for (let i = 0; i < e.getLength(); i += 1) {
        num2[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i)) + ratio);
      }
      return qrPolynomial(num2, 0).mod(e);
    };
    return _this;
  };
  var QRRSBlock = (function() {
    const RS_BLOCK_TABLE = [
      // L
      // M
      // Q
      // H
      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],
      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],
      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],
      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],
      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],
      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],
      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],
      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],
      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],
      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],
      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],
      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],
      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],
      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],
      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],
      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],
      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],
      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],
      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],
      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],
      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],
      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],
      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],
      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],
      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],
      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],
      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],
      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],
      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],
      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],
      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],
      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],
      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],
      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],
      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],
      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],
      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],
      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],
      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],
      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];
    const qrRSBlock = function(totalCount, dataCount) {
      const _this2 = {};
      _this2.totalCount = totalCount;
      _this2.dataCount = dataCount;
      return _this2;
    };
    const _this = {};
    const getRsBlockTable = function(typeNumber, errorCorrectionLevel) {
      switch (errorCorrectionLevel) {
        case QRErrorCorrectionLevel.L:
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
        case QRErrorCorrectionLevel.M:
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
        case QRErrorCorrectionLevel.Q:
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
        case QRErrorCorrectionLevel.H:
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
        default:
          return void 0;
      }
    };
    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
      const rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
      if (typeof rsBlock == "undefined") {
        throw "bad rs block @ typeNumber:" + typeNumber + "/errorCorrectionLevel:" + errorCorrectionLevel;
      }
      const length = rsBlock.length / 3;
      const list = [];
      for (let i = 0; i < length; i += 1) {
        const count = rsBlock[i * 3 + 0];
        const totalCount = rsBlock[i * 3 + 1];
        const dataCount = rsBlock[i * 3 + 2];
        for (let j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount));
        }
      }
      return list;
    };
    return _this;
  })();
  var qrBitBuffer = function() {
    const _buffer = [];
    let _length = 0;
    const _this = {};
    _this.getBuffer = function() {
      return _buffer;
    };
    _this.getAt = function(index) {
      const bufIndex = Math.floor(index / 8);
      return (_buffer[bufIndex] >>> 7 - index % 8 & 1) == 1;
    };
    _this.put = function(num, length) {
      for (let i = 0; i < length; i += 1) {
        _this.putBit((num >>> length - i - 1 & 1) == 1);
      }
    };
    _this.getLengthInBits = function() {
      return _length;
    };
    _this.putBit = function(bit) {
      const bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }
      if (bit) {
        _buffer[bufIndex] |= 128 >>> _length % 8;
      }
      _length += 1;
    };
    return _this;
  };
  var qrNumber = function(data) {
    const _mode = QRMode.MODE_NUMBER;
    const _data = data;
    const _this = {};
    _this.getMode = function() {
      return _mode;
    };
    _this.getLength = function(buffer) {
      return _data.length;
    };
    _this.write = function(buffer) {
      const data2 = _data;
      let i = 0;
      while (i + 2 < data2.length) {
        buffer.put(strToNum(data2.substring(i, i + 3)), 10);
        i += 3;
      }
      if (i < data2.length) {
        if (data2.length - i == 1) {
          buffer.put(strToNum(data2.substring(i, i + 1)), 4);
        } else if (data2.length - i == 2) {
          buffer.put(strToNum(data2.substring(i, i + 2)), 7);
        }
      }
    };
    const strToNum = function(s) {
      let num = 0;
      for (let i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i));
      }
      return num;
    };
    const chatToNum = function(c) {
      if ("0" <= c && c <= "9") {
        return c.charCodeAt(0) - "0".charCodeAt(0);
      }
      throw "illegal char :" + c;
    };
    return _this;
  };
  var qrAlphaNum = function(data) {
    const _mode = QRMode.MODE_ALPHA_NUM;
    const _data = data;
    const _this = {};
    _this.getMode = function() {
      return _mode;
    };
    _this.getLength = function(buffer) {
      return _data.length;
    };
    _this.write = function(buffer) {
      const s = _data;
      let i = 0;
      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i)) * 45 + getCode(s.charAt(i + 1)),
          11
        );
        i += 2;
      }
      if (i < s.length) {
        buffer.put(getCode(s.charAt(i)), 6);
      }
    };
    const getCode = function(c) {
      if ("0" <= c && c <= "9") {
        return c.charCodeAt(0) - "0".charCodeAt(0);
      } else if ("A" <= c && c <= "Z") {
        return c.charCodeAt(0) - "A".charCodeAt(0) + 10;
      } else {
        switch (c) {
          case " ":
            return 36;
          case "$":
            return 37;
          case "%":
            return 38;
          case "*":
            return 39;
          case "+":
            return 40;
          case "-":
            return 41;
          case ".":
            return 42;
          case "/":
            return 43;
          case ":":
            return 44;
          default:
            throw "illegal char :" + c;
        }
      }
    };
    return _this;
  };
  var qr8BitByte = function(data) {
    const _mode = QRMode.MODE_8BIT_BYTE;
    const _data = data;
    const _bytes = qrcode.stringToBytes(data);
    const _this = {};
    _this.getMode = function() {
      return _mode;
    };
    _this.getLength = function(buffer) {
      return _bytes.length;
    };
    _this.write = function(buffer) {
      for (let i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };
    return _this;
  };
  var qrKanji = function(data) {
    const _mode = QRMode.MODE_KANJI;
    const _data = data;
    const stringToBytes2 = qrcode.stringToBytes;
    !(function(c, code) {
      const test = stringToBytes2(c);
      if (test.length != 2 || (test[0] << 8 | test[1]) != code) {
        throw "sjis not supported.";
      }
    })("友", 38726);
    const _bytes = stringToBytes2(data);
    const _this = {};
    _this.getMode = function() {
      return _mode;
    };
    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };
    _this.write = function(buffer) {
      const data2 = _bytes;
      let i = 0;
      while (i + 1 < data2.length) {
        let c = (255 & data2[i]) << 8 | 255 & data2[i + 1];
        if (33088 <= c && c <= 40956) {
          c -= 33088;
        } else if (57408 <= c && c <= 60351) {
          c -= 49472;
        } else {
          throw "illegal char at " + (i + 1) + "/" + c;
        }
        c = (c >>> 8 & 255) * 192 + (c & 255);
        buffer.put(c, 13);
        i += 2;
      }
      if (i < data2.length) {
        throw "illegal char at " + (i + 1);
      }
    };
    return _this;
  };
  var byteArrayOutputStream = function() {
    const _bytes = [];
    const _this = {};
    _this.writeByte = function(b) {
      _bytes.push(b & 255);
    };
    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };
    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (let i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };
    _this.writeString = function(s) {
      for (let i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i));
      }
    };
    _this.toByteArray = function() {
      return _bytes;
    };
    _this.toString = function() {
      let s = "";
      s += "[";
      for (let i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ",";
        }
        s += _bytes[i];
      }
      s += "]";
      return s;
    };
    return _this;
  };
  var base64EncodeOutputStream = function() {
    let _buffer = 0;
    let _buflen = 0;
    let _length = 0;
    let _base64 = "";
    const _this = {};
    const writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 63));
    };
    const encode = function(n) {
      if (n < 0) {
        throw "n:" + n;
      } else if (n < 26) {
        return 65 + n;
      } else if (n < 52) {
        return 97 + (n - 26);
      } else if (n < 62) {
        return 48 + (n - 52);
      } else if (n == 62) {
        return 43;
      } else if (n == 63) {
        return 47;
      } else {
        throw "n:" + n;
      }
    };
    _this.writeByte = function(n) {
      _buffer = _buffer << 8 | n & 255;
      _buflen += 8;
      _length += 1;
      while (_buflen >= 6) {
        writeEncoded(_buffer >>> _buflen - 6);
        _buflen -= 6;
      }
    };
    _this.flush = function() {
      if (_buflen > 0) {
        writeEncoded(_buffer << 6 - _buflen);
        _buffer = 0;
        _buflen = 0;
      }
      if (_length % 3 != 0) {
        const padlen = 3 - _length % 3;
        for (let i = 0; i < padlen; i += 1) {
          _base64 += "=";
        }
      }
    };
    _this.toString = function() {
      return _base64;
    };
    return _this;
  };
  var base64DecodeInputStream = function(str) {
    const _str = str;
    let _pos = 0;
    let _buffer = 0;
    let _buflen = 0;
    const _this = {};
    _this.read = function() {
      while (_buflen < 8) {
        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw "unexpected end of file./" + _buflen;
        }
        const c = _str.charAt(_pos);
        _pos += 1;
        if (c == "=") {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/)) {
          continue;
        }
        _buffer = _buffer << 6 | decode(c.charCodeAt(0));
        _buflen += 6;
      }
      const n = _buffer >>> _buflen - 8 & 255;
      _buflen -= 8;
      return n;
    };
    const decode = function(c) {
      if (65 <= c && c <= 90) {
        return c - 65;
      } else if (97 <= c && c <= 122) {
        return c - 97 + 26;
      } else if (48 <= c && c <= 57) {
        return c - 48 + 52;
      } else if (c == 43) {
        return 62;
      } else if (c == 47) {
        return 63;
      } else {
        throw "c:" + c;
      }
    };
    return _this;
  };
  var gifImage = function(width, height) {
    const _width = width;
    const _height = height;
    const _data = new Array(width * height);
    const _this = {};
    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };
    _this.write = function(out) {
      out.writeString("GIF87a");
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(128);
      out.writeByte(0);
      out.writeByte(0);
      out.writeByte(0);
      out.writeByte(0);
      out.writeByte(0);
      out.writeByte(255);
      out.writeByte(255);
      out.writeByte(255);
      out.writeString(",");
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);
      const lzwMinCodeSize = 2;
      const raster = getLZWRaster(lzwMinCodeSize);
      out.writeByte(lzwMinCodeSize);
      let offset = 0;
      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }
      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0);
      out.writeString(";");
    };
    const bitOutputStream = function(out) {
      const _out = out;
      let _bitLength = 0;
      let _bitBuffer = 0;
      const _this2 = {};
      _this2.write = function(data, length) {
        if (data >>> length != 0) {
          throw "length over";
        }
        while (_bitLength + length >= 8) {
          _out.writeByte(255 & (data << _bitLength | _bitBuffer));
          length -= 8 - _bitLength;
          data >>>= 8 - _bitLength;
          _bitBuffer = 0;
          _bitLength = 0;
        }
        _bitBuffer = data << _bitLength | _bitBuffer;
        _bitLength = _bitLength + length;
      };
      _this2.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };
      return _this2;
    };
    const getLZWRaster = function(lzwMinCodeSize) {
      const clearCode = 1 << lzwMinCodeSize;
      const endCode = (1 << lzwMinCodeSize) + 1;
      let bitLength = lzwMinCodeSize + 1;
      const table = lzwTable();
      for (let i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i));
      }
      table.add(String.fromCharCode(clearCode));
      table.add(String.fromCharCode(endCode));
      const byteOut = byteArrayOutputStream();
      const bitOut = bitOutputStream(byteOut);
      bitOut.write(clearCode, bitLength);
      let dataIndex = 0;
      let s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;
      while (dataIndex < _data.length) {
        const c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;
        if (table.contains(s + c)) {
          s = s + c;
        } else {
          bitOut.write(table.indexOf(s), bitLength);
          if (table.size() < 4095) {
            if (table.size() == 1 << bitLength) {
              bitLength += 1;
            }
            table.add(s + c);
          }
          s = c;
        }
      }
      bitOut.write(table.indexOf(s), bitLength);
      bitOut.write(endCode, bitLength);
      bitOut.flush();
      return byteOut.toByteArray();
    };
    const lzwTable = function() {
      const _map = {};
      let _size = 0;
      const _this2 = {};
      _this2.add = function(key) {
        if (_this2.contains(key)) {
          throw "dup key:" + key;
        }
        _map[key] = _size;
        _size += 1;
      };
      _this2.size = function() {
        return _size;
      };
      _this2.indexOf = function(key) {
        return _map[key];
      };
      _this2.contains = function(key) {
        return typeof _map[key] != "undefined";
      };
      return _this2;
    };
    return _this;
  };
  var createDataURL = function(width, height, getPixel) {
    const gif = gifImage(width, height);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y));
      }
    }
    const b = byteArrayOutputStream();
    gif.write(b);
    const base64 = base64EncodeOutputStream();
    const bytes = b.toByteArray();
    for (let i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();
    return "data:image/gif;base64," + base64;
  };
  var qrcode_default = qrcode;
  var stringToBytes = qrcode.stringToBytes;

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
    const dados2 = new TextEncoder().encode(`${salt}:${senha}`);
    const buffer = await crypto.subtle.digest("SHA-256", dados2);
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
  function mapaBase(produtos2) {
    const base2 = /* @__PURE__ */ new Map();
    produtos2.forEach((p) => {
      if (base2.has(p.sku)) return;
      base2.set(p.sku, {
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
    return base2;
  }
  function resumoDeVendas(descontado, base2, produtos2, desconhecidosContados, nomesContados = /* @__PURE__ */ new Map()) {
    const codigosPorSku = /* @__PURE__ */ new Map();
    produtos2.forEach((p) => {
      if (!String(p.ean).startsWith("SEM-EAN:")) codigosPorSku.set(p.sku, [...codigosPorSku.get(p.sku) || [], p.ean]);
    });
    const descricoes = /* @__PURE__ */ new Map();
    descontado.vendido.forEach((v, sku) => {
      const info = base2.get(sku);
      descricoes.set(sku, { descricao: info && info.descricao || nomesContados.get(sku) || "", grupoLinha: info && info.grupoLinha || "", codigos: (codigosPorSku.get(sku) || []).join(" / ") });
    });
    const resumo = listasDeVendas(descontado, descricoes, desconhecidosContados);
    resumo.unidades = resumo.vendas.reduce((a, l) => a + l.vendido, 0);
    return resumo;
  }
  function resumirVendas(sessoesEntrada, produtosEntrada = [], desconhecidosEntrada = []) {
    const { sessoes, desconhecidos } = reconhecerPelaLista(sessoesEntrada, produtosEntrada, desconhecidosEntrada);
    const produtos2 = produtosEntrada;
    const descontado = aplicarVendas(sessoes);
    const contados = /* @__PURE__ */ new Map();
    desconhecidos.forEach((d) => contados.set(d.ean, (contados.get(d.ean) || 0) + d.qtd));
    return { descontado, vendas: resumoDeVendas(descontado, mapaBase(produtos2), produtos2, contados) };
  }
  function textoSetores(setores) {
    return [...setores.entries()].map(([setor, qtd]) => `${setor} ${formatarQtd(qtd)}`).join(" · ");
  }
  var QUANTIDADE_ABSURDA = 5e3;
  function avisosContagem(sessoes, produtos2 = []) {
    const base2 = mapaBase(produtos2);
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
    const foraDaBase = base2.size ? [...totais.keys()].filter((sku) => !base2.has(sku)).map((sku) => `SKU ${sku}`) : [];
    if (negativos.length) avisos.push(`Quantidade total NEGATIVA: ${lista(negativos)}.`);
    if (absurdas.length) avisos.push(`Quantidade muito alta, confira: ${lista(absurdas)}.`);
    if (foraDaBase.length) avisos.push(`Contado mas fora da base deste computador: ${lista(foraDaBase)}.`);
    if (vazias.length) avisos.push(`Sessão sem nenhuma leitura: ${lista(vazias)}.`);
    return avisos;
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
    const nuvem2 = await getConfig("nuvemConsolidado", null);
    if (!nuvem2 || !nuvem2.balanco) return null;
    const { balanco } = nuvem2;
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
    for (const s of nuvem2.sessoes) {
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
      atualizadoEm: nuvem2.atualizadoEm,
      dispositivos: nuvem2.dispositivos,
      ajustes: nuvem2.ajustes || [],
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

  // js/src/listaVendas.js
  var fmt = (n) => (Number(n) || 0).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  var comparar = (a, b) => String(a).localeCompare(String(b), "pt-BR", { numeric: true, sensitivity: "base" });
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
        visiveis = visiveis.slice().sort((a, b) => estado.sentido * (NUMERICAS.has(k) ? a[k] - b[k] : comparar(valorCelula(a, k), valorCelula(b, k))));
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
  function mostrarBlocoVendas(blocos, resultado) {
    const v = resultado.vendas;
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

  // js/src/progresso.js
  function progressoDaLista(produtos2, skusContados) {
    const porSku = /* @__PURE__ */ new Map();
    produtos2.forEach((p) => {
      if (!porSku.has(p.sku)) porSku.set(p.sku, (p.grupoLinha || "").trim() || "Sem grupo");
    });
    const grupos = /* @__PURE__ */ new Map();
    let contados = 0;
    porSku.forEach((grupo, sku) => {
      const g = grupos.get(grupo) || { grupo, total: 0, contados: 0 };
      g.total++;
      if (skusContados.has(sku)) {
        g.contados++;
        contados++;
      }
      grupos.set(grupo, g);
    });
    const total = porSku.size;
    const lista = [...grupos.values()].map((g) => ({ ...g, pct: g.total ? g.contados / g.total * 100 : 0 })).sort((a, b) => String(a.grupo ?? "").localeCompare(String(b.grupo ?? ""), "pt-BR"));
    return { total, contados, pct: total ? contados / total * 100 : null, grupos: lista, semContagem: lista.filter((g) => g.contados === 0) };
  }
  var JANELA_MS = 6 * 6e4;
  var MINIMO_RITMO_MS = 2 * 6e4;
  var MINIMO_PREVISAO_MS = 4 * 6e4;
  var Ritmo = class {
    constructor(amostras = []) {
      this.amostras = amostras;
    }
    registrar(t, porAparelho, skus) {
      const ultima = this.amostras[this.amostras.length - 1];
      if (ultima && t - ultima.t < 5e3) return;
      this.amostras.push({ t, porAparelho, skus });
      const corte = t - 3 * JANELA_MS;
      while (this.amostras.length > 2 && this.amostras[0].t < corte) this.amostras.shift();
    }
    // Amostra mais antiga ainda dentro da janela (em relação à última).
    _inicio() {
      const fim = this.amostras[this.amostras.length - 1];
      if (!fim) return null;
      return this.amostras.find((a) => fim.t - a.t <= JANELA_MS && a !== fim) || null;
    }
    // Bips por minuto de um computador, ou null se ainda não dá para saber.
    bipsPorMinuto(uid) {
      const fim = this.amostras[this.amostras.length - 1];
      const ini = this._inicio();
      if (!fim || !ini || fim.t - ini.t < MINIMO_RITMO_MS) return null;
      const antes = ini.porAparelho[uid];
      const depois = fim.porAparelho[uid];
      if (antes === void 0 || depois === void 0) return null;
      return Math.max(depois - antes, 0) / ((fim.t - ini.t) / 6e4);
    }
    // Quando acaba, pelo ritmo de produtos NOVOS contados. Devolve { minutos, aprox } ou null.
    previsao(totalLista, contados) {
      const fim = this.amostras[this.amostras.length - 1];
      const ini = this._inicio();
      if (!fim || !ini || fim.t - ini.t < MINIMO_PREVISAO_MS) return null;
      const novos = fim.skus - ini.skus;
      const faltam = totalLista - contados;
      if (faltam <= 0) return { minutos: 0 };
      if (novos <= 0) return null;
      return { minutos: faltam / (novos / ((fim.t - ini.t) / 6e4)) };
    }
  };

  // js/src/alertas.js
  var PADRAO = {
    minutosParado: 10,
    // computador sem bipar há mais que isso
    minutosPendentes: 5,
    // leituras esperando envio há mais que isso
    unidadesSuspeitas: 100,
    // de uma vez, num só produto
    repeticoesSuspeitas: 20,
    // o mesmo produto, em 1 minuto
    janelaMs: 6e4
  };
  var Monitor = class {
    constructor() {
      this.ultima = /* @__PURE__ */ new Map();
      this.janela = /* @__PURE__ */ new Map();
      this.pendentesDesde = /* @__PURE__ */ new Map();
      this.eventos = /* @__PURE__ */ new Map();
      this.sessoesVistas = /* @__PURE__ */ new Set();
      this.primeira = true;
    }
    // sessoes: [{ id, dispositivo, setor, itens: [{sku, qtd}] }]; dispositivos: [{ uid, nome, pendentes }]
    // Devolve os alertas de EVENTO novos desta amostra (quantidade suspeita).
    amostrar(agora, sessoes, dispositivos, config = PADRAO) {
      const novos = [];
      const vistos = /* @__PURE__ */ new Set();
      sessoes.forEach((s) => s.itens.forEach((i) => {
        const k = `${s.id}|${i.sku}`;
        vistos.add(k);
        const novoNaSessao = !this.primeira && this.sessoesVistas.has(s.id) && !this.ultima.has(k);
        const antes = novoNaSessao ? 0 : this.ultima.get(k);
        this.ultima.set(k, i.qtd);
        const hist = (this.janela.get(k) || (novoNaSessao ? [{ t: agora - 1, qtd: 0 }] : [])).filter((h) => agora - h.t <= config.janelaMs);
        hist.push({ t: agora, qtd: i.qtd });
        this.janela.set(k, hist);
        if (this.primeira || antes === void 0) return;
        const salto = i.qtd - antes;
        const nome = `${s.dispositivo || "Computador"} (${s.setor || "sem setor"})`;
        if (salto >= config.unidadesSuspeitas) {
          this._evento(novos, `salto|${k}|${agora}`, "quantidade", `${nome}: o produto ${i.sku} subiu ${salto} unidades de uma vez. Confira se não foi engano de digitação.`);
        }
        const ganho = i.qtd - hist[0].qtd;
        if (ganho > config.repeticoesSuspeitas && salto > 0 && salto < config.unidadesSuspeitas) {
          const chave = `rep|${k}|${Math.floor(agora / config.janelaMs)}`;
          if (![...this.eventos.keys()].some((c) => c.startsWith(`rep|${k}|`) && agora - this.eventos.get(c).quando < config.janelaMs * 2)) {
            this._evento(novos, chave, "quantidade", `${nome}: o produto ${i.sku} foi lido ${ganho} vezes em 1 minuto. Confira se o leitor não está repetindo.`);
          }
        }
      }));
      sessoes.forEach((s) => this.sessoesVistas.add(s.id));
      [...this.ultima.keys()].forEach((k) => {
        if (!vistos.has(k)) {
          this.ultima.delete(k);
          this.janela.delete(k);
        }
      });
      dispositivos.forEach((d) => {
        if (d.pendentes > 0) {
          if (!this.pendentesDesde.has(d.uid)) this.pendentesDesde.set(d.uid, agora);
        } else this.pendentesDesde.delete(d.uid);
      });
      [...this.pendentesDesde.keys()].forEach((u) => {
        if (!dispositivos.some((d) => d.uid === u)) this.pendentesDesde.delete(u);
      });
      this.primeira = false;
      return novos;
    }
    _evento(novos, chave, tipo, texto2) {
      if (this.eventos.has(chave)) return;
      const a = { chave, tipo, texto: texto2, nivel: "atencao", quando: Date.now() };
      this.eventos.set(chave, a);
      novos.push(a);
    }
    // Alertas de ESTADO (valem enquanto a situação durar) + os de evento ainda não dispensados.
    avaliar({ agora, dispositivos, sessoes, vendasMaiores = [], semContagem = [], haContagem = false, config = PADRAO }) {
      const lista = [];
      dispositivos.forEach((d) => {
        const minhas = sessoes.filter((s) => (s.uid ? s.uid === d.uid : s.dispositivo === d.nome) && s.status !== "finalizada");
        const ultima = minhas.map((s) => s.ultimaLeitura ? new Date(s.ultimaLeitura).getTime() : 0).sort((a, b) => a - b).pop() || 0;
        if (minhas.length && ultima && agora - ultima > config.minutosParado * 6e4) {
          lista.push({ chave: `parado|${d.uid}`, tipo: "parado", nivel: "atencao", texto: `${d.nome} está há ${Math.round((agora - ultima) / 6e4)} min sem bipar. Veja se está tudo bem por lá.` });
        }
        const desde = this.pendentesDesde.get(d.uid);
        if (desde && agora - desde > config.minutosPendentes * 6e4) {
          lista.push({ chave: `pendente|${d.uid}`, tipo: "pendente", nivel: "atencao", texto: `${d.nome} tem ${d.pendentes} leitura${d.pendentes > 1 ? "s" : ""} esperando envio há mais de ${config.minutosPendentes < 1 ? "alguns segundos" : `${config.minutosPendentes} min`}. Confira a internet dele.` });
        }
      });
      if (vendasMaiores.length) {
        lista.push({
          chave: `vendas|${vendasMaiores.map((v) => v.chave).sort().join(",")}`,
          tipo: "vendas",
          nivel: "atencao",
          texto: `${vendasMaiores.length} produto${vendasMaiores.length > 1 ? "s" : ""} com venda maior que a contagem (${vendasMaiores.slice(0, 3).map((v) => v.sku || v.codigo || v.chave).join(", ")}${vendasMaiores.length > 3 ? "…" : ""}). Veja a lista “Vendas maiores que a contagem”.`
        });
      }
      if (haContagem && semContagem.length) {
        lista.push({
          chave: `faltando|${semContagem.map((g) => g.grupo).sort().join(",")}`,
          tipo: "faltando",
          nivel: "info",
          texto: `Faltando contar: ${semContagem.slice(0, 6).map((g) => g.grupo).join(", ")}${semContagem.length > 6 ? ` e mais ${semContagem.length - 6}` : ""}.`
        });
      }
      return [...lista, ...this.eventos.values()];
    }
  };

  // js/src/parearLink.js
  function linkDaLoja(codigo, enderecoBase) {
    return `${enderecoBase}coleta.html#loja=${String(codigo).toUpperCase().replace(/[^A-Z0-9]/g, "")}`;
  }

  // js/src/painel.js
  var SEM_CONTATO_MS = 15e4;
  var PARADO_MS = 5 * 6e4;
  var MAX_LINHAS = 300;
  var $ = (id) => document.getElementById(id);
  var nuvem = window.BipNuvem;
  var liberado = false;
  var base = /* @__PURE__ */ new Map();
  var produtos = [];
  var dados = null;
  var codigoDesenhado = "";
  var CHAVE_CFG = "bipabip_painel_alertas";
  var CHAVE_RITMO = "bipabip_painel_ritmo";
  var CHAVE_ENTENDI = "bipabip_painel_entendi";
  var lerJson = (armazem, chave, padrao) => {
    try {
      return JSON.parse(armazem.getItem(chave)) || padrao;
    } catch (_) {
      return padrao;
    }
  };
  var cfg = { ...PADRAO, som: false, vibrar: false, ...lerJson(localStorage, CHAVE_CFG, {}) };
  var monitor = new Monitor();
  var ritmo = new Ritmo(lerJson(sessionStorage, CHAVE_RITMO, []));
  var dispensados = new Set(lerJson(sessionStorage, CHAVE_ENTENDI, []));
  var jaAvisados = /* @__PURE__ */ new Set();
  var guardarCfg = () => localStorage.setItem(CHAVE_CFG, JSON.stringify({ minutosParado: cfg.minutosParado, minutosPendentes: cfg.minutosPendentes, som: cfg.som, vibrar: cfg.vibrar }));
  window.__painelMonitor = monitor;
  async function carregarBase() {
    produtos = await obterProdutosComCorrecoes();
    base = mapaBase(produtos);
  }
  montarGateSenha({
    onLiberado: async () => {
      $("view-painel").classList.remove("hidden");
      liberado = true;
      await carregarBase();
      await conferirCorrecoes();
      if (nuvem) await nuvem.pronto;
      await atualizar();
    }
  });
  var haQuanto = (ms) => {
    const min = Math.round(ms / 6e4);
    if (min < 1) return "menos de 1 min";
    return min < 90 ? `${min} min` : `${Math.round(min / 60)} h`;
  };
  var unidades = (s) => s.itens.reduce((a, i) => a + i.qtd, 0) + (s.desconhecidos || []).reduce((a, d) => a + d.qtd, 0);
  var hora = (iso) => iso ? formatarDataHora(iso).slice(0, 16) : "—";
  async function atualizar() {
    if (!liberado) return;
    const configurada = !!(nuvem && nuvem.configurada);
    const logado = configurada && (nuvem.gestor.ativo || nuvem.gestor.pausado);
    $("semNuvem").classList.toggle("hidden", configurada);
    $("cardConta").classList.toggle("hidden", !configurada || logado);
    $("painel").classList.toggle("hidden", !logado);
    if (!logado) {
      if (configurada && nuvem.gestor.erro) $("contaErro").textContent = nuvem.gestor.erro;
      return;
    }
    dados = await carregarConsolidadoAutomatico();
    const g = nuvem.gestor;
    $("infoConta").textContent = `Conta: ${g.email}`;
    desenharCodigo(g.codigo);
    $("ligarEste").classList.toggle("hidden", !!nuvem.situacao.aparelho);
    await desenharBase();
    if (!dados) return;
    $("nomeBalanco").textContent = dados.balanco.nome;
    $("infoBalanco").textContent = `Aberto em ${hora(dados.balanco.iniciadoEm)} · última atualização: ${dados.atualizadoEm ? formatarDataHora(dados.atualizadoEm) : "aguardando"}`;
    const agora = Date.now();
    const reconhecido = reconhecerPelaLista(dados.sessoes, produtos, []);
    const sessoes = reconhecido.sessoes;
    const { descontado, vendas } = resumirVendas(sessoes, produtos, sessoes.flatMap((s) => s.desconhecidos || []));
    const porSku = /* @__PURE__ */ new Map();
    descontado.sessoes.forEach((s) => s.itens.forEach((i) => {
      const linha = porSku.get(i.sku) || { sku: i.sku, total: 0, contado: 0, vendido: descontado.vendido.get(i.sku) || 0, origem: /* @__PURE__ */ new Map() };
      linha.total += i.qtd;
      linha.contado += i.bruto;
      const origem = `${s.setor} [${s.dispositivo}]`;
      linha.origem.set(origem, (linha.origem.get(origem) || 0) + i.bruto);
      porSku.set(i.sku, linha);
    }));
    descontado.vendido.forEach((v, chave) => {
      if (!chave.startsWith("DESCONHECIDO:") && !porSku.has(chave)) porSku.set(chave, { sku: chave, total: 0, contado: 0, vendido: v, origem: /* @__PURE__ */ new Map() });
    });
    mostrarBlocoVendas([$("blocoVendasPainel")], { vendas });
    $("kUnidades").textContent = formatarQtd(sessoes.reduce((a, s) => a + unidades(s), 0));
    const skusContados = new Set([...porSku.values()].filter((l) => l.contado !== 0).map((l) => l.sku));
    $("kSkus").textContent = formatarQtd(skusContados.size);
    $("kVendas").textContent = formatarQtd(descontado.registros.length);
    const progresso = progressoDaLista(produtos, skusContados);
    $("kPct").textContent = progresso.pct === null ? "—" : `${Math.floor(progresso.pct)}%`;
    const comContato = dados.dispositivos.filter((d) => agora - d.vistoEm < SEM_CONTATO_MS);
    $("kOnline").textContent = `${comContato.length} de ${dados.dispositivos.length}`;
    const avisos = [];
    const porAparelho = {};
    dados.dispositivos.forEach((d) => {
      porAparelho[d.uid] = sessoes.filter((s) => s.uid ? s.uid === d.uid : s.dispositivo === d.nome).reduce((a, s) => a + unidades(s), 0);
    });
    ritmo.registrar(agora, porAparelho, skusContados.size);
    sessionStorage.setItem(CHAVE_RITMO, JSON.stringify(ritmo.amostras));
    const textoRitmo = (uid) => {
      const r = ritmo.bipsPorMinuto(uid);
      return r === null ? "calculando…" : `${r.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} por min`;
    };
    const cartoesAparelhos = [];
    $("tAparelhos").innerHTML = dados.dispositivos.slice().sort((a, b) => String(a.nome ?? "").localeCompare(String(b.nome ?? ""))).map((d) => {
      const minhas = sessoes.filter((s) => s.uid ? s.uid === d.uid : s.dispositivo === d.nome);
      const skus = new Set(minhas.flatMap((s) => s.itens.map((i) => i.sku)));
      const ultima = minhas.map((s) => s.ultimaLeitura || "").sort().pop() || "";
      const aberta = minhas.some((s) => s.status !== "finalizada");
      const online = agora - d.vistoEm < SEM_CONTATO_MS;
      let situacao = "Ligado, sem contagem aberta";
      let classe = "";
      if (!online) {
        situacao = `Sem contato há ${haQuanto(agora - d.vistoEm)}`;
        classe = aberta ? "alerta" : "";
      } else if (aberta && ultima && agora - new Date(ultima).getTime() > PARADO_MS) {
        situacao = `Parado há ${haQuanto(agora - new Date(ultima).getTime())}`;
        classe = "atencao";
      } else if (aberta) {
        situacao = "Contando";
        classe = "ok";
      }
      if (!online && aberta) avisos.push(`${d.nome} está sem contato com contagem aberta: pode haver leituras que ainda não chegaram.`);
      const total = minhas.reduce((a, s) => a + unidades(s), 0);
      cartoesAparelhos.push(`<div class="cartao-item"><div class="cartao-topo"><b>${escapar(d.nome)}</b><span class="situacao ${classe}">${situacao}</span></div>
      <div class="cartao-grande">${formatarQtd(total)}<small> unidades</small></div>
      <div class="cartao-linhas"><span>${escapar(d.setor || "—")} · ${escapar(d.operador || "—")}</span><span>${skus.size} produtos · ${textoRitmo(d.uid)}</span><span>Última leitura: ${hora(ultima)}</span></div>
      <button class="ghost" data-remover="${escapar(d.uid)}" data-nome="${escapar(d.nome)}">Remover</button></div>`);
      return `<tr><td><b>${escapar(d.nome)}</b></td><td>${escapar(d.setor || "—")}</td><td>${escapar(d.operador || "—")}</td><td>${skus.size}</td><td>${formatarQtd(total)}</td><td>${textoRitmo(d.uid)}</td><td>${hora(ultima)}</td><td><span class="situacao ${classe}">${situacao}</span></td><td><button class="ghost" data-remover="${escapar(d.uid)}" data-nome="${escapar(d.nome)}">Remover</button></td></tr>`;
    }).join("") || '<tr><td colspan="9">Nenhum computador ligado ainda. Use o link abaixo.</td></tr>';
    $("cartoesAparelhos").innerHTML = cartoesAparelhos.join("") || '<p class="nota">Nenhum computador ligado ainda. Use o link abaixo.</p>';
    document.querySelectorAll("[data-remover]").forEach((b) => b.addEventListener("click", async () => {
      if (!await confirmar(`Remover ${b.dataset.nome}? Ele para de enviar até ser ligado de novo. O que já chegou continua na soma.`)) return;
      await nuvem.removerAparelho(b.dataset.remover).catch(() => toast("Não foi possível remover agora.", "erro"));
    }));
    $("cartoesSessoes").innerHTML = sessoes.map((s) => `<div class="cartao-item"><div class="cartao-topo"><b>${escapar(s.setor)}</b><span>${escapar(s.status)}${s.fonte === "zip" ? " (.zip)" : ""}</span></div>
    <div class="cartao-grande">${formatarQtd(unidades(s))}<small> unidades</small></div>
    <div class="cartao-linhas"><span>${escapar(s.operador)} · ${escapar(s.dispositivo)}</span><span>${s.itens.length} produtos · última leitura ${hora(s.ultimaLeitura || s.fim)}</span></div>${htmlAjustes(s)}</div>`).join("") || '<p class="nota">Nenhuma sessão neste balanço ainda.</p>';
    $("tSessoes").innerHTML = sessoes.map((s) => `<tr><td>${escapar(s.setor)}</td><td>${escapar(s.operador)}</td><td>${escapar(s.dispositivo)}</td><td>${escapar(s.status)}${s.fonte === "zip" ? " (.zip)" : ""}</td><td>${s.itens.length}</td><td>${formatarQtd(unidades(s))}</td><td>${hora(s.ultimaLeitura || s.fim)}</td><td>${htmlAjustes(s)}</td></tr>`).join("") || '<tr><td colspan="8">Nenhuma sessão neste balanço ainda.</td></tr>';
    desenharCorrecoes();
    const termo = chaveTexto($("buscaConsolidado").value);
    const linhas = [...porSku.values()].map((l) => ({ ...l, nome: (base.get(l.sku) || {}).descricao || "" })).filter((l) => !termo || chaveTexto(l.sku).includes(termo) || chaveTexto(l.nome).includes(termo)).sort((a, b) => String(a.sku ?? "").localeCompare(String(b.sku ?? ""), "pt-BR", { numeric: true }));
    $("tConsolidado").innerHTML = linhas.slice(0, MAX_LINHAS).map((l) => `<tr><td>${escapar(l.sku)}</td><td>${escapar(l.nome)}</td><td>${formatarQtd(l.contado)}</td><td>${l.vendido ? formatarQtd(l.vendido) : "—"}</td><td><b>${formatarQtd(l.total)}</b></td><td>${escapar(textoSetores(l.origem))}</td></tr>`).join("") || '<tr><td colspan="6">Nada contado ainda.</td></tr>';
    $("cartoesProdutos").innerHTML = linhas.slice(0, MAX_LINHAS).map((l) => `<div class="cartao-item"><div class="cartao-topo"><b>${escapar(l.nome || l.sku)}</b><span>SKU ${escapar(l.sku)}</span></div>
    <div class="cartao-grande">${formatarQtd(l.total)}<small> valem (Final)</small></div>
    <div class="cartao-linhas"><span>Contado ${formatarQtd(l.contado)}${l.vendido ? ` · Vendido ${formatarQtd(l.vendido)}` : ""}</span><span>${escapar(textoSetores(l.origem))}</span></div></div>`).join("") || '<p class="nota">Nada contado ainda.</p>';
    $("notaConsolidado").textContent = linhas.length > MAX_LINHAS ? `Mostrando ${MAX_LINHAS} de ${linhas.length}. Use a busca; a lista completa sai no Dashboard.` : "";
    desenharProgresso(progresso, agora);
    desenharAlertas(agora, { sessoes, dispositivos: dados.dispositivos, vendas, progresso, haContagem: skusContados.size > 0 });
    avisos.push(...avisosContagem(sessoes, produtos));
    if (!base.size) avisos.unshift("Este computador não tem a base do Onepet: importe em Configurações para a lista ser enviada aos outros e para ver valores.");
    if (nuvem.gestor.erro) avisos.unshift(nuvem.gestor.erro);
    $("avisosPainel").innerHTML = avisos.length ? `<div class="aviso-base atencao">Vale conferir:<small>${avisos.map(escapar).join("<br>")}</small></div>` : "";
  }
  function htmlAjustes(s) {
    const doc = (dados && dados.ajustes ? dados.ajustes : []).find((a) => a.sessaoId === s.id);
    const lista = doc ? doc.lista : [];
    if (!lista.length) return '<span class="nota">ajustes manuais: 0</span>';
    const nome = (chave) => String(chave).startsWith("DESCONHECIDO:") ? `Desconhecido: ${chave.slice(13)}` : (base.get(chave) || {}).descricao || `SKU ${chave}`;
    return `<details class="ajustes-sessao"><summary>ajustes manuais: ${lista.length}</summary><ul>${lista.map((a) => `<li><b>${escapar(nome(a.chave))}</b>: de ${formatarQtd(a.de)} para ${formatarQtd(a.para)} · ${hora(a.ts)} · ${escapar(s.dispositivo)}</li>`).join("")}</ul></details>`;
  }
  function desenharCorrecoes() {
    const g = nuvem.gestor;
    const lista = g.correcoes || [];
    const vezes = /* @__PURE__ */ new Map();
    lista.forEach((c) => vezes.set(c.ean, (vezes.get(c.ean) || 0) + 1));
    const repetidos = [...vezes].filter(([, n]) => n > 1).map(([ean]) => ean);
    $("avisoCorrecoes").innerHTML = g.correcoesLiberadas === false ? '<div class="aviso-base atencao">As regras novas do Firestore ainda não foram publicadas, então a correção pela gerente ainda não funciona. Veja o passo 6 do GUIA_FIREBASE.md.</div>' : repetidos.length ? `<div class="aviso-base atencao">${repetidos.map((e) => `O código ${escapar(e)} foi corrigido ${vezes.get(e)} vezes: confira. Vale a correção mais nova.`).join("<br>")}</div>` : "";
    const vistos = /* @__PURE__ */ new Set();
    $("listaCorrecoes").innerHTML = lista.map((c) => {
      const vale = !vistos.has(c.ean);
      vistos.add(c.ean);
      return `<div class="cartao-item"><div class="cartao-topo"><b>${escapar(c.ean)}</b><span>${vale ? "vale" : "substituída por outra mais nova"}</span></div>
      <div class="cartao-linhas"><span><b>${escapar(c.descricao || "(sem nome)")}</b> · SKU ${escapar(c.sku)}</span><span>Feita por ${escapar(c.operador || "—")} no computador ${escapar(c.dispositivo || "—")} · ${hora(c.criadoEm)}</span></div>
      <button class="ghost" data-desfazer-correcao="${escapar(c.id)}" data-nome="${escapar(c.ean)}">Desfazer</button></div>`;
    }).join("") || '<p class="nota">Nenhuma correção feita ainda.</p>';
    document.querySelectorAll("[data-desfazer-correcao]").forEach((b) => b.addEventListener("click", async () => {
      if (!await confirmar(`Desfazer a correção do código ${b.dataset.nome}? Ele volta a ser desconhecido, aqui e nos computadores da loja.`)) return;
      await nuvem.desfazerCorrecao(b.dataset.desfazerCorrecao).then(() => toast("Correção desfeita.", "")).catch(() => toast("Não foi possível desfazer agora.", "erro"));
    }));
    const p = g.publicacao;
    $("listaAtualizada").textContent = p && p.publicadoEm ? `Lista dos computadores atualizada às ${new Date(p.publicadoEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}.` : "";
    $("statusGerente").textContent = g.correcoesLiberadas === false ? "As regras novas do Firestore ainda não foram publicadas: peça à arquiteta para publicar (GUIA_FIREBASE.md, passo 6). Depois disso você cria a senha aqui." : g.acessoGerente ? "Acesso da gerente: LIGADO. Para trocar a senha, toque em “Trocar senha”." : "Acesso da gerente: DESLIGADO. Crie uma senha para ligar.";
    $("btnSenhaGerente").textContent = g.acessoGerente ? "Trocar senha" : "Criar senha da gerente";
    $("btnDesligarGerente").classList.toggle("hidden", !g.acessoGerente);
  }
  async function pedirSenhaNova() {
    return abrirModal(`
    <h3>Senha da gerente</h3>
    <p class="nota">Mínimo de 6 caracteres. Só a gerente deve saber. Ela fica guardada de forma embaralhada (ninguém consegue ler).</p>
    <div class="field"><label for="novaSenhaGerente">Senha</label><input type="password" id="novaSenhaGerente" autocomplete="new-password"></div>
    <div class="field"><label for="novaSenhaGerente2">Repita a senha</label><input type="password" id="novaSenhaGerente2" autocomplete="new-password"></div>
    <div id="erroSenhaGerente" style="color:var(--danger);font-weight:700"></div>
    <div class="row"><button data-acao="nao" class="ghost">Cancelar</button><button data-acao="sim" class="primary">Salvar senha</button></div>
  `, {
      onAbrir(overlay, fechar) {
        const q = (id) => overlay.querySelector(id);
        const salvar = () => {
          const a = q("#novaSenhaGerente").value;
          if (a.length < 6) {
            q("#erroSenhaGerente").textContent = "A senha precisa ter pelo menos 6 caracteres.";
            return;
          }
          if (a !== q("#novaSenhaGerente2").value) {
            q("#erroSenhaGerente").textContent = "As duas senhas não são iguais.";
            return;
          }
          fechar(a);
        };
        q('[data-acao="sim"]').addEventListener("click", salvar);
        q('[data-acao="nao"]').addEventListener("click", () => fechar(null));
        q("#novaSenhaGerente2").addEventListener("keydown", (ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            salvar();
          }
        });
        q("#novaSenhaGerente").focus();
      }
    });
  }
  $("btnSenhaGerente").addEventListener("click", async () => {
    const senha = await pedirSenhaNova();
    if (!senha) return;
    await nuvem.definirSenhaGerente(senha).then(() => toast("Senha da gerente salva. O acesso está ligado.", "")).catch((e) => toast(e.code === "permission-denied" ? "Ainda não dá: as regras novas do Firestore não foram publicadas." : e.message || "Não foi possível salvar agora.", "erro"));
    await atualizar();
  });
  $("btnDesligarGerente").addEventListener("click", async () => {
    if (!await confirmar("Desligar o acesso da gerente? Ela não consegue mais corrigir código até você criar outra senha.")) return;
    await nuvem.desligarAcessoGerente().then(() => toast("Acesso da gerente desligado.", "")).catch(() => toast("Não foi possível desligar agora.", "erro"));
    await atualizar();
  });
  function desenharProgresso(progresso, agora) {
    const barra = $("barraGeral");
    if (progresso.pct === null) {
      $("barraGeralCheia").style.width = "0%";
      $("textoProgresso").textContent = "Este computador ainda não tem a lista de produtos (importe o CSV do Onepet em Configurações).";
      $("textoPrevisao").textContent = "Previsão de término: calculando…";
      $("barrasGrupos").innerHTML = "";
      return;
    }
    barra.setAttribute("aria-valuenow", String(Math.floor(progresso.pct)));
    $("barraGeralCheia").style.width = `${progresso.pct}%`;
    $("textoProgresso").innerHTML = `<b>${Math.floor(progresso.pct)}%</b> da lista já foi contada: ${formatarQtd(progresso.contados)} de ${formatarQtd(progresso.total)} produtos.`;
    const prev = ritmo.previsao(progresso.total, progresso.contados);
    if (!prev) $("textoPrevisao").textContent = "Previsão de término: calculando… (precisa de uns 4 minutos de contagem com o Painel aberto)";
    else if (prev.minutos === 0) $("textoPrevisao").textContent = "Previsão de término: a lista toda já foi contada.";
    else {
      const fim = new Date(agora + prev.minutos * 6e4);
      $("textoPrevisao").textContent = `Previsão de término: por volta de ${fim.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} (conta simples, pelo ritmo de produtos novos nos últimos minutos).`;
    }
    $("barrasGrupos").innerHTML = progresso.grupos.map((g) => `<div class="grupo-barra"><div class="grupo-topo"><span>${escapar(g.grupo)}</span><b>${Math.floor(g.pct)}%</b></div>
    <div class="barra pequena"><div class="barra-cheia" style="width:${g.pct}%"></div></div></div>`).join("");
  }
  function desenharAlertas(agora, { sessoes, dispositivos, vendas, progresso, haContagem }) {
    monitor.amostrar(agora, sessoes, dispositivos, cfg);
    const todos = monitor.avaliar({
      agora,
      dispositivos,
      sessoes,
      vendasMaiores: vendas.maiores || [],
      semContagem: progresso.pct === null ? [] : progresso.semContagem,
      haContagem,
      config: cfg
    });
    const ativos = new Set(todos.map((a) => a.chave));
    [...dispensados].forEach((c) => {
      if (!ativos.has(c)) dispensados.delete(c);
    });
    [...jaAvisados].forEach((c) => {
      if (!ativos.has(c)) jaAvisados.delete(c);
    });
    const visiveis = todos.filter((a) => !dispensados.has(a.chave));
    const novos = visiveis.filter((a) => !jaAvisados.has(a.chave));
    novos.forEach((a) => jaAvisados.add(a.chave));
    if (novos.length) {
      if (cfg.som) {
        try {
          tocarBip(false);
        } catch (_) {
        }
      }
      if (cfg.vibrar && navigator.vibrate) navigator.vibrate([250, 120, 250]);
    }
    $("alertasPainel").innerHTML = visiveis.length ? `<div class="aviso-base atencao caixa-alertas" role="alert"><div class="alertas-titulo">${visiveis.length === 1 ? "1 aviso" : `${visiveis.length} avisos`}</div>${visiveis.map((a) => `<div class="alerta-linha" data-tipo="${escapar(a.tipo)}"><span>${escapar(a.texto)}</span><button class="ghost" data-entendi="${escapar(a.chave)}">Entendi</button></div>`).join("")}</div>` : "";
    document.querySelectorAll("[data-entendi]").forEach((b) => b.addEventListener("click", () => {
      const chave = b.dataset.entendi;
      dispensados.add(chave);
      monitor.eventos.delete(chave);
      sessionStorage.setItem(CHAVE_ENTENDI, JSON.stringify([...dispensados]));
      atualizar();
    }));
  }
  function desenharCodigo(codigo) {
    if (!codigo || codigo === codigoDesenhado) return;
    codigoDesenhado = codigo;
    $("codigoPareamento").textContent = `${codigo.slice(0, 4)}-${codigo.slice(4)}`;
    const endereco = location.protocol === "file:" ? URL_PUBLICADA : new URL("./", location.href).href;
    const link = linkDaLoja(codigo, endereco);
    $("linkLoja").value = link;
    const qr = qrcode_default(0, "M");
    qr.addData(link);
    qr.make();
    $("qrPareamento").innerHTML = qr.createSvgTag({ cellSize: 5, margin: 8, scalable: true });
  }
  async function desenharBase() {
    const p = nuvem.gestor.publicacao;
    const info = await getConfig("baseImportInfo", null);
    $("btnPublicarMesmoAssim").classList.toggle("hidden", !(p && p.situacao === "confirmar"));
    let texto2;
    if (p && p.situacao === "enviando") texto2 = `Enviando… parte ${p.parte} de ${p.partes}.`;
    else if (p && p.situacao === "confirmar") texto2 = `ATENÇÃO: a base importada agora tem ${p.novos} produtos e a que está nos computadores tem ${p.produtos}. Confira se o arquivo é o certo.`;
    else if (p) texto2 = `Enviada: ${p.produtos.toLocaleString("pt-BR")} produtos, ${formatarDataHora(p.publicadoEm)}.`;
    else texto2 = info && info.origem !== "nuvem" ? "Verificando…" : "Nenhuma base do Onepet importada neste computador ainda.";
    $("infoBase").textContent = texto2;
  }
  $("btnEntrarNuvem").addEventListener("click", async (ev) => {
    $("contaErro").textContent = "";
    ev.target.disabled = true;
    try {
      await nuvem.entrarGestor($("inputEmailNuvem").value, $("inputSenhaNuvem").value);
      $("inputSenhaNuvem").value = "";
      await atualizar();
      if (!nuvem.situacao.aparelho && nuvem.gestor.codigo) await ligarComputador(nuvem.gestor.codigo, { ehGestor: true });
    } catch (e) {
      $("contaErro").textContent = e.message;
    }
    ev.target.disabled = false;
    await atualizar();
  });
  $("inputSenhaNuvem").addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") $("btnEntrarNuvem").click();
  });
  $("btnSairConta").addEventListener("click", async () => {
    await nuvem.sairGestor();
    await atualizar();
  });
  $("btnLigarEste").addEventListener("click", async () => {
    await ligarComputador(nuvem.gestor.codigo, { ehGestor: true });
    await atualizar();
  });
  $("btnNovoCodigo").addEventListener("click", async () => {
    if (!await confirmar("Gerar outro código? O atual deixa de funcionar. Computadores já ligados continuam ligados.")) return;
    await nuvem.gerarCodigo().catch(() => toast("Não foi possível gerar agora.", "erro"));
  });
  $("btnNovoBalanco").addEventListener("click", async () => {
    if (!await confirmar("Abrir um balanço NOVO? A soma recomeça do zero. Finalize antes as contagens abertas: o que for bipado nelas fica no balanço antigo, que sai desta tela (continua guardado na nuvem).")) return;
    await nuvem.novoBalanco().then(() => toast("Balanço novo aberto.", "")).catch(() => toast("Não foi possível abrir agora (sem internet?).", "erro"));
  });
  $("btnPublicarMesmoAssim").addEventListener("click", () => nuvem.publicarBase({ forcar: true }).catch(() => toast("Não foi possível enviar agora.", "erro")));
  $("buscaConsolidado").addEventListener("input", () => atualizar());
  $("cfgParado").value = cfg.minutosParado;
  $("cfgSom").checked = !!cfg.som;
  $("cfgVibrar").checked = !!cfg.vibrar;
  $("cfgParado").addEventListener("change", () => {
    const n = Math.round(Number($("cfgParado").value));
    cfg.minutosParado = n >= 1 && n <= 120 ? n : PADRAO.minutosParado;
    $("cfgParado").value = cfg.minutosParado;
    guardarCfg();
    atualizar();
  });
  $("cfgSom").addEventListener("change", () => {
    cfg.som = $("cfgSom").checked;
    guardarCfg();
    if (cfg.som) {
      try {
        tocarBip(true);
      } catch (_) {
      }
    }
  });
  $("cfgVibrar").addEventListener("change", () => {
    cfg.vibrar = $("cfgVibrar").checked;
    guardarCfg();
    if (cfg.vibrar && navigator.vibrate) navigator.vibrate(200);
  });
  $("btnCopiarLink").addEventListener("click", async () => {
    const campo = $("linkLoja");
    try {
      await navigator.clipboard.writeText(campo.value);
      toast("Link copiado. Cole numa mensagem para quem vai contar.", "");
    } catch (_) {
      campo.select();
      toast("Selecionei o link: use Ctrl+C para copiar.", "");
    }
  });
  var agendado = null;
  var agendar = () => {
    clearTimeout(agendado);
    agendado = setTimeout(atualizar, 400);
  };
  ["bip:consolidado", "bip:nuvem", "bip:mudou"].forEach((e) => window.addEventListener(e, agendar));
  window.addEventListener("bip:base-importada", async () => {
    await carregarBase();
    agendar();
  });
  window.addEventListener("bip:correcoes", async () => {
    await carregarBase();
    agendar();
  });
  var assinaturaCorrecoes = null;
  async function conferirCorrecoes() {
    if (!liberado) return;
    const c = await listarCorrecoes();
    const assinatura = `${c.length}|${c[0] ? c[0].data_correcao : ""}`;
    const mudou = assinaturaCorrecoes !== null && assinatura !== assinaturaCorrecoes;
    assinaturaCorrecoes = assinatura;
    if (!mudou) return;
    await carregarBase();
    if (nuvem) nuvem.publicarBase().catch((e) => console.warn("publicação:", e.message));
    agendar();
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) conferirCorrecoes();
  });
  setInterval(async () => {
    if (document.hidden) return;
    await conferirCorrecoes();
    atualizar();
  }, 15e3);
})();
