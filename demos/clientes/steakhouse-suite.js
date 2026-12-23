/* =========================================================
   THE STEAKHOUSE · Suite interactiva de 3 niveles
   1) Landing + Carta QR
   2) Personalizado Intermedio (Pedido a WhatsApp + Editor de carta)
   3) Sistema Completo (Mesas, Parrilla/Cocina y Caja)
   ========================================================= */
(function () {
  'use strict';

  const WHATSAPP_NUMBER = '51916096796';
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function parsePrice(text) {
    const match = String(text || '').replace(',', '.').match(/(\d+(?:\.\d+)?)/);
    return match ? Number(match[1]) : 0;
  }

  function formatSoles(amount) {
    return `S/ ${Number(amount || 0).toFixed(2)}`;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  // Extraer platos reales directamente desde #carta
  const menuItems = $$('#carta .menu-item').map((node, index) => {
    const titleEl = $('h3', node);
    const badgeEl = $('small', titleEl);
    const rawTitle = titleEl ? titleEl.textContent : `Plato ${index + 1}`;
    const name = badgeEl ? rawTitle.replace(badgeEl.textContent, '').trim() : rawTitle.trim();
    const priceEl = $('.menu-price', node);
    const price = parsePrice(priceEl ? priceEl.textContent : '0');
    return {
      id: `item-${index}`,
      name,
      category: node.dataset.menuCat || 'otros',
      price,
      soldOut: false,
      node,
      priceEl,
      titleEl,
    };
  });

  if (!menuItems.length) return;

  const state = {
    mode: 'landing', // 'landing' | 'intermedio' | 'sistema'
    editorOn: false,
    cart: new Map(), // id -> qty
    activeTab: 'mesas',
    selectedTableId: 'M1',
    shiftSales: 486,
    closedCount: 3,
    tables: [
      { id: 'M1', label: 'Mesa 1 · Salón', items: [], sent: false },
      { id: 'M2', label: 'Mesa 2 · Terraza', items: [{ name: 'Steakhouse para Dos', price: 189, qty: 1 }, { name: 'Mojito Clásico', price: 24, qty: 2 }], sent: true, status: 'En parrilla' },
      { id: 'M3', label: 'Mesa 3 · Salón', items: [], sent: false },
      { id: 'M4', label: 'Mesa 4 · Barra', items: [{ name: 'Picaña', price: 67, qty: 2 }], sent: true, status: 'Pendiente' },
      { id: 'M5', label: 'Mesa 5 · Familia', items: [{ name: 'Cuatro Carnes', price: 369, qty: 1 }], sent: true, status: 'Listo' },
      { id: 'M6', label: 'Mesa 6 · Jardín', items: [], sent: false },
      { id: 'M7', label: 'Mesa 7 · VIP', items: [], sent: false },
      { id: 'DEL', label: 'Delivery · WhatsApp', items: [], sent: false },
    ],
  };

  // ---------- 1. Buscador rápido en #carta ----------
  const searchInput = $('#shMenuSearch');
  const activeCat = () => $('.menu-tab.is-active')?.dataset.menuTab || 'todo';

  function applyMenuFilter() {
    const q = (searchInput?.value || '').trim().toLowerCase();
    const cat = activeCat();
    menuItems.forEach((item) => {
      const catOk = cat === 'todo' || item.category === cat;
      const textOk = !q || item.node.textContent.toLowerCase().includes(q);
      item.node.hidden = !(catOk && textOk);
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', applyMenuFilter);
    $$('.menu-tab').forEach((tab) => {
      tab.addEventListener('click', () => window.setTimeout(applyMenuFilter, 0));
    });
  }

  // ---------- 2. Controles por plato (Agregar + Editor rápido) ----------
  menuItems.forEach((item) => {
    const wrap = el('div', 'sh-item-actions');
    wrap.hidden = true;

    const addBtn = el('button', 'sh-add-btn', '+ Agregar');
    addBtn.type = 'button';
    addBtn.addEventListener('click', () => {
      if (item.soldOut) return;
      state.cart.set(item.id, (state.cart.get(item.id) || 0) + 1);
      renderCart();
    });

    const editWrap = el('div', 'sh-edit-inline');
    editWrap.hidden = true;

    const priceInput = el('input', 'sh-edit-price-input');
    priceInput.type = 'number';
    priceInput.min = '1';
    priceInput.step = '1';
    priceInput.value = String(item.price);
    priceInput.setAttribute('aria-label', `Precio de ${item.name}`);
    priceInput.addEventListener('input', () => {
      const val = Number(priceInput.value);
      if (val > 0) {
        item.price = val;
        if (item.priceEl) item.priceEl.textContent = `S/ ${val}`;
        renderCart();
      }
    });

    const stockBtn = el('button', 'sh-stock-btn', 'Marcar agotado');
    stockBtn.type = 'button';
    stockBtn.addEventListener('click', () => {
      item.soldOut = !item.soldOut;
      item.node.classList.toggle('is-soldout', item.soldOut);
      addBtn.disabled = item.soldOut;
      stockBtn.textContent = item.soldOut ? 'Disponible' : 'Marcar agotado';
      let badge = $('.sh-soldout-badge', item.titleEl);
      if (item.soldOut && !badge && item.titleEl) {
        badge = el('span', 'sh-soldout-badge', 'Agotado');
        item.titleEl.appendChild(badge);
      } else if (!item.soldOut && badge) {
        badge.remove();
      }
    });

    editWrap.append(priceInput, stockBtn);
    wrap.append(addBtn, editWrap);
    const infoBox = item.node.firstElementChild;
    if (infoBox) infoBox.appendChild(wrap);

    item.wrap = wrap;
    item.editWrap = editWrap;
  });

  // ---------- 3. Carrito flotante (Modo Intermedio) ----------
  const cartBar = $('#shCartBar');
  const cartSummaryTitle = $('#shCartTitle');
  const cartSummaryDetail = $('#shCartDetail');
  const cartChannel = $('#shCartChannel');
  const cartSendBtn = $('#shCartSend');
  const cartClearBtn = $('#shCartClear');

  function renderCart() {
    if (!cartBar) return;
    let total = 0;
    let count = 0;
    const lines = [];
    state.cart.forEach((qty, id) => {
      const item = menuItems.find((m) => m.id === id);
      if (!item || qty <= 0) return;
      count += qty;
      const sub = item.price * qty;
      total += sub;
      lines.push(`${qty}x ${item.name} (${formatSoles(sub)})`);
    });

    cartBar.hidden = state.mode !== 'intermedio' || count === 0;
    if (cartSummaryTitle) cartSummaryTitle.textContent = `Tu pedido · ${count} ${count === 1 ? 'ítem' : 'ítems'} · ${formatSoles(total)}`;
    if (cartSummaryDetail) cartSummaryDetail.textContent = lines.slice(0, 3).join(' · ') + (lines.length > 3 ? ` (+${lines.length - 3} más)` : '');
  }

  if (cartSendBtn) {
    cartSendBtn.addEventListener('click', () => {
      const lines = [];
      let total = 0;
      state.cart.forEach((qty, id) => {
        const item = menuItems.find((m) => m.id === id);
        if (!item || qty <= 0) return;
        const sub = item.price * qty;
        total += sub;
        lines.push(`• ${qty}x ${item.name} — ${formatSoles(sub)}`);
      });
      if (!lines.length) return;
      const channel = cartChannel ? cartChannel.value : 'Mesa en salón';
      const msg = `Hola THE STEAKHOUSE, envío mi pedido (${channel}):\n\n${lines.join('\n')}\n\nTotal estimado: ${formatSoles(total)}`;
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    });
  }

  if (cartClearBtn) {
    cartClearBtn.addEventListener('click', () => {
      state.cart.clear();
      renderCart();
    });
  }

  // ---------- 4. Editor rápido toggle ----------
  const editorBtn = $('#shEditorToggle');
  if (editorBtn) {
    editorBtn.addEventListener('click', () => {
      state.editorOn = !state.editorOn;
      editorBtn.classList.toggle('is-on', state.editorOn);
      editorBtn.textContent = state.editorOn ? 'Editando carta (activo)' : 'Simular edición de carta';
      menuItems.forEach((item) => {
        if (item.editWrap) item.editWrap.hidden = !state.editorOn;
      });
    });
  }

  // ---------- 5. Cambio de modo (1: Landing, 2: Intermedio, 3: Sistema) ----------
  const sysDialog = $('#shSystemDialog');

  function setMode(mode) {
    state.mode = mode;
    $$('[data-sh-mode]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.shMode === mode);
    });
    $$('.sh-tier-card').forEach((card) => {
      card.classList.toggle('is-selected', card.dataset.tier === mode);
    });

    const showIntermediate = mode === 'intermedio';
    menuItems.forEach((item) => {
      if (item.wrap) item.wrap.hidden = !showIntermediate;
      if (item.editWrap) item.editWrap.hidden = !(showIntermediate && state.editorOn);
    });
    if (editorBtn) editorBtn.hidden = !showIntermediate;
    renderCart();

    if (mode === 'intermedio') {
      const carta = $('#carta');
      if (carta && !sysDialog?.open) carta.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (mode === 'sistema' && sysDialog) {
      renderSystem();
      if (!sysDialog.open) sysDialog.showModal();
    }
  }

  $$('[data-sh-mode]').forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.shMode));
  });

  // ---------- 6. Panel del Sistema Completo (Mesas, Cocina, Caja) ----------
  const sysBody = $('#shSysBody');
  const sysClose = $('#shSysClose');

  if (sysClose && sysDialog) {
    sysClose.addEventListener('click', () => sysDialog.close());
    sysDialog.addEventListener('click', (e) => {
      if (e.target === sysDialog) sysDialog.close();
    });
  }

  $$('[data-sys-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.activeTab = tab.dataset.sysTab;
      $$('[data-sys-tab]').forEach((t) => t.classList.toggle('is-active', t === tab));
      renderSystem();
    });
  });

  const quickCatalog = menuItems.slice(0, 12);

  function tableTotal(table) {
    return table.items.reduce((sum, it) => sum + it.price * it.qty, 0);
  }

  function renderSystem() {
    if (!sysBody) return;
    sysBody.replaceChildren();

    // KPIs superiores
    const busyCount = state.tables.filter((t) => t.items.length > 0).length;
    const openTotal = state.tables.reduce((s, t) => s + tableTotal(t), 0);
    const kpis = el('div', 'sh-sys-kpis');
    [
      ['Mesas / pedidos activos', `${busyCount} de ${state.tables.length}`],
      ['Consumo abierto', formatSoles(openTotal)],
      ['Cuentas cobradas hoy', String(state.closedCount)],
      ['Venta del turno', formatSoles(state.shiftSales)],
    ].forEach(([label, val]) => {
      const box = el('div', 'sh-kpi');
      box.append(el('small', '', label), el('strong', '', val));
      kpis.appendChild(box);
    });
    sysBody.appendChild(kpis);

    if (state.activeTab === 'mesas') {
      const grid = el('div', 'sh-tables-grid');
      state.tables.forEach((t) => {
        const card = el('button', `sh-table-card${t.items.length ? ' is-busy' : ''}${t.id === state.selectedTableId ? ' is-selected' : ''}`);
        card.type = 'button';
        const status = el('span', `sh-table-status ${t.items.length ? 'is-busy' : 'is-free'}`, t.items.length ? (t.status || 'Ocupada') : 'Libre');
        const name = el('strong', '', t.label);
        const total = el('small', '', t.items.length ? `${t.items.reduce((a, b) => a + b.qty, 0)} ítems · ${formatSoles(tableTotal(t))}` : 'Sin consumo');
        card.append(status, name, total);
        card.addEventListener('click', () => {
          state.selectedTableId = t.id;
          renderSystem();
        });
        grid.appendChild(card);
      });
      sysBody.appendChild(grid);

      const selected = state.tables.find((t) => t.id === state.selectedTableId) || state.tables[0];
      const split = el('div', 'sh-pos-split');

      // Izquierda: agregar platos de la carta real
      const left = el('div', 'sh-pos-panel');
      left.appendChild(el('h4', '', `Agregar a ${selected.label}`));
      const qGrid = el('div', 'sh-quick-items');
      quickCatalog.forEach((dish) => {
        const btn = el('button', 'sh-quick-item');
        btn.type = 'button';
        btn.append(el('span', '', dish.name), el('strong', '', `S/ ${dish.price}`));
        btn.addEventListener('click', () => {
          const existing = selected.items.find((i) => i.name === dish.name);
          if (existing) existing.qty += 1;
          else selected.items.push({ name: dish.name, price: dish.price, qty: 1 });
          if (!selected.status) selected.status = 'Pendiente';
          renderSystem();
        });
        qGrid.appendChild(btn);
      });
      left.appendChild(qGrid);

      // Derecha: comanda actual + enviar a parrilla / cobrar
      const right = el('div', 'sh-pos-panel');
      right.appendChild(el('h4', '', `Comanda · ${selected.label}`));
      const lines = el('div', 'sh-order-lines');
      if (!selected.items.length) {
        lines.appendChild(el('p', '', 'Mesa libre. Selecciona platos de la izquierda para iniciar una comanda.'));
      } else {
        selected.items.forEach((it, idx) => {
          const row = el('div', 'sh-order-line');
          row.append(el('span', '', `${it.qty}x ${it.name}`), el('strong', '', formatSoles(it.price * it.qty)));
          const del = el('button', 'sh-stock-btn', '×');
          del.type = 'button';
          del.setAttribute('aria-label', `Quitar ${it.name}`);
          del.addEventListener('click', () => {
            selected.items.splice(idx, 1);
            if (!selected.items.length) { selected.sent = false; selected.status = ''; }
            renderSystem();
          });
          row.appendChild(del);
          lines.appendChild(row);
        });
      }
      right.appendChild(lines);

      if (selected.items.length) {
        right.appendChild(el('p', '', `Total mesa: ${formatSoles(tableTotal(selected))}`));
        const actions = el('div', 'sh-item-actions');
        const sendKitchen = el('button', 'sh-btn-primary', selected.sent ? 'Actualizar en cocina' : 'Enviar a parrilla / cocina');
        sendKitchen.type = 'button';
        sendKitchen.addEventListener('click', () => {
          selected.sent = true;
          if (!selected.status || selected.status === 'Listo') selected.status = 'Pendiente';
          state.activeTab = 'cocina';
          $$('[data-sys-tab]').forEach((t) => t.classList.toggle('is-active', t.dataset.sysTab === 'cocina'));
          renderSystem();
        });
        const goPay = el('button', 'sh-btn-secondary', 'Ir a cobrar');
        goPay.type = 'button';
        goPay.addEventListener('click', () => {
          state.activeTab = 'caja';
          $$('[data-sys-tab]').forEach((t) => t.classList.toggle('is-active', t.dataset.sysTab === 'caja'));
          renderSystem();
        });
        actions.append(sendKitchen, goPay);
        right.appendChild(actions);
      }

      split.append(left, right);
      sysBody.appendChild(split);
    } else if (state.activeTab === 'cocina') {
      const tickets = state.tables.filter((t) => t.items.length > 0 && t.sent);
      if (!tickets.length) {
        sysBody.appendChild(el('p', '', 'No hay comandas pendientes en parrilla o barra.'));
        return;
      }
      const grid = el('div', 'sh-kitchen-grid');
      tickets.forEach((t) => {
        const card = el('div', 'sh-ticket');
        card.append(
          el('span', 'sh-table-status is-busy', t.status || 'Pendiente'),
          el('strong', '', t.label)
        );
        const list = el('div', 'sh-order-lines');
        t.items.forEach((it) => {
          list.appendChild(el('div', 'sh-order-line', `${it.qty}x ${it.name}`));
        });
        card.appendChild(list);

        const nextLabel = t.status === 'Pendiente' ? 'Pasar a parrilla' : t.status === 'En parrilla' ? 'Marcar listo' : 'Pedido listo';
        const btn = el('button', 'sh-btn-primary', nextLabel);
        btn.type = 'button';
        btn.disabled = t.status === 'Listo';
        btn.addEventListener('click', () => {
          t.status = t.status === 'Pendiente' ? 'En parrilla' : 'Listo';
          renderSystem();
        });
        card.appendChild(btn);
        grid.appendChild(card);
      });
      sysBody.appendChild(grid);
    } else if (state.activeTab === 'caja') {
      const active = state.tables.filter((t) => t.items.length > 0);
      if (!active.length) {
        sysBody.appendChild(el('p', '', 'Todas las mesas están libres y cobradas.'));
        return;
      }
      const grid = el('div', 'sh-kitchen-grid');
      active.forEach((t) => {
        const total = tableTotal(t);
        const card = el('div', 'sh-ticket');
        card.append(
          el('strong', '', t.label),
          el('p', '', `Precuenta total: ${formatSoles(total)}`)
        );
        const method = el('select', 'sh-cart-select');
        ['Yape / Plin', 'Efectivo', 'Tarjeta POS'].forEach((m) => {
          const opt = el('option', '', m);
          opt.value = m;
          method.appendChild(opt);
        });
        const payBtn = el('button', 'sh-btn-primary', `Cobrar ${formatSoles(total)}`);
        payBtn.type = 'button';
        payBtn.addEventListener('click', () => {
          state.shiftSales += total;
          state.closedCount += 1;
          t.items = [];
          t.sent = false;
          t.status = '';
          renderSystem();
        });
        card.append(method, payBtn);
        grid.appendChild(card);
      });
      sysBody.appendChild(grid);
    }
  }
})();
