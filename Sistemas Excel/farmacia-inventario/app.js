const SETTINGS_KEY = 'farmacia_inventario_settings_v1';
const PENDING_SALE_KEY = 'farmacia_inventario_pending_sale_v1';
const PENDING_PURCHASE_KEY = 'farmacia_inventario_pending_purchase_v1';
const state = {
  url: '',
  apiKey: '',
  products: [],
  categories: [],
  sales: [],
  purchases: [],
  cart: [],
  pendingSale: null,
  pendingPurchase: null,
};

const viewTitles = {
  inicio: 'Dashboard',
  medicamentos: 'Inventario Actual',
  'registrar-producto': 'Registrar Producto',
  categorias: 'Categorías',
  venta: 'Ventas',
  compra: 'Compras',
  resumenes: 'Resúmenes',
  configuracion: 'Configuración',
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const money = (value) => new Intl.NumberFormat('es-PE', {
  style: 'currency',
  currency: 'PEN',
}).format(Number(value) || 0);
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

function showStatus(message, type = 'info') {
  const el = $('#status');
  el.textContent = message;
  el.className = `status visible ${type}`;
}

function setConnection(connected) {
  const badge = $('#connection-state');
  badge.textContent = connected ? 'Conectado' : 'Sin conectar';
  badge.classList.toggle('connected', connected);
}

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    state.url = saved.url || '';
    state.apiKey = saved.apiKey || '';
  } catch (error) {
    showStatus(`No se pudo leer la configuración guardada: ${error.message}`, 'error');
  }
  const form = $('#settings-form');
  form.elements.url.value = state.url;
  form.elements.apiKey.value = state.apiKey;
}

function loadPendingOperations() {
  try {
    state.pendingSale = JSON.parse(localStorage.getItem(PENDING_SALE_KEY) || 'null');
    state.pendingPurchase = JSON.parse(localStorage.getItem(PENDING_PURCHASE_KEY) || 'null');
    if (state.pendingSale && Array.isArray(state.pendingSale.items)) {
      state.cart = state.pendingSale.items.map((item) => ({
        productId: item.productId,
        quantity: item.cantidad,
      }));
    }
    if (state.pendingPurchase?.payload) {
      const form = $('#purchase-form');
      Object.entries(state.pendingPurchase.payload).forEach(([name, value]) => {
        if (form.elements[name]) form.elements[name].value = value;
      });
    }
  } catch (error) {
    showStatus(`No se pudieron recuperar operaciones pendientes: ${error.message}`, 'error');
  }
}

function savePendingSale() {
  if (state.pendingSale) localStorage.setItem(PENDING_SALE_KEY, JSON.stringify(state.pendingSale));
  else localStorage.removeItem(PENDING_SALE_KEY);
}

function savePendingPurchase() {
  if (state.pendingPurchase) localStorage.setItem(PENDING_PURCHASE_KEY, JSON.stringify(state.pendingPurchase));
  else localStorage.removeItem(PENDING_PURCHASE_KEY);
}

function saveSettings(url, apiKey) {
  state.url = url.trim().replace(/\/dev$/, '/exec');
  state.apiKey = apiKey.trim();
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ url: state.url, apiKey: state.apiKey }));
}

async function api(action, params = {}) {
  if (!state.url || !state.apiKey) throw new Error('Configura primero la URL y la clave de Apps Script.');
  const response = await fetch(state.url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, apiKey: state.apiKey, ...params }),
  });
  if (!response.ok) throw new Error(`Apps Script respondió HTTP ${response.status}.`);
  const result = await response.json();
  if (result.status !== 'success') throw new Error(result.message || 'Apps Script devolvió un error.');
  return result.data;
}

async function withBusy(button, label, action) {
  const original = button.textContent;
  button.disabled = true;
  button.textContent = label;
  try {
    return await action();
  } finally {
    button.disabled = false;
    button.textContent = original;
  }
}

function setView(view) {
  if (!viewTitles[view]) return;
  $$('.view').forEach((section) => section.classList.toggle('active', section.id === `view-${view}`));
  $$('.nav-link').forEach((button) => button.classList.toggle('active', button.dataset.view === view));
  $('#page-title').textContent = viewTitles[view];
  if (view === 'venta') renderCart();
}

function currentMonth() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function isCurrentMonth(date) {
  return String(date || '').slice(0, 7) === currentMonth();
}

function renderDashboard() {
  const activeProducts = state.products.filter((product) => product.activo);
  const lowStock = activeProducts.filter((product) => product.stock <= product.stockMinimo);
  const monthSales = state.sales.filter((sale) => isCurrentMonth(sale.fecha));
  $('#metric-products').textContent = String(activeProducts.length);
  $('#metric-low-stock').textContent = String(lowStock.length);
  $('#metric-sales').textContent = money(monthSales.reduce((sum, sale) => sum + sale.total, 0));
  $('#metric-units').textContent = String(monthSales.reduce((sum, sale) => sum + sale.cantidad, 0));

  $('#low-stock-body').innerHTML = lowStock.length
    ? lowStock.slice(0, 12).map((product) => `
      <tr>
        <td>${escapeHtml(product.codigo)}</td>
        <td>${escapeHtml(product.nombre)}</td>
        <td class="stock-low">${product.stock}</td>
        <td>${product.stockMinimo}</td>
      </tr>`).join('')
    : '<tr><td colspan="4" class="empty">No hay productos por debajo del mínimo.</td></tr>';
}

function renderProducts() {
  const query = $('#product-search').value.trim().toLocaleLowerCase();
  const filtered = state.products.filter((product) => [
    product.codigo, product.nombre, product.principioActivo, product.presentacion,
    product.categoria, product.codigoBarras,
  ].some((value) => String(value || '').toLocaleLowerCase().includes(query)));

  $('#products-body').innerHTML = filtered.length
    ? filtered.map((product) => `
      <tr>
        <td>${escapeHtml(product.codigo)}</td>
        <td><strong>${escapeHtml(product.nombre)}</strong><small class="cell-subtitle">${escapeHtml(product.principioActivo || '')}</small></td>
        <td>${escapeHtml(product.presentacion)}</td>
        <td>${escapeHtml(product.categoria || '—')}</td>
        <td class="${product.stock <= product.stockMinimo ? 'stock-low' : ''}">${product.stock}</td>
        <td>${money(product.precioVenta)}</td>
        <td><button class="button button-quiet table-action" data-edit-product="${escapeHtml(product.id)}">Editar</button></td>
      </tr>`).join('')
    : '<tr><td colspan="7" class="empty">No hay medicamentos que coincidan.</td></tr>';

  const options = state.products.filter((product) => product.activo).map((product) => (
    `<option value="${escapeHtml(product.id)}">${escapeHtml(product.codigo)} — ${escapeHtml(product.nombre)} (stock ${product.stock})</option>`
  )).join('');
  ['#cart-form select[name="productId"]', '#purchase-form select[name="productId"]'].forEach((selector) => {
    const select = $(selector);
    const selected = select.value;
    select.innerHTML = `<option value="">Selecciona un medicamento</option>${options}`;
    if (state.products.some((product) => product.id === selected && product.activo)) select.value = selected;
  });

  const categorySelect = $('#product-form select[name="categoria"]');
  const selectedCategory = categorySelect.value;
  categorySelect.innerHTML = '<option value="">Sin categoría</option>' + state.categories
    .map((category) => `<option value="${escapeHtml(category.nombre)}">${escapeHtml(category.nombre)}</option>`)
    .join('');
  if (state.categories.some((category) => category.nombre === selectedCategory)) {
    categorySelect.value = selectedCategory;
  }
}

function renderCart() {
  const pending = Boolean(state.pendingSale);
  $$('#cart-form input, #cart-form select, #cart-form button').forEach((control) => { control.disabled = pending; });
  $('#cart-body').innerHTML = state.cart.length
    ? state.cart.map((item, index) => {
      const product = state.products.find((entry) => entry.id === item.productId);
      if (!product) return '';
      return `<tr>
        <td>${escapeHtml(product.nombre)}</td>
        <td>${product.stock}</td>
        <td>${item.quantity}</td>
        <td>${money(product.precioVenta)}</td>
        <td>${money(product.precioVenta * item.quantity)}</td>
        <td><button class="button button-quiet table-action" data-remove-cart="${index}" ${pending ? 'disabled' : ''}>Quitar</button></td>
      </tr>`;
    }).join('')
    : '<tr><td colspan="6" class="empty">Agrega medicamentos a la venta.</td></tr>';
  const total = state.cart.reduce((sum, item) => {
    const product = state.products.find((entry) => entry.id === item.productId);
    return sum + (product ? product.precioVenta * item.quantity : 0);
  }, 0);
  $('#cart-total').textContent = money(total);
  $('#submit-sale').disabled = state.cart.length === 0;
  $('#submit-sale').textContent = pending ? 'Reintentar venta pendiente' : 'Confirmar venta';
  $('#resolve-purchase').classList.toggle('hidden', !state.pendingPurchase);
  const purchaseSubmit = $('#purchase-form button[type="submit"]');
  purchaseSubmit.textContent = state.pendingPurchase ? 'Reintentar entrada pendiente' : 'Registrar entrada';
  $$('#purchase-form input, #purchase-form select').forEach((control) => {
    control.disabled = Boolean(state.pendingPurchase);
  });
}

function renderHistory() {
  const month = $('#summary-month').value;
  const sales = state.sales.filter((sale) => !month || String(sale.fecha || '').slice(0, 7) === month);
  const purchases = state.purchases.filter((purchase) => (
    !month || String(purchase.fecha || '').slice(0, 7) === month
  ));
  $('#summary-sales-total').textContent = money(sales.reduce((sum, sale) => sum + sale.total, 0));
  $('#summary-sales-units').textContent = String(sales.reduce((sum, sale) => sum + sale.cantidad, 0));
  $('#summary-purchases-total').textContent = money(purchases.reduce((sum, purchase) => sum + purchase.total, 0));
  $('#summary-purchases-units').textContent = String(
    purchases.reduce((sum, purchase) => sum + purchase.cantidad, 0),
  );
  $('#sales-body').innerHTML = sales.length
    ? sales.slice(0, 100).map((sale) => `
      <tr>
        <td><strong>${escapeHtml(sale.codigoVenta)}</strong></td>
        <td>${escapeHtml(sale.fecha)}</td>
        <td>${escapeHtml(sale.nombre)}</td>
        <td>${sale.cantidad}</td>
        <td>${money(sale.precioUnitario)}</td>
        <td>${money(sale.total)}</td>
      </tr>`).join('')
    : '<tr><td colspan="6" class="empty">No hay ventas en este período.</td></tr>';

  $('#purchases-body').innerHTML = purchases.length
    ? purchases.slice(0, 100).map((purchase) => `
      <tr>
        <td><strong>${escapeHtml(purchase.codigoCompra)}</strong></td>
        <td>${escapeHtml(purchase.fecha)}</td>
        <td>${escapeHtml(purchase.nombre)}</td>
        <td>${purchase.cantidad}</td>
        <td>${escapeHtml(purchase.proveedor)}</td>
        <td>${money(purchase.total)}</td>
      </tr>`).join('')
    : '<tr><td colspan="6" class="empty">No hay compras en este período.</td></tr>';
}

function renderCategories() {
  const productCounts = new Map();
  state.products.forEach((product) => {
    const key = String(product.categoria || '').trim().toLocaleLowerCase();
    if (key) productCounts.set(key, (productCounts.get(key) || 0) + 1);
  });
  $('#categories-body').innerHTML = state.categories.length
    ? state.categories.map((category) => `
      <tr>
        <td><strong>${escapeHtml(category.nombre)}</strong></td>
        <td>${escapeHtml(category.descripcion || '—')}</td>
        <td>${productCounts.get(category.nombre.toLocaleLowerCase()) || 0}</td>
      </tr>`).join('')
    : '<tr><td colspan="3" class="empty">No hay categorías registradas.</td></tr>';
}

function renderAll() {
  renderDashboard();
  renderProducts();
  renderCategories();
  renderCart();
  renderHistory();
}

async function refreshData() {
  const [products, categories, sales, purchases] = await Promise.all([
    api('listProducts'),
    api('listCategories'),
    api('listSales'),
    api('listPurchases'),
  ]);
  state.products = products;
  state.categories = categories;
  state.sales = sales;
  state.purchases = purchases;
  renderAll();
  setConnection(true);
}

function resetProductForm() {
  const form = $('#product-form');
  form.reset();
  form.elements.id.value = '';
  form.elements.precioCosto.value = '0';
  form.elements.precioVenta.value = '0.01';
  form.elements.stockMinimo.value = '5';
  $('#product-form-title').textContent = 'Agregar medicamento';
  $('#cancel-edit').classList.add('hidden');
}

function startProductEdit(productId) {
  const product = state.products.find((entry) => entry.id === productId);
  if (!product) return;
  const form = $('#product-form');
  form.elements.id.value = product.id;
  form.elements.nombre.value = product.nombre;
  form.elements.principioActivo.value = product.principioActivo || '';
  form.elements.presentacion.value = product.presentacion;
  form.elements.categoria.value = product.categoria || '';
  form.elements.codigoBarras.value = product.codigoBarras || '';
  form.elements.precioCosto.value = product.precioCosto;
  form.elements.precioVenta.value = product.precioVenta;
  form.elements.stockMinimo.value = product.stockMinimo;
  $('#product-form-title').textContent = `Editar ${product.codigo}`;
  $('#cancel-edit').classList.remove('hidden');
  setView('registrar-producto');
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function newRequestId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `req-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function bindEvents() {
  $$('.nav-link').forEach((button) => button.addEventListener('click', () => setView(button.dataset.view)));
  $$('[data-go]').forEach((button) => button.addEventListener('click', () => setView(button.dataset.go)));
  $('#product-search').addEventListener('input', renderProducts);
  $('#products-body').addEventListener('click', (event) => {
    const button = event.target.closest('[data-edit-product]');
    if (button) startProductEdit(button.dataset.editProduct);
  });
  $('#cancel-edit').addEventListener('click', resetProductForm);
  $('#summary-month').addEventListener('change', renderHistory);

  $('#product-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = $('button[type="submit"]', form);
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      await withBusy(button, 'Guardando…', async () => {
        await api('saveProduct', {
          product: {
            id: data.id,
            nombre: data.nombre,
            principioActivo: data.principioActivo,
            presentacion: data.presentacion,
            categoria: data.categoria,
            codigoBarras: data.codigoBarras,
            precioCosto: Number(data.precioCosto),
            precioVenta: Number(data.precioVenta),
            stockMinimo: Number(data.stockMinimo),
          },
        });
        await refreshData();
      });
      resetProductForm();
      showStatus('Medicamento guardado. Su código se asigna automáticamente.', 'success');
    } catch (error) {
      showStatus(error.message, 'error');
      setConnection(false);
    }
  });

  $('#category-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = $('button[type="submit"]', form);
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      await withBusy(button, 'Guardando…', async () => {
        await api('saveCategory', {
          category: { nombre: data.nombre, descripcion: data.descripcion },
        });
        await refreshData();
      });
      form.reset();
      showStatus('Categoría guardada.', 'success');
    } catch (error) {
      showStatus(error.message, 'error');
      setConnection(false);
    }
  });

  $('#cart-form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (state.pendingSale) {
      showStatus('Hay una venta pendiente. Reinténtala o vacía la venta para verificar su estado antes de modificarla.', 'error');
      return;
    }
    const productId = event.currentTarget.elements.productId.value;
    const quantity = Number(event.currentTarget.elements.cantidad.value);
    const product = state.products.find((entry) => entry.id === productId);
    if (!product || !Number.isSafeInteger(quantity) || quantity <= 0) {
      showStatus('Selecciona un medicamento y una cantidad válida.', 'error');
      return;
    }
    const inCart = state.cart.find((item) => item.productId === productId)?.quantity || 0;
    if (inCart + quantity > product.stock) {
      showStatus(`Stock insuficiente de ${product.nombre}. Disponible: ${product.stock}.`, 'error');
      return;
    }
    const line = state.cart.find((item) => item.productId === productId);
    if (line) line.quantity += quantity;
    else state.cart.push({ productId, quantity });
    event.currentTarget.reset();
    renderCart();
    showStatus('Medicamento agregado a la venta.', 'success');
  });

  $('#cart-body').addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-cart]');
    if (!button || state.pendingSale) return;
    state.cart.splice(Number(button.dataset.removeCart), 1);
    renderCart();
  });

  $('#clear-cart').addEventListener('click', async () => {
    if (state.pendingSale) {
      try {
        const status = await api('checkRequest', {
          type: 'sale',
          requestId: state.pendingSale.requestId,
        });
        if (status.found) await refreshData();
        state.pendingSale = null;
        savePendingSale();
        state.cart = [];
        renderCart();
        showStatus(status.found
          ? `La venta ${status.codigo} ya se había registrado. Se actualizó el historial.`
          : 'El servidor confirmó que la venta no se registró; puedes empezar otra.', 'info');
      } catch (error) {
        showStatus(`No se pudo verificar la venta pendiente: ${error.message}. No cambies el carrito todavía.`, 'error');
      }
      return;
    }
    state.cart = [];
    renderCart();
    showStatus('Venta vaciada.', 'info');
  });

  $('#submit-sale').addEventListener('click', async (event) => {
    if (!state.cart.length) return;
    const button = event.currentTarget;
    state.pendingSale ||= {
      requestId: newRequestId(),
      items: state.cart.map((item) => ({ productId: item.productId, cantidad: item.quantity })),
    };
    savePendingSale();
    const { requestId, items } = state.pendingSale;
    renderCart();
    try {
      const result = await withBusy(button, 'Registrando…', async () => {
        const sale = await api('registerSale', { requestId, items });
        await refreshData();
        return sale;
      });
      state.cart = [];
      state.pendingSale = null;
      savePendingSale();
      renderCart();
      showStatus(`Venta ${result.codigoVenta} registrada. Total: ${money(result.total)}.`, 'success');
    } catch (error) {
      showStatus(`${error.message} Si hubo una interrupción de red, reintenta sin cambiar el carrito para conservar el mismo código.`, 'error');
      setConnection(false);
      renderCart();
    }
  });

  $('#purchase-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = $('button[type="submit"]', form);
    const data = Object.fromEntries(new FormData(form).entries());
    state.pendingPurchase ||= {
      requestId: newRequestId(),
      payload: {
        productId: data.productId,
        cantidad: Number(data.cantidad),
        costoUnitario: Number(data.costoUnitario),
        proveedor: data.proveedor,
      },
    };
    savePendingPurchase();
    const request = state.pendingPurchase;
    renderCart();
    try {
      const result = await withBusy(button, 'Registrando…', async () => {
        const purchase = await api('registerPurchase', { requestId: request.requestId, ...request.payload });
        await refreshData();
        return purchase;
      });
      state.pendingPurchase = null;
      savePendingPurchase();
      form.reset();
      renderCart();
      showStatus(`Entrada ${result.codigoCompra} registrada. Stock actualizado.`, 'success');
    } catch (error) {
      showStatus(error.message, 'error');
      setConnection(false);
      renderCart();
    }
  });

  $('#resolve-purchase').addEventListener('click', async (event) => {
    if (!state.pendingPurchase) return;
    try {
      await withBusy(event.currentTarget, 'Verificando…', async () => {
        const status = await api('checkRequest', {
          type: 'purchase',
          requestId: state.pendingPurchase.requestId,
        });
        if (status.found) await refreshData();
        state.pendingPurchase = null;
        savePendingPurchase();
        $('#purchase-form').reset();
        renderCart();
        showStatus(status.found
          ? `La entrada ${status.codigo} ya se había registrado. Se actualizó el historial.`
          : 'El servidor confirmó que la entrada no se registró; puedes iniciar otra.', 'info');
      });
    } catch (error) {
      showStatus(`No se pudo verificar la entrada pendiente: ${error.message}. Reintenta sin cambiar sus datos.`, 'error');
    }
  });

  $('#settings-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    saveSettings(form.elements.url.value, form.elements.apiKey.value);
    try {
      await api('ping');
      setConnection(true);
      showStatus('Conexión verificada. Pulsa “Crear/verificar hojas” para preparar la hoja de cálculo.', 'success');
    } catch (error) {
      setConnection(false);
      showStatus(error.message, 'error');
    }
  });

  $('#setup-sheets').addEventListener('click', async (event) => {
    try {
      await withBusy(event.currentTarget, 'Verificando…', async () => {
        const result = await api('setup');
        await refreshData();
        showStatus(result.message || 'Hojas listas. No se borraron datos existentes.', 'success');
      });
    } catch (error) {
      showStatus(error.message, 'error');
      setConnection(false);
    }
  });

  $('#refresh-data').addEventListener('click', async (event) => {
    try {
      await withBusy(event.currentTarget, 'Actualizando…', refreshData);
      showStatus('Datos actualizados.', 'success');
    } catch (error) {
      showStatus(error.message, 'error');
      setConnection(false);
    }
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  bindEvents();
  $('#summary-month').value = currentMonth();
  loadSettings();
  loadPendingOperations();
  renderAll();
  if (state.url && state.apiKey) {
    try {
      await refreshData();
      showStatus('Inventario conectado.', 'success');
    } catch (error) {
      showStatus(error.message, 'error');
      setConnection(false);
    }
  } else {
    showStatus('Configura la conexión a Google Sheets para comenzar.', 'info');
  }
});
