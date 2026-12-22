const SPREADSHEET_ID = 'PEGA_AQUI_EL_ID_DE_TU_GOOGLE_SHEET';
const API_KEY = 'REEMPLAZA_POR_UNA_CLAVE_ALEATORIA_LARGA';
const MAX_ROWS_PER_TABLE = 5000;
const SETTINGS_KEYS = [
  'gymName', 'address', 'phone', 'email', 'currency',
  'paymentMethods', 'productCategories', 'expenseCategories', 'cashMovementTypes',
];

const TABLE_DEFS = [
  {
    key: 'clients',
    name: 'CLIENTES',
    headers: ['ID', 'DNI', 'Nombres', 'Apellidos', 'Teléfono', 'Correo', 'Fecha registro', 'Estado', 'Consentimiento biométrico', 'Plantilla biométrica', 'Notas'],
    fields: ['id', 'dni', 'names', 'surnames', 'phone', 'email', 'joined', 'status', 'biometricConsent', 'fingerprintId', 'notes'],
  },
  {
    key: 'plans',
    name: 'PLANES',
    headers: ['ID', 'Plan', 'Duración días', 'Precio', 'Estado'],
    fields: ['id', 'name', 'durationDays', 'price', 'status'],
  },
  {
    key: 'memberships',
    name: 'MEMBRESÍAS',
    headers: ['ID', 'ID cliente', 'ID plan', 'Inicio', 'Vencimiento', 'Importe', 'Pagado', 'Estado', 'Restricciones'],
    fields: ['id', 'clientId', 'planId', 'start', 'end', 'amount', 'paid', 'status', 'restrictions'],
  },
  {
    key: 'payments',
    name: 'PAGOS',
    headers: ['ID', 'ID cliente', 'ID membresía', 'Concepto', 'Importe total', 'Abono', 'Vencimiento', 'Fecha', 'Método', 'Estado'],
    fields: ['id', 'clientId', 'membershipId', 'concept', 'amount', 'paidAmount', 'dueDate', 'date', 'method', 'status'],
  },
  {
    key: 'attendances',
    name: 'ASISTENCIAS',
    headers: ['ID', 'ID cliente', 'Fecha', 'Hora', 'Resultado', 'Detalle'],
    fields: ['id', 'clientId', 'date', 'time', 'result', 'notes'],
  },
  {
    key: 'products',
    name: 'PRODUCTOS',
    headers: ['ID', 'Código', 'Producto', 'Categoría', 'Costo', 'Precio venta', 'Stock inicial', 'Stock mínimo', 'Estado'],
    fields: ['id', 'code', 'name', 'category', 'cost', 'price', 'initialStock', 'minimumStock', 'status'],
  },
  {
    key: 'sales',
    name: 'VENTAS',
    headers: ['ID venta', 'ID cliente', 'Fecha', 'Total', 'Método', 'Estado'],
    fields: ['id', 'clientId', 'date', 'total', 'method', 'status'],
  },
  {
    key: 'saleDetails',
    name: 'DETALLE_VENTAS',
    headers: ['ID', 'ID venta', 'ID producto', 'Cantidad', 'Precio unitario', 'Subtotal'],
    fields: ['id', 'saleId', 'productId', 'quantity', 'unitPrice', 'subtotal'],
  },
  {
    key: 'inventory',
    name: 'INVENTARIO',
    headers: ['ID', 'ID producto', 'Fecha', 'Tipo', 'Cantidad', 'Referencia', 'Notas'],
    fields: ['id', 'productId', 'date', 'type', 'quantity', 'reference', 'notes'],
  },
  {
    key: 'suppliers',
    name: 'PROVEEDORES',
    headers: ['ID', 'Nombre', 'RUC', 'Teléfono', 'Correo', 'Dirección', 'Estado'],
    fields: ['id', 'name', 'ruc', 'phone', 'email', 'address', 'status'],
  },
  {
    key: 'purchases',
    name: 'COMPRAS',
    headers: ['ID compra', 'ID proveedor', 'Fecha', 'Total', 'Método', 'Estado', 'Detalle de artículos'],
    fields: ['id', 'supplierId', 'date', 'total', 'method', 'status', 'itemsJson'],
  },
  {
    key: 'staff',
    name: 'PERSONAL',
    headers: ['ID', 'DNI', 'Nombre', 'Cargo', 'Teléfono', 'Correo', 'Estado'],
    fields: ['id', 'dni', 'name', 'role', 'phone', 'email', 'status'],
  },
  {
    key: 'services',
    name: 'SERVICIOS',
    headers: ['ID', 'Servicio', 'Categoría', 'ID personal', 'Precio', 'Descripción', 'Estado'],
    fields: ['id', 'name', 'category', 'staffId', 'price', 'description', 'status'],
  },
  {
    key: 'cash',
    name: 'CAJA',
    headers: ['ID', 'Fecha', 'Tipo', 'Concepto', 'Importe', 'Método', 'Referencia', 'Notas'],
    fields: ['id', 'date', 'type', 'concept', 'amount', 'method', 'reference', 'notes'],
  },
  {
    key: 'expenses',
    name: 'GASTOS',
    headers: ['ID', 'Fecha', 'Categoría', 'Detalle', 'Importe', 'ID proveedor', 'Método', 'Estado'],
    fields: ['id', 'date', 'category', 'description', 'amount', 'supplierId', 'method', 'status'],
  },
];

const CONFIG_HEADERS = ['CLAVE', 'VALOR'];
const DASHBOARD_HEADERS = ['INDICADOR', 'VALOR', 'ACTUALIZADO'];
const REPORT_HEADERS = ['PERIODO', 'INGRESOS', 'EGRESOS', 'RESULTADO', 'CLIENTES NUEVOS', 'MEMBRESÍAS'];
const NUMERIC_FIELDS = {
  clients: [],
  plans: ['durationDays', 'price'],
  memberships: ['amount', 'paid'],
  payments: ['amount', 'paidAmount'],
  attendances: [],
  products: ['cost', 'price', 'initialStock', 'minimumStock'],
  sales: ['total'],
  saleDetails: ['quantity', 'unitPrice', 'subtotal'],
  inventory: ['quantity'],
  suppliers: [],
  purchases: ['total'],
  staff: [],
  services: ['price'],
  cash: ['amount'],
  expenses: ['amount'],
};

function doGet() {
  return jsonOutput_({ status: 'success', data: { message: 'Gym Sheets API lista.' } });
}

function doPost(event) {
  try {
    const request = JSON.parse(event && event.postData && event.postData.contents || '{}');
    authorize_(request.apiKey);
    let data;
    switch (request.action) {
      case 'ping':
        data = { connected: true, spreadsheet: spreadsheet_().getName() };
        break;
      case 'setup':
        data = setup_(request.demoState);
        break;
      case 'loadState':
        data = readState_(spreadsheet_());
        break;
      case 'saveState':
        data = saveState_(request.state, request.revision);
        break;
      default:
        throw new Error('Acción no válida.');
    }
    return jsonOutput_({ status: 'success', data: data });
  } catch (error) {
    return jsonOutput_({ status: 'error', message: error && error.message ? error.message : 'Error del servidor.' });
  }
}

function authorize_(providedKey) {
  if (!API_KEY || API_KEY === 'REEMPLAZA_POR_UNA_CLAVE_ALEATORIA_LARGA') {
    throw new Error('Configura API_KEY en Code.gs antes de desplegar.');
  }
  if (String(providedKey || '') !== API_KEY) throw new Error('Clave de acceso incorrecta.');
}

function spreadsheet_() {
  if (!SPREADSHEET_ID || SPREADSHEET_ID === 'PEGA_AQUI_EL_ID_DE_TU_GOOGLE_SHEET') {
    throw new Error('Configura SPREADSHEET_ID en Code.gs.');
  }
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function setup_(demoState) {
  return withLock_(function () {
    const spreadsheet = spreadsheet_();
    ensureSheets_(spreadsheet);
    const hasRecords = TABLE_DEFS.some(function (definition) {
      return spreadsheet.getSheetByName(definition.name).getLastRow() > 1;
    });
    if (hasRecords) {
      return { seeded: false, revision: readRevision_(spreadsheet) };
    }
    if (demoState && typeof demoState === 'object') {
      writeState_(spreadsheet, normalizeState_(demoState), 1);
      return { seeded: true, revision: 1 };
    }
    return { seeded: false, revision: readRevision_(spreadsheet) };
  });
}

function saveState_(rawState, requestedRevision) {
  return withLock_(function () {
    const spreadsheet = spreadsheet_();
    ensureSheets_(spreadsheet);
    const currentRevision = readRevision_(spreadsheet);
    if (Number(requestedRevision) !== currentRevision) {
      throw new Error('La hoja cambió desde la última lectura. Vuelve a cargar los datos antes de guardar.');
    }
    const state = normalizeState_(rawState);
    const nextRevision = currentRevision + 1;
    writeState_(spreadsheet, state, nextRevision);
    return { revision: nextRevision };
  });
}

function normalizeState_(rawState) {
  if (!rawState || typeof rawState !== 'object' || Array.isArray(rawState)) {
    throw new Error('El estado enviado no es válido.');
  }
  const state = { settings: normalizeSettings_(rawState.settings || {}) };
  TABLE_DEFS.forEach(function (definition) {
    const rows = rawState[definition.key];
    if (!Array.isArray(rows) || rows.length > MAX_ROWS_PER_TABLE) {
      throw new Error('La tabla "' + definition.name + '" no es válida o supera el máximo de registros.');
    }
    state[definition.key] = rows.map(function (record) {
      if (!record || typeof record !== 'object' || Array.isArray(record)) {
        throw new Error('Hay un registro no válido en "' + definition.name + '".');
      }
      const clean = {};
      definition.fields.forEach(function (field) {
        const value = record[field];
        if (NUMERIC_FIELDS[definition.key].indexOf(field) !== -1) {
          if (value === '' || value === null || typeof value === 'undefined') {
            clean[field] = 0;
          } else {
            const number = Number(value);
            if (!Number.isFinite(number)) throw new Error('Un valor numérico no es válido en "' + definition.name + '".');
            clean[field] = number;
          }
        } else {
          clean[field] = textValue_(value, definition.name + '.' + field);
        }
      });
      if (!clean.id) throw new Error('Hay un registro sin identificador en "' + definition.name + '".');
      return clean;
    });
  });
  return state;
}

function normalizeSettings_(settings) {
  const clean = {};
  SETTINGS_KEYS.forEach(function (key) {
    clean[key] = textValue_(settings[key], 'Configuración.' + key);
  });
  if (!clean.gymName) clean.gymName = 'Mi gimnasio';
  if (['PEN', 'USD', 'EUR'].indexOf(clean.currency) === -1) clean.currency = 'PEN';
  return clean;
}

function textValue_(value, label) {
  if (value === null || typeof value === 'undefined') return '';
  if (typeof value === 'object') throw new Error('El campo "' + label + '" debe ser texto.');
  const text = String(value);
  if (text.length > 2000) throw new Error('El campo "' + label + '" supera 2000 caracteres.');
  return text;
}

function ensureSheets_(spreadsheet) {
  TABLE_DEFS.forEach(function (definition) {
    ensureSheet_(spreadsheet, definition.name, definition.headers);
  });
  ensureSheet_(spreadsheet, 'CONFIGURACIÓN', CONFIG_HEADERS);
  ensureSheet_(spreadsheet, 'DASHBOARD', DASHBOARD_HEADERS);
  ensureSheet_(spreadsheet, 'REPORTES', REPORT_HEADERS);
}

function ensureSheet_(spreadsheet, name, headers) {
  let sheet = spreadsheet.getSheetByName(name);
  if (!sheet) sheet = spreadsheet.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    return;
  }
  const current = sheet.getRange(1, 1, 1, headers.length).getDisplayValues()[0];
  if (headers.some(function (header, index) { return current[index] !== header; })) {
    throw new Error('La hoja "' + name + '" tiene encabezados diferentes. No se modificó ni borró.');
  }
  sheet.setFrozenRows(1);
}

function writeState_(spreadsheet, state, revision) {
  TABLE_DEFS.forEach(function (definition) {
    writeTable_(spreadsheet.getSheetByName(definition.name), definition, state[definition.key]);
  });
  writeSettings_(spreadsheet.getSheetByName('CONFIGURACIÓN'), state.settings, revision);
  writeDashboard_(spreadsheet.getSheetByName('DASHBOARD'), state);
  writeReports_(spreadsheet.getSheetByName('REPORTES'), state);
  SpreadsheetApp.flush();
}

function writeTable_(sheet, definition, rows) {
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) sheet.getRange(2, 1, lastRow - 1, definition.fields.length).clearContent();
  if (!rows.length) return;
  const values = rows.map(function (record) {
    return definition.fields.map(function (field) {
      return record[field] === null || typeof record[field] === 'undefined' ? '' : record[field];
    });
  });
  const range = sheet.getRange(2, 1, values.length, definition.fields.length);
  range.setNumberFormat('@');
  range.setValues(values);
}

function writeSettings_(sheet, settings, revision) {
  const rows = SETTINGS_KEYS.map(function (key) { return [key, settings[key] || '']; });
  rows.push(['_revision', String(revision)]);
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) sheet.getRange(2, 1, lastRow - 1, CONFIG_HEADERS.length).clearContent();
  const range = sheet.getRange(2, 1, rows.length, CONFIG_HEADERS.length);
  range.setNumberFormat('@');
  range.setValues(rows);
}

function readState_(spreadsheet) {
  assertStructure_(spreadsheet);
  const configRows = readConfig_(spreadsheet.getSheetByName('CONFIGURACIÓN'));
  const state = { settings: configRows.settings, revision: configRows.revision };
  TABLE_DEFS.forEach(function (definition) {
    state[definition.key] = readTable_(spreadsheet.getSheetByName(definition.name), definition);
  });
  return state;
}

function assertStructure_(spreadsheet) {
  TABLE_DEFS.forEach(function (definition) {
    const sheet = spreadsheet.getSheetByName(definition.name);
    if (!sheet) throw new Error('Falta la hoja "' + definition.name + '". Usa Crear hojas y cargar datos demo.');
    const actual = sheet.getRange(1, 1, 1, definition.headers.length).getDisplayValues()[0];
    if (definition.headers.some(function (header, index) { return actual[index] !== header; })) {
      throw new Error('Los encabezados de "' + definition.name + '" no coinciden con la estructura esperada.');
    }
  });
  ['CONFIGURACIÓN', 'DASHBOARD', 'REPORTES'].forEach(function (name) {
    if (!spreadsheet.getSheetByName(name)) throw new Error('Falta la hoja "' + name + '". Crea primero la estructura.');
  });
}

function readTable_(sheet, definition) {
  if (sheet.getLastRow() < 2) return [];
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, definition.fields.length).getValues();
  return values.map(function (row) {
    const record = {};
    definition.fields.forEach(function (field, index) {
      let value = row[index];
      if (value instanceof Date) {
        value = Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy-MM-dd');
      }
      if (NUMERIC_FIELDS[definition.key].indexOf(field) !== -1) {
        value = value === '' || value === null ? 0 : Number(value);
      } else {
        value = value === null || typeof value === 'undefined' ? '' : String(value);
      }
      record[field] = value;
    });
    return record;
  }).filter(function (record) {
    return Boolean(record.id);
  });
}

function readConfig_(sheet) {
  const result = { settings: {}, revision: 0 };
  if (sheet.getLastRow() < 2) {
    result.settings = normalizeSettings_({});
    return result;
  }
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  rows.forEach(function (row) {
    const key = String(row[0] || '');
    if (key === '_revision') result.revision = Number(row[1]) || 0;
    else if (SETTINGS_KEYS.indexOf(key) !== -1) result.settings[key] = String(row[1] || '');
  });
  result.settings = normalizeSettings_(result.settings);
  return result;
}

function readRevision_(spreadsheet) {
  return readConfig_(spreadsheet.getSheetByName('CONFIGURACIÓN')).revision;
}

function writeDashboard_(sheet, state) {
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const month = today.slice(0, 7);
  const memberships = state.memberships;
  const activeClients = {};
  state.clients.forEach(function (client) {
    if (client.status === 'Activo') activeClients[client.id] = true;
  });
  const active = memberships.filter(function (item) {
    return activeClients[item.clientId] && item.start <= today && item.end >= today
      && Number(item.paid) >= Number(item.amount)
      && item.status !== 'Inactiva' && item.status !== 'Anulada';
  });
  const clientsWithMembership = {};
  active.forEach(function (item) { clientsWithMembership[item.clientId] = true; });
  const upcoming = memberships.filter(function (item) {
    const days = daysBetween_(today, item.end);
    return days !== null && days >= 0 && days <= 7 && Number(item.paid) >= Number(item.amount);
  });
  const monthIncome = state.cash.filter(function (item) {
    return item.type === 'Ingreso' && String(item.date).slice(0, 7) === month;
  }).reduce(function (sum, item) { return sum + Number(item.amount || 0); }, 0);
  const monthExpenses = state.expenses.filter(function (item) {
    return String(item.date).slice(0, 7) === month;
  }).reduce(function (sum, item) { return sum + Number(item.amount || 0); }, 0);
  const todayAttendance = state.attendances.filter(function (item) {
    return item.date === today && item.result === 'Permitido';
  }).length;
  const rows = [
    ['Clientes registrados', state.clients.length],
    ['Clientes con membresía vigente', Object.keys(clientsWithMembership).length],
    ['Membresías vencidas', memberships.filter(function (item) { return item.end < today; }).length],
    ['Membresías por vencer', upcoming.length],
    ['Ingresos de caja del mes', roundMoney_(monthIncome)],
    ['Ventas de productos del mes', roundMoney_(sumByMonth_(state.sales, month, 'total'))],
    ['Gastos del mes', roundMoney_(monthExpenses)],
    ['Asistencias permitidas hoy', todayAttendance],
  ].map(function (row) { return [row[0], row[1], today]; });
  replaceSummary_(sheet, DASHBOARD_HEADERS, rows);
}

function writeReports_(sheet, state) {
  const today = new Date();
  const rows = [];
  for (let offset = 11; offset >= 0; offset -= 1) {
    const periodDate = new Date(today.getFullYear(), today.getMonth() - offset, 1);
    const period = Utilities.formatDate(periodDate, Session.getScriptTimeZone(), 'yyyy-MM');
    const income = state.cash.filter(function (item) {
      return item.type === 'Ingreso' && String(item.date).slice(0, 7) === period;
    }).reduce(function (sum, item) { return sum + Number(item.amount || 0); }, 0);
    const expenses = state.cash.filter(function (item) {
      return item.type === 'Egreso' && String(item.date).slice(0, 7) === period;
    }).reduce(function (sum, item) { return sum + Number(item.amount || 0); }, 0);
    rows.push([
      period,
      roundMoney_(income),
      roundMoney_(expenses),
      roundMoney_(income - expenses),
      state.clients.filter(function (item) { return String(item.joined).slice(0, 7) === period; }).length,
      state.memberships.filter(function (item) { return String(item.start).slice(0, 7) === period; }).length,
    ]);
  }
  replaceSummary_(sheet, REPORT_HEADERS, rows);
}

function replaceSummary_(sheet, headers, rows) {
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) sheet.getRange(2, 1, lastRow - 1, headers.length).clearContent();
  if (!rows.length) return;
  const range = sheet.getRange(2, 1, rows.length, headers.length);
  range.setNumberFormat('@');
  range.setValues(rows);
}

function sumByMonth_(records, month, field) {
  return records.filter(function (item) {
    return String(item.date).slice(0, 7) === month;
  }).reduce(function (sum, item) { return sum + Number(item[field] || 0); }, 0);
}

function daysBetween_(from, to) {
  const start = new Date(String(from) + 'T00:00:00Z');
  const end = new Date(String(to) + 'T00:00:00Z');
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return null;
  return Math.floor((end.getTime() - start.getTime()) / 86400000);
}

function roundMoney_(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function withLock_(callback) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}

function jsonOutput_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
