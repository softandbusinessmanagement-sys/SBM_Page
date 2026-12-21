import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cargar = (ruta) => import(pathToFileURL(path.join(__dirname, '..', 'dashboard', 'src', 'lib', ruta)).href);

const { calcularImporte, sumarComprobantes, resumenTributario, vencimientoDePeriodo, etiquetaPeriodo } = await cargar('tax.js');
const { generarPLEVentas, generarPLECompras, pleNombreArchivo } = await cargar('ple.js');
const { valorizarInventario, productosBajoMinimo, fusionarProductos, buscarProductos } = await cargar('inventario.js');
const {
  agregarEmpresa, agregarComprobante, anularComprobante, ajustarStock, agregarProducto,
  exportarRespaldo, importarRespaldo, siguienteCorrelativo,
} = await cargar('store.js');

function memoria() {
  const estado = { empresas: [], datos: {}, activa: null };
  return {
    cargarEmpresas: () => estado.empresas,
    guardarEmpresas: (lista) => { estado.empresas = lista; },
    cargarDatos: (id) => estado.datos[id] || { ventas: [], compras: [], gastos: [], productos: [], categorias: [] },
    guardarDatos: (id, datos) => { estado.datos[id] = datos; },
    activa: () => estado.activa,
    activar: (id) => { estado.activa = id; },
    _estado: estado,
  };
}

const venta = (extra = {}) => ({
  fecha: '2025-05-10', tipoDoc: '01', serie: 'F001', numero: 1, docTipo: '6', docNum: '20100047218',
  cliente: 'Cliente A', gravadas: 100, exoneradas: 0, inafectas: 0, igv: 18, total: 118, estado: '1', ...extra,
});

test('desglosa el IGV incluido y valida los tipos de operacion', () => {
  assert.deepEqual(calcularImporte('gravada', 118, true), { gravadas: 100, exoneradas: 0, inafectas: 0, igv: 18, total: 118 });
  assert.equal(calcularImporte('exonerada', 80, true).igv, 0);
  assert.equal(calcularImporte('inafecta', 80, true).inafectas, 80);
});

test('la nota de debito suma y la de credito resta al comprobante original', () => {
  const suma = sumarComprobantes([
    venta(),
    venta({ tipoDoc: '08', total: 59, igv: 9, gravadas: 50 }),
    venta({ tipoDoc: '07', total: 23.6, igv: 3.6, gravadas: 20 }),
    venta({ estado: '9', total: 999 }),
  ]);
  assert.equal(suma.total, 153.4);
  assert.equal(suma.igv, 23.4);
  assert.equal(suma.cantidad, 3);
});

test('determina IGV, gastos con credito fiscal y renta del regimen', () => {
  const empresa = { ruc: '20616631521', regimen: 'RER' };
  const resumen = resumenTributario(
    empresa, [venta()], [{ ...venta(), tipoDoc: '01', proveedor: 'B', igv: 5, gravadas: 27.78, total: 32.78 }],
    [{ total: 20, igv: 3, estado: '1' }, { total: 50, igv: 0, estado: '1' }, { total: 99, igv: 15, estado: '9' }],
    '202505', 0,
  );
  assert.equal(resumen.igvCompras, 8);
  assert.equal(resumen.igvPorPagar, 10);
  assert.equal(resumen.rentaMensual, 1.5);
  assert.equal(resumen.totalPagar, 11.5);
  assert.equal(resumen.gastos.total, 70);
  assert.equal(resumen.vencimiento, '12/06/2025');
});

test('el Nuevo RUS no determina IGV aparte y no arrastra saldo a favor', () => {
  const resumen = resumenTributario({ ruc: '20616631521', regimen: 'NRUS' }, [venta()], [], [], '202505', 40);
  assert.equal(resumen.aplicaIGV, false);
  assert.equal(resumen.igvPorPagar, 0);
  assert.equal(resumen.nuevoSaldoAFavor, 0);
  assert.equal(resumen.totalPagar, resumen.rentaMensual);
});

test('calcula vencimientos del mes siguiente y etiquetas de periodo', () => {
  assert.equal(vencimientoDePeriodo('202512', 18), '18/01/2026');
  assert.equal(vencimientoDePeriodo('202501', 30), '28/02/2025');
  assert.equal(etiquetaPeriodo('202505'), 'Mayo 2025');
});

test('el PLE del dashboard conserva 29/34 campos y la referencia de notas', () => {
  const ventas = generarPLEVentas({}, [venta({ tipoDoc: '07', fechaDocRef: '2025-05-10', tipoDocRef: '01', serieRef: 'F001', numeroRef: 1 })], '202505').split('|');
  assert.equal(ventas.length - 1, 29);
  assert.equal(ventas[23], '01');
  assert.equal(ventas[24], 'F001');
  const compras = generarPLECompras({}, [{ ...venta(), proveedor: 'B', docTipo: '6' }], '202505').split('|');
  assert.equal(compras.length - 1, 34);
  assert.equal(pleNombreArchivo({ ruc: '20616631528' }, '202505', '070000'), 'LE2061663152820250500070000000211.txt');
});

test('valoriza el inventario, alerta el minimo y busca por codigo o nombre', () => {
  const productos = [
    { codigo: 'P-1', nombre: 'Taladro', stock: 2, stockMinimo: 5, precioCompra: 100, precioVenta: 150 },
    { codigo: 'P-2', nombre: 'Martillo', stock: 10, stockMinimo: 3, precioCompra: 20, precioVenta: 30 },
  ];
  assert.deepEqual(valorizarInventario(productos), { unidades: 12, alCosto: 400, alVenta: 600 });
  assert.deepEqual(productosBajoMinimo(productos).map((p) => p.codigo), ['P-1']);
  assert.deepEqual(buscarProductos(productos, 'mart').map((p) => p.codigo), ['P-2']);
});

test('fusiona productos por codigo y conserva el stock si la fila no lo trae', () => {
  const existentes = [{ id: 'x', codigo: 'P-1', nombre: 'Viejo', stock: 7, stockMinimo: 2, precioCompra: 1, precioVenta: 2 }];
  const { productos, creados, actualizados } = fusionarProductos(existentes, [
    { codigo: 'p-1', nombre: 'Nuevo', categoria: 'Cat', precioCompra: 5, precioVenta: 9, stock: '', stockMinimo: '' },
    { codigo: 'P-2', nombre: 'Segundo', stock: 4 },
  ]);
  assert.equal(creados, 1);
  assert.equal(actualizados, 1);
  assert.equal(productos[0].nombre, 'Nuevo');
  assert.equal(productos[0].stock, 7);
  assert.equal(productos[0].stockMinimo, 2);
  assert.equal(productos[1].stock, 4);
});

test('la anulacion revierte el stock una sola vez y no bloquea por stock negativo', () => {
  const adapter = memoria();
  const empresa = agregarEmpresa(adapter, { razonSocial: 'Demo SAC', ruc: '20616631521', regimen: 'RER' });
  const producto = agregarProducto(adapter, empresa.id, { codigo: 'P-1', nombre: 'Taladro', stock: 10 });

  ajustarStock(adapter, empresa.id, producto.id, -3, true);
  const comprobante = agregarComprobante(adapter, empresa.id, 'ventas', { productoId: producto.id, cantidad: 3, total: 100 });
  anularComprobante(adapter, empresa.id, 'ventas', comprobante.id);
  assert.equal(adapter.cargarDatos(empresa.id).productos[0].stock, 10);

  anularComprobante(adapter, empresa.id, 'ventas', comprobante.id);
  assert.equal(adapter.cargarDatos(empresa.id).productos[0].stock, 10);

  // una compra anulada descuenta lo que habia entrado, aunque el stock quede negativo
  ajustarStock(adapter, empresa.id, producto.id, 5, true);
  const compra = agregarComprobante(adapter, empresa.id, 'compras', { productoId: producto.id, cantidad: 5, total: 50 });
  ajustarStock(adapter, empresa.id, producto.id, -15, true);
  anularComprobante(adapter, empresa.id, 'compras', compra.id);
  assert.equal(adapter.cargarDatos(empresa.id).productos[0].stock, -5);
});

test('el stock estricto rechaza ventas sin existencias', () => {
  const adapter = memoria();
  const empresa = agregarEmpresa(adapter, { razonSocial: 'Demo', ruc: '20616631521' });
  const producto = agregarProducto(adapter, empresa.id, { codigo: 'P-1', nombre: 'Uno', stock: 1 });
  assert.throws(() => ajustarStock(adapter, empresa.id, producto.id, -2, true), /Stock insuficiente/);
  assert.equal(adapter.cargarDatos(empresa.id).productos[0].stock, 1);
});

test('el respaldo valida su estructura antes de importar', () => {
  const origen = memoria();
  const empresa = agregarEmpresa(origen, { razonSocial: 'Demo SAC', ruc: '20616631521' });
  agregarComprobante(origen, empresa.id, 'ventas', venta());
  const json = exportarRespaldo(origen);

  const destino = memoria();
  assert.equal(importarRespaldo(destino, json), 1);
  assert.equal(destino.cargarDatos(empresa.id).ventas.length, 1);

  assert.throws(() => importarRespaldo(memoria(), '{"app":"otra"}'), /no es un respaldo valido/);
  assert.throws(() => importarRespaldo(memoria(), '{"app":"ontable","empresas":[{"id":"x"}],"datos":{}}'), /datos incompletos/);
  assert.throws(() => importarRespaldo(memoria(), '{"app":"ontable","empresas":[{"id":"x","razonSocial":"X"}],"datos":{"y":{}}}'), /no corresponden/);
  assert.throws(() => importarRespaldo(memoria(), '{"app":"ontable","empresas":[{"id":"x","razonSocial":"X"}],"datos":{"x":{"ventas":{}}}}'), /dañada/);
});

test('el correlativo avanza por serie y tipo de comprobante', () => {
  const adapter = memoria();
  const empresa = agregarEmpresa(adapter, { razonSocial: 'Demo', serieFactura: 'F001', serieBoleta: 'B001' });
  assert.deepEqual(siguienteCorrelativo(adapter, empresa, '01'), { serie: 'F001', numero: 1 });
  assert.deepEqual(siguienteCorrelativo(adapter, adapter.cargarEmpresas()[0], '01'), { serie: 'F001', numero: 2 });
  assert.deepEqual(siguienteCorrelativo(adapter, adapter.cargarEmpresas()[0], '03'), { serie: 'B001', numero: 1 });
});
