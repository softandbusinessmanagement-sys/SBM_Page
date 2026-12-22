/* ============================================================
   ONTABLE - Capa de datos (patron adaptador)
   Hoy: LocalStorageAdapter (cero infraestructura).
   Manana: GoogleSheetsAdapter o RestAdapter sin tocar la UI.
   Un adaptador debe implementar:
     cargarEmpresas(), guardarEmpresas(list),
     cargarDatos(empresaId), guardarDatos(empresaId, datos),
     activa(), activar(id)
   ============================================================ */

const KEYS = {
  empresas: 'ontable_empresas',
  activa: 'ontable_empresa_activa',
  datos: (id) => `ontable_datos_${id}`,
};

export class LocalStorageAdapter {
  _get(key, defecto) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : defecto;
    } catch (e) {
      console.error('Error leyendo ' + key, e);
      return defecto;
    }
  }
  _set(key, valor) {
    localStorage.setItem(key, JSON.stringify(valor));
  }

  cargarEmpresas() {
    return this._get(KEYS.empresas, []);
  }
  guardarEmpresas(empresas) {
    this._set(KEYS.empresas, empresas);
  }
  cargarDatos(empresaId) {
    return this._get(KEYS.datos(empresaId), {
      ventas: [], compras: [], gastos: [], productos: [], categorias: [],
    });
  }
  guardarDatos(empresaId, datos) {
    this._set(KEYS.datos(empresaId), datos);
  }
  activa() {
    const id = localStorage.getItem(KEYS.activa);
    return id || null;
  }
  activar(id) {
    localStorage.setItem(KEYS.activa, id);
  }
}

/* Adaptador preparado para el esquema del proyecto original
   (Google Sheets + Apps Script): el Apps Script expone doGet/doPost
   y este adaptador habla con la URL de la Web App. Pendiente de
   conectar; la interfaz ya es compatible con el resto del sistema. */
export class GoogleSheetsAdapter {
  constructor(scriptUrl) {
    this.scriptUrl = scriptUrl;
  }
  async cargarEmpresas() {
    const r = await fetch(`${this.scriptUrl}?action=getEmpresas`);
    const d = await r.json();
    return d.status === 'success' ? d.data : [];
  }
  /* ... resto de metodos segun el esquema sg.js del proyecto original ... */
}

/* ---- Instancia unica + operaciones de alto nivel ---- */

export const storage = new LocalStorageAdapter();

export function empresaActiva(adapter = storage) {
  const empresas = adapter.cargarEmpresas();
  const id = adapter.activa();
  return empresas.find((e) => e.id === id) || empresas[0] || null;
}

export function agregarEmpresa(adapter, datos) {
  const empresas = adapter.cargarEmpresas();
  const empresa = {
    id: 'emp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    razonSocial: datos.razonSocial,
    ruc: String(datos.ruc || '').trim(),
    regimen: datos.regimen || 'RER',
    direccion: datos.direccion || '',
    serieBoleta: datos.serieBoleta || 'B001',
    serieFactura: datos.serieFactura || 'F001',
    correlativoBoleta: parseInt(datos.correlativoBoleta || 1, 10),
    correlativoFactura: parseInt(datos.correlativoFactura || 1, 10),
    saldoAFavorIGV: 0,
    creada: new Date().toISOString(),
  };
  empresas.push(empresa);
  adapter.guardarEmpresas(empresas);
  adapter.activar(empresa.id);
  return empresa;
}

export function actualizarEmpresa(adapter, id, cambios) {
  const empresas = adapter.cargarEmpresas();
  const idx = empresas.findIndex((e) => e.id === id);
  if (idx < 0) return null;
  empresas[idx] = { ...empresas[idx], ...cambios };
  adapter.guardarEmpresas(empresas);
  return empresas[idx];
}

export function agregarComprobante(adapter, empresaId, tipo, comprobante) {
  const datos = adapter.cargarDatos(empresaId);
  if (!datos[tipo]) datos[tipo] = [];
  comprobante.id = 'cpe-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  comprobante.estado = '1';
  datos[tipo].push(comprobante);
  adapter.guardarDatos(empresaId, datos);
  return comprobante;
}

export function anularComprobante(adapter, empresaId, tipo, id) {
  const datos = adapter.cargarDatos(empresaId);
  const c = (datos[tipo] || []).find((x) => x.id === id);
  if (c && c.estado !== '9') {
    c.estado = '9';
    adapter.guardarDatos(empresaId, datos);
    // revertir el efecto en stock del comprobante anulado (despues de guardar:
    // ajustarStock recarga los datos y evita pisar el cambio de estado).
    // No es estricto: la anulacion debe completarse aunque el stock quede negativo.
    if (c.productoId && c.cantidad) {
      const delta = tipo === 'ventas' ? c.cantidad : -c.cantidad; // devolver lo vendido, quitar lo comprado
      ajustarStock(adapter, empresaId, c.productoId, delta, false);
    }
  }
  return c;
}

/* ---- Inventario: categorias, productos y stock ---- */

export function agregarCategoria(adapter, empresaId, nombre) {
  const limpio = String(nombre || '').trim();
  if (!limpio) throw new Error('El nombre de la categoria no puede estar vacio.');
  const datos = adapter.cargarDatos(empresaId);
  if (!datos.categorias) datos.categorias = [];
  const existe = datos.categorias.some((c) => c.nombre.toLowerCase() === limpio.toLowerCase());
  if (existe) throw new Error(`La categoria "${limpio}" ya existe.`);
  const categoria = { id: 'cat-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nombre: limpio };
  datos.categorias.push(categoria);
  adapter.guardarDatos(empresaId, datos);
  return categoria;
}

export function eliminarCategoria(adapter, empresaId, id) {
  const datos = adapter.cargarDatos(empresaId);
  const cat = (datos.categorias || []).find((c) => c.id === id);
  datos.categorias = (datos.categorias || []).filter((c) => c.id !== id);
  adapter.guardarDatos(empresaId, datos);
  return cat;
}

export function agregarProducto(adapter, empresaId, datosProd) {
  const codigo = String(datosProd.codigo || '').trim();
  if (!codigo) throw new Error('El producto necesita un codigo unico.');
  const datos = adapter.cargarDatos(empresaId);
  if (!datos.productos) datos.productos = [];
  if (datos.productos.some((p) => p.codigo.toLowerCase() === codigo.toLowerCase())) {
    throw new Error(`Ya existe un producto con el codigo "${codigo}".`);
  }
  const producto = {
    id: 'prd-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    codigo,
    nombre: String(datosProd.nombre || '').trim(),
    categoria: String(datosProd.categoria || '').trim(),
    precioCompra: parseFloat(datosProd.precioCompra) || 0,
    precioVenta: parseFloat(datosProd.precioVenta) || 0,
    stock: parseInt(datosProd.stock, 10) || 0,
    stockMinimo: parseInt(datosProd.stockMinimo, 10) || 0,
    creado: new Date().toISOString(),
  };
  if (!producto.nombre) throw new Error('El producto necesita un nombre.');
  datos.productos.push(producto);
  adapter.guardarDatos(empresaId, datos);
  return producto;
}

export function actualizarProducto(adapter, empresaId, id, cambios) {
  const datos = adapter.cargarDatos(empresaId);
  const p = (datos.productos || []).find((x) => x.id === id);
  if (!p) return null;
  if (cambios.codigo) {
    const dup = datos.productos.some((x) => x.id !== id && String(x.codigo).toLowerCase() === String(cambios.codigo).toLowerCase());
    if (dup) throw new Error(`Ya existe otro producto con el codigo "${cambios.codigo}".`);
  }
  Object.assign(p, cambios);
  adapter.guardarDatos(empresaId, datos);
  return p;
}

export function eliminarProducto(adapter, empresaId, id) {
  const datos = adapter.cargarDatos(empresaId);
  const p = (datos.productos || []).find((x) => x.id === id);
  datos.productos = (datos.productos || []).filter((x) => x.id !== id);
  adapter.guardarDatos(empresaId, datos);
  return p;
}

/* Mueve el stock de un producto. delta positivo entra, negativo sale.
   Con estricto=true lanza error si el stock quedaria en negativo;
   sin el (reversiones por anulacion) se ajusta tal cual. */
export function ajustarStock(adapter, empresaId, productoId, delta, estricto = false) {
  const datos = adapter.cargarDatos(empresaId);
  const p = (datos.productos || []).find((x) => x.id === productoId);
  if (!p) return null;
  const nuevo = (p.stock || 0) + delta;
  if (estricto && nuevo < 0) {
    throw new Error(`Stock insuficiente de "${p.nombre}": quedan ${p.stock} unidad(es).`);
  }
  p.stock = nuevo;
  adapter.guardarDatos(empresaId, datos);
  return p;
}

export function siguienteCorrelativo(adapter, empresa, tipoDoc) {
  if (tipoDoc === '01') {
    const num = empresa.correlativoFactura || 1;
    actualizarEmpresa(adapter, empresa.id, { correlativoFactura: num + 1 });
    return { serie: empresa.serieFactura || 'F001', numero: num };
  }
  const num = empresa.correlativoBoleta || 1;
  actualizarEmpresa(adapter, empresa.id, { correlativoBoleta: num + 1 });
  return { serie: empresa.serieBoleta || 'B001', numero: num };
}

export function exportarRespaldo(adapter) {
  const empresas = adapter.cargarEmpresas();
  const datos = {};
  for (const e of empresas) datos[e.id] = adapter.cargarDatos(e.id);
  return JSON.stringify({ app: 'ontable', version: 1, exportado: new Date().toISOString(), empresas, datos }, null, 2);
}

export function importarRespaldo(adapter, json) {
  const paquete = JSON.parse(json);
  if (!paquete || paquete.app !== 'ontable' || !Array.isArray(paquete.empresas)) {
    throw new Error('El archivo no es un respaldo valido de OnTable.');
  }
  const ids = new Set();
  for (const empresa of paquete.empresas) {
    if (!empresa || typeof empresa !== 'object' || typeof empresa.id !== 'string' || !empresa.id ||
        typeof empresa.razonSocial !== 'string') {
      throw new Error('El respaldo contiene una empresa con datos incompletos.');
    }
    ids.add(empresa.id);
  }
  const datos = paquete.datos && typeof paquete.datos === 'object' && !Array.isArray(paquete.datos)
    ? paquete.datos : {};
  for (const [id, movimientos] of Object.entries(datos)) {
    if (!ids.has(id) || !movimientos || typeof movimientos !== 'object' || Array.isArray(movimientos)) {
      throw new Error('El respaldo contiene movimientos que no corresponden a ninguna empresa.');
    }
    for (const clave of ['ventas', 'compras', 'gastos', 'productos', 'categorias']) {
      if (movimientos[clave] !== undefined && !Array.isArray(movimientos[clave])) {
        throw new Error(`El respaldo tiene la seccion "${clave}" dañada.`);
      }
    }
  }
  adapter.guardarEmpresas(paquete.empresas);
  for (const [id, movimientos] of Object.entries(datos)) {
    adapter.guardarDatos(id, movimientos);
  }
  if (paquete.empresas.length > 0) adapter.activar(paquete.empresas[0].id);
  return paquete.empresas.length;
}
