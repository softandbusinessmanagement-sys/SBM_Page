(function () {
  'use strict';
  const root = document.getElementById('toolRoot');
  if (!root || !window.SBM) return;
  const { escape: esc } = SBM;
  const L = window.SBMToolLogic;

  const tabs = [
    ['text', 'fa-font', 'Texto'],
    ['json', 'fa-brackets-curly', 'JSON'],
    ['codec', 'fa-right-left', 'URL / Base64'],
    ['ids', 'fa-key', 'Claves e IDs'],
    ['color', 'fa-palette', 'Color'],
    ['html', 'fa-code', 'HTML'],
  ];

  root.innerHTML = `
    <div class="sbm-app-tabs" role="tablist" aria-label="Herramientas de WEBTOOLS PRO">
      ${tabs.map(([id, icon, label], i) => `<button type="button" class="sbm-app-tab${i === 0 ? ' is-active' : ''}" role="tab" aria-selected="${i === 0}" data-tab="${id}"><i class="fa-solid ${icon}"></i> ${label}</button>`).join('')}
    </div>
    <div class="sbm-layout">
      <section class="sbm-panel">
        <div data-panel="text" class="sbm-app-panel">
          <div class="sbm-panel-head"><div><h2>Analizador y transformador de texto</h2><p>Cuenta palabras, caracteres y líneas; cambia mayúsculas y limpia espacios.</p></div></div>
          <div class="sbm-kpi-grid sbm-mb" id="textStats">
            <div class="sbm-kpi"><span>Palabras</span><strong id="stWords">0</strong></div>
            <div class="sbm-kpi"><span>Caracteres</span><strong id="stChars">0</strong></div>
            <div class="sbm-kpi"><span>Sin espacios</span><strong id="stNoSpaces">0</strong></div>
            <div class="sbm-kpi"><span>Líneas</span><strong id="stLines">0</strong></div>
            <div class="sbm-kpi"><span>Lectura aprox.</span><strong id="stRead">0 min</strong></div>
          </div>
          <label class="sbm-field">Texto de trabajo
            <textarea class="sbm-textarea" id="wtText" rows="9" placeholder="Escribe o pega tu texto aquí..."></textarea>
          </label>
          <div class="sbm-app-toolbar sbm-mt">
            <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-text-action="stats"><i class="fa-solid fa-chart-simple"></i> Analizar</button>
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-text-action="upper">MAYÚSCULAS</button>
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-text-action="lower">minúsculas</button>
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-text-action="title">Título</button>
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-text-action="sentence">Oración</button>
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-text-action="clean">Limpiar espacios</button>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-text-action="reverse">Invertir</button>
          </div>
        </div>

        <div data-panel="json" class="sbm-app-panel" hidden>
          <div class="sbm-panel-head"><div><h2>Validador JSON</h2><p>Formatea, minifica y localiza errores de sintaxis.</p></div><span class="sbm-chip" id="wtJsonStats">Sin procesar</span></div>
          <label class="sbm-field">JSON
            <textarea class="sbm-textarea sbm-mono" id="wtJson" rows="11" spellcheck="false" placeholder='{"nombre":"SBM TECH","herramientas":20}'></textarea>
          </label>
          <div class="sbm-app-toolbar sbm-mt">
            <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-json-action="format"><i class="fa-solid fa-align-left"></i> Formatear</button>
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-json-action="minify"><i class="fa-solid fa-compress"></i> Minificar</button>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-json-action="sample">Cargar ejemplo</button>
          </div>
        </div>

        <div data-panel="codec" class="sbm-app-panel" hidden>
          <div class="sbm-panel-head"><div><h2>URL y Base64</h2><p>Codifica o decodifica texto UTF-8 y componentes de URL.</p></div></div>
          <div class="sbm-form-grid">
            <label class="sbm-field">Formato
              <select class="sbm-select" id="wtCodecMode"><option value="url">URL (componente)</option><option value="base64">Base64 UTF-8</option></select>
            </label>
            <div class="sbm-field">Operación
              <div class="sbm-row">
                <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-codec-action="encode"><i class="fa-solid fa-lock"></i> Codificar</button>
                <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-codec-action="decode"><i class="fa-solid fa-lock-open"></i> Decodificar</button>
              </div>
            </div>
            <label class="sbm-field sbm-full">Entrada
              <textarea class="sbm-textarea sbm-mono" id="wtCodecInput" rows="8" spellcheck="false" placeholder="Hola mundo &amp; bienvenidos"></textarea>
            </label>
          </div>
        </div>

        <div data-panel="ids" class="sbm-app-panel" hidden>
          <div class="sbm-panel-head"><div><h2>Contraseñas y UUID</h2><p>Genera claves aleatorias con crypto.getRandomValues y hasta 10 UUID v4.</p></div></div>
          <div class="sbm-divider-label">Contraseña segura</div>
          <div class="sbm-form-grid">
            <label class="sbm-field">Longitud (8 a 128)
              <input class="sbm-input" type="number" id="pwLength" min="8" max="128" value="20">
            </label>
            <div class="sbm-field">Caracteres
              <div class="sbm-row" style="min-height:42px">
                <label class="sbm-check"><input type="checkbox" id="pwLower" checked> a-z</label>
                <label class="sbm-check"><input type="checkbox" id="pwUpper" checked> A-Z</label>
                <label class="sbm-check"><input type="checkbox" id="pwNumbers" checked> 0-9</label>
                <label class="sbm-check"><input type="checkbox" id="pwSymbols" checked> Símbolos</label>
              </div>
            </div>
            <div class="sbm-field sbm-full">
              <label class="sbm-check"><input type="checkbox" id="pwNoAmbiguous" checked> Evitar caracteres confundibles (0/O, 1/l/I)</label>
            </div>
          </div>
          <div class="sbm-app-toolbar sbm-mt">
            <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-ids-action="password"><i class="fa-solid fa-shuffle"></i> Generar contraseña</button>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-ids-action="copy-password"><i class="fa-solid fa-copy"></i> Copiar</button>
          </div>
          <div class="sbm-divider-label">Identificadores UUID v4</div>
          <div class="sbm-form-grid">
            <label class="sbm-field">Cantidad (1 a 10)
              <input class="sbm-input" type="number" id="uuidCount" min="1" max="10" value="3">
            </label>
            <div class="sbm-field">Acción
              <div class="sbm-row" style="min-height:42px">
                <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-ids-action="uuid"><i class="fa-solid fa-hashtag"></i> Generar UUID</button>
              </div>
            </div>
          </div>
        </div>

        <div data-panel="color" class="sbm-app-panel" hidden>
          <div class="sbm-panel-head"><div><h2>Conversor y contraste de color</h2><p>Convierte HEX, RGB y HSL; revisa el contraste WCAG con blanco y negro.</p></div></div>
          <div class="sbm-form-grid">
            <label class="sbm-field">Color HEX
              <div class="sbm-input-group">
                <input class="sbm-input sbm-mono" id="wtHex" value="#38BDF8" maxlength="7" placeholder="#38BDF8">
                <input type="color" class="sbm-color-input" id="wtPicker" value="#38bdf8" aria-label="Selector de color" style="width:54px;flex:0 0 54px">
              </div>
            </label>
            <div class="sbm-field">Acción
              <div class="sbm-row" style="min-height:42px">
                <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-color-action="convert"><i class="fa-solid fa-arrows-rotate"></i> Convertir</button>
              </div>
            </div>
          </div>
          <div class="sbm-mt sbm-grid-2">
            <div class="swatch-preview" id="wtColorPreview" style="background:#38BDF8;color:#06111f">#38BDF8</div>
            <div class="sbm-stack" id="wtColorData"></div>
          </div>
          <div class="sbm-divider-label">Tonos rápidos</div>
          <div class="swatches" id="wtSwatches"></div>
        </div>

        <div data-panel="html" class="sbm-app-panel" hidden>
          <div class="sbm-panel-head"><div><h2>Utilidades HTML</h2><p>Ordena etiquetas, minifica espacios o codifica entidades HTML.</p></div></div>
          <label class="sbm-field">HTML o texto
            <textarea class="sbm-textarea sbm-mono" id="wtHtml" rows="10" spellcheck="false" placeholder="<section><h1>Hola</h1><p>Contenido</p></section>"></textarea>
          </label>
          <div class="sbm-app-toolbar sbm-mt">
            <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-html-action="beautify"><i class="fa-solid fa-indent"></i> Ordenar</button>
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-html-action="minify"><i class="fa-solid fa-compress"></i> Minificar</button>
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-html-action="encode">Codificar entidades</button>
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-html-action="decode">Decodificar entidades</button>
          </div>
        </div>
      </section>

      <section class="sbm-panel sbm-sticky">
        <div class="sbm-panel-head">
          <div><h2>Resultado</h2><p id="wtResultHint">Selecciona una acción para ver la salida.</p></div>
        </div>
        <div class="sbm-row sbm-mb">
          <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-wt-copy><i class="fa-solid fa-copy"></i> Copiar</button>
          <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-wt-download><i class="fa-solid fa-download"></i> Descargar</button>
          <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-wt-clear><i class="fa-solid fa-eraser"></i> Limpiar salida</button>
        </div>
        <pre class="sbm-output" id="wtOutput">El resultado aparecerá aquí.</pre>
      </section>
    </div>`;

  const output = root.querySelector('#wtOutput');
  const hint = root.querySelector('#wtResultHint');
  let lastPassword = '';
  const palette = ['#38BDF8', '#A78BFA', '#34D399', '#FBBF24', '#FB7185', '#F472B6', '#22D3EE', '#F97316', '#111827', '#F8FAFC'];

  function activeTab() { return root.querySelector('.sbm-app-tab.is-active')?.dataset.tab || 'text'; }
  function showTab(id) {
    root.querySelectorAll('.sbm-app-tab').forEach((b) => {
      const active = b.dataset.tab === id;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    root.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== id; });
  }
  function setOutput(text, label = 'Resultado listo') {
    output.textContent = String(text == null ? '' : text);
    hint.textContent = label;
  }
  function updateTextStats() {
    const stats = L.analyzeText(root.querySelector('#wtText').value);
    root.querySelector('#stWords').textContent = stats.words;
    root.querySelector('#stChars').textContent = stats.characters;
    root.querySelector('#stNoSpaces').textContent = stats.charactersNoSpaces;
    root.querySelector('#stLines').textContent = stats.lines;
    root.querySelector('#stRead').textContent = `${stats.readingMinutes} min`;
    return stats;
  }
  function textAction(action) {
    const area = root.querySelector('#wtText');
    const value = area.value;
    if (action === 'stats') {
      const stats = updateTextStats();
      setOutput(`Palabras: ${stats.words}\nCaracteres: ${stats.characters}\nCaracteres sin espacios: ${stats.charactersNoSpaces}\nLíneas: ${stats.lines}\nOraciones: ${stats.sentences}\nPárrafos: ${stats.paragraphs}\nTiempo de lectura aprox.: ${stats.readingMinutes} min`, 'Estadísticas actualizadas');
      return;
    }
    if (!value) { SBM.toast('Escribe un texto primero.', 'error'); return; }
    let result = value;
    if (action === 'upper') result = value.toUpperCase();
    if (action === 'lower') result = value.toLowerCase();
    if (action === 'title') result = value.toLocaleLowerCase('es').replace(/\p{L}[\p{L}\p{M}'’-]*/gu, (w) => w.charAt(0).toLocaleUpperCase('es') + w.slice(1));
    if (action === 'sentence') result = value.toLocaleLowerCase('es').replace(/(^\s*\p{L}|[.!?]\s+\p{L})/gu, (m) => m.toLocaleUpperCase('es'));
    if (action === 'clean') result = value.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (action === 'reverse') result = Array.from(value).reverse().join('');
    area.value = result;
    updateTextStats();
    setOutput(result, 'Texto transformado');
  }
  function jsonAction(action) {
    const area = root.querySelector('#wtJson');
    const stats = root.querySelector('#wtJsonStats');
    if (action === 'sample') {
      area.value = JSON.stringify({ sitio: 'SBM TECH', paginas: ['inicio', 'herramientas', 'cuenta'], publicado: true }, null, 2);
      stats.textContent = 'Ejemplo cargado';
      return;
    }
    try {
      const { value } = L.parseJsonWithError(area.value);
      const text = action === 'minify' ? JSON.stringify(value) : JSON.stringify(value, null, 2);
      setOutput(text, action === 'minify' ? 'JSON minificado' : 'JSON formateado');
      stats.textContent = 'JSON válido';
    } catch (error) {
      setOutput(`Error: ${error.message}`, 'JSON inválido');
      stats.textContent = 'JSON inválido';
    }
  }
  function codecAction(action) {
    const mode = root.querySelector('#wtCodecMode').value;
    const input = root.querySelector('#wtCodecInput').value;
    if (!input.trim()) { SBM.toast('Escribe un valor de entrada.', 'error'); return; }
    try {
      let result;
      if (mode === 'url') result = action === 'encode' ? encodeURIComponent(input) : decodeURIComponent(input.replace(/\+/g, ' '));
      else result = action === 'encode' ? L.encodeBase64Utf8(input) : L.decodeBase64Utf8(input);
      setOutput(result, `${mode === 'url' ? 'URL' : 'Base64'} ${action === 'encode' ? 'codificado' : 'decodificado'}`);
    } catch (error) {
      setOutput(`Error: ${error.message || 'Entrada inválida.'}`, 'No se pudo procesar');
    }
  }
  function generatePassword() {
    const length = Math.min(128, Math.max(8, Number(root.querySelector('#pwLength').value) || 20));
    const sets = [];
    if (root.querySelector('#pwLower').checked) sets.push('abcdefghijklmnopqrstuvwxyz');
    if (root.querySelector('#pwUpper').checked) sets.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    if (root.querySelector('#pwNumbers').checked) sets.push('0123456789');
    if (root.querySelector('#pwSymbols').checked) sets.push('!@#$%^&*()-_=+[]{};:,.?/');
    if (!sets.length) { SBM.toast('Selecciona al menos un tipo de carácter.', 'error'); return; }
    const ambiguous = /[0O1lI|`'"]/g;
    const cleanSets = sets.map((s) => root.querySelector('#pwNoAmbiguous').checked ? s.replace(ambiguous, '') : s).filter(Boolean);
    const pool = cleanSets.join('');
    const randomIndex = (max) => {
      const limit = Math.floor(0x100000000 / max) * max;
      const buf = new Uint32Array(1);
      let value;
      do { crypto.getRandomValues(buf); value = buf[0]; } while (value >= limit);
      return value % max;
    };
    const chars = [];
    cleanSets.forEach((set) => chars.push(set[randomIndex(set.length)]));
    while (chars.length < length) chars.push(pool[randomIndex(pool.length)]);
    for (let i = chars.length - 1; i > 0; i -= 1) {
      const j = randomIndex(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    lastPassword = chars.join('');
    const score = Math.min(100, Math.round(length * 4 + cleanSets.length * 8));
    setOutput(`${lastPassword}\n\nLongitud: ${length}\nFuerza estimada: ${score >= 80 ? 'alta' : score >= 55 ? 'media' : 'baja'} (${score}/100)\nGenerado localmente con crypto.getRandomValues.`, 'Contraseña generada');
  }
  function generateUuids() {
    const count = Math.min(10, Math.max(1, Number(root.querySelector('#uuidCount').value) || 1));
    const list = Array.from({ length: count }, () => crypto.randomUUID());
    setOutput(list.join('\n'), `${count} UUID v4 generado${count === 1 ? '' : 's'}`);
  }
  function renderColor() {
    const hexInput = root.querySelector('#wtHex');
    const picker = root.querySelector('#wtPicker');
    const preview = root.querySelector('#wtColorPreview');
    const dataBox = root.querySelector('#wtColorData');
    const swatches = root.querySelector('#wtSwatches');
    try {
      const color = L.convertColor(hexInput.value);
      const [r, g, b] = color.rgb;
      picker.value = color.hex.toLowerCase();
      preview.style.background = color.hex;
      const darkText = L.contrastRatio([r, g, b], [6, 17, 31]) > L.contrastRatio([r, g, b], [255, 255, 255]);
      preview.style.color = darkText ? '#06111f' : '#ffffff';
      preview.textContent = color.hex;
      const k = 1 - Math.max(r, g, b) / 255;
      const c = k === 1 ? 0 : ((1 - r / 255 - k) / (1 - k)) * 100;
      const m = k === 1 ? 0 : ((1 - g / 255 - k) / (1 - k)) * 100;
      const y = k === 1 ? 0 : ((1 - b / 255 - k) / (1 - k)) * 100;
      const cmyk = `cmyk(${Math.round(c)}%, ${Math.round(m)}%, ${Math.round(y)}%, ${Math.round(k * 100)}%)`;
      const cw = L.contrastRatio([r, g, b], [255, 255, 255]);
      const cb = L.contrastRatio([r, g, b], [6, 17, 31]);
      const rate = (ratio) => `${ratio.toFixed(2)}:1 · ${ratio >= 7 ? 'AAA texto normal' : ratio >= 4.5 ? 'AA texto normal' : ratio >= 3 ? 'AA texto grande' : 'insuficiente'}`;
      dataBox.innerHTML = `
        <div class="sbm-kpi"><span>HEX</span><strong class="sbm-mono">${esc(color.hex)}</strong></div>
        <div class="sbm-kpi"><span>RGB</span><strong class="sbm-mono">${esc(color.rgbCss)}</strong></div>
        <div class="sbm-kpi"><span>HSL</span><strong class="sbm-mono">${esc(color.hslCss)}</strong></div>
        <div class="sbm-kpi"><span>CMYK</span><strong class="sbm-mono">${esc(cmyk)}</strong></div>
        <div class="sbm-kpi"><span>Contraste con blanco</span><strong class="sbm-small">${esc(rate(cw))}</strong></div>
        <div class="sbm-kpi"><span>Contraste con azul noche</span><strong class="sbm-small">${esc(rate(cb))}</strong></div>`;
      setOutput(`HEX: ${color.hex}\nRGB: ${color.rgbCss}\nHSL: ${color.hslCss}\nCMYK: ${cmyk}\nContraste con blanco: ${cw.toFixed(2)}:1\nContraste con #06111F: ${cb.toFixed(2)}:1`, 'Color convertido');
      if (!swatches.children.length) {
        swatches.innerHTML = palette.map((p) => `<button type="button" class="swatch" style="background:${p}" data-swatch="${p}" aria-label="Usar color ${p}" title="${p}"></button>`).join('');
      }
    } catch (error) {
      preview.style.background = '#111'; preview.textContent = 'HEX inválido';
      setOutput(`Error: ${error.message}`, 'Color inválido');
    }
  }
  function decodeEntities(text) {
    const area = document.createElement('textarea');
    area.innerHTML = text;
    return area.value;
  }
  function beautifyHtml(source) {
    const tokens = source.replace(/>\s*</g, '>\n<').split('\n').map((s) => s.trim()).filter(Boolean);
    const voidTags = /^<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)\b/i;
    let level = 0;
    return tokens.map((token) => {
      if (/^<\//.test(token)) level = Math.max(0, level - 1);
      const line = `${'  '.repeat(level)}${token}`;
      if (/^<[^!?/][^>]*>$/.test(token) && !/\/>$/.test(token) && !voidTags.test(token) && !new RegExp(`</${token.match(/^<([a-zA-Z0-9-]+)/)[1]}`, 'i').test(token)) level += 1;
      return line;
    }).join('\n');
  }
  function htmlAction(action) {
    const value = root.querySelector('#wtHtml').value;
    if (!value.trim()) { SBM.toast('Escribe HTML o texto primero.', 'error'); return; }
    let result = value;
    if (action === 'beautify') result = beautifyHtml(value);
    if (action === 'minify') result = value.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
    if (action === 'encode') result = value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    if (action === 'decode') result = decodeEntities(value);
    setOutput(result, 'HTML procesado');
  }

  root.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-tab]');
    if (tab) { showTab(tab.dataset.tab); return; }
    const textBtn = event.target.closest('[data-text-action]');
    if (textBtn) { textAction(textBtn.dataset.textAction); return; }
    const jsonBtn = event.target.closest('[data-json-action]');
    if (jsonBtn) { jsonAction(jsonBtn.dataset.jsonAction); return; }
    const codecBtn = event.target.closest('[data-codec-action]');
    if (codecBtn) { codecAction(codecBtn.dataset.codecAction); return; }
    const idsBtn = event.target.closest('[data-ids-action]');
    if (idsBtn) {
      if (idsBtn.dataset.idsAction === 'password') generatePassword();
      if (idsBtn.dataset.idsAction === 'uuid') generateUuids();
      if (idsBtn.dataset.idsAction === 'copy-password') SBM.copy(lastPassword, 'Contraseña copiada.');
      return;
    }
    const colorBtn = event.target.closest('[data-color-action]');
    if (colorBtn) { renderColor(); return; }
    const swatch = event.target.closest('[data-swatch]');
    if (swatch) { root.querySelector('#wtHex').value = swatch.dataset.swatch; renderColor(); return; }
    const htmlBtn = event.target.closest('[data-html-action]');
    if (htmlBtn) { htmlAction(htmlBtn.dataset.htmlAction); return; }
    if (event.target.closest('[data-wt-copy]')) { SBM.copy(output.textContent, 'Resultado copiado.'); return; }
    if (event.target.closest('[data-wt-download]')) {
      const ext = activeTab() === 'json' ? 'json' : activeTab() === 'html' ? 'html' : 'txt';
      SBM.download(`webtools-${activeTab()}.${ext}`, output.textContent);
      return;
    }
    if (event.target.closest('[data-wt-clear]')) { setOutput('', 'Salida limpia'); output.textContent = ''; }
  });

  root.querySelector('#wtText').addEventListener('input', () => {
    updateTextStats();
    const text = root.querySelector('#wtText').value;
    if (activeTab() === 'text' && text) setOutput(text, 'Vista del texto actual');
  });
  root.querySelector('#wtHex').addEventListener('input', renderColor);
  root.querySelector('#wtPicker').addEventListener('input', (event) => {
    root.querySelector('#wtHex').value = event.target.value.toUpperCase();
    renderColor();
  });
  root.querySelector('#wtCodecMode').addEventListener('change', () => {
    root.querySelector('#wtCodecInput').placeholder = root.querySelector('#wtCodecMode').value === 'url' ? 'https://ejemplo.com/buscar?q=servicios web' : 'SG9sYSBtdW5kbw==';
  });

  updateTextStats();
  renderColor();
})();
