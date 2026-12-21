(function () {
  'use strict';
  const root = document.getElementById('toolRoot');
  if (!root || !window.SBM) return;
  const { escape: esc, uid } = SBM;
  const L = window.SBMToolLogic;
  const DRAFT_KEY = 'sbm_construcalc_v2';

  const CALCS = {
    mortero: {
      label: 'Mortero', icon: 'fa-trowel', hint: 'Cemento, arena y agua para tarrajeo o asentado.',
      fields: [
        ['area', 'Área a cubrir (m²)', 'number', '10'],
        ['thickness', 'Espesor (cm)', 'number', '2'],
        ['mix', 'Mezcla', 'select', '1:4', [['1:4', '1:4 · tarrajeo'], ['1:5', '1:5 · asentado'], ['1:6', '1:6 · muros']]],
        ['waste', 'Desperdicio (%)', 'number', '10'],
      ],
      prices: [
        ['priceBag', 'Cemento · S/ por bolsa de 42.5 kg', '28.00'],
        ['priceSand', 'Arena · S/ por m³', '60.00'],
      ],
    },
    concreto: {
      label: 'Concreto', icon: 'fa-cubes', hint: 'Cemento, arena, piedra y agua para vaciados.',
      fields: [
        ['area', 'Área a vaciar (m²)', 'number', '10'],
        ['thickness', 'Espesor (cm)', 'number', '10'],
        ['mix', 'Mezcla', 'select', '1:2:3', [['1:2:3', '1:2:3 · resistente'], ['1:2:4', '1:2:4 · estructural'], ['1:3:4', '1:3:4 · masa']]],
        ['waste', 'Desperdicio (%)', 'number', '10'],
      ],
      prices: [
        ['priceBag', 'Cemento · S/ por bolsa de 42.5 kg', '28.00'],
        ['priceSand', 'Arena · S/ por m³', '60.00'],
        ['priceStone', 'Piedra chancada · S/ por m³', '75.00'],
      ],
    },
    ladrillos: {
      label: 'Ladrillos', icon: 'fa-border-all', hint: 'Unidades y mortero para un muro.',
      fields: [
        ['area', 'Área del muro (m²)', 'number', '12'],
        ['perM2', 'Unidades por m²', 'number', '39', null, 'Muro de soga ≈ 39; de cabeza ≈ 78. Usa el dato del fabricante si lo tienes.'],
        ['waste', 'Desperdicio (%)', 'number', '5'],
        ['mortarPerM2', 'Mortero por m² (m³)', 'number', '0.022'],
      ],
      prices: [
        ['priceUnit', 'Ladrillo · S/ por unidad', '0.80'],
        ['priceMortar', 'Mortero · S/ por m³', '180.00'],
      ],
    },
    pintura: {
      label: 'Pintura', icon: 'fa-paint-roller', hint: 'Litros y galones según manos y rendimiento.',
      fields: [
        ['area', 'Área a pintar (m²)', 'number', '40'],
        ['coats', 'Número de manos', 'number', '2'],
        ['yieldPerLiter', 'Rendimiento (m²/L)', 'number', '8', null, 'Revisa la ficha técnica de la pintura; suele estar entre 6 y 10 m²/L por mano.'],
        ['waste', 'Desperdicio (%)', 'number', '10'],
      ],
      prices: [
        ['priceGallon', 'Pintura · S/ por galón (3.785 L)', '75.00'],
      ],
    },
    piso: {
      label: 'Pisos', icon: 'fa-ruler-combined', hint: 'Cajas de piso o cerámico con desperdicio.',
      fields: [
        ['area', 'Área del piso (m²)', 'number', '20'],
        ['boxCoverage', 'Cobertura por caja (m²)', 'number', '2.5'],
        ['waste', 'Desperdicio (%)', 'number', '10'],
      ],
      prices: [
        ['pricePerBox', 'Piso · S/ por caja', '65.00'],
      ],
    },
    presupuesto: {
      label: 'Presupuesto', icon: 'fa-file-invoice-dollar', hint: 'Partidas, subtotal, IGV y total de obra.',
      budget: true,
    },
  };

  const emptyItem = () => ({ id: uid('item'), description: '', unit: 'und', quantity: '1', unitPrice: '' });
  const defaultState = () => {
    const state = { mode: 'mortero' };
    Object.entries(CALCS).forEach(([key, calc]) => {
      if (calc.budget) {
        state[key] = { applyIgv: true, taxRate: '18', items: [emptyItem()] };
      } else {
        const entry = {};
        calc.fields.forEach(([field, , , def]) => { entry[field] = def; });
        (calc.prices || []).forEach(([field, , def]) => { entry[field] = def; });
        state[key] = entry;
      }
    });
    return state;
  };

  let state = defaultState();
  const saved = SBM.store.get(DRAFT_KEY, null);
  if (saved && typeof saved === 'object') {
    if (CALCS[saved.mode]) state.mode = saved.mode;
    Object.keys(CALCS).forEach((key) => {
      if (!saved[key] || typeof saved[key] !== 'object') return;
      if (CALCS[key].budget) {
        state[key] = {
          applyIgv: saved[key].applyIgv !== false,
          taxRate: saved[key].taxRate ?? '18',
          items: Array.isArray(saved[key].items) && saved[key].items.length
            ? saved[key].items.map((it) => ({ ...emptyItem(), ...it, id: it.id || uid('item') }))
            : [emptyItem()],
        };
      } else {
        state[key] = { ...state[key], ...saved[key] };
      }
    });
  }
  const saveDraft = SBM.debounce(() => SBM.store.set(DRAFT_KEY, state), 250);

  const num = (value, fallback = 0) => SBM.num(value, fallback);

  function calculate() {
    const mode = state.mode;
    const calc = CALCS[mode];
    const data = state[mode];
    try {
      if (mode === 'mortero') {
        const r = L.calculateMortar({ area: num(data.area, NaN), thickness: num(data.thickness, NaN), mix: data.mix, waste: num(data.waste, 0) });
        const cost = r.cementBags * num(data.priceBag) + r.sandM3 * num(data.priceSand);
        return {
          ok: true,
          kpis: [
            ['Volumen de mezcla', `${r.volume} m³`],
            ['Cemento', `${r.cementBags} bolsas`],
            ['Arena', `${r.sandM3} m³`],
            ['Agua estimada', `${r.waterL} L`],
          ],
          detail: [
            ['Volumen húmedo', `${r.volume} m³`],
            ['Volumen seco con desperdicio', `${r.dryVolume} m³`],
            ['Cemento (volumen)', `${r.cementM3} m³`],
            ['Arena (volumen)', `${r.sandM3} m³`],
            ['Agua (referencial)', `${r.waterL} L`],
          ],
          cost: cost > 0 ? cost : null,
          costNote: 'Incluye bolsas de cemento y arena según precios ingresados.',
        };
      }
      if (mode === 'concreto') {
        const r = L.calculateConcrete({ area: num(data.area, NaN), thickness: num(data.thickness, NaN), mix: data.mix, waste: num(data.waste, 0) });
        const cost = r.cementBags * num(data.priceBag) + r.sandM3 * num(data.priceSand) + r.stoneM3 * num(data.priceStone);
        return {
          ok: true,
          kpis: [
            ['Volumen de concreto', `${r.volume} m³`],
            ['Cemento', `${r.cementBags} bolsas`],
            ['Arena', `${r.sandM3} m³`],
            ['Piedra chancada', `${r.stoneM3} m³`],
          ],
          detail: [
            ['Volumen húmedo', `${r.volume} m³`],
            ['Volumen seco con desperdicio', `${r.dryVolume} m³`],
            ['Cemento (volumen)', `${r.cementM3} m³`],
            ['Agua (referencial)', `${r.waterL} L`],
          ],
          cost: cost > 0 ? cost : null,
          costNote: 'Incluye cemento, arena y piedra según precios ingresados.',
        };
      }
      if (mode === 'ladrillos') {
        const r = L.calculateBricks({ area: num(data.area, NaN), perM2: num(data.perM2, NaN), waste: num(data.waste, 5), mortarPerM2: num(data.mortarPerM2, 0) });
        const cost = r.units * num(data.priceUnit) + r.mortarM3 * num(data.priceMortar);
        return {
          ok: true,
          kpis: [
            ['Ladrillos', `${r.units} und`],
            ['Mortero estimado', `${r.mortarM3} m³`],
            ['Área del muro', `${r.area} m²`],
            ['Unidades por m²', `${r.perM2}`],
          ],
          detail: [
            ['Unidades con desperdicio', `${r.units} ladrillos`],
            ['Mortero con desperdicio', `${r.mortarM3} m³`],
            ['Nota', 'No incluye refuerzos, columnas ni vigas.'],
          ],
          cost: cost > 0 ? cost : null,
          costNote: 'Incluye ladrillos y mortero según precios ingresados.',
        };
      }
      if (mode === 'pintura') {
        const r = L.calculatePaint({ area: num(data.area, NaN), coats: num(data.coats, NaN), yieldPerLiter: num(data.yieldPerLiter, NaN), waste: num(data.waste, 10) });
        const cost = r.gallons * num(data.priceGallon);
        return {
          ok: true,
          kpis: [
            ['Pintura necesaria', `${r.liters} L`],
            ['Galones (3.785 L)', `${r.gallons}`],
            ['Baldes de 19 L', `${r.buckets19L}`],
            ['Manos', `${data.coats}`],
          ],
          detail: [
            ['Litros con desperdicio', `${r.liters} L`],
            ['Equivalente en galones', `${r.gallons} gal`],
            ['Baldes de 19 L a comprar', `${r.buckets19L}`],
            ['Rendimiento usado', `${data.yieldPerLiter} m²/L por mano`],
          ],
          cost: cost > 0 ? cost : null,
          costNote: 'Incluye pintura según galones y precio ingresado. No incluye imprimante ni herramientas.',
        };
      }
      if (mode === 'piso') {
        const r = L.calculateFlooring({ area: num(data.area, NaN), boxCoverage: num(data.boxCoverage, NaN), waste: num(data.waste, 10), pricePerBox: num(data.pricePerBox) });
        return {
          ok: true,
          kpis: [
            ['Cajas a comprar', `${r.boxes} cajas`],
            ['Cobertura comprada', `${r.coverage} m²`],
            ['Costo de piso', r.cost > 0 ? SBM.money(r.cost) : 'Sin precio'],
            ['Precio por caja', num(data.pricePerBox) > 0 ? SBM.money(num(data.pricePerBox)) : '—'],
          ],
          detail: [
            ['Cajas con desperdicio', `${r.boxes} cajas`],
            ['Área cubierta por las cajas', `${r.coverage} m²`],
            ['Costo de material', r.cost > 0 ? SBM.money(r.cost) : 'Ingresa el precio por caja para estimarlo.'],
          ],
          cost: r.cost > 0 ? r.cost : null,
          costNote: 'Incluye cajas de piso según precio ingresado. No incluye pegamento, fragua ni zócalos.',
        };
      }
      const items = data.items.map((it) => ({
        description: it.description, unit: it.unit, quantity: it.quantity, unitPrice: it.unitPrice,
      }));
      const taxRate = data.taxRate === '' ? 18 : num(data.taxRate, NaN);
      const r = L.calculateBudget({ items, applyIgv: data.applyIgv !== false, taxRate });
      return {
        ok: true,
        budget: r,
        kpis: [
          ['Subtotal', SBM.money(r.subtotal)],
          ['IGV (18%)', SBM.money(r.igv)],
          ['Total', SBM.money(r.total)],
          ['Partidas', `${r.rows.filter((x) => x.amount > 0 || x.description !== 'Partida sin descripción').length}`],
        ],
        detail: [],
        cost: null,
      };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }

  function fieldHtml([key, label, type, def, options, hint], value) {
    if (type === 'select') {
      return `<label class="sbm-field">${esc(label)}<select class="sbm-select" data-calc="${state.mode}" data-key="${key}">
        ${options.map(([val, text]) => `<option value="${esc(val)}"${String(value) === String(val) ? ' selected' : ''}>${esc(text)}</option>`).join('')}
      </select>${hint ? `<small>${esc(hint)}</small>` : ''}</label>`;
    }
    return `<label class="sbm-field">${esc(label)}<input class="sbm-input" type="number" inputmode="decimal" min="0" step="any" data-calc="${state.mode}" data-key="${key}" value="${esc(value)}">${hint ? `<small>${esc(hint)}</small>` : ''}</label>`;
  }

  function renderFields() {
    const calc = CALCS[state.mode];
    const wrap = root.querySelector('#calcFields');
    if (!wrap) return;
    if (calc.budget) {
      const data = state.presupuesto;
      wrap.innerHTML = `
        <div class="sbm-table-wrap">
          <table class="sbm-table">
            <thead><tr><th>Partida / descripción</th><th style="width:90px">Unidad</th><th class="num" style="width:110px">Cantidad</th><th class="num" style="width:130px">P. unitario (S/)</th><th class="num" style="width:110px">Importe</th><th style="width:44px"></th></tr></thead>
            <tbody id="budgetRows"></tbody>
          </table>
        </div>
        <div class="sbm-row sbm-mt">
          <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="add-item"><i class="fa-solid fa-plus"></i> Agregar partida</button>
          <span class="sbm-spacer"></span>
          <label class="sbm-check"><input type="checkbox" data-calc="presupuesto" data-key="applyIgv"${data.applyIgv !== false ? ' checked' : ''}> Aplicar IGV</label>
          <label class="sbm-field" style="max-width:120px">IGV (%)<input class="sbm-input" type="number" min="0" max="100" step="0.01" data-calc="presupuesto" data-key="taxRate" value="${esc(data.taxRate)}"></label>
        </div>
        <p class="sbm-app-footer-note">Describe cada partida (materiales, mano de obra, fletes). El presupuesto es referencial y no incluye impuestos no indicados.</p>`;
      renderBudgetRows();
    } else {
      const data = state[state.mode];
      const fields = calc.fields.map((f) => fieldHtml(f, data[f[0]])).join('');
      const prices = (calc.prices || []).map((f) => fieldHtml([f[0], f[1], 'number', f[2]], data[f[0]])).join('');
      wrap.innerHTML = `<div class="sbm-form-grid">${fields}</div>
        <div class="sbm-divider-label">Precios referenciales (opcional)</div>
        <div class="sbm-form-grid">${prices}</div>
        <p class="sbm-app-footer-note">Deja los precios en blanco o en cero si solo necesitas cantidades. Los precios son referenciales y quedan solo en tu navegador.</p>`;
    }
  }

  function renderBudgetRows() {
    const tbody = root.querySelector('#budgetRows');
    if (!tbody) return;
    const calc = calculate();
    const amounts = calc.ok && calc.budget ? calc.budget.rows : [];
    tbody.innerHTML = state.presupuesto.items.map((item, index) => {
      const amount = amounts[index] ? amounts[index].amount : 0;
      return `<tr>
        <td><input type="text" data-item-index="${index}" data-item-key="description" value="${esc(item.description)}" placeholder="Ej: Cemento Portland tipo I" aria-label="Descripción de partida ${index + 1}"></td>
        <td><input type="text" data-item-index="${index}" data-item-key="unit" value="${esc(item.unit)}" placeholder="und" aria-label="Unidad de partida ${index + 1}"></td>
        <td><input type="number" inputmode="decimal" min="0" step="any" data-item-index="${index}" data-item-key="quantity" value="${esc(item.quantity)}" aria-label="Cantidad de partida ${index + 1}"></td>
        <td><input type="number" inputmode="decimal" min="0" step="any" data-item-index="${index}" data-item-key="unitPrice" value="${esc(item.unitPrice)}" aria-label="Precio unitario de partida ${index + 1}"></td>
        <td class="num">${SBM.money(amount)}</td>
        <td><button type="button" class="sbm-mini-btn sbm-danger" data-remove-item="${index}" aria-label="Eliminar partida ${index + 1}" title="Eliminar"><i class="fa-solid fa-trash"></i></button></td>
      </tr>`;
    }).join('');
  }

  function renderResult() {
    const calc = CALCS[state.mode];
    const box = root.querySelector('#calcResult');
    const label = root.querySelector('#calcLabel');
    if (label) label.textContent = calc.label;
    if (!box) return;
    const result = calculate();
    const printBtn = root.querySelector('[data-action="print"]');
    const csvBtn = root.querySelector('[data-action="csv"]');
    if (printBtn) printBtn.disabled = !result.ok;
    if (csvBtn) csvBtn.disabled = !result.ok;
    if (!result.ok) {
      box.innerHTML = `<div class="sbm-empty"><i class="fa-solid fa-calculator"></i><p>${esc(result.error)}</p></div>`;
      return;
    }
    let html = `<div class="sbm-kpi-grid sbm-mb">${result.kpis.map(([name, value]) => `<div class="sbm-kpi"><span>${esc(name)}</span><strong class="is-accent">${esc(value)}</strong></div>`).join('')}</div>`;
    if (result.budget) {
      html += `<div class="sbm-table-wrap"><table class="sbm-table">
        <thead><tr><th>Partida</th><th>Und</th><th class="num">Cant.</th><th class="num">P. unit.</th><th class="num">Importe</th></tr></thead>
        <tbody>${result.budget.rows.filter((r) => r.description !== 'Partida sin descripción' || r.amount > 0).map((r) => `<tr>
          <td>${esc(r.description)}</td><td>${esc(r.unit)}</td><td class="num">${SBM.number(r.quantity, 2)}</td><td class="num">${SBM.money(r.unitPrice)}</td><td class="num">${SBM.money(r.amount)}</td>
        </tr>`).join('') || '<tr><td colspan="5" class="sbm-empty">Agrega partidas para ver el detalle.</td></tr>'}
        <tr><td colspan="4" class="num">Subtotal</td><td class="num">${SBM.money(result.budget.subtotal)}</td></tr>
        <tr><td colspan="4" class="num">IGV (${esc(result.budget.applyIgv ? result.budget.taxRate : 0)}%)</td><td class="num">${SBM.money(result.budget.igv)}</td></tr>
        <tr class="is-total"><td colspan="4" class="num">Total</td><td class="num">${SBM.money(result.budget.total)}</td></tr>
        </tbody></table></div>`;
    } else {
      if (result.detail && result.detail.length) {
        html += `<div class="sbm-divider-label">Desglose</div><div class="sbm-table-wrap"><table class="sbm-table"><tbody>
          ${result.detail.map(([name, value]) => `<tr><td>${esc(name)}</td><td class="num">${esc(value)}</td></tr>`).join('')}
        </tbody></table></div>`;
      }
      if (result.cost !== null) {
        html += `<div class="sbm-note sbm-mt"><strong>Costo estimado de materiales: ${SBM.money(result.cost)}</strong><br>${esc(result.costNote)}</div>`;
      } else {
        html += `<div class="sbm-note sbm-mt">Ingresa precios referenciales para estimar el costo de materiales.</div>`;
      }
    }
    html += '<p class="sbm-app-footer-note">Estimación orientativa. Confirma medidas, desperdicios y rendimientos con la ficha del fabricante o un profesional antes de comprar o ejecutar.</p>';
    box.innerHTML = html;
  }

  function resultForExport() {
    const result = calculate();
    if (!result.ok) { SBM.toast(result.error, 'error'); return null; }
    const calc = CALCS[state.mode];
    const data = state[state.mode];
    const inputs = [];
    if (calc.budget) {
      inputs.push(['IGV', data.applyIgv !== false ? `${data.taxRate || 18}%` : 'No aplicado']);
    } else {
      calc.fields.forEach(([key, label]) => { inputs.push([label, data[key]]); });
      (calc.prices || []).forEach(([key, label]) => { if (Number(data[key]) > 0) inputs.push([label, SBM.money(num(data[key]))]); });
    }
    return { result, calc, inputs };
  }

  function printSummary() {
    const exported = resultForExport();
    if (!exported) return;
    const { result, calc, inputs } = exported;
    let inner = `<h1>Resumen de cálculo · ${esc(calc.label)}</h1><p class="doc-muted">Generado con CONSTRUCALC · SBM TECH · ${esc(SBM.formatDate(SBM.today()))}</p>`;
    inner += `<h2>Datos ingresados</h2><table><tbody>${inputs.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`;
    inner += `<h2>Resultados</h2><table><tbody>${result.kpis.map(([k, v]) => `<tr><th>${esc(k)}</th><td><strong>${esc(v)}</strong></td></tr>`).join('')}</tbody></table>`;
    if (result.budget) {
      inner += `<h2>Detalle de partidas</h2><table><thead><tr><th>Partida</th><th>Und</th><th class="num">Cant.</th><th class="num">P. unit.</th><th class="num">Importe</th></tr></thead><tbody>
        ${result.budget.rows.filter((r) => r.description !== 'Partida sin descripción' || r.amount > 0).map((r) => `<tr><td>${esc(r.description)}</td><td>${esc(r.unit)}</td><td class="num">${SBM.number(r.quantity, 2)}</td><td class="num">${SBM.money(r.unitPrice)}</td><td class="num">${SBM.money(r.amount)}</td></tr>`).join('')}
        <tr><td colspan="4" class="num">Subtotal</td><td class="num">${SBM.money(result.budget.subtotal)}</td></tr>
        <tr><td colspan="4" class="num">IGV</td><td class="num">${SBM.money(result.budget.igv)}</td></tr>
        <tr><td colspan="4" class="num"><strong>Total</strong></td><td class="num"><strong>${SBM.money(result.budget.total)}</strong></td></tr>
      </tbody></table>`;
    } else {
      if (result.detail && result.detail.length) {
        inner += `<h2>Desglose</h2><table><tbody>${result.detail.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`;
      }
      if (result.cost !== null) inner += `<h2>Costo estimado de materiales</h2><p><strong>${SBM.money(result.cost)}</strong> — ${esc(result.costNote)}</p>`;
    }
    inner += `<p class="doc-disclaimer">Estimación orientativa generada localmente. Verifica medidas, desperdicios, especificaciones del fabricante y precios vigentes antes de comprar o ejecutar la obra. No constituye cotización formal ni comprobante tributario.</p>`;
    SBM.printHtml(`CONSTRUCALC · ${calc.label}`, inner);
  }

  function csvCell(value) {
    const text = String(value == null ? '' : value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }
  function downloadCsv() {
    const exported = resultForExport();
    if (!exported) return;
    const { result, calc, inputs } = exported;
    const lines = [['CONSTRUCALC', calc.label], ['Fecha', SBM.today()], [], ['Dato', 'Valor']];
    inputs.forEach(([k, v]) => lines.push([k, v]));
    lines.push([], ['Indicador', 'Valor']);
    result.kpis.forEach(([k, v]) => lines.push([k, v]));
    if (result.budget) {
      lines.push([], ['Partida', 'Unidad', 'Cantidad', 'Precio unitario', 'Importe']);
      result.budget.rows.filter((r) => r.description !== 'Partida sin descripción' || r.amount > 0).forEach((r) => {
        lines.push([r.description, r.unit, r.quantity, r.unitPrice.toFixed(2), r.amount.toFixed(2)]);
      });
      lines.push(['Subtotal', '', '', '', result.budget.subtotal.toFixed(2)]);
      lines.push(['IGV', '', '', '', result.budget.igv.toFixed(2)]);
      lines.push(['Total', '', '', '', result.budget.total.toFixed(2)]);
    } else if (result.cost !== null) {
      lines.push(['Costo estimado de materiales', result.cost.toFixed(2)]);
    }
    const csv = `\uFEFF${lines.map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
    SBM.download(`construcalc-${state.mode}.csv`, csv, 'text/csv;charset=utf-8');
    SBM.toast('Resumen descargado en CSV.', 'ok');
  }

  function renderShell() {
    root.innerHTML = `
      <div class="sbm-stack">
        <section class="sbm-panel">
          <div class="sbm-panel-head"><div><h2><span class="sbm-step">1</span> Elige la calculadora</h2><p>Cada partida tiene sus propios campos y supuestos.</p></div></div>
          <div class="sbm-cards" role="group" aria-label="Calculadoras de construcción">
            ${Object.entries(CALCS).map(([id, c]) => `<button type="button" class="sbm-card-option${state.mode === id ? ' is-active' : ''}" data-calc-mode="${id}" aria-pressed="${state.mode === id ? 'true' : 'false'}">
              <i class="fa-solid ${c.icon}" aria-hidden="true"></i><strong>${esc(c.label)}</strong><small>${esc(c.hint)}</small>
            </button>`).join('')}
          </div>
        </section>
        <div class="sbm-layout sbm-layout-wide">
          <section class="sbm-panel">
            <div class="sbm-panel-head"><div><h2><span class="sbm-step">2</span> Datos de la partida</h2><p id="calcHint"></p></div></div>
            <div id="calcFields"></div>
          </section>
          <aside class="sbm-sticky">
            <section class="sbm-panel">
              <div class="sbm-panel-head">
                <div><h2><span class="sbm-step">3</span> Resultado · <span id="calcLabel"></span></h2><p>Se actualiza mientras cambias los datos.</p></div>
              </div>
              <div id="calcResult" aria-live="polite"></div>
              <hr class="sbm-divider">
              <div class="sbm-row">
                <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-action="print"><i class="fa-solid fa-file-pdf"></i> Imprimir / PDF</button>
                <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="csv"><i class="fa-solid fa-file-csv"></i> CSV</button>
                <span class="sbm-spacer"></span>
                <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="reset"><i class="fa-solid fa-eraser"></i> Reiniciar</button>
              </div>
            </section>
          </aside>
        </div>
      </div>`;
    updateModeUI();
  }

  function updateModeUI() {
    root.querySelectorAll('[data-calc-mode]').forEach((btn) => {
      const active = btn.dataset.calcMode === state.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const hint = root.querySelector('#calcHint');
    if (hint) hint.textContent = CALCS[state.mode].hint;
    renderFields();
    renderResult();
  }

  function updateBudgetAmounts(result) {
    const tbody = root.querySelector('#budgetRows');
    if (!tbody) return;
    const rows = tbody.querySelectorAll('tr');
    rows.forEach((tr, index) => {
      const cell = tr.children[4];
      if (cell && result.budget.rows[index]) cell.textContent = SBM.money(result.budget.rows[index].amount);
    });
  }

  function refresh() {
    saveDraft();
    renderResult();
    const calc = calculate();
    if (state.mode === 'presupuesto' && calc.ok) updateBudgetAmounts(calc);
  }

  root.addEventListener('click', (event) => {
    const modeBtn = event.target.closest('[data-calc-mode]');
    if (modeBtn) {
      state.mode = modeBtn.dataset.calcMode;
      saveDraft();
      updateModeUI();
      return;
    }
    const add = event.target.closest('[data-action="add-item"]');
    if (add) {
      if (state.presupuesto.items.length >= 40) { SBM.toast('Puedes agregar hasta 40 partidas.', 'error'); return; }
      state.presupuesto.items.push(emptyItem());
      saveDraft();
      renderBudgetRows();
      renderResult();
      return;
    }
    const remove = event.target.closest('[data-remove-item]');
    if (remove) {
      const index = Number(remove.dataset.removeItem);
      state.presupuesto.items.splice(index, 1);
      if (!state.presupuesto.items.length) state.presupuesto.items.push(emptyItem());
      saveDraft();
      renderBudgetRows();
      renderResult();
      return;
    }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    if (action.dataset.action === 'print') printSummary();
    if (action.dataset.action === 'csv') downloadCsv();
    if (action.dataset.action === 'reset') {
      if (!confirm('¿Reiniciar los datos de todas las calculadoras?')) return;
      state = defaultState();
      SBM.store.remove(DRAFT_KEY);
      renderShell();
      SBM.toast('Calculadoras reiniciadas.', 'ok');
    }
  });

  root.addEventListener('input', (event) => {
    const t = event.target;
    if (t.dataset && t.dataset.calc) {
      const scope = t.dataset.calc;
      if (t.type === 'checkbox') state[scope][t.dataset.key] = t.checked;
      else state[scope][t.dataset.key] = t.value;
      refresh();
      return;
    }
    if (t.dataset && t.dataset.itemIndex !== undefined) {
      const item = state.presupuesto.items[Number(t.dataset.itemIndex)];
      if (!item) return;
      item[t.dataset.itemKey] = t.value;
      refresh();
    }
  });
  root.addEventListener('change', (event) => {
    const t = event.target;
    if (t.dataset && t.dataset.calc && t.tagName === 'SELECT') {
      state[t.dataset.calc][t.dataset.key] = t.value;
      refresh();
    }
  });

  renderShell();
})();
