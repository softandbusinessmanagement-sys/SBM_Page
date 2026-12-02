const SPREADSHEET_ID = 'PEGA_AQUI_EL_ID_DE_TU_GOOGLE_SHEET';
const API_KEY = 'REEMPLAZA_POR_UNA_CLAVE_ALEATORIA';
const PRODUCT_SHEET = 'MEDICAMENTOS';
const SALE_SHEET = 'VENTAS';
const PURCHASE_SHEET = 'COMPRAS';
const CATEGORY_SHEET = 'CATEGORIAS';
const PRODUCT_HEADERS = [
  'id', 'codigo', 'nombre', 'principio_activo', 'presentacion', 'categoria',
  'codigo_barras', 'precio_costo', 'precio_venta', 'stock', 'stock_minimo',
  'activo', 'creado',
];
const SALE_HEADERS = [
  'codigo_venta', 'fecha', 'producto_id', 'codigo_producto', 'medicamento',
  'cantidad', 'precio_unitario', 'total', 'request_id',
];
const PURCHASE_HEADERS = [
  'codigo_compra', 'fecha', 'producto_id', 'codigo_producto', 'medicamento',
  'cantidad', 'costo_unitario', 'total', 'proveedor', 'request_id',
];
const CATEGORY_HEADERS = ['id', 'nombre', 'descripcion', 'creado'];

function doGet() {
  return output_({ status: 'error', message: 'Usa POST para comunicarte con esta aplicación.' });
}

function doPost(event) {
  try {
    const request = JSON.parse(event.postData.contents || '{}');
    authorize_(request.apiKey);
    let data;
    switch (request.action) {
      case 'ping':
        data = { connected: true };
        break;
      case 'setup':
        data = setupSheets_();
        break;
      case 'listProducts':
        data = listProducts_();
        break;
      case 'listCategories':
        data = listCategories_();
        break;
      case 'listSales':
        data = listMovements_(SALE_SHEET, SALE_HEADERS);
        break;
      case 'listPurchases':
        data = listMovements_(PURCHASE_SHEET, PURCHASE_HEADERS);
        break;
      case 'checkRequest':
        data = checkRequest_(request);
        break;
      case 'saveProduct':
        data = saveProduct_(request.product || {});
        break;
      case 'saveCategory':
        data = saveCategory_(request.category || {});
        break;
      case 'registerSale':
        data = registerSale_(request);
        break;
      case 'registerPurchase':
        data = registerPurchase_(request);
        break;
      default:
        throw new Error('Acción no reconocida.');
    }
    return output_({ status: 'success', data: data });
  } catch (error) {
    return output_({ status: 'error', message: String(error && error.message ? error.message : error) });
  }
}

function authorize_(providedKey) {
  if (!API_KEY || API_KEY === 'REEMPLAZA_POR_UNA_CLAVE_ALEATORIA') {
    throw new Error('Configura API_KEY en Code.gs antes de desplegar.');
  }
  if (String(providedKey || '') !== API_KEY) throw new Error('Clave de acceso incorrecta.');
}

function output_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function spreadsheet_() {
  if (!SPREADSHEET_ID || SPREADSHEET_ID === 'PEGA_AQUI_EL_ID_DE_TU_GOOGLE_SHEET') {
    throw new Error('Configura SPREADSHEET_ID en Code.gs.');
  }
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function setupSheets_() {
  const spreadsheet = spreadsheet_();
  const definitions = [
    [PRODUCT_SHEET, PRODUCT_HEADERS],
    [SALE_SHEET, SALE_HEADERS],
    [PURCHASE_SHEET, PURCHASE_HEADERS],
    [CATEGORY_SHEET, CATEGORY_HEADERS],
  ];
  definitions.forEach(function (definition) {
    const name = definition[0];
    const headers = definition[1];
    let sheet = spreadsheet.getSheetByName(name);
    if (!sheet) {
      sheet = spreadsheet.insertSheet(name);
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
      return;
    }
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
      return;
    }
    const current = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    if (headers.some(function (header, index) { return current[index] !== header; })) {
      throw new Error('La hoja "' + name + '" tiene encabezados diferentes. No se modificó ni borró.');
    }
  });
  return { message: 'Hojas verificadas o creadas sin borrar datos.' };
}

function sheet_(name, headers) {
  const sheet = spreadsheet_().getSheetByName(name);
  if (!sheet) throw new Error('Falta la hoja "' + name + '". Usa Crear/verificar hojas.');
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  return sheet;
}

function rowsAsObjects_(sheet, headers) {
  if (sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues()
    .map(function (row, index) {
      const object = { _row: index + 2 };
      headers.forEach(function (header, col) { object[header] = row[col]; });
      return object;
    })
    .filter(function (row) { return headers.some(function (header) { return row[header] !== '' && row[header] !== null; }); });
}

function productObject_(row) {
  return {
    id: String(row.id),
    codigo: String(row.codigo),
    nombre: String(row.nombre),
    principioActivo: String(row.principio_activo || ''),
    presentacion: String(row.presentacion || ''),
    categoria: String(row.categoria || ''),
    codigoBarras: String(row.codigo_barras || ''),
    precioCosto: Number(row.precio_costo) || 0,
    precioVenta: Number(row.precio_venta) || 0,
    stock: Number(row.stock) || 0,
    stockMinimo: Number(row.stock_minimo) || 0,
    activo: row.activo !== false && String(row.activo).toLowerCase() !== 'false',
  };
}

function listProducts_() {
  const sheet = sheet_(PRODUCT_SHEET, PRODUCT_HEADERS);
  return rowsAsObjects_(sheet, PRODUCT_HEADERS).map(productObject_);
}

function listCategories_() {
  const sheet = sheet_(CATEGORY_SHEET, CATEGORY_HEADERS);
  const categories = rowsAsObjects_(sheet, CATEGORY_HEADERS).map(function (row) {
    return {
      id: String(row.id),
      nombre: String(row.nombre || ''),
      descripcion: String(row.descripcion || ''),
    };
  });
  const known = new Set(categories.map(function (category) { return category.nombre.toLowerCase(); }));
  rowsAsObjects_(sheet_(PRODUCT_SHEET, PRODUCT_HEADERS), PRODUCT_HEADERS).forEach(function (product) {
    const name = String(product.categoria || '').trim();
    const key = name.toLowerCase();
    if (name && !known.has(key)) {
      categories.push({ id: 'legacy-' + key, nombre: name, descripcion: '' });
      known.add(key);
    }
  });
  return categories.sort(function (left, right) { return left.nombre.localeCompare(right.nombre, 'es'); });
}

function saveCategory_(input) {
  return withLock_(function () {
    const name = text_(input.nombre, 'nombre de categoría', 60, true);
    const description = text_(input.descripcion, 'descripción', 160, false);
    const key = name.toLowerCase();
    const categories = rowsAsObjects_(sheet_(CATEGORY_SHEET, CATEGORY_HEADERS), CATEGORY_HEADERS);
    const productCategories = rowsAsObjects_(sheet_(PRODUCT_SHEET, PRODUCT_HEADERS), PRODUCT_HEADERS);
    const duplicate = categories.some(function (row) {
      return String(row.nombre || '').trim().toLowerCase() === key;
    }) || productCategories.some(function (row) {
      return String(row.categoria || '').trim().toLowerCase() === key;
    });
    if (duplicate) throw new Error('Esa categoría ya está registrada o asignada a un producto.');
    const category = {
      id: Utilities.getUuid(),
      nombre: name,
      descripcion: description,
    };
    sheet_(CATEGORY_SHEET, CATEGORY_HEADERS).appendRow([
      safeText_(category.id),
      safeText_(category.nombre),
      safeText_(category.descripcion),
      new Date(),
    ]);
    return category;
  });
}

function listMovements_(name, headers) {
  const sheet = sheet_(name, headers);
  return rowsAsObjects_(sheet, headers).reverse().map(function (row) {
    const isSale = name === SALE_SHEET;
    return {
      codigoVenta: isSale ? String(row.codigo_venta) : undefined,
      codigoCompra: isSale ? undefined : String(row.codigo_compra),
      fecha: dateText_(row.fecha),
      productoId: String(row.producto_id),
      codigoProducto: String(row.codigo_producto),
      nombre: String(row.medicamento),
      cantidad: Number(row.cantidad) || 0,
      precioUnitario: Number(isSale ? row.precio_unitario : row.costo_unitario) || 0,
      proveedor: isSale ? '' : String(row.proveedor || ''),
      total: Number(row.total) || 0,
    };
  });
}

function saveProduct_(input) {
  return withLock_(function () {
    const sheet = sheet_(PRODUCT_SHEET, PRODUCT_HEADERS);
    const products = rowsAsObjects_(sheet, PRODUCT_HEADERS);
    const product = normalizeProduct_(input);
    const id = String(input.id || '');
    if (id) {
      const existing = products.find(function (row) { return String(row.id) === id; });
      if (!existing) throw new Error('No se encontró el medicamento que intentas editar.');
      const barcodeDuplicate = products.some(function (row) {
        return String(row.id) !== id && product.codigo_barras && String(row.codigo_barras) === product.codigo_barras;
      });
      if (barcodeDuplicate) throw new Error('Ese código de barras ya está asignado a otro medicamento.');
      product.id = id;
      product.codigo = String(existing.codigo);
      product.stock = Number(existing.stock) || 0;
      product.activo = existing.activo;
      product.creado = existing.creado;
      writeProduct_(sheet, existing._row, product);
      return productObject_(product);
    }

    if (products.some(function (row) {
      return product.codigo_barras && String(row.codigo_barras) === product.codigo_barras;
    })) {
      throw new Error('Ese código de barras ya está registrado.');
    }
    product.id = Utilities.getUuid();
    product.codigo = nextCode_('MED', PRODUCT_SHEET, 'codigo', false);
    product.stock = 0;
    product.activo = true;
    product.creado = new Date();
    sheet.appendRow(productRow_(product));
    return productObject_(product);
  });
}

function normalizeProduct_(input) {
  const nombre = text_(input.nombre, 'nombre del medicamento', 120, true);
  const presentacion = text_(input.presentacion, 'presentación', 80, true);
  const principioActivo = text_(input.principioActivo, 'principio activo', 120, false);
  const categoria = text_(input.categoria, 'categoría', 60, false);
  const codigoBarras = text_(input.codigoBarras, 'código de barras', 80, false);
  const precioCosto = number_(input.precioCosto, 'precio de costo', 0);
  const precioVenta = number_(input.precioVenta, 'precio de venta', 0.01);
  const stockMinimo = integer_(input.stockMinimo, 'stock mínimo', 0);
  return {
    nombre: nombre,
    principio_activo: principioActivo,
    presentacion: presentacion,
    categoria: categoria,
    codigo_barras: codigoBarras,
    precio_costo: precioCosto,
    precio_venta: precioVenta,
    stock_minimo: stockMinimo,
  };
}

function productRow_(product) {
  return [
    safeText_(product.id), safeText_(product.codigo), safeText_(product.nombre),
    safeText_(product.principio_activo), safeText_(product.presentacion),
    safeText_(product.categoria), safeText_(product.codigo_barras),
    product.precio_costo, product.precio_venta, product.stock,
    product.stock_minimo, product.activo, product.creado,
  ];
}

function writeProduct_(sheet, rowIndex, product) {
  sheet.getRange(rowIndex, 1, 1, PRODUCT_HEADERS.length).setValues([productRow_(product)]);
}

function registerSale_(request) {
  return withLock_(function () {
    const requestId = text_(request.requestId, 'identificador de solicitud', 100, true);
    const saleSheet = sheet_(SALE_SHEET, SALE_HEADERS);
    const previous = rowsAsObjects_(saleSheet, SALE_HEADERS)
      .filter(function (row) { return String(row.request_id) === requestId; });
    if (previous.length) {
      return {
        codigoVenta: String(previous[0].codigo_venta),
        total: previous.reduce(function (sum, row) { return sum + (Number(row.total) || 0); }, 0),
        repetida: true,
      };
    }

    const items = normalizeItems_(request.items);
    const productsSheet = sheet_(PRODUCT_SHEET, PRODUCT_HEADERS);
    const products = rowsAsObjects_(productsSheet, PRODUCT_HEADERS);
    const grouped = new Map();
    items.forEach(function (item) {
      grouped.set(item.productId, (grouped.get(item.productId) || 0) + item.cantidad);
    });
    const lines = [];
    grouped.forEach(function (quantity, productId) {
      const product = products.find(function (row) { return String(row.id) === productId; });
      if (!product || !productObject_(product).activo) throw new Error('Hay un medicamento inexistente o inactivo en la venta.');
      if ((Number(product.stock) || 0) < quantity) {
        throw new Error('Stock insuficiente de ' + product.nombre + '. Disponible: ' + (Number(product.stock) || 0) + '.');
      }
      lines.push({ row: product, quantity: quantity, price: Number(product.precio_venta) || 0 });
    });
    const code = nextCode_('VTA', SALE_SHEET, 'codigo_venta', true);
    const date = new Date();
    const saleRows = lines.map(function (line) {
      const amount = roundMoney_(line.price * line.quantity);
      return [
        safeText_(code), date, safeText_(line.row.id), safeText_(line.row.codigo),
        safeText_(line.row.nombre), line.quantity, line.price, amount, safeText_(requestId),
      ];
    });
    const originalStocks = lines.map(function (line) { return { row: line.row._row, stock: Number(line.row.stock) || 0 }; });
    const writtenRows = [];
    try {
      lines.forEach(function (line) {
        const stockCol = PRODUCT_HEADERS.indexOf('stock') + 1;
        productsSheet.getRange(line.row._row, stockCol).setValue((Number(line.row.stock) || 0) - line.quantity);
      });
      saleRows.forEach(function (row) {
        saleSheet.appendRow(row);
        writtenRows.push(saleSheet.getLastRow());
      });
    } catch (error) {
      writtenRows.reverse().forEach(function (row) { saleSheet.deleteRow(row); });
      originalStocks.forEach(function (entry) {
        productsSheet.getRange(entry.row, PRODUCT_HEADERS.indexOf('stock') + 1).setValue(entry.stock);
      });
      throw new Error('No se pudo completar la venta; se revirtió el stock. ' + error.message);
    }
    return {
      codigoVenta: code,
      total: saleRows.reduce(function (sum, row) { return sum + row[7]; }, 0),
      repetida: false,
    };
  });
}

function registerPurchase_(request) {
  return withLock_(function () {
    const requestId = text_(request.requestId, 'identificador de solicitud', 100, true);
    const purchaseSheet = sheet_(PURCHASE_SHEET, PURCHASE_HEADERS);
    const previous = rowsAsObjects_(purchaseSheet, PURCHASE_HEADERS)
      .find(function (row) { return String(row.request_id) === requestId; });
    if (previous) {
      return { codigoCompra: String(previous.codigo_compra), total: Number(previous.total) || 0, repetida: true };
    }
    const productId = text_(request.productId, 'medicamento', 100, true);
    const quantity = integer_(request.cantidad, 'cantidad', 1);
    const unitCost = number_(request.costoUnitario, 'costo unitario', 0);
    const supplier = text_(request.proveedor, 'proveedor', 120, true);
    const productsSheet = sheet_(PRODUCT_SHEET, PRODUCT_HEADERS);
    const product = rowsAsObjects_(productsSheet, PRODUCT_HEADERS)
      .find(function (row) { return String(row.id) === productId; });
    if (!product || !productObject_(product).activo) throw new Error('No se encontró un medicamento activo.');
    const oldStock = Number(product.stock) || 0;
    const oldCost = Number(product.precio_costo) || 0;
    const newStock = oldStock + quantity;
    const code = nextCode_('COM', PURCHASE_SHEET, 'codigo_compra', true);
    const total = roundMoney_(quantity * unitCost);
    const row = [
      safeText_(code), new Date(), safeText_(product.id), safeText_(product.codigo),
      safeText_(product.nombre), quantity, unitCost, total, safeText_(supplier), safeText_(requestId),
    ];
    try {
      productsSheet.getRange(product._row, PRODUCT_HEADERS.indexOf('stock') + 1).setValue(newStock);
      productsSheet.getRange(product._row, PRODUCT_HEADERS.indexOf('precio_costo') + 1).setValue(unitCost);
      purchaseSheet.appendRow(row);
    } catch (error) {
      productsSheet.getRange(product._row, PRODUCT_HEADERS.indexOf('stock') + 1).setValue(oldStock);
      productsSheet.getRange(product._row, PRODUCT_HEADERS.indexOf('precio_costo') + 1).setValue(oldCost);
      throw new Error('No se pudo completar la entrada; se revirtió el stock. ' + error.message);
    }
    return { codigoCompra: code, total: total, repetida: false };
  });
}

function checkRequest_(request) {
  return withLock_(function () {
    const requestId = text_(request.requestId, 'identificador de solicitud', 100, true);
    if (request.type === 'sale') {
      const rows = rowsAsObjects_(sheet_(SALE_SHEET, SALE_HEADERS), SALE_HEADERS)
        .filter(function (row) { return String(row.request_id) === requestId; });
      return rows.length
        ? {
          found: true,
          codigo: String(rows[0].codigo_venta),
          total: rows.reduce(function (sum, row) { return sum + (Number(row.total) || 0); }, 0),
        }
        : { found: false };
    }
    if (request.type === 'purchase') {
      const row = rowsAsObjects_(sheet_(PURCHASE_SHEET, PURCHASE_HEADERS), PURCHASE_HEADERS)
        .find(function (entry) { return String(entry.request_id) === requestId; });
      return row
        ? { found: true, codigo: String(row.codigo_compra), total: Number(row.total) || 0 }
        : { found: false };
    }
    throw new Error('Tipo de solicitud pendiente no válido.');
  });
}

function normalizeItems_(items) {
  if (!Array.isArray(items) || items.length === 0) throw new Error('Agrega al menos un medicamento a la venta.');
  return items.map(function (item) {
    return {
      productId: text_(item.productId, 'medicamento', 100, true),
      cantidad: integer_(item.cantidad, 'cantidad', 1),
    };
  });
}

function nextCode_(prefix, sheetName, codeHeader, monthly) {
  const spreadsheet = spreadsheet_();
  const period = monthly
    ? Utilities.formatDate(new Date(), spreadsheet.getSpreadsheetTimeZone(), 'yyyyMM')
    : '';
  const properties = PropertiesService.getScriptProperties();
  const key = 'COUNTER_' + prefix + '_' + (period || 'ALLTIME');
  let max = Number(properties.getProperty(key)) || 0;
  const headers = sheetName === PRODUCT_SHEET ? PRODUCT_HEADERS
    : sheetName === SALE_SHEET ? SALE_HEADERS : PURCHASE_HEADERS;
  const sheet = sheet_(sheetName, headers);
  rowsAsObjects_(sheet, headers).forEach(function (row) {
    const pattern = monthly
      ? '^' + prefix + '-' + period + '-(\\d+)$'
      : '^' + prefix + '-(\\d+)$';
    const match = new RegExp(pattern).exec(String(row[codeHeader] || ''));
    if (match) max = Math.max(max, Number(match[1]));
  });
  max += 1;
  properties.setProperty(key, String(max));
  return monthly
    ? prefix + '-' + period + '-' + String(max).padStart(6, '0')
    : prefix + '-' + String(max).padStart(6, '0');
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

function text_(value, label, maxLength, required) {
  const text = String(value == null ? '' : value).trim();
  if (required && !text) throw new Error('Completa el campo: ' + label + '.');
  if (text.length > maxLength) throw new Error('El campo "' + label + '" supera ' + maxLength + ' caracteres.');
  return text;
}

function number_(value, label, minimum) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < minimum) {
    throw new Error('El campo "' + label + '" debe ser un número igual o mayor que ' + minimum + '.');
  }
  return roundMoney_(number);
}

function integer_(value, label, minimum) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < minimum) {
    throw new Error('El campo "' + label + '" debe ser un entero igual o mayor que ' + minimum + '.');
  }
  return number;
}

function roundMoney_(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function safeText_(value) {
  const text = String(value == null ? '' : value);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function dateText_(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, spreadsheet_().getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm');
  }
  return String(value || '');
}
