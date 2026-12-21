(function () {
  'use strict';
  const root = document.getElementById('toolRoot');
  if (!root || !window.SBM) return;
  const { escape: esc, uid } = SBM;
  const L = window.SBMToolLogic;
  const DRAFT_KEY = 'sbm_preciopro_draft_v2';
  const LIST_KEY = 'sbm_preciopro_scenarios_v1';

  const defaultDraft = () => ({
    mode: 'margin', name: '', cost: '', extra: '', overhead: '', margin: '35', gross: '', igv: '18',
  });
  let draft = defaultDraft();
  const savedDraft = SBM.store.get(DRAFT_KEY, null);
  if (savedDraft && typeof savedDraft === 'object') draft = { ...draft, ...savedDraft };
  if (!['margin', 'target'].includes(draft.mode)) draft.mode = 'margin';
  let scenarios = SBM.store.get(LIST_KEY, []);
  if (!Array.isArray(scenarios)) scenarios = [];
  scenarios = scenarios.filter((s) => s && typeof s === 'object');
  const saveDraft = SBM.debounce(() => SBM.store.set(DRAFT_KEY, draft), 250);

  const num = (key) => SBM.num(draft[key], 0);
  function calculate() {
    try {
      if (draft.mode === 'target') {
        return { ok: true, data: L.pricingFromGross({ cost: num('cost'), extra: num('extra'), overhead: num('overhead'), gross: num('gross'), igv: num('igv') }) };
      }
      if (draft.margin === '') throw new Error('Ingresa el margen deseado.');
      return { ok: true, data: L.calculatePricing({ cost: num('cost'), extra: num('extra'), overhead: num('overhead'), margin: SBM.num(draft.margin, NaN), igv: draft.igv === '' ? 18 : num('igv') }) };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }
  function baseCost() {
    return num('cost') + num('extra') + num('overhead');
  }
  function renderResult() {
    const box = root.querySelector('#pricingResult');
    const bar = root.querySelector('#costBar');
    const calc = calculate();
    if (!calc.ok) {
      box.innerHTML = `<div class="sbm-empty"><i class="fa-solid fa-calculator"></i><p>${esc(draft.cost === '' ? 'Ingresa al menos el costo del producto o servicio.' : calc.error)}</p></div>`;
      if (bar) bar.innerHTML = '';
      return;
    }
    const d = calc.data;
    const warn = d.profit < 0 ? `<p class="sbm-warning sbm-note sbm-mt">Con este precio no se cubren los costos: la utilidad es negativa.</p>` : '';
    box.innerHTML = `
      <div class="sbm-center sbm-mb">
        <span class="sbm-small sbm-muted">Precio de venta sugerido (IGV incluido)</span>
        <div class="result-big">${SBM.money(d.gross)}</div>
        <p class="kpi-note">Sin IGV: ${SBM.money(d.net)} · IGV (${d.igvRate}%): ${SBM.money(d.igv)}</p>
      </div>
      <div class="sbm-kpi-grid">
        <div class="sbm-kpi"><span>Costo total unitario</span><strong>${SBM.money(d.base)}</strong></div>
        <div class="sbm-kpi"><span>Utilidad bruta</span><strong class="${d.profit >= 0 ? 'is-ok' : 'sbm-bad'}">${SBM.money(d.profit)}</strong></div>
        <div class="sbm-kpi"><span>Margen sobre venta neta</span><strong>${d.margin}%</strong></div>
        <div class="sbm-kpi"><span>Markup sobre costo</span><strong>${d.markup}%</strong></div>
      </div>${warn}`;
    if (bar) {
      const total = Math.max(d.gross, 0.01);
      const parts = [
        ['Costo', num('cost'), '#fb7185'], ['Otros directos', num('extra'), '#fbbf24'], ['Gastos asignados', num('overhead'), '#a78bfa'],
        ['Utilidad', Math.max(0, d.profit), '#34d399'], ['IGV', d.igv, '#38bdf8'],
      ].filter(([, v]) => v > 0);
      bar.innerHTML = `<div style="display:flex;height:14px;overflow:hidden;border-radius:999px;background:rgba(148,163,184,.18)" role="img" aria-label="Composición del precio de venta">
          ${parts.map(([label, v, color]) => `<span title="${label}: ${SBM.money(v)}" style="width:${(v / total) * 100}%;background:${color}"></span>`).join('')}
        </div>
        <div class="sbm-row sbm-mt" style="gap:.4rem .9rem">${parts.map(([label, v, color]) => `<span class="sbm-small sbm-muted"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${color};margin-right:.35rem"></span>${label}: ${SBM.money(v)}</span>`).join('')}</div>`;
    }
    renderScenariosTable();
  }
  function renderScenariosTable() {
    const tbody = root.querySelector('#scenarioBody');
    if (!tbody) return;
    const base = baseCost();
    const igvRate = draft.igv === '' ? 18 : num('igv');
    if (!(base > 0)) { tbody.innerHTML = '<tr><td colspan="5" class="sbm-empty">Ingresa el costo para comparar escenarios.</td></tr>'; return; }
    const margins = [20, 30, 40, 50];
    tbody.innerHTML = margins.map((m) => {
      try {
        const d = L.calculatePricing({ cost: num('cost'), extra: num('extra'), overhead: num('overhead'), margin: m, igv: igvRate });
        const active = draft.mode === 'margin' && SBM.num(draft.margin, NaN) === m;
        return `<tr${active ? ' style="background:rgba(56,189,248,.07)"' : ''}><td>${m}%</td><td class="num">${SBM.money(d.net)}</td><td class="num">${SBM.money(d.igv)}</td><td class="num"><strong>${SBM.money(d.gross)}</strong></td><td class="num">${SBM.money(d.profit)}</td></tr>`;
      } catch (error) { return `<tr><td>${m}%</td><td colspan="4">No calculable</td></tr>`; }
    }).join('');
  }
  function renderSaved() {
    const list = root.querySelector('#savedList');
    const count = root.querySelector('#savedCount');
    if (count) count.textContent = `${scenarios.length} producto${scenarios.length === 1 ? '' : 's'}`;
    if (!list) return;
    if (!scenarios.length) { list.innerHTML = '<p class="sbm-empty"><i class="fa-solid fa-bookmark"></i>Aún no has guardado productos.</p>'; return; }
    list.innerHTML = scenarios.map((s) => `<div class="sbm-list-item">
        <div class="sbm-grow"><strong>${esc(s.name)}</strong><small>${SBM.money(s.gross)} con IGV · margen ${s.margin}% · utilidad ${SBM.money(s.profit)}</small></div>
        <button type="button" class="sbm-mini-btn" data-use-scenario="${esc(s.id)}" aria-label="Cargar ${esc(s.name)}" title="Cargar"><i class="fa-solid fa-arrow-up-right-from-square"></i></button>
        <button type="button" class="sbm-mini-btn sbm-danger" data-delete-scenario="${esc(s.id)}" aria-label="Eliminar ${esc(s.name)}" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
      </div>`).join('');
  }
  function exportCsv() {
    const header = ['Producto', 'Costo total', 'Precio sin IGV', 'IGV', 'Precio con IGV', 'Utilidad bruta', 'Margen %', 'Markup %', 'IGV %'];
    const lines = [header.join(',')];
    scenarios.forEach((s) => {
      lines.push([s.name, s.base, s.net, s.igv, s.gross, s.profit, s.margin, s.markup, s.igvRate].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
    });
    if (lines.length === 1) {
      const calc = calculate();
      if (!calc.ok) { SBM.toast('No hay productos guardados ni un cálculo válido para exportar.', 'error'); return; }
      const d = calc.data;
      lines.push([draft.name || 'Cálculo actual', d.base, d.net, d.igv, d.gross, d.profit, d.margin, d.markup, d.igvRate].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
    }
    SBM.download('preciopro-lista-precios.csv', `\uFEFF${lines.join('\r\n')}`, 'text/csv;charset=utf-8');
    SBM.toast('Lista de precios exportada.', 'ok');
  }
  function printSheet() {
    const calc = calculate();
    if (!calc.ok) { SBM.toast('Completa costos y precio antes de imprimir.', 'error'); return; }
    const d = calc.data;
    const name = draft.name.trim() || 'Producto o servicio';
    const rows = scenarios.length
      ? scenarios.map((s) => `<tr><td>${esc(s.name)}</td><td class="num">${SBM.money(s.base)}</td><td class="num">${SBM.money(s.net)}</td><td class="num">${SBM.money(s.igv)}</td><td class="num"><strong>${SBM.money(s.gross)}</strong></td><td class="num">${s.margin}%</td></tr>`).join('')
      : `<tr><td>${esc(name)}</td><td class="num">${SBM.money(d.base)}</td><td class="num">${SBM.money(d.net)}</td><td class="num">${SBM.money(d.igv)}</td><td class="num"><strong>${SBM.money(d.gross)}</strong></td><td class="num">${d.margin}%</td></tr>`;
    const html = `<h1>Lista de precios de referencia</h1><p class="doc-muted">Fecha: ${SBM.formatDate(SBM.today())} · Moneda: soles (PEN) · IGV incluido en el precio final</p>
      <table><thead><tr><th>Producto</th><th class="num">Costo</th><th class="num">Sin IGV</th><th class="num">IGV</th><th class="num">Precio final</th><th class="num">Margen</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="doc-disclaimer">Precios calculados con los costos y tasas ingresados. Verifica costos reales, mermas, comisiones de cobro, impuestos y condiciones del mercado antes de publicar precios.</p>`;
    SBM.printHtml('PRECIOPRO – Lista de precios', html);
  }

  root.innerHTML = `
    <div class="sbm-layout sbm-layout-wide">
      <section class="sbm-panel">
        <div class="sbm-panel-head"><div><h2>Datos del producto</h2><p>Elige cómo quieres calcular el precio; los importes se expresan en soles.</p></div></div>
        <div class="sbm-app-tabs" role="tablist" aria-label="Modo de cálculo">
          <button type="button" class="sbm-app-tab${draft.mode === 'margin' ? ' is-active' : ''}" data-mode="margin" role="tab" aria-selected="${draft.mode === 'margin'}"><i class="fa-solid fa-percent"></i> Margen deseado</button>
          <button type="button" class="sbm-app-tab${draft.mode === 'target' ? ' is-active' : ''}" data-mode="target" role="tab" aria-selected="${draft.mode === 'target'}"><i class="fa-solid fa-tag"></i> Precio objetivo</button>
        </div>
        <div class="sbm-form-grid">
          <label class="sbm-field sbm-full">Nombre del producto o servicio (opcional)
            <input class="sbm-input" data-bind="name" value="${esc(draft.name)}" placeholder="Ej: Plan de mantenimiento mensual">
          </label>
          <label class="sbm-field">Costo del producto o insumo (S/)<input class="sbm-input" type="number" min="0" step="any" data-bind="cost" value="${esc(draft.cost)}" placeholder="40"></label>
          <label class="sbm-field">Otros costos directos (S/)<input class="sbm-input" type="number" min="0" step="any" data-bind="extra" value="${esc(draft.extra)}" placeholder="8"></label>
          <label class="sbm-field">Gastos asignados por unidad (S/)<input class="sbm-input" type="number" min="0" step="any" data-bind="overhead" value="${esc(draft.overhead)}" placeholder="5"></label>
          <label class="sbm-field">IGV aplicable (%)<input class="sbm-input" type="number" min="0" max="100" step="any" data-bind="igv" value="${esc(draft.igv)}" placeholder="18"></label>
          <label class="sbm-field" id="marginField">Margen deseado sobre precio neto (%)
            <input class="sbm-input" type="number" min="0" max="99.99" step="any" data-bind="margin" value="${esc(draft.margin)}" placeholder="35">
            <small>El margen se calcula sobre el precio sin IGV. 35% no es lo mismo que agregar 35% al costo.</small>
          </label>
          <label class="sbm-field" id="grossField">Precio final objetivo con IGV (S/)
            <input class="sbm-input" type="number" min="0" step="any" data-bind="gross" value="${esc(draft.gross)}" placeholder="79">
            <small>Calcula el margen real que queda después de separar el IGV y cubrir los costos.</small>
          </label>
        </div>
        <hr class="sbm-divider">
        <div class="sbm-row">
          <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-action="save"><i class="fa-solid fa-bookmark"></i> Guardar producto</button>
          <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="print"><i class="fa-solid fa-file-pdf"></i> Imprimir lista</button>
          <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="csv"><i class="fa-solid fa-file-csv"></i> Exportar CSV</button>
          <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="reset"><i class="fa-solid fa-eraser"></i> Limpiar cálculo</button>
        </div>
        <div class="sbm-divider-label">Comparación de escenarios</div>
        <div class="sbm-table-wrap">
          <table class="sbm-table">
            <thead><tr><th>Margen</th><th class="num">Sin IGV</th><th class="num">IGV</th><th class="num">Precio final</th><th class="num">Utilidad</th></tr></thead>
            <tbody id="scenarioBody"></tbody>
          </table>
        </div>
      </section>
      <aside class="sbm-sticky sbm-stack">
        <section class="sbm-panel">
          <div class="sbm-panel-head"><div><h2>Cálculo del precio</h2><p>Desglose con el IGV incluido.</p></div></div>
          <div id="pricingResult"></div>
          <div class="sbm-divider-label">Composición del precio</div>
          <div id="costBar"></div>
        </section>
        <section class="sbm-panel sbm-panel-soft">
          <div class="sbm-panel-head"><div><h2>Productos guardados</h2><p>Lista local para comparar y exportar.</p></div><span class="sbm-chip" id="savedCount">0 productos</span></div>
          <div class="sbm-list" id="savedList"></div>
        </section>
      </aside>
    </div>`;

  function updateModeFields() {
    const marginField = root.querySelector('#marginField');
    const grossField = root.querySelector('#grossField');
    marginField.style.opacity = draft.mode === 'margin' ? '1' : '.45';
    grossField.style.opacity = draft.mode === 'target' ? '1' : '.45';
    marginField.querySelector('input').disabled = draft.mode !== 'margin';
    grossField.querySelector('input').disabled = draft.mode !== 'target';
  }
  function refresh() {
    saveDraft();
    renderResult();
    renderSaved();
  }
  root.addEventListener('input', (event) => {
    const t = event.target;
    if (!t.dataset.bind) return;
    draft[t.dataset.bind] = t.value;
    refresh();
  });
  root.addEventListener('click', (event) => {
    const modeBtn = event.target.closest('[data-mode]');
    if (modeBtn) {
      draft.mode = modeBtn.dataset.mode;
      root.querySelectorAll('[data-mode]').forEach((b) => {
        const active = b.dataset.mode === draft.mode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      updateModeFields();
      refresh();
      return;
    }
    const useBtn = event.target.closest('[data-use-scenario]');
    if (useBtn) {
      const s = scenarios.find((x) => x.id === useBtn.dataset.useScenario);
      if (!s) return;
      draft = { mode: 'margin', name: s.name, cost: String(s.cost), extra: String(s.extra), overhead: String(s.overhead), margin: String(s.marginRequested ?? s.margin), gross: String(s.grossRequested ?? ''), igv: String(s.igvRate) };
      root.querySelectorAll('[data-bind]').forEach((el) => { el.value = draft[el.dataset.bind] ?? ''; });
      root.querySelectorAll('[data-mode]').forEach((b) => {
        const active = b.dataset.mode === draft.mode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      updateModeFields();
      refresh();
      SBM.toast(`Producto «${s.name}» cargado.`, 'ok');
      return;
    }
    const delBtn = event.target.closest('[data-delete-scenario]');
    if (delBtn) {
      scenarios = scenarios.filter((s) => s.id !== delBtn.dataset.deleteScenario);
      SBM.store.set(LIST_KEY, scenarios);
      renderSaved();
      return;
    }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    if (action.dataset.action === 'save') {
      const calc = calculate();
      if (!calc.ok) { SBM.toast(calc.error || 'Completa los costos para guardar el producto.', 'error'); return; }
      const name = draft.name.trim() || `Producto ${scenarios.length + 1}`;
      const d = calc.data;
      scenarios.unshift({
        id: uid('price'), name, cost: num('cost'), extra: num('extra'), overhead: num('overhead'),
        base: d.base, net: d.net, igv: d.igv, gross: d.gross, profit: d.profit, margin: d.margin, markup: d.markup, igvRate: d.igvRate,
        marginRequested: draft.mode === 'margin' ? num('margin') : undefined,
        grossRequested: draft.mode === 'target' ? num('gross') : undefined,
        savedAt: new Date().toISOString(),
      });
      scenarios = scenarios.slice(0, 60);
      SBM.store.set(LIST_KEY, scenarios);
      renderSaved();
      SBM.toast(`«${name}» guardado en tu lista local.`, 'ok');
      return;
    }
    if (action.dataset.action === 'csv') { exportCsv(); return; }
    if (action.dataset.action === 'print') { printSheet(); return; }
    if (action.dataset.action === 'reset') {
      draft = defaultDraft();
      root.querySelectorAll('[data-bind]').forEach((el) => { el.value = draft[el.dataset.bind] ?? ''; });
      updateModeFields();
      refresh();
      SBM.toast('Formulario reiniciado.', 'ok');
    }
  });

  updateModeFields();
  refresh();
})();
