/* ============================================================
   PANEL SBM · NÚCLEO (SBM TECH)
   El mismo código corre en Google Sheets y sin internet.
   1) Esquema  2) Utilidades  3) Reglas  4) Acciones  5) Reportes
   ============================================================ */
var VERSION = '1.0';

/* 1) ESQUEMA. Única fuente de verdad: crea las hojas, el Excel y el SQL.
   nombre:tipo   * obligatorio
   tipos: id, ref(Tabla), texto, entero, cantidad, dinero, porcentaje,
          fecha AAAA-MM-DD, hora HH:MM, marca (fecha y hora), si (SI|NO), lista(A|B) */
var TABLAS = {
  Config:      'clave:id*, valor:texto',
  Usuarios:    'id:id*, nombre:texto*, rol:lista(DUENO|CAJERO|TRABAJADOR)*, comision:porcentaje, pin:texto, activo:si*',
  Categorias:  'id:id*, nombre:texto*, activo:si*',
  Productos:   'id:id*, tipo:lista(PRODUCTO|SERVICIO)*, sku:texto, nombre:texto*, categoria_id:ref(Categorias), unidad:texto, talla:texto, color:texto, costo:dinero, precio:dinero*, stock:cantidad, stock_min:cantidad, duracion_min:entero, activo:si*',
  Clientes:    'id:id*, nombre:texto*, doc_tipo:lista(DNI|RUC|CE), doc_numero:texto, telefono:texto, correo:texto, acepta_datos:si, nota:texto, creado:fecha, activo:si*',
  Mascotas:    'id:id*, cliente_id:ref(Clientes)*, nombre:texto*, especie:texto, raza:texto, sexo:texto, nacimiento:fecha, alergias:texto, activo:si*',
  Proveedores: 'id:id*, nombre:texto*, ruc:texto, telefono:texto, activo:si*',
  Caja:        'id:id*, fecha:fecha*, abierta_en:marca*, abierta_por:ref(Usuarios), inicial:dinero*, cerrada_en:marca, cerrada_por:ref(Usuarios), esperado:dinero, contado:dinero, diferencia:dinero, pos_panel:dinero, pos_equipo:dinero, pos_diferencia:dinero, estado:lista(ABIERTA|CERRADA)*',
  Citas:       'id:id*, fecha:fecha*, hora:hora*, cliente_id:ref(Clientes), mascota_id:ref(Mascotas), servicio_id:ref(Productos), usuario_id:ref(Usuarios), estado:lista(PENDIENTE|CONFIRMADA|ATENDIDA|NO VINO|CANCELADA)*, nota:texto',
  Compras:     'id:id*, fecha:fecha*, caja_id:ref(Caja), proveedor_id:ref(Proveedores), comp_tipo:lista(NINGUNO|BOLETA|FACTURA)*, comp_serie:texto, comp_numero:texto, base:dinero, igv:dinero, total:dinero*, metodo:texto, usuario_id:ref(Usuarios), estado:lista(OK|ANULADA)*',
  Movimientos: 'id:id*, fecha:fecha*, producto_id:ref(Productos)*, tipo:lista(INICIAL|COMPRA|AJUSTE|MERMA|CONSUMO|DEVOLUCION)*, cantidad:cantidad*, costo:dinero, compra_id:ref(Compras), usuario_id:ref(Usuarios), nota:texto',
  Gastos:      'id:id*, fecha:fecha*, caja_id:ref(Caja), concepto:texto*, categoria:texto, comp_tipo:lista(NINGUNO|BOLETA|FACTURA|RECIBO)*, comp_serie:texto, comp_numero:texto, base:dinero, igv:dinero, total:dinero*, metodo:texto, usuario_id:ref(Usuarios), estado:lista(OK|ANULADA)*',
  Ventas:      'id:id*, fecha:fecha*, hora:hora*, caja_id:ref(Caja), cliente_id:ref(Clientes), usuario_id:ref(Usuarios)*, subtotal:dinero*, descuento:dinero, base:dinero*, igv:dinero*, total:dinero*, saldo:dinero, comp_tipo:lista(NINGUNO|BOLETA|FACTURA|TICKET POS)*, comp_serie:texto, comp_numero:texto, estado:lista(OK|ANULADA)*, anulada_por:ref(Usuarios), anulada_en:marca, motivo:texto, token:texto',
  Detalle:     'id:id*, venta_id:ref(Ventas)*, producto_id:ref(Productos)*, usuario_id:ref(Usuarios), cantidad:cantidad*, precio:dinero*, descuento:dinero, total:dinero*, costo:dinero',
  Pagos:       'id:id*, venta_id:ref(Ventas)*, fecha:fecha*, metodo:texto*, monto:dinero*, operacion:texto, caja_id:ref(Caja), usuario_id:ref(Usuarios), estado:lista(OK|ANULADA)*',
  Atenciones:  'id:id*, fecha:fecha*, mascota_id:ref(Mascotas)*, usuario_id:ref(Usuarios), motivo:texto*, peso_kg:cantidad, diagnostico:texto, tratamiento:texto, vacuna:texto, proxima:fecha, venta_id:ref(Ventas)',
  Resumen:     'mes:id*, ventas:entero, total:dinero, base:dinero, igv:dinero, costo:dinero, gastos:dinero, ganancia:dinero, actualizado:marca',
  Auditoria:   'id:id*, cuando:marca*, usuario_id:ref(Usuarios), accion:texto*, tabla:texto, registro_id:texto, detalle:texto'
};
var POR_MES = ['Ventas', 'Detalle', 'Pagos'];                 // una hoja nueva cada mes
var PREFIJO = { Usuarios:'U', Categorias:'CAT', Productos:'P', Clientes:'C', Mascotas:'M', Proveedores:'PRV', Caja:'CJ', Citas:'CIT',
  Compras:'CO', Movimientos:'MOV', Gastos:'G', Ventas:'V', Detalle:'D', Pagos:'PG', Atenciones:'ATE', Auditoria:'A' };
var CONFIG_INICIAL = { negocio:'Mi negocio', rubro:'bodega', ruc:'', direccion:'', whatsapp:'', color:'#1F6BFF', regimen:'RMT', igv_regla:'GENERAL',
  pin_activo:'NO', vender_sin_stock:'NO', precio_editable:'NO', metodos:'Efectivo,Yape,Plin,Tarjeta,Transferencia', ejemplo:'NO', version:VERSION };

var _campos = {};
function campos(tabla) {
  if (_campos[tabla]) return _campos[tabla];
  if (!TABLAS[tabla]) throw new Error('No existe la tabla ' + tabla);
  return _campos[tabla] = TABLAS[tabla].split(/,\s*/).map(function (t) {
    var m = t.match(/^(\w+):(\w+)(?:\(([^)]*)\))?(\*)?$/);
    return { nombre:m[1], tipo:m[2], arg:m[3] || '', req:!!m[4], opciones:m[2] === 'lista' ? m[3].split('|') : null };
  });
}
function clavePrimaria(tabla) { return campos(tabla)[0].nombre; }

/* 2) UTILIDADES */
function falla(texto) { var e = new Error(texto); e.esperado = true; throw e; }
function r2(n) { return Math.round((Number(n) + Number.EPSILON) * 100) / 100; }
function suma(lista, campo) { return r2(lista.reduce(function (a, x) { return a + (Number(x[campo]) || 0); }, 0)); }
function indice(lista, campo) { var o = {}; lista.forEach(function (x) { o[x[campo || 'id']] = x; }); return o; }
function cero(n, l) { n = String(n); while (n.length < l) n = '0' + n; return n; }
function limpio(v) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').replace(/^[=\s]+/, '').trim().slice(0, 500); }
function mesDe(fecha) { return String(fecha).slice(0, 7); }
function hojaDe(tabla, fecha) { return POR_MES.indexOf(tabla) < 0 ? tabla : tabla + '_' + mesDe(fecha); }
function tablaDe(hoja) { var m = hoja.match(/^(\w+)_(\d{4}-\d{2})$/); return m && POR_MES.indexOf(m[1]) >= 0 ? m[1] : (TABLAS[hoja] ? hoja : null); }
function fechaDeId(id) { var m = String(id).match(/^\w+-(\d{4})(\d{2})-/); if (!m) falla('Código de venta no válido.'); return m[1] + '-' + m[2] + '-01'; }
function sumarDias(fecha, n) { var p = fecha.split('-'), d = new Date(Date.UTC(+p[0], p[1] - 1, +p[2] + n)); return d.toISOString().slice(0, 10); }
function esFecha(t) { return /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(t) && sumarDias(t, 0) === t; }

/* Tasa total (IGV + promoción municipal) según la regla del negocio y el año de la venta.
   RESTAURANTE: micro y pequeña empresa de restaurantes y hoteles (Ley 31556, 32219 y 32387). La confirma la contadora. */
function tasaIgv(regla, fecha) {
  if (regla === 'SIN IGV') return 0;
  if (regla === 'RESTAURANTE') { var a = +String(fecha).slice(0, 4); return a <= 2025 ? 10 : a === 2026 ? 10.5 : a === 2027 ? 15 : 18; }
  return 18;
}
function partirIgv(total, tasa) { var base = r2(total / (1 + tasa / 100)); return { base:base, igv:r2(total - base) }; }

/* SHA-256 propio: igual en Sheets y en el navegador. */
function sha256(txt) {
  var s = unescape(encodeURIComponent(txt)), i, j, H = [], K = [], n = 2, es = {}, c = 0;
  while (c < 64) { if (!es[n]) { for (i = n * n; i < 312; i += n) es[i] = 1; if (c < 8) H[c] = (Math.pow(n, .5) * 4294967296) | 0; K[c++] = (Math.pow(n, 1 / 3) * 4294967296) | 0; } n++; }
  var L = s.length * 8, w = []; s += '\x80'; while (s.length % 64 - 56) s += '\x00';
  for (i = 0; i < s.length; i++) w[i >> 2] |= s.charCodeAt(i) << ((3 - i) % 4) * 8;
  w.push((L / 4294967296) | 0, L | 0);
  function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
  for (j = 0; j < w.length;) {
    var b = w.slice(j, j += 16), h = H.slice(0);
    for (i = 0; i < 64; i++) {
      var x = b[i - 15], y = b[i - 2];
      if (i >= 16) b[i] = (b[i - 16] + (rr(x, 7) ^ rr(x, 18) ^ (x >>> 3)) + b[i - 7] + (rr(y, 17) ^ rr(y, 19) ^ (y >>> 10))) | 0;
      var t1 = h[7] + (rr(h[4], 6) ^ rr(h[4], 11) ^ rr(h[4], 25)) + ((h[4] & h[5]) ^ (~h[4] & h[6])) + K[i] + b[i];
      var t2 = (rr(h[0], 2) ^ rr(h[0], 13) ^ rr(h[0], 22)) + ((h[0] & h[1]) ^ (h[0] & h[2]) ^ (h[1] & h[2]));
      h = [(t1 + t2) | 0, h[0], h[1], h[2], (h[3] + t1) | 0, h[4], h[5], h[6]];
    }
    for (i = 0; i < 8; i++) H[i] = (H[i] + h[i]) | 0;
  }
  return H.map(function (v) { return cero((v >>> 0).toString(16), 8); }).join('');
}
function crearPin(pin, sal) { if (!/^\d{4,6}$/.test(pin)) falla('El PIN debe tener de 4 a 6 números.'); return sal + ':' + sha256(sal + '|' + pin); }
function pinCorrecto(pin, guardado) { var p = String(guardado || '').split(':'); return p.length === 2 && sha256(p[0] + '|' + pin) === p[1]; }

/* Valida un registro contra el esquema y devuelve sus valores limpios. */
function validar(tabla, reg) {
  var sale = {};
  campos(tabla).forEach(function (c) {
    var v = reg[c.nombre];
    if (v === undefined || v === null || v === '') { if (c.req) falla('Falta "' + c.nombre.replace(/_/g, ' ') + '".'); sale[c.nombre] = ''; return; }
    if (/^(entero|cantidad|dinero|porcentaje)$/.test(c.tipo)) {
      v = Number(v); if (!isFinite(v)) falla('"' + c.nombre + '" debe ser un número.');
      v = c.tipo === 'entero' ? Math.round(v) : c.tipo === 'cantidad' ? Math.round(v * 1000) / 1000 : r2(v);
    } else {
      v = limpio(v);
      if (c.tipo === 'fecha' && !esFecha(v)) falla('Fecha no válida en "' + c.nombre + '".');
      if (c.tipo === 'hora' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) falla('Hora no válida.');
      if (c.tipo === 'si') v = v === 'SI' ? 'SI' : 'NO';
      if (c.opciones && c.opciones.indexOf(v) < 0) falla('"' + v + '" no es una opción de "' + c.nombre + '".');
    }
    sale[c.nombre] = v;
  });
  return sale;
}

/* Libro en memoria: lo usan la versión sin internet y los datos de ejemplo. */
function repoMemoria(libro) {
  libro = libro || {}; var sucias = {};
  return {
    libro:libro, sucias:sucias,
    existe:function (h) { return !!libro[h]; },
    crear:function (h) { libro[h] = []; sucias[h] = 1; },
    hojas:function () { return Object.keys(libro); },
    leer:function (h) { return libro[h] || []; },
    agregar:function (h, regs) { Array.prototype.push.apply(libro[h], regs); sucias[h] = 1; },
    cambiar:function (h, id, cambios) {
      var k = clavePrimaria(tablaDe(h)), r = libro[h].filter(function (x) { return x[k] === id; })[0];
      if (!r) falla('No se encontró ' + id + '.'); Object.keys(cambios).forEach(function (c) { r[c] = cambios[c]; }); sucias[h] = 1; return r;
    }
  };
}

/* 3) REGLAS */
var PERMISOS = {                                               // D dueño, C cajero, T trabajador
  'todo':'DCT', 'mes':'DC', 'venta.crear':'DC', 'venta.pagar':'DC', 'venta.comprobante':'DC', 'venta.anular':'D', 'caja.abrir':'DC', 'caja.cerrar':'DC',
  'gasto.crear':'DC', 'gasto.anular':'D', 'compra.crear':'DC', 'stock.mover':'D', 'config.guardar':'D', 'anio':'D', 'respaldo':'D', 'revisar':'D', 'productos.pegar':'D',
  'guardar.Clientes':'DC', 'guardar.Mascotas':'DCT', 'guardar.Citas':'DCT', 'guardar.Atenciones':'DT', 'guardar.Proveedores':'DC',
  'guardar.Productos':'D', 'guardar.Categorias':'D', 'guardar.Usuarios':'D'
};
var LETRA = { DUENO:'D', CAJERO:'C', TRABAJADOR:'T' };

function asegurar(repo, tabla, fecha) { var h = hojaDe(tabla, fecha); if (!repo.existe(h)) repo.crear(h, tabla); return h; }
function siguiente(repo, tabla, fecha, cuantos) {
  var h = asegurar(repo, tabla, fecha), max = 0, k = clavePrimaria(tabla);
  repo.leer(h).forEach(function (x) { var n = +String(x[k]).split('-').pop(); if (n > max) max = n; });
  var pre = PREFIJO[tabla] + '-' + (POR_MES.indexOf(tabla) >= 0 ? mesDe(fecha).replace('-', '') + '-' : ''), ids = [];
  for (var i = 1; i <= (cuantos || 1); i++) ids.push(pre + cero(max + i, POR_MES.indexOf(tabla) >= 0 ? 5 : 4));
  return cuantos ? ids : ids[0];
}
function leerConfig(repo) { var c = {}; Object.keys(CONFIG_INICIAL).forEach(function (k) { c[k] = CONFIG_INICIAL[k]; }); repo.leer('Config').forEach(function (x) { c[x.clave] = String(x.valor); }); return c; }
function cajaAbierta(repo) { return repo.leer('Caja').filter(function (x) { return x.estado === 'ABIERTA'; })[0] || null; }
function buscar(repo, tabla, id, fecha) { return repo.leer(hojaDe(tabla, fecha)).filter(function (x) { return x[clavePrimaria(tabla)] === id; })[0] || null; }
function anotar(ctx, accion, tabla, id, detalle) {
  var h = asegurar(ctx.repo, 'Auditoria'), n = ctx.repo.leer(h).length + 1;
  ctx.repo.agregar(h, [validar('Auditoria', { id:'A-' + ctx.ahora.marca.replace(/\D/g, '') + '-' + n, cuando:ctx.ahora.marca, usuario_id:ctx.usuario.id, accion:accion, tabla:tabla, registro_id:id, detalle:detalle })]);
}
function instalarLibro(repo, cfg, ahora) {
  Object.keys(TABLAS).forEach(function (t) { if (POR_MES.indexOf(t) < 0) asegurar(repo, t); });
  POR_MES.forEach(function (t) { asegurar(repo, t, ahora.fecha); });
  var ya = indice(repo.leer('Config'), 'clave'), nuevas = [];
  Object.keys(CONFIG_INICIAL).forEach(function (k) { if (!ya[k]) nuevas.push({ clave:k, valor:String(cfg && cfg[k] != null ? cfg[k] : CONFIG_INICIAL[k]) }); });
  if (nuevas.length) repo.agregar('Config', nuevas);
  if (!repo.leer('Usuarios').length) repo.agregar('Usuarios', [validar('Usuarios', { id:'U-0001', nombre:'Dueño', rol:'DUENO', comision:0, activo:'SI' })]);
}
function mesesDe(repo) { return repo.hojas().map(function (h) { var m = h.match(/^Ventas_(\d{4}-\d{2})$/); return m ? m[1] : ''; }).filter(String).sort(); }
function datosMes(repo, mes) {
  var o = {}; POR_MES.forEach(function (t) { o[t] = repo.leer(t + '_' + mes).slice(); });
  ['Gastos', 'Compras', 'Movimientos'].forEach(function (t) { o[t] = repo.leer(t).filter(function (x) { return mesDe(x.fecha) === mes; }); });
  return o;
}

/* 4) ACCIONES. Cada una devuelve { poner:{Tabla:[registros]} } para refrescar la pantalla sin volver a leer todo. */
var ACCIONES = {
  'todo':function (c) {
    var r = c.repo, d = {}, dueno = c.usuario.rol === 'DUENO', mes = mesDe(c.ahora.fecha), ant = mesDe(sumarDias(mes + '-01', -1));
    ['Categorias', 'Productos', 'Clientes', 'Mascotas', 'Proveedores', 'Atenciones'].forEach(function (t) { d[t] = r.leer(t).slice(); });
    d.Usuarios = r.leer('Usuarios').map(function (u) { return { id:u.id, nombre:u.nombre, rol:u.rol, comision:u.comision, activo:u.activo, pin:u.pin ? 'SI' : '' }; });
    d.Citas = r.leer('Citas').filter(function (x) { return x.fecha >= sumarDias(c.ahora.fecha, -30); });
    d.Caja = r.leer('Caja').slice(-40);
    if (!dueno) d.Productos = d.Productos.map(function (p) { var q = {}; for (var k in p) if (k !== 'costo') q[k] = p[k]; return q; });
    d.config = c.cfg; d.meses = mesesDe(r); d.hoy = c.ahora.fecha; d.yo = { id:c.usuario.id, nombre:c.usuario.nombre, rol:c.usuario.rol };
    d.M = {}; if (c.usuario.rol !== 'TRABAJADOR') { d.M[mes] = datosMes(r, mes); if (r.existe('Ventas_' + ant)) d.M[ant] = datosMes(r, ant); }
    return d;
  },
  'mes':function (c, d) { if (!/^\d{4}-\d{2}$/.test(d.mes)) falla('Mes no válido.'); return datosMes(c.repo, d.mes); },

  'venta.crear':function (c, d) {
    var r = c.repo, f = c.ahora.fecha, hV = asegurar(r, 'Ventas', f), hD = asegurar(r, 'Detalle', f), hP = asegurar(r, 'Pagos', f);
    if (!d.token) falla('Falta el código de la operación.');
    var rep = r.leer(hV).filter(function (x) { return x.token === d.token; })[0];
    if (rep) return { repetida:true, venta_id:rep.id, poner:{ Ventas:[rep] } };          // doble clic o reenvío: no se duplica
    var caja = cajaAbierta(r); if (!caja) falla('Primero abre la caja.');
    if (!d.items || !d.items.length) falla('Agrega al menos un producto.');
    var prods = indice(r.leer('Productos')), usado = {}, libre = c.usuario.rol === 'DUENO' || c.cfg.precio_editable === 'SI';
    var lineas = d.items.map(function (it) {
      var p = prods[it.producto_id]; if (!p || p.activo !== 'SI') falla('Un producto ya no está disponible.');
      var cant = Math.round(Number(it.cantidad) * 1000) / 1000; if (!(cant > 0)) falla('Revisa la cantidad de ' + p.nombre + '.');
      var precio = libre && it.precio != null && it.precio !== '' ? r2(it.precio) : r2(p.precio), desc = r2(it.descuento || 0);
      if (!(precio >= 0) || desc < 0 || desc > r2(cant * precio)) falla('Revisa el precio o descuento de ' + p.nombre + '.');
      if (p.tipo === 'PRODUCTO') {
        usado[p.id] = (usado[p.id] || 0) + cant;
        if (c.cfg.vender_sin_stock !== 'SI' && usado[p.id] > Number(p.stock || 0)) falla('De ' + p.nombre + ' solo quedan ' + Number(p.stock || 0) + '.');
      }
      return { producto_id:p.id, usuario_id:it.usuario_id || c.usuario.id, cantidad:cant, precio:precio, descuento:desc, total:r2(cant * precio - desc), costo:r2(p.costo || 0) };
    });
    var sub = suma(lineas, 'total'), desc = r2(d.descuento || 0); if (desc < 0 || desc > sub) falla('El descuento no puede ser mayor que la venta.');
    var total = r2(sub - desc), pagos = (d.pagos || []).filter(function (p) { return Number(p.monto) > 0; }), pagado = suma(pagos, 'monto');
    if (pagado > total) falla('El pago es mayor que el total.');
    var cli = d.cliente_id ? buscar(r, 'Clientes', d.cliente_id) : null, saldo = r2(total - pagado);
    if (saldo > 0 && !cli) falla('Para dejar un saldo, elige al cliente.');
    var tipo = d.comp_tipo || 'NINGUNO';
    if (tipo === 'FACTURA' && !(cli && cli.doc_tipo === 'RUC' && /^\d{11}$/.test(cli.doc_numero))) falla('La factura necesita un cliente con RUC de 11 números.');
    if (tipo === 'FACTURA' && c.cfg.regimen === 'NRUS') falla('En el Nuevo RUS no se emiten facturas.');
    var ig = partirIgv(total, tasaIgv(c.cfg.igv_regla, f)), id = siguiente(r, 'Ventas', f);
    var venta = validar('Ventas', { id:id, fecha:f, hora:c.ahora.hora, caja_id:caja.id, cliente_id:cli ? cli.id : '', usuario_id:c.usuario.id, subtotal:sub, descuento:desc, base:ig.base, igv:ig.igv,
      total:total, saldo:saldo, comp_tipo:tipo, comp_serie:String(d.comp_serie || '').toUpperCase(), comp_numero:d.comp_numero, estado:'OK', token:d.token });
    var idsD = siguiente(r, 'Detalle', f, lineas.length), idsP = pagos.length ? siguiente(r, 'Pagos', f, pagos.length) : [];
    lineas = lineas.map(function (l, i) { l.id = idsD[i]; l.venta_id = id; return validar('Detalle', l); });
    pagos = pagos.map(function (p, i) { return validar('Pagos', { id:idsP[i], venta_id:id, fecha:f, metodo:p.metodo, monto:p.monto, operacion:p.operacion, caja_id:caja.id, usuario_id:c.usuario.id, estado:'OK' }); });
    r.agregar(hV, [venta]); r.agregar(hD, lineas); if (pagos.length) r.agregar(hP, pagos);
    var stock = Object.keys(usado).map(function (k) { return r.cambiar('Productos', k, { stock:Math.round((Number(prods[k].stock || 0) - usado[k]) * 1000) / 1000 }); });
    return { venta_id:id, poner:{ Ventas:[venta], Detalle:lineas, Pagos:pagos, Productos:stock.map(soloStock) } };
  },
  'venta.anular':function (c, d) {
    var r = c.repo, f = fechaDeId(d.id), hV = hojaDe('Ventas', f), v = buscar(r, 'Ventas', d.id, f); if (!v) falla('No se encontró la venta.');
    if (v.estado !== 'OK') falla('Esa venta ya estaba anulada.'); if (limpio(d.motivo).length < 4) falla('Escribe el motivo.');
    v = r.cambiar(hV, v.id, { estado:'ANULADA', saldo:0, anulada_por:c.usuario.id, anulada_en:c.ahora.marca, motivo:limpio(d.motivo) });
    var prods = indice(r.leer('Productos')), vuelve = {}, stock = [], pagos = [];
    r.leer(hojaDe('Detalle', f)).forEach(function (x) { if (x.venta_id === v.id && prods[x.producto_id].tipo === 'PRODUCTO') vuelve[x.producto_id] = (vuelve[x.producto_id] || 0) + Number(x.cantidad); });
    Object.keys(vuelve).forEach(function (k) { stock.push(soloStock(r.cambiar('Productos', k, { stock:Math.round((Number(prods[k].stock || 0) + vuelve[k]) * 1000) / 1000 }))); });
    mesesDe(r).filter(function (m) { return m >= mesDe(f); }).forEach(function (m) {
      r.leer('Pagos_' + m).slice().forEach(function (p) { if (p.venta_id === v.id && p.estado === 'OK') pagos.push(r.cambiar('Pagos_' + m, p.id, { estado:'ANULADA' })); });
    });
    anotar(c, 'Anuló venta', 'Ventas', v.id, 'S/ ' + v.total + ' · ' + v.motivo);
    return { poner:{ Ventas:[v], Pagos:pagos, Productos:stock } };
  },
  'venta.pagar':function (c, d) {
    var r = c.repo, f0 = fechaDeId(d.id), v = buscar(r, 'Ventas', d.id, f0); if (!v || v.estado !== 'OK') falla('No se encontró la venta.');
    var m = r2(d.monto), caja = cajaAbierta(r); if (!caja) falla('Primero abre la caja.'); if (!(m > 0) || m > Number(v.saldo)) falla('El pago debe ser mayor que cero y no pasar de S/ ' + v.saldo + '.');
    var h = asegurar(r, 'Pagos', c.ahora.fecha), p = validar('Pagos', { id:siguiente(r, 'Pagos', c.ahora.fecha), venta_id:v.id, fecha:c.ahora.fecha, metodo:d.metodo, monto:m, operacion:d.operacion, caja_id:caja.id, usuario_id:c.usuario.id, estado:'OK' });
    r.agregar(h, [p]); v = r.cambiar(hojaDe('Ventas', f0), v.id, { saldo:r2(v.saldo - m) });
    return { poner:{ Ventas:[v], Pagos:[p] } };
  },
  'venta.comprobante':function (c, d) {
    var r = c.repo, f = fechaDeId(d.id), v = buscar(r, 'Ventas', d.id, f); if (!v) falla('No se encontró la venta.');
    var n = validar('Ventas', Object.assign({}, v, { comp_tipo:d.comp_tipo, comp_serie:String(d.comp_serie || '').toUpperCase(), comp_numero:d.comp_numero }));
    if (n.comp_tipo !== 'NINGUNO' && !n.comp_numero) falla('Escribe el número que salió en el comprobante.');
    if (n.comp_numero && r.leer(hojaDe('Ventas', f)).some(function (x) { return x.id !== v.id && x.estado === 'OK' && x.comp_tipo === n.comp_tipo && x.comp_serie === n.comp_serie && String(x.comp_numero) === String(n.comp_numero); })) falla('Ese número ya está en otra venta.');
    v = r.cambiar(hojaDe('Ventas', f), v.id, { comp_tipo:n.comp_tipo, comp_serie:n.comp_serie, comp_numero:n.comp_numero });
    return { poner:{ Ventas:[v] } };
  },

  'guardar':function (c, d) {
    var r = c.repo, t = d.tabla, reg = Object.assign({}, d.registro), viejo = reg.id ? buscar(r, t, reg.id) : null; asegurar(r, t);
    if (reg.id && !viejo) falla('Ese registro ya no existe.');
    if (viejo) reg = Object.assign({}, viejo, reg);
    if (t === 'Productos') { reg.stock = viejo ? viejo.stock : 0; if (!(Number(reg.precio) >= 0) || Number(reg.costo || 0) < 0) falla('Revisa el precio y el costo.'); }
    if (t === 'Clientes') {
      if (!viejo) reg.creado = c.ahora.fecha; reg.doc_numero = limpio(reg.doc_numero);
      if (reg.doc_numero && !({ DNI:/^\d{8}$/, RUC:/^(10|15|16|17|20)\d{9}$/, CE:/^\w{6,12}$/ }[reg.doc_tipo] || /^$/).test(reg.doc_numero)) falla('Revisa el tipo y número de documento.');
      if (reg.doc_numero && r.leer(t).some(function (x) { return x.id !== reg.id && String(x.doc_numero) === reg.doc_numero; })) falla('Ese documento ya está registrado.');
      if (!reg.doc_numero) reg.doc_tipo = '';
    }
    if (t === 'Usuarios') {
      if (d.registro.pin) reg.pin = crearPin(String(d.registro.pin), String(Math.random()).slice(2, 10)); else reg.pin = viejo ? viejo.pin : '';
      if (viejo && viejo.rol === 'DUENO' && (reg.rol !== 'DUENO' || reg.activo !== 'SI') && r.leer(t).filter(function (x) { return x.rol === 'DUENO' && x.activo === 'SI'; }).length < 2) falla('Debe quedar al menos un dueño activo.');
      if (Number(reg.comision) < 0 || Number(reg.comision) > 100) falla('La comisión va de 0 a 100.');
    }
    if (t === 'Citas' && reg.usuario_id && /PENDIENTE|CONFIRMADA/.test(reg.estado) && r.leer(t).some(function (x) { return x.id !== reg.id && x.fecha === reg.fecha && x.hora === reg.hora && x.usuario_id === reg.usuario_id && /PENDIENTE|CONFIRMADA/.test(x.estado); })) falla('Esa persona ya tiene una cita a esa hora.');
    if (campos(t).some(function (x) { return x.nombre === 'activo'; }) && !reg.activo) reg.activo = 'SI';
    if (!viejo) reg.id = siguiente(r, t);
    reg = validar(t, reg);
    campos(t).forEach(function (x) { if (x.tipo === 'ref' && reg[x.nombre] && POR_MES.indexOf(x.arg) < 0 && !buscar(r, x.arg, reg[x.nombre])) falla('No existe ' + x.nombre.replace('_id', '') + '.'); });
    var poner = {};
    if (viejo) reg = r.cambiar(t, reg.id, reg); else r.agregar(t, [reg]);
    if (t === 'Productos' && !viejo && Number(d.registro.stock) > 0 && reg.tipo === 'PRODUCTO') { var mv = mover(c, reg.id, 'INICIAL', Number(d.registro.stock), reg.costo, '', 'Stock inicial'); poner.Movimientos = [mv]; reg = buscar(r, t, reg.id); }
    if (/Productos|Usuarios/.test(t)) anotar(c, (viejo ? 'Cambió ' : 'Creó ') + t.toLowerCase(), t, reg.id, reg.nombre + (reg.precio !== undefined ? ' · S/ ' + reg.precio : ''));
    if (t === 'Usuarios') reg = Object.assign({}, reg, { pin:reg.pin ? 'SI' : '' });
    poner[t] = [reg]; return { id:reg.id, poner:poner };
  },
  'productos.pegar':function (c, d) {                             // filas copiadas de Excel: nombre, categoría, precio, costo, stock, mínimo, código
    var r = c.repo, filas = String(d.texto || '').split(/\r?\n/).map(function (l) { return l.split(/\t|;/); }).filter(function (f) { return limpio(f[0]); }), malas = [], hechos = 0;
    if (filas.length > 500) falla('Pega hasta 500 productos por vez.');
    var ya = {}; r.leer('Productos').forEach(function (p) { ya[p.nombre.toLowerCase()] = 1; });
    filas.forEach(function (f, i) {
      var num = function (x) { return Number(String(x || '0').replace(/s\/\.?\s*/i, '').replace(/,(\d{1,2})$/, '.$1').replace(/,/g, '')); }, nom = limpio(f[0]), pre = num(f[2]);
      if (/^(nombre|producto)$/i.test(nom)) return;
      if (!(pre > 0) || !isFinite(num(f[3])) || !isFinite(num(f[4])) || ya[nom.toLowerCase()]) { malas.push((i + 1) + ': ' + nom); return; }
      var cat = limpio(f[1]) || 'General', ca = r.leer('Categorias').filter(function (x) { return x.nombre.toLowerCase() === cat.toLowerCase(); })[0];
      if (!ca) { ca = validar('Categorias', { id:siguiente(r, 'Categorias'), nombre:cat, activo:'SI' }); r.agregar('Categorias', [ca]); }
      ACCIONES.guardar(c, { tabla:'Productos', registro:{ tipo:'PRODUCTO', nombre:nom, categoria_id:ca.id, precio:pre, costo:num(f[3]), stock:num(f[4]), stock_min:num(f[5]) || 0, sku:limpio(f[6]), unidad:'UND', activo:'SI' } });
      ya[nom.toLowerCase()] = 1; hechos++;
    });
    return { hechos:hechos, malas:malas, poner:{ Productos:r.leer('Productos'), Categorias:r.leer('Categorias') } };
  },
  'stock.mover':function (c, d) {
    if (['AJUSTE', 'MERMA', 'CONSUMO', 'DEVOLUCION'].indexOf(d.tipo) < 0) falla('Elige el tipo de movimiento.');
    var n = Number(d.cantidad); if (!n) falla('Escribe la cantidad.'); if (d.tipo === 'MERMA' || d.tipo === 'CONSUMO') n = -Math.abs(n); if (d.tipo === 'DEVOLUCION') n = Math.abs(n);
    var m = mover(c, d.producto_id, d.tipo, n, '', '', d.nota); anotar(c, 'Movió stock', 'Productos', d.producto_id, d.tipo + ' ' + n);
    return { poner:{ Movimientos:[m], Productos:[soloStock(buscar(c.repo, 'Productos', d.producto_id))] } };
  },
  'compra.crear':function (c, d) {
    var r = c.repo, its = (d.items || []).filter(function (i) { return i.producto_id && Number(i.cantidad) > 0; }); if (!its.length) falla('Agrega lo que compraste.');
    var total = r2(its.reduce(function (a, i) { return a + Number(i.cantidad) * Number(i.costo || 0); }, 0)), tipo = d.comp_tipo || 'NINGUNO'; if (!(total > 0)) falla('Escribe el costo.');
    var ig = tipo === 'FACTURA' ? partirIgv(total, 18) : { base:total, igv:0 }, caja = cajaAbierta(r); if (d.metodo === 'Efectivo' && !caja) falla('Primero abre la caja.');
    var co = validar('Compras', { id:siguiente(r, 'Compras'), fecha:d.fecha || c.ahora.fecha, caja_id:d.metodo === 'Efectivo' ? caja.id : '', proveedor_id:d.proveedor_id, comp_tipo:tipo, comp_serie:String(d.comp_serie || '').toUpperCase(), comp_numero:d.comp_numero, base:ig.base, igv:ig.igv, total:total, metodo:d.metodo, usuario_id:c.usuario.id, estado:'OK' });
    r.agregar('Compras', [co]);
    var movs = its.map(function (i) { var m = mover(c, i.producto_id, 'COMPRA', Number(i.cantidad), i.costo, co.id, ''); r.cambiar('Productos', i.producto_id, { costo:r2(i.costo) }); return m; });
    return { poner:{ Compras:[co], Movimientos:movs, Productos:its.map(function (i) { return buscar(r, 'Productos', i.producto_id); }) } };
  },
  'gasto.crear':function (c, d) {
    var r = c.repo, total = r2(d.total), tipo = d.comp_tipo || 'NINGUNO', caja = cajaAbierta(r); if (!(total > 0)) falla('Escribe el monto.'); if (d.metodo === 'Efectivo' && !caja) falla('Primero abre la caja.');
    var ig = tipo === 'FACTURA' ? partirIgv(total, 18) : { base:total, igv:0 };
    var g = validar('Gastos', { id:siguiente(r, 'Gastos'), fecha:d.fecha || c.ahora.fecha, caja_id:d.metodo === 'Efectivo' ? caja.id : '', concepto:d.concepto, categoria:d.categoria, comp_tipo:tipo, comp_serie:String(d.comp_serie || '').toUpperCase(), comp_numero:d.comp_numero, base:ig.base, igv:ig.igv, total:total, metodo:d.metodo, usuario_id:c.usuario.id, estado:'OK' });
    r.agregar('Gastos', [g]); return { poner:{ Gastos:[g] } };
  },
  'gasto.anular':function (c, d) { var g = c.repo.cambiar('Gastos', d.id, { estado:'ANULADA' }); anotar(c, 'Anuló gasto', 'Gastos', g.id, g.concepto + ' S/ ' + g.total); return { poner:{ Gastos:[g] } }; },
  'caja.abrir':function (c, d) {
    if (cajaAbierta(c.repo)) falla('La caja ya está abierta.'); var n = r2(d.inicial || 0); if (n < 0) falla('El monto inicial no puede ser negativo.');
    var k = validar('Caja', { id:siguiente(c.repo, 'Caja'), fecha:c.ahora.fecha, abierta_en:c.ahora.marca, abierta_por:c.usuario.id, inicial:n, estado:'ABIERTA' });
    c.repo.agregar('Caja', [k]); return { poner:{ Caja:[k] } };
  },
  'caja.cerrar':function (c, d) {
    var r = c.repo, k = cajaAbierta(r); if (!k) falla('No hay una caja abierta.'); if (d.contado === '' || d.contado == null || !(Number(d.contado) >= 0)) falla('Cuenta el efectivo y escribe el monto.');
    var t = totalesCaja(r, k), con = r2(d.contado), pos = d.pos_equipo === '' || d.pos_equipo == null ? '' : r2(d.pos_equipo);
    k = r.cambiar('Caja', k.id, { cerrada_en:c.ahora.marca, cerrada_por:c.usuario.id, esperado:t.esperado, contado:con, diferencia:r2(con - t.esperado), pos_panel:t.tarjeta, pos_equipo:pos, pos_diferencia:pos === '' ? '' : r2(pos - t.tarjeta), estado:'CERRADA' });
    anotar(c, 'Cerró caja', 'Caja', k.id, 'Diferencia S/ ' + k.diferencia); return { cierre:k, poner:{ Caja:[k] } };
  },
  'config.guardar':function (c, d) {
    var r = c.repo, ya = indice(r.leer('Config'), 'clave');
    if (d.pin_activo === 'SI' && !r.leer('Usuarios').some(function (u) { return u.rol === 'DUENO' && u.activo === 'SI' && u.pin; })) falla('Antes de activar el PIN, ponle uno al dueño.');
    Object.keys(d).forEach(function (k) { if (!(k in CONFIG_INICIAL) || /^(version|ejemplo)$/.test(k)) return; var v = limpio(d[k]); if (ya[k]) r.cambiar('Config', k, { valor:v }); else r.agregar('Config', [{ clave:k, valor:v }]); });
    anotar(c, 'Cambió ajustes', 'Config', '', Object.keys(d).join(', ')); return { config:leerConfig(r) };
  },
  'anio':function (c, d) {
    var r = c.repo, prods = r.leer('Productos'), sale = []; asegurar(r, 'Resumen');
    mesesDe(r).filter(function (m) { return m.slice(0, 4) === String(d.anio); }).forEach(function (m) {
      var ya = buscar(r, 'Resumen', m), viejo = m < mesDe(sumarDias(c.ahora.fecha, -40));
      if (ya && viejo) { sale.push(ya); return; }                 // los meses cerrados no se recalculan
      var x = reporte(datosMes(r, m), prods), f = validar('Resumen', { mes:m, ventas:x.ventas, total:x.total, base:x.base, igv:x.igv, costo:x.costo, gastos:x.gastos, ganancia:x.ganancia, actualizado:c.ahora.marca });
      if (ya) r.cambiar('Resumen', m, f); else r.agregar('Resumen', [f]); sale.push(f);
    });
    return { meses:sale };
  },
  'respaldo':function (c) { var o = {}; c.repo.hojas().forEach(function (h) { if (tablaDe(h)) o[h] = c.repo.leer(h); }); return { version:VERSION, creado:c.ahora.marca, negocio:c.cfg.negocio, libro:o }; },
  'revisar':function (c) { return { problemas:revisarLibro(c.repo) }; }
};
function soloStock(p) { return { id:p.id, stock:p.stock }; }
function mover(c, producto_id, tipo, cantidad, costo, compra_id, nota) {
  var r = c.repo, p = buscar(r, 'Productos', producto_id); if (!p || p.tipo !== 'PRODUCTO') falla('Elige un producto con stock.');
  var queda = Math.round((Number(p.stock || 0) + cantidad) * 1000) / 1000; if (queda < 0) falla('El stock de ' + p.nombre + ' no puede quedar en negativo.');
  var m = validar('Movimientos', { id:siguiente(r, 'Movimientos'), fecha:c.ahora.fecha, producto_id:p.id, tipo:tipo, cantidad:cantidad, costo:costo, compra_id:compra_id, usuario_id:c.usuario.id, nota:nota });
  r.agregar('Movimientos', [m]); r.cambiar('Productos', p.id, { stock:queda }); return m;
}
function totalesCaja(r, k) {
  var o = { efectivo:0, tarjeta:0, otros:0, salidas:0 };
  mesesDe(r).filter(function (m) { return m >= mesDe(k.fecha); }).forEach(function (m) {
    r.leer('Pagos_' + m).forEach(function (p) { if (p.caja_id !== k.id || p.estado !== 'OK') return; var q = p.metodo === 'Efectivo' ? 'efectivo' : p.metodo === 'Tarjeta' ? 'tarjeta' : 'otros'; o[q] = r2(o[q] + Number(p.monto)); });
  });
  ['Gastos', 'Compras'].forEach(function (t) { r.leer(t).forEach(function (g) { if (g.caja_id === k.id && g.estado === 'OK') o.salidas = r2(o.salidas + Number(g.total)); }); });
  o.esperado = r2(Number(k.inicial) + o.efectivo - o.salidas); return o;
}

/* Puerta única: revisa la sesión y el permiso antes de ejecutar. ses = { leer, poner, quitar } */
function ejecutar(accion, datos, sesionId, repo, ses, ahora) {
  datos = datos || {}; var cfg = leerConfig(repo), conPin = cfg.pin_activo === 'SI', usuarios = repo.leer('Usuarios').filter(function (u) { return u.activo === 'SI'; });
  if (accion === 'inicio') return { negocio:cfg.negocio, rubro:cfg.rubro, color:cfg.color, pin:conPin, ejemplo:cfg.ejemplo === 'SI', usuarios:conPin ? usuarios.map(function (u) { return { id:u.id, nombre:u.nombre }; }) : [] };
  if (accion === 'entrar') {
    var u = usuarios.filter(function (x) { return x.id === datos.usuario_id; })[0], k = 'int_' + datos.usuario_id, n = Number(ses.leer(k) || 0);
    if (n >= 5) falla('Demasiados intentos. Espera 5 minutos.');
    if (!u || !pinCorrecto(String(datos.pin), u.pin)) { ses.poner(k, String(n + 1), 300); falla('PIN incorrecto.'); }
    ses.quitar(k); var s = sha256(Math.random() + ahora.marca + u.id + Math.random()); ses.poner('ses_' + s, u.id, 21600); return { sesion:s };
  }
  if (accion === 'salir') { ses.quitar('ses_' + sesionId); return {}; }
  var yo = conPin ? usuarios.filter(function (x) { return x.id === ses.leer('ses_' + sesionId); })[0] : usuarios.filter(function (x) { return x.rol === 'DUENO'; })[0];
  if (!yo) { var e = new Error('Vuelve a entrar con tu PIN.'); e.esperado = true; e.sesion = true; throw e; }
  var clave = accion === 'guardar' ? 'guardar.' + datos.tabla : accion;
  if (!PERMISOS[clave] || !ACCIONES[accion]) falla('Acción no permitida.');
  if (PERMISOS[clave].indexOf(LETRA[yo.rol]) < 0) falla('Tu usuario no tiene permiso para esto.');
  return ACCIONES[accion]({ repo:repo, usuario:yo, cfg:cfg, ahora:ahora }, datos);
}

/* 5) REPORTES */
function reporte(m, productos, usuarios) {
  var P = indice(productos), U = indice(usuarios || []), ok = m.Ventas.filter(function (v) { return v.estado === 'OK'; }), V = indice(ok), o = { ventas:ok.length, anuladas:m.Ventas.length - ok.length };
  o.total = suma(ok, 'total'); o.base = suma(ok, 'base'); o.igv = suma(ok, 'igv'); o.saldo = suma(ok, 'saldo'); o.promedio = ok.length ? r2(o.total / ok.length) : 0;
  o.dia = {}; ok.forEach(function (v) { o.dia[v.fecha] = r2((o.dia[v.fecha] || 0) + Number(v.total)); });
  var prod = {}, eq = {}; o.costo = 0;
  m.Detalle.forEach(function (d) {
    var v = V[d.venta_id]; if (!v) return; var neto = Number(v.subtotal) ? Number(d.total) * Number(v.total) / Number(v.subtotal) : 0, p = P[d.producto_id] || {};
    o.costo += Number(d.cantidad) * Number(d.costo || 0);
    var x = prod[d.producto_id] || (prod[d.producto_id] = { id:d.producto_id, nombre:p.nombre || d.producto_id, cantidad:0, total:0, tipo:p.tipo }); x.cantidad += Number(d.cantidad); x.total += neto;
    var e = eq[d.usuario_id] || (eq[d.usuario_id] = { id:d.usuario_id, nombre:(U[d.usuario_id] || {}).nombre || d.usuario_id, servicios:0, total:0, comision:0 });
    e.total += neto; if (p.tipo === 'SERVICIO') { e.servicios += Number(d.cantidad); e.comision += neto * Number((U[d.usuario_id] || {}).comision || 0) / 100; }
  });
  o.costo = r2(o.costo); var ord = function (x) { return Object.keys(x).map(function (k) { x[k].total = r2(x[k].total); return x[k]; }).sort(function (a, b) { return b.total - a.total; }); };
  o.productos = ord(prod); o.equipo = ord(eq); o.equipo.forEach(function (e) { e.comision = r2(e.comision); });
  o.metodos = {}; m.Pagos.forEach(function (p) { if (p.estado === 'OK') o.metodos[p.metodo] = r2((o.metodos[p.metodo] || 0) + Number(p.monto)); });
  o.gastos = suma(m.Gastos.filter(function (g) { return g.estado === 'OK'; }), 'total'); o.ganancia = r2(o.total - o.igv - o.costo - o.gastos);
  var con = ok.filter(function (v) { return v.comp_tipo !== 'NINGUNO'; }); o.conComprobante = { n:con.length, total:suma(con, 'total') }; o.sinComprobante = { n:ok.length - con.length, total:r2(o.total - suma(con, 'total')) };
  o.compras = suma(m.Compras.filter(function (g) { return g.estado === 'OK'; }), 'total');
  return o;
}
function filasContador(m, clientes) {
  var C = indice(clientes);
  return {
    ventas:[['Fecha', 'Tipo', 'Serie', 'Número', 'Doc. cliente', 'Número doc.', 'Cliente', 'Base', 'IGV', 'Total', 'Estado', 'Código panel']].concat(m.Ventas.map(function (v) { var c = C[v.cliente_id] || {}; return [v.fecha, v.comp_tipo, v.comp_serie, v.comp_numero, c.doc_tipo || '', c.doc_numero || '', c.nombre || 'Varios', v.base, v.igv, v.total, v.estado, v.id]; })),
    compras:[['Fecha', 'Tipo', 'Serie', 'Número', 'Detalle', 'Base', 'IGV', 'Total', 'Estado', 'Código panel']].concat(m.Compras.concat(m.Gastos).map(function (g) { return [g.fecha, g.comp_tipo, g.comp_serie, g.comp_numero, g.concepto || 'Compra de mercadería', g.base, g.igv, g.total, g.estado, g.id]; }))
  };
}
/* Revisa que todo cuadre: sirve para la garantía y antes de migrar a la base de datos. */
function revisarLibro(r) {
  var mal = [], sal = {}, prods = r.leer('Productos'), P = indice(prods), pagado = {}, vistos = {};
  r.leer('Movimientos').forEach(function (m) { sal[m.producto_id] = (sal[m.producto_id] || 0) + Number(m.cantidad); });
  mesesDe(r).forEach(function (m) { r.leer('Pagos_' + m).forEach(function (p) { if (p.estado === 'OK') pagado[p.venta_id] = (pagado[p.venta_id] || 0) + Number(p.monto); }); });
  mesesDe(r).forEach(function (m) {
    var V = indice(r.leer('Ventas_' + m)), lin = {};
    r.leer('Detalle_' + m).forEach(function (d) {
      var v = V[d.venta_id]; if (!v) { mal.push(d.id + ': la línea no tiene venta.'); return; } if (!P[d.producto_id]) mal.push(d.id + ': no existe el producto.');
      lin[v.id] = (lin[v.id] || 0) + Number(d.total); if (v.estado === 'OK' && P[d.producto_id] && P[d.producto_id].tipo === 'PRODUCTO') sal[d.producto_id] = (sal[d.producto_id] || 0) - Number(d.cantidad);
    });
    Object.keys(V).forEach(function (k) {
      var v = V[k]; if (vistos[k]) mal.push(k + ': código repetido.'); vistos[k] = 1; if (mesDe(v.fecha) !== m) mal.push(k + ': está en la hoja de otro mes.');
      if (Math.abs((lin[k] || 0) - v.subtotal) > .009 || Math.abs(v.subtotal - Number(v.descuento || 0) - v.total) > .009) mal.push(k + ': las líneas no suman el total.');
      if (Math.abs(Number(v.base) + Number(v.igv) - v.total) > .009) mal.push(k + ': base más IGV no da el total.');
      if (v.estado === 'OK' && Math.abs((pagado[k] || 0) + Number(v.saldo || 0) - v.total) > .009) mal.push(k + ': pagos más saldo no dan el total.');
    });
  });
  prods.forEach(function (p) { if (p.tipo === 'PRODUCTO' && Math.abs((sal[p.id] || 0) - Number(p.stock || 0)) > .001) mal.push(p.id + ' ' + p.nombre + ': el stock dice ' + p.stock + ' y los movimientos dan ' + Math.round((sal[p.id] || 0) * 1000) / 1000 + '.'); });
  return mal;
}

/* ============================================================
   MODELOS POR RUBRO (datos de ejemplo, precios referenciales)
   Producto: tipo S|P | categoría | nombre | precio | costo | stock | mínimo | minutos | talla | color
   Equipo:   nombre | rol | comisión %
   ============================================================ */
var RUBROS = {
  veterinaria: { titulo:'Veterinaria', negocio:'Veterinaria Huellitas', color:'#0F766E', modulos:['agenda', 'mascotas', 'stock', 'comision'], cliente:'Dueño', regla:'GENERAL', ventas_dia:9, cierra:0,
    vende:'Servicios y productos', usa:'Citas, ficha de cada mascota, vacunas con próxima fecha, venta de alimento y medicinas, comisión por atención', nousa:'Tallas, mesas, pedidos por delivery',
    productos:['S|Consultas|Consulta general|40|0|||30', 'S|Vacunas|Vacuna séxtuple|45|18|||15', 'S|Estética|Baño y corte pequeño|45|8|||60', 'S|Vacunas|Vacuna antirrábica|30|10|||15', 'S|Consultas|Desparasitación|25|7|||15', 'S|Estética|Baño y corte grande|75|12|||90', 'S|Cirugías|Esterilización gata|180|55|||90', 'S|Cirugías|Esterilización perra|280|85|||120', 'S|Consultas|Control posoperatorio|25|0|||15',
      'P|Alimento|Alimento perro adulto 1 kg|14|10|60|15', 'P|Alimento|Alimento gato 1 kg|17|12.5|45|12', 'P|Alimento|Alimento cachorro 3 kg|52|39|18|5', 'P|Farmacia|Antipulgas pipeta|38|24|30|8', 'P|Farmacia|Antiparasitario tableta|12|6.5|50|15', 'P|Farmacia|Shampoo medicado|42|27|14|4', 'P|Accesorios|Collar isabelino|22|12|12|3', 'P|Accesorios|Correa con arnés|35|20|15|4'],
    equipo:['Dra. Paola|DUENO|0', 'Dr. Renzo|TRABAJADOR|20', 'Milagros|CAJERO|0'], gastos:['Alquiler|1200', 'Luz y agua|180', 'Internet|80', 'Insumos médicos|320'] },
  petshop: { titulo:'Petshop', negocio:'Petshop Patitas', color:'#B45309', modulos:['mascotas', 'agenda', 'stock'], cliente:'Cliente', regla:'GENERAL', ventas_dia:14, cierra:-1,
    vende:'Productos y baño', usa:'Stock por marca y peso, venta a granel por kilo, citas de baño, clientes frecuentes', nousa:'Historia clínica completa, recetas, mesas',
    productos:['P|Alimento|Alimento perro granel (kg)|9.5|6.8|120|25', 'P|Alimento|Alimento gato granel (kg)|11|7.9|90|20', 'P|Alimento|Lata húmeda perro|7.5|5|60|15', 'P|Alimento|Sobre húmedo gato|3.5|2.2|110|30', 'P|Alimento|Saco perro 15 kg|165|132|12|3', 'P|Higiene|Arena sanitaria 5 kg|24|16|40|10', 'P|Higiene|Shampoo pulguicida|25|15|22|6', 'P|Higiene|Bolsas de paseo x3|9|4.5|50|12', 'P|Accesorios|Collar mediano|15|7.5|30|8', 'P|Accesorios|Cama mediana|68|42|8|2', 'P|Accesorios|Juguete de cuerda|14|7|28|8', 'P|Accesorios|Plato doble|18|10|20|5', 'P|Snacks|Galletas para perro 250 g|10|6|45|12', 'P|Snacks|Hueso dental|6|3.2|70|20', 'S|Estética|Baño perro pequeño|30|5|||45', 'S|Estética|Baño perro grande|50|8|||75', 'S|Estética|Corte de uñas|12|0|||15'],
    equipo:['Sandra|DUENO|0', 'Kevin|CAJERO|0', 'Yesenia|TRABAJADOR|25'], gastos:['Alquiler|900', 'Luz y agua|130', 'Internet|70', 'Bolsas y empaques|90'] },
  cafeteria: { titulo:'Cafetería', negocio:'Café Mantaro', color:'#7C2D12', modulos:['stock'], cliente:'Cliente', regla:'RESTAURANTE', ventas_dia:24, cierra:-1,
    vende:'Preparados y productos', usa:'Venta rápida, pago mixto con Yape, stock de postres y embotellados, gasto diario de insumos, tasa de IGV de restaurantes', nousa:'Citas, tallas, stock de cada taza de café (se controla el insumo)',
    productos:['S|Café|Café americano|7|1.6', 'S|Café|Capuchino|10|2.9', 'S|Café|Latte|11|3.2', 'S|Café|Espresso|6|1.4', 'S|Bebidas|Jugo de naranja|9|3.5', 'S|Bebidas|Chocolate caliente|10|3.1', 'S|Bebidas|Infusión|5|0.8', 'S|Comida|Sándwich de pollo|13|5.2', 'S|Comida|Triple clásico|11|4', 'S|Comida|Desayuno serrano|18|7.4', 'P|Postres|Torta de chocolate (tajada)|10|4.2|24|6', 'P|Postres|Cheesecake (tajada)|12|5.1|16|5', 'P|Postres|Empanada de carne|7|3.1|40|10', 'P|Postres|Keke de plátano|6|2.2|26|6', 'P|Embotellados|Agua 625 ml|3|1.2|60|18', 'P|Embotellados|Gaseosa personal|4|2|48|12', 'P|Para llevar|Café molido 250 g|28|17|18|5'],
    equipo:['Lucía|DUENO|0', 'Diego|CAJERO|0', 'Fiorella|TRABAJADOR|0'], gastos:['Alquiler|1500', 'Leche y café|980', 'Panadería|640', 'Luz y agua|260', 'Internet|80'] },
  peluqueria: { titulo:'Peluquería y salón', negocio:'Salón Bella Wanka', color:'#9D174D', modulos:['agenda', 'stock', 'comision'], cliente:'Clienta', regla:'GENERAL', ventas_dia:9, cierra:0,
    vende:'Servicios, y algunos productos', usa:'Citas por estilista, comisión por servicio, adelantos y saldos, venta de productos de cuidado', nousa:'Mascotas, tallas, mesas',
    productos:['S|Cabello|Corte de dama|25|0|||45', 'S|Cabello|Cepillado|30|2|||45', 'S|Uñas|Manicure|20|3|||40', 'S|Uñas|Pedicure|30|4|||50', 'S|Color|Tinte completo|120|38|||120', 'S|Cabello|Laciado|150|45|||150', 'S|Color|Mechas|180|55|||180', 'S|Rostro|Perfilado de cejas|15|1|||20', 'S|Uñas|Uñas acrílicas|70|18|||90', 'S|Rostro|Maquillaje|80|12|||60', 'S|Cabello|Peinado de fiesta|60|5|||60', 'P|Cuidado|Shampoo sin sal|45|28|16|4', 'P|Cuidado|Mascarilla capilar|38|22|14|4', 'P|Cuidado|Ampolla reparadora|15|8|36|10', 'P|Cuidado|Aceite de argán|42|25|10|3'],
    equipo:['Rosa|DUENO|0', 'Karen|TRABAJADOR|40', 'Maribel|TRABAJADOR|40', 'Jhoselyn|CAJERO|0'], gastos:['Alquiler|1100', 'Tintes e insumos|420', 'Luz y agua|190', 'Internet|70'] },
  barberia: { titulo:'Barbería', negocio:'Barbería El Tambo', color:'#1D4ED8', modulos:['agenda', 'stock', 'comision'], cliente:'Cliente', regla:'GENERAL', ventas_dia:17, cierra:-1,
    vende:'Servicios, y algunos productos', usa:'Atención por orden de llegada o cita, comisión por barbero, venta de ceras y bebidas', nousa:'Ficha de mascota, tallas, facturas en la mayoría de ventas',
    productos:['S|Cortes|Corte clásico|15|0|||30', 'S|Cortes|Corte degradado|20|0|||40', 'S|Cortes|Corte y barba|30|1|||55', 'S|Barba|Perfilado de barba|12|0.5|||20', 'S|Cortes|Corte niño|12|0|||25', 'S|Extras|Diseño|8|0|||10', 'S|Extras|Mascarilla negra|15|3|||20', 'S|Color|Tinte de barba|25|7|||30', 'P|Productos|Cera mate|28|16|24|6', 'P|Productos|Aceite para barba|32|19|15|4', 'P|Productos|Pomada brillo|25|14|18|5', 'P|Bebidas|Gaseosa personal|4|2|48|12', 'P|Bebidas|Agua 625 ml|3|1.2|48|12'],
    equipo:['Jhon|DUENO|0', 'Brayan|TRABAJADOR|50', 'Alexis|TRABAJADOR|50', 'Marco|CAJERO|0'], gastos:['Alquiler|850', 'Navajas y toallas|160', 'Luz y agua|120', 'Internet|70'] },
  ropa: { titulo:'Tienda de ropa', negocio:'Boutique Alma', color:'#6D28D9', modulos:['stock', 'tallas'], cliente:'Clienta', regla:'GENERAL', ventas_dia:8, cierra:-1,
    vende:'Productos', usa:'Un código por talla y color, separados con adelanto, cambios de prenda, ganancia por prenda', nousa:'Citas, comisión por servicio, venta por kilo',
    productos:['P|Polos|Polo básico|29.9|14|18|4||S|Blanco', 'P|Polos|Polo básico|29.9|14|22|4||M|Blanco', 'P|Polos|Polo básico|29.9|14|16|4||L|Negro', 'P|Jeans|Jean recto|89.9|48|10|3||28|Azul', 'P|Jeans|Jean recto|89.9|48|12|3||30|Azul', 'P|Jeans|Jean recto|89.9|48|8|3||32|Negro', 'P|Casacas|Casaca de drill|119|66|6|2||M|Beige', 'P|Casacas|Casaca de drill|119|66|5|2||L|Verde', 'P|Vestidos|Vestido midi|99|52|7|2||S|Vino', 'P|Vestidos|Vestido midi|99|52|7|2||M|Vino', 'P|Chompas|Chompa tejida|79|41|9|3||Única|Crema', 'P|Accesorios|Correa de cuero|35|18|16|4||Única|Marrón', 'P|Accesorios|Cartera pequeña|59|30|9|3||Única|Negro', 'P|Polos|Blusa de lino|65|33|10|3||M|Celeste'],
    equipo:['Alma|DUENO|0', 'Nicol|CAJERO|0'], gastos:['Alquiler|1300', 'Bolsas y etiquetas|140', 'Luz|90', 'Publicidad|200'] },
  bodega: { titulo:'Bodega o minimarket', negocio:'Bodega Doña Carmen', color:'#166534', modulos:['stock'], cliente:'Vecino', regla:'SIN IGV', regimen:'NRUS', ventas_dia:34, cierra:-1,
    vende:'Productos', usa:'Venta rápida, fiado por cliente, venta por kilo, aviso de reposición, compras frecuentes', nousa:'Citas, comisión, tallas, facturas (si está en el Nuevo RUS)',
    productos:['P|Abarrotes|Arroz (kg)|4.8|3.9|160|40', 'P|Abarrotes|Azúcar (kg)|4.2|3.5|120|30', 'P|Abarrotes|Aceite 900 ml|9.5|7.8|48|12', 'P|Abarrotes|Fideos 500 g|3.8|2.9|80|20', 'P|Lácteos|Leche evaporada|4.5|3.7|140|36', 'P|Lácteos|Yogurt 1 L|7.5|5.9|24|6', 'P|Lácteos|Huevos (kg)|8.5|7|60|15', 'P|Bebidas|Gaseosa 1.5 L|7|5.4|50|12', 'P|Bebidas|Agua 2.5 L|4|2.6|40|10', 'P|Bebidas|Cerveza 620 ml|8|6.5|72|24', 'P|Limpieza|Detergente 800 g|11|8.6|26|6', 'P|Limpieza|Papel higiénico x4|6.5|4.8|40|10', 'P|Limpieza|Lejía 1 L|4.5|3|30|8', 'P|Golosinas|Galletas|1.2|0.8|180|40', 'P|Golosinas|Chocolate|2.5|1.7|90|20', 'P|Panadería|Pan (unidad)|0.4|0.28|400|100'],
    equipo:['Carmen|DUENO|0', 'Luis|CAJERO|0'], gastos:['Luz|160', 'Agua|45', 'Bolsas|60', 'Internet|60'] },
  ferreteria: { titulo:'Ferretería', negocio:'Ferretería El Constructor', color:'#C2410C', modulos:['stock'], cliente:'Cliente', regla:'GENERAL', ventas_dia:22, cierra:0,
    vende:'Productos', usa:'Factura a maestros y empresas, crédito con saldo, venta por metro o kilo, aviso de reposición', nousa:'Citas, comisión por servicio, tallas',
    productos:['P|Obra|Cemento (bolsa)|29|25.5|140|30', 'P|Obra|Fierro 1/2|36|31|90|20', 'P|Obra|Clavos (kg)|8|5.4|60|15', 'P|Obra|Alambre (kg)|7.5|5.2|70|15', 'P|Pintura|Pintura látex 4 L|62|44|26|6', 'P|Pintura|Brocha 3"|9.9|5.8|40|10', 'P|Pintura|Thinner 1 L|13|8.8|30|8', 'P|Electricidad|Cable 2.5 mm (m)|2.6|1.7|400|80', 'P|Electricidad|Foco LED 9 W|8|4.6|70|20', 'P|Electricidad|Tomacorriente doble|12|7.4|45|10', 'P|Gasfitería|Tubo PVC 1/2|11|7.6|60|15', 'P|Gasfitería|Llave de paso|18|11.5|28|6', 'P|Herramientas|Martillo|32|21|14|4', 'P|Herramientas|Taladro 650 W|185|138|6|2'],
    equipo:['Óscar|DUENO|0', 'Percy|CAJERO|0'], gastos:['Alquiler|1400', 'Combustible|350', 'Luz|130', 'Internet|80'] }
};
var _NOM = 'Ana,Luis,Rosa,Carlos,María,Jorge,Lucía,Pedro,Elena,Miguel,Carmen,José,Sofía,Raúl,Patricia,Diego,Gloria,Marco,Julia,Iván,Nelly,Hugo,Diana,Edwin,Norma'.split(',');
var _APE = 'Quispe,Rojas,Huamán,Torres,Flores,Mendoza,Ccente,Poma,Salazar,Vila,Ramos,Aliaga,Paucar,Inga,Soto,Lazo,Cárdenas,Baltazar,Espinoza,Orihuela'.split(',');
var _MAS = [['Perro', 'Mestizo'], ['Perro', 'Schnauzer'], ['Gato', 'Común'], ['Perro', 'Poodle'], ['Gato', 'Siamés'], ['Perro', 'Labrador'], ['Perro', 'Pequinés']];
var _NMAS = 'Rocky,Luna,Max,Nina,Toby,Pelusa,Coco,Lola,Simba,Kira,Bobby,Mía,Thor,Canela,Zeus,Manchas,Princesa,Bruno,Chispa,Oso'.split(',');

/* Llena un libro en memoria con meses de trabajo usando las MISMAS acciones del panel: si algo no cuadrara, la revisión lo diría. */
function sembrar(repo, clave, extra, hoyMarca) {
  var R = Object.assign({}, RUBROS[clave] || RUBROS.bodega, extra || {}), hoy = hoyMarca.slice(0, 10), semilla = 7 + (R.semilla || 0); (clave + R.negocio).split('').forEach(function (c) { semilla = (semilla * 31 + c.charCodeAt(0)) % 2147483647; });
  function az() { semilla = semilla * 16807 % 2147483647; return semilla / 2147483647; }
  function uno(l) { return l[Math.floor(az() * l.length)]; }
  function pesado(l) { return l[Math.floor(Math.pow(az(), 1.7) * l.length)]; }
  var dias = R.dias || 75, nCli = R.clientes || 50, sinSes = { leer:function () {}, poner:function () {}, quitar:function () {} };
  function hacer(a, d, f, h) { return ejecutar(a, d, '', repo, sinSes, { fecha:f, hora:h || '09:00', marca:f + ' ' + (h || '09:00') + ':00' }); }
  var ini = sumarDias(hoy, -dias);
  instalarLibro(repo, { negocio:R.negocio, rubro:clave, color:R.color, whatsapp:R.whatsapp || '', direccion:R.direccion || '', ruc:R.ruc || '', regimen:R.regimen || 'RMT', igv_regla:R.regla, ejemplo:'SI' }, { fecha:ini });
  var eq = R.equipo.map(function (t) { return t.split('|'); }); repo.cambiar('Usuarios', 'U-0001', { nombre:eq[0][0] });
  eq.slice(1).forEach(function (e) { hacer('guardar', { tabla:'Usuarios', registro:{ nombre:e[0], rol:e[1], comision:+e[2], activo:'SI' } }, ini); });
  var U = repo.leer('Usuarios'), quien = U.filter(function (u) { return u.rol === 'TRABAJADOR'; }), cats = {}; if (!quien.length || clave === 'veterinaria') quien = quien.concat(U[0]);
  R.productos.forEach(function (t) {
    var p = t.split('|'); if (!cats[p[1]]) cats[p[1]] = hacer('guardar', { tabla:'Categorias', registro:{ nombre:p[1], activo:'SI' } }, ini).id;
    var esP = p[0] === 'P', nombre = p[2] + (p[8] ? ' ' + p[8] + (p[9] ? ' ' + p[9].toLowerCase() : '') : '');
    hacer('guardar', { tabla:'Productos', registro:{ tipo:esP ? 'PRODUCTO' : 'SERVICIO', nombre:nombre, categoria_id:cats[p[1]], unidad:/\(kg\)/.test(p[2]) ? 'KG' : /\(m\)/.test(p[2]) ? 'M' : 'UND', precio:+p[3], costo:+p[4] || 0, stock:esP ? +p[5] || 20 : 0, stock_min:esP ? +p[6] || 5 : 0, duracion_min:+p[7] || '', talla:p[8] || '', color:p[9] || '', activo:'SI' } }, ini);
  });
  var usadosN = {};
  for (var i = 0; i < nCli; i++) {
    var n; do { n = uno(_NOM) + ' ' + uno(_APE) + ' ' + uno(_APE); } while (usadosN[n]); usadosN[n] = 1; var emp = i % 12 === 7;
    var cid = hacer('guardar', { tabla:'Clientes', registro:{ nombre:emp ? 'Servicios ' + uno(_APE) + ' E.I.R.L.' : n, doc_tipo:emp ? 'RUC' : 'DNI', doc_numero:emp ? '2000000' + cero(i + 1, 4) : '0000' + cero(i + 1, 4), telefono:'000 000 ' + cero(i + 1, 3), acepta_datos:i % 5 ? 'SI' : 'NO', activo:'SI' } }, sumarDias(ini, Math.floor(az() * 20))).id;
    if (R.modulos.indexOf('mascotas') >= 0 && !emp) for (var k = 0; k < (az() < .3 ? 2 : 1); k++) { var ma = uno(_MAS); hacer('guardar', { tabla:'Mascotas', registro:{ cliente_id:cid, nombre:uno(_NMAS), especie:ma[0], raza:ma[1], sexo:uno(['Macho', 'Hembra']), nacimiento:sumarDias(hoy, -200 - Math.floor(az() * 3000)), alergias:az() < .12 ? 'Penicilina' : '', activo:'SI' } }, ini); }
  }
  var prov = hacer('guardar', { tabla:'Proveedores', registro:{ nombre:'Distribuidora de ejemplo', ruc:'20000000999', telefono:'000 000 999', activo:'SI' } }, ini).id;
  var C = repo.leer('Clientes'), P = repo.leer('Productos'), inicial = {}, bol = 0, fac = 0, com = 0, horaHoy = hoyMarca.slice(11, 16); P.forEach(function (p) { inicial[p.id] = p.stock; });
  P = P.slice().sort(function () { return 0; });
  for (var d = 0; d <= dias; d++) {
    var f = sumarDias(ini, d), dow = new Date(f + 'T12:00:00Z').getUTCDay(), esHoy = f === hoy; if (dow === R.cierra && !esHoy) continue;
    var faltan = P.filter(function (p) { return p.tipo === 'PRODUCTO' && p.stock <= p.stock_min * 1.1; });
    if (faltan.length && !esHoy && (d % 3 === 0 || faltan.length > 3)) hacer('compra.crear', { proveedor_id:prov, comp_tipo:'FACTURA', comp_serie:'F010', comp_numero:String(++com + 400), metodo:'Transferencia', items:faltan.map(function (p) { return { producto_id:p.id, cantidad:Math.max(1, Math.round(inicial[p.id] - p.stock)), costo:p.costo }; }) }, f, '08:10');
    hacer('caja.abrir', { inicial:100 }, f, '08:30');
    if (+f.slice(8) === 5) R.gastos.forEach(function (g) { var x = g.split('|'); hacer('gasto.crear', { concepto:x[0], categoria:'Fijo', total:r2(+x[1] * (.95 + az() * .1)), metodo:'Transferencia', comp_tipo:'FACTURA', comp_serie:'F001', comp_numero:String(1000 + d) }, f, '08:40'); });
    if (d % 2 === 0) hacer('gasto.crear', { concepto:uno(['Pasajes', 'Útiles de limpieza', 'Bolsas', 'Movilidad']), categoria:'Diario', total:r2(4 + az() * 14), metodo:'Efectivo', comp_tipo:'NINGUNO' }, f, '08:50');
    var tope = esHoy ? Math.min(20, Math.max(9, +horaHoy.slice(0, 2))) : 20, cuantas = Math.max(2, Math.round(R.ventas_dia * (dow === 6 ? 1.45 : dow === 5 ? 1.15 : .8 + az() * .4) * (tope - 8) / 12)), horas = [];
    for (var v = 0; v < cuantas; v++) horas.push(cero(9 + Math.floor(az() * Math.max(1, tope - 9)), 2) + ':' + cero(Math.floor(az() * 60), 2)); horas.sort();
    horas.forEach(function (h, j) {
      if (esHoy && h > horaHoy) return; var items = [], n = az() < .55 ? 1 : az() < .75 ? 2 : 3, ya = {}, tot = 0, w = uno(quien);
      while (n--) { var p = pesado(P); if (ya[p.id]) continue; ya[p.id] = 1; var q = p.tipo === 'SERVICIO' ? 1 : /KG|M/.test(p.unidad) && p.unidad !== 'UND' ? 1 + Math.floor(az() * 4) : p.precio < 1 ? 5 + Math.floor(az() * 8) : p.precio < 12 ? 1 + Math.floor(az() * 3) : 1; if (p.tipo === 'PRODUCTO' && p.stock < q) continue; items.push({ producto_id:p.id, cantidad:q, usuario_id:p.tipo === 'SERVICIO' ? w.id : U[0].id }); tot += q * p.precio; }
      if (!items.length) return; tot = r2(tot); var cl = az() < .62 ? uno(C) : null, desc = tot > 90 && az() < .15 ? 5 : 0; tot = r2(tot - desc);
      var m = az(), met = m < .4 ? 'Efectivo' : m < .75 ? 'Yape' : m < .84 ? 'Plin' : 'Tarjeta', fia = cl && tot > 15 && az() < (clave === 'bodega' || clave === 'ropa' ? .09 : .04), pagos = [{ metodo:met, monto:fia ? r2(Math.floor(tot / 2)) : tot, operacion:met === 'Efectivo' ? '' : String(100000 + Math.floor(az() * 899999)) }];
      if (!fia && tot > 40 && az() < .1) { var a = r2(Math.floor(tot / 2)); pagos = [{ metodo:'Efectivo', monto:a }, { metodo:'Yape', monto:r2(tot - a), operacion:'555001' }]; }
      var c = az(), tipo = cl && cl.doc_tipo === 'RUC' && R.regimen !== 'NRUS' ? 'FACTURA' : c < .82 ? 'BOLETA' : 'NINGUNO';
      var r = hacer('venta.crear', { token:f + '-' + j, cliente_id:cl ? cl.id : '', items:items, descuento:desc, pagos:pagos, comp_tipo:tipo, comp_serie:tipo === 'BOLETA' ? 'B001' : tipo === 'FACTURA' ? 'F001' : '', comp_numero:tipo === 'BOLETA' ? String(++bol) : tipo === 'FACTURA' ? String(++fac) : '' }, f, h);
      if (!fia && az() < .008) hacer('venta.anular', { id:r.venta_id, motivo:'Se registró dos veces' }, f, h);
      if (fia && az() < .6) repo._deudas = (repo._deudas || []).concat([[r.venta_id, sumarDias(f, 3 + Math.floor(az() * 9))]]);
    });
    (repo._deudas || []).filter(function (x) { return x[1] === f; }).forEach(function (x) { var ve = buscar(repo, 'Ventas', x[0], fechaDeId(x[0])); if (ve.estado === 'OK' && ve.saldo > 0) hacer('venta.pagar', { id:ve.id, monto:ve.saldo, metodo:'Yape' }, f, '19:30'); });
    if (!esHoy) { var t = totalesCaja(repo, cajaAbierta(repo)), dif = az() < .85 ? 0 : uno([-2, -1, 1, -5]); hacer('caja.cerrar', { contado:Math.max(0, r2(t.esperado + dif)), pos_equipo:t.tarjeta }, f, '20:30'); }
  }
  delete repo._deudas;
  if (R.modulos.indexOf('agenda') >= 0) {
    var serv = P.filter(function (p) { return p.tipo === 'SERVICIO'; }), M = repo.leer('Mascotas');
    for (var g = -6; g <= 5; g++) for (var y = 0; y < 4; y++) { var cl2 = uno(C.filter(function (x) { return x.doc_tipo !== 'RUC'; })), ms = M.filter(function (x) { return x.cliente_id === cl2.id; })[0], sv = pesado(serv);
      try { hacer('guardar', { tabla:'Citas', registro:{ fecha:sumarDias(hoy, g), hora:cero(9 + y * 2 + (y > 1 ? 1 : 0), 2) + ':' + uno(['00', '30']), cliente_id:cl2.id, mascota_id:ms ? ms.id : '', servicio_id:sv.id, usuario_id:uno(quien).id, estado:g < 0 ? (az() < .85 ? 'ATENDIDA' : 'NO VINO') : az() < .5 ? 'CONFIRMADA' : 'PENDIENTE' } }, hoy); } catch (e) { if (!e.esperado) throw e; } }
    if (clave === 'veterinaria') M.slice(0, 34).forEach(function (x, q) { var fe = sumarDias(hoy, -3 - Math.floor(az() * 70)), vac = q % 2 === 0; hacer('guardar', { tabla:'Atenciones', registro:{ fecha:fe, mascota_id:x.id, usuario_id:uno(quien).id, motivo:vac ? 'Vacunación' : uno(['Control general', 'Vómitos', 'Picazón', 'Cojera leve']), peso_kg:r2(3 + az() * 22), diagnostico:vac ? 'Sano' : uno(['Gastritis leve', 'Dermatitis', 'Sin hallazgos']), tratamiento:vac ? '' : 'Dieta blanda y control', vacuna:vac ? uno(['Séxtuple', 'Antirrábica']) : '', proxima:sumarDias(fe, vac ? uno([21, 30, 75]) : 15) } }, fe); });
  }
  return repo;
}
