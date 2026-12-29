/* SBM Carta · carta digital y pedidos por mesa */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => 'S/ ' + Number(n || 0).toFixed(2);
  let config = { restaurantName: 'Restaurante El Mantaro Demo', address: '', hours: '', whatsapp: '', tables: 12 };
  let products = [];
  let categories = [];
  let activeCategory = 'Todos';
  let cart = {};

  async function api(path, options) {
    const res = await fetch(path, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Error de conexión');
    return data;
  }

  function tableFromUrl() {
    const m = location.pathname.match(/\/mesa\/(\d+)/);
    const q = new URLSearchParams(location.search).get('mesa');
    const n = Number((m && m[1]) || q || 0);
    return n >= 1 ? n : 1;
  }

  function renderHeader() {
    $('restName').textContent = config.restaurantName;
    $('restMeta').textContent = [config.address, config.hours].filter(Boolean).join(' · ');
    const tables = Math.max(1, Number(config.tables) || 12);
    const current = Number($('tableSelect').value) || tableFromUrl();
    $('tableSelect').innerHTML = Array.from({ length: tables }, (_, i) => '<option value="' + (i + 1) + '"' + (i + 1 === current ? ' selected' : '') + '>Mesa ' + (i + 1) + '</option>').join('');
    $('tableBadge').textContent = 'Mesa ' + ($('tableSelect').value || current);
  }

  function renderCategories() {
    const all = ['Todos'].concat(categories);
    $('categories').innerHTML = all.map((c) => '<button type="button" class="c-cat' + (c === activeCategory ? ' is-active' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>').join('');
    $('categories').querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => {
      activeCategory = b.dataset.cat;
      renderCategories(); renderMenu();
    }));
  }

  function renderMenu() {
    const list = products.filter((p) => p.available && (activeCategory === 'Todos' || p.category === activeCategory));
    if (!list.length) { $('menuGrid').innerHTML = '<p class="c-hint">No hay platos disponibles en esta categoría.</p>'; return; }
    $('menuGrid').innerHTML = list.map((p) => '<article class="c-dish">' +
      '<h3>' + esc(p.name) + '</h3><p>' + esc(p.description || '') + '</p>' +
      '<div class="c-dish-foot"><span class="c-price">' + esc(money(p.price)) + '</span>' +
      '<button class="c-btn sm" type="button" data-add="' + esc(p.id) + '">Agregar</button></div></article>').join('');
    $('menuGrid').querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => addToCart(b.dataset.add)));
  }

  function addToCart(id) {
    if (!products.some((p) => p.id === id)) return;
    cart[id] = (cart[id] || 0) + 1;
    renderCart();
  }
  function changeQty(id, delta) {
    const q = (cart[id] || 0) + delta;
    if (q <= 0) delete cart[id]; else cart[id] = Math.min(50, q);
    renderCart();
  }

  function cartTotal() {
    return Object.keys(cart).reduce((sum, id) => {
      const p = products.find((x) => x.id === id);
      return sum + (p ? p.price * cart[id] : 0);
    }, 0);
  }

  function renderCart() {
    const ids = Object.keys(cart);
    $('cartItems').innerHTML = ids.length ? ids.map((id) => {
      const p = products.find((x) => x.id === id);
      if (!p) return '';
      return '<div class="c-item"><div><strong>' + esc(p.name) + '</strong><small>' + esc(money(p.price)) + ' c/u</small></div>' +
        '<div class="c-item-total">' + esc(money(p.price * cart[id])) + '</div>' +
        '<div class="c-qty"><button type="button" data-dec="' + esc(id) + '" aria-label="Quitar uno de ' + esc(p.name) + '">−</button><span>' + cart[id] + '</span><button type="button" data-inc="' + esc(id) + '" aria-label="Agregar uno de ' + esc(p.name) + '">+</button></div></div>';
    }).join('') : '<p class="c-cart-empty">Tu pedido está vacío. Agrega platos de la carta.</p>';
    $('cartTotal').textContent = money(cartTotal());
    $('cartHint').textContent = ids.length ? ids.reduce((a, id) => a + cart[id], 0) + ' plato(s) seleccionado(s).' : 'Toca «Agregar» en los platos que quieras.';
    $('submitOrder').disabled = !ids.length;
    $('cartItems').querySelectorAll('[data-inc]').forEach((b) => b.addEventListener('click', () => changeQty(b.dataset.inc, 1)));
    $('cartItems').querySelectorAll('[data-dec]').forEach((b) => b.addEventListener('click', () => changeQty(b.dataset.dec, -1)));
  }

  function setAlert(el, msg, cls) { el.textContent = msg || ''; el.className = 'c-alert' + (cls ? ' ' + cls : ''); }

  async function submitOrder(e) {
    e.preventDefault();
    const items = Object.keys(cart).map((id) => ({ productId: id, qty: cart[id] }));
    if (!items.length) return;
    const alert = $('orderAlert');
    setAlert(alert, 'Enviando pedido a cocina…');
    try {
      const data = await api('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table: $('tableSelect').value, customerName: $('customerName').value, notes: $('orderNotes').value, items })
      });
      showConfirmation(data.order);
    } catch (err) { setAlert(alert, err.message, 'bad'); }
  }

  function showConfirmation(order) {
    $('cartView').classList.add('c-hidden');
    $('confirmView').classList.remove('c-hidden');
    $('orderCode').textContent = order.code;
    $('confirmList').innerHTML = '<li><span>Mesa</span><strong>' + esc(order.table) + '</strong></li>' +
      order.items.map((it) => '<li><span>' + it.qty + ' × ' + esc(it.name) + '</span><strong>' + esc(money(it.subtotal)) + '</strong></li>').join('') +
      '<li><span>Total</span><strong>' + esc(money(order.total)) + '</strong></li>';
    const lines = ['Hola, quiero hacer el pedido ' + order.code + ' de la mesa ' + order.table + ':'];
    order.items.forEach((it) => lines.push('- ' + it.qty + ' x ' + it.name + ' (' + money(it.subtotal) + ')'));
    lines.push('Total: ' + money(order.total));
    if (order.notes) lines.push('Nota: ' + order.notes);
    const num = String(config.whatsapp || '').replace(/\D/g, '');
    $('waOrder').href = 'https://wa.me/' + num + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  function newOrder() {
    cart = {};
    $('orderForm').reset();
    setAlert($('orderAlert'), '');
    $('confirmView').classList.add('c-hidden');
    $('cartView').classList.remove('c-hidden');
    renderHeader(); renderCart();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    $('orderForm').addEventListener('submit', submitOrder);
    $('tableSelect').addEventListener('change', () => { $('tableBadge').textContent = 'Mesa ' + $('tableSelect').value; });
    $('newOrderBtn').addEventListener('click', newOrder);
    try {
      const menu = await api('/api/menu');
      config = menu.config || config;
      products = menu.products || [];
      categories = menu.categories || [];
      renderHeader(); renderCategories(); renderMenu(); renderCart();
      $('tableSelect').value = String(tableFromUrl());
      $('tableBadge').textContent = 'Mesa ' + $('tableSelect').value;
    } catch (err) {
      $('menuGrid').innerHTML = '<p class="c-alert bad">No se pudo cargar la carta. Verifica que el servidor esté encendido.</p>';
    }
  });
}());
