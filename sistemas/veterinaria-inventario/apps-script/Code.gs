const SPREADSHEET_ID = 'PEGA_AQUI_EL_ID_DE_TU_GOOGLE_SHEET';
const ACCESS_KEY = 'REEMPLAZA_POR_UNA_CLAVE_LARGA_ALEATORIA';
const INFO_SHEET = 'VETERINARIA_INFO';

const TABLES = [
  { key: 'owners', name: 'CLIENTES', headers: ['ID', 'Cliente', 'Teléfono', 'Correo'], fields: ['id', 'name', 'phone', 'email'] },
  { key: 'pets', name: 'PACIENTES', headers: ['ID', 'ID cliente', 'Paciente', 'Especie', 'Sexo', 'Raza', 'Edad', 'Notas'], fields: ['id', 'ownerId', 'name', 'species', 'sex', 'breed', 'age', 'notes'] },
  { key: 'services', name: 'SERVICIOS', headers: ['ID', 'Servicio', 'Categoría', 'Tarifa base', 'Descripción'], fields: ['id', 'name', 'category', 'price', 'description'], numbers: ['price'] },
  { key: 'categories', name: 'CATEGORIAS', headers: ['ID', 'Categoría', 'Descripción'], fields: ['id', 'name', 'description'] },
  { key: 'products', name: 'PRODUCTOS', headers: ['ID', 'Código', 'Producto', 'Categoría', 'Stock', 'Stock mínimo', 'Costo', 'Precio'], fields: ['id', 'code', 'name', 'category', 'stock', 'minimum', 'cost', 'price'], numbers: ['stock', 'minimum', 'cost', 'price'] },
  { key: 'care', name: 'ATENCIONES', headers: ['ID', 'Fecha', 'ID cliente', 'Cliente', 'ID paciente', 'Paciente', 'ID servicio', 'Servicio', 'Categoría', 'Importe servicio', 'Medicamentos JSON', 'Total cobrado', 'Profesional', 'Observaciones'], fields: ['id', 'date', 'ownerId', 'ownerName', 'petId', 'petName', 'serviceId', 'serviceName', 'category', 'serviceAmount', 'medications', 'total', 'professional', 'notes'], numbers: ['serviceAmount', 'total'], json: ['medications'] },
  { key: 'admissions', name: 'HOSPITALIZACION', headers: ['ID', 'Fecha ingreso', 'ID cliente', 'Cliente', 'ID paciente', 'Paciente', 'Tarifa diaria', 'Motivo', 'Estado', 'Días cobrados', 'Fecha alta'], fields: ['id', 'date', 'ownerId', 'ownerName', 'petId', 'petName', 'dailyRate', 'notes', 'status', 'billedDays', 'dischargeDate'], numbers: ['dailyRate', 'billedDays'] },
  { key: 'purchases', name: 'COMPRAS', headers: ['ID', 'Fecha', 'ID producto', 'Producto', 'Cantidad', 'Costo unitario', 'Total', 'Proveedor'], fields: ['id', 'date', 'productId', 'productName', 'quantity', 'unitCost', 'total', 'supplier'], numbers: ['quantity', 'unitCost', 'total'] },
  { key: 'sales', name: 'VENTAS', headers: ['ID', 'Fecha', 'ID producto', 'Producto', 'Cantidad', 'Precio unitario', 'Total', 'Cliente'], fields: ['id', 'date', 'productId', 'productName', 'quantity', 'unitPrice', 'total', 'customer'], numbers: ['quantity', 'unitPrice', 'total'] },
  { key: 'transactions', name: 'MOVIMIENTOS', headers: ['ID', 'Fecha', 'Tipo', 'Categoría', 'Detalle', 'Cliente o proveedor', 'Importe', 'Referencia'], fields: ['id', 'date', 'kind', 'category', 'description', 'contact', 'amount', 'referenceId'], numbers: ['amount'] },
];

function doGet(e) {
  const params = e && e.parameter ? e.parameter : {};
  if (!isAuthorized_(params.key)) return output_(e, { ok: false, error: 'Clave no válida.' });
  if (params.action === 'ping') return output_(e, { ok: true, updatedAt: getInfoSheet_().getRange('B2').getDisplayValue() });
  if (params.action !== 'get') return output_(e, { ok: false, error: 'Acción no válida.' });
  return output_(e, { ok: true, state: readState_(), updatedAt: getInfoSheet_().getRange('B2').getDisplayValue() });
}

function doPost(e) {
  let payload;
  try {
    payload = JSON.parse(e.postData.contents);
  } catch (error) {
    return jsonOutput_({ ok: false, error: 'El cuerpo de la solicitud no es JSON válido.' });
  }
  if (!isAuthorized_(payload.key)) return jsonOutput_({ ok: false, error: 'Clave no válida.' });
  if (!payload.state || !TABLES.every((table) => Array.isArray(payload.state[table.key]))) {
    return jsonOutput_({ ok: false, error: 'El respaldo no tiene el formato esperado.' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    writeState_(payload.state);
    getInfoSheet_().getRange('B2').setValue(new Date().toISOString());
  } finally {
    lock.releaseLock();
  }
  return jsonOutput_({ ok: true, updatedAt: new Date().toISOString() });
}

function readState_() {
  const spreadsheet = SpreadsheetApp.openById(getSpreadsheetId_());
  const state = {};
  TABLES.forEach((table) => {
    const sheet = spreadsheet.getSheetByName(table.name);
    state[table.key] = sheet ? readTable_(sheet, table) : [];
  });
  return state;
}

function readTable_(sheet, table) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  return sheet.getRange(2, 1, lastRow - 1, table.fields.length).getDisplayValues()
    .filter((row) => row.some((value) => value !== ''))
    .map((row, rowIndex) => {
      const record = {};
      table.fields.forEach((field, index) => {
        let value = row[index];
        if ((table.numbers || []).includes(field)) value = value === '' ? 0 : Number(value);
        if ((table.json || []).includes(field)) {
          try { value = value ? JSON.parse(value) : []; }
          catch (error) { throw new Error(`El JSON de ${table.name}, fila ${rowIndex + 2}, no es válido.`); }
        }
        record[field] = value;
      });
      return record;
    });
}

function writeState_(state) {
  const spreadsheet = SpreadsheetApp.openById(getSpreadsheetId_());
  TABLES.forEach((table) => {
    const sheet = getOrCreateSheet_(spreadsheet, table.name);
    sheet.clearContents();
    sheet.getRange(1, 1, 1, table.headers.length).setValues([table.headers]);
    const records = state[table.key];
    if (records.length) {
      const rows = records.map((record) => table.fields.map((field) => {
        const value = record[field];
        return (table.json || []).includes(field) ? JSON.stringify(value || []) : value == null ? '' : value;
      }));
      sheet.getRange(2, 1, rows.length, table.fields.length).setValues(rows);
    }
    sheet.setFrozenRows(1);
  });
}

function getSpreadsheetId_() {
  if (SPREADSHEET_ID === 'PEGA_AQUI_EL_ID_DE_TU_GOOGLE_SHEET') {
    throw new Error('Configura SPREADSHEET_ID en apps-script/Code.gs.');
  }
  return SPREADSHEET_ID;
}

function getInfoSheet_() {
  const spreadsheet = SpreadsheetApp.openById(getSpreadsheetId_());
  const sheet = getOrCreateSheet_(spreadsheet, INFO_SHEET);
  if (!sheet.getRange('A1').getValue()) {
    sheet.getRange('A1:B1').setValues([['Sistema', 'Último respaldo']]);
    sheet.getRange('A2').setValue('Gestión veterinaria');
  }
  return sheet;
}

function getOrCreateSheet_(spreadsheet, name) {
  return spreadsheet.getSheetByName(name) || spreadsheet.insertSheet(name);
}

function isAuthorized_(key) {
  return Boolean(key) && ACCESS_KEY !== 'REEMPLAZA_POR_UNA_CLAVE_LARGA_ALEATORIA' && key === ACCESS_KEY;
}

function output_(e, value) {
  const callback = e && e.parameter ? String(e.parameter.callback || '') : '';
  if (!callback) return jsonOutput_(value);
  if (!/^vetSheetsCallback_[A-Za-z0-9_]+$/.test(callback)) return jsonOutput_({ ok: false, error: 'Callback no válido.' });
  const json = JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (char) => ({
    '<': '\\u003c', '>': '\\u003e', '&': '\\u0026', '\u2028': '\\u2028', '\u2029': '\\u2029',
  })[char]);
  return ContentService.createTextOutput(`${callback}(${json});`).setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function jsonOutput_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
