/* =========================================================
   THE STEAKHOUSE · Suite de 3 vías
   Vía 1: Landing + Carta QR (simple y compacta)
   Vía 2: Personalizado Intermedio (Vista Cliente + Vista Personal sincronizadas)
   Vía 3: Sistema Completo a Medida (alcance bajo pedido)
   ========================================================= */
(function () {
  'use strict';

  const WHATSAPP_NUMBER = '51916096796';
  const STORAGE_KEY = 'sbm_steakhouse_demo_v2';
  const CHANNEL_NAME = 'sbm_steakhouse_demo_sync';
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

  if (!menuItems.length) return;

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
      overrides: {}, // id -> { price, soldOut }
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

  function applyOverridesToMenu() {
    menuItems.forEach((item) => {
      const ov = store.overrides[item.id] || {};
      item.price = typeof ov.price === 'number' && ov.price > 0 ? ov.price : item.basePrice;
      item.soldOut = Boolean(ov.soldOut);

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

  if (channel) {
    channel.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'sync' && event.data.store) {
        store = event.data.store;
        applyOverridesToMenu();
        renderCart();
        updateRoleBadges();
        if (state.via === 'intermedio' && state.role === 'personal') renderStaffView();
      }
    });
  }

  const state = {
    via: 'landing',     // 'landing' | 'intermedio' | 'sistema'
    role: 'cliente',    // 'cliente' | 'personal'
    staffTab: 'pedidos',// 'pedidos' | 'tomar' | 'carta'
    draftTable: 'Mesa 1 · Salón',
    draftItems: [],
    cart: new Map(),    // id -> qty
  };

  // ---------- 1. Carta compacta por defecto (arranca en Especialidades) + Buscador ----------
  const searchInput = $('#shMenuSearch');
  const menuTabs = $$('.menu-tab');

  function getActiveCategory() {
    return $('.menu-tab.is-active')?.dataset.menuTab || 'especialidades';
  }

  function applyMenuFilter() {
    const q = (searchInput?.value || '').trim().toLowerCase();
    const cat = getActiveCategory();
    menuItems.forEach((item) => {
      const catOk = q ? true : (cat === 'todo' || item.category === cat);
      const textOk = !q || item.node.textContent.toLowerCase().includes(q);
      item.node.hidden = !(catOk && textOk);
    });
  }

  // Cambiar tab inicial de "Todo" a "Especialidades" para que la carta no sea gigante al abrir
  const defaultTab = menuTabs.find((t) => t.dataset.menuTab === 'especialidades');
  if (defaultTab) {
    menuTabs.forEach((t) => {
      const active = t === defaultTab;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-pressed', String(active));
    });
    applyMenuFilter();
  }

  if (searchInput) {
    searchInput.addEventListener('input', applyMenuFilter);
  }
  menuTabs.forEach((tab) => {
    tab.addEventListener('click', () => window.setTimeout(applyMenuFilter, 0));
  });

  // ---------- 2. Botón limpio "+ Pedir" en #carta (solo Vista Cliente de Vía 2) ----------
  menuItems.forEach((item) => {
    const wrap = el('div', 'sh-client-order-wrap');
    wrap.hidden = true;

    const addBtn = el('button', 'sh-add-btn', '+ Pedir');
    addBtn.type = 'button';
    addBtn.addEventListener('click', () => {
      if (item.soldOut) return;
      state.cart.set(item.id, (state.cart.get(item.id) || 0) + 1);
      renderCart();
    });

    wrap.appendChild(addBtn);
    const infoBox = item.node.firstElementChild;
    if (infoBox) infoBox.appendChild(wrap);

    item.orderWrap = wrap;
    item.addBtn = addBtn;
  });

  applyOverridesToMenu();

  // ---------- 3. Carrito flotante del comensal ----------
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
    state.cart.forEach((qty, id) => {
      const item = menuItems.find((m) => m.id === id);
      if (!item || qty <= 0 || item.soldOut) return;
      count += qty;
      total += item.price * qty;
      items.push({ name: item.name, price: item.price, qty });
    });
    return { items, total, count };
  }

  function renderCart() {
    if (!cartBar) return;
    const { items, total, count } = buildCartPayload();
    cartBar.hidden = !(state.via === 'intermedio' && state.role === 'cliente' && count > 0);
    if (cartTitle) cartTitle.textContent = `Tu pedido · ${count} ${count === 1 ? 'plato' : 'platos'} · ${formatSoles(total)}`;
    if (cartDetail) {
      const summary = items.slice(0, 3).map((i) => `${i.qty}x ${i.name}`).join(' · ');
      cartDetail.textContent = summary + (items.length > 3 ? ` (+${items.length - 3} más)` : '');
    }
  }

  if (cartSubmitBtn) {
    cartSubmitBtn.addEventListener('click', () => {
      const { items, total } = buildCartPayload();
      if (!items.length) return;
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      store.orders.unshift({
        id: `ord-${Date.now().toString().slice(-4)}`,
        table: cartChannel ? cartChannel.value : 'Mesa 1',
        source: 'cliente',
        status: 'Pendiente',
        items,
        total,
        createdAt: hhmm,
      });
      saveStore();
      state.cart.clear();
      renderCart();
      updateRoleBadges();
      if (cartDetail) {
        cartBar.hidden = false;
        if (cartTitle) cartTitle.textContent = 'Pedido enviado a cocina (demo)';
        cartDetail.textContent = 'Cambia a "Vista Personal" arriba para verlo entrar en vivo.';
        window.setTimeout(renderCart, 3500);
      }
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
      state.cart.clear();
      renderCart();
    });
  }

  // ---------- 4. Selector de Vías (1, 2, 3) y Roles (Cliente / Personal) ----------
  const roleBar = $('#shRoleBar');
  const staffView = $('#shStaffView');
  const staffBody = $('#shStaffBody');
  const staffOrdersBadge = $('#shStaffOrdersBadge');
  const sysDialog = $('#shSystemDialog');
  const sysClose = $('#shSysClose');

  function updateRoleBadges() {
    const activeOrders = store.orders.filter((o) => o.status !== 'Cobrado').length;
    if (staffOrdersBadge) staffOrdersBadge.textContent = String(activeOrders);
  }

  function syncUI() {
    $$('[data-sh-via]').forEach((card) => {
      card.classList.toggle('is-active', card.dataset.shVia === state.via);
    });

    const isIntermedio = state.via === 'intermedio';
    if (roleBar) roleBar.hidden = !isIntermedio;

    $$('[data-sh-role]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.shRole === state.role);
    });

    const showStaff = isIntermedio && state.role === 'personal';
    if (staffView) staffView.hidden = !showStaff;

    const showClientOrder = isIntermedio && state.role === 'cliente';
    menuItems.forEach((item) => {
      if (item.orderWrap) item.orderWrap.hidden = !showClientOrder;
    });

    renderCart();
    updateRoleBadges();
    if (showStaff) renderStaffView();
  }

  $$('[data-sh-via]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const via = btn.dataset.shVia;
      if (via === 'sistema') {
        if (sysDialog && !sysDialog.open) sysDialog.showModal();
        return;
      }
      state.via = via;
      if (via === 'intermedio') {
        state.role = 'cliente';
      }
      syncUI();
      if (via === 'intermedio') {
        const carta = $('#carta');
        if (carta) carta.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  $$('[data-sh-role]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.role = btn.dataset.shRole;
      syncUI();
      if (state.role === 'cliente') {
        const carta = $('#carta');
        if (carta) carta.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  if (sysClose && sysDialog) {
    sysClose.addEventListener('click', () => sysDialog.close());
    sysDialog.addEventListener('click', (e) => {
      if (e.target === sysDialog) sysDialog.close();
    });
  }

  // ---------- 5. Vista Personal (Pedidos en vivo, Tomar pedido, Editar carta) ----------
  $$('[data-staff-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.staffTab = tab.dataset.staffTab;
      $$('[data-staff-tab]').forEach((t) => t.classList.toggle('is-active', t === tab));
      renderStaffView();
    });
  });

  function renderStaffView() {
    if (!staffBody) return;
    staffBody.replaceChildren();

    const pending = store.orders.filter((o) => o.status !== 'Cobrado');
    const openSum = pending.reduce((s, o) => s + Number(o.total || 0), 0);

    const kpis = el('div', 'sh-staff-kpis');
    [
      ['Pedidos activos', String(pending.length)],
      ['Consumo por cobrar', formatSoles(openSum)],
      ['Cuentas cobradas', String(store.closedCount)],
      ['Venta simulada del turno', formatSoles(store.shiftSales)],
    ].forEach(([label, val]) => {
      const box = el('div', 'sh-kpi');
      box.append(el('small', '', label), el('strong', '', val));
      kpis.appendChild(box);
    });
    staffBody.appendChild(kpis);

    if (state.staffTab === 'pedidos') {
      if (!pending.length) {
        staffBody.appendChild(el('p', '', 'No hay pedidos activos. Envía uno desde "Vista Cliente" o toma uno nuevo en la pestaña "Tomar pedido".'));
        return;
      }
      const grid = el('div', 'sh-orders-grid');
      pending.forEach((order) => {
        const card = el('article', 'sh-order-card');
        const top = el('div', 'sh-order-top');
        top.append(
          el('strong', '', `${order.table} (${order.createdAt})`),
          el('span', `sh-order-status${order.status === 'Listo' ? ' is-ready' : ''}`, order.status)
        );
        const list = el('ul', 'sh-order-items');
        order.items.forEach((it) => {
          list.appendChild(el('li', '', `${it.qty}x ${it.name} — ${formatSoles(it.price * it.qty)}`));
        });

        const foot = el('div', 'sh-order-foot');
        foot.append(el('strong', '', formatSoles(order.total)));

        const nextLabel = order.status === 'Pendiente'
          ? 'Pasar a parrilla'
          : order.status === 'En parrilla'
            ? 'Marcar listo'
            : 'Cobrar y cerrar';

        const btn = el('button', 'sh-btn-primary', nextLabel);
        btn.type = 'button';
        btn.addEventListener('click', () => {
          if (order.status === 'Pendiente') order.status = 'En parrilla';
          else if (order.status === 'En parrilla') order.status = 'Listo';
          else {
            order.status = 'Cobrado';
            store.shiftSales += Number(order.total || 0);
            store.closedCount += 1;
          }
          saveStore();
          updateRoleBadges();
          renderStaffView();
        });
        foot.appendChild(btn);

        card.append(top, el('small', '', `Origen: ${order.source === 'cliente' ? 'QR / Celular del cliente' : 'Tomado por personal'}`), list, foot);
        grid.appendChild(card);
      });
      staffBody.appendChild(grid);
    } else if (state.staffTab === 'tomar') {
      const split = el('div', 'sh-staff-new-grid');

      const left = el('div', 'sh-panel');
      left.appendChild(el('h4', '', 'Platos rápidos de THE STEAKHOUSE'));
      const qGrid = el('div', 'sh-quick-items');
      menuItems.slice(0, 14).forEach((item) => {
        const btn = el('button', 'sh-quick-item');
        btn.type = 'button';
        btn.disabled = item.soldOut;
        btn.append(el('span', '', item.soldOut ? `${item.name} (Agotado)` : item.name), el('strong', '', `S/ ${item.price}`));
        btn.addEventListener('click', () => {
          const found = state.draftItems.find((i) => i.name === item.name);
          if (found) found.qty += 1;
          else state.draftItems.push({ name: item.name, price: item.price, qty: 1 });
          renderStaffView();
        });
        qGrid.appendChild(btn);
      });
      left.appendChild(qGrid);

      const right = el('div', 'sh-panel');
      right.appendChild(el('h4', '', 'Nueva comanda de mozo'));

      const tableSel = el('select', 'sh-cart-select');
      ['Mesa 1 · Salón', 'Mesa 2 · Terraza', 'Mesa 3 · Salón', 'Mesa 4 · Barra', 'Mesa 5 · Familia', 'Delivery · WhatsApp'].forEach((lbl) => {
        const opt = el('option', '', lbl);
        opt.value = lbl;
        if (lbl === state.draftTable) opt.selected = true;
        tableSel.appendChild(opt);
      });
      tableSel.addEventListener('change', () => { state.draftTable = tableSel.value; });
      right.appendChild(tableSel);

      const list = el('ul', 'sh-order-items');
      list.style.margin = '12px 0';
      if (!state.draftItems.length) {
        list.appendChild(el('li', '', 'Selecciona platos de la izquierda para armar el pedido.'));
      } else {
        state.draftItems.forEach((it, idx) => {
          const row = el('li', '');
          row.style.display = 'flex';
          row.style.justifyContent = 'space-between';
          row.append(el('span', '', `${it.qty}x ${it.name} (${formatSoles(it.price * it.qty)})`));
          const rm = el('button', 'sh-btn-secondary', 'Quitar');
          rm.type = 'button';
          rm.addEventListener('click', () => {
            state.draftItems.splice(idx, 1);
            renderStaffView();
          });
          row.appendChild(rm);
          list.appendChild(row);
        });
      }
      right.appendChild(list);

      if (state.draftItems.length) {
        const total = state.draftItems.reduce((s, i) => s + i.price * i.qty, 0);
        const sendBtn = el('button', 'sh-btn-primary', `Enviar comanda · ${formatSoles(total)}`);
        sendBtn.type = 'button';
        sendBtn.addEventListener('click', () => {
          const now = new Date();
          const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
          store.orders.unshift({
            id: `ord-${Date.now().toString().slice(-4)}`,
            table: state.draftTable,
            source: 'personal',
            status: 'Pendiente',
            items: state.draftItems.map((x) => ({ ...x })),
            total,
            createdAt: hhmm,
          });
          state.draftItems = [];
          state.staffTab = 'pedidos';
          $$('[data-staff-tab]').forEach((t) => t.classList.toggle('is-active', t.dataset.staffTab === 'pedidos'));
          saveStore();
          updateRoleBadges();
          renderStaffView();
        });
        right.appendChild(sendBtn);
      }

      split.append(left, right);
      staffBody.appendChild(split);
    } else if (state.staffTab === 'carta') {
      const info = el('p', '', 'Los cambios que hagas aquí (precio o agotado) se reflejan al instante en la Vista Cliente sin mezclar controles en la carta pública.');
      info.style.marginBottom = '12px';
      info.style.color = '#cbbba9';
      staffBody.appendChild(info);

      const list = el('div', 'sh-catalog-admin');
      menuItems.forEach((item) => {
        const row = el('div', 'sh-admin-row');
        row.append(el('span', '', item.name));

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
            applyOverridesToMenu();
            saveStore();
          }
        });

        const stockBtn = el('button', 'sh-btn-secondary', item.soldOut ? 'Reactivar' : 'Marcar agotado');
        stockBtn.type = 'button';
        stockBtn.addEventListener('click', () => {
          const next = !item.soldOut;
          store.overrides[item.id] = { ...(store.overrides[item.id] || {}), soldOut: next };
          applyOverridesToMenu();
          saveStore();
          renderStaffView();
        });

        row.append(priceInput, stockBtn);
        list.appendChild(row);
      });
      staffBody.appendChild(list);
    }
  }

  syncUI();
})();
