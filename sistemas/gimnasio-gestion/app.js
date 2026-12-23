(() => {
  'use strict';

  const CONNECTION_KEY = 'fuerza-gym-sheets-config-v1';
  const localDemo = new URLSearchParams(window.location.search).get('demo') === 'local';
  const viewTitles = {
    dashboard: 'Dashboard',
    reports: 'Reportes',
    clients: 'Clientes',
    plans: 'Planes',
    memberships: 'Membresías',
    payments: 'Pagos',
    attendance: 'Asistencias',
    products: 'Productos',
    sales: 'Ventas',
    inventory: 'Inventario',
    suppliers: 'Proveedores',
    purchases: 'Compras',
    staff: 'Personal',
    services: 'Servicios',
    cash: 'Caja',
    expenses: 'Gastos',
    configuration: 'Configuración',
  };

  const stateKeys = [
    'clients', 'plans', 'memberships', 'payments', 'attendances', 'products',
    'sales', 'saleDetails', 'inventory', 'suppliers', 'purchases', 'staff',
    'services', 'cash', 'expenses',
  ];

  const state = {};
  let connection = { url: '', apiKey: '' };
  let connectionMode = 'demo';
  let revision = 0;
  let currentView = 'dashboard';
  let editingRecordId = '';
  let draftCart = [];
  let lastAttendanceResult = null;
  let filters = {};

  const modules = {
    clients: {
      title: 'Clientes',
      description: 'Registra y consulta los datos básicos de las personas inscritas.',
      fields: [
        { name: 'dni', label: 'DNI', required: true, maxlength: 20 },
        { name: 'names', label: 'Nombres', required: true, maxlength: 80 },
        { name: 'surnames', label: 'Apellidos', required: true, maxlength: 100 },
        { name: 'phone', label: 'Teléfono', maxlength: 30 },
        { name: 'email', label: 'Correo', type: 'email', maxlength: 120 },
        { name: 'joined', label: 'Fecha de registro', type: 'date', today: true, required: true },
        { name: 'status', label: 'Estado', type: 'select', options: ['Activo', 'Inactivo'], defaultValue: 'Activo', required: true },
        {
          name: 'fingerprintId',
          label: 'Plantilla biométrica',
          maxlength: 40,
          button: { label: 'Registrar huella (demo)', attribute: 'data-generate-fingerprint' },
          hint: 'La demo no guarda imágenes de huella: genera solo un identificador de plantilla simulado.',
        },
        { name: 'biometricConsent', label: 'Consentimiento biométrico', type: 'select', options: ['Sin registro', 'Autorizado', 'Revocado'], defaultValue: 'Sin registro', required: true },
        { name: 'notes', label: 'Notas', type: 'textarea', maxlength: 500 },
      ],
      columns: [
        { key: 'dni', label: 'DNI' },
        { key: 'names', label: 'Nombres' },
        { key: 'surnames', label: 'Apellidos' },
        { key: 'phone', label: 'Teléfono' },
        { key: 'joined', label: 'Registro', type: 'date' },
        { key: 'status', label: 'Estado', type: 'status' },
        { key: 'biometricConsent', label: 'Huella', type: 'status' },
      ],
    },
    plans: {
      title: 'Planes',
      description: 'Define tarifas editables y duración en días para las membresías.',
      fields: [
        { name: 'name', label: 'Nombre del plan', required: true, maxlength: 80 },
        { name: 'durationDays', label: 'Duración (días)', type: 'number', min: 1, step: 1, required: true },
        { name: 'price', label: 'Precio (S/)', type: 'number', min: 0, step: '.01', required: true },
        { name: 'status', label: 'Estado', type: 'select', options: ['Activo', 'Inactivo'], defaultValue: 'Activo', required: true },
      ],
      columns: [
        { key: 'name', label: 'Plan' },
        { key: 'durationDays', label: 'Días' },
        { key: 'price', label: 'Tarifa', type: 'money' },
        { key: 'status', label: 'Estado', type: 'status' },
      ],
    },
    products: {
      title: 'Productos',
      description: 'Administra artículos de tienda, precios de compra y venta, y mínimos de reposición.',
      fields: [
        { name: 'code', label: 'Código', required: true, maxlength: 40 },
        { name: 'name', label: 'Producto', required: true, maxlength: 100 },
        { name: 'category', label: 'Categoría', type: 'select', options: 'productCategories', required: true },
        { name: 'cost', label: 'Costo unitario (S/)', type: 'number', min: 0, step: '.01', required: true },
        { name: 'price', label: 'Precio de venta (S/)', type: 'number', min: 0, step: '.01', required: true },
        { name: 'initialStock', label: 'Stock inicial', type: 'number', min: 0, step: 1, required: true },
        { name: 'minimumStock', label: 'Stock mínimo', type: 'number', min: 0, step: 1, required: true },
        { name: 'status', label: 'Estado', type: 'select', options: ['Activo', 'Inactivo'], defaultValue: 'Activo', required: true },
      ],
      columns: [
        { key: 'code', label: 'Código' },
        { key: 'name', label: 'Producto' },
        { key: 'category', label: 'Categoría' },
        { key: 'price', label: 'Precio', type: 'money' },
        { key: 'stock', label: 'Stock', type: 'stock' },
        { key: 'minimumStock', label: 'Mínimo' },
      ],
    },
    suppliers: {
      title: 'Proveedores',
      description: 'Guarda los contactos para compras de productos y suministros.',
      fields: [
        { name: 'name', label: 'Razón social o nombre', required: true, maxlength: 120 },
        { name: 'ruc', label: 'RUC', maxlength: 20 },
        { name: 'phone', label: 'Teléfono', maxlength: 30 },
        { name: 'email', label: 'Correo', type: 'email', maxlength: 120 },
        { name: 'address', label: 'Dirección', maxlength: 180 },
        { name: 'status', label: 'Estado', type: 'select', options: ['Activo', 'Inactivo'], defaultValue: 'Activo', required: true },
      ],
      columns: [
        { key: 'name', label: 'Proveedor' },
        { key: 'ruc', label: 'RUC' },
        { key: 'phone', label: 'Teléfono' },
        { key: 'email', label: 'Correo' },
        { key: 'status', label: 'Estado', type: 'status' },
      ],
    },
    staff: {
      title: 'Personal',
      description: 'Registra entrenadores y trabajadores del gimnasio.',
      fields: [
        { name: 'dni', label: 'DNI', required: true, maxlength: 20 },
        { name: 'name', label: 'Nombres y apellidos', required: true, maxlength: 140 },
        { name: 'role', label: 'Cargo', required: true, maxlength: 80 },
        { name: 'phone', label: 'Teléfono', maxlength: 30 },
        { name: 'email', label: 'Correo', type: 'email', maxlength: 120 },
        { name: 'status', label: 'Estado', type: 'select', options: ['Activo', 'Inactivo'], defaultValue: 'Activo', required: true },
      ],
      columns: [
        { key: 'dni', label: 'DNI' },
        { key: 'name', label: 'Nombre' },
        { key: 'role', label: 'Cargo' },
        { key: 'phone', label: 'Teléfono' },
        { key: 'status', label: 'Estado', type: 'status' },
      ],
    },
    services: {
      title: 'Servicios',
      description: 'Configura entrenamientos personalizados y otros servicios adicionales.',
      fields: [
        { name: 'name', label: 'Servicio', required: true, maxlength: 100 },
        { name: 'category', label: 'Categoría', required: true, maxlength: 60 },
        { name: 'staffId', label: 'Personal a cargo', type: 'select', source: 'staff', optional: true },
        { name: 'price', label: 'Precio (S/)', type: 'number', min: 0, step: '.01', required: true },
        { name: 'description', label: 'Descripción', type: 'textarea', maxlength: 400 },
        { name: 'status', label: 'Estado', type: 'select', options: ['Activo', 'Inactivo'], required: true },
      ],
      columns: [
        { key: 'name', label: 'Servicio' },
        { key: 'category', label: 'Categoría' },
        { key: 'staffId', label: 'Personal', source: 'staff' },
        { key: 'price', label: 'Precio', type: 'money' },
        { key: 'status', label: 'Estado', type: 'status' },
      ],
    },
    expenses: {
      title: 'Gastos',
      description: 'Registra egresos operativos; los gastos pagados también se reflejan en caja.',
      fields: [
        { name: 'date', label: 'Fecha', type: 'date', today: true, required: true },
        { name: 'category', label: 'Categoría', type: 'select', options: 'expenseCategories', required: true },
        { name: 'description', label: 'Detalle', required: true, maxlength: 180 },
        { name: 'amount', label: 'Importe (S/)', type: 'number', min: '.01', step: '.01', required: true },
        { name: 'supplierId', label: 'Proveedor', type: 'select', source: 'suppliers', optional: true },
        { name: 'method', label: 'Método de pago', type: 'select', options: 'paymentMethods', required: true },
        { name: 'status', label: 'Estado', type: 'select', options: ['Pagado', 'Pendiente'], required: true },
      ],
      columns: [
        { key: 'date', label: 'Fecha', type: 'date' },
        { key: 'category', label: 'Categoría' },
        { key: 'description', label: 'Detalle' },
        { key: 'amount', label: 'Importe', type: 'money' },
        { key: 'method', label: 'Método' },
        { key: 'status', label: 'Estado', type: 'status' },
      ],
    },
    cash: {
      title: 'Caja',
      description: 'Consulta ingresos y egresos, además de registrar movimientos manuales.',
      fields: [
        { name: 'date', label: 'Fecha', type: 'date', today: true, required: true },
        { name: 'type', label: 'Tipo', type: 'select', options: 'cashMovementTypes', required: true },
        { name: 'area', label: 'Área', type: 'select', options: ['Gimnasio', 'Tienda', 'Operación'], defaultValue: 'Gimnasio', required: true, hint: 'Separa el dinero del gimnasio, de la tienda y de la operación.' },
        { name: 'concept', label: 'Concepto', required: true, maxlength: 140 },
        { name: 'amount', label: 'Importe (S/)', type: 'number', min: '.01', step: '.01', required: true },
        { name: 'method', label: 'Método', type: 'select', options: 'paymentMethods', required: true },
        { name: 'reference', label: 'Referencia', maxlength: 80 },
        { name: 'notes', label: 'Notas', type: 'textarea', maxlength: 300 },
      ],
      columns: [
        { key: 'date', label: 'Fecha', type: 'date' },
        { key: 'area', label: 'Área' },
        { key: 'type', label: 'Tipo', type: 'status' },
        { key: 'concept', label: 'Concepto' },
        { key: 'amount', label: 'Importe', type: 'money' },
        { key: 'method', label: 'Método' },
        { key: 'reference', label: 'Referencia' },
      ],
    },
  };

  function localDate(offset = 0) {
    const date = new Date();
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  }

  function makeId(prefix) {
    const suffix = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 8).toUpperCase()
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();
    return `${prefix}-${suffix}`;
  }

  function blankState() {
    return {
      settings: {
        gymName: 'DMA GYM',
        address: 'Catalina Huanca 162, 2.º piso de CESA, El Tambo, Huancayo',
        phone: '977 238 786',
        email: 'contacto@dmagym.demo',
        currency: 'PEN',
        paymentMethods: 'Efectivo, Yape, Plin, Transferencia, Tarjeta',
        productCategories: 'Suplementos, Bebidas, Accesorios',
        expenseCategories: 'Alquiler, Servicios, Limpieza, Marketing',
        cashMovementTypes: 'Ingreso, Egreso',
      },
      clients: [],
      plans: [],
      memberships: [],
      payments: [],
      attendances: [],
      products: [],
      sales: [],
      saleDetails: [],
      inventory: [],
      suppliers: [],
      purchases: [],
      staff: [],
      services: [],
      cash: [],
      expenses: [],
    };
  }

  function sampleState() {
    const data = blankState();
    const today = localDate();
    const shift = (days) => localDate(days);
    const fingerprints = ['TPL-A1B2C3D4', 'TPL-B2C3D4E5', 'TPL-C3D4E5F6', 'TPL-D4E5F6A7', 'TPL-E5F6A7B8'];
    data.clients = [
      { id: 'CLI-0001', dni: 'DEMO-0001', names: 'Juan', surnames: 'Pérez', phone: '900 000 001', email: 'juan.demo@example.test', joined: shift(-120), status: 'Activo', biometricConsent: 'Autorizado', fingerprintId: fingerprints[0], notes: '' },
      { id: 'CLI-0002', dni: 'DEMO-0002', names: 'María', surnames: 'López', phone: '900 000 002', email: 'maria.demo@example.test', joined: shift(-90), status: 'Activo', biometricConsent: 'Autorizado', fingerprintId: fingerprints[1], notes: '' },
      { id: 'CLI-0003', dni: 'DEMO-0003', names: 'Carlos', surnames: 'Rojas', phone: '900 000 003', email: '', joined: shift(-63), status: 'Activo', biometricConsent: 'Autorizado', fingerprintId: fingerprints[2], notes: '' },
      { id: 'CLI-0004', dni: 'DEMO-0004', names: 'Lucía', surnames: 'Torres', phone: '900 000 004', email: '', joined: shift(-42), status: 'Activo', biometricConsent: 'Autorizado', fingerprintId: fingerprints[3], notes: '' },
      { id: 'CLI-0005', dni: 'DEMO-0005', names: 'Diego', surnames: 'Flores', phone: '900 000 005', email: '', joined: shift(-25), status: 'Activo', biometricConsent: 'Autorizado', fingerprintId: fingerprints[4], notes: '' },
      { id: 'CLI-0006', dni: 'DEMO-0006', names: 'Ana', surnames: 'Vargas', phone: '900 000 006', email: '', joined: shift(-12), status: 'Activo', biometricConsent: 'Sin registro', fingerprintId: '', notes: '' },
      { id: 'CLI-0007', dni: 'DEMO-0007', names: 'Mateo', surnames: 'Quispe', phone: '900 000 007', email: '', joined: shift(-4), status: 'Activo', biometricConsent: 'Sin registro', fingerprintId: '', notes: '' },
      { id: 'CLI-0008', dni: 'DEMO-0008', names: 'Sofía', surnames: 'Castro', phone: '900 000 008', email: '', joined: shift(-2), status: 'Activo', biometricConsent: 'Revocado', fingerprintId: 'TPL-F6A7B8C9', notes: 'Solicitó eliminar su plantilla biométrica.' },
    ];
    data.plans = [
      { id: 'PLA-0001', name: 'Diario', durationDays: 1, price: 10, status: 'Activo' },
      { id: 'PLA-0002', name: 'Semanal', durationDays: 7, price: 35, status: 'Activo' },
      { id: 'PLA-0003', name: 'Mensual', durationDays: 30, price: 80, status: 'Activo' },
      { id: 'PLA-0004', name: 'Trimestral', durationDays: 90, price: 210, status: 'Activo' },
      { id: 'PLA-0005', name: 'Anual', durationDays: 365, price: 700, status: 'Activo' },
    ];
    const membershipStarts = [-12, -20, -25, -5, -29, -7];
    const membershipDays = [30, 30, 30, 30, 30, 30];
    const membershipRestrictions = ['', '', 'Solo horario diurno (demo)', '', '', ''];
    const membershipStatuses = ['Activa', 'Suspendida', 'Activa', 'Activa', 'Activa', 'Activa'];
    data.memberships = data.clients.slice(0, 6).map((client, index) => {
      const start = shift(membershipStarts[index]);
      const end = GymDomain.addDays(start, membershipDays[index]);
      return {
        id: `MEM-000${index + 1}`,
        clientId: client.id,
        planId: index === 1 ? 'PLA-0004' : 'PLA-0003',
        start,
        end,
        amount: index === 1 ? 210 : 80,
        paid: index === 4 ? 40 : (index === 5 ? 80 : (index === 2 ? 80 : (index === 1 ? 210 : 80))),
        status: membershipStatuses[index],
        restrictions: membershipRestrictions[index],
      };
    });
    data.payments = [
      { id: 'PAG-0001', clientId: 'CLI-0001', membershipId: 'MEM-0001', concept: 'Mensualidad', amount: 80, paidAmount: 80, dueDate: '', date: shift(-12), method: 'Yape', status: 'Pagado' },
      { id: 'PAG-0002', clientId: 'CLI-0002', membershipId: 'MEM-0002', concept: 'Plan trimestral', amount: 210, paidAmount: 210, dueDate: '', date: shift(-20), method: 'Efectivo', status: 'Pagado' },
      { id: 'PAG-0003', clientId: 'CLI-0003', membershipId: 'MEM-0003', concept: 'Mensualidad', amount: 80, paidAmount: 80, dueDate: '', date: shift(-25), method: 'Yape', status: 'Pagado' },
      { id: 'PAG-0004', clientId: 'CLI-0004', membershipId: 'MEM-0004', concept: 'Mensualidad', amount: 80, paidAmount: 80, dueDate: '', date: shift(-5), method: 'Efectivo', status: 'Pagado' },
      { id: 'PAG-0005', clientId: 'CLI-0005', membershipId: 'MEM-0005', concept: 'Abono de mensualidad', amount: 80, paidAmount: 40, dueDate: shift(4), date: shift(-29), method: 'Plin', status: 'Parcial' },
      { id: 'PAG-0006', clientId: 'CLI-0006', membershipId: 'MEM-0006', concept: 'Mensualidad', amount: 80, paidAmount: 80, dueDate: '', date: shift(-7), method: 'Tarjeta', status: 'Pagado' },
    ];
    data.staff = [
      { id: 'PER-0001', dni: 'DEMO-P01', name: 'Alex Medina', role: 'Entrenador', phone: '900 000 101', email: '', status: 'Activo' },
      { id: 'PER-0002', dni: 'DEMO-P02', name: 'Valeria Soto', role: 'Recepción', phone: '900 000 102', email: '', status: 'Activo' },
    ];
    data.services = [
      { id: 'SER-0001', name: 'Entrenamiento personalizado', category: 'Entrenamiento', staffId: 'PER-0001', price: 25, description: 'Sesión individual de entrenamiento.', status: 'Activo' },
      { id: 'SER-0002', name: 'Evaluación física', category: 'Evaluación', staffId: 'PER-0001', price: 15, description: 'Evaluación inicial de condición física.', status: 'Activo' },
    ];
    data.products = [
      { id: 'PRO-0001', code: 'SUP-001', name: 'Proteína Whey', category: 'Suplementos', cost: 85, price: 120, initialStock: 15, minimumStock: 4, status: 'Activo' },
      { id: 'PRO-0002', code: 'SUP-002', name: 'Creatina', category: 'Suplementos', cost: 48, price: 75, initialStock: 20, minimumStock: 5, status: 'Activo' },
      { id: 'PRO-0003', code: 'BEB-001', name: 'Agua sin gas', category: 'Bebidas', cost: 1.2, price: 3, initialStock: 50, minimumStock: 10, status: 'Activo' },
      { id: 'PRO-0004', code: 'ACC-001', name: 'Guantes de entrenamiento', category: 'Accesorios', cost: 20, price: 35, initialStock: 10, minimumStock: 3, status: 'Activo' },
    ];
    data.suppliers = [
      { id: 'PROV-0001', name: 'Distribuidora Demo Fit', ruc: 'DEMO-201', phone: '900 100 001', email: 'ventas@example.test', address: 'Huancayo', status: 'Activo' },
    ];
    data.inventory = [
      { id: 'INV-0001', productId: 'PRO-0001', date: shift(-3), type: 'Salida', quantity: 1, reference: 'Venta demo', notes: '' },
      { id: 'INV-0002', productId: 'PRO-0002', date: shift(-1), type: 'Salida', quantity: 1, reference: 'Venta demo', notes: '' },
      { id: 'INV-0003', productId: 'PRO-0003', date: today, type: 'Salida', quantity: 5, reference: 'Venta demo', notes: '' },
      { id: 'INV-0004', productId: 'PRO-0004', date: shift(-2), type: 'Entrada', quantity: 4, reference: 'Compra demo', notes: '' },
    ];
    data.sales = [
      { id: 'VEN-0001', clientId: 'CLI-0001', date: shift(-3), total: 123, method: 'Yape', status: 'Completada' },
      { id: 'VEN-0002', clientId: 'CLI-0002', date: shift(-1), total: 78, method: 'Efectivo', status: 'Completada' },
      { id: 'VEN-0003', clientId: 'CLI-0003', date: today, total: 15, method: 'Yape', status: 'Completada' },
    ];
    data.saleDetails = [
      { id: 'DET-0001', saleId: 'VEN-0001', productId: 'PRO-0001', quantity: 1, unitPrice: 120, subtotal: 120 },
      { id: 'DET-0002', saleId: 'VEN-0001', productId: 'PRO-0003', quantity: 1, unitPrice: 3, subtotal: 3 },
      { id: 'DET-0003', saleId: 'VEN-0002', productId: 'PRO-0002', quantity: 1, unitPrice: 75, subtotal: 75 },
      { id: 'DET-0004', saleId: 'VEN-0002', productId: 'PRO-0003', quantity: 1, unitPrice: 3, subtotal: 3 },
      { id: 'DET-0005', saleId: 'VEN-0003', productId: 'PRO-0003', quantity: 5, unitPrice: 3, subtotal: 15 },
    ];
    data.purchases = [
      { id: 'COM-0001', supplierId: 'PROV-0001', date: shift(-2), total: 80, method: 'Transferencia', status: 'Pagada', itemsJson: JSON.stringify([{ productId: 'PRO-0004', quantity: 4, unitCost: 20, subtotal: 80 }]) },
    ];
    data.attendances = [
      { id: 'ASI-0001', clientId: 'CLI-0001', date: today, time: '08:00', result: 'Permitido', notes: 'Membresía MEM-0001' },
      { id: 'ASI-0002', clientId: 'CLI-0002', date: today, time: '09:15', result: 'Denegado', notes: 'Membresía suspendida.' },
      { id: 'ASI-0003', clientId: 'CLI-0005', date: today, time: '10:00', result: 'Denegado', notes: 'Saldo pendiente de la membresía.' },
      ...[1, 2, 3, 4, 5, 6].flatMap((daysAgo) => {
        const date = shift(-daysAgo);
        const schedule = [
          { client: 'CLI-0001', hour: '07:00' },
          { client: 'CLI-0003', hour: '08:30' },
          { client: 'CLI-0004', hour: '18:00' },
          { client: 'CLI-0001', hour: '19:00' },
          { client: 'CLI-0003', hour: '19:30' },
          { client: 'CLI-0004', hour: '20:00' },
        ];
        return schedule.map((entry, index) => ({
          id: `ASI-${String(daysAgo)}${index + 1}`.padStart(4, '0'),
          clientId: entry.client,
          date,
          time: entry.hour,
          result: 'Permitido',
          notes: 'Huella verificada (demo).',
        }));
      }),
    ];
    data.cash = [
      ...data.payments.map((payment) => ({
        id: `CAJ-${payment.id}`,
        date: payment.date,
        type: 'Ingreso',
        area: 'Gimnasio',
        concept: `Pago: ${payment.concept}`,
        amount: payment.paidAmount,
        method: payment.method,
        reference: payment.id,
        notes: '',
      })),
      ...data.sales.map((sale) => ({
        id: `CAJ-${sale.id}`,
        date: sale.date,
        type: 'Ingreso',
        area: 'Tienda',
        concept: 'Venta de productos',
        amount: sale.total,
        method: sale.method,
        reference: sale.id,
        notes: '',
      })),
      { id: 'CAJ-COM-0001', date: shift(-2), type: 'Egreso', area: 'Tienda', concept: 'Compra de productos', amount: 80, method: 'Transferencia', reference: 'COM-0001', notes: '' },
    ];
    data.expenses = [
      { id: 'GAS-0001', date: shift(-2), category: 'Limpieza', description: 'Insumos de limpieza (demo)', amount: 24, supplierId: 'PROV-0001', method: 'Efectivo', status: 'Pagado' },
    ];
    return data;
  }

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  const money = (value) => new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: state.settings?.currency || 'PEN',
  }).format(Number(value) || 0);
  const fullName = (client) => [client?.names, client?.surnames].filter(Boolean).join(' ') || client?.name || '';
  const clientFor = (id) => state.clients.find((client) => client.id === id);
  const planFor = (id) => state.plans.find((plan) => plan.id === id);
  const productFor = (id) => state.products.find((product) => product.id === id);
  const supplierFor = (id) => state.suppliers.find((supplier) => supplier.id === id);

  function showStatus(message, type = 'info') {
    const element = $('#status');
    element.textContent = message;
    element.className = `status visible ${type}`;
  }

  function setConnectionMode(mode) {
    connectionMode = mode;
    const badge = $('#connection-state');
    badge.textContent = mode === 'connected'
      ? 'Google Sheets conectado'
      : mode === 'connection-error' ? 'Sin conexión' : localDemo ? 'Demo local' : 'Modo demo';
    badge.classList.toggle('connected', mode === 'connected');
    badge.classList.toggle('connection-error', mode === 'connection-error');

    const notice = $('#mode-notice');
    if (mode === 'demo') {
      notice.textContent = localDemo
        ? 'Demo interactiva DMA GYM: hay datos ficticios para explorar. Puedes registrar y editar operaciones; todo se mantiene solo mientras esta página siga abierta y no se conecta a ninguna base de datos.'
        : 'Vista de demostración: los registros son ficticios y los cambios de esta sesión no se guardan al recargar. Configura Google Sheets para persistirlos.';
      notice.className = 'mode-notice visible';
    } else if (mode === 'connection-error') {
      notice.textContent = 'No se pudo cargar Google Sheets. La información visible es solo de muestra; las operaciones están bloqueadas hasta restablecer la conexión.';
      notice.className = 'mode-notice visible';
    } else {
      notice.textContent = '';
      notice.className = 'mode-notice';
    }
  }

  function readConnection() {
    try {
      const saved = JSON.parse(localStorage.getItem(CONNECTION_KEY) || '{}');
      connection.url = String(saved.url || '');
      connection.apiKey = String(saved.apiKey || '');
    } catch (error) {
      showStatus(`No se pudo leer la configuración local de conexión: ${error.message}`, 'error');
    }
  }

  function saveConnection() {
    localStorage.setItem(CONNECTION_KEY, JSON.stringify(connection));
  }

  async function api(action, params = {}) {
    if (!connection.url || !connection.apiKey) {
      throw new Error('Configura primero la URL de Apps Script y la clave de acceso.');
    }
    const response = await fetch(connection.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, apiKey: connection.apiKey, ...params }),
    });
    if (!response.ok) throw new Error(`Apps Script respondió HTTP ${response.status}.`);
    const result = await response.json();
    if (result.status !== 'success') throw new Error(result.message || 'Apps Script devolvió un error.');
    return result.data;
  }

  function normaliseState(value) {
    const result = blankState();
    if (!value || typeof value !== 'object') return result;
    result.settings = { ...result.settings, ...(value.settings || {}) };
    stateKeys.forEach((key) => {
      result[key] = Array.isArray(value[key]) ? value[key] : [];
    });
    return result;
  }

  function cloneState() {
    return JSON.parse(JSON.stringify(state));
  }

  function assignState(value) {
    const normalised = normaliseState(value);
    Object.keys(state).forEach((key) => delete state[key]);
    Object.assign(state, normalised);
  }

  function ensureState() {
    if (!state.clients) assignState(sampleState());
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/`/g, '&#96;');
  }

  function formatDate(value) {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return value || '—';
    const [year, month, day] = value.split('-');
    return `${day}/${month}/${year}`;
  }

  function getStock(product) {
    return GymDomain.stockOnHand(product, state.inventory);
  }

  function currentMembershipStatus(membership) {
    return GymDomain.membershipStatus(membership, localDate());
  }

  function displayValue(column, record) {
    const value = record[column.key];
    if (column.source === 'clients') return fullName(clientFor(value)) || '—';
    if (column.source === 'plans') return planFor(value)?.name || '—';
    if (column.source === 'products') return productFor(value)?.name || '—';
    if (column.source === 'suppliers') return supplierFor(value)?.name || '—';
    if (column.source === 'staff') return state.staff.find((entry) => entry.id === value)?.name || '—';
    if (column.type === 'money') return money(value);
    if (column.type === 'date') return formatDate(value);
    if (column.type === 'status') return statusPill(value);
    if (column.type === 'stock') {
      const stock = getStock(record);
      return `<span class="${stock <= Number(record.minimumStock) ? 'stock-low' : ''}">${stock}</span>`;
    }
    return escapeHtml(value === 0 ? '0' : value || '—');
  }

  function statusPill(value) {
    const text = String(value || '—');
    const lower = text.toLocaleLowerCase();
    let style = '';
    if (['activo', 'activa', 'pagado', 'pagada', 'permitido', 'completada', 'ingreso', 'autorizado'].includes(lower)) style = 'status-active';
    else if (['por vencer', 'pago pendiente', 'parcial', 'pendiente'].includes(lower)) style = 'status-warning';
    else if (['vencida', 'denegado', 'inactivo', 'inactiva', 'egreso', 'anulada', 'suspendida', 'revocado'].includes(lower)) style = 'status-expired';
    return `<span class="status-pill ${style}">${escapeHtml(text)}</span>`;
  }

  function fieldOptions(field) {
    if (Array.isArray(field.options)) return field.options.map((option) => ({ value: option, label: option }));
    if (typeof field.options === 'string') {
      return String(state.settings[field.options] || '')
        .split(',')
        .map((option) => option.trim())
        .filter(Boolean)
        .map((option) => ({ value: option, label: option }));
    }
    const source = field.source;
    let options = [];
    if (source === 'clients') options = state.clients.map((item) => ({ value: item.id, label: `${item.dni} · ${fullName(item)}`, active: item.status === 'Activo' }));
    if (source === 'plans') options = state.plans.map((item) => ({ value: item.id, label: `${item.name} · ${money(item.price)}`, active: item.status === 'Activo' }));
    if (source === 'products') options = state.products.map((item) => ({ value: item.id, label: `${item.name} · ${getStock(item)} disponibles`, active: item.status === 'Activo' }));
    if (source === 'suppliers') options = state.suppliers.map((item) => ({ value: item.id, label: item.name, active: item.status === 'Activo' }));
    if (source === 'staff') options = state.staff.map((item) => ({ value: item.id, label: item.name, active: item.status === 'Activo' }));
    return options.filter((item) => item.active !== false);
  }

  function configuredSelect(name, label, settingKey) {
    const options = String(state.settings[settingKey] || '').split(',').map((item) => item.trim()).filter(Boolean);
    return `<label>${escapeHtml(label)}<select name="${escapeAttr(name)}" required>${options.map((option) => `<option value="${escapeAttr(option)}">${escapeHtml(option)}</option>`).join('')}</select></label>`;
  }

  function renderField(field, value = '') {
    const required = field.required && !field.optional ? ' required' : '';
    const name = escapeAttr(field.name);
    const label = escapeHtml(field.label);
    if (field.type === 'select') {
      const availableOptions = fieldOptions(field);
      const selectedValue = value || field.defaultValue || (field.optional ? '' : availableOptions[0]?.value || '');
      const options = availableOptions.map((option) => (
        `<option value="${escapeAttr(option.value)}" ${String(option.value) === String(selectedValue) ? 'selected' : ''}>${escapeHtml(option.label)}</option>`
      )).join('');
      const emptyOption = field.optional ? '<option value="">Sin asignar</option>' : '<option value="">Selecciona...</option>';
      return `<label>${label}<select name="${name}"${required}>${emptyOption}${options}</select></label>`;
    }
    if (field.type === 'textarea') {
      return `<label>${label}<textarea name="${name}" maxlength="${field.maxlength || 1000}"${required}>${escapeHtml(value)}</textarea></label>`;
    }
    const type = field.type || 'text';
    const defaultValue = value || (type === 'date' && field.today ? localDate() : (field.defaultValue || ''));
    const numeric = type === 'number'
      ? ` min="${field.min ?? 0}" step="${field.step || 'any'}"`
      : '';
    const maxLength = field.maxlength ? ` maxlength="${field.maxlength}"` : '';
    const inlineButton = field.button
      ? `<button class="button button-quiet button-small" type="button" ${field.button.attribute}>${escapeHtml(field.button.label)}</button>`
      : '';
    const hint = field.hint ? `<small class="form-hint">${escapeHtml(field.hint)}</small>` : '';
    return `<label>${label}<input name="${name}" type="${type}" value="${escapeAttr(defaultValue)}"${numeric}${maxLength}${required}>${inlineButton}${hint}</label>`;
  }

  function genericTable(key, records, columns, actions = true, rowActions = null) {
    const query = String(filters[key] || '').trim().toLocaleLowerCase();
    const filtered = records.filter((record) => columns.some((column) => (
      String(record[column.key] ?? '').toLocaleLowerCase().includes(query)
      || (column.source === 'clients' && fullName(clientFor(record[column.key])).toLocaleLowerCase().includes(query))
      || (column.source === 'plans' && String(planFor(record[column.key])?.name || '').toLocaleLowerCase().includes(query))
    )));
    const headings = columns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join('');
    const actionHeading = actions ? '<th>Acciones</th>' : (rowActions ? '<th>Gestión</th>' : '');
    const rows = filtered.length ? filtered.map((record) => `
      <tr>
        ${columns.map((column) => `<td>${displayValue(column, record)}</td>`).join('')}
        ${actions ? `<td><div class="actions-cell">
          <button class="button button-quiet button-small" type="button" data-edit-record="${escapeAttr(key)}" data-record-id="${escapeAttr(record.id)}">Editar</button>
          <button class="button button-danger button-small" type="button" data-archive-record="${escapeAttr(key)}" data-record-id="${escapeAttr(record.id)}">Archivar</button>
        </div></td>` : (rowActions ? `<td><div class="actions-cell">${rowActions(record)}</div></td>` : '')}
      </tr>`).join('') : `<tr><td class="empty" colspan="${columns.length + Number(Boolean(actions) || Boolean(rowActions))}">No hay registros para mostrar.</td></tr>`;
    return `<label class="search-label">Buscar
      <input type="search" data-search-key="${escapeAttr(key)}" value="${escapeAttr(filters[key] || '')}" placeholder="Filtrar registros...">
    </label><div class="table-wrap"><table><thead><tr>${headings}${actionHeading}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function renderEntityModule(key) {
    const module = modules[key];
    const record = state[key].find((item) => item.id === editingRecordId) || {};
    const formFields = module.fields.map((field) => renderField(field, record[field.name])).join('');
    const columns = module.columns.map((column) => ({ ...column }));
    const rowActions = key === 'clients' ? (item) => `
      <button class="button button-quiet button-small" type="button" data-edit-record="clients" data-record-id="${escapeAttr(item.id)}">Editar</button>
      <button class="button button-primary button-small" type="button" data-enroll-client="${escapeAttr(item.id)}">Inscribir</button>
      <button class="button button-danger button-small" type="button" data-archive-record="clients" data-record-id="${escapeAttr(item.id)}">Archivar</button>` : null;
    return `<div class="module-heading"><div><p class="eyebrow">CATÁLOGO</p><h2>${escapeHtml(module.title)}</h2><p>${escapeHtml(module.description)}</p></div></div>
      <div class="split-grid">
        <section class="panel">
          <div class="panel-heading"><div><p class="eyebrow">${editingRecordId ? 'EDICIÓN' : 'NUEVO REGISTRO'}</p><h3>${editingRecordId ? 'Actualizar información' : `Agregar ${escapeHtml(module.title.toLocaleLowerCase())}`}</h3></div></div>
          <form class="form-grid" data-entity-form="${escapeAttr(key)}">
            <div class="fields-grid">${formFields}</div>
            <div class="form-actions">
              <button class="button button-primary" type="submit">${editingRecordId ? 'Guardar cambios' : 'Guardar registro'}</button>
              ${editingRecordId ? '<button class="button button-quiet" type="button" data-cancel-edit>Cancelar</button>' : ''}
            </div>
          </form>
        </section>
        <section class="panel">
          <div class="panel-heading"><div><p class="eyebrow">REGISTROS</p><h3>${escapeHtml(module.title)} registrados</h3></div><span class="status-pill">${state[key].length} total</span></div>
          ${genericTable(key, state[key], columns, !rowActions, rowActions)}
        </section>
      </div>`;
  }

  function renderDashboard() {
    const today = localDate();
    const currentMonth = today.slice(0, 7);
    const monthCash = state.cash.filter((item) => String(item.date).startsWith(currentMonth));
    const sumIn = (list) => list.filter((item) => item.type === 'Ingreso').reduce((sum, item) => sum + Number(item.amount), 0);
    const sumOut = (list) => list.filter((item) => item.type === 'Egreso').reduce((sum, item) => sum + Number(item.amount), 0);
    const areaCash = (area) => monthCash.filter((item) => cashArea(item) === area);
    const income = sumIn(monthCash);
    const cashOut = sumOut(monthCash);
    const gymIncome = sumIn(areaCash('Gimnasio'));
    const storeIncome = sumIn(areaCash('Tienda'));
    const otherIncome = sumIn(areaCash('Operación'));
    const expenses = state.expenses.filter((item) => String(item.date).startsWith(currentMonth)).reduce((sum, item) => sum + Number(item.amount), 0);
    const activeMemberships = state.memberships.filter((item) => (
      currentMembershipStatus(item) === 'Activa' && clientFor(item.clientId)?.status === 'Activo'
    ));
    const expired = state.memberships.filter((item) => currentMembershipStatus(item) === 'Vencida').length;
    const upcoming = state.memberships.filter((item) => currentMembershipStatus(item) === 'Por vencer').length;
    const activeClientIds = new Set(activeMemberships.map((item) => item.clientId));
    const todayAttendance = state.attendances.filter((item) => item.date === today && item.result === 'Permitido').length;
    const cutoff = localDate(-30);
    const recentAttendance = state.attendances.filter((item) => item.date >= cutoff && item.date <= today && item.result === 'Permitido');
    const peaks = GymDomain.peakHours(recentAttendance).slice(0, 6);
    const maxPeak = Math.max(1, ...peaks.map((item) => item.count));
    const todayEntries = state.attendances
      .filter((item) => item.date === today && item.result === 'Permitido')
      .sort((a, b) => String(b.time).localeCompare(String(a.time)));
    const charts = monthlyChartData();
    const areaBars = [
      { label: 'Gimnasio', value: gymIncome },
      { label: 'Tienda', value: storeIncome },
      { label: 'Operación', value: otherIncome },
    ];
    const maxArea = Math.max(1, ...areaBars.map((item) => item.value));
    const maxChart = Math.max(1, ...charts.map((item) => item.income));
    const recent = [...state.cash].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 6);
    const renewalRecords = state.memberships
      .filter((item) => ['Por vencer', 'Vencida', 'Pago pendiente'].includes(currentMembershipStatus(item)))
      .slice(0, 6);
    const gymName = state.settings.gymName || 'Tu gimnasio';
    return `<section class="welcome-card">
        <div><p class="eyebrow">PANEL DE CONTROL</p><h2>Hola, ${escapeHtml(gymName)}</h2><p>Un resumen de la operación y la actividad de tus clientes.</p></div>
        <button class="button" type="button" data-view="attendance">Registrar asistencia</button>
      </section>
      <div class="metrics-grid">
        <article class="metric-card"><span>Clientes activos</span><strong>${activeClientIds.size}</strong><small>Con membresía vigente y pagada</small></article>
        <article class="metric-card metric-danger"><span>Membresías vencidas</span><strong>${expired}</strong><small>Revisar renovaciones</small></article>
        <article class="metric-card metric-warning"><span>Por vencer</span><strong>${upcoming}</strong><small>Dentro de los próximos 7 días</small></article>
        <article class="metric-card"><span>Asistencias de hoy</span><strong>${todayAttendance}</strong><small>Ingresos permitidos</small></article>
        <article class="metric-card"><span>Ingresos del gimnasio</span><strong>${money(gymIncome)}</strong><small>Membresías, pagos y servicios</small></article>
        <article class="metric-card"><span>Ingresos de tienda</span><strong>${money(storeIncome)}</strong><small>Ventas de productos</small></article>
        <article class="metric-card"><span>Egresos del mes</span><strong>${money(cashOut)}</strong><small>Compras y gastos pagados</small></article>
        <article class="metric-card"><span>Resultado del mes</span><strong>${money(income - cashOut)}</strong><small>Ingresos menos egresos de caja</small></article>
      </div>
      <div class="dashboard-grid">
        <section class="chart-card"><h3>Ingresos mensuales</h3><div class="chart-bars">${charts.map((item) => `<div class="chart-column" title="${escapeAttr(`${item.label}: ${money(item.income)}`)}"><div class="chart-bar-wrap"><div class="chart-bar" style="height:${Math.max(3, (item.income / maxChart) * 100)}%"></div></div><span>${escapeHtml(item.label)}</span></div>`).join('')}</div></section>
        <section class="chart-card"><h3>Ingresos del mes por área</h3><div class="chart-bars" style="grid-template-columns: repeat(3, minmax(0, 1fr));">${areaBars.map((item) => `<div class="chart-column" title="${escapeAttr(`${item.label}: ${money(item.value)}`)}"><div class="chart-bar-wrap"><div class="chart-bar" style="height:${Math.max(3, (item.value / maxArea) * 100)}%"></div></div><span>${escapeHtml(item.label)}</span></div>`).join('')}</div></section>
        <section class="chart-card"><h3>Horarios de mayor asistencia</h3><p class="form-hint">Ingresos permitidos de los últimos 30 días, por hora.</p><div class="chart-bars" style="grid-template-columns: repeat(${Math.max(1, peaks.length)}, minmax(0, 1fr));">${peaks.length ? peaks.map((item) => `<div class="chart-column" title="${escapeAttr(`${item.label}: ${item.count} ingresos`)}"><div class="chart-bar-wrap"><div class="chart-bar" style="height:${Math.max(3, (item.count / maxPeak) * 100)}%"></div></div><span>${escapeHtml(item.label)}</span></div>`).join('') : '<p class="empty">Sin asistencias registradas aún.</p>'}</div></section>
        <section class="chart-card"><h3>Clientes que ingresaron hoy</h3><div class="activity-list">${todayEntries.length ? todayEntries.map((item) => `<div class="activity-item"><div><strong>${escapeHtml(fullName(clientFor(item.clientId)) || 'Cliente')}</strong><small>Ingreso registrado</small></div><b>${escapeHtml(item.time)}</b></div>`).join('') : '<p class="empty">Todavía no hay ingresos hoy.</p>'}</div></section>
        <section class="chart-card"><h3>Renovaciones por atender</h3><div class="activity-list">${renewalRecords.length ? renewalRecords.map((item) => `<div class="activity-item"><div><strong>${escapeHtml(fullName(clientFor(item.clientId)) || 'Cliente')}</strong><small>${escapeHtml(planFor(item.planId)?.name || 'Membresía')} · vence ${formatDate(item.end)}</small></div>${statusPill(currentMembershipStatus(item))}</div>`).join('') : '<p class="empty">No hay renovaciones próximas.</p>'}</div></section>
        <section class="chart-card"><h3>Movimientos recientes de caja</h3><div class="activity-list">${recent.length ? recent.map((item) => `<div class="activity-item"><div><strong>${escapeHtml(item.concept)}</strong><small>${formatDate(item.date)} · ${escapeHtml(item.method || '—')}</small></div><b>${item.type === 'Egreso' ? '−' : '+'}${money(item.amount)}</b></div>`).join('') : '<p class="empty">Aún no hay movimientos.</p>'}</div></section>
        <section class="chart-card"><h3>Accesos rápidos</h3><div class="form-actions">
          <button class="button button-quiet" data-view="clients" type="button">Nuevo cliente</button>
          <button class="button button-quiet" data-view="memberships" type="button">Nueva membresía</button>
          <button class="button button-quiet" data-view="sales" type="button">Registrar venta</button>
          <button class="button button-quiet" data-view="reports" type="button">Ver reportes</button>
        </div></section>
      </div>`;
  }

  function monthlyChartData() {
    const list = [];
    const date = new Date(`${localDate().slice(0, 7)}-01T00:00:00`);
    date.setMonth(date.getMonth() - 5);
    for (let index = 0; index < 6; index += 1) {
      const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const entries = state.cash.filter((item) => item.type === 'Ingreso' && String(item.date).startsWith(month));
      const enArea = (area) => entries.filter((item) => cashArea(item) === area).reduce((sum, item) => sum + Number(item.amount), 0);
      const gym = enArea('Gimnasio');
      const store = enArea('Tienda');
      const other = enArea('Operación');
      list.push({ month, gym, store, other, income: gym + store + other, label: date.toLocaleDateString('es-PE', { month: 'short' }).replace('.', '') });
      date.setMonth(date.getMonth() + 1);
    }
    return list;
  }

  function renderMemberships() {
    const clients = state.clients.filter((item) => item.status === 'Activo');
    const plans = state.plans.filter((item) => item.status === 'Activo');
    const rows = state.memberships.map((item) => ({
      ...item,
      clientName: fullName(clientFor(item.clientId)),
      planName: planFor(item.planId)?.name || '—',
      balance: GymDomain.outstandingBalance(item),
      computedStatus: currentMembershipStatus(item),
    }));
    const table = genericTable('memberships', rows, [
      { key: 'clientName', label: 'Cliente' },
      { key: 'planName', label: 'Plan' },
      { key: 'start', label: 'Inicio', type: 'date' },
      { key: 'end', label: 'Vencimiento', type: 'date' },
      { key: 'amount', label: 'Importe', type: 'money' },
      { key: 'paid', label: 'Pagado', type: 'money' },
      { key: 'balance', label: 'Saldo', type: 'money' },
      { key: 'computedStatus', label: 'Estado', type: 'status' },
      { key: 'restrictions', label: 'Restricciones' },
    ], false, (record) => {
      const closed = GymDomain.membershipClosed(record);
      const toggle = closed ? '' : (record.status === 'Suspendida'
        ? `<button class="button button-quiet button-small" type="button" data-suspend-membership="${escapeAttr(record.id)}">Reactivar</button>`
        : `<button class="button button-danger button-small" type="button" data-suspend-membership="${escapeAttr(record.id)}">Suspender</button>`);
      const manage = closed ? '' : `<button class="button button-quiet button-small" type="button" data-manage-membership="${escapeAttr(record.id)}">Gestionar</button>`;
      return toggle + manage;
    });
    const openMemberships = state.memberships.filter((item) => !GymDomain.membershipClosed(item));
    const selectedMembership = filters.manageMembership || '';
    const enrollClient = filters.enrollClient || '';
    return `<div class="module-heading"><div><p class="eyebrow">CLIENTES Y PLANES</p><h2>Membresías</h2><p>Inscribe al cliente, calcula el vencimiento y gestiona el ciclo completo: renovar, cambiar de plan o finalizar. Los abonos se registran en Pagos.</p></div></div>
      <div class="split-grid">
        <section class="panel"><div class="panel-heading"><div><p class="eyebrow">NUEVA MEMBRESÍA</p><h3>Asignar plan</h3></div></div>
          <form class="form-grid" data-action-form="membership">
            <label>Cliente<select name="clientId" required><option value="">Selecciona cliente</option>${clients.map((item) => `<option value="${escapeAttr(item.id)}" ${item.id === enrollClient ? 'selected' : ''}>${escapeHtml(item.dni)} · ${escapeHtml(fullName(item))}</option>`).join('')}</select></label>
            <label>Plan<select name="planId" required><option value="">Selecciona plan</option>${plans.map((item) => `<option value="${escapeAttr(item.id)}">${escapeHtml(item.name)} · ${escapeHtml(money(item.price))}</option>`).join('')}</select></label>
            <label>Fecha de inicio<input name="start" type="date" value="${localDate()}" required></label>
            <label>Abono inicial (S/)<input name="paidAmount" type="number" min="0" step=".01" value="0" required></label>
            ${configuredSelect('method', 'Método de pago', 'paymentMethods')}
            <label>Restricciones de acceso (opcional)<input name="restrictions" maxlength="200" placeholder="Ej. Solo horario diurno"></label>
            <p class="form-hint">El vencimiento se calcula usando la duración del plan. La membresía habilita el ingreso cuando esté totalmente pagada, sin restricciones y no suspendida.</p>
            <div class="form-actions"><button class="button button-primary" type="submit">Crear membresía</button></div>
          </form>
        </section>
        <section class="panel"><div class="panel-heading"><div><p class="eyebrow">CONTRATOS</p><h3>Membresías registradas</h3></div><span class="status-pill">${state.memberships.length} total</span></div>${table}</section>
      </div>
      <section class="panel membership-manage">
        <div class="panel-heading"><div><p class="eyebrow">CICLO DE VIDA</p><h3>Renovar, cambiar de plan o finalizar</h3></div><span class="status-pill">${openMemberships.length} abiertas</span></div>
        <form class="form-grid" data-action-form="membership-manage">
          <div class="fields-grid">
            <label>Membresía<select name="membershipId" required><option value="">Selecciona membresía</option>${openMemberships.map((item) => `<option value="${escapeAttr(item.id)}" ${item.id === selectedMembership ? 'selected' : ''}>${escapeHtml(fullName(clientFor(item.clientId)))} · ${escapeHtml(planFor(item.planId)?.name || '')} · vence ${escapeHtml(item.end)} · ${escapeHtml(currentMembershipStatus(item))}</option>`).join('')}</select></label>
            <label>Acción<select name="operation" required>
              <option value="renovar">Renovar o extender</option>
              <option value="cambiar">Cambiar de plan</option>
              <option value="finalizar">Finalizar membresía</option>
            </select></label>
            <label>Plan nuevo<select name="planId"><option value="">Usar el mismo plan</option>${plans.map((item) => `<option value="${escapeAttr(item.id)}">${escapeHtml(item.name)} · ${escapeHtml(money(item.price))}</option>`).join('')}</select></label>
            <label>Monto abonado ahora (S/)<input name="paidAmount" type="number" min="0" step=".01" value="0"></label>
            ${configuredSelect('method', 'Método de pago', 'paymentMethods')}
            <label>Motivo o nota<input name="reason" maxlength="160" placeholder="Ej.: pasa a plan anual"></label>
          </div>
          <p class="form-hint">Al cambiar de plan se cierra la membresía actual y el saldo no consumido se aplica a la nueva. Al renovar, la nueva empieza al terminar la actual. El dinero abonado genera su ingreso en la caja del gimnasio.</p>
          <div class="form-actions"><button class="button button-primary" type="submit">Aplicar a la membresía</button></div>
        </form>
      </section>`;
  }

  function renderPayments() {
    const clientOptions = state.clients.filter((item) => item.status === 'Activo');
    const memberships = state.memberships.filter((item) => GymDomain.outstandingBalance(item) > 0);
    const records = [...state.payments].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return `<div class="module-heading"><div><p class="eyebrow">INGRESOS</p><h2>Pagos</h2><p>Registra pagos completos o parciales de membresías. Cada abono genera un ingreso de caja.</p></div></div>
      <section class="panel"><div class="panel-heading"><div><p class="eyebrow">NUEVO PAGO</p><h3>Registrar abono</h3></div></div>
        <form class="inline-form" data-action-form="payment">
          <label class="grow">Membresía (opcional)<select name="membershipId"><option value="">Otro pago</option>${memberships.map((item) => `<option value="${escapeAttr(item.id)}">${escapeHtml(fullName(clientFor(item.clientId)))} · ${escapeHtml(planFor(item.planId)?.name || '')} · saldo ${escapeHtml(money(GymDomain.outstandingBalance(item)))}</option>`).join('')}</select></label>
          <label>Cliente<select name="clientId"><option value="">Sin cliente</option>${clientOptions.map((item) => `<option value="${escapeAttr(item.id)}">${escapeHtml(fullName(item))}</option>`).join('')}</select></label>
          <label>Concepto<input name="concept" maxlength="120" value="Abono de membresía" required></label>
          <label>Importe (S/)<input name="amount" type="number" min=".01" step=".01" required></label>
          <label>Fecha<input name="date" type="date" value="${localDate()}" required></label>
          ${configuredSelect('method', 'Método', 'paymentMethods')}
          <button class="button button-primary" type="submit">Guardar pago</button>
        </form>
      </section>
      <section class="panel"><div class="panel-heading"><div><p class="eyebrow">HISTORIAL</p><h3>Pagos registrados</h3></div></div>
        ${genericTable('payments', records, [
          { key: 'date', label: 'Fecha', type: 'date' },
          { key: 'clientId', label: 'Cliente', source: 'clients' },
          { key: 'concept', label: 'Concepto' },
          { key: 'paidAmount', label: 'Abono', type: 'money' },
          { key: 'method', label: 'Método' },
          { key: 'status', label: 'Estado', type: 'status' },
        ], false)}
      </section>`;
  }

  function enrolledClients() {
    return state.clients.filter((client) => (
      client.biometricConsent === 'Autorizado' && String(client.fingerprintId || '').trim()
    ));
  }

  function renderAttendance() {
    const records = [...state.attendances].sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
    const enrolled = enrolledClients();
    const scan = lastAttendanceResult;
    const scanAlert = scan ? `
      <div class="scan-result ${scan.allowed ? 'scan-ok' : 'scan-denied'}" role="alert">
        <strong>${scan.allowed ? 'Ingreso permitido' : 'Alerta de acceso'}</strong>
        <p>${escapeHtml(scan.clientName)} · ${formatDate(scan.date)} ${escapeHtml(scan.time)}</p>
        <p>${escapeHtml(scan.reason)}</p>
      </div>` : '';
    return `<div class="module-heading"><div><p class="eyebrow">CONTROL DE ACCESO</p><h2>Asistencias</h2><p>Flujo: el cliente coloca su huella, el lector lo identifica, el sistema consulta su membresía y registra el ingreso o muestra una alerta.</p></div></div>
      <div class="split-grid">
        <section class="panel"><div class="panel-heading"><div><p class="eyebrow">LECTOR BIOMÉTRICO (DEMO)</p><h3>Verificar por huella</h3></div></div>
          <form class="inline-form" data-action-form="fingerprint-scan">
            <label class="grow">Huella capturada por el lector<select name="fingerprintId" required><option value="">Coloca una huella registrada...</option>${enrolled.map((client) => `<option value="${escapeAttr(client.fingerprintId)}">${escapeHtml(client.fingerprintId)} · ${escapeHtml(fullName(client))}</option>`).join('')}</select></label>
            <button class="button button-primary" type="submit">Escanear e identificar</button>
          </form>
          ${scanAlert}
          <ol class="scan-steps">
            <li>El cliente coloca su huella en el lector.</li>
            <li>El sistema identifica al cliente por su plantilla.</li>
            <li>Consulta el estado de su membresía.</li>
            <li>Si está activa, registra el ingreso con fecha y hora.</li>
            <li>Si está vencida, suspendida o restringida, muestra una alerta.</li>
            <li>Control de duplicados: no registra dos ingresos permitidos el mismo día.</li>
          </ol>
          <p class="form-hint">La demo simula el lector: se muestra la plantilla capturada. No se almacenan imágenes de huellas, solo el identificador de plantilla y el consentimiento del cliente.</p>
        </section>
        <section class="panel narrow-panel"><div class="panel-heading"><div><p class="eyebrow">INGRESO MANUAL</p><h3>Verificar por DNI o código</h3></div></div>
          <form class="inline-form" data-action-form="attendance">
            <label class="grow">DNI o código del cliente<input name="clientRef" autocomplete="off" placeholder="Ej. DEMO-0001" required></label>
            <label>Fecha<input name="date" type="date" value="${localDate()}" required></label>
            <label>Hora<input name="time" type="time" value="${new Date().toTimeString().slice(0, 5)}" required></label>
            <button class="button button-primary" type="submit">Verificar y registrar</button>
          </form>
          <p class="form-hint">Respaldo si la huella falla. Aplica las mismas validaciones: membresía, restricciones y control de duplicados.</p>
        </section>
      </div>
      <section class="panel"><div class="panel-heading"><div><p class="eyebrow">REGISTRO</p><h3>Historial de asistencias</h3></div></div>
        ${genericTable('attendances', records, [
          { key: 'date', label: 'Fecha', type: 'date' },
          { key: 'time', label: 'Hora' },
          { key: 'clientId', label: 'Cliente', source: 'clients' },
          { key: 'result', label: 'Resultado', type: 'status' },
          { key: 'notes', label: 'Detalle' },
        ], false)}
      </section>`;
  }

  function renderInventory() {
    const products = [...state.products].sort((a, b) => a.name.localeCompare(b.name));
    const movements = [...state.inventory].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return `<div class="module-heading"><div><p class="eyebrow">ALMACÉN</p><h2>Inventario</h2><p>El stock actual se calcula desde el stock inicial y los movimientos de compras, ventas y ajustes.</p></div></div>
      <section class="panel"><div class="panel-heading"><div><p class="eyebrow">AJUSTE MANUAL</p><h3>Registrar movimiento</h3></div></div>
        <form class="inline-form" data-action-form="inventory">
          <label class="grow">Producto<select name="productId" required><option value="">Selecciona producto</option>${state.products.filter((item) => item.status === 'Activo').map((item) => `<option value="${escapeAttr(item.id)}">${escapeHtml(item.name)} · stock ${getStock(item)}</option>`).join('')}</select></label>
          <label>Tipo<select name="type" required><option>Entrada</option><option>Salida</option><option>Ajuste</option></select></label>
          <label>Cantidad<input name="quantity" type="number" step="1" required></label>
          <label>Fecha<input name="date" type="date" value="${localDate()}" required></label>
          <label>Nota<input name="notes" maxlength="180"></label>
          <button class="button button-primary" type="submit">Guardar movimiento</button>
        </form>
        <p class="form-hint">En un ajuste, usa una cantidad positiva para sumar stock o negativa para restarlo.</p>
      </section>
      <section class="panel"><div class="panel-heading"><div><p class="eyebrow">EXISTENCIAS</p><h3>Stock actual</h3></div></div>
        ${genericTable('inventory-products', products, [
          { key: 'code', label: 'Código' }, { key: 'name', label: 'Producto' },
          { key: 'category', label: 'Categoría' }, { key: 'stock', label: 'Disponible', type: 'stock' },
          { key: 'minimumStock', label: 'Mínimo' }, { key: 'price', label: 'Precio venta', type: 'money' },
        ], false)}
      </section>
      <section class="panel"><div class="panel-heading"><div><p class="eyebrow">TRAZABILIDAD</p><h3>Movimientos recientes</h3></div></div>
        ${genericTable('inventory', movements, [
          { key: 'date', label: 'Fecha', type: 'date' }, { key: 'productId', label: 'Producto', source: 'products' },
          { key: 'type', label: 'Movimiento' }, { key: 'quantity', label: 'Cantidad' }, { key: 'reference', label: 'Referencia' },
        ], false)}
      </section>`;
  }

  function renderSales() {
    const products = state.products.filter((item) => item.status === 'Activo' && getStock(item) > 0);
    const rows = [...state.sales].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const total = draftCart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    return `<div class="module-heading"><div><p class="eyebrow">PUNTO DE VENTA</p><h2>Ventas</h2><p>Una venta puede incluir varios artículos; el stock y la caja se actualizan juntos.</p></div></div>
      <div class="split-grid">
        <section class="panel"><div class="panel-heading"><div><p class="eyebrow">NUEVA VENTA</p><h3>Agregar productos</h3></div></div>
          <form class="inline-form" data-action-form="cart-item">
            <label class="grow">Producto<select name="productId" required><option value="">Selecciona producto</option>${products.map((item) => `<option value="${escapeAttr(item.id)}">${escapeHtml(item.name)} · stock ${getStock(item)} · ${escapeHtml(money(item.price))}</option>`).join('')}</select></label>
            <label>Cantidad<input name="quantity" type="number" min="1" step="1" value="1" required></label>
            <button class="button button-quiet" type="submit">Añadir</button>
          </form>
          <div class="cart-list">${draftCart.length ? draftCart.map((item, index) => `<div class="cart-item"><span>${escapeHtml(item.name)} × ${item.quantity}</span><strong>${money(item.unitPrice * item.quantity)}</strong><button class="button-link" type="button" data-remove-cart="${index}" aria-label="Quitar ${escapeAttr(item.name)}">Quitar</button></div>`).join('') : '<p class="empty">Agrega uno o más productos a la venta.</p>'}</div>
          <div class="cart-total"><span>Total</span><strong>${money(total)}</strong></div>
          <form class="form-grid" data-action-form="sale-checkout">
            <div class="fields-grid">
              <label>Cliente (opcional)<select name="clientId"><option value="">Venta sin cliente</option>${state.clients.filter((item) => item.status === 'Activo').map((item) => `<option value="${escapeAttr(item.id)}">${escapeHtml(fullName(item))}</option>`).join('')}</select></label>
              ${configuredSelect('method', 'Método de pago', 'paymentMethods')}
              <label>Fecha<input name="date" type="date" value="${localDate()}" required></label>
            </div>
            <div class="form-actions"><button class="button button-primary" type="submit" ${draftCart.length ? '' : 'disabled'}>Confirmar venta</button></div>
          </form>
        </section>
        <section class="panel"><div class="panel-heading"><div><p class="eyebrow">HISTORIAL</p><h3>Ventas recientes</h3></div></div>
          ${genericTable('sales', rows, [
            { key: 'date', label: 'Fecha', type: 'date' }, { key: 'id', label: 'N.º venta' },
            { key: 'clientId', label: 'Cliente', source: 'clients' }, { key: 'total', label: 'Total', type: 'money' },
            { key: 'method', label: 'Método' }, { key: 'status', label: 'Estado', type: 'status' },
          ], false)}
        </section>
      </div>
      <section class="panel"><div class="panel-heading"><div><p class="eyebrow">DETALLE_VENTAS</p><h3>Artículos vendidos</h3></div></div>
        ${genericTable('saleDetails', state.saleDetails, [
          { key: 'saleId', label: 'N.º venta' }, { key: 'productId', label: 'Producto', source: 'products' },
          { key: 'quantity', label: 'Cantidad' }, { key: 'unitPrice', label: 'Precio', type: 'money' },
          { key: 'subtotal', label: 'Subtotal', type: 'money' },
        ], false)}
      </section>`;
  }

  function renderPurchases() {
    const products = state.products.filter((item) => item.status === 'Activo');
    const suppliers = state.suppliers.filter((item) => item.status === 'Activo');
    return `<div class="module-heading"><div><p class="eyebrow">ABASTECIMIENTO</p><h2>Compras</h2><p>Registra una adquisición de productos; las unidades se suman al inventario.</p></div></div>
      <section class="panel"><div class="panel-heading"><div><p class="eyebrow">NUEVA COMPRA</p><h3>Registrar adquisición</h3></div></div>
        <form class="inline-form" data-action-form="purchase">
          <label class="grow">Proveedor<select name="supplierId" required><option value="">Selecciona proveedor</option>${suppliers.map((item) => `<option value="${escapeAttr(item.id)}">${escapeHtml(item.name)}</option>`).join('')}</select></label>
          <label>Producto<select name="productId" required><option value="">Selecciona producto</option>${products.map((item) => `<option value="${escapeAttr(item.id)}">${escapeHtml(item.name)}</option>`).join('')}</select></label>
          <label>Cantidad<input name="quantity" type="number" min="1" step="1" required></label>
          <label>Costo unitario (S/)<input name="unitCost" type="number" min="0" step=".01" required></label>
          <label>Fecha<input name="date" type="date" value="${localDate()}" required></label>
          <label>¿Pagada?<select name="paid" required><option value="yes">Sí</option><option value="no">Pendiente</option></select></label>
          ${configuredSelect('method', 'Método', 'paymentMethods')}
          <button class="button button-primary" type="submit">Registrar compra</button>
        </form>
      </section>
      <section class="panel"><div class="panel-heading"><div><p class="eyebrow">HISTORIAL</p><h3>Compras registradas</h3></div></div>
        ${genericTable('purchases', [...state.purchases].sort((a, b) => String(b.date).localeCompare(String(a.date))), [
          { key: 'date', label: 'Fecha', type: 'date' }, { key: 'id', label: 'N.º compra' },
          { key: 'supplierId', label: 'Proveedor', source: 'suppliers' }, { key: 'total', label: 'Total', type: 'money' },
          { key: 'status', label: 'Estado', type: 'status' },
        ], false)}
      </section>`;
  }

  function reportData(month) {
    const inMonth = (value) => String(value || '').startsWith(month);
    const cash = state.cash.filter((item) => inMonth(item.date));
    const area = (name) => cash.filter((item) => cashArea(item) === name);
    const sum = (list, type) => list.filter((item) => item.type === type).reduce((total, item) => total + Number(item.amount || 0), 0);
    const sales = state.sales.filter((item) => inMonth(item.date));
    const saleIds = new Set(sales.map((item) => item.id));
    const details = state.saleDetails.filter((item) => saleIds.has(item.saleId));
    const gymCash = area('Gimnasio');
    const storeCash = area('Tienda');
    const operationCash = area('Operación');
    return {
      month,
      cash,
      gymCash,
      storeCash,
      operationCash,
      gymIncome: sum(gymCash, 'Ingreso'),
      gymOut: sum(gymCash, 'Egreso'),
      storeIncome: sum(storeCash, 'Ingreso'),
      storeOut: sum(storeCash, 'Egreso'),
      operationIncome: sum(operationCash, 'Ingreso'),
      operationOut: sum(operationCash, 'Egreso'),
      income: sum(cash, 'Ingreso'),
      cashOut: sum(cash, 'Egreso'),
      payments: state.payments.filter((item) => inMonth(item.date)),
      sales,
      details,
      purchases: state.purchases.filter((item) => inMonth(item.date)),
      expenses: state.expenses.filter((item) => inMonth(item.date)),
      memberships: state.memberships.filter((item) => inMonth(item.start)),
      finalizadas: state.memberships.filter((item) => inMonth(item.closedAt)),
      lowStock: state.products.filter((item) => item.status === 'Activo' && getStock(item) <= Number(item.minimumStock)),
      salesTotal: sales.reduce((total, item) => total + Number(item.total || 0), 0),
      salesCost: details.reduce((total, item) => total + Number(item.quantity) * Number(productFor(item.productId)?.cost || 0), 0),
      newClients: state.clients.filter((item) => inMonth(item.joined)).length,
      activeMemberships: state.memberships.filter((item) => currentMembershipStatus(item) === 'Activa').length,
      expiredMemberships: state.memberships.filter((item) => currentMembershipStatus(item) === 'Vencida').length,
    };
  }

  function movementDetail(entry) {
    const reference = String(entry.reference || '');
    if (reference.startsWith('PAG')) {
      const payment = state.payments.find((item) => item.id === reference);
      return payment ? `${fullName(clientFor(payment.clientId)) || 'Cliente'} · ${payment.concept}` : 'Pago de membresía';
    }
    if (reference.startsWith('VEN')) {
      const sale = state.sales.find((item) => item.id === reference);
      const items = state.saleDetails.filter((item) => item.saleId === reference);
      return `${fullName(clientFor(sale?.clientId)) || 'Venta de mostrador'} · ${items.length} artículo(s)`;
    }
    if (reference.startsWith('COM')) {
      const purchase = state.purchases.find((item) => item.id === reference);
      return `${supplierFor(purchase?.supplierId)?.name || 'Compra'} · ${purchase?.status || ''}`;
    }
    return entry.notes || 'Movimiento manual';
  }

  function movementRows(month) {
    const area = filters.movArea || 'Todas';
    const type = filters.movType || 'Todos';
    return state.cash
      .filter((item) => String(item.date).startsWith(month))
      .filter((item) => area === 'Todas' || cashArea(item) === area)
      .filter((item) => type === 'Todos' || item.type === type)
      .sort((a, b) => `${b.date}${b.id}`.localeCompare(`${a.date}${a.id}`))
      .map((item) => ({ ...item, area: cashArea(item), detail: movementDetail(item) }));
  }

  function renderReports() {
    const month = filters.reportMonth || localDate().slice(0, 7);
    const data = reportData(month);
    const rows = movementRows(month);
    return `<div class="module-heading"><div><p class="eyebrow">ANÁLISIS</p><h2>Reportes</h2><p>Cada área se reporta por separado: gimnasio, tienda y movimientos de caja. Exporta solo lo que necesitas a Excel.</p></div></div>
      <section class="panel"><div class="panel-heading summary-heading"><div><p class="eyebrow">PERÍODO</p><h3>Resumen general</h3></div>
        <label class="month-filter">Mes<input type="month" data-report-month value="${escapeAttr(month)}"></label>
      </div>
      <div class="summary-cards">
        <div class="summary-card"><span>Ingresos totales</span><strong>${money(data.income)}</strong></div>
        <div class="summary-card"><span>Egresos totales</span><strong>${money(data.cashOut)}</strong></div>
        <div class="summary-card"><span>Resultado del mes</span><strong>${money(data.income - data.cashOut)}</strong></div>
        <div class="summary-card"><span>Gimnasio (neto)</span><strong>${money(data.gymIncome - data.gymOut)}</strong></div>
        <div class="summary-card"><span>Tienda (neto)</span><strong>${money(data.storeIncome - data.storeOut)}</strong></div>
        <div class="summary-card"><span>Operación (neto)</span><strong>${money(data.operationIncome - data.operationOut)}</strong></div>
      </div>
      <div class="form-actions">
        <button class="button button-primary" type="button" data-export-excel="todo"><span aria-hidden="true">⬇</span> Excel completo con gráficos</button>
        <button class="button button-quiet" type="button" data-export-report>CSV de movimientos</button>
      </div>
      </section>

      <section class="panel report-area" id="report-gimnasio">
        <div class="panel-heading"><div><p class="eyebrow">ÁREA 1 · GIMNASIO</p><h3>Membresías, pagos y clientes</h3></div><button class="button button-quiet button-small" type="button" data-export-excel="gimnasio">Excel del gimnasio</button></div>
        <div class="summary-cards">
          <div class="summary-card"><span>Ingresos del gimnasio</span><strong>${money(data.gymIncome)}</strong></div>
          <div class="summary-card"><span>Egresos del gimnasio</span><strong>${money(data.gymOut)}</strong></div>
          <div class="summary-card"><span>Membresías nuevas</span><strong>${data.memberships.length}</strong></div>
          <div class="summary-card"><span>Clientes nuevos</span><strong>${data.newClients}</strong></div>
          <div class="summary-card"><span>Activas / vencidas</span><strong>${data.activeMemberships} / ${data.expiredMemberships}</strong></div>
          <div class="summary-card"><span>Membresías finalizadas</span><strong>${data.finalizadas.length}</strong></div>
        </div>
        ${genericTable('report-payments', data.payments, [
          { key: 'date', label: 'Fecha', type: 'date' }, { key: 'clientId', label: 'Cliente', source: 'clients' },
          { key: 'concept', label: 'Concepto' }, { key: 'paidAmount', label: 'Abono', type: 'money' },
          { key: 'method', label: 'Método' }, { key: 'status', label: 'Estado', type: 'status' },
        ], false)}
      </section>

      <section class="panel report-area" id="report-tienda">
        <div class="panel-heading"><div><p class="eyebrow">ÁREA 2 · TIENDA</p><h3>Ventas, compras y stock</h3></div><button class="button button-quiet button-small" type="button" data-export-excel="tienda">Excel de la tienda</button></div>
        <div class="summary-cards">
          <div class="summary-card"><span>Ventas de productos</span><strong>${money(data.salesTotal)}</strong></div>
          <div class="summary-card"><span>Margen bruto estimado</span><strong>${money(data.salesTotal - data.salesCost)}</strong></div>
          <div class="summary-card"><span>Compras del mes</span><strong>${money(data.purchases.reduce((total, item) => total + Number(item.total || 0), 0))}</strong></div>
          <div class="summary-card"><span>Productos con stock bajo</span><strong>${data.lowStock.length}</strong></div>
        </div>
        ${genericTable('report-sales', data.sales.map((item) => ({ ...item, items: state.saleDetails.filter((detail) => detail.saleId === item.id).length })), [
          { key: 'date', label: 'Fecha', type: 'date' }, { key: 'id', label: 'Venta' },
          { key: 'clientId', label: 'Cliente', source: 'clients' }, { key: 'items', label: 'Artículos' },
          { key: 'total', label: 'Total', type: 'money' }, { key: 'method', label: 'Método' },
        ], false)}
      </section>

      <section class="panel report-area" id="report-movimientos">
        <div class="panel-heading"><div><p class="eyebrow">ÁREA 3 · MOVIMIENTOS</p><h3>Detalle de caja</h3></div><button class="button button-quiet button-small" type="button" data-export-excel="movimientos">Excel de movimientos</button></div>
        <div class="movement-filters">
          <label>Área<select data-mov-filter="area">
            ${['Todas', ...AREAS].map((item) => `<option ${item === (filters.movArea || 'Todas') ? 'selected' : ''}>${item}</option>`).join('')}
          </select></label>
          <label>Tipo<select data-mov-filter="type">
            ${['Todos', 'Ingreso', 'Egreso'].map((item) => `<option ${item === (filters.movType || 'Todos') ? 'selected' : ''}>${item}</option>`).join('')}
          </select></label>
          <span class="movement-count">${rows.length} movimiento(s) · ${money(rows.reduce((total, item) => total + (item.type === 'Ingreso' ? Number(item.amount) : -Number(item.amount)), 0))} neto</span>
        </div>
        ${genericTable('report-movements', rows, [
          { key: 'date', label: 'Fecha', type: 'date' }, { key: 'area', label: 'Área' },
          { key: 'type', label: 'Tipo', type: 'status' }, { key: 'concept', label: 'Concepto' },
          { key: 'detail', label: 'Detalle' }, { key: 'method', label: 'Método' },
          { key: 'reference', label: 'Referencia' }, { key: 'amount', label: 'Importe', type: 'money' },
        ], false)}
      </section>`;
  }

  function renderConfiguration() {
    const values = state.settings;
    const saved = connection;
    return `<div class="module-heading"><div><p class="eyebrow">SISTEMA Y ALMACENAMIENTO</p><h2>Configuración</h2><p>${localDemo ? 'En esta demo puedes personalizar los datos visibles; los cambios duran solo mientras la página permanezca abierta.' : 'Los registros operativos se guardan en Google Sheets; esta configuración de conexión queda en este navegador.'}</p></div></div>
      <div class="split-grid">
        <section class="panel"><div class="panel-heading"><div><p class="eyebrow">DATOS DEL NEGOCIO</p><h3>Información general</h3></div></div>
          <form class="form-grid" data-action-form="settings">
            <label>Nombre del gimnasio<input name="gymName" maxlength="120" value="${escapeAttr(values.gymName || '')}" required></label>
            <label>Dirección<input name="address" maxlength="180" value="${escapeAttr(values.address || '')}"></label>
            <div class="fields-grid">
              <label>Teléfono<input name="phone" maxlength="40" value="${escapeAttr(values.phone || '')}"></label>
              <label>Correo<input name="email" type="email" maxlength="120" value="${escapeAttr(values.email || '')}"></label>
            </div>
            <label>Moneda<select name="currency"><option value="PEN" ${values.currency === 'PEN' ? 'selected' : ''}>Soles peruanos (PEN)</option><option value="USD" ${values.currency === 'USD' ? 'selected' : ''}>Dólares (USD)</option><option value="EUR" ${values.currency === 'EUR' ? 'selected' : ''}>Euros (EUR)</option></select></label>
            <label>Métodos de pago disponibles<input name="paymentMethods" maxlength="250" value="${escapeAttr(values.paymentMethods || '')}"></label>
            <label>Categorías de productos<input name="productCategories" maxlength="250" value="${escapeAttr(values.productCategories || '')}"></label>
            <label>Categorías de gastos<input name="expenseCategories" maxlength="250" value="${escapeAttr(values.expenseCategories || '')}"></label>
            <label>Tipos de movimiento de caja<input name="cashMovementTypes" maxlength="120" value="${escapeAttr(values.cashMovementTypes || '')}"></label>
            <div class="form-actions"><button class="button button-primary" type="submit">Guardar datos del gimnasio</button></div>
          </form>
        </section>
        ${localDemo ? '' : `<section class="panel"><div class="panel-heading"><div><p class="eyebrow">GOOGLE SHEETS</p><h3>Conexión de datos</h3></div></div>
          <form class="form-grid" data-action-form="connection">
            <label>URL de implementación de Apps Script<input name="url" type="url" inputmode="url" value="${escapeAttr(saved.url)}" placeholder="https://script.google.com/macros/s/.../exec" required></label>
            <label>Clave de acceso<input name="apiKey" type="password" autocomplete="new-password" value="${escapeAttr(saved.apiKey)}" required></label>
            <div class="config-actions">
              <button class="button button-quiet" type="submit" name="operation" value="connect">Probar conexión y cargar datos</button>
              <button class="button button-primary" type="submit" name="operation" value="setup">Crear hojas y cargar datos demo</button>
            </div>
          </form>
          <div class="config-note"><p><strong>Modo de muestra:</strong> las modificaciones se conservan solo durante esta sesión. Para iniciar una hoja vacía, la demo propone cargar registros ficticios; la operación no reemplaza datos si ya hay información.</p></div>
          <p class="disclaimer">La clave se guarda en el almacenamiento local de este navegador y se envía al Apps Script configurado. No uses una implementación pública con datos reales.</p>
        </section>`}
      </div>
      <section class="panel"><div class="panel-heading"><div><p class="eyebrow">MÓDULOS</p><h3>${localDemo ? 'Secciones incluidas en la demo' : 'Estructura de la hoja'}</h3></div></div>
        <p class="panel-description">Dashboard · Configuración · Clientes · Planes · Membresías · Pagos · Asistencias · Productos · Ventas · Detalle de ventas · Inventario · Proveedores · Compras · Personal · Servicios · Caja · Gastos · Reportes.</p>
      </section>`;
  }

  function renderView(view = currentView) {
    ensureState();
    currentView = viewTitles[view] ? view : 'dashboard';
    editingRecordId = modules[currentView] && editingRecordId
      && state[currentView]?.some((item) => item.id === editingRecordId) ? editingRecordId : '';
    $('#page-title').textContent = viewTitles[currentView];
    $$('.nav-link').forEach((button) => button.classList.toggle('active', button.dataset.view === currentView));
    let html;
    if (currentView === 'dashboard') html = renderDashboard();
    else if (currentView === 'memberships') html = renderMemberships();
    else if (currentView === 'payments') html = renderPayments();
    else if (currentView === 'attendance') html = renderAttendance();
    else if (currentView === 'inventory') html = renderInventory();
    else if (currentView === 'sales') html = renderSales();
    else if (currentView === 'purchases') html = renderPurchases();
    else if (currentView === 'reports') html = renderReports();
    else if (currentView === 'configuration') html = renderConfiguration();
    else if (modules[currentView]) html = renderEntityModule(currentView);
    else html = renderDashboard();
    $('#view-root').innerHTML = html;
  }

  async function commitChange(change, successMessage) {
    if (connectionMode === 'connection-error') {
      showStatus('No se guardó ningún cambio: restablece la conexión a Google Sheets antes de continuar.', 'error');
      return false;
    }
    const previous = cloneState();
    try {
      change();
      if (connectionMode === 'connected') {
        const result = await api('saveState', { state: cloneState(), revision });
        revision = Number(result.revision);
      }
      renderView();
      showStatus(
        connectionMode === 'connected'
          ? successMessage
          : localDemo
            ? `${successMessage} Solo en esta sesión; no se guarda en una base de datos.`
            : `${successMessage} Solo en esta sesión de demostración; conecta Sheets para conservarlo.`,
        connectionMode === 'connected' ? 'success' : 'info',
      );
      return true;
    } catch (error) {
      assignState(previous);
      renderView();
      showStatus(`No se guardó el cambio: ${error.message}`, 'error');
      return false;
    }
  }

  function formValues(form) {
    const data = Object.fromEntries(new FormData(form).entries());
    form.querySelectorAll('input[type="number"]').forEach((input) => {
      data[input.name] = Number(data[input.name]);
    });
    return data;
  }

  function saveEntity(key, values) {
    const module = modules[key];
    const record = state[key].find((item) => item.id === editingRecordId);
    if (key === 'clients') {
      const duplicate = state.clients.some((item) => item.dni === values.dni && item.id !== record?.id);
      if (duplicate) throw new Error('Ya existe un cliente con ese DNI.');
    }
    if (key === 'products') {
      const duplicate = state.products.some((item) => item.code.toLocaleLowerCase() === values.code.toLocaleLowerCase() && item.id !== record?.id);
      if (duplicate) throw new Error('Ya existe un producto con ese código.');
    }
    if (record) Object.assign(record, values);
    else state[key].unshift({ ...values, id: makeId(key.slice(0, 3).toUpperCase()) });
    editingRecordId = '';
  }

  function clientForMembershipRef(value) {
    const reference = String(value || '').trim().toLocaleLowerCase();
    return state.clients.find((client) => (
      client.id.toLocaleLowerCase() === reference || client.dni.toLocaleLowerCase() === reference
    ));
  }

  const AREAS = ['Gimnasio', 'Tienda', 'Operación'];

  /* Área de cada movimiento. Los registros antiguos (sin área) se deducen
     del concepto y la referencia para que los reportes sigan cuadrando. */
  function cashArea(entry) {
    if (entry && AREAS.includes(entry.area)) return entry.area;
    const concept = String(entry?.concept || '').toLocaleLowerCase();
    const reference = String(entry?.reference || '').toUpperCase();
    if (reference.startsWith('PAG') || concept.startsWith('pago') || concept.includes('membres')) return 'Gimnasio';
    if (reference.startsWith('VEN') || reference.startsWith('COM') || concept.includes('venta de productos') || concept.includes('compra de productos')) return 'Tienda';
    return 'Operación';
  }

  function addCashEntry({ type, concept, amount, date, method, reference, notes = '', area = '' }) {
    const record = {
      id: makeId('CAJ'),
      date,
      type,
      area: area || cashArea({ concept, reference }),
      concept,
      amount: Number(amount),
      method: method || 'Otro',
      reference: reference || '',
      notes,
    };
    state.cash.unshift(record);
    return record;
  }

  async function loadRemoteState() {
    const remote = await api('loadState');
    assignState(remote.state);
    revision = Number(remote.revision) || 0;
    setConnectionMode('connected');
    renderView();
  }

  async function connectFromForm(form, operation) {
    const values = formValues(form);
    connection = {
      url: values.url.trim().replace(/\/dev\/?$/, '/exec'),
      apiKey: values.apiKey.trim(),
    };
    saveConnection();
    setConnectionMode('connection-error');
    try {
      await api('ping');
      if (operation === 'setup') {
        const result = await api('setup', { demoState: sampleState() });
        await loadRemoteState();
        showStatus(result.seeded ? 'Pestañas creadas y datos de muestra cargados en Google Sheets.' : 'La estructura está lista; los registros existentes se conservaron.', 'success');
      } else {
        await loadRemoteState();
        showStatus('Conexión correcta. Los datos se cargaron desde Google Sheets.', 'success');
      }
    } catch (error) {
      setConnectionMode('connection-error');
      renderView();
      showStatus(`No se pudo conectar: ${error.message}`, 'error');
    }
  }

  async function handleMembership(form) {
    const values = formValues(form);
    const client = clientFor(values.clientId);
    const plan = planFor(values.planId);
    if (!client || !plan) throw new Error('Selecciona un cliente y un plan disponibles.');
    const amount = Number(plan.price);
    const paid = Number(values.paidAmount);
    if (paid < 0 || paid > amount) throw new Error('El abono inicial debe estar entre cero y el precio del plan.');
    const end = GymDomain.addDays(values.start, Number(plan.durationDays));
    const membership = {
      id: makeId('MEM'),
      clientId: client.id,
      planId: plan.id,
      start: values.start,
      end,
      amount,
      paid,
      status: paid >= amount ? 'Activa' : 'Pago pendiente',
      restrictions: String(values.restrictions || '').trim(),
    };
    state.memberships.unshift(membership);
    if (paid > 0) {
      const payment = {
        id: makeId('PAG'),
        clientId: client.id,
        membershipId: membership.id,
        concept: `Membresía ${plan.name}`,
        amount,
        paidAmount: paid,
        dueDate: end,
        date: localDate(),
        method: values.method,
        status: paid >= amount ? 'Pagado' : 'Parcial',
      };
      state.payments.unshift(payment);
      addCashEntry({ type: 'Ingreso', area: 'Gimnasio', concept: payment.concept, amount: paid, date: payment.date, method: payment.method, reference: payment.id });
    }
    filters.enrollClient = '';
  }

  async function handleMembershipManage(form) {
    const values = formValues(form);
    const membership = state.memberships.find((item) => item.id === values.membershipId);
    if (!membership) throw new Error('Selecciona una membresía registrada.');
    if (GymDomain.membershipClosed(membership)) throw new Error('Esa membresía ya está cerrada.');
    const today = localDate();
    const reason = String(values.reason || '').trim();

    if (values.operation === 'finalizar') {
      membership.status = 'Finalizada';
      membership.endReason = reason || 'Finalizada por el gimnasio';
      membership.closedAt = today;
      filters.manageMembership = '';
      return;
    }

    const plan = planFor(values.planId) || planFor(membership.planId);
    if (!plan || plan.status !== 'Activo') throw new Error('Selecciona un plan activo.');
    const extra = Number(values.paidAmount) || 0;
    if (extra < 0 || extra > Number(plan.price)) throw new Error('El abono debe estar entre cero y el precio del plan.');
    const start = values.operation === 'renovar' && membership.end >= today ? GymDomain.addDays(membership.end, 1) : today;
    const credit = values.operation === 'cambiar' ? GymDomain.membershipCredit(membership, today) : 0;
    const amount = Number(plan.price);
    const end = GymDomain.addDays(start, Number(plan.durationDays));
    const paid = Math.min(amount, Math.round((credit + extra) * 100) / 100);
    if (!['renovar', 'cambiar'].includes(values.operation)) throw new Error('Selecciona una acción válida.');

    const overlap = state.memberships.find((item) => (
      item.id !== membership.id && item.clientId === membership.clientId
      && !GymDomain.membershipClosed(item) && item.start <= end && item.end >= start
    ));
    if (overlap) throw new Error(`El cliente ya tiene la membresía ${overlap.id} en ese período.`);

    const nueva = {
      id: makeId('MEM'),
      clientId: membership.clientId,
      planId: plan.id,
      start,
      end,
      amount,
      paid,
      status: paid >= amount ? 'Activa' : 'Pago pendiente',
      restrictions: membership.restrictions || '',
      previousMembershipId: membership.id,
      notes: reason,
    };
    state.memberships.unshift(nueva);

    if (values.operation === 'cambiar') {
      membership.status = 'Finalizada';
      membership.endReason = `Cambio de plan a ${plan.name}${reason ? `: ${reason}` : ''}`;
      membership.closedAt = today;
      membership.replacedBy = nueva.id;
    } else {
      membership.renewedBy = nueva.id;
    }

    if (extra > 0) {
      const payment = {
        id: makeId('PAG'),
        clientId: membership.clientId,
        membershipId: nueva.id,
        concept: `${values.operation === 'cambiar' ? 'Cambio' : 'Renovación'} a ${plan.name}`,
        amount,
        paidAmount: extra,
        dueDate: end,
        date: today,
        method: values.method,
        status: paid >= amount ? 'Pagado' : 'Parcial',
      };
      state.payments.unshift(payment);
      addCashEntry({ type: 'Ingreso', area: 'Gimnasio', concept: payment.concept, amount: extra, date: today, method: payment.method, reference: payment.id });
    }
    if (credit > 0) {
      state.payments.unshift({
        id: makeId('PAG'),
        clientId: membership.clientId,
        membershipId: nueva.id,
        concept: 'Saldo a favor por cambio de plan',
        amount,
        paidAmount: credit,
        dueDate: end,
        date: today,
        method: 'Saldo a favor',
        status: 'Aplicado',
      });
    }
    filters.manageMembership = '';
  }

  async function handlePayment(form) {
    const values = formValues(form);
    const amount = Number(values.amount);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('El importe debe ser mayor que cero.');
    const membership = state.memberships.find((item) => item.id === values.membershipId);
    const clientId = membership?.clientId || values.clientId;
    if (membership) {
      const balance = GymDomain.outstandingBalance(membership);
      if (amount > balance) throw new Error(`El abono supera el saldo pendiente de ${money(balance)}.`);
      membership.paid = Number(membership.paid) + amount;
      membership.status = membership.paid >= Number(membership.amount) ? 'Activa' : 'Pago pendiente';
    }
    const payment = {
      id: makeId('PAG'),
      clientId: clientId || '',
      membershipId: membership?.id || '',
      concept: values.concept,
      amount: membership?.amount || amount,
      paidAmount: amount,
      dueDate: membership?.end || '',
      date: values.date,
      method: values.method,
      status: membership && membership.paid < membership.amount ? 'Parcial' : 'Pagado',
    };
    state.payments.unshift(payment);
    addCashEntry({ type: 'Ingreso', area: 'Gimnasio', concept: payment.concept, amount, date: payment.date, method: payment.method, reference: payment.id });
  }

  function registerAttendance(client, date, time) {
    const access = GymDomain.attendanceAccess({
      client,
      memberships: state.memberships,
      attendances: state.attendances,
      date,
    });
    state.attendances.unshift({
      id: makeId('ASI'),
      clientId: client.id,
      date,
      time,
      result: access.allowed ? 'Permitido' : 'Denegado',
      notes: access.reason,
    });
    lastAttendanceResult = {
      allowed: access.allowed,
      reason: access.reason,
      clientName: fullName(client),
      date,
      time,
    };
    return access.allowed;
  }

  async function handleAttendance(form) {
    const values = formValues(form);
    const client = clientForMembershipRef(values.clientRef);
    if (!client) {
      lastAttendanceResult = {
        allowed: false,
        reason: 'No encontramos un cliente con ese DNI o código.',
        clientName: values.clientRef,
        date: values.date,
        time: values.time,
      };
      return false;
    }
    return registerAttendance(client, values.date, values.time);
  }

  async function handleFingerprintScan(form) {
    const values = formValues(form);
    const templateId = String(values.fingerprintId || '').trim();
    const client = state.clients.find((item) => item.fingerprintId === templateId);
    const date = localDate();
    const time = new Date().toTimeString().slice(0, 5);
    if (!client) {
      lastAttendanceResult = {
        allowed: false,
        reason: 'La huella no coincide con ninguna plantilla registrada.',
        clientName: templateId,
        date,
        time,
      };
      return false;
    }
    return registerAttendance(client, date, time);
  }

  async function addCartItem(form) {
    const values = formValues(form);
    const product = productFor(values.productId);
    const quantity = Number(values.quantity);
    if (!product || product.status !== 'Activo') throw new Error('El producto seleccionado no está disponible.');
    const alreadyInCart = draftCart.filter((item) => item.productId === product.id).reduce((sum, item) => sum + item.quantity, 0);
    if (!Number.isInteger(quantity) || quantity < 1 || alreadyInCart + quantity > getStock(product)) {
      throw new Error(`Stock insuficiente de ${product.name}. Disponible: ${Math.max(0, getStock(product) - alreadyInCart)}.`);
    }
    const existing = draftCart.find((item) => item.productId === product.id);
    if (existing) existing.quantity += quantity;
    else draftCart.push({ productId: product.id, name: product.name, quantity, unitPrice: Number(product.price) });
    renderView('sales');
    showStatus(`${product.name} agregado a la venta.`, 'success');
  }

  async function checkoutSale(form) {
    if (!draftCart.length) throw new Error('Agrega por lo menos un producto a la venta.');
    const values = formValues(form);
    const total = draftCart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const saleId = makeId('VEN');
    for (const item of draftCart) {
      const product = productFor(item.productId);
      if (!product || getStock(product) < item.quantity) throw new Error(`Stock insuficiente de ${item.name}. Actualiza el inventario antes de registrar.`);
    }
    state.sales.unshift({
      id: saleId,
      clientId: values.clientId || '',
      date: values.date,
      total: Math.round(total * 100) / 100,
      method: values.method,
      status: 'Completada',
    });
    draftCart.forEach((item) => {
      state.saleDetails.unshift({
        id: makeId('DET'),
        saleId,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: Math.round(item.unitPrice * item.quantity * 100) / 100,
      });
      state.inventory.unshift({
        id: makeId('INV'),
        productId: item.productId,
        date: values.date,
        type: 'Salida',
        quantity: item.quantity,
        reference: saleId,
        notes: 'Venta de productos',
      });
    });
    addCashEntry({ type: 'Ingreso', area: 'Tienda', concept: 'Venta de productos', amount: total, date: values.date, method: values.method, reference: saleId });
    draftCart = [];
  }

  async function handleInventory(form) {
    const values = formValues(form);
    const product = productFor(values.productId);
    if (!product) throw new Error('Selecciona un producto válido.');
    const quantity = Number(values.quantity);
    if (!Number.isInteger(quantity) || quantity === 0) throw new Error('La cantidad debe ser un entero distinto de cero.');
    if (values.type !== 'Ajuste' && quantity < 1) throw new Error('Entradas y salidas requieren una cantidad positiva.');
    const signedQuantity = values.type === 'Salida' ? -quantity : quantity;
    if (getStock(product) + signedQuantity < 0) throw new Error('El movimiento dejaría el stock por debajo de cero.');
    state.inventory.unshift({
      id: makeId('INV'),
      productId: product.id,
      date: values.date,
      type: values.type,
      quantity: values.type === 'Salida' ? Math.abs(quantity) : quantity,
      reference: 'Ajuste manual',
      notes: values.notes || '',
    });
  }

  async function handlePurchase(form) {
    const values = formValues(form);
    const product = productFor(values.productId);
    const supplier = supplierFor(values.supplierId);
    const quantity = Number(values.quantity);
    const unitCost = Number(values.unitCost);
    if (!product || !supplier) throw new Error('Selecciona un producto y un proveedor válidos.');
    if (!Number.isInteger(quantity) || quantity < 1 || unitCost < 0) throw new Error('Revisa la cantidad y el costo unitario.');
    const total = Math.round(quantity * unitCost * 100) / 100;
    const purchaseId = makeId('COM');
    const paid = values.paid === 'yes';
    state.purchases.unshift({
      id: purchaseId,
      supplierId: supplier.id,
      date: values.date,
      total,
      method: values.method,
      status: paid ? 'Pagada' : 'Pendiente',
      itemsJson: JSON.stringify([{ productId: product.id, quantity, unitCost, subtotal: total }]),
    });
    state.inventory.unshift({
      id: makeId('INV'),
      productId: product.id,
      date: values.date,
      type: 'Entrada',
      quantity,
      reference: purchaseId,
      notes: `Compra a ${supplier.name}`,
    });
    if (paid) addCashEntry({ type: 'Egreso', area: 'Tienda', concept: 'Compra de productos', amount: total, date: values.date, method: values.method, reference: purchaseId });
  }

  async function handleSubmit(event) {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    event.preventDefault();
    const action = form.dataset.actionForm;
    if (form.dataset.entityForm) {
      const key = form.dataset.entityForm;
      const values = formValues(form);
      await commitChange(() => {
        saveEntity(key, values);
        if (key === 'expenses' && values.status === 'Pagado') {
          addCashEntry({ type: 'Egreso', area: 'Operación', concept: values.description, amount: values.amount, date: values.date, method: values.method, reference: '' });
        }
      }, `${modules[key].title} guardado.`);
      return;
    }
    if (action === 'settings') {
      const values = formValues(form);
      await commitChange(() => { state.settings = { ...state.settings, ...values }; }, 'Datos del gimnasio guardados.');
      return;
    }
    if (action === 'connection') {
      const operation = event.submitter?.value || 'connect';
      await connectFromForm(form, operation);
      return;
    }
    const handlers = {
      membership: handleMembership,
      'membership-manage': handleMembershipManage,
      payment: handlePayment,
      attendance: handleAttendance,
      'fingerprint-scan': handleFingerprintScan,
      'cart-item': addCartItem,
      'sale-checkout': checkoutSale,
      inventory: handleInventory,
      purchase: handlePurchase,
    };
    const handler = handlers[action];
    if (!handler) return;
    const isCartDraft = action === 'cart-item';
    if (isCartDraft) {
      try {
        await handler(form);
        form.reset();
      } catch (error) {
        showStatus(error.message, 'error');
      }
      return;
    }
    const previousCart = draftCart.map((item) => ({ ...item }));
    const successMessages = {
      membership: 'Membresía registrada.',
      'membership-manage': 'Membresía actualizada.',
      payment: 'Pago registrado.',
      attendance: 'Asistencia verificada y registrada.',
      'fingerprint-scan': 'Huella identificada y asistencia registrada.',
      'sale-checkout': 'Venta registrada; el inventario y la caja se actualizaron.',
      inventory: 'Movimiento de inventario registrado.',
      purchase: 'Compra registrada; el stock se actualizó.',
    };
    lastAttendanceResult = null;
    const saved = await commitChange(() => handler(form), successMessages[action]);
    if (!saved) draftCart = previousCart;
    else if (['attendance', 'fingerprint-scan'].includes(action) && lastAttendanceResult && !lastAttendanceResult.allowed) {
      showStatus(`Acceso denegado: ${lastAttendanceResult.reason}`, 'error');
    }
  }

  function resetEntityForm() {
    editingRecordId = '';
    renderView();
  }

  async function archiveRecord(key, id) {
    const record = state[key]?.find((item) => item.id === id);
    if (!record) return;
    const name = record.name || fullName(record) || record.code || 'registro';
    if (!window.confirm(`¿Archivar "${name}"? El registro se conservará en el historial.`)) return;
    const saved = await commitChange(() => { record.status = 'Inactivo'; }, 'Registro archivado.');
    if (saved) editingRecordId = '';
  }

  function editRecord(key, id) {
    if (!modules[key]) return;
    editingRecordId = id;
    renderView(key);
    $('#view-root').querySelector('[data-entity-form]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function exportReport() {
    const month = filters.reportMonth || localDate().slice(0, 7);
    const rows = movementRows(month);
    const csvRows = [
      ['Fecha', 'Área', 'Tipo', 'Concepto', 'Detalle', 'Importe', 'Método', 'Referencia'],
      ...rows.map((item) => [item.date, item.area, item.type, item.concept, item.detail, item.amount, item.method, item.reference]),
    ];
    const csv = `\uFEFF${csvRows.map((row) => row.map(csvCell).join(';')).join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `movimientos-${month}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function csvCell(value) {
    return `"${String(value ?? '').replace(/"/g, '""')}"`;
  }

  let excelLoader = null;

  function loadExcelJs() {
    if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
    if (!excelLoader) {
      excelLoader = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = '../../assets/vendor/exceljs/exceljs.min.js';
        script.onload = () => (window.ExcelJS ? resolve(window.ExcelJS) : reject(new Error('La librería no se inicializó.')));
        script.onerror = () => reject(new Error('No se pudo cargar la librería de Excel.'));
        document.head.append(script);
      });
    }
    return excelLoader;
  }

  function chartPng(draw, width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'), width, height);
    return canvas.toDataURL('image/png');
  }

  function barChartPng(items, title) {
    return chartPng((c, W, H) => {
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#0f172a';
      c.font = '700 26px Segoe UI, Arial';
      c.fillText(title, 30, 42);
      const max = Math.max(1, ...items.map((item) => item.value));
      const left = 40;
      const bottom = H - 58;
      const top = 86;
      const chartHeight = bottom - top;
      const slot = (W - left * 2) / Math.max(1, items.length);
      const barWidth = Math.min(92, slot * 0.55);
      items.forEach((item, index) => {
        const height = Math.max(4, (item.value / max) * chartHeight);
        const x = left + slot * index + (slot - barWidth) / 2;
        const y = bottom - height;
        const gradient = c.createLinearGradient(0, y, 0, bottom);
        gradient.addColorStop(0, '#38bdf8');
        gradient.addColorStop(1, '#0369a1');
        c.fillStyle = gradient;
        c.beginPath();
        c.roundRect(x, y, barWidth, height, 10);
        c.fill();
        c.fillStyle = '#0f172a';
        c.font = '600 18px Segoe UI, Arial';
        c.textAlign = 'center';
        c.fillText(item.label, x + barWidth / 2, bottom + 26);
        c.fillStyle = '#0369a1';
        c.font = '700 17px Segoe UI, Arial';
        c.fillText(`S/ ${Math.round(item.value)}`, x + barWidth / 2, y - 10);
      });
      c.strokeStyle = '#e2e8f0';
      c.beginPath();
      c.moveTo(left, bottom);
      c.lineTo(W - left, bottom);
      c.stroke();
    }, 900, 420);
  }

  function donutChartPng(items, title) {
    return chartPng((c, W, H) => {
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#0f172a';
      c.font = '700 26px Segoe UI, Arial';
      c.fillText(title, 30, 42);
      const total = items.reduce((sum, item) => sum + item.value, 0);
      const cx = 180;
      const cy = 240;
      const radius = 115;
      let start = -Math.PI / 2;
      items.forEach((item) => {
        const angle = total ? (item.value / total) * Math.PI * 2 : 0;
        c.beginPath();
        c.moveTo(cx, cy);
        c.arc(cx, cy, radius, start, start + angle);
        c.closePath();
        c.fillStyle = item.color;
        c.fill();
        start += angle;
      });
      c.beginPath();
      c.arc(cx, cy, radius * 0.58, 0, Math.PI * 2);
      c.fillStyle = '#ffffff';
      c.fill();
      c.fillStyle = '#0f172a';
      c.textAlign = 'center';
      c.font = '700 28px Segoe UI, Arial';
      c.fillText(`S/ ${Math.round(total)}`, cx, cy + 4);
      c.fillStyle = '#64748b';
      c.font = '500 17px Segoe UI, Arial';
      c.fillText('Ingresos del mes', cx, cy + 30);
      c.textAlign = 'left';
      items.forEach((item, index) => {
        const y = 180 + index * 44;
        c.fillStyle = item.color;
        c.beginPath();
        c.roundRect(340, y - 14, 20, 20, 6);
        c.fill();
        c.fillStyle = '#0f172a';
        c.font = '600 18px Segoe UI, Arial';
        c.fillText(item.label, 372, y + 2);
        c.fillStyle = '#64748b';
        c.font = '500 16px Segoe UI, Arial';
        c.fillText(`S/ ${Math.round(item.value)}`, 372, y + 24);
      });
    }, 520, 420);
  }

  async function exportExcel(scope = 'todo') {
    const month = filters.reportMonth || localDate().slice(0, 7);
    const data = reportData(month);
    showStatus('Generando el Excel con tus datos…', 'info');
    try {
      await loadExcelJs();
      const wb = new window.ExcelJS.Workbook();
      wb.creator = 'DMA GYM · SBM TECH';
      wb.created = new Date();
      const MONEY = '"S/ "#,##0.00';
      const headerStyle = (cell) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
        cell.alignment = { vertical: 'middle' };
      };
      const addTable = (name, columns, rows) => {
        const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
        ws.columns = columns.map((column) => ({ header: column.header, key: column.key, width: column.width || 18 }));
        rows.forEach((row) => ws.addRow(row));
        ws.getRow(1).eachCell(headerStyle);
        ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
        columns.forEach((column, index) => { if (column.money) ws.getColumn(index + 1).numFmt = MONEY; });
        return ws;
      };

      const movs = (scope === 'gimnasio' ? data.gymCash : scope === 'tienda' ? data.storeCash : data.cash)
        .slice()
        .sort((a, b) => `${b.date}${b.id}`.localeCompare(`${a.date}${a.id}`))
        .map((item) => ({
          date: item.date,
          area: cashArea(item),
          type: item.type,
          concept: item.concept,
          detail: movementDetail(item),
          method: item.method || '',
          reference: item.reference || '',
          amount: Number(item.amount) || 0,
        }));
      addTable('Movimientos', [
        { header: 'Fecha', key: 'date', width: 12 },
        { header: 'Área', key: 'area', width: 12 },
        { header: 'Tipo', key: 'type', width: 10 },
        { header: 'Concepto', key: 'concept', width: 30 },
        { header: 'Detalle', key: 'detail', width: 42 },
        { header: 'Método', key: 'method', width: 14 },
        { header: 'Referencia', key: 'reference', width: 15 },
        { header: 'Importe', key: 'amount', width: 14, money: true },
      ], movs);

      if (scope !== 'movimientos') {
        if (scope !== 'tienda') {
          addTable('Pagos', [
            { header: 'Fecha', key: 'date', width: 12 },
            { header: 'Cliente', key: 'client', width: 28 },
            { header: 'Concepto', key: 'concept', width: 28 },
            { header: 'Importe', key: 'amount', width: 13, money: true },
            { header: 'Abono', key: 'paidAmount', width: 13, money: true },
            { header: 'Método', key: 'method', width: 14 },
            { header: 'Estado', key: 'status', width: 13 },
          ], state.payments.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).map((item) => ({
            date: item.date, client: fullName(clientFor(item.clientId)) || 'Sin cliente', concept: item.concept,
            amount: Number(item.amount) || 0, paidAmount: Number(item.paidAmount) || 0, method: item.method || '', status: item.status || '',
          })));
          addTable('Membresías', [
            { header: 'Cliente', key: 'client', width: 26 },
            { header: 'Plan', key: 'plan', width: 16 },
            { header: 'Inicio', key: 'start', width: 12 },
            { header: 'Vencimiento', key: 'end', width: 12 },
            { header: 'Importe', key: 'amount', width: 13, money: true },
            { header: 'Pagado', key: 'paid', width: 13, money: true },
            { header: 'Saldo', key: 'balance', width: 13, money: true },
            { header: 'Estado', key: 'status', width: 14 },
            { header: 'Motivo de cierre', key: 'endReason', width: 30 },
          ], state.memberships.map((item) => ({
            client: fullName(clientFor(item.clientId)), plan: planFor(item.planId)?.name || '',
            start: item.start, end: item.end, amount: Number(item.amount) || 0, paid: Number(item.paid) || 0,
            balance: GymDomain.outstandingBalance(item), status: currentMembershipStatus(item), endReason: item.endReason || '',
          })));
          addTable('Clientes', [
            { header: 'DNI', key: 'dni', width: 14 },
            { header: 'Nombre', key: 'name', width: 30 },
            { header: 'Teléfono', key: 'phone', width: 15 },
            { header: 'Correo', key: 'email', width: 26 },
            { header: 'Registro', key: 'joined', width: 12 },
            { header: 'Estado', key: 'status', width: 12 },
          ], state.clients.map((item) => ({
            dni: item.dni, name: fullName(item), phone: item.phone || '', email: item.email || '', joined: item.joined, status: item.status,
          })));
        }
        if (scope !== 'gimnasio') {
          addTable('Ventas', [
            { header: 'Fecha', key: 'date', width: 12 },
            { header: 'Venta', key: 'id', width: 14 },
            { header: 'Cliente', key: 'client', width: 26 },
            { header: 'Artículos', key: 'items', width: 10 },
            { header: 'Total', key: 'total', width: 13, money: true },
            { header: 'Método', key: 'method', width: 14 },
          ], data.sales.map((item) => ({
            date: item.date, id: item.id, client: fullName(clientFor(item.clientId)) || 'Mostrador',
            items: state.saleDetails.filter((detail) => detail.saleId === item.id).length,
            total: Number(item.total) || 0, method: item.method || '',
          })));
          addTable('Detalle ventas', [
            { header: 'Venta', key: 'sale', width: 14 },
            { header: 'Producto', key: 'product', width: 26 },
            { header: 'Cantidad', key: 'quantity', width: 10 },
            { header: 'Precio', key: 'unitPrice', width: 12, money: true },
            { header: 'Subtotal', key: 'subtotal', width: 12, money: true },
            { header: 'Costo', key: 'cost', width: 12, money: true },
            { header: 'Margen', key: 'margin', width: 12, money: true },
          ], data.details.map((item) => {
            const product = productFor(item.productId);
            const cost = Number(item.quantity) * Number(product?.cost || 0);
            return { sale: item.saleId, product: product?.name || item.productId, quantity: Number(item.quantity) || 0,
              unitPrice: Number(item.unitPrice) || 0, subtotal: Number(item.subtotal) || 0, cost, margin: (Number(item.subtotal) || 0) - cost };
          }));
          addTable('Productos', [
            { header: 'Código', key: 'code', width: 12 },
            { header: 'Producto', key: 'name', width: 28 },
            { header: 'Categoría', key: 'category', width: 16 },
            { header: 'Costo', key: 'cost', width: 12, money: true },
            { header: 'Precio', key: 'price', width: 12, money: true },
            { header: 'Stock', key: 'stock', width: 10 },
            { header: 'Mínimo', key: 'minimumStock', width: 10 },
          ], state.products.map((item) => ({
            code: item.code, name: item.name, category: item.category, cost: Number(item.cost) || 0,
            price: Number(item.price) || 0, stock: getStock(item), minimumStock: Number(item.minimumStock) || 0,
          })));
        }
      }

      const ws = wb.addWorksheet('Resumen', { views: [{ showGridLines: false }] });
      ws.columns = [{ width: 2 }, { width: 30 }, { width: 16 }, { width: 16 }, { width: 16 }, { width: 2 }];
      ws.mergeCells('B2:E2');
      ws.getCell('B2').value = 'DMA GYM · Reporte de gestión';
      ws.getCell('B2').font = { bold: true, size: 20, color: { argb: 'FF0F172A' } };
      ws.mergeCells('B3:E3');
      ws.getCell('B3').value = `Período ${month} · generado el ${localDate()} · SBM TECH`;
      ws.getCell('B3').font = { size: 11, color: { argb: 'FF64748B' } };
      ['Área', 'Ingresos', 'Egresos', 'Neto'].forEach((value, index) => {
        const cell = ws.getCell(5, index + 2);
        cell.value = value;
        headerStyle(cell);
      });
      const areas = scope === 'gimnasio' ? ['Gimnasio'] : scope === 'tienda' ? ['Tienda'] : ['Gimnasio', 'Tienda', 'Operación'];
      areas.forEach((area, index) => {
        const row = 6 + index;
        ws.getCell(row, 2).value = area;
        ws.getCell(row, 3).value = { formula: `SUMIFS(Movimientos!$H:$H,Movimientos!$B:$B,"${area}",Movimientos!$C:$C,"Ingreso")` };
        ws.getCell(row, 4).value = { formula: `SUMIFS(Movimientos!$H:$H,Movimientos!$B:$B,"${area}",Movimientos!$C:$C,"Egreso")` };
        ws.getCell(row, 5).value = { formula: `C${row}-D${row}` };
        [3, 4, 5].forEach((col) => { ws.getCell(row, col).numFmt = MONEY; });
      });
      const totalRow = 6 + areas.length;
      ws.getCell(totalRow, 2).value = 'Total';
      ws.getCell(totalRow, 3).value = { formula: `SUM(C6:C${totalRow - 1})` };
      ws.getCell(totalRow, 4).value = { formula: `SUM(D6:D${totalRow - 1})` };
      ws.getCell(totalRow, 5).value = { formula: `C${totalRow}-D${totalRow}` };
      [2, 3, 4, 5].forEach((col) => {
        ws.getCell(totalRow, col).font = { bold: true };
        if (col > 2) {
          ws.getCell(totalRow, col).numFmt = MONEY;
          ws.getCell(totalRow, col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
        }
      });
      ws.getCell(totalRow + 2, 2).value = 'Las celdas de Ingresos y Egresos son fórmulas: se recalculan si editas la hoja Movimientos.';
      ws.getCell(totalRow + 2, 2).font = { italic: true, size: 10, color: { argb: 'FF64748B' } };

      const charts = monthlyChartData();
      const series = scope === 'gimnasio'
        ? charts.map((item) => ({ label: item.label, value: item.gym }))
        : scope === 'tienda'
          ? charts.map((item) => ({ label: item.label, value: item.store }))
          : charts.map((item) => ({ label: item.label, value: item.income }));
      const barId = wb.addImage({ base64: barChartPng(series, 'Ingresos de los últimos 6 meses'), extension: 'png' });
      ws.addImage(barId, { tl: { col: 1, row: totalRow + 4 }, ext: { width: 640, height: 300 } });
      const donutId = wb.addImage({
        base64: donutChartPng([
          { label: 'Gimnasio', value: data.gymIncome, color: '#0ea5e9' },
          { label: 'Tienda', value: data.storeIncome, color: '#f97316' },
          { label: 'Operación', value: data.operationIncome, color: '#8b5cf6' },
        ], 'Ingresos del mes por área'),
        extension: 'png',
      });
      ws.addImage(donutId, { tl: { col: 1, row: totalRow + 20 }, ext: { width: 380, height: 300 } });

      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `dma-gym-${scope}-${month}.xlsx`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showStatus('Excel generado con hojas separadas, fórmulas y gráficos.', 'success');
    } catch (error) {
      showStatus(`No se pudo generar el Excel: ${error.message}`, 'error');
    }
  }

  function toggleFingerprint(form) {
    const input = form.querySelector('[name="fingerprintId"]');
    const consent = form.querySelector('[name="biometricConsent"]');
    if (!input) return;
    const seed = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
    input.value = `TPL-${seed.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
    if (consent) consent.value = 'Autorizado';
    showStatus('Plantilla de huella simulada generada. La demo no almacena imágenes: solo este identificador, con el consentimiento del cliente.', 'info');
  }

  async function toggleMembershipSuspension(id) {
    const membership = state.memberships.find((item) => item.id === id);
    if (!membership) return;
    const suspending = membership.status !== 'Suspendida';
    const clientName = fullName(clientFor(membership.clientId)) || 'el cliente';
    if (!window.confirm(suspending
      ? `¿Suspender la membresía de ${clientName}? No podrá ingresar hasta reactivarla.`
      : `¿Reactivar la membresía de ${clientName}?`)) return;
    await commitChange(() => {
      membership.status = suspending ? 'Suspendida' : 'Activa';
    }, suspending ? 'Membresía suspendida.' : 'Membresía reactivada.');
  }

  function bindEvents() {
    document.addEventListener('click', async (event) => {
      const button = event.target.closest('button, a');
      if (!button) return;
      if (button.dataset.view && viewTitles[button.dataset.view]) {
        event.preventDefault();
        editingRecordId = '';
        lastAttendanceResult = null;
        renderView(button.dataset.view);
        return;
      }
      if (button.hasAttribute('data-generate-fingerprint')) {
        event.preventDefault();
        toggleFingerprint(button.closest('form'));
        return;
      }
      if (button.hasAttribute('data-suspend-membership')) {
        await toggleMembershipSuspension(button.dataset.suspendMembership);
        return;
      }
      if (button.hasAttribute('data-enroll-client')) {
        filters.enrollClient = button.dataset.enrollClient;
        filters.manageMembership = '';
        editingRecordId = '';
        renderView('memberships');
        return;
      }
      if (button.hasAttribute('data-manage-membership')) {
        filters.manageMembership = button.dataset.manageMembership;
        filters.enrollClient = '';
        renderView('memberships');
        return;
      }
      if (button.hasAttribute('data-edit-record')) {
        editRecord(button.dataset.editRecord, button.dataset.recordId);
        return;
      }
      if (button.hasAttribute('data-archive-record')) {
        await archiveRecord(button.dataset.archiveRecord, button.dataset.recordId);
        return;
      }
      if (button.hasAttribute('data-cancel-edit')) {
        resetEntityForm();
        return;
      }
      if (button.hasAttribute('data-remove-cart')) {
        draftCart.splice(Number(button.dataset.removeCart), 1);
        renderView('sales');
        return;
      }
      if (button.hasAttribute('data-export-report')) exportReport();
      if (button.hasAttribute('data-export-excel')) {
        await exportExcel(button.dataset.exportExcel);
      }
    });

    document.addEventListener('submit', handleSubmit);

    document.addEventListener('input', (event) => {
      const input = event.target.closest('[data-search-key]');
      if (input) {
        filters[input.dataset.searchKey] = input.value;
        const key = input.dataset.searchKey;
        const value = input.value;
        renderView();
        const next = $(`[data-search-key="${key}"]`);
        next?.focus();
        if (next) next.setSelectionRange(value.length, value.length);
      }
    });

    document.addEventListener('change', (event) => {
      const month = event.target.closest('[data-report-month]');
      if (month) {
        filters.reportMonth = month.value;
        renderView('reports');
      }
      const movFilter = event.target.closest('[data-mov-filter]');
      if (movFilter) {
        if (movFilter.dataset.movFilter === 'area') filters.movArea = movFilter.value;
        else filters.movType = movFilter.value;
        renderView('reports');
      }
    });
  }

  async function init() {
    if (!localDemo) readConnection();
    assignState(sampleState());
    bindEvents();
    setConnectionMode('demo');
    renderView();
    if (!localDemo && connection.url && connection.apiKey) {
      setConnectionMode('connection-error');
      try {
        await api('ping');
        await loadRemoteState();
        showStatus('Conexión establecida: datos cargados desde Google Sheets.', 'success');
      } catch (error) {
        setConnectionMode('connection-error');
        renderView();
        showStatus(`No se pudo cargar Google Sheets: ${error.message}`, 'error');
      }
    }
  }

  document.addEventListener('DOMContentLoaded', init, { once: true });
})();
