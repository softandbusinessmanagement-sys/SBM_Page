/* Atajos usados por los componentes, sobre la capa de datos. */
export { storage, empresaActiva, agregarEmpresa, actualizarEmpresa, agregarComprobante,
  anularComprobante, siguienteCorrelativo, exportarRespaldo, importarRespaldo,
  agregarCategoria, eliminarCategoria, agregarProducto, actualizarProducto,
  eliminarProducto, ajustarStock } from './lib/store.js';

export function cargarDatosSeguro(adapter, empresaId) {
  const datos = adapter.cargarDatos(empresaId);
  return {
    ventas: datos.ventas || [], compras: datos.compras || [], gastos: datos.gastos || [],
    productos: datos.productos || [], categorias: datos.categorias || [],
  };
}

export function descargarArchivo(nombre, contenido, mime) {
  const blob = new Blob([contenido], { type: mime || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}
