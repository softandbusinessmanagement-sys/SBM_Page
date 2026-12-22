/* ============================================================
   ONTABLE - Integracion con Excel (SheetJS)
   - Plantilla xlsx con hojas VENTAS / COMPRAS / GASTOS / PRODUCTOS / CATEGORIAS
   - Importacion de un libro con esas hojas (toma .xlsx y .csv)
   - Exportacion de todo el periodo a un xlsx multi-hoja
   ============================================================ */
import * as XLSX from 'xlsx';
import { calcularImporte, TIPO_DOC_CPE, money } from './tax.js';

export function descargarPlantilla() {
  const ejemplos = {
    VENTAS: [['2025-06-02', '01', 'F001', 1, '6', '20100047218', 'Cliente Ejemplo SAC', 'gravada', 1180]],
    COMPRAS: [['2025-06-03', '01', 'F002', 15, '6', '20487654321', 'Distribuidora Ejemplo EIRL', 'gravada', 2360]],
    GASTOS: [['2025-06-05', 'Alquiler', 'Local del centro', '', 1200]],
    PRODUCTOS: [['P-0001', 'Taladro 650W', 'Ferreteria', 120, 185, 25, 5]],
    CATEGORIAS: [['Ferreteria'], ['Abarrotes']],
  };
  const cabeceras = {
    VENTAS: ['fecha', 'tipoDoc', 'serie', 'numero', 'docTipo', 'docNum', 'cliente', 'tipoOperacion', 'monto'],
    COMPRAS: ['fecha', 'tipoDoc', 'serie', 'numero', 'docTipo', 'docNum', 'proveedor', 'tipoOperacion', 'monto'],
    GASTOS: ['fecha', 'categoria', 'descripcion', 'proveedor', 'monto'],
    PRODUCTOS: ['codigo', 'nombre', 'categoria', 'precioCompra', 'precioVenta', 'stock', 'stockMinimo'],
    CATEGORIAS: ['nombre'],
  };
  const notas = {
    PRODUCTOS: 'El codigo es la llave: si ya existe en el sistema se actualiza, si no se crea. El stock de esta hoja REEMPLAZA el stock actual (es tu conteo fisico).',
    CATEGORIAS: 'Las categorias que pongas aqui quedan disponibles al registrar productos.',
  };
  const wb = XLSX.utils.book_new();
  for (const hoja of ['VENTAS', 'COMPRAS', 'GASTOS', 'PRODUCTOS', 'CATEGORIAS']) {
    const ws = XLSX.utils.aoa_to_sheet([cabeceras[hoja], ...ejemplos[hoja], [], [notas[hoja] || '']]);
    XLSX.utils.book_append_sheet(wb, ws, hoja);
  }
  XLSX.writeFile(wb, 'ontable-plantilla.xlsx');
}

/* Normaliza filas de una hoja a registros del sistema. */
function filasAObjetos(ws) {
  return XLSX.utils.sheet_to_json(ws, { defval: '', raw: true });
}

function aComprobante(fila, esVenta) {
  const fecha = String(fila.fecha || '').slice(0, 10);
  const tipoDoc = String(fila.tipoDoc || '03').trim();
  const tipoOp = String(fila.tipoOperacion || 'gravada').trim().toLowerCase();
  const monto = parseFloat(fila.monto) || 0;
  const importe = calcularImporte(tipoOp, monto, true);
  return {
    fecha,
    tipoDoc,
    serie: String(fila.serie || '').trim().toUpperCase(),
    numero: parseInt(fila.numero, 10) || 0,
    docTipo: String(fila.docTipo || '0').trim(),
    docNum: String(fila.docNum || '-').trim() || '-',
    [esVenta ? 'cliente' : 'proveedor']: String(fila.cliente || fila.proveedor || '').trim(),
    gravadas: importe.gravadas,
    exoneradas: importe.exoneradas,
    inafectas: importe.inafectas,
    igv: importe.igv,
    total: importe.total,
    origen: 'excel',
  };
}

function aGasto(fila) {
  const monto = parseFloat(fila.monto) || 0;
  // los gastos de plantilla se asumen sin documento: no dan credito fiscal
  return {
    fecha: String(fila.fecha || '').slice(0, 10),
    categoria: String(fila.categoria || 'General').trim(),
    descripcion: String(fila.descripcion || '').trim(),
    proveedor: String(fila.proveedor || '').trim(),
    docTipo: '0',
    docNum: '-',
    tipoOperacion: 'inafecta',
    gravadas: 0, exoneradas: 0, inafectas: monto, igv: 0, total: monto,
    origen: 'excel',
  };
}

function aProducto(fila) {
  return {
    codigo: String(fila.codigo || '').trim(),
    nombre: String(fila.nombre || '').trim(),
    categoria: String(fila.categoria || '').trim(),
    precioCompra: parseFloat(fila.precioCompra) || 0,
    precioVenta: parseFloat(fila.precioVenta) || 0,
    stock: fila.stock === '' || fila.stock === undefined || fila.stock === null ? '' : parseInt(fila.stock, 10) || 0,
    stockMinimo: parseInt(fila.stockMinimo, 10) || 0,
  };
}

/* Lee un archivo xlsx/csv y devuelve { ventas, compras, gastos, productos, categorias }.
   Las hojas que falten se ignoran. */
export async function importarExcel(archivo) {
  const buffer = await archivo.arrayBuffer();
  const wb = XLSX.read(buffer);
  const resultado = { ventas: [], compras: [], gastos: [], productos: [], categorias: [] };
  if (wb.Sheets['VENTAS']) resultado.ventas = filasAObjetos(wb.Sheets['VENTAS']).map((f) => aComprobante(f, true));
  if (wb.Sheets['COMPRAS']) resultado.compras = filasAObjetos(wb.Sheets['COMPRAS']).map((f) => aComprobante(f, false));
  if (wb.Sheets['GASTOS']) resultado.gastos = filasAObjetos(wb.Sheets['GASTOS']).map(aGasto);
  if (wb.Sheets['PRODUCTOS']) {
    resultado.productos = filasAObjetos(wb.Sheets['PRODUCTOS']).map(aProducto).filter((p) => p.codigo);
  }
  if (wb.Sheets['CATEGORIAS']) {
    resultado.categorias = filasAObjetos(wb.Sheets['CATEGORIAS'])
      .map((f) => String(f.nombre || '').trim()).filter(Boolean);
  }
  const total = resultado.ventas.length + resultado.compras.length + resultado.gastos.length
    + resultado.productos.length + resultado.categorias.length;
  if (total === 0) {
    throw new Error('No se encontraron filas en las hojas VENTAS, COMPRAS, GASTOS, PRODUCTOS o CATEGORIAS.');
  }
  return resultado;
}

/* Exporta el periodo completo a un xlsx con hoja por libro + resumen. */
export function exportarExcel(datos, resumen, empresa, periodoEtiqueta) {
  const wb = XLSX.utils.book_new();

  const hojaVentas = XLSX.utils.json_to_sheet((datos.ventas || []).map((v) => ({
    Fecha: v.fecha, Comprobante: TIPO_DOC_CPE[v.tipoDoc] || v.tipoDoc, Serie: v.serie, Numero: v.numero,
    Cliente: v.cliente || '', Base: v.gravadas, IGV: v.igv, Exoneradas: v.exoneradas,
    Inafectas: v.inafectas, Total: v.total, Estado: v.estado === '9' ? 'ANULADO' : 'ACTIVO',
  })));
  XLSX.utils.book_append_sheet(wb, hojaVentas, 'VENTAS');

  const hojaCompras = XLSX.utils.json_to_sheet((datos.compras || []).map((c) => ({
    Fecha: c.fecha, Comprobante: TIPO_DOC_CPE[c.tipoDoc] || c.tipoDoc, Serie: c.serie, Numero: c.numero,
    Proveedor: c.proveedor || '', Base: c.gravadas, IGV: c.igv, Exoneradas: c.exoneradas,
    Inafectas: c.inafectas, Total: c.total, Estado: c.estado === '9' ? 'ANULADO' : 'ACTIVO',
  })));
  XLSX.utils.book_append_sheet(wb, hojaCompras, 'COMPRAS');

  const hojaGastos = XLSX.utils.json_to_sheet((datos.gastos || []).map((g) => ({
    Fecha: g.fecha, Categoria: g.categoria, Descripcion: g.descripcion,
    Proveedor: g.proveedor || '', Total: g.total, Estado: g.estado === '9' ? 'ANULADO' : 'ACTIVO',
  })));
  XLSX.utils.book_append_sheet(wb, hojaGastos, 'GASTOS');

  if (datos.productos && datos.productos.length > 0) {
    const hojaProductos = XLSX.utils.json_to_sheet(datos.productos.map((p) => ({
      Codigo: p.codigo, Nombre: p.nombre, Categoria: p.categoria || '',
      'Precio compra': p.precioCompra, 'Precio venta': p.precioVenta,
      Stock: p.stock, 'Stock minimo': p.stockMinimo || 0,
    })));
    XLSX.utils.book_append_sheet(wb, hojaProductos, 'PRODUCTOS');
  }

  const hojaResumen = XLSX.utils.aoa_to_sheet([
    ['OnTable - ' + empresa.razonSocial, 'RUC ' + empresa.ruc, periodoEtiqueta],
    [],
    ['Concepto', 'Monto (S/)'],
    ['Ventas netas', resumen.ingresosNetos],
    ['IGV de ventas', resumen.igvVentas],
    ['Compras netas', resumen.compras.gravadas + resumen.compras.exoneradas + resumen.compras.inafectas],
    ['IGV de compras', resumen.igvCompras],
    ['Gastos del periodo', resumen.gastos.total],
    ['Ganancia estimada', resumen.ganancia],
    ['IGV por pagar', resumen.igvPorPagar],
    [resumen.rentaMensualEtiqueta, resumen.rentaMensual],
    ['Total a declarar', resumen.totalPagar],
    ['Vencimiento estimado', resumen.vencimiento],
  ]);
  XLSX.utils.book_append_sheet(wb, hojaResumen, 'RESUMEN 621');

  XLSX.writeFile(wb, `ontable-${resumen.periodo}.xlsx`);
}
