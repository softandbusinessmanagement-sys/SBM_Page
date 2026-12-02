const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

class FakeRange {
  constructor(sheet, row, column, rowCount = 1, columnCount = 1) {
    Object.assign(this, { sheet, row, column, rowCount, columnCount });
  }

  getValues() {
    return Array.from({ length: this.rowCount }, (_, rowOffset) =>
      Array.from({ length: this.columnCount }, (_, columnOffset) =>
        this.sheet.rows[this.row - 1 + rowOffset]?.[this.column - 1 + columnOffset] ?? '',
      ),
    );
  }

  getValue() {
    return this.getValues()[0][0];
  }

  setValues(values) {
    values.forEach((row, rowOffset) => {
      const rowIndex = this.row - 1 + rowOffset;
      this.sheet.rows[rowIndex] ||= [];
      row.forEach((value, columnOffset) => {
        this.sheet.rows[rowIndex][this.column - 1 + columnOffset] = value;
      });
    });
    return this;
  }

  setValue(value) {
    return this.setValues([[value]]);
  }
}

class FakeSheet {
  constructor(name) {
    this.name = name;
    this.rows = [];
  }

  getLastRow() {
    return this.rows.length;
  }

  getDataRange() {
    const width = Math.max(1, ...this.rows.map((row) => row.length));
    return new FakeRange(this, 1, 1, Math.max(1, this.rows.length), width);
  }

  getRange(row, column, rowCount = 1, columnCount = 1) {
    return new FakeRange(this, row, column, rowCount, columnCount);
  }

  appendRow(row) {
    this.rows.push([...row]);
  }

  deleteRow(row) {
    this.rows.splice(row - 1, 1);
  }

  setFrozenRows() {}
}

function createHarness() {
  const sheets = new Map();
  const properties = new Map();
  let uuid = 0;
  const spreadsheet = {
    getSheetByName: (name) => sheets.get(name) || null,
    insertSheet(name) {
      const sheet = new FakeSheet(name);
      sheets.set(name, sheet);
      return sheet;
    },
    getSpreadsheetTimeZone: () => 'America/Lima',
  };
  const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8')
    .replace("const SPREADSHEET_ID = 'PEGA_AQUI_EL_ID_DE_TU_GOOGLE_SHEET';", "const SPREADSHEET_ID = 'test-sheet';")
    .replace("const API_KEY = 'REEMPLAZA_POR_UNA_CLAVE_ALEATORIA';", "const API_KEY = 'test-key';");
  const context = vm.createContext({
    SpreadsheetApp: { openById: () => spreadsheet },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput(content) {
        return { content, setMimeType() { return this; } };
      },
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (key) => properties.get(key) || null,
      setProperty: (key, value) => properties.set(key, value),
    }) },
    Utilities: {
      getUuid: () => `uuid-${++uuid}`,
      formatDate(date, _zone, format) {
        if (format === 'yyyyMM') return '202611';
        if (format === 'yyyy-MM-dd HH:mm') return '2026-11-30 12:00';
        return '2026-11-30';
      },
    },
  });
  vm.runInContext(source, context);

  function call(action, payload = {}) {
    const response = context.doPost({
      postData: { contents: JSON.stringify({ action, apiKey: 'test-key', ...payload }) },
    });
    return JSON.parse(response.content);
  }

  return { call, sheets };
}

test('creates headers without clearing existing data and issues automatic medicine codes', () => {
  const { call, sheets } = createHarness();
  assert.equal(call('setup').status, 'success');
  const product = call('saveProduct', {
    product: {
      nombre: 'Paracetamol', principioActivo: 'Paracetamol', presentacion: 'Tabletas x 10',
      categoria: 'Analgésico', codigoBarras: '750000000001', precioCosto: 2.5,
      precioVenta: 4, stockMinimo: 3,
    },
  });
  assert.equal(product.status, 'success');
  assert.equal(product.data.codigo, 'MED-000001');
  assert.equal(sheets.get('MEDICAMENTOS').rows.length, 2);
  assert.equal(sheets.get('CATEGORIAS').rows.length, 1);
});

test('lists categories used by products and saves new categories without duplicates', () => {
  const { call, sheets } = createHarness();
  call('setup');
  const product = call('saveProduct', {
    product: {
      nombre: 'Paracetamol', presentacion: 'Tabletas x 10', categoria: 'Analgésicos',
      precioCosto: 2, precioVenta: 3, stockMinimo: 2,
    },
  });
  assert.equal(product.status, 'success');
  assert.equal(call('listCategories').data[0].nombre, 'Analgésicos');

  const category = call('saveCategory', {
    category: { nombre: 'Antibióticos', descripcion: 'Uso según indicación profesional' },
  });
  assert.equal(category.status, 'success');
  assert.deepEqual(
    JSON.parse(JSON.stringify(call('listCategories').data.map(({ nombre }) => nombre))),
    ['Analgésicos', 'Antibióticos'],
  );
  assert.match(call('saveCategory', {
    category: { nombre: 'ANTIBIÓTICOS', descripcion: '' },
  }).message, /ya está registrada/);
  assert.equal(sheets.get('CATEGORIAS').rows.length, 2);
});

test('generates monthly sale codes, deducts stock and treats retries idempotently', () => {
  const { call, sheets } = createHarness();
  call('setup');
  const product = call('saveProduct', {
    product: {
      nombre: 'Ibuprofeno', presentacion: 'Tabletas x 10', precioCosto: 3,
      precioVenta: 5, stockMinimo: 2,
    },
  }).data;
  call('registerPurchase', {
    requestId: 'purchase-1', productId: product.id, cantidad: 8, costoUnitario: 3, proveedor: 'Proveedor',
  });
  const request = { requestId: 'sale-1', items: [{ productId: product.id, cantidad: 2 }] };
  const first = call('registerSale', request);
  const retry = call('registerSale', request);
  assert.equal(first.status, 'success');
  assert.equal(first.data.codigoVenta, 'VTA-202611-000001');
  assert.equal(first.data.total, 10);
  assert.equal(retry.data.codigoVenta, first.data.codigoVenta);
  assert.equal(retry.data.repetida, true);
  assert.equal(call('checkRequest', { type: 'sale', requestId: 'sale-1' }).data.found, true);
  assert.equal(call('listProducts').data[0].stock, 6);
  assert.equal(sheets.get('VENTAS').rows.length, 2);
});

test('rejects a sale that exceeds stock without recording it', () => {
  const { call, sheets } = createHarness();
  call('setup');
  const product = call('saveProduct', {
    product: {
      nombre: 'Vitamina C', presentacion: 'Tabletas x 10', precioCosto: 1,
      precioVenta: 2, stockMinimo: 1,
    },
  }).data;
  const result = call('registerSale', {
    requestId: 'sale-too-large', items: [{ productId: product.id, cantidad: 1 }],
  });
  assert.equal(result.status, 'error');
  assert.match(result.message, /Stock insuficiente/);
  assert.equal(call('checkRequest', { type: 'sale', requestId: 'sale-too-large' }).data.found, false);
  assert.equal(call('listProducts').data[0].stock, 0);
  assert.equal(sheets.get('VENTAS').rows.length, 1);
});
