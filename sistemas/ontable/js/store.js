/* ============================================================
   ONTABLE - Almacenamiento local
   - Empresas (espacios de trabajo): un contador puede atender
     varios clientes desde la misma app.
   - Ventas y compras por empresa, persistidas en localStorage.
   - Respaldo completo en JSON (exportar / importar).
   ============================================================ */

const STORE_KEYS = {
  empresas: 'ontable_empresas',
  activa: 'ontable_empresa_activa',
  datos: (id) => `ontable_datos_${id}`
};

function storeGetJSON(key, defecto) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : defecto;
  } catch (e) {
    console.error('Error leyendo ' + key, e);
    return defecto;
  }
}

function storeSetJSON(key, valor) {
  localStorage.setItem(key, JSON.stringify(valor));
}

/* ---- Empresas ---- */
function listarEmpresas() {
  return storeGetJSON(STORE_KEYS.empresas, []);
}

function guardarEmpresas(empresas) {
  storeSetJSON(STORE_KEYS.empresas, empresas);
}

function empresaActiva() {
  const empresas = listarEmpresas();
  const id = localStorage.getItem(STORE_KEYS.activa);
  return empresas.find(e => e.id === id) || empresas[0] || null;
}

function activarEmpresa(id) {
  localStorage.setItem(STORE_KEYS.activa, id);
}

function agregarEmpresa(datos) {
  const empresas = listarEmpresas();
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
    creada: new Date().toISOString()
  };
  empresas.push(empresa);
  guardarEmpresas(empresas);
  activarEmpresa(empresa.id);
  return empresa;
}

function actualizarEmpresa(id, cambios) {
  const empresas = listarEmpresas();
  const idx = empresas.findIndex(e => e.id === id);
  if (idx >= 0) {
    empresas[idx] = Object.assign({}, empresas[idx], cambios);
    guardarEmpresas(empresas);
    return empresas[idx];
  }
  return null;
}

function eliminarEmpresa(id) {
  const empresas = listarEmpresas().filter(e => e.id !== id);
  guardarEmpresas(empresas);
  localStorage.removeItem(STORE_KEYS.datos(id));
  if (localStorage.getItem(STORE_KEYS.activa) === id) {
    localStorage.removeItem(STORE_KEYS.activa);
  }
}

/* ---- Movimientos (ventas / compras) ---- */
function cargarDatos(empresaId) {
  return storeGetJSON(STORE_KEYS.datos(empresaId), { ventas: [], compras: [] });
}

function guardarDatos(empresaId, datos) {
  storeSetJSON(STORE_KEYS.datos(empresaId), datos);
}

function agregarComprobante(empresaId, tipo /* 'ventas' | 'compras' */, comprobante) {
  const datos = cargarDatos(empresaId);
  comprobante.id = 'cpe-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  comprobante.estado = '1';
  datos[tipo].push(comprobante);
  guardarDatos(empresaId, datos);
  return comprobante;
}

function anularComprobante(empresaId, tipo, id) {
  const datos = cargarDatos(empresaId);
  const c = datos[tipo].find(x => x.id === id);
  if (c) {
    c.estado = '9';
    guardarDatos(empresaId, datos);
  }
  return c;
}

function eliminarComprobante(empresaId, tipo, id) {
  const datos = cargarDatos(empresaId);
  datos[tipo] = datos[tipo].filter(x => x.id !== id);
  guardarDatos(empresaId, datos);
}

/* Siguiente correlativo segun tipo de comprobante y lo incrementa */
function siguienteCorrelativo(empresa, tipoDoc) {
  if (tipoDoc === '01') {
    const num = empresa.correlativoFactura || 1;
    actualizarEmpresa(empresa.id, { correlativoFactura: num + 1 });
    return { serie: empresa.serieFactura || 'F001', numero: num };
  }
  const num = empresa.correlativoBoleta || 1;
  actualizarEmpresa(empresa.id, { correlativoBoleta: num + 1 });
  return { serie: empresa.serieBoleta || 'B001', numero: num };
}

/* ---- Respaldo completo ---- */
function exportarRespaldo() {
  const empresas = listarEmpresas();
  const datos = {};
  for (const e of empresas) datos[e.id] = cargarDatos(e.id);
  return JSON.stringify({
    app: 'ontable', version: 1, exportado: new Date().toISOString(),
    empresas, datos
  }, null, 2);
}

function importarRespaldo(json) {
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
  guardarEmpresas(paquete.empresas);
  for (const [id, movimientos] of Object.entries(datos)) {
    storeSetJSON(STORE_KEYS.datos(id), movimientos);
  }
  if (paquete.empresas.length > 0) activarEmpresa(paquete.empresas[0].id);
  return paquete.empresas.length;
}
