(function () {
  'use strict';
  const root = document.getElementById('toolRoot');
  if (!root || !window.SBM) return;
  const { escape: esc } = SBM;
  const L = window.SBMToolLogic;
  const outputs = {};

  const tabs = [
    ['json', 'fa-brackets-curly', 'JSON'],
    ['base64', 'fa-right-left', 'Base64'],
    ['url', 'fa-link', 'URL'],
    ['regex', 'fa-asterisk', 'Regex'],
    ['jwt', 'fa-key', 'JWT'],
    ['sql', 'fa-database', 'SQL'],
    ['hash', 'fa-fingerprint', 'SHA'],
  ];

  function outputBox(id, placeholder = 'El resultado aparecerá aquí.') {
    return `<div class="sbm-row sbm-mb">
        <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-copy-output="${id}"><i class="fa-solid fa-copy"></i> Copiar</button>
        <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-download-output="${id}"><i class="fa-solid fa-download"></i> Descargar .txt</button>
        <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-clear-output="${id}"><i class="fa-solid fa-eraser"></i> Limpiar salida</button>
      </div>
      <pre class="sbm-output" id="${id}">${esc(placeholder)}</pre>`;
  }

  root.innerHTML = `
    <div class="sbm-app-tabs" role="tablist" aria-label="Utilidades de CODERAI">
      ${tabs.map(([id, icon, label], i) => `<button type="button" class="sbm-app-tab${i === 0 ? ' is-active' : ''}" role="tab" aria-selected="${i === 0}" data-tab="${id}"><i class="fa-solid ${icon}"></i> ${label}</button>`).join('')}
    </div>
    <div class="sbm-layout">
      <section class="sbm-panel">
        <div data-panel="json" class="sbm-app-panel">
          <div class="sbm-panel-head"><div><h2>Validador y formateador JSON</h2><p>Detecta errores con línea y columna, ordena la estructura o minifica.</p></div><span class="sbm-chip" id="jsonStats">Sin procesar</span></div>
          <label class="sbm-field">Contenido JSON
            <textarea class="sbm-textarea sbm-mono" id="jsonInput" rows="12" spellcheck="false" placeholder='{"empresa":"SBM TECH","servicios":["web","datos"]}'></textarea>
          </label>
          <div class="sbm-app-toolbar sbm-mt">
            <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-json-action="format"><i class="fa-solid fa-align-left"></i> Formatear</button>
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-json-action="minify"><i class="fa-solid fa-compress"></i> Minificar</button>
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-json-action="validate"><i class="fa-solid fa-circle-check"></i> Validar</button>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-json-action="sample">Cargar ejemplo</button>
            <span class="sbm-spacer"></span>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-clear-input="jsonInput">Limpiar</button>
          </div>
        </div>

        <div data-panel="base64" class="sbm-app-panel" hidden>
          <div class="sbm-panel-head"><div><h2>Base64 UTF-8</h2><p>Codifica o decodifica texto respetando tildes y emojis.</p></div></div>
          <label class="sbm-field">Texto o Base64
            <textarea class="sbm-textarea sbm-mono" id="b64Input" rows="9" spellcheck="false" placeholder="Hola, SBM TECH 👋"></textarea>
          </label>
          <div class="sbm-app-toolbar sbm-mt">
            <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-b64-action="encode"><i class="fa-solid fa-arrow-right"></i> Codificar</button>
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-b64-action="decode"><i class="fa-solid fa-arrow-left"></i> Decodificar</button>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-b64-action="swap"><i class="fa-solid fa-rotate"></i> Usar resultado como entrada</button>
            <span class="sbm-spacer"></span>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-clear-input="b64Input">Limpiar</button>
          </div>
        </div>

        <div data-panel="url" class="sbm-app-panel" hidden>
          <div class="sbm-panel-head"><div><h2>Codificador y analizador de URL</h2><p>Codifica parámetros, decodifica enlaces o separa sus componentes.</p></div></div>
          <label class="sbm-field">Texto o URL
            <textarea class="sbm-textarea sbm-mono" id="urlInput" rows="6" spellcheck="false" placeholder="https://ejemplo.com/buscar?q=servicios web&amp;ciudad=Huancayo"></textarea>
          </label>
          <div class="sbm-app-toolbar sbm-mt">
            <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-url-action="encode"><i class="fa-solid fa-lock"></i> Codificar componente</button>
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-url-action="decode"><i class="fa-solid fa-lock-open"></i> Decodificar</button>
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-url-action="parse"><i class="fa-solid fa-diagram-project"></i> Analizar URL</button>
            <span class="sbm-spacer"></span>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-clear-input="urlInput">Limpiar</button>
          </div>
          <p class="sbm-app-footer-note">Codificar componente escapa caracteres como espacios, &amp;, ? y # para usarlos dentro de un parámetro.</p>
        </div>

        <div data-panel="regex" class="sbm-app-panel" hidden>
          <div class="sbm-panel-head"><div><h2>Probador de expresiones regulares</h2><p>Prueba patrones en tiempo real sobre texto de varias líneas.</p></div><span class="sbm-chip" id="regexCount">0 coincidencias</span></div>
          <div class="sbm-form-grid">
            <label class="sbm-field">Patrón
              <input class="sbm-input sbm-mono" id="regexPattern" placeholder="[a-z]+@[a-z]+\.[a-z]{2,}">
            </label>
            <label class="sbm-field">Banderas
              <input class="sbm-input sbm-mono" id="regexFlags" value="g" placeholder="g, i, m, s">
            </label>
            <label class="sbm-field sbm-full">Texto de prueba
              <textarea class="sbm-textarea sbm-mono" id="regexText" rows="7" spellcheck="false" placeholder="Escribe el texto donde buscar coincidencias..."></textarea>
            </label>
          </div>
          <div class="sbm-app-toolbar sbm-mt">
            <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-regex-action="test"><i class="fa-solid fa-play"></i> Probar expresión</button>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-regex-action="sample">Cargar ejemplo</button>
            <span class="sbm-spacer"></span>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-regex-action="clear">Limpiar</button>
          </div>
          <div class="sbm-match-list match-list sbm-mt" id="regexMatches" aria-live="polite"></div>
        </div>

        <div data-panel="jwt" class="sbm-app-panel" hidden>
          <div class="sbm-panel-head"><div><h2>Decodificador JWT</h2><p>Lee header y payload en Base64URL. No verifica la firma ni valida el emisor.</p></div></div>
          <label class="sbm-field">Token JWT
            <textarea class="sbm-textarea sbm-mono" id="jwtInput" rows="7" spellcheck="false" placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NSJ9.firma"></textarea>
          </label>
          <div class="sbm-app-toolbar sbm-mt">
            <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-jwt-action="decode"><i class="fa-solid fa-magnifying-glass"></i> Decodificar</button>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-jwt-action="sample">Cargar ejemplo</button>
            <span class="sbm-spacer"></span>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-clear-input="jwtInput">Limpiar</button>
          </div>
        </div>

        <div data-panel="sql" class="sbm-app-panel" hidden>
          <div class="sbm-panel-head"><div><h2>Constructor de consultas SQL</h2><p>Genera plantillas parametrizadas para operaciones básicas.</p></div></div>
          <div class="sbm-form-grid">
            <label class="sbm-field">Operación
              <select class="sbm-select" id="sqlAction">
                <option value="select">SELECT</option><option value="insert">INSERT</option><option value="update">UPDATE</option><option value="delete">DELETE</option>
              </select>
            </label>
            <label class="sbm-field">Tabla
              <input class="sbm-input sbm-mono" id="sqlTable" value="clientes" placeholder="clientes">
            </label>
            <label class="sbm-field sbm-full">Columnas (separadas por coma)
              <input class="sbm-input sbm-mono" id="sqlColumns" value="id, nombre, correo" placeholder="id, nombre, correo">
            </label>
          </div>
          <div class="sbm-app-toolbar sbm-mt">
            <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-sql-action="build"><i class="fa-solid fa-wand-magic-sparkles"></i> Generar SQL</button>
            <span class="sbm-spacer"></span>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-sql-action="reset">Restablecer</button>
          </div>
          <p class="sbm-app-footer-note">Las consultas usan comillas dobles para identificadores y signos ? para valores. Revisa la sintaxis según tu motor (PostgreSQL, MySQL, SQLite).</p>
        </div>

        <div data-panel="hash" class="sbm-app-panel" hidden>
          <div class="sbm-panel-head"><div><h2>Huellas SHA</h2><p>Calcula SHA-1, SHA-256, SHA-384 o SHA-512 con Web Crypto.</p></div></div>
          <div class="sbm-form-grid">
            <label class="sbm-field">Algoritmo
              <select class="sbm-select" id="hashAlgorithm">
                <option value="SHA-256">SHA-256</option><option value="SHA-512">SHA-512</option><option value="SHA-384">SHA-384</option><option value="SHA-1">SHA-1</option>
              </select>
            </label>
            <div class="sbm-field">Modo
              <label class="sbm-check"><input type="checkbox" id="hashUpper"> Mostrar en mayúsculas</label>
            </div>
            <label class="sbm-field sbm-full">Texto
              <textarea class="sbm-textarea sbm-mono" id="hashInput" rows="7" spellcheck="false" placeholder="Escribe el texto que quieres resumir..."></textarea>
            </label>
          </div>
          <div class="sbm-app-toolbar sbm-mt">
            <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-hash-action="calculate"><i class="fa-solid fa-fingerprint"></i> Calcular hash</button>
            <span class="sbm-spacer"></span>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-clear-input="hashInput">Limpiar</button>
          </div>
          <p class="sbm-app-footer-note">Las funciones SHA no son adecuadas para almacenar contraseñas. Usa un gestor de contraseñas y algoritmos diseñados para ello (Argon2, bcrypt o scrypt).</p>
        </div>
      </section>
      <section class="sbm-panel sbm-sticky">
        <div class="sbm-panel-head"><div><h2>Resultado</h2><p>Puedes copiar la salida o descargarla como archivo de texto.</p></div></div>
        ${outputBox('coderOutput')}
      </section>
    </div>`;

  const out = root.querySelector('#coderOutput');
  function setOutput(text) {
    outputs.coderOutput = String(text == null ? '' : text);
    out.textContent = outputs.coderOutput;
  }
  function activeTab() {
    return root.querySelector('.sbm-app-tab.is-active')?.dataset.tab || 'json';
  }
  function showTab(id) {
    root.querySelectorAll('.sbm-app-tab').forEach((b) => {
      const active = b.dataset.tab === id;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    root.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== id; });
  }

  function runJson(action) {
    const input = root.querySelector('#jsonInput');
    const stats = root.querySelector('#jsonStats');
    if (action === 'sample') {
      input.value = JSON.stringify({ empresa: 'SBM TECH', pais: 'Perú', servicios: [{ nombre: 'Desarrollo web', activo: true }, { nombre: 'Automatización', activo: true }], clientes: 12 }, null, 2);
      stats.textContent = 'Ejemplo cargado';
      setOutput('Listo. Pulsa Formatear o Minificar para procesar el ejemplo.');
      return;
    }
    try {
      const result = L.parseJsonWithError(input.value);
      const formatted = action === 'minify' ? JSON.stringify(result.value) : JSON.stringify(result.value, null, 2);
      setOutput(formatted);
      const value = result.value;
      const kind = Array.isArray(value) ? `array (${value.length})` : value === null ? 'null' : typeof value;
      const keys = value && typeof value === 'object' && !Array.isArray(value) ? Object.keys(value).length : 0;
      stats.textContent = `JSON válido · ${kind}${keys ? ` · ${keys} claves` : ''}`;
    } catch (error) {
      setOutput(`Error: ${error.message}`);
      stats.textContent = 'JSON inválido';
      SBM.toast('Revisa el JSON: hay un error de sintaxis.', 'error');
    }
  }
  function runBase64(action) {
    const input = root.querySelector('#b64Input');
    try {
      if (action === 'encode') {
        if (!input.value) throw new Error('Escribe un texto para codificar.');
        setOutput(L.encodeBase64Utf8(input.value));
      } else if (action === 'decode') {
        if (!input.value.trim()) throw new Error('Pega un texto Base64 para decodificar.');
        setOutput(L.decodeBase64Utf8(input.value));
      } else if (action === 'swap') {
        input.value = outputs.coderOutput || '';
        setOutput('Resultado movido al campo de entrada.');
      }
    } catch (error) {
      setOutput(`Error: ${error.message || 'Base64 inválido.'}`);
      SBM.toast('No se pudo procesar el texto Base64.', 'error');
    }
  }
  function runUrl(action) {
    const input = root.querySelector('#urlInput');
    try {
      const value = input.value.trim();
      if (!value) throw new Error('Escribe un texto o URL.');
      if (action === 'encode') setOutput(encodeURIComponent(value));
      else if (action === 'decode') setOutput(decodeURIComponent(value.replace(/\+/g, ' ')));
      else if (action === 'parse') {
        const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`);
        const params = Array.from(url.searchParams.entries());
        const lines = [
          `Protocolo: ${url.protocol}`,
          `Host: ${url.host}`,
          `Ruta: ${url.pathname || '/'}`,
          `Consulta: ${url.search || '(sin parámetros)'}`,
          `Fragmento: ${url.hash || '(ninguno)'}`,
          '',
          'Parámetros:',
          ...(params.length ? params.map(([k, v]) => `- ${k} = ${v || '(vacío)'}`) : ['- (ninguno)']),
        ];
        setOutput(lines.join('\n'));
      }
    } catch (error) {
      setOutput(`Error: ${error.message || 'URL o codificación inválida.'}`);
      SBM.toast('Revisa la URL o la codificación.', 'error');
    }
  }
  function runRegex(action) {
    const pattern = root.querySelector('#regexPattern');
    const flags = root.querySelector('#regexFlags');
    const text = root.querySelector('#regexText');
    const count = root.querySelector('#regexCount');
    const matchesBox = root.querySelector('#regexMatches');
    if (action === 'sample') {
      pattern.value = '[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,}';
      flags.value = 'gi';
      text.value = 'Escríbenos a sbm.tech.eirl@gmail.com o a soporte@ejemplo.pe.\nTambién atendemos consultas en ventas@empresa.com.';
      count.textContent = 'Ejemplo cargado';
      matchesBox.innerHTML = '';
      return;
    }
    if (action === 'clear') {
      pattern.value = ''; flags.value = 'g'; text.value = '';
      count.textContent = '0 coincidencias'; matchesBox.innerHTML = '';
      return;
    }
    try {
      if (!pattern.value) throw new Error('Escribe una expresión regular.');
      const result = L.testRegex(pattern.value, flags.value, text.value);
      count.textContent = `${result.count} coincidencia${result.count === 1 ? '' : 's'}${result.truncated ? ' (mostrando primeras 500)' : ''}`;
      matchesBox.innerHTML = result.matches.length
        ? result.matches.slice(0, 200).map((m, i) => `<div class="match-item"><strong>#${i + 1}</strong> · posición ${m.index}: <mark>${esc(m.text)}</mark>${m.groups.length ? `<br>Grupos: ${m.groups.map((g, j) => `$${j + 1}=${esc(g == null ? '(vacío)' : g)}`).join(' · ')}` : ''}</div>`).join('')
        : '<p class="sbm-empty">Sin coincidencias con este patrón.</p>';
      setOutput(result.matches.length ? result.matches.map((m, i) => `${i + 1}. [${m.index}] ${m.text}${m.groups.length ? ` | grupos: ${m.groups.join(', ')}` : ''}`).join('\n') : 'Sin coincidencias.');
    } catch (error) {
      count.textContent = 'Patrón inválido';
      matchesBox.innerHTML = '';
      setOutput(`Error: ${error.message}`);
    }
  }
  function runJwt(action) {
    const input = root.querySelector('#jwtInput');
    if (action === 'sample') {
      const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).replace(/=+$/g, '');
      const payload = btoa(JSON.stringify({ sub: 'demo-123', nombre: 'Usuario de ejemplo', exp: 1893456000 })).replace(/=+$/g, '');
      input.value = `${header}.${payload}.firma-de-ejemplo`;
      return;
    }
    try {
      const data = L.decodeJwt(input.value);
      const lines = [
        `Algoritmo: ${data.algorithm}`,
        `Firma presente: ${data.signaturePresent ? 'sí (no verificada)' : 'no'}`,
        `Emitido: ${data.issuedAt ? data.issuedAt.toLocaleString('es-PE') : '(sin iat)'}`,
        `Expira: ${data.expiresAt ? `${data.expiresAt.toLocaleString('es-PE')} · ${data.expired ? 'EXPIRADO' : 'vigente'}` : '(sin exp)'}`,
        '',
        'HEADER:',
        JSON.stringify(data.header, null, 2),
        '',
        'PAYLOAD:',
        JSON.stringify(data.payload, null, 2),
        '',
        'Aviso: esta herramienta solo decodifica. No verifica la firma ni sustituye la validación del servidor.',
      ];
      setOutput(lines.join('\n'));
    } catch (error) {
      setOutput(`Error: ${error.message}`);
      SBM.toast('El token no tiene un formato JWT válido.', 'error');
    }
  }
  function runSql(action) {
    if (action === 'reset') {
      root.querySelector('#sqlAction').value = 'select';
      root.querySelector('#sqlTable').value = 'clientes';
      root.querySelector('#sqlColumns').value = 'id, nombre, correo';
      setOutput('Valores restablecidos.');
      return;
    }
    try {
      const sql = L.buildSql({
        action: root.querySelector('#sqlAction').value,
        table: root.querySelector('#sqlTable').value,
        columns: root.querySelector('#sqlColumns').value,
      });
      setOutput(sql);
    } catch (error) {
      setOutput(`Error: ${error.message}`);
      SBM.toast('Revisa el nombre de la tabla y las columnas.', 'error');
    }
  }
  async function runHash() {
    const text = root.querySelector('#hashInput').value;
    const algo = root.querySelector('#hashAlgorithm').value;
    if (!text) { SBM.toast('Escribe un texto para calcular el hash.', 'error'); return; }
    if (!window.crypto || !window.crypto.subtle) {
      setOutput('Web Crypto no está disponible en este contexto. Abre la página mediante https o localhost.');
      return;
    }
    try {
      const bytes = new TextEncoder().encode(text);
      const digest = await crypto.subtle.digest(algo, bytes);
      const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
      const value = root.querySelector('#hashUpper').checked ? hex.toUpperCase() : hex;
      setOutput(`${algo}: ${value}\n\nEntrada: ${new TextEncoder().encode(text).length} bytes`);
    } catch (error) {
      setOutput(`No se pudo calcular el hash: ${error.message}`);
    }
  }

  root.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-tab]');
    if (tab) { showTab(tab.dataset.tab); return; }
    const jsonBtn = event.target.closest('[data-json-action]');
    if (jsonBtn) { runJson(jsonBtn.dataset.jsonAction); return; }
    const b64Btn = event.target.closest('[data-b64-action]');
    if (b64Btn) { runBase64(b64Btn.dataset.b64Action); return; }
    const urlBtn = event.target.closest('[data-url-action]');
    if (urlBtn) { runUrl(urlBtn.dataset.urlAction); return; }
    const regexBtn = event.target.closest('[data-regex-action]');
    if (regexBtn) { runRegex(regexBtn.dataset.regexAction); return; }
    const jwtBtn = event.target.closest('[data-jwt-action]');
    if (jwtBtn) { runJwt(jwtBtn.dataset.jwtAction); return; }
    const sqlBtn = event.target.closest('[data-sql-action]');
    if (sqlBtn) { runSql(sqlBtn.dataset.sqlAction); return; }
    const hashBtn = event.target.closest('[data-hash-action]');
    if (hashBtn) { runHash(); return; }
    const clearInput = event.target.closest('[data-clear-input]');
    if (clearInput) { root.querySelector(`#${clearInput.dataset.clearInput}`).value = ''; return; }
    const copy = event.target.closest('[data-copy-output]');
    if (copy) { SBM.copy(outputs[copy.dataset.copyOutput] || '', 'Resultado copiado.'); return; }
    const download = event.target.closest('[data-download-output]');
    if (download) {
      const id = download.dataset.downloadOutput;
      SBM.download(`${activeTab()}-resultado.txt`, outputs[id] || '');
      return;
    }
    const clearOut = event.target.closest('[data-clear-output]');
    if (clearOut) { setOutput(''); return; }
  });

  const runOnInput = SBM.debounce(() => {
    if (activeTab() === 'regex' && root.querySelector('#regexPattern').value) runRegex('test');
  }, 350);
  root.addEventListener('input', (event) => {
    if (event.target.closest('#regexPattern, #regexFlags, #regexText')) runOnInput();
  });

  setOutput('Escribe o pega datos en la pestaña que necesites y pulsa una acción.');
})();
