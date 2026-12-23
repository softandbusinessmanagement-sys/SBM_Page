/* =========================================================
   THE STEAKHOUSE · Lógica compartida entre:
   - the-steakhouse-landing.html (carta compacta + buscador)
   - the-steakhouse-carta.html   (Vista Cliente: pedidos)
   - the-steakhouse-personal.html (Vista Personal: pedidos, mesas, carta, caja)
   ========================================================= */
(function () {
  'use strict';

  const WHATSAPP_NUMBER = '51916096796';
  const STORAGE_KEY = 'sbm_steakhouse_demo_v2';
  const CHANNEL_NAME = 'sbm_steakhouse_demo_sync';
  const PAGE_ROLE = document.body.dataset.steakPage || 'landing';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  // Catálogo base para que Vista Personal funcione incluso abierta en pestaña aparte
  const FALLBACK_CATALOG = [
    { id: 'item-0', name: 'Panecillos Grill', basePrice: 39 },
    { id: 'item-1', name: 'Chorizos Grill Out', basePrice: 37 },
    { id: 'item-2', name: 'Entraña Swift', basePrice: 59 },
    { id: 'item-3', name: 'Selva Slim', basePrice: 47 },
    { id: 'item-4', name: 'Steakhouse Soft', basePrice: 65 },
    { id: 'item-5', name: 'Steakhouse Grill', basePrice: 179 },
    { id: 'item-7', name: 'Steakhouse para Uno', basePrice: 129 },
    { id: 'item-8', name: 'Steakhouse para Dos', basePrice: 189 },
    { id: 'item-9', name: 'Cuatro Carnes', basePrice: 369 },
    { id: 'item-10', name: 'Steakhouse King', basePrice: 485 },
    { id: 'item-11', name: 'Chicken Premium', basePrice: 79 },
    { id: 'item-12', name: 'Ribs BBQ', basePrice: 97 },
    { id: 'item-13', name: 'Picaña', basePrice: 67 },
    { id: 'item-14', name: 'Lomo fino', basePrice: 67 },
    { id: 'item-15', name: 'Bife ancho', basePrice: 67 },
    { id: 'item-17', name: 'Entraña fina', basePrice: 89 },
  ];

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

  const domItems = $$('#carta .menu-item').map((node, index) => {
    const titleEl = $('h3', node);
    const badgeEl = $('small', titleEl);
    const rawTitle = titleEl ? titleEl.textContent : `Plato ${index + 1}`;
    const name = badgeEl ? rawTitle.replace(badgeEl.textContent, '').trim() : rawTitle.trim();
    const priceEl = $('.menu-price', node);
    const basePrice = parsePrice(priceEl ? priceEl.textContent : '0');
    return {
      id: `item-${index}`,
      name,
      category: node.dataset.menuCat || 'otros',
      basePrice,
      price: basePrice,
      soldOut: false,
      node,
      priceEl,
      titleEl,
    };
  });

  const menuItems = domItems.length
    ? domItems
    : FALLBACK_CATALOG.map((c) => ({ ...c, price: c.basePrice, soldOut: false }));

  const defaultOrders = [
    {
      id: 'ord-101',
      table: 'Mesa 2 · Terraza',
      source: 'cliente',
      status: 'En parrilla',
      items: [{ name: 'Steakhouse para Dos', price: 189, qty: 1 }, { name: 'Mojito Clásico', price: 24, qty: 2 }],
      total: 237,
      createdAt: '19:35',
    },
    {
      id: 'ord-102',
      table: 'Mesa 4 · Barra',
      source: 'personal',
      status: 'Pendiente',
      items: [{ name: 'Picaña', price: 67, qty: 2 }],
      total: 134,
      createdAt: '19:42',
    },
  ];

  function loadStore() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.orders)) return parsed;
      }
    } catch { /* ignore */ }
    return {
      orders: defaultOrders,
      overrides: {},
      shiftSales: 486,
      closedCount: 3,
    };
  }

  let store = loadStore();
  const channel = typeof window.BroadcastChannel === 'function' ? new window.BroadcastChannel(CHANNEL_NAME) : null;

  function saveStore(broadcast = true) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch { /* ignore */ }
    if (broadcast && channel) channel.postMessage({ type: 'sync', store });
  }

  function applyOverrides() {
    menuItems.forEach((item) => {
      const ov = store.overrides[item.id] || {};
      item.price = typeof ov.price === 'number' && ov.price > 0 ? ov.price : item.basePrice;
      item.soldOut = Boolean(ov.soldOut);

      if (!item.node) return;
      if (item.priceEl) item.priceEl.textContent = `S/ ${item.price}`;
      item.node.classList.toggle('is-soldout', item.soldOut);
      if (item.addBtn) item.addBtn.disabled = item.soldOut;

      let badge = $('.sh-soldout-badge', item.titleEl);
      if (item.soldOut && !badge && item.titleEl) {
        badge = el('span', 'sh-soldout-badge', 'Agotado');
        item.titleEl.appendChild(badge);
      } else if (!item.soldOut && badge) {
        badge.remove();
      }
    });
  }

  // ---------- 1. Carta compacta (arranca en Especialidades) + Buscador ----------
  if (domItems.length) {
    const searchInput = $('#shMenuSearch');
    const menuTabs = $$('.menu-tab');

    const getActiveCategory = () => $('.menu-tab.is-active')?.dataset.menuTab || 'especialidades';

    const applyMenuFilter = () => {
      const q = (searchInput?.value || '').trim().toLowerCase();
      const cat = getActiveCategory();
      domItems.forEach((item) => {
        const catOk = q ? true : (cat === 'todo' || item.category === cat);
        const textOk = !q || item.node.textContent.toLowerCase().includes(q);
        item.node.hidden = !(catOk && textOk);
      });
    };

    const defaultTab = menuTabs.find((t) => t.dataset.menuTab === 'especialidades');
    if (defaultTab) {
      menuTabs.forEach((t) => {
        const active = t === defaultTab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-pressed', String(active));
      });
      applyMenuFilter();
    }

    if (searchInput) searchInput.addEventListener('input', applyMenuFilter);
    menuTabs.forEach((tab) => {
      tab.addEventListener('click', () => window.setTimeout(applyMenuFilter, 0));
    });
  }

  // ---------- 2. Vista Cliente (the-steakhouse-carta.html) ----------
  const cart = new Map();
  const cartBar = $('#shCartBar');
  const cartTitle = $('#shCartTitle');
  const cartDetail = $('#shCartDetail');
  const cartChannel = $('#shCartChannel');
  const cartSubmitBtn = $('#shCartSubmit');
  const cartSendBtn = $('#shCartSend');
  const cartClearBtn = $('#shCartClear');

  function buildCartPayload() {
    const items = [];
    let total = 0;
    let count = 0;
    cart.forEach((qty, id) => {
      const item = menuItems.find((m) => m.id === id);
      if (!item || qty <= 0 || item.soldOut) return;
      count += qty;
      total += item.price * qty;
      items.push({ name: item.name, price: item.price, qty });
    });
    return { items, total, count };
  }

  function renderCart() {
    if (!cartBar || PAGE_ROLE !== 'cliente') return;
    const { items, total, count } = buildCartPayload();
    cartBar.hidden = count === 0;
    if (cartTitle) cartTitle.textContent = `Tu pedido · ${count} ${count === 1 ? 'plato' : 'platos'} · ${formatSoles(total)}`;
    if (cartDetail) {
      const summary = items.slice(0, 3).map((i) => `${i.qty}x ${i.name}`).join(' · ');
      cartDetail.textContent = summary + (items.length > 3 ? ` (+${items.length - 3} más)` : '');
    }
  }

  if (PAGE_ROLE === 'cliente' && domItems.length) {
    domItems.forEach((item) => {
      const wrap = el('div', 'sh-client-order-wrap');
      const addBtn = el('button', 'sh-add-btn', '+ Pedir');
      addBtn.type = 'button';
      addBtn.addEventListener('click', () => {
        if (item.soldOut) return;
        cart.set(item.id, (cart.get(item.id) || 0) + 1);
        renderCart();
      });
      wrap.appendChild(addBtn);
      const infoBox = item.node.firstElementChild;
      if (infoBox) infoBox.appendChild(wrap);
      item.addBtn = addBtn;
    });

    if (cartSubmitBtn) {
      cartSubmitBtn.addEventListener('click', () => {
        const { items, total } = buildCartPayload();
        if (!items.length) return;
        const now = new Date();
        const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        store.orders.unshift({
          id: `ord-${Date.now().toString().slice(-4)}`,
          table: cartChannel ? cartChannel.value : 'Mesa 1 · Salón',
          source: 'cliente',
          status: 'Pendiente',
          items,
          total,
          createdAt: hhmm,
        });
        saveStore();
        cart.clear();
        cartBar.hidden = false;
        if (cartTitle) cartTitle.textContent = 'Pedido enviado a cocina';
        if (cartDetail) cartDetail.textContent = 'Ya aparece en vivo en la Vista Personal.';
        window.setTimeout(renderCart, 3500);
      });
    }

    if (cartSendBtn) {
      cartSendBtn.addEventListener('click', () => {
        const { items, total } = buildCartPayload();
        if (!items.length) return;
        const channelLabel = cartChannel ? cartChannel.value : 'Mesa 1';
        const lines = items.map((i) => `• ${i.qty}x ${i.name} — ${formatSoles(i.price * i.qty)}`);
        const msg = `Hola THE STEAKHOUSE, envío mi pedido (${channelLabel}):\n\n${lines.join('\n')}\n\nTotal estimado: ${formatSoles(total)}`;
        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
      });
    }

    if (cartClearBtn) {
      cartClearBtn.addEventListener('click', () => {
        cart.clear();
        renderCart();
      });
    }
  }

  applyOverrides();

  // ---------- 3. Vista Personal (the-steakhouse-personal.html) ----------
  const staffBody = $('#shStaffBody');
  const staffBadge = $('#shStaffOrdersBadge');
  const resetDemoBtn = $('#shResetDemo');
  let staffTab = 'pedidos';
  let orderFilter = 'todos';
  let waiterSearch = '';
  let catalogSearch = '';
  let catalogOnlySoldOut = false;
  let draftTable = 'Mesa 1 · Salón';
  let draftItems = [];
  const payMethods = new Map(); // order.id -> method

  function updateStaffBadge() {
    if (!staffBadge) return;
    staffBadge.textContent = String(store.orders.filter((o) => o.status !== 'Cobrado').length);
  }

  if (resetDemoBtn) {
    resetDemoBtn.addEventListener('click', () => {
      store = {
        orders: defaultOrders.map((o) => ({ ...o, items: o.items.map((i) => ({ ...i })) })),
        overrides: {},
        shiftSales: 486,
        closedCount: 3,
      };
      draftItems = [];
      applyOverrides();
      saveStore();
      renderStaff();
    });
  }

  if (PAGE_ROLE === 'personal' && staffBody) {
    $$('[data-staff-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        staffTab = tab.dataset.staffTab;
        $$('[data-staff-tab]').forEach((t) => t.classList.toggle('is-active', t === tab));
        renderStaff();
      });
    });
  }

  function renderStaff() {
    if (PAGE_ROLE !== 'personal' || !staffBody) return;
    updateStaffBadge();
    staffBody.replaceChildren();

    const activeOrders = store.orders.filter((o) => o.status !== 'Cobrado');
    const closedOrders = store.orders.filter((o) => o.status === 'Cobrado');
    const openSum = activeOrders.reduce((s, o) => s + Number(o.total || 0), 0);

    const kpis = el('div', 'sh-staff-kpis');
    [
      ['Pedidos activos', String(activeOrders.length)],
      ['Por cobrar', formatSoles(openSum)],
      ['Cuentas cobradas', String(store.closedCount)],
      ['Venta del turno', formatSoles(store.shiftSales)],
    ].forEach(([label, val]) => {
      const box = el('div', 'sh-kpi');
      box.append(el('small', '', label), el('strong', '', val));
      kpis.appendChild(box);
    });
    staffBody.appendChild(kpis);

    if (staffTab === 'pedidos') {
      const filterRow = el('div', 'sh-filter-row');
      const pills = el('div', 'sh-filter-pills');
      [
        ['todos', `Todos (${activeOrders.length})`],
        ['Pendiente', `Pendientes (${activeOrders.filter((o) => o.status === 'Pendiente').length})`],
        ['En parrilla', `En parrilla (${activeOrders.filter((o) => o.status === 'En parrilla').length})`],
        ['Listo', `Listos (${activeOrders.filter((o) => o.status === 'Listo').length})`],
      ].forEach(([key, label]) => {
        const b = el('button', `sh-filter-pill${orderFilter === key ? ' is-active' : ''}`, label);
        b.type = 'button';
        b.addEventListener('click', () => {
          orderFilter = key;
          renderStaff();
        });
        pills.appendChild(b);
      });
      filterRow.appendChild(pills);
      staffBody.appendChild(filterRow);

      const visibleOrders = orderFilter === 'todos'
        ? activeOrders
        : activeOrders.filter((o) => o.status === orderFilter);

      if (!visibleOrders.length) {
        staffBody.appendChild(el('p', '', 'No hay pedidos en este estado. Envía uno desde Vista Cliente o toma uno nuevo en "Mesas".'));
        return;
      }

      const grid = el('div', 'sh-orders-grid');
      visibleOrders.forEach((order) => {
        const statusCls = order.status === 'Listo'
          ? 'status-ready'
          : order.status === 'En parrilla'
            ? 'status-grill'
            : 'status-pending';
        const card = el('article', `sh-order-card ${statusCls}`);
        const top = el('div', 'sh-order-top');
        top.append(
          el('strong', '', `${order.table} · ${order.createdAt}`),
          el('span', `sh-order-status${order.status === 'Listo' ? ' is-ready' : ''}`, order.status)
        );
        const list = el('ul', 'sh-order-items');
        order.items.forEach((it) => {
          list.appendChild(el('li', '', `${it.qty}x ${it.name} — ${formatSoles(it.price * it.qty)}`));
        });

        const foot = el('div', 'sh-order-foot');
        foot.append(el('strong', '', formatSoles(order.total)));

        const actions = el('div', 'sh-order-actions');
        const cancelBtn = el('button', 'sh-btn-secondary', 'Anular');
        cancelBtn.type = 'button';
        cancelBtn.addEventListener('click', () => {
          const idx = store.orders.indexOf(order);
          if (idx !== -1) store.orders.splice(idx, 1);
          saveStore();
          renderStaff();
        });

        const nextLabel = order.status === 'Pendiente'
          ? 'A parrilla'
          : order.status === 'En parrilla'
            ? 'Marcar listo'
            : 'Cobrar';
        const btn = el('button', 'sh-btn-primary', nextLabel);
        btn.type = 'button';
        btn.addEventListener('click', () => {
          if (order.status === 'Pendiente') order.status = 'En parrilla';
          else if (order.status === 'En parrilla') order.status = 'Listo';
          else {
            order.status = 'Cobrado';
            order.paymentMethod = 'Caja rápida';
            store.shiftSales += Number(order.total || 0);
            store.closedCount += 1;
          }
          saveStore();
          renderStaff();
        });

        actions.append(cancelBtn, btn);
        foot.appendChild(actions);

        card.append(top, el('small', '', order.source === 'cliente' ? '📱 Pedido desde celular / QR' : '🧑‍🍳 Tomado por mozo'), list, foot);
        grid.appendChild(card);
      });
      staffBody.appendChild(grid);
    } else if (staffTab === 'mesas') {
      const tables = ['Mesa 1 · Salón', 'Mesa 2 · Terraza', 'Mesa 3 · Salón', 'Mesa 4 · Barra', 'Mesa 5 · Familia', 'Mesa 6 · Jardín', 'Mesa 7 · VIP', 'Delivery · WhatsApp'];
      const tGrid = el('div', 'sh-tables-grid');
      tables.forEach((lbl) => {
        const activeCount = activeOrders.filter((o) => o.table === lbl).length;
        const tile = el('button', `sh-table-tile${lbl === draftTable ? ' is-selected' : ''}`);
        tile.type = 'button';
        tile.append(el('strong', '', lbl), el('small', '', activeCount ? `${activeCount} pedido(s) activo(s)` : 'Libre'));
        tile.addEventListener('click', () => {
          draftTable = lbl;
          renderStaff();
        });
        tGrid.appendChild(tile);
      });
      staffBody.appendChild(tGrid);

      const split = el('div', 'sh-staff-new-grid');
      const left = el('div', 'sh-panel');
      left.appendChild(el('h4', '', `Agregar platos a ${draftTable}`));

      const searchBox = el('div', 'sh-menu-search');
      searchBox.style.marginBottom = '12px';
      searchBox.style.maxWidth = '100%';
      const searchIcon = el('i', 'fa-solid fa-magnifying-glass');
      searchIcon.setAttribute('aria-hidden', 'true');
      const searchIn = el('input', '');
      searchIn.type = 'search';
      searchIn.placeholder = 'Buscar corte, entrada o bebida...';
      searchIn.value = waiterSearch;
      searchIn.setAttribute('aria-label', 'Buscar plato para mesa');
      searchIn.addEventListener('input', () => {
        waiterSearch = searchIn.value;
        renderQuickItems();
      });
      searchBox.append(searchIcon, searchIn);
      left.appendChild(searchBox);

      const qGrid = el('div', 'sh-quick-items');
      function renderQuickItems() {
        qGrid.replaceChildren();
        const q = waiterSearch.trim().toLowerCase();
        menuItems
          .filter((item) => !q || item.name.toLowerCase().includes(q))
          .forEach((item) => {
            const btn = el('button', 'sh-quick-item');
            btn.type = 'button';
            btn.disabled = item.soldOut;
            btn.append(el('span', '', item.soldOut ? `${item.name} (Agotado)` : item.name), el('strong', '', `S/ ${item.price}`));
            btn.addEventListener('click', () => {
              const found = draftItems.find((i) => i.name === item.name);
              if (found) found.qty += 1;
              else draftItems.push({ name: item.name, price: item.price, qty: 1 });
              renderStaff();
            });
            qGrid.appendChild(btn);
          });
      }
      renderQuickItems();
      left.appendChild(qGrid);

      const right = el('div', 'sh-panel');
      right.appendChild(el('h4', '', `Comanda · ${draftTable}`));
      const list = el('ul', 'sh-order-items');
      if (!draftItems.length) {
        list.appendChild(el('li', '', 'Toca los platos para armar el pedido de la mesa.'));
      } else {
        draftItems.forEach((it, idx) => {
          const row = el('li', '');
          row.style.display = 'flex';
          row.style.justifyContent = 'space-between';
          row.style.alignItems = 'center';
          row.style.gap = '8px';
          row.append(el('span', '', `${it.name} · ${formatSoles(it.price * it.qty)}`));

          const stepper = el('div', 'sh-stepper');
          const minus = el('button', 'sh-step-btn', '−');
          minus.type = 'button';
          minus.addEventListener('click', () => {
            it.qty -= 1;
            if (it.qty <= 0) draftItems.splice(idx, 1);
            renderStaff();
          });
          const qtyLbl = el('strong', '', String(it.qty));
          const plus = el('button', 'sh-step-btn', '+');
          plus.type = 'button';
          plus.addEventListener('click', () => {
            it.qty += 1;
            renderStaff();
          });
          stepper.append(minus, qtyLbl, plus);
          row.appendChild(stepper);
          list.appendChild(row);
        });
      }
      right.appendChild(list);

      if (draftItems.length) {
        const total = draftItems.reduce((s, i) => s + i.price * i.qty, 0);
        const sendBtn = el('button', 'sh-btn-primary', `Enviar a cocina · ${formatSoles(total)}`);
        sendBtn.type = 'button';
        sendBtn.style.marginTop = '14px';
        sendBtn.style.width = '100%';
        sendBtn.addEventListener('click', () => {
          const now = new Date();
          const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
          store.orders.unshift({
            id: `ord-${Date.now().toString().slice(-4)}`,
            table: draftTable,
            source: 'personal',
            status: 'Pendiente',
            items: draftItems.map((x) => ({ ...x })),
            total,
            createdAt: hhmm,
          });
          draftItems = [];
          staffTab = 'pedidos';
          $$('[data-staff-tab]').forEach((t) => t.classList.toggle('is-active', t.dataset.staffTab === 'pedidos'));
          saveStore();
          renderStaff();
        });
        right.appendChild(sendBtn);
      }

      split.append(left, right);
      staffBody.appendChild(split);
    } else if (staffTab === 'carta') {
      const filterRow = el('div', 'sh-filter-row');
      const searchBox = el('div', 'sh-menu-search');
      const searchIcon = el('i', 'fa-solid fa-magnifying-glass');
      searchIcon.setAttribute('aria-hidden', 'true');
      const searchIn = el('input', '');
      searchIn.type = 'search';
      searchIn.placeholder = 'Buscar plato en la carta...';
      searchIn.value = catalogSearch;
      searchIn.setAttribute('aria-label', 'Buscar plato en edición de carta');
      searchBox.append(searchIcon, searchIn);

      const pills = el('div', 'sh-filter-pills');
      const allBtn = el('button', `sh-filter-pill${!catalogOnlySoldOut ? ' is-active' : ''}`, `Todos (${menuItems.length})`);
      allBtn.type = 'button';
      allBtn.addEventListener('click', () => { catalogOnlySoldOut = false; renderStaff(); });
      const soldBtn = el('button', `sh-filter-pill${catalogOnlySoldOut ? ' is-active' : ''}`, `Agotados (${menuItems.filter((m) => m.soldOut).length})`);
      soldBtn.type = 'button';
      soldBtn.addEventListener('click', () => { catalogOnlySoldOut = true; renderStaff(); });
      pills.append(allBtn, soldBtn);
      filterRow.append(searchBox, pills);
      staffBody.appendChild(filterRow);

      const list = el('div', 'sh-catalog-admin');
      function renderAdminRows() {
        list.replaceChildren();
        const q = catalogSearch.trim().toLowerCase();
        menuItems
          .filter((item) => (!catalogOnlySoldOut || item.soldOut) && (!q || item.name.toLowerCase().includes(q)))
          .forEach((item) => {
            const row = el('div', 'sh-admin-row');
            row.append(el('span', '', item.name));

            const priceField = el('label', 'sh-price-field');
            priceField.append(document.createTextNode('S/'));
            const priceInput = el('input', 'sh-edit-price-input');
            priceInput.type = 'number';
            priceInput.min = '1';
            priceInput.step = '1';
            priceInput.value = String(item.price);
            priceInput.setAttribute('aria-label', `Precio de ${item.name}`);
            priceInput.addEventListener('change', () => {
              const val = Number(priceInput.value);
              if (val > 0) {
                store.overrides[item.id] = { ...(store.overrides[item.id] || {}), price: val };
                applyOverrides();
                saveStore();
              }
            });
            priceField.appendChild(priceInput);

            const stockBtn = el('button', item.soldOut ? 'sh-btn-primary' : 'sh-btn-secondary', item.soldOut ? 'Agotado · Reactivar' : 'Marcar agotado');
            stockBtn.type = 'button';
            stockBtn.addEventListener('click', () => {
              const next = !item.soldOut;
              store.overrides[item.id] = { ...(store.overrides[item.id] || {}), soldOut: next };
              applyOverrides();
              saveStore();
              renderStaff();
            });

            row.append(priceField, stockBtn);
            list.appendChild(row);
          });
      }

      searchIn.addEventListener('input', () => {
        catalogSearch = searchIn.value;
        renderAdminRows();
      });
      renderAdminRows();
      staffBody.appendChild(list);
    } else if (staffTab === 'caja') {
      if (!activeOrders.length) {
        staffBody.appendChild(el('p', '', 'No hay cuentas pendientes por cobrar en este turno.'));
      } else {
        const grid = el('div', 'sh-orders-grid');
        activeOrders.forEach((order) => {
          const currentMethod = payMethods.get(order.id) || 'Yape / Plin';
          const card = el('article', 'sh-order-card');
          card.append(
            el('strong', '', order.table),
            el('p', '', `Precuenta: ${formatSoles(order.total)} · ${order.items.length} ítems`)
          );
          const pRow = el('div', 'sh-pay-pills');
          ['Yape / Plin', 'Efectivo', 'Tarjeta POS'].forEach((m) => {
            const pill = el('button', `sh-pay-pill${currentMethod === m ? ' is-active' : ''}`, m);
            pill.type = 'button';
            pill.addEventListener('click', () => {
              payMethods.set(order.id, m);
              renderStaff();
            });
            pRow.appendChild(pill);
          });
          const payBtn = el('button', 'sh-btn-primary', `Cobrar ${formatSoles(order.total)} (${currentMethod})`);
          payBtn.type = 'button';
          payBtn.addEventListener('click', () => {
            order.status = 'Cobrado';
            order.paymentMethod = currentMethod;
            store.shiftSales += Number(order.total || 0);
            store.closedCount += 1;
            saveStore();
            renderStaff();
          });
          card.append(pRow, payBtn);
          grid.appendChild(card);
        });
        staffBody.appendChild(grid);
      }

      if (closedOrders.length) {
        const hWrap = el('div', 'sh-history-list');
        hWrap.appendChild(el('h4', '', 'Últimos cobros del turno'));
        closedOrders.slice(0, 6).forEach((o) => {
          const row = el('div', 'sh-history-row');
          row.append(
            el('span', '', `${o.table} · ${o.paymentMethod || 'Cobrado'}`),
            el('strong', '', formatSoles(o.total))
          );
          hWrap.appendChild(row);
        });
        staffBody.appendChild(hWrap);
      }
    }
  }

  if (channel) {
    channel.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'sync' && event.data.store) {
        store = event.data.store;
        applyOverrides();
        renderCart();
        renderStaff();
      }
    });
  }

  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY && event.newValue) {
      try {
        store = JSON.parse(event.newValue);
        applyOverrides();
        renderCart();
        renderStaff();
      } catch { /* ignore */ }
    }
  });

  renderStaff();
})();
