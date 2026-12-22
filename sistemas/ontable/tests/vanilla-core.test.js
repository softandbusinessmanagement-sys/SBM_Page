const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

/* La version vanilla no usa modulos: se carga en un contexto aislado y se
   exponen solo las funciones publicas que se quieren probar. */
function cargarNucleo() {
    const contexto = vm.createContext({ console, Date, Math, JSON, Number, String, Object, Array, parseInt, parseFloat });
    for (const archivo of ['js/tax.js', 'js/ple.js']) {
        vm.runInContext(fs.readFileSync(path.join(__dirname, '..', archivo), 'utf8'), contexto, { filename: archivo });
    }
    return vm.runInContext(`({
        calcularImporte, sumarComprobantes, resumenTributario, vencimientoDePeriodo,
        generarPLEVentas, generarPLECompras, generarCSVVentas, generarCSVCompras,
        generarCSVResumen621, pleNombreArchivo,
    })`, contexto);
}

const N = cargarNucleo();

const venta = (extra = {}) => ({
    fecha: '2025-05-10', tipoDoc: '01', serie: 'F001', numero: 1, docTipo: '6', docNum: '20100047218',
    cliente: 'Cliente A', gravadas: 100, exoneradas: 0, inafectas: 0, igv: 18, total: 118, estado: '1', ...extra,
});
const compra = (extra = {}) => ({
    fecha: '2025-05-11', tipoDoc: '01', serie: 'F002', numero: 15, docTipo: '6', docNum: '20487654321',
    proveedor: 'Proveedor B', gravadas: 50, exoneradas: 0, inafectas: 0, igv: 9, total: 59, estado: '1', ...extra,
});
const empresa = (extra = {}) => ({ id: 'emp-1', razonSocial: 'Demo SAC', ruc: '20616631521', regimen: 'RER', ...extra });

test('desglosa el IGV incluido y respeta exoneradas e inafectas', () => {
    assert.deepEqual({ ...N.calcularImporte('gravada', 118, true) }, { gravadas: 100, exoneradas: 0, inafectas: 0, igv: 18, total: 118 });
    assert.deepEqual({ ...N.calcularImporte('gravada', 100, false) }, { gravadas: 100, exoneradas: 0, inafectas: 0, igv: 18, total: 118 });
    assert.equal(N.calcularImporte('exonerada', 80, true).igv, 0);
    assert.equal(N.calcularImporte('inafecta', 80, true).inafectas, 80);
});

test('la nota de credito resta y la nota de debito suma; las anuladas no cuentan', () => {
    const suma = N.sumarComprobantes([
        venta(),
        venta({ tipoDoc: '08', gravadas: 50, igv: 9, total: 59 }),
        venta({ tipoDoc: '07', gravadas: 20, igv: 3.6, total: 23.6 }),
        venta({ estado: '9', total: 999 }),
    ]);
    assert.equal(suma.gravadas, 130);
    assert.equal(suma.igv, 23.4);
    assert.equal(suma.total, 153.4);
    assert.equal(suma.cantidad, 3);
});

test('determina IGV por pagar, saldo a favor y renta mensual del regimen', () => {
    const conCredito = N.resumenTributario(empresa(), [venta()], [compra()], '202505', 0);
    assert.equal(conCredito.igvNeto, 9);
    assert.equal(conCredito.igvPorPagar, 9);
    assert.equal(conCredito.rentaMensual, 1.5); // RER: 1.5% de 100
    assert.equal(conCredito.totalPagar, 10.5);
    assert.equal(conCredito.vencimiento, '12/06/2025');
    assert.equal(conCredito.aplicaIGV, true);

    const conSaldo = N.resumenTributario(empresa(), [venta()], [], '202505', 30);
    assert.equal(conSaldo.igvPorPagar, 0);
    assert.equal(conSaldo.nuevoSaldoAFavor, 12);
});

test('el Nuevo RUS no declara IGV por separado', () => {
    const resumen = N.resumenTributario(empresa({ regimen: 'NRUS' }), [venta({ tipoDoc: '03' })], [compra()], '202505', 0);
    assert.equal(resumen.aplicaIGV, false);
    assert.equal(resumen.igvPorPagar, 0);
    assert.equal(resumen.nuevoSaldoAFavor, 0);
    assert.equal(resumen.totalPagar, resumen.rentaMensual);
});

test('el vencimiento cae en el mes siguiente y cruza el fin de año', () => {
    assert.equal(N.vencimientoDePeriodo('202505', 12), '12/06/2025');
    assert.equal(N.vencimientoDePeriodo('202512', 18), '18/01/2026');
    assert.equal(N.vencimientoDePeriodo('202502', 30), '30/03/2025');
    assert.equal(N.vencimientoDePeriodo('202501', 30), '28/02/2025');
});

test('el PLE de ventas tiene 29 campos y deja las anuladas en cero con estado 9', () => {
    const activa = N.generarPLEVentas(empresa(), [venta()], '202505').split('|');
    assert.equal(activa.length - 1, 29);
    assert.equal(activa[0], '20250500');
    assert.equal(activa[10], 'CLIENTE A');
    assert.equal(activa[11], '100.00');
    assert.equal(activa[12], '18.00');
    assert.equal(activa[28], '1');

    const anulada = N.generarPLEVentas(empresa(), [venta({ estado: '9' })], '202505').split('|');
    assert.equal(anulada[11], '0.00');
    assert.equal(anulada[20], '0.00');
    assert.equal(anulada[28], '9');
});

test('el PLE de compras tiene 34 campos e incluye el IGV del proveedor', () => {
    const campos = N.generarPLECompras(empresa(), [compra()], '202505').split('|');
    assert.equal(campos.length - 1, 34);
    assert.equal(campos[0], '20250500');
    assert.equal(campos[13], '50.00');
    assert.equal(campos[14], '9.00');
    assert.equal(campos[26], '59.00');
    assert.equal(campos[33], '1');
});

test('las notas de credito de venta conservan la referencia del comprobante original', () => {
    const campos = N.generarPLEVentas(empresa(), [venta({
        tipoDoc: '07', fechaDocRef: '2025-05-10', tipoDocRef: '01', serieRef: 'F001', numeroRef: 1,
    })], '202505').split('|');
    assert.equal(campos[22], '10/05/2025');
    assert.equal(campos[23], '01');
    assert.equal(campos[24], 'F001');
    assert.equal(campos[25], '1');
});

test('los CSV salen con BOM, separador ; y encabezados para Excel', () => {
    const csv = N.generarCSVVentas([venta()], '202505');
    assert.ok(csv.startsWith('\ufeff'));
    const [cabecera, fila] = csv.slice(1).split('\r\n');
    assert.match(cabecera, /^Periodo;Fecha;Tipo doc;/);
    assert.match(fila, /202505;2025-05-10;01;Factura;F001;1;/);
    assert.match(N.generarCSVCompras([compra()], '202505'), /Proveedor B/);
});

test('el resumen 621 exporta la determinacion y el vencimiento', () => {
    const resumen = N.resumenTributario(empresa(), [venta()], [compra()], '202505', 0);
    const csv = N.generarCSVResumen621(resumen, empresa());
    assert.match(csv, /IGV por pagar;9\.00/);
    assert.match(csv, /Vencimiento estimado;12\/06\/2025/);
    assert.match(csv, /Total a pagar;IGV \+ Renta mensual;10\.50/);
});

test('el nombre sugerido del PLE incluye RUC, periodo y libro', () => {
    assert.equal(N.pleNombreArchivo(empresa({ ruc: '20616631528' }), '202505', '070000'),
        'LE2061663152820250500070000000211.txt');
});
