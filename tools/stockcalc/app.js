(function () {
  'use strict';
  const root = document.getElementById('toolRoot');
  if (!root || !window.SBM) return;
  const { escape: esc, uid } = SBM;
  const L = window.SBMToolLogic;
  const STORE_KEY = 'sbm_stockcalc_products_v1';

  const demoRows = () => [
    { id: uid('p'), name: 'Café molido 500 g', daily: 6, lead: 7, safety: 3, reviewDays: 7, stock: 42, unitCost: 18.5 },
    { id: uid('p'), name: 'Filtros de papel x100', daily: 2, lead: 10, safety: 5, reviewDays: 14, stock: 85, unitCost: 6.2 },
    { id: uid('p'), name: 'Taza de cerámica', daily: 1, lead: 15, safety: 7, reviewDays: 14, stock: 9, unitCost: 14 },
  ];
  const newRow = () => ({ id: uid('p'), name: '', daily: 0, lead: 7, safety: 3, reviewDays: 7, stock: 0, unitCost: 0 });
  let rows = SBM.store.get(STORE_KEY, null);
  if (!Array.isArray(rows) || !rows.length) rows = demoRows();
  rows = rows.filter((r) => r && typeof r === 'object').map((r) => ({ ...newRow(), ...r, id: r.id || uid('p') }));
  const save = SBM.debounce(() => SBM.store.set(STORE_KEY, rows), 250);

  const fmt = (n, d = 0) => Number.isFinite(n) ? n.toLocaleString('es-PE', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';

  function computeRow(row) {
    try {
      const result = L.calculateInventory({
        daily: row.daily, lead: row.lead, safety: row.safety, reviewDays: row.reviewDays,
        stock: row.stock, unitCost: row.unitCost,
      });
      return { ok: true, ...result };
    } catch (error) {
      return { ok: false, error: error.message, reorderPoint: null, targetStock: null, suggestedPurchase: 0, coverage: null, stockValue: 0 };
    }
  }
  function statusFor(row, calc) {
    if (!calc.ok) return { label: 'Revisar datos', cls: 'is-bad' };
    if (Number(row.daily) === 0) return { label: row.stock > 0 ? 'Sin rotación' : 'Sin datos', cls: 'is-warn' };
    if (Number(row.stock) <= Number(row.lead) * Number(row.daily) || calc.coverage <= Number(row.lead)) return { label: 'Crítico', cls: 'is-bad' };
    if (Number(row.stock) <= calc.reorderPoint) return { label: 'Reponer ahora', cls: 'is-warn' };
    if (calc.suggestedPurchase > 0) return { label: 'Revisar compra', cls: '' };
    return { label: 'Cubierto', cls: 'is-ok' };
  }

  function renderTable() {
    const tbody = root.querySelector('#stockBody');
    if (!tbody) return;
    tbody.innerHTML = rows.map((row, i) => {
      const calc = computeRow(row);
      const status = statusFor(row, calc);
      return `<tr data-row="${esc(row.id)}" data-index="${i}">
        <td><input data-key="name" value="${esc(row.name)}" placeholder="Producto ${i + 1}" aria-label="Producto"></td>
        <td><input data-key="daily" type="number" min="0" step="any" value="${esc(row.daily)}" aria-label="Ventas diarias"></td>
        <td><input data-key="lead" type="number" min="1" step="1" value="${esc(row.lead)}" aria-label="Días de reposición"></td>
        <td><input data-key="safety" type="number" min="0" step="1" value="${esc(row.safety)}" aria-label="Días de seguridad"></td>
        <td><input data-key="reviewDays" type="number" min="0" step="1" value="${esc(row.reviewDays)}" aria-label="Días de revisión"></td>
        <td><input data-key="stock" type="number" min="0" step="any" value="${esc(row.stock)}" aria-label="Stock actual"></td>
        <td><input data-key="unitCost" type="number" min="0" step="any" value="${esc(row.unitCost)}" aria-label="Costo unitario"></td>
        <td class="num" data-calc="reorder">${calc.ok ? fmt(calc.reorderPoint) : '—'}</td>
        <td class="num" data-calc="target">${calc.ok ? fmt(calc.targetStock) : '—'}</td>
        <td class="num" data-calc="purchase"><strong>${calc.ok ? fmt(calc.suggestedPurchase) : '—'}</strong></td>
        <td class="num" data-calc="coverage">${calc.ok && calc.coverage !== null ? `${fmt(calc.coverage, 1)} d` : '—'}</td>
        <td data-calc="status"><span class="sbm-small"><span class="status-dot ${status.cls}"></span> ${status.label}</span>${calc.ok ? '' : `<br><small class="sbm-bad">${esc(calc.error)}</small>`}</td>
        <td><button type="button" class="sbm-mini-btn sbm-danger" data-delete="${i}" aria-label="Eliminar ${esc(row.name || 'producto')}" title="Eliminar"><i class="fa-solid fa-trash"></i></button></td>
      </tr>`;
    }).join('');
    renderSummary();
  }
  function updateRow(rowEl, row) {
    const calc = computeRow(row);
    const status = statusFor(row, calc);
    rowEl.querySelector('[data-calc="reorder"]').textContent = calc.ok ? fmt(calc.reorderPoint) : '—';
    rowEl.querySelector('[data-calc="target"]').textContent = calc.ok ? fmt(calc.targetStock) : '—';
    rowEl.querySelector('[data-calc="purchase"]').innerHTML = `<strong>${calc.ok ? fmt(calc.suggestedPurchase) : '—'}</strong>`;
    rowEl.querySelector('[data-calc="coverage"]').textContent = calc.ok && calc.coverage !== null ? `${fmt(calc.coverage, 1)} d` : '—';
    rowEl.querySelector('[data-calc="status"]').innerHTML = `<span class="sbm-small"><span class="status-dot ${status.cls}"></span> ${status.label}</span>${calc.ok ? '' : `<br><small class="sbm-bad">${esc(calc.error)}</small>`}`;
    renderSummary();
  }
  function renderSummary() {
    let toBuy = 0, buyValue = 0, stockValue = 0, alerts = 0, critical = 0;
    rows.forEach((row) => {
      const calc = computeRow(row);
      if (!calc.ok) return;
      if (calc.suggestedPurchase > 0) { toBuy += calc.suggestedPurchase; buyValue += calc.suggestedPurchase * Number(row.unitCost || 0); }
      stockValue += calc.stockValue;
      const status = statusFor(row, calc);
      if (status.label === 'Reponer ahora' || status.label === 'Crítico' || status.label === 'Revisar compra') alerts += 1;
      if (status.label === 'Crítico' || status.label === 'Reponer ahora') critical += 1;
    });
    const set = (id, val) => { const el = root.querySelector(`#${id}`); if (el) el.textContent = val; };
    set('sumSkus', rows.length);
    set('sumCritical', critical);
    set('sumUnits', fmt(toBuy));
    set('sumBuyValue', SBM.money(buyValue));
    set('sumStockValue', SBM.money(stockValue));
    const note = root.querySelector('#stockAlert');
    if (note) {
      note.textContent = critical ? `${critical} producto${critical === 1 ? '' : 's'} requiere${critical === 1 ? '' : 'n'} reposición inmediata según el plazo de entrega.` : alerts ? `${alerts} producto${alerts === 1 ? '' : 's'} tiene compra sugerida para llegar al stock objetivo.` : 'Todos los productos tienen cobertura suficiente para el periodo configurado.';
    }
  }
  function exportCsv() {
    const header = ['Producto', 'Ventas por dia', 'Dias reposicion', 'Dias seguridad', 'Dias revision', 'Stock actual', 'Costo unitario', 'Punto de reposicion', 'Stock objetivo', 'Compra sugerida', 'Cobertura dias', 'Valor stock', 'Estado'];
    const lines = [header.join(',')];
    rows.forEach((row) => {
      const calc = computeRow(row);
      const status = statusFor(row, calc);
      const cells = [row.name || 'Producto', row.daily, row.lead, row.safety, row.reviewDays, row.stock, row.unitCost,
        calc.ok ? calc.reorderPoint : '', calc.ok ? calc.targetStock : '', calc.ok ? calc.suggestedPurchase : '',
        calc.ok && calc.coverage !== null ? calc.coverage.toFixed(1) : '', calc.stockValue.toFixed(2), status.label];
      lines.push(cells.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','));
    });
    SBM.download('stockcalc-planificacion.csv', `\uFEFF${lines.join('\r\n')}`, 'text/csv;charset=utf-8');
    SBM.toast('Hoja de planificación exportada en CSV.', 'ok');
  }
  function printReport() {
    const bodyRows = rows.map((row) => {
      const calc = computeRow(row);
      const status = statusFor(row, calc);
      return `<tr><td>${esc(row.name || 'Producto')}</td><td class="num">${fmt(Number(row.daily), 1)}</td><td class="num">${fmt(Number(row.stock))}</td><td class="num">${calc.ok ? fmt(calc.reorderPoint) : '—'}</td><td class="num">${calc.ok ? fmt(calc.targetStock) : '—'}</td><td class="num">${calc.ok ? fmt(calc.suggestedPurchase) : '—'}</td><td class="num">${calc.ok && calc.coverage !== null ? `${fmt(calc.coverage, 1)} d` : '—'}</td><td>${status.label}</td></tr>`;
    }).join('');
    const html = `<h1>Plan de reposición de inventario</h1>
      <p class="doc-muted">Generado el ${SBM.formatDate(SBM.today())} · ${rows.length} productos</p>
      <table><thead><tr><th>Producto</th><th class="num">Venta/día</th><th class="num">Stock</th><th class="num">Punto reposición</th><th class="num">Stock objetivo</th><th class="num">Compra sugerida</th><th class="num">Cobertura</th><th>Estado</th></tr></thead><tbody>${bodyRows}</tbody></table>
      <p class="doc-disclaimer">Estimación basada en ventas diarias constantes y plazos ingresados. Ajusta por estacionalidad, mermas, capacidad de almacenamiento y condiciones reales del proveedor.</p>`;
    SBM.printHtml('STOCKCALC – Plan de reposición', html);
  }

  root.innerHTML = `
    <div class="sbm-panel sbm-mb">
      <div class="sbm-kpi-grid">
        <div class="sbm-kpi"><span>Productos</span><strong id="sumSkus">0</strong></div>
        <div class="sbm-kpi"><span>Reposición prioritaria</span><strong id="sumCritical" class="is-warn">0</strong></div>
        <div class="sbm-kpi"><span>Unidades a comprar</span><strong id="sumUnits" class="is-accent">0</strong></div>
        <div class="sbm-kpi"><span>Valor de compra sugerida</span><strong id="sumBuyValue">S/ 0.00</strong></div>
        <div class="sbm-kpi"><span>Valor del stock actual</span><strong id="sumStockValue">S/ 0.00</strong></div>
      </div>
      <p class="sbm-note sbm-mt" id="stockAlert"></p>
    </div>
    <section class="sbm-panel">
      <div class="sbm-panel-head">
        <div><h2>Productos y niveles de inventario</h2><p>Edita los valores de cada fila; el punto de reposición y la compra sugerida se recalculan al instante.</p></div>
        <div class="sbm-row">
          <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-action="add"><i class="fa-solid fa-plus"></i> Agregar producto</button>
        </div>
      </div>
      <div class="sbm-table-wrap">
        <table class="sbm-table" id="stockTable">
          <thead><tr>
            <th>Producto</th><th>Ventas/día</th><th>Reposición</th><th>Seguridad</th><th>Revisión</th><th>Stock actual</th><th>Costo unit.</th>
            <th class="num">Punto reposición</th><th class="num">Stock objetivo</th><th class="num">Compra sugerida</th><th class="num">Cobertura</th><th>Estado</th><th></th>
          </tr></thead>
          <tbody id="stockBody"></tbody>
        </table>
      </div>
      <p class="sbm-app-footer-note">Reposición, seguridad y revisión se expresan en días. La compra sugerida lleva el stock hasta el objetivo (demanda durante reposición + seguridad + revisión).</p>
      <div class="sbm-row sbm-mt">
        <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="csv"><i class="fa-solid fa-file-csv"></i> Exportar CSV</button>
        <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="print"><i class="fa-solid fa-file-pdf"></i> Imprimir / PDF</button>
        <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="demo"><i class="fa-solid fa-rotate"></i> Cargar ejemplo</button>
        <button type="button" class="sbm-btn sbm-btn-danger sbm-btn-sm" data-action="clear"><i class="fa-solid fa-eraser"></i> Vaciar tabla</button>
      </div>
    </section>`;

  root.addEventListener('input', (event) => {
    const input = event.target.closest('input[data-key]');
    if (!input) return;
    const tr = input.closest('tr');
    const row = rows[Number(tr.dataset.index)];
    if (!row) return;
    const key = input.dataset.key;
    row[key] = key === 'name' ? input.value : SBM.num(input.value, 0);
    if (key === 'lead' && row[key] < 0) row[key] = row[key];
    save();
    updateRow(tr, row);
  });
  root.addEventListener('click', (event) => {
    const del = event.target.closest('[data-delete]');
    if (del) {
      rows.splice(Number(del.dataset.delete), 1);
      if (!rows.length) rows.push(newRow());
      save();
      renderTable();
      return;
    }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    if (action.dataset.action === 'add') {
      rows.push(newRow());
      save();
      renderTable();
      rowFocus(rows.length - 1);
      return;
    }
    if (action.dataset.action === 'csv') { exportCsv(); return; }
    if (action.dataset.action === 'print') { printReport(); return; }
    if (action.dataset.action === 'demo') {
      rows = demoRows();
      save();
      renderTable();
      SBM.toast('Ejemplo cargado.', 'ok');
      return;
    }
    if (action.dataset.action === 'clear') {
      if (!confirm('¿Vaciar todos los productos de la tabla?')) return;
      rows = [newRow()];
      save();
      renderTable();
      SBM.toast('Tabla vaciada.', 'ok');
    }
  });
  function rowFocus(index) {
    const input = root.querySelector(`tr[data-index="${index}"] input[data-key="name"]`);
    if (input) input.focus();
  }
  renderTable();
})();
