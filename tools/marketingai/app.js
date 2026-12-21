(function () {
  'use strict';
  const root = document.getElementById('toolRoot');
  if (!root || !window.SBM || !window.SBM_MKT) return;
  const { escape: esc } = SBM;
  const M = window.SBM_MKT;
  const TOOLS = M.tools;
  const DRAFT_KEY = 'sbm_marketingai_v2';

  const CATEGORIES = {
    all: { label: 'Todas', icon: 'fa-layer-group' },
    redes: { label: 'Redes sociales', icon: 'fa-share-nodes' },
    seo: { label: 'SEO', icon: 'fa-magnifying-glass' },
    email: { label: 'Email', icon: 'fa-envelope' },
    contenido: { label: 'Contenido', icon: 'fa-pen-nib' },
    medicion: { label: 'Medición', icon: 'fa-chart-pie' },
    publicidad: { label: 'Publicidad', icon: 'fa-bullhorn' },
    branding: { label: 'Branding', icon: 'fa-palette' },
    growth: { label: 'Growth', icon: 'fa-rocket' },
  };

  const trim = (value) => String(value == null ? '' : value).trim();

  function defaultsFor(toolId) {
    const tool = TOOLS[toolId];
    const values = {};
    tool.fields.forEach((field) => {
      values[field.key] = field.def == null ? '' : String(field.def);
    });
    return values;
  }
  function normalizeValues(toolId, raw) {
    const tool = TOOLS[toolId];
    const values = {};
    tool.fields.forEach((field) => {
      let value = raw && raw[field.key] !== undefined && raw[field.key] !== null ? String(raw[field.key]) : (field.def == null ? '' : String(field.def));
      if (field.type === 'select' && Array.isArray(field.options) && !field.options.some(([val]) => String(val) === value)) {
        value = String(field.options[0] ? field.options[0][0] : '');
      }
      if (field.type === 'color' && !/^#[0-9a-f]{6}$/i.test(value)) {
        value = /^#[0-9a-f]{6}$/i.test(String(field.def)) ? String(field.def) : '#0E7490';
      }
      values[field.key] = value;
    });
    return values;
  }
  function defaultState() {
    const values = {};
    Object.keys(TOOLS).forEach((id) => { values[id] = defaultsFor(id); });
    return { filter: 'all', activeTool: Object.keys(TOOLS)[0], values };
  }

  let state = defaultState();
  const saved = SBM.store.get(DRAFT_KEY, null);
  if (saved && typeof saved === 'object') {
    if (CATEGORIES[saved.filter]) state.filter = saved.filter;
    if (saved.activeTool && TOOLS[saved.activeTool]) state.activeTool = saved.activeTool;
    if (saved.values && typeof saved.values === 'object') {
      Object.keys(TOOLS).forEach((id) => {
        if (saved.values[id] && typeof saved.values[id] === 'object') state.values[id] = normalizeValues(id, saved.values[id]);
      });
    }
  }
  const saveDraft = SBM.debounce(() => SBM.store.set(DRAFT_KEY, state), 250);
  let lastResult = null;
  let autoMode = false;

  function currentValues() { return state.values[state.activeTool]; }
  function activeTool() { return TOOLS[state.activeTool]; }

  function fieldHtml(field, value) {
    const full = field.full ? ' sbm-full' : '';
    const id = `mk_${state.activeTool}_${field.key}`;
    const req = field.required ? ' *' : '';
    const common = `id="${id}" data-field="${field.key}"${field.required ? ' aria-required="true"' : ''}`;
    if (field.type === 'textarea') {
      return `<label class="sbm-field${full}">${esc(field.label)}${req}<textarea class="sbm-textarea" ${common} rows="${field.rows || 3}" placeholder="${esc(field.placeholder || '')}">${esc(value)}</textarea>${field.hint ? `<small>${esc(field.hint)}</small>` : ''}</label>`;
    }
    if (field.type === 'select') {
      return `<label class="sbm-field${full}">${esc(field.label)}${req}<select class="sbm-select" ${common}>${(field.options || []).map(([val, text]) => `<option value="${esc(val)}"${String(value) === String(val) ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select>${field.hint ? `<small>${esc(field.hint)}</small>` : ''}</label>`;
    }
    if (field.type === 'color') {
      return `<label class="sbm-field${full}">${esc(field.label)}${req}<input class="sbm-color-input" type="color" ${common} value="${esc(value)}"><small data-color-label="${field.key}">${esc(value)}</small></label>`;
    }
    if (field.type === 'number') {
      return `<label class="sbm-field${full}">${esc(field.label)}${req}<input class="sbm-input" type="number" inputmode="decimal" min="${esc(field.min || '0')}" step="any" ${common} value="${esc(value)}" placeholder="${esc(field.placeholder || '')}">${field.hint ? `<small>${esc(field.hint)}</small>` : ''}</label>`;
    }
    return `<label class="sbm-field${full}">${esc(field.label)}${req}<input class="sbm-input" type="${field.type === 'url' ? 'url' : 'text'}" ${common} value="${esc(value)}" placeholder="${esc(field.placeholder || '')}"${field.type === 'url' ? ' spellcheck="false"' : ''}>${field.hint ? `<small>${esc(field.hint)}</small>` : ''}</label>`;
  }

  function renderCards() {
    const wrap = root.querySelector('#mktCards');
    const count = root.querySelector('#mktCount');
    if (!wrap) return;
    const visible = Object.entries(TOOLS).filter(([, tool]) => state.filter === 'all' || tool.category === state.filter);
    wrap.innerHTML = visible.map(([id, tool]) => `<button type="button" class="sbm-card-option${state.activeTool === id ? ' is-active' : ''}" data-tool="${id}" aria-pressed="${state.activeTool === id ? 'true' : 'false'}">
      <i class="fa-solid ${tool.icon}" aria-hidden="true"></i>
      <strong>${esc(tool.label)}</strong>
      <small>${esc(tool.short)}</small>
    </button>`).join('');
    root.querySelectorAll('[data-filter]').forEach((btn) => {
      const active = btn.dataset.filter === state.filter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    if (count) count.textContent = `${visible.length} de ${Object.keys(TOOLS).length} herramientas`;
  }

  function renderForm() {
    const tool = activeTool();
    const values = currentValues();
    const label = root.querySelector('#mktToolLabel');
    const hint = root.querySelector('#mktToolHint');
    const chip = root.querySelector('#mktCatChip');
    const form = root.querySelector('#mktForm');
    if (label) label.textContent = tool.label;
    if (hint) hint.textContent = tool.short;
    if (chip) chip.textContent = CATEGORIES[tool.category] ? CATEGORIES[tool.category].label : tool.category;
    if (form) form.innerHTML = tool.fields.map((field) => fieldHtml(field, values[field.key])).join('');
    root.querySelectorAll('[data-tool]').forEach((btn) => {
      const active = btn.dataset.tool === state.activeTool;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function showError(message) {
    const box = root.querySelector('#mktError');
    if (!box) return;
    box.hidden = !message;
    box.textContent = message ? `Revisa los datos: ${message}` : '';
  }

  function setResultButtons(enabled) {
    ['copy-result', 'download-md', 'print'].forEach((act) => {
      const btn = root.querySelector(`[data-action="${act}"]`);
      if (btn) btn.disabled = !enabled;
    });
    const csvBtn = root.querySelector('[data-action="download-csv"]');
    if (csvBtn) {
      const hasCsv = Boolean(enabled && lastResult && lastResult.csv);
      csvBtn.hidden = !hasCsv;
      csvBtn.disabled = !hasCsv;
    }
  }

  function clearResult(message) {
    lastResult = null;
    const summary = root.querySelector('#mktSummary');
    const output = root.querySelector('#mktOutput');
    const meta = root.querySelector('#mktMeta');
    const chip = root.querySelector('#mktResultChip');
    if (summary) summary.innerHTML = '';
    if (output) output.textContent = message || 'Completa los datos y pulsa «Generar borrador».';
    if (meta) meta.textContent = 'Sin resultado todavía.';
    if (chip) chip.textContent = 'Local';
    setResultButtons(false);
  }

  function renderResult(result) {
    lastResult = result;
    const summary = root.querySelector('#mktSummary');
    const output = root.querySelector('#mktOutput');
    const meta = root.querySelector('#mktMeta');
    const chip = root.querySelector('#mktResultChip');
    if (summary) summary.innerHTML = result.html || '';
    if (output) output.textContent = result.text;
    const words = result.text.split(/\s+/).filter(Boolean).length;
    if (meta) meta.textContent = `${words} palabras · ${result.text.length} caracteres · guardado local`;
    if (chip) chip.textContent = 'Listo';
    setResultButtons(true);
  }

  function missingRequired(tool, values) {
    return tool.fields.filter((field) => field.required && !trim(values[field.key]));
  }

  function runTool(showAlerts) {
    const tool = activeTool();
    const values = currentValues();
    const missing = missingRequired(tool, values);
    if (missing.length) {
      const message = `Completa: ${missing.map((f) => f.label.toLowerCase()).join(', ')}.`;
      const box = root.querySelector('#mktError');
      if (box) { box.hidden = false; box.textContent = `Faltan datos obligatorios: ${missing.map((f) => f.label).join(', ')}.`; }
      const focus = root.querySelector(`[data-field="${missing[0].key}"]`);
      if (focus && showAlerts) focus.focus();
      if (showAlerts) SBM.toast(message, 'error');
      if (!autoMode || showAlerts) clearResult('Completa los campos obligatorios para generar el borrador.');
      return false;
    }
    try {
      const result = tool.build(values);
      if (!result || !result.text) throw new Error('No se pudo construir el resultado.');
      showError('');
      renderResult(result);
      autoMode = true;
      if (showAlerts) SBM.toast('Borrador generado localmente.', 'ok');
      return true;
    } catch (error) {
      showError(error.message || 'Revisa los datos ingresados.');
      clearResult('Corrige los datos para generar el borrador.');
      if (showAlerts) SBM.toast(error.message || 'Revisa los datos ingresados.', 'error');
      return false;
    }
  }
  const scheduleRegenerate = SBM.debounce(() => {
    if (autoMode) runTool(false);
  }, 320);

  function selectTool(id) {
    if (!TOOLS[id]) return;
    state.activeTool = id;
    autoMode = false;
    saveDraft();
    renderForm();
    clearResult();
    showError('');
    const panel = root.querySelector('#mktWorkspace');
    if (panel && typeof panel.scrollIntoView === 'function') {
      panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function renderShell() {
    root.innerHTML = `
      <div class="sbm-stack">
        <section class="sbm-panel">
          <div class="sbm-panel-head">
            <div><h2><span class="sbm-step">1</span> Elige una herramienta</h2><p>19 plantillas para redes, SEO, email, contenido, medición, anuncios, branding y crecimiento.</p></div>
            <span class="sbm-chip" id="mktCount"></span>
          </div>
          <div class="sbm-app-tabs" role="tablist" aria-label="Filtrar por categoría">
            ${Object.entries(CATEGORIES).map(([id, cat]) => `<button type="button" class="sbm-app-tab${state.filter === id ? ' is-active' : ''}" role="tab" aria-selected="${state.filter === id}" data-filter="${id}"><i class="fa-solid ${cat.icon}" aria-hidden="true"></i> ${esc(cat.label)}</button>`).join('')}
          </div>
          <div class="sbm-cards" id="mktCards" role="group" aria-label="Herramientas de marketing"></div>
        </section>

        <div class="sbm-layout sbm-layout-wide" id="mktWorkspace">
          <section class="sbm-panel">
            <div class="sbm-panel-head">
              <div><h2><span class="sbm-step">2</span> <span id="mktToolLabel"></span></h2><p id="mktToolHint"></p></div>
              <span class="sbm-chip" id="mktCatChip"></span>
            </div>
            <div id="mktError" class="sbm-note sbm-warning sbm-mb" role="alert" hidden></div>
            <div id="mktForm" class="sbm-form-grid"></div>
            <div class="sbm-row sbm-mt">
              <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-action="generate"><i class="fa-solid fa-wand-magic-sparkles"></i> Generar borrador</button>
              <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="reset-tool"><i class="fa-solid fa-eraser"></i> Limpiar campos</button>
            </div>
            <p class="sbm-app-footer-note">Los campos con * son obligatorios. Tus datos se guardan solo en este navegador. No pegues secretos, contraseñas ni datos personales de clientes.</p>
          </section>

          <aside class="sbm-sticky">
            <section class="sbm-panel">
              <div class="sbm-panel-head">
                <div><h3><span class="sbm-step">3</span> Resultado local</h3><p id="mktMeta">Sin resultado todavía.</p></div>
                <span class="sbm-chip sbm-chip-accent" id="mktResultChip">Local</span>
              </div>
              <div id="mktSummary"></div>
              <pre class="sbm-output" id="mktOutput" tabindex="0" aria-live="polite">Elige una herramienta, completa el formulario y pulsa «Generar borrador».</pre>
              <div class="sbm-row sbm-mt">
                <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-action="copy-result" disabled><i class="fa-solid fa-copy"></i> Copiar</button>
                <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="download-md" disabled><i class="fa-solid fa-download"></i> .md</button>
                <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="download-csv" disabled hidden><i class="fa-solid fa-file-csv"></i> CSV</button>
                <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="print" disabled><i class="fa-solid fa-print"></i> Imprimir</button>
              </div>
              <p class="sbm-app-footer-note">MARKETING AI usa plantillas y fórmulas locales. No genera texto con IA, no consulta tendencias ni buscadores, no mide campañas reales y no publica ni envía nada.</p>
            </section>
          </aside>
        </div>
      </div>`;
    renderCards();
    renderForm();
    clearResult();
  }

  root.addEventListener('click', (event) => {
    const filterBtn = event.target.closest('[data-filter]');
    if (filterBtn) {
      state.filter = filterBtn.dataset.filter;
      saveDraft();
      renderCards();
      return;
    }
    const toolBtn = event.target.closest('[data-tool]');
    if (toolBtn) { selectTool(toolBtn.dataset.tool); return; }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    const act = action.dataset.action;
    if (act === 'generate') runTool(true);
    if (act === 'reset-tool') {
      if (!confirm('¿Limpiar los campos de esta herramienta?')) return;
      state.values[state.activeTool] = defaultsFor(state.activeTool);
      autoMode = false;
      saveDraft();
      renderForm();
      clearResult();
      showError('');
      SBM.toast('Campos restablecidos.', 'ok');
      return;
    }
    if (act === 'copy-result' && lastResult) SBM.copy(lastResult.text, 'Borrador copiado al portapapeles.');
    if (act === 'download-md' && lastResult) {
      SBM.download(`marketingai-${state.activeTool}.md`, `${lastResult.text}\n`, 'text/markdown;charset=utf-8');
      SBM.toast('Borrador descargado en Markdown.', 'ok');
    }
    if (act === 'download-csv' && lastResult && lastResult.csv) {
      SBM.download(lastResult.csvName || `marketingai-${state.activeTool}.csv`, lastResult.csv, 'text/csv;charset=utf-8');
      SBM.toast('Tabla descargada en CSV.', 'ok');
    }
    if (act === 'print' && lastResult) {
      const title = lastResult.title || activeTool().label;
      SBM.printHtml(title, `<pre style="white-space:pre-wrap;font:12px/1.6 Arial,Helvetica,sans-serif">${esc(lastResult.text)}</pre>`);
    }
  });

  function handleFieldUpdate(target, silent) {
    if (!target.dataset || !target.dataset.field) return;
    const values = currentValues();
    const key = target.dataset.field;
    values[key] = target.type === 'checkbox' ? target.checked : target.value;
    if (target.type === 'color') {
      const label = root.querySelector(`[data-color-label="${key}"]`);
      if (label) label.textContent = target.value;
    }
    saveDraft();
    if (!silent && autoMode) scheduleRegenerate();
  }
  root.addEventListener('input', (event) => {
    const t = event.target;
    if (!t.dataset || !t.dataset.field) return;
    handleFieldUpdate(t, false);
  });
  root.addEventListener('change', (event) => {
    const t = event.target;
    if (!t.dataset || !t.dataset.field) return;
    if (t.tagName === 'SELECT' || t.type === 'color' || t.type === 'url') handleFieldUpdate(t, false);
  });

  renderShell();
})();
