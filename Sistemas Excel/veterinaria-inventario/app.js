(() => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const DEMO = new URLSearchParams(location.search).get('demo') === '1' || document.body.dataset.mode === 'demo';
  const STORAGE_KEY = DEMO ? 'veterinaria-demo-v4' : 'veterinaria-original-v2';
  const SETTINGS_KEY = 'veterinaria-sheets-settings-v1';
  const currency = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });
  const today = new Date();
  const monthKey = (date = today) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  const dateValue = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const formatDate = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  const money = (value) => currency.format(Number(value) || 0);
  const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  const makeId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const sortLatest = (items) => items.slice().reverse().sort((a, b) => b.date.localeCompare(a.date));
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  const emptyRow = (columns, text) => `<tr><td class="empty" colspan="${columns}">${escapeHtml(text)}</td></tr>`;
  const DEFAULT_CATEGORIES = ['Medicinas', 'Alimentos', 'Accesorios', 'Higiene y grooming', 'Insumos'];
  const DEFAULT_SERVICES = [
    { name: 'Consulta general', category: 'Consulta', price: 60, description: 'Evaluación clínica general' },
    { name: 'Vacunación', category: 'Vacunación', price: 85, description: 'Aplicación y registro de vacuna' },
    { name: 'Desparasitación', category: 'Procedimiento', price: 45, description: 'Desparasitación según peso' },
    { name: 'Curación y procedimiento', category: 'Procedimiento', price: 95, description: 'Procedimientos ambulatorios' },
    { name: 'Grooming', category: 'Grooming', price: 55, description: 'Baño y cuidado básico' },
    { name: 'Hospitalización (día)', category: 'Hospitalización', price: 180, description: 'Tarifa diaria de internamiento' },
  ];
  const state = loadState();
  let financeChart;
  let servicesChart;
  let careCart = [];
  let statusTimer;
  let syncTimer;
  let cloudSyncing = false;
  let openPetAfterOwner = false;

  function emptyState() {
    return {
      owners: [], pets: [],
      services: DEFAULT_SERVICES.map((service) => ({ id: makeId('srv'), ...service })),
      categories: DEFAULT_CATEGORIES.map((name) => ({ id: makeId('cat'), name, description: '' })),
      products: [],
      care: [], admissions: [], purchases: [], sales: [], transactions: [],
    };
  }

  function withDefaults(data) {
    return { ...emptyState(), ...data };
  }

  function loadState() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        return withDefaults(JSON.parse(stored));
      } catch (error) {
        console.error('No se pudieron leer los datos guardados de veterinaria.', error);
        showStatusLater('No se pudieron leer los datos guardados. Exporta una copia antes de continuar.', 'error');
      }
    }
    const initial = withDefaults(DEMO ? createDemoData() : emptyState());
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }

  function showStatusLater(message, type) {
    window.addEventListener('DOMContentLoaded', () => showStatus(message, type), { once: true });
  }

  function persist({ sync = true } = {}) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    renderAll();
    if (sync) scheduleCloudSync();
  }

  function addTransaction({ kind, category, description, contact = '', amount, date = dateValue(today), referenceId = '' }) {
    state.transactions.push({
      id: makeId('mov'), kind, category, description, contact,
      amount: Number(amount), date, referenceId,
    });
  }

  function monthDate(monthsAgo, day) {
    const targetDay = monthsAgo === 0 ? Math.min(day, today.getDate()) : day;
    return dateValue(new Date(today.getFullYear(), today.getMonth() - monthsAgo, targetDay));
  }

  function createDemoData() {
    const ownerNames = [
      'Valeria Rojas', 'Diego Mendoza', 'Camila Torres', 'Andrés Paredes', 'Lucía Flores',
      'Mateo Salazar', 'Daniela Castro', 'Javier Núñez', 'Mariana León', 'Gabriel Vega',
    ];
    const petNames = ['Luna', 'Max', 'Milo', 'Nala', 'Rocky', 'Mía', 'Coco', 'Kira', 'Toby', 'Simba', 'Canela', 'Bruno', 'Lola', 'Bobby', 'Pelusa', 'Manchas', 'Kiwi', 'Thor', 'Pecas', 'Duna'];
    const breeds = ['Mestizo', 'Labrador', 'Schnauzer', 'Persa', 'Golden retriever', 'Bulldog', 'Beagle', 'Criollo'];
    const owners = ownerNames.map((name, index) => ({
      id: `cli-${String(index + 1).padStart(3, '0')}`,
      name, phone: `9${String(42103765 + index * 137).slice(0, 8)}`,
      email: `${name.toLowerCase().replaceAll(' ', '.')}@correo.pe`,
    }));
    const pets = petNames.map((name, index) => {
      const owner = owners[index < 10 ? index : index - 10];
      return {
        id: `pac-${String(index + 1).padStart(3, '0')}`, documentId: `PAC-${String(index + 1).padStart(4, '0')}`,
        ownerId: owner.id, name,
        species: index === 14 ? 'Ave' : index % 4 === 1 ? 'Gato' : 'Perro',
        sex: index % 2 ? 'Macho' : 'Hembra', breed: breeds[index % breeds.length],
        age: `${1 + (index % 12)} años`, notes: index % 5 === 0 ? 'Vacunas al día' : '',
        bathCard: { stamps: index % 8, freeBaths: index === 8 ? 1 : 0, paidBaths: index % 8 ? 2 : 0 },
      };
    });
    const categories = DEFAULT_CATEGORIES.map((name, index) => ({ id: `cat-demo-${index + 1}`, name, description: `Productos de ${name.toLowerCase()}` }));
    const services = DEFAULT_SERVICES.map((service, index) => ({ id: `srv-demo-${index + 1}`, ...service }));
    const productNames = [
      'Antiparasitario oral', 'Vacuna múltiple', 'Shampoo hipoalergénico', 'Alimento adulto', 'Alimento cachorro',
      'Collar ajustable', 'Arena sanitaria', 'Suplemento vitamínico', 'Spray cicatrizante', 'Correa nylon',
      'Pasta dental mascotas', 'Gotas óticas', 'Juguete mordedor', 'Gasa estéril', 'Snack dental',
      'Desinfectante veterinario', 'Plato acero inoxidable', 'Probiótico animal', 'Cepillo de pelo', 'Transportadora',
    ];
    const productCategoryNames = [
      'Medicinas', 'Medicinas', 'Higiene y grooming', 'Alimentos', 'Alimentos',
      'Accesorios', 'Higiene y grooming', 'Medicinas', 'Medicinas', 'Accesorios',
      'Higiene y grooming', 'Medicinas', 'Accesorios', 'Insumos', 'Alimentos',
      'Insumos', 'Accesorios', 'Medicinas', 'Higiene y grooming', 'Accesorios',
    ];
    const products = Array.from({ length: 100 }, (_, index) => {
      const category = categories.find((item) => item.name === productCategoryNames[index % productCategoryNames.length]);
      const cost = Number((4.5 + ((index * 7) % 95) + (index % 4) * 0.75).toFixed(2));
      return {
        id: `prd-${String(index + 1).padStart(3, '0')}`, code: `VET-${String(index + 1).padStart(4, '0')}`,
        name: `${productNames[index % productNames.length]}${index >= productNames.length ? ` ${Math.floor(index / productNames.length) + 1}` : ''}`,
        category: category.name, stock: 25 + ((index * 13) % 55), minimum: 5 + (index % 8),
        cost, price: Number((cost * (1.35 + (index % 5) * 0.08)).toFixed(2)),
      };
    });
    const care = [];
    const purchases = [];
    const sales = [];
    const transactions = [];
    const serviceAmounts = [65, 92, 145, 55, 80, 180];
    for (let month = 5; month >= 0; month -= 1) {
      for (let item = 0; item < 4; item += 1) {
        const pet = pets[(month * 3 + item * 2) % pets.length];
        const service = services[(month + item) % services.length];
        const date = monthDate(month, 3 + item * 6);
        const serviceAmount = serviceAmounts[(month + item) % serviceAmounts.length];
        const medications = item === 0 ? [{
          productId: products[(month % 6)].id,
          name: products[month % 6].name,
          quantity: 1 + (month % 2),
          unitPrice: products[month % 6].price,
        }] : [];
        medications.forEach((line) => { products.find((product) => product.id === line.productId).stock -= line.quantity; });
        const total = serviceAmount + medications.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
        const owner = owners.find((entry) => entry.id === pet.ownerId);
        const record = {
          id: `ate-demo-${month}-${item}`, ownerId: owner.id, petId: pet.id,
          petDocumentId: pet.documentId, petName: pet.name, ownerName: owner.name,
          serviceId: service.id, serviceName: service.name, category: service.category,
          serviceAmount, medications, total, date,
          professional: ['Dra. Andrea Ruiz', 'Dr. Pablo Luna', 'Dra. Sofía Rivas'][item % 3],
          notes: item === 0 ? 'Control clínico y tratamiento indicado' : '',
        };
        care.push(record);
        transactions.push({
          id: `mov-demo-care-${month}-${item}`, kind: 'income', category: service.category,
          description: `${service.name}${medications.length ? ' + medicamentos' : ''} · ${pet.name}`,
          contact: owner.name, amount: total, date, referenceId: record.id,
        });
      }
      const petshopProducts = products.filter((item) => productInventoryType(item) === 'Petshop');
      const product = petshopProducts[(month * 9 + 12) % petshopProducts.length];
      const pet = pets[(month + 4) % pets.length];
      const quantity = 1 + (month % 2);
      const sale = {
        id: `vta-demo-${month}`, productId: product.id, productName: product.name, quantity,
        unitPrice: product.price, total: Number((product.price * quantity).toFixed(2)),
        customer: owners.find((owner) => owner.id === pet.ownerId).name, date: monthDate(month, 8 + month),
      };
      product.stock -= quantity;
      sales.push(sale);
      transactions.push({ id: `mov-demo-sale-${month}`, kind: 'income', category: 'Petshop', description: `${product.name} · ${quantity} un.`, contact: sale.customer, amount: sale.total, date: sale.date, referenceId: sale.id });
      const bought = products[(month * 11 + 7) % products.length];
      const purchase = {
        id: `com-demo-${month}`, productId: bought.id, productName: bought.name, quantity: 12 + month,
        unitCost: bought.cost, total: Number((bought.cost * (12 + month)).toFixed(2)),
        supplier: ['Distribuidora VetSalud', 'PetMarket Perú'][month % 2], date: monthDate(month, 13 + month),
      };
      bought.stock += purchase.quantity;
      purchases.push(purchase);
      transactions.push({ id: `mov-demo-buy-${month}`, kind: 'expense', category: 'Compra de productos', description: `Reposición · ${bought.name}`, contact: purchase.supplier, amount: purchase.total, date: purchase.date, referenceId: purchase.id });
      transactions.push({
        id: `mov-demo-cost-${month}`, kind: 'expense', category: ['Servicios', 'Alquiler', 'Personal'][month % 3],
        description: ['Servicios básicos', 'Alquiler del local', 'Insumos de limpieza'][month % 3],
        contact: 'Administración', amount: [185, 1250, 96][month % 3], date: monthDate(month, 22),
      });
    }
    pets.forEach((pet, index) => {
      if (care.some((record) => record.petId === pet.id)) return;
      const owner = owners.find((entry) => entry.id === pet.ownerId);
      const service = services[0];
      const date = monthDate(index % 6, Math.min(20, 2 + index));
      const record = {
        id: `ate-demo-patient-${index + 1}`, ownerId: owner.id, petId: pet.id,
        petDocumentId: pet.documentId, petName: pet.name, ownerName: owner.name,
        serviceId: service.id, serviceName: service.name, category: service.category,
        serviceAmount: service.price, medications: [], total: service.price, date,
        professional: ['Dra. Andrea Ruiz', 'Dr. Pablo Luna', 'Dra. Sofía Rivas'][index % 3],
        notes: 'Control preventivo y revisión de historia clínica.',
      };
      care.push(record);
      transactions.push({
        id: `mov-demo-patient-${index + 1}`, kind: 'income', category: service.category,
        description: `${service.name} · ${pet.name}`, contact: owner.name,
        amount: record.total, date, referenceId: record.id,
      });
    });
    const admissions = [1, 4, 7, 9].map((petIndex, index) => {
      const pet = pets[petIndex];
      const owner = owners.find((entry) => entry.id === pet.ownerId);
      const dailyRate = 180 + index * 25;
      const date = monthDate(index < 2 ? 0 : 1, index < 2 ? Math.max(1, today.getDate() - 2) : 4 + index);
      transactions.push({
        id: `mov-demo-hos-${index}`, kind: 'income', category: 'Hospitalización',
        description: `Hospitalización · ${pet.name}`, contact: owner.name, amount: dailyRate, date,
      });
      return {
        id: `hos-demo-${index + 1}`, ownerId: owner.id, petId: pet.id, petName: pet.name, ownerName: owner.name,
        date, dailyRate, notes: ['Recuperación postoperatoria', 'Observación y fluidoterapia', 'Tratamiento supervisado', 'Recuperación clínica'][index],
        status: index < 2 ? 'Internado' : 'Alta', billedDays: 1,
      };
    });
    return { owners, pets, services, categories, products, care, admissions, purchases, sales, transactions };
  }

  function showStatus(message, type = 'success') {
    const element = $('#status');
    element.textContent = message;
    element.className = `status visible ${type}`;
    window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => { element.className = 'status'; }, 5000);
  }

  function ownerFor(pet) { return state.owners.find((owner) => owner.id === pet?.ownerId); }
  function petFor(id) { return state.pets.find((pet) => pet.id === id); }
  function productFor(id) { return state.products.find((product) => product.id === id); }
  function patientDocumentId(pet) { return pet?.documentId || pet?.id || ''; }
  function nextPatientCode() {
    let sequence = 1;
    while (state.pets.some((pet) => patientDocumentId(pet) === `PAC-${String(sequence).padStart(4, '0')}`)) sequence += 1;
    return `PAC-${String(sequence).padStart(4, '0')}`;
  }
  function isBathService(service) { return /baño|groom/i.test(`${service?.name || ''} ${service?.category || ''}`); }
  function isPharmacyProduct(product) {
    return /medicin|medicamento|farmac|insumo|vacuna|antibi|analgesi|desparasit|antiparas/i.test(product?.category || '');
  }
  function productInventoryType(product) { return isPharmacyProduct(product) ? 'Farmacia' : 'Petshop'; }
  function calculateCareCharge(pet, service, serviceAmount, cart) {
    const bathCard = pet.bathCard || { stamps: 0, freeBaths: 0, paidBaths: 0 };
    const bath = isBathService(service);
    const freeBath = DEMO && bath && bathCard.freeBaths > 0;
    const pharmacyTotal = cart.reduce((sum, line) => sum + (isPharmacyProduct(productFor(line.productId)) ? line.quantity * line.unitPrice : 0), 0);
    const serviceDiscount = !DEMO ? 0 : freeBath ? serviceAmount : !bath ? roundMoney(serviceAmount * 0.1) : 0;
    const pharmacyDiscount = DEMO ? roundMoney(pharmacyTotal * 0.1) : 0;
    const subtotal = serviceAmount + cart.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
    return {
      subtotal, freeBath, serviceDiscount, pharmacyDiscount,
      discountAmount: roundMoney(serviceDiscount + pharmacyDiscount),
      total: Math.max(0, roundMoney(subtotal - serviceDiscount - pharmacyDiscount)),
    };
  }
  function configuredSettings() {
    try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); }
    catch (error) {
      console.error('La configuración de Google Sheets no se puede leer.', error);
      return {};
    }
  }

  function setView(view) {
    if (DEMO && view === 'configuracion') return showStatus('La demostración usa datos ficticios y no se conecta a Google Sheets.');
    if (!DEMO && ['historial', 'descuentos'].includes(view)) return;
    $$('.view').forEach((section) => section.classList.toggle('active', section.id === `view-${view}`));
    $$('.nav-link').forEach((button) => button.classList.toggle('active', button.dataset.view === view));
    const active = $(`#view-${view}`);
    $('#page-title').textContent = active?.querySelector('h2')?.textContent || 'Dashboard';
    if (location.hash !== `#${view}`) history.replaceState(null, '', `#${view}`);
  }

  function updateSelects() {
    const owners = state.owners.map((owner) => `<option value="${escapeHtml(owner.id)}">${escapeHtml(owner.name)} · ${escapeHtml(owner.phone)}</option>`).join('');
    ['#care-owner', '#pet-owner'].forEach((selector) => {
      const select = $(selector);
      const current = select.value;
      select.innerHTML = `<option value="">Selecciona un cliente</option>${owners}`;
      if (state.owners.some((owner) => owner.id === current)) select.value = current;
    });
    const serviceSelect = $('#care-service');
    const selectedService = serviceSelect.value;
    serviceSelect.innerHTML = `<option value="">Selecciona un servicio</option>${state.services.map((service) => `<option value="${escapeHtml(service.id)}">${escapeHtml(service.name)} · ${money(service.price)}</option>`).join('')}`;
    if (state.services.some((service) => service.id === selectedService)) serviceSelect.value = selectedService;
    const categories = state.categories.map((category) => `<option value="${escapeHtml(category.name)}">${escapeHtml(category.name)}</option>`).join('');
    const productCategory = $('#product-category');
    const currentCategory = productCategory.value;
    productCategory.innerHTML = categories || '<option value="">Crea una categoría primero</option>';
    if (state.categories.some((category) => category.name === currentCategory)) productCategory.value = currentCategory;
    const products = state.products.map((product) => `<option value="${escapeHtml(product.id)}">${escapeHtml(product.name)} · stock ${product.stock} · ${money(product.price)}</option>`).join('');
    const petshopProducts = state.products.filter((product) => !DEMO || productInventoryType(product) === 'Petshop')
      .map((product) => `<option value="${escapeHtml(product.id)}">${escapeHtml(product.name)} · stock ${product.stock} · ${money(product.price)}</option>`).join('');
    const medicalProducts = state.products.filter(isPharmacyProduct);
    $('#care-product').innerHTML = `<option value="">Selecciona un medicamento</option>${medicalProducts.map((product) => `<option value="${escapeHtml(product.id)}">${escapeHtml(product.name)} · stock ${product.stock} · ${money(product.price)}</option>`).join('')}`;
    const purchaseSelect = $('#purchase-form [name="productId"]');
    const purchaseProduct = purchaseSelect.value;
    purchaseSelect.innerHTML = `<option value="">Selecciona producto</option>${products}`;
    if (state.products.some((product) => product.id === purchaseProduct)) purchaseSelect.value = purchaseProduct;
    const saleSelect = $('#sale-form [name="productId"]');
    const saleProduct = saleSelect.value;
    saleSelect.innerHTML = `<option value="">Selecciona producto</option>${petshopProducts}`;
    if (state.products.some((product) => product.id === saleProduct && (!DEMO || productInventoryType(product) === 'Petshop'))) saleSelect.value = saleProduct;
    const admissionSelect = $('#admission-form [name="petId"]');
    const currentPet = admissionSelect.value;
    admissionSelect.innerHTML = `<option value="">Selecciona paciente</option>${state.pets.map((pet) => `<option value="${escapeHtml(pet.id)}">${DEMO ? `${escapeHtml(patientDocumentId(pet))} · ` : ''}${escapeHtml(pet.name)} · ${escapeHtml(ownerFor(pet)?.name || '')}</option>`).join('')}`;
    if (state.pets.some((pet) => pet.id === currentPet)) admissionSelect.value = currentPet;
    updateCarePets();
    updateSettingsForm();
  }

  function updateCarePets() {
    const ownerId = $('#care-owner').value;
    const patientSelect = $('#care-pet');
    const current = patientSelect.value;
    const patients = state.pets.filter((pet) => pet.ownerId === ownerId);
    patientSelect.innerHTML = `<option value="">${ownerId ? 'Selecciona un paciente' : 'Primero selecciona cliente'}</option>${patients.map((pet) => `<option value="${escapeHtml(pet.id)}">${DEMO ? `${escapeHtml(patientDocumentId(pet))} · ` : ''}${escapeHtml(pet.name)} (${escapeHtml(pet.species)})</option>`).join('')}`;
    if (patients.some((pet) => pet.id === current)) patientSelect.value = current;
    updateCareTotal();
  }

  function renderDashboard() {
    const thisMonth = state.transactions.filter((item) => item.date.startsWith(monthKey()));
    const income = thisMonth.filter((item) => item.kind === 'income').reduce((sum, item) => sum + item.amount, 0);
    $('#metric-income').textContent = money(income);
    $('#metric-clients').textContent = state.owners.length;
    $('#metric-patients-note').textContent = `${state.pets.length} pacientes`;
    $('#metric-admissions').textContent = state.admissions.filter((item) => item.status === 'Internado').length;
    $('#metric-low-stock').textContent = state.products.filter((item) => item.stock <= item.minimum).length;
    $('#recent-body').innerHTML = sortLatest(state.transactions).slice(0, 8).map((item) => `<tr><td>${formatDate(item.date)}</td><td><span class="badge ${item.kind === 'expense' ? 'badge-warning' : ''}">${item.kind === 'income' ? 'Ingreso' : 'Egreso'}</span></td><td>${escapeHtml(item.description)}</td><td>${escapeHtml(item.contact || '—')}</td><td class="right">${money(item.amount)}</td></tr>`).join('') || emptyRow(5, 'Todavía no hay movimientos registrados.');
    renderCharts();
  }

  function renderCharts() {
    if (typeof Chart === 'undefined') return;
    const labels = [];
    const incomes = [];
    const expenses = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(today.getFullYear(), today.getMonth() - offset, 1);
      const period = monthKey(date);
      labels.push(date.toLocaleDateString('es-PE', { month: 'short' }));
      const items = state.transactions.filter((item) => item.date.startsWith(period));
      incomes.push(items.filter((item) => item.kind === 'income').reduce((sum, item) => sum + item.amount, 0));
      expenses.push(items.filter((item) => item.kind === 'expense').reduce((sum, item) => sum + item.amount, 0));
    }
    financeChart?.destroy();
    financeChart = new Chart($('#finance-chart'), {
      type: 'bar',
      data: { labels, datasets: [
        { label: 'Ingresos', data: incomes, backgroundColor: '#438b64', borderRadius: 4, maxBarThickness: 25 },
        { label: 'Egresos', data: expenses, backgroundColor: '#edbd70', borderRadius: 4, maxBarThickness: 25 },
      ] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
        scales: { x: { grid: { display: false }, ticks: { color: '#89958d', font: { size: 9 } } },
          y: { beginAtZero: true, grid: { color: '#edf1ee' }, ticks: { color: '#89958d', font: { size: 9 }, callback: (value) => `S/ ${value}` } } } },
    });
    const byCategory = state.transactions.filter((item) => item.kind === 'income' && item.date.startsWith(monthKey())).reduce((result, item) => {
      result[item.category] = (result[item.category] || 0) + item.amount;
      return result;
    }, {});
    const entries = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
    const colors = ['#438b64', '#edbd70', '#6c89a5', '#d98974', '#9676ad', '#77aaa3'];
    servicesChart?.destroy();
    servicesChart = new Chart($('#services-chart'), {
      type: 'doughnut',
      data: { labels: entries.length ? entries.map(([name]) => name) : ['Sin ingresos'],
        datasets: [{ data: entries.length ? entries.map(([, amount]) => amount) : [1], backgroundColor: entries.length ? entries.map((_, index) => colors[index % colors.length]) : ['#edf1ee'], borderWidth: 0 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: '69%', plugins: { legend: { display: false } } },
    });
    $('#services-legend').innerHTML = entries.slice(0, 6).map(([name], index) => `<span><i style="background:${colors[index % colors.length]}"></i>${escapeHtml(name)}</span>`).join('') || '<span>Sin ingresos en el mes</span>';
  }

  function renderOwnersAndPets() {
    const ownerQuery = $('#owner-search').value.trim().toLocaleLowerCase('es');
    const owners = state.owners.filter((owner) => `${owner.name} ${owner.phone} ${owner.email}`.toLocaleLowerCase('es').includes(ownerQuery));
    $('#owners-body').innerHTML = owners.map((owner) => `<tr><td><strong>${escapeHtml(owner.name)}</strong></td><td>${escapeHtml(owner.phone)}</td><td>${escapeHtml(owner.email || '—')}</td><td>${state.pets.filter((pet) => pet.ownerId === owner.id).length}</td><td class="actions-cell"><button class="table-action" data-edit-owner="${escapeHtml(owner.id)}">Editar</button><button class="table-action danger-action" data-delete-owner="${escapeHtml(owner.id)}">Eliminar</button></td></tr>`).join('') || emptyRow(5, 'No hay clientes que coincidan.');
    const petQuery = $('#patient-search').value.trim().toLocaleLowerCase('es');
    const pets = state.pets.filter((pet) => `${patientDocumentId(pet)} ${pet.name} ${pet.species} ${pet.breed} ${ownerFor(pet)?.name}`.toLocaleLowerCase('es').includes(petQuery));
    $('#patients-body').innerHTML = pets.map((pet) => `<tr>${DEMO ? `<td><strong>${escapeHtml(patientDocumentId(pet))}</strong></td>` : ''}<td><strong>${escapeHtml(pet.name)}</strong><small class="cell-subtitle">${escapeHtml(pet.notes || '')}</small></td><td>${escapeHtml(pet.species)}</td><td>${escapeHtml(pet.breed || '—')}</td><td>${escapeHtml(pet.age || '—')} · ${escapeHtml(pet.sex || '—')}</td><td>${escapeHtml(ownerFor(pet)?.name || 'Cliente eliminado')}</td><td class="actions-cell">${DEMO ? `<button class="table-action" data-view-history="${escapeHtml(pet.id)}">Historial</button>` : ''}<button class="table-action" data-edit-pet="${escapeHtml(pet.id)}">Editar</button><button class="table-action danger-action" data-delete-pet="${escapeHtml(pet.id)}">Eliminar</button></td></tr>`).join('') || emptyRow(DEMO ? 7 : 6, 'No hay pacientes que coincidan.');
  }

  function renderCare() {
    $('#care-body').innerHTML = sortLatest(state.care).slice(0, 35).map((item) => `<tr><td>${formatDate(item.date)}</td><td><strong>${escapeHtml(item.petName || petFor(item.petId)?.name || 'Paciente')}</strong><small class="cell-subtitle">${DEMO ? `${escapeHtml(item.petDocumentId || patientDocumentId(petFor(item.petId)) || '')} · ` : ''}${escapeHtml(item.ownerName || '')}</small></td><td>${escapeHtml(item.serviceName || item.category)}</td><td class="right">${money(item.total ?? item.amount)}</td><td><button class="table-action" data-print-care="${escapeHtml(item.id)}">${DEMO ? 'Boleta clínica' : 'Imprimir PDF'}</button></td></tr>`).join('') || emptyRow(5, 'Las atenciones registradas aparecerán aquí.');
    renderCareCart();
  }

  function renderCareCart() {
    $('#care-cart-body').innerHTML = careCart.map((line, index) => `<tr><td>${escapeHtml(line.name)}</td><td>${line.available}</td><td>${line.quantity}</td><td class="right">${money(line.unitPrice * line.quantity)}</td><td><button class="table-action danger-action" data-remove-care-product="${index}" aria-label="Quitar ${escapeHtml(line.name)}">Quitar</button></td></tr>`).join('') || emptyRow(5, 'Agrega medicamentos o insumos para incluirlos en el cobro.');
    updateCareTotal();
  }

  function updateCareTotal() {
    const serviceAmount = Number($('#care-service-amount').value) || 0;
    const pet = petFor($('#care-pet').value);
    const service = state.services.find((item) => item.id === $('#care-service').value);
    const charge = pet && service ? calculateCareCharge(pet, service, serviceAmount, careCart) : null;
    $('#care-total').textContent = money(charge?.total ?? serviceAmount + careCart.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0));
    $('#care-discount-note').textContent = !DEMO ? ''
      : charge
      ? charge.freeBath
        ? `Baño gratis aplicado · descuento total ${money(charge.discountAmount)}`
        : `Tarjeta veterinaria: 10% en servicio elegible y productos de farmacia · descuento ${money(charge.discountAmount)}`
      : 'Selecciona paciente y servicio para aplicar los beneficios de sus tarjetas.';
  }

  function renderServices() {
    $('#services-body').innerHTML = state.services.map((service) => `<tr><td><strong>${escapeHtml(service.name)}</strong></td><td>${escapeHtml(service.category)}</td><td>${escapeHtml(service.description || '—')}</td><td>${money(service.price)}</td><td class="actions-cell"><button class="table-action" data-edit-service="${escapeHtml(service.id)}">Editar</button><button class="table-action danger-action" data-delete-service="${escapeHtml(service.id)}">Eliminar</button></td></tr>`).join('') || emptyRow(5, 'Registra servicios para usarlos en las atenciones.');
  }

  function renderProducts() {
    const query = $('#product-search').value.trim().toLocaleLowerCase('es');
    const products = state.products.filter((item) => `${item.code} ${item.name} ${item.category}`.toLocaleLowerCase('es').includes(query));
    $('#products-body').innerHTML = products.map((item) => {
      const low = item.stock <= item.minimum;
      return `<tr><td>${escapeHtml(item.code)}</td><td><strong>${escapeHtml(item.name)}</strong></td><td>${escapeHtml(item.category)}</td><td><span class="badge ${productInventoryType(item) === 'Farmacia' ? 'badge-warning' : ''}">${productInventoryType(item)}</span></td><td>${item.stock}</td><td>${item.minimum}</td><td>${money(item.cost)}</td><td>${money(item.price)}</td><td><span class="badge ${low ? 'badge-warning' : ''}">${low ? 'Reponer' : 'Disponible'}</span></td><td class="actions-cell"><button class="table-action" data-edit-product="${escapeHtml(item.id)}">Editar</button><button class="table-action danger-action" data-delete-product="${escapeHtml(item.id)}">Eliminar</button></td></tr>`;
    }).join('') || emptyRow(10, 'No hay productos que coincidan.');
    $('#inventory-count').textContent = state.products.length;
    $('#inventory-alerts').textContent = state.products.filter((item) => item.stock <= item.minimum).length;
    $('#inventory-cost').textContent = money(state.products.reduce((sum, item) => sum + item.stock * item.cost, 0));
    $('#inventory-value').textContent = money(state.products.reduce((sum, item) => sum + item.stock * item.price, 0));
  }

  function renderCategories() {
    $('#categories-body').innerHTML = state.categories.map((category) => `<tr><td><strong>${escapeHtml(category.name)}</strong></td><td>${escapeHtml(category.description || '—')}</td><td>${state.products.filter((item) => item.category === category.name).length}</td><td class="actions-cell"><button class="table-action" data-edit-category="${escapeHtml(category.id)}">Editar</button><button class="table-action danger-action" data-delete-category="${escapeHtml(category.id)}">Eliminar</button></td></tr>`).join('') || emptyRow(4, 'No hay categorías registradas.');
  }

  function renderPurchasesAndSales() {
    $('#purchases-body').innerHTML = sortLatest(state.purchases).map((item) => `<tr><td>${formatDate(item.date)}</td><td>${escapeHtml(item.productName)}</td><td>${item.quantity}</td><td>${escapeHtml(item.supplier)}</td><td class="right">${money(item.total)}</td></tr>`).join('') || emptyRow(5, 'No hay compras registradas.');
    $('#sales-body').innerHTML = sortLatest(state.sales).map((item) => `<tr><td>${formatDate(item.date)}</td><td>${escapeHtml(item.productName)}</td><td>${item.quantity}</td><td>${escapeHtml(item.customer || '—')}</td><td class="right">${money(item.total)}</td>${DEMO ? `<td><button class="table-action" data-print-sale="${escapeHtml(item.id)}">Boleta petshop</button></td>` : ''}</tr>`).join('') || emptyRow(DEMO ? 6 : 5, 'No hay ventas registradas.');
  }

  function renderPatientHistory(query = '') {
    const normalized = query.trim().toLocaleLowerCase('es');
    const patient = state.pets.find((pet) => patientDocumentId(pet).toLocaleLowerCase('es') === normalized);
    const profile = $('#patient-history-profile');
    if (!normalized) {
      profile.innerHTML = '';
      $('#patient-history-body').innerHTML = emptyRow(7, 'Busca un paciente por su D.I. o código.');
      return;
    }
    if (!patient) {
      profile.innerHTML = '<p class="history-not-found">No se encontró un paciente con ese D.I. o código.</p>';
      $('#patient-history-body').innerHTML = emptyRow(7, 'Verifica el código e intenta nuevamente.');
      return;
    }
    const owner = ownerFor(patient);
    const entries = sortLatest([
      ...state.care.filter((item) => item.petId === patient.id).map((item) => ({ ...item, historyType: 'care' })),
      ...state.admissions.filter((item) => item.petId === patient.id).map((item) => ({
        ...item, historyType: 'hospitalization', serviceName: `Hospitalización · ${item.status}`,
        professional: '—', total: item.dailyRate * Math.max(1, item.billedDays),
        notes: `${item.notes || 'Internamiento'} · ${item.status}${item.dischargeDate ? ` · Alta ${formatDate(item.dischargeDate)}` : ''}`,
      })),
    ]);
    profile.innerHTML = `<div class="patient-profile"><div><p class="eyebrow">FICHA DEL PACIENTE</p><h3>${escapeHtml(patient.name)} <span>${escapeHtml(patientDocumentId(patient))}</span></h3><p>${escapeHtml(patient.species)} · ${escapeHtml(patient.breed || 'Raza no especificada')} · ${escapeHtml(patient.age || 'Edad no indicada')} · ${escapeHtml(patient.sex || 'Sexo no indicado')}</p><p><strong>Responsable:</strong> ${escapeHtml(owner?.name || 'Cliente eliminado')} · ${escapeHtml(owner?.phone || 'Sin teléfono')}</p><p><strong>Alergias / notas:</strong> ${escapeHtml(patient.notes || 'Sin notas registradas')}</p></div><strong class="history-count">${entries.length} registros clínicos</strong></div>`;
    $('#patient-history-body').innerHTML = entries.map((item) => {
      const medications = item.historyType === 'hospitalization'
        ? `${Math.max(1, item.billedDays)} día(s) · ${money(item.dailyRate)} por día`
        : (item.medications || []).map((line) => `${escapeHtml(line.name)} × ${line.quantity}`).join(', ') || 'Sin productos';
      const receipt = item.historyType === 'care' ? `<button class="table-action" data-print-care="${escapeHtml(item.id)}">Boleta</button>` : '—';
      return `<tr><td>${formatDate(item.date)}</td><td>${escapeHtml(item.serviceName || item.category || 'Atención')}</td><td>${escapeHtml(item.professional || '—')}</td><td>${escapeHtml(item.notes || 'Sin observaciones')}</td><td>${medications}</td><td class="right">${money(item.total ?? item.amount)}</td><td>${receipt}</td></tr>`;
    }).join('') || emptyRow(7, 'Este paciente aún no tiene atenciones registradas.');
  }

  function renderDiscountCards() {
    const query = $('#discount-search').value.trim().toLocaleLowerCase('es');
    const patients = state.pets.filter((pet) => `${patientDocumentId(pet)} ${pet.name} ${ownerFor(pet)?.name || ''}`.toLocaleLowerCase('es').includes(query));
    $('#discounts-body').innerHTML = patients.map((pet) => {
      const card = pet.bathCard || { stamps: 0, freeBaths: 0 };
      const stamps = Math.max(0, Math.min(9, Number(card.stamps) || 0));
      const freeBaths = Math.max(0, Number(card.freeBaths) || 0);
      return `<tr><td><strong>${escapeHtml(patientDocumentId(pet))}</strong></td><td>${escapeHtml(pet.name)}</td><td>${escapeHtml(ownerFor(pet)?.name || '—')}</td><td><span class="badge">10% activo</span></td><td><div class="stamp-progress" aria-label="${stamps} de 10 baños"><span style="width:${stamps * 10}%"></span></div><small>${stamps} / 10 sellos</small></td><td>${freeBaths ? `<span class="badge">${freeBaths} disponible(s)</span>` : '—'}</td></tr>`;
    }).join('') || emptyRow(6, 'No hay tarjetas que coincidan.');
  }

  function transactionsForMonth(month) {
    return sortLatest(state.transactions.filter((item) => !month || item.date.startsWith(month)));
  }

  function renderSummary() {
    const month = $('#summary-month').value || monthKey();
    const transactions = transactionsForMonth(month);
    const income = transactions.filter((item) => item.kind === 'income').reduce((sum, item) => sum + item.amount, 0);
    const purchases = transactions.filter((item) => item.kind === 'expense' && item.category === 'Compra de productos').reduce((sum, item) => sum + item.amount, 0);
    const expenses = transactions.filter((item) => item.kind === 'expense' && item.category !== 'Compra de productos').reduce((sum, item) => sum + item.amount, 0);
    $('#summary-income').textContent = money(income);
    $('#summary-purchases').textContent = money(purchases);
    $('#summary-expenses').textContent = money(expenses);
    $('#summary-net').textContent = money(income - purchases - expenses);
    $('#finance-summary').innerHTML = [
      ['Ingresos', income], ['Compras de productos', purchases], ['Otros gastos', expenses],
    ].map(([label, amount]) => `<div class="finance-row"><span>${label}</span><strong>${money(amount)}</strong></div>`).join('') +
      `<div class="finance-row total"><span>Resultado operativo</span><strong>${money(income - purchases - expenses)}</strong></div>`;
    $('#summary-body').innerHTML = transactions.map((item) => `<tr><td>${formatDate(item.date)}</td><td><span class="badge ${item.kind === 'expense' ? 'badge-warning' : ''}">${item.kind === 'income' ? 'Ingreso' : 'Egreso'}</span></td><td>${escapeHtml(item.category)}</td><td>${escapeHtml(item.description)}</td><td>${escapeHtml(item.contact || '—')}</td><td class="right">${money(item.amount)}</td></tr>`).join('') || emptyRow(6, 'No hay movimientos en este periodo.');
  }

  function renderAdmissions() {
    $('#admissions-body').innerHTML = sortLatest(state.admissions).map((item) => {
      const pet = petFor(item.petId);
      const button = item.status === 'Internado' ? `<button class="table-action" data-discharge="${escapeHtml(item.id)}">Registrar alta</button>` : '—';
      return `<tr><td><strong>${escapeHtml(item.petName || pet?.name || 'Paciente')}</strong><small class="cell-subtitle">${escapeHtml(item.ownerName || ownerFor(pet)?.name || '')}</small></td><td>${formatDate(item.date)}</td><td>${escapeHtml(item.notes)}</td><td>${money(item.dailyRate)}</td><td><span class="badge ${item.status === 'Internado' ? 'badge-warning' : 'badge-closed'}">${escapeHtml(item.status)}</span></td><td>${button}</td></tr>`;
    }).join('') || emptyRow(6, 'No hay hospitalizaciones registradas.');
  }

  function renderAll() {
    updateSelects();
    renderDashboard();
    renderOwnersAndPets();
    renderCare();
    renderPatientHistory($('#patient-history-code').value);
    renderDiscountCards();
    renderServices();
    renderProducts();
    renderCategories();
    renderPurchasesAndSales();
    renderAdmissions();
    renderSummary();
  }

  function resetForm(form, title, initialTitle, cancelButton) {
    form.reset();
    form.elements.id.value = '';
    $(`#${title}`).textContent = initialTitle;
    $(`#${cancelButton}`).classList.add('hidden');
  }

  function openOwnerDialog(owner = null, afterOwner = false) {
    const form = $('#owner-form');
    form.reset();
    form.elements.id.value = owner?.id || '';
    form.elements.name.value = owner?.name || '';
    form.elements.phone.value = owner?.phone || '';
    form.elements.email.value = owner?.email || '';
    $('#owner-dialog-title').textContent = owner ? 'Editar cliente' : 'Registrar cliente';
    openPetAfterOwner = afterOwner;
    $('#owner-dialog').showModal();
  }

  function openPetDialog(pet = null, ownerId = '') {
    const form = $('#pet-form');
    form.reset();
    updateSelects();
    form.elements.id.value = pet?.id || '';
    form.elements.ownerId.value = pet?.ownerId || ownerId || $('#care-owner').value || '';
    form.elements.documentId.value = DEMO ? pet ? patientDocumentId(pet) : nextPatientCode() : '';
    form.elements.name.value = pet?.name || '';
    form.elements.species.value = pet?.species || 'Perro';
    form.elements.sex.value = pet?.sex || '';
    form.elements.breed.value = pet?.breed || '';
    form.elements.age.value = pet?.age || '';
    form.elements.notes.value = pet?.notes || '';
    $('#pet-dialog-title').textContent = pet ? 'Editar paciente' : 'Registrar paciente';
    $('#pet-dialog').showModal();
  }

  function bindDialogAndClientForms() {
    $$('[data-close-dialog]').forEach((button) => button.addEventListener('click', () => $(`#${button.dataset.closeDialog}`).close()));
    $('#open-owner-dialog').addEventListener('click', () => openOwnerDialog());
    $('#open-pet-dialog').addEventListener('click', () => {
      if (!state.owners.length) return openOwnerDialog(null, true);
      openPetDialog();
    });
    $('#care-new-owner').addEventListener('click', () => openOwnerDialog(null, true));
    $('#care-new-pet').addEventListener('click', () => {
      if (!state.owners.length) return openOwnerDialog(null, true);
      if (!$('#care-owner').value) return showStatus('Selecciona el cliente responsable antes de registrar la mascota.', 'error');
      openPetDialog(null, $('#care-owner').value);
    });
    $('#owner-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      const id = data.get('id');
      const record = { name: data.get('name').trim(), phone: data.get('phone').trim(), email: data.get('email').trim() };
      let ownerId = id;
      if (id) Object.assign(state.owners.find((owner) => owner.id === id), record);
      else {
        ownerId = makeId('cli');
        state.owners.push({ id: ownerId, ...record });
      }
      $('#owner-dialog').close();
      persist();
      $('#care-owner').value = ownerId;
      updateCarePets();
      if (openPetAfterOwner) openPetDialog(null, ownerId);
      openPetAfterOwner = false;
      showStatus(id ? 'Cliente actualizado.' : 'Cliente registrado.');
    });
    $('#pet-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      const id = data.get('id');
      const owner = state.owners.find((item) => item.id === data.get('ownerId'));
      if (!owner) return showStatus('Selecciona un cliente responsable válido.', 'error');
      const documentId = DEMO ? String(data.get('documentId') || '').trim().toLocaleUpperCase('es') : '';
      if (DEMO && !documentId) return showStatus('Ingresa el D.I. o código del paciente.', 'error');
      if (DEMO && state.pets.some((pet) => patientDocumentId(pet).toLocaleLowerCase('es') === documentId.toLocaleLowerCase('es') && pet.id !== id)) return showStatus('Ese D.I. o código ya está asignado a otro paciente.', 'error');
      const record = {
        ownerId: owner.id, ...(DEMO ? { documentId } : {}), name: data.get('name').trim(), species: data.get('species'),
        sex: data.get('sex'), breed: data.get('breed').trim(), age: data.get('age').trim(),
        notes: data.get('notes').trim(),
      };
      let petId = id;
      if (id) Object.assign(state.pets.find((pet) => pet.id === id), record);
      else {
        petId = makeId('pac');
        state.pets.push({ id: petId, ...(DEMO ? { bathCard: { stamps: 0, freeBaths: 0, paidBaths: 0 } } : {}), ...record });
      }
      $('#pet-dialog').close();
      persist();
      $('#care-owner').value = owner.id;
      updateCarePets();
      $('#care-pet').value = petId;
      showStatus(id ? 'Paciente actualizado.' : 'Paciente registrado y seleccionado en la atención.');
    });
  }

  function bindCatalogForms() {
    $('#service-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      const price = Number(data.get('price'));
      if (!Number.isFinite(price) || price < 0) return showStatus('Ingresa una tarifa válida.', 'error');
      const record = { name: data.get('name').trim(), category: data.get('category'), price, description: data.get('description').trim() };
      const id = data.get('id');
      if (id) Object.assign(state.services.find((item) => item.id === id), record);
      else state.services.push({ id: makeId('srv'), ...record });
      resetForm(form, 'service-form-title', 'Registrar servicio', 'cancel-service-edit');
      persist();
      showStatus(id ? 'Servicio actualizado.' : 'Servicio agregado al catálogo.');
    });
    $('#cancel-service-edit').addEventListener('click', () => resetForm($('#service-form'), 'service-form-title', 'Registrar servicio', 'cancel-service-edit'));

    $('#category-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      const name = data.get('name').trim();
      const id = data.get('id');
      if (state.categories.some((item) => item.name.toLocaleLowerCase() === name.toLocaleLowerCase() && item.id !== id)) return showStatus('Ya existe una categoría con ese nombre.', 'error');
      const record = { name, description: data.get('description').trim() };
      if (id) {
        const category = state.categories.find((item) => item.id === id);
        const oldName = category.name;
        Object.assign(category, record);
        state.products.filter((product) => product.category === oldName).forEach((product) => { product.category = record.name; });
      }
      else state.categories.push({ id: makeId('cat'), ...record });
      resetForm(form, 'category-form-title', 'Nueva categoría', 'cancel-category-edit');
      persist();
      showStatus(id ? 'Categoría actualizada.' : 'Categoría creada.');
    });
    $('#cancel-category-edit').addEventListener('click', () => resetForm($('#category-form'), 'category-form-title', 'Nueva categoría', 'cancel-category-edit'));

    $('#product-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      const id = data.get('id');
      const stock = Number(data.get('stock'));
      const minimum = Number(data.get('minimum'));
      const cost = Number(data.get('cost'));
      const price = Number(data.get('price'));
      if ([stock, minimum, cost, price].some((value) => !Number.isFinite(value) || value < 0) || price === 0 || !state.categories.some((item) => item.name === data.get('category'))) return showStatus('Revisa la categoría, el stock y los precios.', 'error');
      const code = data.get('code').trim() || (id ? productFor(id).code : `VET-${String(state.products.length + 1).padStart(4, '0')}`);
      if (state.products.some((item) => item.code.toLowerCase() === code.toLowerCase() && item.id !== id)) return showStatus('Ese código de producto ya está registrado.', 'error');
      const record = { code, name: data.get('name').trim(), category: data.get('category'), stock, minimum, cost, price };
      if (id) Object.assign(productFor(id), record);
      else state.products.push({ id: makeId('prd'), ...record });
      resetForm(form, 'product-form-title', 'Registrar producto', 'cancel-product-edit');
      persist();
      showStatus(id ? 'Producto actualizado.' : 'Producto agregado al inventario.');
    });
    $('#cancel-product-edit').addEventListener('click', () => resetForm($('#product-form'), 'product-form-title', 'Registrar producto', 'cancel-product-edit'));
  }

  function bindAttentionAndTransactions() {
    $('#care-owner').addEventListener('change', updateCarePets);
    $('#care-service').addEventListener('change', () => {
      const service = state.services.find((item) => item.id === $('#care-service').value);
      if (service) $('#care-service-amount').value = service.price;
      updateCareTotal();
    });
    $('#care-service-amount').addEventListener('input', updateCareTotal);
    $('#care-pet').addEventListener('change', updateCareTotal);
    $('#add-care-product').addEventListener('click', () => {
      const product = productFor($('#care-product').value);
      const quantity = Number($('#care-product-quantity').value);
      if (!product || !Number.isInteger(quantity) || quantity < 1) return showStatus('Selecciona un producto y una cantidad válida.', 'error');
      const currentQuantity = careCart.find((line) => line.productId === product.id)?.quantity || 0;
      if (currentQuantity + quantity > product.stock) return showStatus(`Stock insuficiente de ${product.name}; disponible: ${product.stock}.`, 'error');
      const existing = careCart.find((line) => line.productId === product.id);
      if (existing) existing.quantity += quantity;
      else careCart.push({ productId: product.id, name: product.name, available: product.stock, quantity, unitPrice: product.price });
      $('#care-product-quantity').value = '1';
      renderCareCart();
    });
    $('#care-cart-body').addEventListener('click', (event) => {
      const button = event.target.closest('[data-remove-care-product]');
      if (!button) return;
      careCart.splice(Number(button.dataset.removeCareProduct), 1);
      renderCareCart();
    });
    $('#care-form').addEventListener('reset', () => {
      careCart = [];
      window.setTimeout(() => { renderCareCart(); $('#care-service-amount').value = ''; }, 0);
    });
    $('#care-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      const pet = petFor(data.get('petId'));
      const service = state.services.find((item) => item.id === data.get('serviceId'));
      const serviceAmount = Number(data.get('serviceAmount'));
      if (!pet || !service || !Number.isFinite(serviceAmount) || serviceAmount < 0) return showStatus('Completa cliente, paciente, servicio e importe.', 'error');
      for (const line of careCart) {
        const product = productFor(line.productId);
        if (!product || product.stock < line.quantity) return showStatus(`Stock insuficiente de ${line.name}; actualiza la atención antes de guardar.`, 'error');
      }
      const owner = ownerFor(pet);
      const medications = careCart.map((line) => ({
        productId: line.productId, name: line.name, quantity: line.quantity, unitPrice: line.unitPrice,
      }));
      const charge = calculateCareCharge(pet, service, serviceAmount, careCart);
      const total = charge.total;
      let earnedFreeBath = false;
      if (DEMO && isBathService(service)) {
        const bathCard = pet.bathCard || (pet.bathCard = { stamps: 0, freeBaths: 0, paidBaths: 0 });
        if (charge.freeBath) bathCard.freeBaths -= 1;
        else {
          bathCard.stamps += bathCard.paidBaths === 0 ? 2 : 1;
          bathCard.paidBaths += 1;
          while (bathCard.stamps >= 10) {
            bathCard.stamps -= 10;
            bathCard.freeBaths += 1;
            earnedFreeBath = true;
          }
        }
      }
      const record = {
        id: makeId('ate'), ownerId: owner?.id, ownerName: owner?.name || '',
        petId: pet.id, petDocumentId: patientDocumentId(pet), petName: pet.name,
        serviceId: service.id, serviceName: service.name,
        category: service.category, serviceAmount, medications, total,
        discountAmount: charge.discountAmount, bathCardFreeBath: charge.freeBath,
        date: data.get('date'), professional: data.get('professional').trim(),
        notes: data.get('notes').trim(),
      };
      medications.forEach((line) => { productFor(line.productId).stock -= line.quantity; });
      state.care.push(record);
      addTransaction({
        kind: 'income', category: service.category,
        description: `${service.name}${medications.length ? ` + ${medications.length} producto(s)` : ''} · ${pet.name}`,
        contact: owner?.name || '', amount: total, date: record.date, referenceId: record.id,
      });
      form.reset();
      persist();
      showStatus(`Atención cobrada por ${money(total)}. Se actualizaron las existencias de medicamentos.${earnedFreeBath ? ' ¡El paciente ganó un baño gratis!' : ''}`);
    });

    $('#admission-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const pet = petFor(data.get('petId'));
      const dailyRate = Number(data.get('dailyRate'));
      if (!pet || !Number.isFinite(dailyRate) || dailyRate <= 0) return showStatus('Selecciona paciente e ingresa una tarifa diaria válida.', 'error');
      const owner = ownerFor(pet);
      const record = {
        id: makeId('hos'), ownerId: owner?.id || '', petId: pet.id, petName: pet.name, ownerName: owner?.name || '',
        date: data.get('date'), dailyRate, notes: data.get('notes').trim(),
        status: 'Internado', billedDays: 1,
      };
      state.admissions.push(record);
      addTransaction({ kind: 'income', category: 'Hospitalización', description: `Hospitalización · ${pet.name} (1 día)`, contact: owner?.name, amount: dailyRate, date: record.date, referenceId: record.id });
      event.currentTarget.reset();
      event.currentTarget.elements.date.value = dateValue(today);
      persist();
      showStatus('Hospitalización registrada y primera tarifa diaria agregada a ingresos.');
    });

    $('#purchase-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const product = productFor(data.get('productId'));
      const quantity = Number(data.get('quantity'));
      const unitCost = Number(data.get('unitCost'));
      if (!product || !Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(unitCost) || unitCost < 0) return showStatus('Revisa producto, cantidad y costo unitario.', 'error');
      const record = {
        id: makeId('com'), productId: product.id, productName: product.name,
        quantity, unitCost, total: quantity * unitCost, supplier: data.get('supplier').trim(), date: data.get('date'),
      };
      product.stock += quantity;
      product.cost = unitCost;
      state.purchases.push(record);
      addTransaction({ kind: 'expense', category: 'Compra de productos', description: `${product.name} · ${quantity} un.`, contact: record.supplier, amount: record.total, date: record.date, referenceId: record.id });
      event.currentTarget.reset();
      event.currentTarget.elements.date.value = dateValue(today);
      persist();
      showStatus('Compra registrada; se actualizaron stock y egresos.');
    });

    $('#sale-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const product = productFor(data.get('productId'));
      const quantity = Number(data.get('quantity'));
      if (!product || !Number.isInteger(quantity) || quantity < 1) return showStatus('Selecciona un producto y una cantidad válida.', 'error');
      if (DEMO && productInventoryType(product) !== 'Petshop') return showStatus('En la demo, los productos de farmacia se agregan desde Atención integral.', 'error');
      if (quantity > product.stock) return showStatus(`Stock insuficiente: quedan ${product.stock} unidades.`, 'error');
      const record = {
        id: makeId('vta'), productId: product.id, productName: product.name, quantity,
        unitPrice: product.price, total: product.price * quantity,
        customer: data.get('customer').trim(), date: data.get('date'),
      };
      product.stock -= quantity;
      state.sales.push(record);
      addTransaction({ kind: 'income', category: 'Petshop', description: `${product.name} · ${quantity} un.`, contact: record.customer, amount: record.total, date: record.date, referenceId: record.id });
      event.currentTarget.reset();
      event.currentTarget.elements.date.value = dateValue(today);
      persist();
      showStatus('Venta registrada y stock actualizado.');
    });
  }

  function bindOtherExpenses() {
    $('#expense-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const amount = Number(data.get('amount'));
      if (!Number.isFinite(amount) || amount <= 0) return showStatus('Ingresa un importe válido.', 'error');
      addTransaction({
        kind: 'expense', category: data.get('category'), description: data.get('description').trim(),
        contact: 'Administración', amount, date: data.get('date'),
      });
      event.currentTarget.reset();
      event.currentTarget.elements.date.value = dateValue(today);
      persist();
      showStatus('Gasto agregado al resumen financiero.');
    });
  }

  function bindExpensesAndHospitalization() {
    $('#admissions-body').addEventListener('click', (event) => {
      const button = event.target.closest('[data-discharge]');
      if (!button) return;
      const admission = state.admissions.find((item) => item.id === button.dataset.discharge);
      if (!admission || admission.status !== 'Internado') return;
      const start = new Date(`${admission.date}T12:00:00`);
      const days = Math.max(1, Math.ceil((today - start) / 86400000));
      const extraDays = Math.max(0, days - admission.billedDays);
      admission.status = 'Alta';
      admission.dischargeDate = dateValue(today);
      if (extraDays) addTransaction({
        kind: 'income', category: 'Hospitalización',
        description: `Hospitalización · ${admission.petName} (${extraDays} días adicionales)`,
        contact: admission.ownerName, amount: extraDays * admission.dailyRate, referenceId: admission.id,
      });
      persist();
      showStatus(extraDays ? `Alta registrada; se añadieron ${extraDays} días al cobro.` : 'Alta registrada.');
    });
  }

  function bindCrudTables() {
    $('#owners-body').addEventListener('click', (event) => {
      const edit = event.target.closest('[data-edit-owner]');
      const remove = event.target.closest('[data-delete-owner]');
      if (edit) openOwnerDialog(state.owners.find((owner) => owner.id === edit.dataset.editOwner));
      if (remove) {
        const owner = state.owners.find((item) => item.id === remove.dataset.deleteOwner);
        if (state.pets.some((pet) => pet.ownerId === owner.id)) return showStatus('No se puede eliminar: primero reasigna o elimina las mascotas de este cliente.', 'error');
        if (!window.confirm(`¿Eliminar al cliente ${owner.name}?`)) return;
        state.owners = state.owners.filter((item) => item.id !== owner.id);
        persist();
        showStatus('Cliente eliminado.');
      }
    });
    $('#patients-body').addEventListener('click', (event) => {
      const edit = event.target.closest('[data-edit-pet]');
      const remove = event.target.closest('[data-delete-pet]');
      if (edit) openPetDialog(petFor(edit.dataset.editPet));
      if (remove) {
        const pet = petFor(remove.dataset.deletePet);
        if (state.admissions.some((item) => item.petId === pet.id && item.status === 'Internado')) return showStatus('Da de alta al paciente antes de eliminar su ficha.', 'error');
        if (!window.confirm(`¿Eliminar la ficha de ${pet.name}? Sus atenciones anteriores conservarán el nombre guardado.`)) return;
        state.pets = state.pets.filter((item) => item.id !== pet.id);
        persist();
        showStatus('Ficha de paciente eliminada.');
      }
    });
    $('#services-body').addEventListener('click', (event) => {
      const edit = event.target.closest('[data-edit-service]');
      const remove = event.target.closest('[data-delete-service]');
      const form = $('#service-form');
      if (edit) {
        const service = state.services.find((item) => item.id === edit.dataset.editService);
        form.elements.id.value = service.id;
        form.elements.name.value = service.name;
        form.elements.category.value = service.category;
        form.elements.price.value = service.price;
        form.elements.description.value = service.description || '';
        $('#service-form-title').textContent = 'Editar servicio';
        $('#cancel-service-edit').classList.remove('hidden');
        form.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      if (remove) {
        const service = state.services.find((item) => item.id === remove.dataset.deleteService);
        if (state.care.some((item) => item.serviceId === service.id)) return showStatus('No se puede eliminar un servicio utilizado en atenciones históricas.', 'error');
        if (!window.confirm(`¿Eliminar el servicio "${service.name}"?`)) return;
        state.services = state.services.filter((item) => item.id !== service.id);
        persist();
        showStatus('Servicio eliminado.');
      }
    });
    $('#categories-body').addEventListener('click', (event) => {
      const edit = event.target.closest('[data-edit-category]');
      const remove = event.target.closest('[data-delete-category]');
      const form = $('#category-form');
      if (edit) {
        const category = state.categories.find((item) => item.id === edit.dataset.editCategory);
        form.elements.id.value = category.id;
        form.elements.name.value = category.name;
        form.elements.description.value = category.description || '';
        $('#category-form-title').textContent = 'Editar categoría';
        $('#cancel-category-edit').classList.remove('hidden');
      }
      if (remove) {
        const category = state.categories.find((item) => item.id === remove.dataset.deleteCategory);
        if (state.products.some((item) => item.category === category.name)) return showStatus('Reasigna los productos de esta categoría antes de eliminarla.', 'error');
        if (!window.confirm(`¿Eliminar la categoría "${category.name}"?`)) return;
        state.categories = state.categories.filter((item) => item.id !== category.id);
        persist();
        showStatus('Categoría eliminada.');
      }
    });
    $('#products-body').addEventListener('click', (event) => {
      const edit = event.target.closest('[data-edit-product]');
      const remove = event.target.closest('[data-delete-product]');
      const form = $('#product-form');
      if (edit) {
        const product = productFor(edit.dataset.editProduct);
        Object.entries({ id: product.id, code: product.code, name: product.name, category: product.category, stock: product.stock, minimum: product.minimum, cost: product.cost, price: product.price }).forEach(([key, value]) => { form.elements[key].value = value; });
        $('#product-form-title').textContent = 'Editar producto';
        $('#cancel-product-edit').classList.remove('hidden');
        form.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      if (remove) {
        const product = productFor(remove.dataset.deleteProduct);
        const usedInCare = state.care.some((item) => item.medications.some((line) => line.productId === product.id));
        if (usedInCare || state.sales.some((item) => item.productId === product.id) || state.purchases.some((item) => item.productId === product.id)) return showStatus('No se puede eliminar: el producto tiene movimientos históricos.', 'error');
        if (!window.confirm(`¿Eliminar "${product.name}" del inventario?`)) return;
        state.products = state.products.filter((item) => item.id !== product.id);
        persist();
        showStatus('Producto eliminado.');
      }
    });
  }

  function printCareReceipt(id) {
    const item = state.care.find((entry) => entry.id === id);
    if (!item) return;
    const medicationRows = (item.medications || []).map((line) => `<tr><td>${escapeHtml(line.name)}</td><td>${line.quantity}</td><td>${money(line.unitPrice)}</td><td>${money(line.quantity * line.unitPrice)}</td></tr>`).join('');
    const discountRow = Number(item.discountAmount) > 0
      ? `<tr><td colspan="3">${item.bathCardFreeBath ? 'Baño gratis de tarjeta' : 'Descuento de tarjeta'}</td><td>−${money(item.discountAmount)}</td></tr>`
      : '';
    $('#receipt-print').innerHTML = `
      <div class="receipt">
        <p class="receipt-kicker">BOLETA INTERNA · ATENCIÓN VETERINARIA</p>
        <h1>${DEMO ? 'Inventario Demo - Veterinaria' : 'Gestión Veterinaria'}</h1>
        <p class="receipt-note">${DEMO ? 'Documento de demostración' : 'Documento de control interno'} · No es comprobante tributario electrónico</p>
        <hr>
        <div class="receipt-meta"><span><strong>Número:</strong> ${escapeHtml(item.id)}</span><span><strong>Fecha:</strong> ${formatDate(item.date)}</span></div>
        <p><strong>Cliente:</strong> ${escapeHtml(item.ownerName || '—')}</p>
        <p><strong>Paciente:</strong> ${escapeHtml(item.petName || '—')}${DEMO ? ` · <strong>D.I. / Código:</strong> ${escapeHtml(item.petDocumentId || patientDocumentId(petFor(item.petId)) || '—')}` : ''}</p>
        <p><strong>Profesional:</strong> ${escapeHtml(item.professional || '—')}</p>
        <p><strong>Motivo / observaciones:</strong> ${escapeHtml(item.notes || '—')}</p>
        <table><thead><tr><th>Concepto</th><th>Cant.</th><th>Precio</th><th>Total</th></tr></thead><tbody>
          <tr><td>${escapeHtml(item.serviceName)}</td><td>1</td><td>${money(item.serviceAmount)}</td><td>${money(item.serviceAmount)}</td></tr>
          ${medicationRows}
          ${discountRow}
        </tbody><tfoot><tr><th colspan="3">TOTAL ATENCIÓN</th><th>${money(item.total)}</th></tr></tfoot></table>
        <p class="receipt-thanks">Gracias por confiar en nuestro equipo veterinario.</p>
      </div>`;
    window.print();
  }

  function printSaleReceipt(id) {
    const item = state.sales.find((entry) => entry.id === id);
    if (!item) return;
    $('#receipt-print').innerHTML = `
      <div class="receipt">
        <p class="receipt-kicker">BOLETA INTERNA · PETSHOP</p>
        <h1>${DEMO ? 'Inventario Demo - Veterinaria' : 'Gestión Veterinaria'}</h1>
        <p class="receipt-note">${DEMO ? 'Documento de demostración' : 'Documento de control interno'} · No es comprobante tributario electrónico</p>
        <hr>
        <div class="receipt-meta"><span><strong>Número:</strong> ${escapeHtml(item.id)}</span><span><strong>Fecha:</strong> ${formatDate(item.date)}</span></div>
        <p><strong>Cliente:</strong> ${escapeHtml(item.customer || 'Público general')}</p>
        <table><thead><tr><th>Producto</th><th>Cant.</th><th>Precio unitario</th><th>Total</th></tr></thead><tbody>
          <tr><td>${escapeHtml(item.productName)}</td><td>${item.quantity}</td><td>${money(item.unitPrice)}</td><td>${money(item.total)}</td></tr>
        </tbody><tfoot><tr><th colspan="3">TOTAL PETSHOP</th><th>${money(item.total)}</th></tr></tfoot></table>
        <p class="receipt-thanks">Gracias por tu compra.</p>
      </div>`;
    window.print();
  }

  function csvCell(value) {
    let text = String(value ?? '');
    if (/^[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  }

  function downloadCsv(filename, headers, rows) {
    const content = [headers, ...rows].map((row) => row.map(csvCell).join(';')).join('\r\n');
    const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function exportProducts() {
    downloadCsv('inventario-veterinaria.csv',
      ['Código', 'Producto', 'Categoría', 'Inventario', 'Stock', 'Stock mínimo', 'Costo unitario', 'Precio de venta'],
      state.products.map((item) => [item.code, item.name, item.category, productInventoryType(item), item.stock, item.minimum, item.cost.toFixed(2), item.price.toFixed(2)]));
  }

  function exportServices() {
    downloadCsv('servicios-veterinaria.csv', ['Nombre', 'Categoría', 'Descripción', 'Tarifa base'],
      state.services.map((item) => [item.name, item.category, item.description, item.price.toFixed(2)]));
  }

  function bindExports() {
    $('#export-data').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), ...state }, null, 2)], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `veterinaria-respaldo-${monthKey()}.json`;
      link.click();
      URL.revokeObjectURL(link.href);
      showStatus('Respaldo JSON descargado.');
    });
    $('#export-products').addEventListener('click', () => { exportProducts(); showStatus('Inventario CSV listo para Excel.'); });
    $('#export-services').addEventListener('click', () => { exportServices(); showStatus('Catálogo de servicios CSV listo para Excel.'); });
    $('#report-products').addEventListener('click', exportProducts);
    $('#report-services').addEventListener('click', exportServices);
    $('#export-patients').addEventListener('click', () => {
      downloadCsv('clientes-pacientes-veterinaria.csv',
        [...(DEMO ? ['D.I. / Código'] : []), 'Cliente', 'Teléfono', 'Correo', 'Paciente', 'Especie', 'Raza', 'Edad', 'Sexo', 'Notas'],
        state.pets.map((pet) => {
          const owner = ownerFor(pet);
          return [...(DEMO ? [patientDocumentId(pet)] : []), owner?.name, owner?.phone, owner?.email, pet.name, pet.species, pet.breed, pet.age, pet.sex, pet.notes];
        }));
      showStatus('Clientes y pacientes CSV listos para Excel.');
    });
    const exportPeriod = (filename) => {
      const month = $('#report-month').value || $('#summary-month').value || monthKey();
      downloadCsv(filename,
        ['Fecha', 'Tipo', 'Categoría', 'Detalle', 'Cliente o proveedor', 'Importe'],
        transactionsForMonth(month).map((item) => [item.date, item.kind === 'income' ? 'Ingreso' : 'Egreso', item.category, item.description, item.contact, item.amount.toFixed(2)]));
    };
    $('#export-summary').addEventListener('click', () => {
      exportPeriod(`resumen-veterinaria-${$('#summary-month').value || monthKey()}.csv`);
      showStatus('Resumen financiero CSV listo para Excel.');
    });
    $('#export-report').addEventListener('click', () => {
      exportPeriod(`movimientos-veterinaria-${$('#report-month').value || monthKey()}.csv`);
      showStatus('Reporte de movimientos CSV listo para Excel.');
    });
    $('#care-body').addEventListener('click', (event) => {
      const button = event.target.closest('[data-print-care]');
      if (button) printCareReceipt(button.dataset.printCare);
    });
    $('#patient-history-body').addEventListener('click', (event) => {
      const button = event.target.closest('[data-print-care]');
      if (button) printCareReceipt(button.dataset.printCare);
    });
    $('#sales-body').addEventListener('click', (event) => {
      const button = event.target.closest('[data-print-sale]');
      if (button) printSaleReceipt(button.dataset.printSale);
    });
    $('#patients-body').addEventListener('click', (event) => {
      const button = event.target.closest('[data-view-history]');
      if (!button) return;
      const pet = petFor(button.dataset.viewHistory);
      if (!pet) return;
      $('#patient-history-code').value = patientDocumentId(pet);
      setView('historial');
      renderPatientHistory($('#patient-history-code').value);
    });
  }

  function updateSettingsForm() {
    const settings = configuredSettings();
    $('#settings-form').elements.url.value = settings.url || '';
    $('#settings-form').elements.apiKey.value = settings.apiKey || '';
    $('#sync-state').textContent = settings.url
      ? settings.lastSyncedAt
        ? `Google Sheets conectado. Sincronización activa · último respaldo ${settings.lastSyncedAt}.`
        : 'Conexión configurada sin respaldo inicial. Elige subir los datos locales o restaurar la hoja.'
      : 'Almacenamiento local activo; configura la URL de Apps Script para sincronizar entre dispositivos.';
  }

  function jsonpRequest(action) {
    const settings = configuredSettings();
    if (!settings.url || !settings.apiKey) return Promise.reject(new Error('Guarda primero la URL y la clave de Google Sheets.'));
    return new Promise((resolve, reject) => {
      const callbackName = `vetSheetsCallback_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const script = document.createElement('script');
      const url = new URL(settings.url);
      url.searchParams.set('action', action);
      url.searchParams.set('key', settings.apiKey);
      url.searchParams.set('callback', callbackName);
      url.searchParams.set('_', String(Date.now()));
      const timeout = window.setTimeout(() => {
        delete window[callbackName];
        script.remove();
        reject(new Error('Google Sheets no respondió a tiempo.'));
      }, 15000);
      window[callbackName] = (result) => {
        window.clearTimeout(timeout);
        delete window[callbackName];
        script.remove();
        if (!result?.ok) return reject(new Error(result?.error || 'Google Sheets rechazó la solicitud.'));
        resolve(result);
      };
      script.onerror = () => {
        window.clearTimeout(timeout);
        delete window[callbackName];
        script.remove();
        reject(new Error('No fue posible conectar con Apps Script. Revisa la URL, el despliegue y la conexión.'));
      };
      script.src = url.toString();
      document.head.append(script);
    });
  }

  async function pushCloud({ announce = true } = {}) {
    if (DEMO) throw new Error('La demostración no sincroniza datos.');
    let settings = configuredSettings();
    if (!settings.url || !settings.apiKey) throw new Error('Configura primero la URL y la clave de Google Sheets.');
    if (cloudSyncing) return;
    cloudSyncing = true;
    try {
      const currentVersion = await jsonpRequest('ping');
      if (settings.lastSyncedAt && currentVersion.updatedAt && settings.lastSyncedAt !== currentVersion.updatedAt) {
        throw new Error('La hoja cambió en otro dispositivo. Usa Restaurar desde Sheets antes de guardar para evitar sobrescribir cambios.');
      }
      if (!settings.lastSyncedAt && currentVersion.updatedAt && announce &&
          !window.confirm('Ya existe un respaldo en Google Sheets. Subir reemplazará sus tablas con los datos de este dispositivo. ¿Continuar?')) return;
      const snapshot = JSON.stringify(state);
      const response = await fetch(settings.url, {
        method: 'POST', mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ key: settings.apiKey, state: JSON.parse(snapshot) }),
      });
      if (!response.ok && response.type !== 'opaque') throw new Error('Apps Script no aceptó el respaldo.');
      await new Promise((resolve) => window.setTimeout(resolve, 1200));
      const verification = await jsonpRequest('get');
      if (canonicalState(verification.state) !== canonicalState(JSON.parse(snapshot))) throw new Error('La verificación del respaldo no coincide. Comprueba Apps Script y vuelve a intentar.');
      settings = { ...configuredSettings(), lastSyncedAt: verification.updatedAt || new Date().toISOString() };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      updateSettingsForm();
      if (announce) showStatus('Sincronización confirmada con Google Sheets.');
      $('#sync-state').textContent = `Sincronizado con Google Sheets · ${new Date().toLocaleTimeString('es-PE')}`;
    } finally {
      cloudSyncing = false;
    }
  }

  function scheduleCloudSync() {
    const settings = configuredSettings();
    if (!settings.url || !settings.lastSyncedAt || DEMO) return;
    window.clearTimeout(syncTimer);
    syncTimer = window.setTimeout(() => {
      pushCloud({ announce: false }).catch((error) => {
        console.error('No se pudo sincronizar con Google Sheets.', error);
        showStatus(`Guardado localmente; no se pudo sincronizar: ${error.message}`, 'error');
      });
    }, 800);
  }

  async function pullCloud({ announce = true } = {}) {
    if (DEMO) throw new Error('La demostración no sincroniza datos.');
    const response = await jsonpRequest('get');
    if (!response.state || typeof response.state !== 'object') throw new Error('No se encontró un respaldo válido en Google Sheets.');
    const incoming = withDefaults(response.state);
    Object.keys(state).forEach((key) => delete state[key]);
    Object.assign(state, incoming);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...configuredSettings(), lastSyncedAt: response.updatedAt || '' }));
    renderAll();
    if (announce) showStatus('Datos restaurados desde Google Sheets.');
  }

  function canonicalState(value) {
    const normalized = (item) => {
      if (Array.isArray(item)) return item.map(normalized);
      if (item && typeof item === 'object') {
        return Object.keys(item).sort().reduce((result, key) => {
          if (item[key] !== '' && item[key] !== null && item[key] !== undefined) result[key] = normalized(item[key]);
          return result;
        }, {});
      }
      return item;
    };
    const result = {};
    Object.keys(value || {}).sort().forEach((key) => {
      const records = value[key];
      result[key] = Array.isArray(records)
        ? records.map(normalized).sort((a, b) => String(a.id || '').localeCompare(String(b.id || '')))
        : normalized(records);
    });
    return JSON.stringify(result);
  }

  async function initializeCloud() {
    const remote = await jsonpRequest('ping');
    if (remote.updatedAt) return pullCloud({ announce: false });
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...configuredSettings(), lastSyncedAt: '' }));
    updateSettingsForm();
    showStatus('Google Sheets está vacío. Elige Subir respaldo para crear las tablas con tus datos locales.');
  }

  function bindSettings() {
    $('#settings-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const url = String(form.get('url') || '').trim();
      const apiKey = String(form.get('apiKey') || '').trim();
      if (url && !apiKey) return showStatus('Ingresa la misma clave configurada en Apps Script.', 'error');
      try {
        if (url) new URL(url);
      } catch {
        return showStatus('La URL de Apps Script no es válida.', 'error');
      }
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ url, apiKey }));
      updateSettingsForm();
      if (url) {
        try {
          await jsonpRequest('ping');
          showStatus('Conexión probada. Usa Restaurar o Subir para elegir qué datos conservar.');
        } catch (error) {
          showStatus(`Configuración guardada, pero falló la prueba: ${error.message}`, 'error');
        }
      } else {
        showStatus('Conexión remota desactivada. Los cambios permanecerán en este navegador.');
      }
    });
    $('#test-connection').addEventListener('click', async () => {
      try {
        const result = await jsonpRequest('ping');
        showStatus(`Conexión activa con Google Sheets${result.updatedAt ? ` · último respaldo ${result.updatedAt}` : ''}.`);
      } catch (error) { showStatus(error.message, 'error'); }
    });
    $('#sync-upload').addEventListener('click', async () => {
      try {
        await pushCloud();
      } catch (error) {
        console.error('Falló la subida a Google Sheets.', error);
        showStatus(error.message, 'error');
      }
    });
    $('#sync-download').addEventListener('click', async () => {
      if (!window.confirm('Restaurar reemplazará los datos de este navegador con el respaldo de Google Sheets. ¿Continuar?')) return;
      try { await pullCloud(); }
      catch (error) {
        console.error('Falló la restauración de Google Sheets.', error);
        showStatus(error.message, 'error');
      }
    });
  }

  function init() {
    if (DEMO) {
      document.title = 'Inventario Demo - Veterinaria';
      document.body.dataset.mode = 'demo';
      $$('.demo-only').forEach((element) => { element.hidden = false; });
      $('#patient-document-field input').required = true;
      $('#sale-form button[type="submit"]').textContent = 'Registrar venta y emitir boleta';
      $('.brand strong').textContent = 'Inventario Demo - Veterinaria';
      $('.mode-pill').textContent = `${state.owners.length} clientes · ${state.pets.length} pacientes · ${state.products.length} productos`;
      $('.sidebar-bottom p').textContent = 'Demo local con datos ficticios; no utiliza base de datos ni sincronización.';
      $('.demo-link').textContent = '← Volver a versión original';
      $('.demo-link').href = 'index.html';
      $('#export-data').hidden = true;
      $('.nav-link[data-view="configuracion"]').hidden = true;
      $('#view-configuracion').hidden = true;
      const reset = document.createElement('button');
      reset.type = 'button';
      reset.className = 'button button-outline';
      reset.id = 'reset-demo';
      reset.textContent = 'Restablecer demo';
      $('.topbar-actions').prepend(reset);
      reset.addEventListener('click', () => {
        if (!window.confirm('¿Restablecer los datos de demostración? Se perderán los cambios hechos en esta demo.')) return;
        localStorage.removeItem(STORAGE_KEY);
        location.reload();
      });
    } else $('#patient-document-field input').required = false;
    $('#today-label').textContent = today.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
    $('#summary-month').value = monthKey();
    $('#report-month').value = monthKey();
    $$('input[type="date"]').forEach((input) => { if (!input.value) input.value = dateValue(today); });
    $$('.nav-link').forEach((button) => button.addEventListener('click', () => setView(button.dataset.view)));
    $$('[data-go]').forEach((button) => button.addEventListener('click', () => setView(button.dataset.go)));
    $('#summary-month').addEventListener('change', renderSummary);
    $('#owner-search').addEventListener('input', renderOwnersAndPets);
    $('#patient-search').addEventListener('input', renderOwnersAndPets);
    $('#product-search').addEventListener('input', renderProducts);
    $('#discount-search').addEventListener('input', renderDiscountCards);
    $('#patient-history-form').addEventListener('submit', (event) => {
      event.preventDefault();
      renderPatientHistory($('#patient-history-code').value);
    });
    bindDialogAndClientForms();
    bindCatalogForms();
    bindAttentionAndTransactions();
    bindOtherExpenses();
    bindExpensesAndHospitalization();
    bindCrudTables();
    bindExports();
    bindSettings();
    renderAll();
    const initialView = location.hash.slice(1);
    if (initialView && $(`#view-${initialView}`)) setView(initialView);
    if (!DEMO && configuredSettings().url) {
      initializeCloud().catch((error) => {
        console.error('No se pudo cargar el respaldo de Google Sheets.', error);
        showStatus(`Se muestran los datos locales; no se pudo cargar Sheets: ${error.message}`, 'error');
      });
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
