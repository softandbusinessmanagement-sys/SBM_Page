const assert = require('node:assert/strict');
const { test } = require('node:test');
const Logic = require('./sbm-tool-logic.js');

test('PRECIOPRO calcula margen, precio neto e IGV y valida los costos', () => {
    const result = Logic.calculatePricing({ cost: 100, extra: 10, overhead: 5, margin: 20 });
    assert.deepEqual(
        { base: result.base, net: result.net, igv: result.igv, gross: result.gross, profit: result.profit },
        { base: 115, net: 143.75, igv: 25.88, gross: 169.63, profit: 28.75 },
    );
    assert.throws(() => Logic.calculatePricing({ cost: -1, margin: 20 }), /no pueden ser negativos/);
    assert.throws(() => Logic.calculatePricing({ cost: 10, margin: 100 }), /margen/);
});

test('PRECIOPRO separa el impuesto de un precio final ingresado', () => {
    const result = Logic.pricingFromGross({ cost: 100, gross: 118 });
    assert.equal(result.net, 100);
    assert.equal(result.igv, 18);
    assert.equal(result.profit, 0);
});

test('STOCKCALC calcula reposición, cobertura y valor de stock', () => {
    const result = Logic.calculateInventory({ daily: 4, lead: 5, safety: 2, stock: 10, unitCost: 3 });
    assert.equal(result.reorderPoint, 28);
    assert.equal(result.targetStock, 56);
    assert.equal(result.suggestedPurchase, 46);
    assert.equal(result.coverage, 2.5);
    assert.equal(result.stockValue, 30);
    assert.throws(() => Logic.calculateInventory({ daily: 2, lead: 0 }), /mayores que cero/);
});

test('NEGOCIAI detecta punto de equilibrio viable y no viable', () => {
    const viable = Logic.calculateBreakEven({ price: 20, variable: 8, fixed: 100 });
    assert.deepEqual({ units: viable.units, viable: viable.viable }, { units: 9, viable: true });
    const result = Logic.calculateBreakEven({ price: 8, variable: 8, fixed: 100 });
    assert.equal(result.viable, false);
    assert.equal(result.units, null);
});

test('LINKPRO normaliza teléfonos y codifica parámetros de WhatsApp', () => {
    assert.equal(Logic.normalizePhone('+51 (973) 012-326'), '51973012326');
    assert.equal(Logic.buildWhatsAppUrl('51973012326', 'Hola SBM TECH'), 'https://wa.me/51973012326?text=Hola%20SBM%20TECH');
    assert.equal(Logic.buildWhatsAppUrl('', 'mensaje'), '');
});

test('BIOPRO codifica campos vCard y neutraliza saltos de línea', () => {
    const card = Logic.encodeVCard({ name: 'Ana; Pérez', company: 'SBM\nTECH', phone: '+51 999' });
    assert.match(card, /FN:Ana\\; Pérez/);
    assert.match(card, /ORG:SBM TECH/);
    assert.match(card, /TEL;TYPE=CELL:\+51 999/);
    assert.ok(card.endsWith('END:VCARD'));
});

test('ESTUDIAI parsea tarjetas, ignora comentarios y elimina duplicados', () => {
    const cards = Logic.parseFlashcards('# ejemplo\nIGV | Impuesto general\nigv | impuesto general\nCTS :: Beneficio\nincompleta', 'auto');
    assert.deepEqual(cards, [{ q: 'IGV', a: 'Impuesto general' }, { q: 'CTS', a: 'Beneficio' }]);
    assert.deepEqual(Logic.parseFlashcards('a|b\nc|d', 'auto'), [{ q: 'a', a: 'b' }, { q: 'c', a: 'd' }]);
});

test('ESTUDIAI mezcla sin mutar la baraja original', () => {
    const cards = [{ q: 'a' }, { q: 'b' }, { q: 'c' }];
    const shuffled = Logic.shuffleCards(cards, () => 0);
    assert.deepEqual(shuffled, [{ q: 'b' }, { q: 'c' }, { q: 'a' }]);
    assert.deepEqual(cards, [{ q: 'a' }, { q: 'b' }, { q: 'c' }]);
});

test('WEBTOOLS cuenta texto y transforma colores, luminancia y contraste', () => {
    assert.deepEqual(
        { words: Logic.analyzeText('Hola\nmundo').words, lines: Logic.analyzeText('Hola\nmundo').lines },
        { words: 2, lines: 2 },
    );
    const color = Logic.convertColor('#f00');
    assert.equal(color.hex, '#FF0000');
    assert.equal(color.rgbCss, 'rgb(255, 0, 0)');
    assert.ok(Logic.contrastRatio(color.rgb, [255, 255, 255]) > 3.9);
    assert.throws(() => Logic.convertColor('no-es-color'), /HEX válido/);
});

test('WEBTOOLS cifra texto UTF-8 en Base64 y devuelve errores JSON con ubicación', () => {
    const encoded = Logic.encodeBase64Utf8('Huancayo ñ');
    assert.equal(Logic.decodeBase64Utf8(encoded), 'Huancayo ñ');
    assert.deepEqual(Logic.parseJsonWithError('{"ok":true}'), { value: { ok: true } });
    assert.throws(() => Logic.parseJsonWithError('{\n "ok": }'), /JSON inválido/);
});

test('CODERAI limita el constructor SQL a identificadores y consultas parametrizadas', () => {
    assert.equal(Logic.buildSql({ table: 'ordenes', columns: 'id,total', action: 'update' }),
        'UPDATE "ordenes"\nSET "id" = ?, "total" = ?\nWHERE id = ?;');
    assert.throws(() => Logic.buildSql({ table: 'ordenes; DROP TABLE users' }), /tabla válido/);
    assert.throws(() => Logic.buildSql({ table: 'ordenes', action: 'delete' }), /al menos una columna/);
});

test('CONSTRUCALC calcula materiales, pintura, pisos y presupuestos con IGV', () => {
    assert.ok(Logic.calculateMortar({ area: 20, thickness: 2 }).cementBags > 0);
    assert.equal(Logic.calculatePaint({ area: 20, coats: 2, yieldPerLiter: 10, waste: 0 }).liters, 4);
    assert.equal(Logic.calculateFlooring({ area: 20, boxCoverage: 2, waste: 0, pricePerBox: 50 }).cost, 500);
    const budget = Logic.calculateBudget({ items: [{ description: 'Servicio', quantity: 2, unitPrice: 100 }] });
    assert.equal(budget.subtotal, 200);
    assert.equal(budget.igv, 36);
    assert.equal(budget.total, 236);
});

test('DOCUPRO calcula descuentos e impuestos incluidos o separados', () => {
    const separate = Logic.calculateDocumentTotals({
        items: [{ description: 'Servicio', quantity: 1, unitPrice: 100 }],
    });
    assert.equal(separate.total, 118);
    const included = Logic.calculateDocumentTotals({
        items: [{ description: 'Servicio', quantity: 1, unitPrice: 118 }],
        pricesIncludeTax: true,
    });
    assert.equal(included.net, 100);
    assert.equal(included.tax, 18);
});

test('QRBUSINESS construye payloads web, WiFi y valida entradas requeridas', () => {
    assert.equal(Logic.buildQrPayload({ type: 'url', url: 'sbmtech.pe' }), 'https://sbmtech.pe/');
    assert.equal(Logic.buildQrPayload({ type: 'wifi', ssid: 'SBM;Guest', password: 'a:b' }),
        'WIFI:T:WPA;S:SBM\\;Guest;P:a\\:b;;');
    assert.throws(() => Logic.buildQrPayload({ type: 'url', url: 'javascript:alert(1)' }), /URL no es válida|http\(s\)/);
    assert.throws(() => Logic.buildQrPayload({ type: 'vcard' }), /nombre/);
});

test('MARKETINGAI analiza SEO sin interpretar la palabra clave como regex', () => {
    const result = Logic.analyzeSeoText({
        title: 'Servicios profesionales de SBM TECH para tu negocio',
        description: 'Conoce las soluciones digitales de SBM TECH para organizar y mejorar la gestión diaria de tu negocio.',
        keyword: 'SBM TECH',
        text: `${'SBM TECH ofrece herramientas digitales para negocios locales. '.repeat(60)}\n\n${'Consulta las soluciones y organiza tu operación. '.repeat(15)}`,
    });
    assert.ok(result.keywordCount > 0);
    assert.ok(result.checks.length >= 7);
});

test('MARKETINGAI calcula métricas de campaña y devuelve null ante denominador cero', () => {
    const result = Logic.calculateMarketingMetrics({
        impressions: 1000, clicks: 50, leads: 10, sales: 2, revenue: 600, spend: 100,
    });
    assert.equal(result.ctr, 5);
    assert.equal(result.clickToLead, 20);
    assert.equal(result.roas, 6);
    assert.equal(Logic.calculateMarketingMetrics({}).ctr, null);
});

test('detecta delimitadores CSV comunes, incluidos archivos separados por punto y coma', () => {
    assert.equal(Logic.detectCsvDelimiter('a,b,c\n1,2,3'), ',');
    assert.equal(Logic.detectCsvDelimiter('a;b;c\n1;2;3'), ';');
    assert.equal(Logic.detectCsvDelimiter('a\tb\tc\n1\t2\t3'), '\t');
});
