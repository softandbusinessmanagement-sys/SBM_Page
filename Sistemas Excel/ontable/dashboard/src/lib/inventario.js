/* ============================================================
   ONTABLE - Logica de inventario (funciones puras, sin DOM ni storage)
   Valorizacion, alertas de stock y fusion de bases de productos
   que vienen de Excel (migracion inicial de cada empresa).
   ============================================================ */
import { round2 } from './tax.js';

/* Valor del inventario al costo y a precio de venta. */
export function valorizarInventario(productos) {
  let alCosto = 0;
  let alVenta = 0;
  let unidades = 0;
  for (const p of productos || []) {
    const stock = p.stock || 0;
    unidades += stock;
    alCosto += stock * (p.precioCompra || 0);
    alVenta += stock * (p.precioVenta || 0);
  }
  return { unidades, alCosto: round2(alCosto), alVenta: round2(alVenta) };
}

/* Productos en o debajo de su stock minimo (los que piden reposicion). */
export function productosBajoMinimo(productos) {
  return (productos || []).filter((p) => (p.stock || 0) <= (p.stockMinimo || 0) && (p.stockMinimo || 0) > 0);
}

/* Busqueda por codigo o nombre, sin mayusculas ni espacios de mas. */
export function buscarProductos(productos, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return productos || [];
  return (productos || []).filter((p) =>
    String(p.codigo).toLowerCase().includes(q) || String(p.nombre).toLowerCase().includes(q),
  );
}

/* Fusiona una base externa (excel del cliente) con lo que ya hay:
   - si el codigo existe: actualiza nombre, categoria y precios, y SI la fila
     trae stock, reemplaza el stock (es el conteo fisico real del cliente);
   - si no existe: lo crea.
   Devuelve la lista fusionada y cuantos se crearon/actualizaron. */
export function fusionarProductos(existentes, nuevos) {
  const lista = (existentes || []).map((p) => ({ ...p }));
  let creados = 0;
  let actualizados = 0;
  for (const fila of nuevos || []) {
    const codigo = String(fila.codigo || '').trim();
    if (!codigo) continue;
    const idx = lista.findIndex((p) => String(p.codigo).toLowerCase() === codigo.toLowerCase());
    const limpio = {
      nombre: String(fila.nombre || '').trim(),
      categoria: String(fila.categoria || '').trim(),
      precioCompra: parseFloat(fila.precioCompra) || 0,
      precioVenta: parseFloat(fila.precioVenta) || 0,
    };
    // el minimo solo se toca si la fila lo trae: una lista simple de Excel
    // no debe borrar los minimos ya configurados en el sistema
    const traeMinimo = fila.stockMinimo !== '' && fila.stockMinimo !== undefined && fila.stockMinimo !== null;
    if (traeMinimo) limpio.stockMinimo = parseInt(fila.stockMinimo, 10) || 0;
    if (idx >= 0) {
      const traeStock = fila.stock !== '' && fila.stock !== undefined && fila.stock !== null;
      lista[idx] = {
        ...lista[idx],
        ...limpio,
        stock: traeStock ? parseInt(fila.stock, 10) || 0 : lista[idx].stock,
      };
      actualizados++;
    } else {
      lista.push({
        id: 'prd-' + Math.random().toString(36).slice(2, 10),
        codigo,
        ...limpio,
        stockMinimo: traeMinimo ? limpio.stockMinimo : 0,
        stock: parseInt(fila.stock, 10) || 0,
        creado: new Date().toISOString(),
      });
      creados++;
    }
  }
  return { productos: lista, creados, actualizados };
}
