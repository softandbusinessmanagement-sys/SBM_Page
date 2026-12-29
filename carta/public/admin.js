/* SBM Carta · panel de cocina y administración */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => 'S/ ' + Number(n || 0).toFixed(2);
  const TOKEN_KEY = 'sbm-carta-token';
  const ESTADOS = ['Recibido', 'En preparación', 'Listo', 'Entregado', 'Cancelado'];
  let token = sessionStorage.getItem(TOKEN_KEY) || '';
  let data = { orders: [], products: [], categories: [], config: {} };

  function setAlert(el, msg, cls) { el.textContent = msg || ''; el.className = 'c-alert' + (cls ? ' ' + cls : ''); }
  async function api(path, options) {
    const opts = Object.assign({}, options || {});
    opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    if (token) opts.headers.Authorization = 'Bearer ' + token;
    const res = await fetch(path, opts);
    const out = await res.json().catch(() => ({}));
    if (res.status === 401) { sessionStorage.removeItem(TOKEN_KEY); token = ''; showLogin('Sesión vencida o token incorrecto.'); throw new Error(out.error || 'No autorizado'); }
    if (!res.ok) throw new Error(out.error || 'Error de conexión');
    return out;
  }
  function showLogin(msg) {
    $('loginSection').classList.remove('c-hidden');
    $('adminSection').classList.add('c-hidden');
    $('logoutBtn').classList.add('c-hidden');
    if (msg) setAlert($('loginAlert'), msg, 'bad');
    $('tokenInput').focus();
  }
  function showAdmin() {
    $('loginSection').classList.add('c-hidden');
    $('adminSection').classList.remove('c-hidden');
    $('logoutBtn').classList.remove('c-hidden');
  }

  function renderStats() {
    const list = data.orders;
    const active = list.filter((o) => ['Recibido', 'En preparación', 'Listo'].includes(o.status));
    const preparing = list.filter((o) => o.status === 'En preparación').length;
    const sold = list.filter((o) => o.status !== 'Cancelado').reduce((a, o) => a + Number(o.total || 0), 0);
    $('statsGrid').innerHTML =
      '<div class="c-stat"><span>Pedidos</span><strong>' + list.length + '</strong></div>' +
      '<div class="c-stat"><span>En cocina</span><strong>' + active.length + '</strong></div>' +
      '<div class="c-stat"><span>En preparación</span><strong>' + preparing + '</strong></div>' +
      '<div class="c-stat"><span>Venta registrada</span><strong>' + esc(money(sold)) + '</strong></div>';
  }

  function renderOrders() {
    const list = data.orders;
    $('ordersEmpty').hidden = list.length > 0;
    $('ordersBody').innerHTML = list.map((o) => {
      const items = o.items.map((it) => it.qty + ' × ' + esc(it.name)).join('<br>');
      const time = String(o.createdAt || '').slice(11, 16);
      return '<tr><td><strong>' + esc(o.code) + '</strong><br><small>' + esc(o.customerName || '') + '</small></td>' +
        '<td><strong>Mesa ' + esc(o.table) + '</strong></td>' +
        '<td>' + items + (o.notes ? '<br><small>Nota: ' + esc(o.notes) + '</small>' : '') + '</td>' +
        '<td><strong>' + esc(money(o.total)) + '</strong></td><td>' + esc(time) + '</td>' +
        '<td><select data-order="' + esc(o.code) + '" aria-label="Estado del pedido ' + esc(o.code) + '">' +
        ESTADOS.map((e) => '<option value="' + e + '"' + (e === o.status ? ' selected' : '') + '>' + e + '</option>').join('') + '</select></td></tr>';
    }).join('');
    $('ordersBody').querySelectorAll('select[data-order]').forEach((sel) => sel.addEventListener('change', async () => {
      try {
        await api('/api/admin/orders/' + encodeURIComponent(sel.dataset.order) + '/status', { method: 'POST', body: JSON.stringify({ status: sel.value }) });
        const o = data.orders.find((x) => x.code === sel.dataset.order);
        if (o) o.status = sel.value;
        renderStats();
      } catch (err) { alert(err.message); loadAll(); }
    }));
  }

  function renderProducts() {
    $('productsBody').innerHTML = data.products.map((p) => '<tr data-prod="' + esc(p.id) + '">' +
      '<td><input data-name maxlength="90" value="' + esc(p.name) + '" aria-label="Nombre de ' + esc(p.name) + '"></td>' +
      '<td>' + esc(p.category) + '</td>' +
      '<td><input data-price type="number" min="1" step="0.5" value="' + esc(p.price) + '" aria-label="Precio de ' + esc(p.name) + '"></td>' +
      '<td><label class="c-check"><input type="checkbox" data-avail' + (p.available ? ' checked' : '') + '> Disponible</label></td>' +
      '<td><button class="c-btn sm" type="button" data-save="' + esc(p.id) + '">Guardar</button></td></tr>').join('');
    $('productsBody').querySelectorAll('[data-save]').forEach((btn) => btn.addEventListener('click', async () => {
      const row = btn.closest('[data-prod]');
      try {
        await api('/api/admin/products/' + encodeURIComponent(btn.dataset.save), {
          method: 'POST',
          body: JSON.stringify({ name: row.querySelector('[data-name]').value, price: Number(row.querySelector('[data-price]').value), available: row.querySelector('[data-avail]').checked })
        });
        setAlert($('productsAlert'), 'Plato actualizado.', 'ok');
        loadAll();
      } catch (err) { setAlert($('productsAlert'), err.message, 'bad'); }
    }));
    const sel = $('newCategory');
    sel.innerHTML = data.categories.map((c) => '<option>' + esc(c) + '</option>').join('');
  }

  async function loadAll() {
    try {
      data = await api('/api/admin/data');
      $('adminTitle').textContent = 'Pedidos · ' + (data.config.restaurantName || 'carta');
      showAdmin();
      renderStats(); renderOrders(); renderProducts();
    } catch (err) { if (token) setAlert($('loginAlert'), err.message, 'bad'); }
  }

  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    token = $('tokenInput').value.trim();
    setAlert($('loginAlert'), 'Verificando…');
    try {
      data = await api('/api/admin/data');
      sessionStorage.setItem(TOKEN_KEY, token);
      setAlert($('loginAlert'), '');
      $('adminTitle').textContent = 'Pedidos · ' + (data.config.restaurantName || 'carta');
      showAdmin(); renderStats(); renderOrders(); renderProducts();
    } catch (err) { setAlert($('loginAlert'), err.message, 'bad'); }
  });
  $('logoutBtn').addEventListener('click', () => { sessionStorage.removeItem(TOKEN_KEY); token = ''; showLogin(''); });
  $('addProductForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const out = await api('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({ name: $('newName').value, category: $('newCategory').value, price: Number($('newPrice').value), description: $('newDesc').value })
      });
      setAlert($('addAlert'), 'Agregado: ' + out.product.name, 'ok');
      $('addProductForm').reset();
      loadAll();
    } catch (err) { setAlert($('addAlert'), err.message, 'bad'); }
  });

  document.addEventListener('DOMContentLoaded', () => { if (token) loadAll(); else showLogin(''); });
}());
