(function () {
  'use strict';
  const root = document.getElementById('toolRoot');
  if (!root || !window.SBM) return;
  const { escape: esc } = SBM;
  const L = window.SBMToolLogic;
  const DRAFT_KEY = 'sbm_negociai_draft_v2';

  const BLOCKS = [
    ['problem', 'Problema', '¿Qué problema concreto resuelves?', true],
    ['solution', 'Solución', '¿Cómo lo resuelves mejor?', false],
    ['value', 'Propuesta de valor', '¿Por qué te elegirían?', true],
    ['customer', 'Segmento de clientes', '¿Quién es tu cliente ideal?', false],
    ['channels', 'Canales', '¿Cómo llegas y vendes?', false],
    ['revenue', 'Fuentes de ingreso', '¿Cómo ganas dinero?', false],
    ['costs', 'Estructura de costos', '¿Cuáles son tus costos principales?', false],
    ['metrics', 'Métricas clave', '¿Qué números debes vigilar?', false],
    ['advantage', 'Ventaja competitiva', '¿Qué es difícil de copiar?', true],
  ];
  const defaultState = () => ({
    name: '', market: '',
    canvas: Object.fromEntries(BLOCKS.map(([k]) => [k, ''])),
    price: '', variable: '', fixed: '', target: '',
    checks: [false, false, false, false, false, false],
  });
  let state = defaultState();
  const saved = SBM.store.get(DRAFT_KEY, null);
  if (saved && typeof saved === 'object') {
    state = { ...state, ...saved, canvas: { ...state.canvas, ...(saved.canvas || {}) } };
    if (!Array.isArray(state.checks) || state.checks.length !== 6) state.checks = [false, false, false, false, false, false];
  }
  const saveDraft = SBM.debounce(() => SBM.store.set(DRAFT_KEY, state), 300);

  const num = (key) => SBM.num(state[key], 0);
  function finance() {
    try {
      return { ok: true, data: L.calculateBreakEven({ price: num('price'), variable: num('variable'), fixed: num('fixed'), targetProfit: num('target') }) };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }
  function validationSteps() {
    const label = state.name.trim() || 'tu negocio';
    const customer = state.canvas.customer.trim() || 'tu cliente ideal';
    const problem = state.canvas.problem.trim() || 'el problema principal';
    return [
      `Entrevista a 5 personas de ${customer} y pregunta cómo resuelven hoy ${problem}.`,
      `Prepara una oferta concreta de ${label} con precio, alcance y tiempo de entrega.`,
      'Mide interés real: consultas, cotizaciones solicitadas y pagos, no solo seguidores o visitas.',
      'Compara tres alternativas del mercado y anota qué te diferencia.',
      'prueba una venta piloto y registra costo, tiempo de entrega y satisfacción.',
      'Revisa resultados semanales y ajusta el precio o la propuesta antes de escalar.',
    ];
  }
  function buildSummaryText() {
    const fin = finance();
    const blockText = BLOCKS.map(([key, label]) => `${label}:\n${state.canvas[key].trim() || '(por definir)'}`).join('\n\n');
    const financeText = fin.ok && fin.data.viable
      ? `Precio promedio: ${SBM.money(num('price'))}\nMargen de contribución: ${SBM.money(fin.data.contribution)} (${fin.data.marginPct}%)\nPunto de equilibrio: ${fin.data.units} ventas / ${SBM.money(fin.data.revenue)}\nMeta con utilidad objetivo: ${fin.data.targetUnits} ventas / ${SBM.money(fin.data.targetRevenue)}`
      : 'Completa el precio y costos para calcular el punto de equilibrio.';
    return `${state.name.trim() || 'Idea de negocio'}${state.market.trim() ? ` · ${state.market.trim()}` : ''}\n\n${blockText}\n\nPUNTO DE EQUILIBRIO\n${financeText}\n\nPLAN DE VALIDACIÓN\n${validationSteps().map((s, i) => `${i + 1}. ${state.checks[i] ? '[x]' : '[ ]'} ${s}`).join('\n')}`;
  }
  function renderFinance() {
    const box = root.querySelector('#financeResult');
    if (!box) return;
    const fin = finance();
    if (!state.price) {
      box.innerHTML = '<p class="sbm-empty" style="padding:1rem"><i class="fa-solid fa-chart-line"></i>Ingresa precio y costos para calcular el punto de equilibrio.</p>';
      return;
    }
    if (!fin.ok) {
      box.innerHTML = `<p class="sbm-warning sbm-note">${esc(fin.error)}</p>`;
      return;
    }
    const d = fin.data;
    if (!d.viable) {
      box.innerHTML = `<div class="sbm-kpi-grid">
        <div class="sbm-kpi"><span>Margen de contribución</span><strong class="sbm-bad">${SBM.money(d.contribution)}</strong><small>${d.marginPct}% del precio</small></div>
        <div class="sbm-kpi"><span>Punto de equilibrio</span><strong class="sbm-bad">No viable</strong></div>
      </div>
      <p class="sbm-warning sbm-note sbm-mt">El precio promedio debe ser mayor que el costo variable por venta para cubrir los costos fijos.</p>`;
      return;
    }
    const maxUnits = Math.max(d.targetUnits, d.units, 1);
    box.innerHTML = `
      <div class="sbm-kpi-grid">
        <div class="sbm-kpi"><span>Margen de contribución</span><strong class="is-accent">${SBM.money(d.contribution)}</strong><small>${d.marginPct}% del precio</small></div>
        <div class="sbm-kpi"><span>Ventas para cubrir costos</span><strong>${d.units.toLocaleString('es-PE')}</strong><small>${SBM.money(d.revenue)} en ventas</small></div>
        <div class="sbm-kpi"><span>Ventas con tu meta</span><strong class="is-ok">${d.targetUnits.toLocaleString('es-PE')}</strong><small>${SBM.money(d.targetRevenue)} en ventas</small></div>
      </div>
      <div class="sbm-mt">
        <div class="sbm-row sbm-small sbm-muted"><span>Equilibrio</span><span class="sbm-spacer"></span><span>${d.units} ventas</span></div>
        <div class="sbm-progress sbm-mb"><span style="width:${Math.max(2, Math.round((d.units / maxUnits) * 100))}%"></span></div>
        <div class="sbm-row sbm-small sbm-muted"><span>Con meta de utilidad</span><span class="sbm-spacer"></span><span>${d.targetUnits} ventas</span></div>
        <div class="sbm-progress"><span style="width:100%;background:linear-gradient(90deg,var(--sbm-violet),var(--sbm-green))"></span></div>
      </div>
      <p class="sbm-app-footer-note">Estimación con precio y costos constantes. No incluye estacionalidad, impuestos sobre la renta ni financiamiento.</p>`;
  }
  function renderPreview() {
    const preview = root.querySelector('#canvasPreview');
    const title = root.querySelector('#canvasTitle');
    if (title) title.textContent = state.name.trim() || 'Tu idea de negocio';
    if (preview) {
      preview.innerHTML = `<div class="canvas-grid">${BLOCKS.map(([key, label, hint, wide]) => `<div class="canvas-block${wide ? ' canvas-wide' : ''}"><strong>${label}</strong><span>${esc(state.canvas[key].trim() || hint)}</span></div>`).join('')}</div>`;
    }
    renderFinance();
  }
  function renderChecks() {
    const list = root.querySelector('#validationList');
    if (!list) return;
    const steps = validationSteps();
    list.innerHTML = steps.map((step, i) => `<label class="sbm-list-item" style="cursor:pointer"><input type="checkbox" data-check="${i}" ${state.checks[i] ? 'checked' : ''} style="width:16px;height:16px;margin-top:3px;accent-color:var(--sbm-cyan)"><span class="sbm-grow"><strong>Paso ${i + 1}</strong><small>${esc(step)}</small></span></label>`).join('');
  }

  root.innerHTML = `
    <div class="sbm-layout sbm-layout-wide">
      <section class="sbm-panel">
        <div class="sbm-panel-head"><div><h2>Diseña tu propuesta</h2><p>Completa solo lo que sepas hoy; puedes dejar bloques por definir.</p></div></div>
        <div class="sbm-form-grid sbm-mb">
          <label class="sbm-field">Nombre del negocio o idea
            <input class="sbm-input" data-bind="name" value="${esc(state.name)}" placeholder="Ej: Taller de costura Express">
          </label>
          <label class="sbm-field">Ciudad o mercado
            <input class="sbm-input" data-bind="market" value="${esc(state.market)}" placeholder="Huancayo, Perú">
          </label>
        </div>
        <div class="sbm-divider-label">Lean Canvas</div>
        <div class="sbm-form-grid">
          ${BLOCKS.map(([key, label, hint, wide]) => `<label class="sbm-field${wide ? ' sbm-full' : ''}">${label}<textarea class="sbm-textarea" rows="2" data-canvas="${key}" placeholder="${esc(hint)}">${esc(state.canvas[key])}</textarea></label>`).join('')}
        </div>
        <div class="sbm-divider-label">Punto de equilibrio (S/)</div>
        <div class="sbm-form-grid">
          <label class="sbm-field">Precio promedio por venta<input class="sbm-input" type="number" min="0" step="any" data-bind="price" value="${esc(state.price)}" placeholder="80"></label>
          <label class="sbm-field">Costo variable por venta<input class="sbm-input" type="number" min="0" step="any" data-bind="variable" value="${esc(state.variable)}" placeholder="35"></label>
          <label class="sbm-field">Gastos fijos mensuales<input class="sbm-input" type="number" min="0" step="any" data-bind="fixed" value="${esc(state.fixed)}" placeholder="3000"></label>
          <label class="sbm-field">Utilidad mensual objetivo (opcional)<input class="sbm-input" type="number" min="0" step="any" data-bind="target" value="${esc(state.target)}" placeholder="1500"></label>
        </div>
        <hr class="sbm-divider">
        <div class="sbm-action-bar sbm-row">
          <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-action="print"><i class="fa-solid fa-file-pdf"></i> Imprimir / PDF</button>
          <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="copy"><i class="fa-solid fa-copy"></i> Copiar resumen</button>
          <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="export"><i class="fa-solid fa-download"></i> Exportar JSON</button>
          <button type="button" class="sbm-btn sbm-btn-danger sbm-btn-sm" data-action="clear"><i class="fa-solid fa-eraser"></i> Limpiar</button>
        </div>
      </section>
      <aside class="sbm-sticky sbm-stack">
        <section class="sbm-panel">
          <div class="sbm-panel-head"><div><h2 id="canvasTitle">Tu idea de negocio</h2><p>Vista resumida de tu Lean Canvas.</p></div></div>
          <div id="canvasPreview"></div>
        </section>
        <section class="sbm-panel">
          <div class="sbm-panel-head"><div><h2>Punto de equilibrio</h2><p>¿Cuántas ventas necesitas al mes?</p></div></div>
          <div id="financeResult"></div>
        </section>
        <section class="sbm-panel sbm-panel-soft">
          <div class="sbm-panel-head"><div><h2>Plan de validación</h2><p>Marca los pasos que ya completaste.</p></div></div>
          <div class="sbm-list" id="validationList"></div>
        </section>
      </aside>
    </div>`;

  function sync(target) {
    if (target.dataset.bind) state[target.dataset.bind] = target.value;
    if (target.dataset.canvas) state.canvas[target.dataset.canvas] = target.value;
  }
  root.addEventListener('input', (event) => {
    const t = event.target;
    if (!t.matches('[data-bind], [data-canvas]')) return;
    sync(t);
    saveDraft();
    renderPreview();
    renderChecks();
  });
  root.addEventListener('change', (event) => {
    const t = event.target;
    if (t.matches('[data-check]')) {
      state.checks[Number(t.dataset.check)] = t.checked;
      saveDraft();
      renderChecks();
    }
  });
  root.addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]');
    if (!action) return;
    const name = state.name.trim() || 'Idea de negocio';
    if (action.dataset.action === 'copy') { SBM.copy(buildSummaryText(), 'Resumen copiado.'); return; }
    if (action.dataset.action === 'export') {
      SBM.download(`${SBM.slugify(name)}-negociai.json`, JSON.stringify(state, null, 2), 'application/json');
      SBM.toast('Proyecto exportado.', 'ok');
      return;
    }
    if (action.dataset.action === 'clear') {
      if (!confirm('¿Limpiar todo el lienzo y los cálculos guardados?')) return;
      state = defaultState();
      SBM.store.remove(DRAFT_KEY);
      renderAll();
      SBM.toast('Lienzo reiniciado.', 'ok');
      return;
    }
    if (action.dataset.action === 'print') {
      const fin = finance();
      const finHtml = fin.ok && fin.data.viable
        ? `<table><tbody><tr><th>Precio promedio</th><td>${SBM.money(num('price'))}</td></tr><tr><th>Margen de contribución</th><td>${SBM.money(fin.data.contribution)} (${fin.data.marginPct}%)</td></tr><tr><th>Punto de equilibrio</th><td>${fin.data.units} ventas / ${SBM.money(fin.data.revenue)}</td></tr><tr><th>Meta con utilidad</th><td>${fin.data.targetUnits} ventas / ${SBM.money(fin.data.targetRevenue)}</td></tr></tbody></table>`
        : '<p>Completa datos financieros válidos para calcular el punto de equilibrio.</p>';
      const html = `<h1>${esc(name)}</h1><p class="doc-muted">${esc(state.market || 'Mercado por definir')}</p>
        <h2>Lean Canvas</h2>
        <table><tbody>${BLOCKS.map(([key, label]) => `<tr><th>${label}</th><td>${esc(state.canvas[key].trim() || '(por definir)').replace(/\n/g, '<br>')}</td></tr>`).join('')}</tbody></table>
        <h2>Punto de equilibrio</h2>${finHtml}
        <h2>Plan de validación</h2><ul>${validationSteps().map((s, i) => `<li>${state.checks[i] ? '☑' : '☐'} ${esc(s)}</li>`).join('')}</ul>
        <p class="doc-disclaimer">Documento de trabajo generado localmente. Las estimaciones son orientativas y no constituyen un estudio de mercado ni asesoría financiera.</p>`;
      SBM.printHtml(`${name} – Lean Canvas`, html);
    }
  });

  function renderAll() {
    root.querySelectorAll('[data-bind]').forEach((el) => { if (el.tagName !== 'INPUT') return; el.value = state[el.dataset.bind] ?? ''; });
    root.querySelectorAll('[data-canvas]').forEach((el) => { el.value = state.canvas[el.dataset.canvas] ?? ''; });
    renderPreview();
    renderChecks();
  }
  renderAll();
})();
