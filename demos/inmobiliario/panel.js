/* Sistema inmobiliario SBM TECH · panel de ventas (demo).
   Se apoya en core.js (reglas), data.js (ejemplo) y app.js (estado, modal, router). */
(function () {
  'use strict';

  const INMO = window.INMO;
  const Core = INMO.Core;
  const S = INMO.state;
  const UI = INMO.ui;
  const session = INMO.session;
  const esc = INMO.esc;
  const money = INMO.money;
  const fDate = INMO.fDate;
  const today = INMO.today;
  const pad = INMO.pad;
  const PA = INMO.panelActions;
  const PF = INMO.panelForms;
  const PC = INMO.panelChanges;

  const NAV = [
    ['inicio', 'Inicio', 'fa-chart-pie', 'panel'],
    ['plano', 'Plano de ventas', 'fa-map', 'panel'],
    ['unidades', 'Unidades e importar', 'fa-table-list', 'panel'],
    ['editor', 'Editor de plano', 'fa-pen-ruler', 'editarPlano'],
    ['escenas', 'Escenas y medidas', 'fa-vr-cardboard', 'editarEscenas'],
    ['prospectos', 'Prospectos', 'fa-user-tie', 'prospectos'],
    ['proformas', 'Proformas', 'fa-file-invoice', 'crearProforma'],
    ['ventas', 'Separaciones y ventas', 'fa-file-signature', 'ventas'],
    ['cobranza', 'Cobranza', 'fa-sack-dollar', 'verCobranza'],
    ['reportes', 'Reportes', 'fa-chart-column', 'verReportes'],
    ['config', 'Configuración', 'fa-gear', 'configurar'],
    ['auditoria', 'Auditoría', 'fa-clock-rotate-left', 'verAuditoria'],
  ];
  const TITULOS = {
    inicio: 'Inicio', plano: 'Plano de ventas', unidades: 'Unidades e importar', editor: 'Editor de plano',
    escenas: 'Escenas y medidas', prospectos: 'Prospectos', proformas: 'Proformas', ventas: 'Separaciones y ventas',
    cobranza: 'Cobranza', reportes: 'Reportes', config: 'Configuración', auditoria: 'Auditoría',
  };
  const PERM_LABELS = {
    panel: 'Entrar al panel', prospectos: 'Ver prospectos', asignarProspectos: 'Asignar prospectos', crearProforma: 'Crear proformas',
    separar: 'Separar unidades', vender: 'Registrar ventas', aprobarDescuento: 'Aprobar descuentos', anularVenta: 'Anular ventas',
    registrarPago: 'Registrar pagos', anularPago: 'Anular pagos', refinanciar: 'Refinanciar planes',
    ampliarSeparacion: 'Ampliar separaciones', liberarSeparacion: 'Liberar separaciones', bloquearUnidad: 'Bloquear unidades',
    editarPlano: 'Editar plano', editarEscenas: 'Editar escenas y medidas', verCobranza: 'Ver cobranza', verReportes: 'Ver reportes',
    configurar: 'Configurar empresa y políticas', verAuditoria: 'Ver auditoría', aprobarEntregas: 'Aprobar entregas',
  };
  const ROLES_PANEL = ['Visitante', 'Asesor', 'Jefe de ventas', 'Cobranza', 'Gerente', 'Administrador SBM TECH'];

  /* ---------------------------------------------------------------- helpers */
  function pol() { return S.politicas; }
  function unidad(id) { return INMO.unitById(id); }
  function proyecto(id) { return INMO.projectById(id); }
  function planDeVenta(v) { return INMO.planDeVenta(v); }
  function cuentaSep(unidadId) { return Core.separacionActiva(S, unidadId); }
  function ventaActiva(unidadId) { return Core.ventaActiva(S, unidadId); }
  function diasHasta(fecha) { return Core.daysBetween(today(), fecha); }
  function btn(perm, act, id, label, cls) {
    const ok = INMO.permiso(perm);
    return '<button type="button" class="btn ' + (cls || 'ghost') + ' sm" data-act="' + act + '" data-id="' + esc(id) + '"' +
      (ok ? '' : ' disabled title="Tu rol (' + esc(session.rol) + ') no permite esta acción"') + '>' + label + '</button>';
  }

  function estadoCuotasHtml(estado) { return INMO.badgeEstado(estado); }

  function resumenCobranza() {
    const hoy = today();
    const mes = hoy.slice(0, 7);
    let porCobrar = 0, vencido = 0, cobradoMes = 0, cobradoTotal = 0;
    const vencidas = [], semana = [];
    for (const v of S.ventas) {
      if (v.estado !== 'Vigente') continue;
      const plan = planDeVenta(v);
      if (!plan) continue;
      const cuotas = INMO.cuotasDePlan(plan);
      for (const c of cuotas) {
        const saldo = Math.max(0, c.capitalCents - c.pagadoCapitalCents) + Math.max(0, c.interesCents - c.pagadoInteresCents);
        porCobrar += saldo;
        const estado = Core.estadoCuota(c, hoy);
        if (estado === 'Vencida') {
          const mora = Core.moraCuota(c, hoy, pol().moraMensualPct);
          vencido += saldo + mora;
          vencidas.push({ venta: v, cuota: c, saldo: saldo, mora: mora, dias: Core.daysBetween(c.fecha, hoy) });
        }
        if (saldo > 0) {
          const dias = Core.daysBetween(hoy, c.fecha);
          if (dias !== null && dias >= 0 && dias <= 7) semana.push({ venta: v, cuota: c, saldo: saldo, dias: dias });
        }
      }
    }
    for (const p of S.pagos) {
      if (p.estado !== 'Vigente') continue;
      cobradoTotal += p.montoCents;
      if ((p.fecha || '').slice(0, 7) === mes) cobradoMes += p.montoCents;
    }
    return { porCobrar: porCobrar, vencido: vencido, cobradoMes: cobradoMes, cobradoTotal: cobradoTotal, vencidas: vencidas, semana: semana };
  }

  function resumenVenta(v) {
    const plan = planDeVenta(v);
    const cuotas = plan ? INMO.cuotasDePlan(plan) : [];
    const res = Core.planSummary(cuotas);
    const hoy = today();
    let vencido = 0, vencidas = 0, pagadas = 0, proxima = null;
    for (const c of cuotas) {
      const est = Core.estadoCuota(c, hoy);
      const saldo = Math.max(0, c.capitalCents - c.pagadoCapitalCents) + Math.max(0, c.interesCents - c.pagadoInteresCents);
      if (est === 'Pagada') pagadas += 1;
      if (est === 'Vencida') { vencidas += 1; vencido += saldo + Core.moraCuota(c, hoy, pol().moraMensualPct); }
      if (est !== 'Pagada' && !proxima) proxima = { cuota: c, estado: est, saldo: saldo };
    }
    return { plan: plan, cuotas: cuotas, resumen: res, vencido: vencido, vencidas: vencidas, pagadas: pagadas, proxima: proxima, total: cuotas.length };
  }

  function ventasVigentes() { return S.ventas.filter(function (v) { return v.estado === 'Vigente'; }); }

  function findFreeRect(pr, w, h) {
    const existing = S.unidades.filter(function (u) { return u.proyectoId === pr.id && u.rect; }).map(function (u) { return u.rect; });
    function intersects(r) {
      return existing.some(function (e) {
        return !(r[0] + r[2] <= e[0] || e[0] + e[2] <= r[0] || r[1] + r[3] <= e[1] || e[1] + e[3] <= r[1]);
      });
    }
    for (let y = 20; y + h <= pr.plano.h - 14; y += h + 10) {
      for (let x = 20; x + w <= pr.plano.w - 14; x += w + 10) {
        const r = [x, y, w, h];
        if (!intersects(r)) return r;
      }
    }
    const yNew = pr.plano.h + 12;
    pr.plano.h += h + 26;
    return [24, yNew, w, h];
  }

  function slugGroup(key) { return key; }

  function gruposEscenas() {
    const groups = [];
    S.modelos.forEach(function (m) {
      const pr = proyecto(m.proyectoId);
      groups.push({
        key: 'modelo:' + m.id, tipo: 'modelo', model: m, nombre: m.nombre + ' · ' + (pr ? pr.nombre : ''),
        escenas: INMO.tourSceneForGroup('modelo', m.id),
      });
    });
    const unitIds = new Set();
    S.escenas.filter(function (e) { return e.ambito === 'unidad'; }).forEach(function (e) { unitIds.add(e.refId); });
    S.unidades.forEach(function (u) { if (Array.isArray(u.escenasTour) && u.escenasTour.length) unitIds.add(u.id); });
    unitIds.forEach(function (uid) {
      const u = unidad(uid);
      if (!u) return;
      const pr = proyecto(u.proyectoId);
      const escenas = INMO.tourSceneForGroup('unidad', uid);
      if (!escenas.length) return;
      groups.push({ key: 'unidad:' + uid, tipo: 'unidad', unit: u, nombre: 'Lote ' + u.codigo + ' · ' + (pr ? pr.nombre : ''), escenas: escenas });
    });
    return groups;
  }

  /* ---------------------------------------------------------------- render base */
  function denegado(titulo, detalle) {
    appShellSimple(
      '<div class="card pad center denied"><span class="empty-icon"><i class="fa-solid fa-lock" aria-hidden="true"></i></span>' +
      '<h3>' + esc(titulo) + '</h3><p class="muted">' + esc(detalle) + '</p>' +
      '<button type="button" class="btn primary" data-act="panel-nav" data-id="inicio">Ir al inicio del panel</button></div>', 'Acceso restringido');
  }

  function appShellSimple(html, titulo) {
    document.getElementById('app').innerHTML = '<div class="panel-shell"><div class="panel-main" style="max-width:900px;margin:0 auto">' + html + '</div></div>';
    if (titulo) document.title = titulo + ' | Sistema inmobiliario SBM TECH';
  }

  function puedeVerVista(vista) {
    if (vista === 'ventas') return INMO.permiso('vender') || INMO.permiso('aprobarDescuento') || INMO.permiso('liberarSeparacion') || INMO.permiso('verCobranza');
    const meta = NAV.find(function (n) { return n[0] === vista; });
    return INMO.permiso(meta ? meta[3] : 'panel');
  }

  function renderPanel(route, params) {
    const seg = route.segments;
    const vista = TITULOS[seg[1]] ? seg[1] : 'inicio';
    const permitido = puedeVerVista(vista);
    if (!INMO.permiso('panel')) {
      denegado('Acceso restringido', 'El rol ' + session.rol + ' no puede entrar al panel de ventas. Cambia el rol en la cabecera para probar la demo.');
      return;
    }
    if (params.get('proyecto')) UI.panelProyecto = params.get('proyecto');
    if (!proyecto(UI.panelProyecto)) UI.panelProyecto = S.proyectoActivo || S.proyectos[0].id;
    if (params.get('u')) UI.panelUnidad = params.get('u');
    if (params.get('venta')) UI.cobranzaVenta = params.get('venta');
    if (vista === 'escenas') {
      const rec = params.get('rec');
      if (rec && rec !== UI.escenasRec) { UI.escenasRec = rec; UI.escenaEdit = null; }
    }
    const titulo = TITULOS[vista] || 'Panel';
    document.title = 'Panel · ' + titulo + ' | Sistema inmobiliario SBM TECH';
    const h1 = document.getElementById('titulo-vista');
    if (h1) h1.textContent = 'Panel de ventas · ' + titulo;

    const navHtml = NAV.map(function (n) {
      const activo = n[0] === vista;
      const ok = puedeVerVista(n[0]);
      return '<button type="button" class="side-link' + (activo ? ' active' : '') + '" data-act="panel-nav" data-id="' + n[0] + '"' + (activo ? ' aria-current="page"' : '') + '>' +
        '<i class="fa-solid ' + n[2] + '" aria-hidden="true"></i><span>' + n[1] + '</span>' + (ok ? '' : '<i class="fa-solid fa-lock side-lock" aria-hidden="true" title="Tu rol no permite este módulo"></i>') + '</button>';
    }).join('');

    let contenido;
    if (!permitido) {
      contenido = '<div class="card pad center denied"><span class="empty-icon"><i class="fa-solid fa-lock" aria-hidden="true"></i></span><h3>Acceso restringido</h3>' +
        '<p class="muted">Tu rol <strong>' + esc(session.rol) + '</strong> no permite abrir <strong>' + esc(titulo) + '</strong>. Prueba con otro rol o vuelve al inicio.</p>' +
        '<button type="button" class="btn primary" data-act="panel-nav" data-id="inicio">Ir al inicio</button></div>';
    } else {
      contenido = VISTAS[vista](params);
    }

    const asesorSel = (session.rol === 'Asesor' || session.rol === 'Jefe de ventas')
      ? '<label class="head-select"><span>Asesor</span><select data-change="asesor-sesion" aria-label="Asesor que usa el panel">' +
        S.asesores.map(function (a) { return '<option value="' + esc(a.id) + '"' + (session.asesorId === a.id ? ' selected' : '') + '>' + esc(a.nombre) + '</option>'; }).join('') +
        '</select></label>'
      : '';
    const head = '<header class="panel-head">' +
      '<div><p class="eyebrow">Panel de ventas · demo v1.0</p><h2 class="display sm">' + esc(titulo) + '</h2></div>' +
      '<div class="panel-head-tools">' +
      asesorSel +
      '<label class="head-select"><span>Ver como</span><select data-change="rol" aria-label="Cambiar rol para probar permisos">' +
      ROLES_PANEL.map(function (r) { return '<option value="' + esc(r) + '"' + (session.rol === r ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') +
      '</select></label>' +
      '<span class="pill" title="Los datos viven en este navegador">Demo local</span>' +
      '</div></header>';

    document.getElementById('app').innerHTML = '<div class="panel-shell">' +
      '<aside class="panel-side"><div class="side-brand"><span class="side-mark">S</span><div><strong>SBM Inmobiliario</strong><small>' + esc(S.empresa.nombre) + '</small></div></div>' +
      '<nav class="side-nav" aria-label="Módulos del panel">' + navHtml + '</nav>' +
      '<p class="side-note"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> Datos de ejemplo guardados en tu navegador. Si abres otra pestaña, los cambios se comparten y las unidades no se pueden vender dos veces.</p></aside>' +
      '<div class="panel-main">' + head + '<div id="panel-content" aria-live="polite">' + contenido + '</div></div>' +
      '</div>';
    despuesDeRender(vista);
  }

  function despuesDeRender(vista) {
    if (vista === 'prospectos' || vista === 'unidades') { /* filtros por change delegado */ }
  }

  /* ---------------------------------------------------------------- vistas */
  function viewInicio() {
    const units = S.unidades;
    const disp = units.filter(function (u) { return u.estado === 'Disponible'; });
    const sep = units.filter(function (u) { return u.estado === 'Separado'; });
    const vend = units.filter(function (u) { return u.estado === 'Vendido'; });
    const sum = function (list, f) { return list.reduce(function (a, x) { return a + f(x); }, 0); };
    const cob = resumenCobranza();
    const ventasVig = ventasVigentes();
    const hoy = today();
    const seps = S.separaciones.filter(function (s) { return ['Activa', 'Vencida'].includes(s.estado); });
    const sepsVencer = seps.filter(function (s) { const d = diasHasta(s.vence); return s.estado === 'Activa' && d !== null && d <= 2; });
    const sepsVencidas = seps.filter(function (s) { return s.estado === 'Vencida'; });
    const aprobPend = S.aprobaciones.filter(function (a) { return a.estado === 'Pendiente'; });
    const protsHoy = S.prospectos.filter(function (p) { return p.proximaAccion && p.proximaAccion <= hoy && !['Perdido', 'Separado'].includes(p.estado); });

    const alertas = [];
    if (aprobPend.length) alertas.push({ icon: 'fa-stamp', cls: 'warn', title: aprobPend.length + ' aprobación(es) pendiente(s)', text: 'Descuentos sobre el tope o anulaciones esperan respuesta del gerente.', act: 'panel-nav', id: 'ventas', cta: 'Revisar aprobaciones' });
    if (sepsVencer.length || sepsVencidas.length) alertas.push({ icon: 'fa-hourglass-half', cls: (sepsVencidas.length ? 'danger' : 'warn'), title: (sepsVencidas.length ? sepsVencidas.length + ' separación(es) vencida(s)' : 'Ninguna vencida') + (sepsVencer.length ? ' · ' + sepsVencer.length + ' por vencer' : ''), text: 'Al vencer, el sistema avisa: una persona decide ampliar o liberar la unidad.', act: 'panel-nav', id: 'ventas', cta: 'Ver separaciones' });
    if (cob.vencidas.length) alertas.push({ icon: 'fa-file-invoice-dollar', cls: 'danger', title: cob.vencidas.length + ' cuota(s) vencida(s) por ' + money(cob.vencido), text: 'Cobranza puede ver las cuotas de esta semana y llamar a tiempo.', act: 'panel-nav', id: 'cobranza', cta: 'Ir a cobranza' });
    if (protsHoy.length) alertas.push({ icon: 'fa-phone', cls: 'info', title: protsHoy.length + ' prospecto(s) con llamada para hoy o atrasada', text: 'Revisa su próxima acción para no dejar enfriar el interés.', act: 'panel-nav', id: 'prospectos', cta: 'Ver prospectos' });

    const porProyecto = S.proyectos.map(function (p) {
      const vs = ventasVig.filter(function (v) { return v.proyectoId === p.id; });
      return { nombre: p.nombre, count: vs.length, monto: vs.reduce(function (a, v) { return a + v.precioVentaCents; }, 0) };
    });
    const maxProj = Math.max.apply(null, porProyecto.map(function (x) { return x.count; }).concat([1]));
    const porAsesor = S.asesores.map(function (a) {
      const vs = ventasVig.filter(function (v) { return v.asesorId === a.id; });
      return { nombre: a.nombre, count: vs.length, monto: vs.reduce(function (x, v) { return x + v.precioVentaCents; }, 0) };
    });
    const maxAs = Math.max.apply(null, porAsesor.map(function (x) { return x.count; }).concat([1]));

    return '<div class="kpi-grid six">' +
      kpi('Disponibles', disp.length, sum(disp, function (u) { return u.precioCents; }), 'fa-circle-check', 'ok') +
      kpi('Separadas', sep.length, sum(sep, function (u) { return u.precioCents; }), 'fa-hourglass-half', 'warn') +
      kpi('Vendidas', vend.length, sum(vend, function (u) { return u.precioCents; }), 'fa-file-signature', 'rose') +
      kpi('Por cobrar', money(cob.porCobrar), 'cuotas vigentes', 'fa-hand-holding-dollar', 'info', true) +
      kpi('Vencido + mora', money(cob.vencido), cob.vencidas.length + ' cuotas', 'fa-triangle-exclamation', 'danger', true) +
      kpi('Cobrado este mes', money(cob.cobradoMes), 'acumulado ' + money(cob.cobradoTotal), 'fa-sack-dollar', 'ok', true) +
      '</div>' +
      '<div class="panel-grid-2">' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Alertas operativas</p><h3>Lo que pide acción hoy</h3></div></div>' +
      (alertas.length ? alertas.map(function (a) {
        return '<div class="alert-item alert-' + a.cls + '"><span class="alert-icon"><i class="fa-solid ' + a.icon + '" aria-hidden="true"></i></span><div><strong>' + esc(a.title) + '</strong><p class="muted small">' + esc(a.text) + '</p></div><button type="button" class="btn ghost sm" data-act="' + a.act + '" data-id="' + a.id + '">' + esc(a.cta) + '</button></div>';
      }).join('') : '<p class="muted">Sin alertas. Todo al día.</p>') +
      '</div>' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Equipo comercial</p><h3>Ventas vigentes por proyecto y asesor</h3></div></div>' +
      porProyecto.map(function (x) {
        return '<div class="bar-row"><span class="bar-label">' + esc(x.nombre) + '</span><div class="bar-track"><span class="bar-fill" style="width:' + (x.count / maxProj * 100) + '%"></span></div><span class="bar-value">' + x.count + ' · ' + money(x.monto) + '</span></div>';
      }).join('') +
      '<hr class="sep">' +
      porAsesor.map(function (x) {
        return '<div class="bar-row"><span class="bar-label">' + esc(x.nombre) + '</span><div class="bar-track"><span class="bar-fill alt" style="width:' + (x.count / maxAs * 100) + '%"></span></div><span class="bar-value">' + x.count + ' · ' + money(x.monto) + '</span></div>';
      }).join('') +
      '</div></div>' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Actividad reciente</p><h3>Últimos movimientos registrados</h3></div><button type="button" class="btn ghost sm" data-act="panel-nav" data-id="auditoria">Ver auditoría</button></div>' +
      (S.auditoria.length ? '<ul class="activity-list">' + S.auditoria.slice(0, 6).map(function (a) {
        return '<li><span class="act-dot"></span><div><strong>' + esc(a.accion) + '</strong> · <span class="muted">' + esc(a.entidad) + '</span><p class="muted small">' + fDate(a.fecha) + ' ' + esc(a.hora) + ' · ' + esc(a.usuario) + ' (' + esc(a.rol) + ') — ' + esc(a.detalle) + '</p></div></li>';
      }).join('') + '</ul>' : '<p class="muted">Sin movimientos.</p>') +
      '</div>';
  }

  function kpi(label, value, sub, icon, tone, isText) {
    return '<div class="card kpi-card tone-' + tone + '"><div class="kpi-icon"><i class="fa-solid ' + icon + '" aria-hidden="true"></i></div>' +
      '<span class="kpi-label">' + esc(label) + '</span><strong class="kpi-value">' + (isText ? value : esc(value)) + '</strong>' +
      '<span class="kpi-sub">' + (isText ? esc(sub) : money(sub)) + '</span></div>';
  }

  /* ---------------- Plano de ventas ---------------- */
  function viewPlano() {
    const pr = proyecto(UI.panelProyecto);
    const units = S.unidades.filter(function (u) { return u.proyectoId === pr.id; });
    let u = UI.panelUnidad ? unidad(UI.panelUnidad) : null;
    if (u && u.proyectoId !== pr.id) { u = null; UI.panelUnidad = null; }
    const tabs = S.proyectos.map(function (p) {
      return '<button type="button" class="tab-btn' + (p.id === pr.id ? ' active' : '') + '" data-act="panel-proj" data-id="' + esc(p.id) + '">' + esc(p.nombre) + '</button>';
    }).join('');
    const counts = ['Disponible', 'Separado', 'Vendido', 'Bloqueado'].map(function (e) {
      const n = units.filter(function (x) { return x.estado === e; }).length;
      return '<span class="legend-item"><i class="dot st-' + e.toLowerCase() + '"></i>' + e + ': <strong>' + n + '</strong></span>';
    }).join('');

    return '<div class="tabs-row">' + tabs + '<span class="pill">' + esc(pr.etapa) + '</span></div>' +
      '<div class="plan-layout">' +
      '<div class="plan-panel card"><div class="panel-title"><div><p class="eyebrow">' + (pr.tipo === 'lotes' ? 'Lotes por manzana' : 'Departamentos por piso') + '</p><h3>Toca una unidad para operar</h3></div>' +
      '<span class="pill">' + units.length + ' unidades</span></div>' +
      '<div class="legend">' + counts + '</div>' +
      '<div class="plan-canvas">' + INMO.planSvg(pr, { act: 'panel-unit', selectedId: u ? u.id : null }) + '</div>' +
      '<p class="muted small"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> Lo que cambias aquí se ve al instante en la web pública (pestaña «Web pública» o pestaña del navegador).</p></div>' +
      '<aside class="unit-panel card" aria-live="polite">' + panelUnitPanel(u, pr) + '</aside></div>';
  }

  function panelUnitPanel(u, pr) {
    if (!u) {
      return '<div class="empty-panel"><span class="empty-icon"><i class="fa-solid fa-hand-pointer" aria-hidden="true"></i></span><h3>Elige una unidad</h3>' +
        '<p class="muted">Toca un lote o departamento del plano para cotizar, separar, vender o cobrar.</p>' +
        '<div class="btn-row"><button type="button" class="btn ghost" data-act="panel-nav" data-id="unidades">Ver inventario</button><button type="button" class="btn ghost" data-act="panel-nav" data-id="editor">Editar plano</button></div></div>';
    }
    const sep = cuentaSep(u.id);
    const venta = ventaActiva(u.id);
    let extra = '';
    let accions = '';
    if (u.estado === 'Disponible') {
      accions = '<div class="btn-col">' +
        btn('separar', 'sep-open', u.id, '<i class="fa-solid fa-hourglass-half"></i> Separar unidad', 'primary') +
        btn('vender', 'sale-open', u.id, '<i class="fa-solid fa-file-signature"></i> Registrar venta directa') +
        btn('crearProforma', 'proforma-open', u.id, '<i class="fa-solid fa-file-invoice"></i> Crear proforma') +
        btn('bloquearUnidad', 'block-open', u.id, '<i class="fa-solid fa-lock"></i> Bloquear temporalmente') +
        '</div>';
    } else if (u.estado === 'Separado') {
      if (sep) {
        const dias = diasHasta(sep.vence);
        extra = '<div class="notice ' + (sep.estado === 'Vencida' ? 'danger' : dias <= 2 ? 'warn' : 'info') + '">' +
          '<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> <strong>Separación ' + esc(sep.id) + '</strong><br>' +
          'Cliente: ' + esc(sep.cliente) + ' · Asesor: ' + esc(INMO.asesorName(sep.asesorId)) + '<br>' +
          'Monto: ' + money(sep.montoCents) + (sep.descuentoPct ? ' · Descuento ' + esc(sep.descuentoPct) + ' %' : '') + '<br>' +
          (sep.estado === 'Vencida' ? 'Venció el ' + fDate(sep.vence) + ' (hace ' + Math.abs(dias) + ' día' + (Math.abs(dias) === 1 ? '' : 's') + '). Decide ampliar o liberar.' : 'Vence el ' + fDate(sep.vence) + ' (' + (dias === 0 ? 'hoy' : 'en ' + dias + ' día' + (dias === 1 ? '' : 's')) + ').') + '</div>';
      }
      accions = '<div class="btn-col">' +
        btn('vender', 'sale-open', u.id, '<i class="fa-solid fa-file-signature"></i> Convertir a venta', 'primary') +
        (sep ? btn('ampliarSeparacion', 'sep-extend', sep.id, '<i class="fa-solid fa-calendar-plus"></i> Ampliar ' + pol().diasSeparacion + ' días') : '') +
        (sep ? btn('liberarSeparacion', 'sep-release', sep.id, '<i class="fa-solid fa-unlock"></i> Liberar unidad') : '') +
        btn('crearProforma', 'proforma-open', u.id, '<i class="fa-solid fa-file-invoice"></i> Crear proforma') +
        '</div>';
    } else if (u.estado === 'Vendido') {
      if (venta) {
        const rv = resumenVenta(venta);
        extra = '<div class="notice info"><i class="fa-solid fa-file-signature" aria-hidden="true"></i> <strong>Venta ' + esc(venta.id) + '</strong><br>' +
          'Comprador: ' + esc(venta.compradores.map(function (c) { return c.nombre + ' (' + c.pct + ' %)'; }).join(', ')) + '<br>' +
          'Precio de venta: ' + money(venta.precioVentaCents) + ' · ' + esc(venta.formaPago) + '<br>' +
          'Plan: ' + (rv.plan ? rv.plan.n + ' cuotas de ' + money(rv.plan.cuotaBaseCents) : '—') + ' · Saldo capital: ' + money(rv.resumen.saldoCapitalCents) + '<br>' +
          'Entrega: ' + esc(venta.entrega) + (venta.entrega === 'Entregada' && venta.excepcionEntrega ? ' (con excepción del gerente)' : '') + '</div>';
      }
      accions = '<div class="btn-col">' +
        (venta ? '<a class="btn primary sm" href="#/panel/cobranza?venta=' + encodeURIComponent(venta.id) + '"><i class="fa-solid fa-sack-dollar"></i> Ver plan y cobranza</a>' : '') +
        (venta && venta.entrega !== 'Entregada' ? btn('aprobarEntregas', 'sale-deliver', venta.id, '<i class="fa-solid fa-key"></i> Marcar entregada') : '') +
        (venta ? btn('anularVenta', 'sale-void', venta.id, '<i class="fa-solid fa-ban"></i> Anular venta', 'danger') : '') +
        '</div>';
    } else {
      extra = '<div class="notice info"><i class="fa-solid fa-lock" aria-hidden="true"></i> Unidad bloqueada por la inmobiliaria. No se puede separar ni vender mientras esté en este estado.</div>';
      accions = '<div class="btn-col">' + btn('bloquearUnidad', 'unlock-open', u.id, '<i class="fa-solid fa-unlock"></i> Liberar bloqueo') + '</div>';
    }
    return '<div class="unit-head"><p class="eyebrow">' + (pr.tipo === 'lotes' ? 'Lote' : 'Departamento') + ' · ' + esc(pr.nombre) + '</p>' +
      '<div class="unit-title"><h3>' + esc(u.codigo) + '</h3>' + INMO.badgeEstado(u.estado) + '</div></div>' +
      INMO.unitFactsHtml(u) + extra + '<div class="unit-actions">' + accions + '</div>' +
      '<p class="muted small">Precio de lista con IGV. El precio de venta queda fijo al registrarla.</p>';
  }

  /* ---------------- Unidades e importar ---------------- */
  function viewUnidades() {
    const f = UI.unidFiltros;
    const pr = proyecto(f.proyecto || UI.panelProyecto) || null;
    let list = S.unidades.slice();
    if (f.proyecto) list = list.filter(function (u) { return u.proyectoId === f.proyecto; });
    if (f.estado) list = list.filter(function (u) { return u.estado === f.estado; });
    if (f.q) list = list.filter(function (u) { return u.codigo.toLowerCase().includes(f.q.toLowerCase()); });
    const rows = list.map(function (u) {
      const p = proyecto(u.proyectoId);
      return '<tr><td><strong>' + esc(u.codigo) + '</strong></td><td>' + esc(p ? p.nombre : '') + '</td><td>' + esc(u.zona || '—') + '</td><td>' + esc(u.areaM2) + ' m²</td><td>' + money(u.precioCents) + '</td><td>' + INMO.badgeEstado(u.estado) + '</td>' +
        '<td><button type="button" class="btn ghost xs" data-act="unit-goto-plan" data-id="' + esc(u.id) + '">Ver en plano</button></td></tr>';
    }).join('');
    const res = UI.unidResult ? '<div class="notice ok">' + esc(UI.unidResult) + '</div>' : '';
    UI.unidResult = '';
    const curPr = pr || proyecto(UI.panelProyecto);
    const sample = curPr && curPr.tipo === 'lotes'
      ? 'codigo;zona;area;frente;fondo;precio;estado\nD-01;D;120;8;15;45000;Disponible\nD-02;D;120;8;15;45000;Disponible\nD-03;D;150;10;15;56250;Bloqueado'
      : 'codigo;zona;area;precio;estado\n105;Piso 1;68;186000;Disponible\n106;Piso 1;68;186000;Disponible';
    return '<div class="card pad">' +
      '<div class="panel-title"><div><p class="eyebrow">Inventario</p><h3>' + list.length + ' unidades</h3></div>' +
      '<div class="btn-row"><button type="button" class="btn ghost sm" data-act="unit-add-open"><i class="fa-solid fa-plus"></i> Agregar unidad</button>' +
      '<button type="button" class="btn ghost sm" data-act="export" data-id="inventario"><i class="fa-solid fa-file-csv"></i> Exportar inventario</button></div></div>' +
      '<div class="filters">' +
      '<label>Proyecto<select data-change="unit-filter" data-key="proyecto"><option value="">Todos</option>' + S.proyectos.map(function (p) { return '<option value="' + esc(p.id) + '"' + (f.proyecto === p.id ? ' selected' : '') + '>' + esc(p.nombre) + '</option>'; }).join('') + '</select></label>' +
      '<label>Estado<select data-change="unit-filter" data-key="estado"><option value="">Todos</option>' + Core.ESTADOS_UNIDAD.map(function (e) { return '<option' + (f.estado === e ? ' selected' : '') + '>' + e + '</option>'; }).join('') + '</select></label>' +
      '<label>Buscar código<input type="search" data-change="unit-search" value="' + esc(f.q) + '" placeholder="A-03, 201…"></label>' +
      '</div>' +
      '<div class="table-wrap"><table><thead><tr><th>Código</th><th>Proyecto</th><th>Zona / piso</th><th>Área</th><th>Precio</th><th>Estado</th><th></th></tr></thead><tbody>' + (rows || '<tr><td colspan="7" class="muted">Sin unidades con esos filtros.</td></tr>') + '</tbody></table></div>' +
      '</div>' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Carga desde Excel</p><h3>Importar unidades</h3></div></div>' + res +
      '<p class="muted small">Copia tus filas de Excel (CSV o tabulaciones) con cabecera: <code>codigo, zona, area, precio</code> y, si quieres, <code>frente, fondo, estado</code>. Las unidades nuevas se dibujan automáticamente en el plano del proyecto elegido.</p>' +
      '<form class="form-grid" data-form="units-import">' +
      '<label class="span2">Proyecto destino<select name="proyectoId" required>' + S.proyectos.map(function (p) { return '<option value="' + esc(p.id) + '"' + (UI.panelProyecto === p.id ? ' selected' : '') + '>' + esc(p.nombre) + ' (' + esc(p.tipo) + ')</option>'; }).join('') + '</select></label>' +
      '<label class="span2">Filas de tu Excel<textarea name="texto" id="import-text" rows="6" placeholder="' + esc(sample) + '"></textarea></label>' +
      '<div class="span2 btn-row"><button type="button" class="btn ghost sm" data-act="units-sample">Cargar ejemplo</button>' +
      '<button type="submit" class="btn primary sm"><i class="fa-solid fa-file-import"></i> Importar unidades</button></div>' +
      '</form></div>';
  }

  /* ---------------- Editor de plano ---------------- */
  function viewEditor() {
    const pr = proyecto(UI.panelProyecto);
    const units = S.unidades.filter(function (u) { return u.proyectoId === pr.id; });
    let u = UI.editorUnidad ? unidad(UI.editorUnidad) : null;
    if (u && u.proyectoId !== pr.id) { u = null; UI.editorUnidad = null; }
    const tabs = S.proyectos.map(function (p) {
      return '<button type="button" class="tab-btn' + (p.id === pr.id ? ' active' : '') + '" data-act="panel-proj" data-id="' + esc(p.id) + '">' + esc(p.nombre) + '</button>';
    }).join('');
    let form = '<div class="empty-panel"><span class="empty-icon"><i class="fa-solid fa-pen-ruler" aria-hidden="true"></i></span><h3>Dibuja o elige una unidad</h3>' +
      '<p class="muted">Haz clic en una zona libre del plano para crear una unidad nueva (se le asigna un código N-01, N-02…). Haz clic sobre una unidad existente para editar código, área, precio y medidas.</p></div>';
    if (u) {
      const lotes = u.tipo === 'Lote';
      form = '<form class="form-grid" data-form="editor-save" data-id="' + esc(u.id) + '">' +
        '<div class="span2 unit-title"><h3>Editar ' + esc(u.codigo) + '</h3>' + INMO.badgeEstado(u.estado) + '</div>' +
        '<label>Código<input name="codigo" value="' + esc(u.codigo) + '" required maxlength="12"></label>' +
        '<label>Zona' + (pr.tipo === 'edificio' ? ' / piso (texto libre)' : ' / manzana') + '<input name="zona" value="' + esc(u.zona || '') + '"></label>' +
        '<label>Área (m²)<input name="area" type="number" min="1" step="0.01" value="' + esc(u.areaM2) + '" required></label>' +
        '<label>Precio (S/)<input name="precio" type="number" min="100" step="100" value="' + (u.precioCents / 100) + '" required></label>' +
        (lotes ? '<label>Frente (m)<input name="frente" type="number" min="1" step="0.01" value="' + esc(u.frenteM || '') + '"></label><label>Fondo (m)<input name="fondo" type="number" min="1" step="0.01" value="' + esc(u.fondoM || '') + '"></label>' : '') +
        '<label>Posición X<input name="rx" type="number" step="1" value="' + esc(u.rect[0]) + '"></label><label>Posición Y<input name="ry" type="number" step="1" value="' + esc(u.rect[1]) + '"></label>' +
        '<label>Ancho en plano<input name="rw" type="number" min="40" step="1" value="' + esc(u.rect[2]) + '"></label><label>Alto en plano<input name="rh" type="number" min="40" step="1" value="' + esc(u.rect[3]) + '"></label>' +
        '<p class="muted small span2">El estado (' + esc(u.estado) + ') se cambia desde el plano de ventas (separar, vender, bloquear). Así se evita liberar una unidad con venta activa.</p>' +
        '<div class="span2 btn-row"><button type="submit" class="btn primary sm"><i class="fa-solid fa-floppy-disk"></i> Guardar cambios</button>' +
        (u.estado === 'Disponible' ? '<button type="button" class="btn danger sm" data-act="editor-delete" data-id="' + esc(u.id) + '"><i class="fa-solid fa-trash"></i> Eliminar unidad</button>' : '') +
        '</div></form>';
    }
    return '<div class="tabs-row">' + tabs + '<span class="pill">Clic en el plano para dibujar</span></div>' +
      '<div class="plan-layout">' +
      '<div class="plan-panel card"><div class="panel-title"><div><p class="eyebrow">Editor de plano</p><h3>' + esc(pr.nombre) + ' · ' + units.length + ' unidades</h3></div></div>' +
      '<div class="plan-canvas plan-editor">' + INMO.planSvg(pr, { act: 'editor-select', editor: true, selectedId: u ? u.id : null }) + '</div>' +
      '<p class="muted small"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> En el piloto real se sube el plano del arquitecto (PDF/DWG convertido a imagen) como fondo. Esta demo dibuja sobre un plano base referencial y guarda cada rectángulo como unidad.</p></div>' +
      '<aside class="unit-panel card" aria-live="polite">' + form + '</aside></div>';
  }

  /* ---------------- Escenas y medidas ---------------- */
  function viewEscenas() {
    const groups = gruposEscenas();
    if (!UI.escenasRec || !groups.some(function (g) { return g.key === UI.escenasRec; })) UI.escenasRec = groups[0] ? groups[0].key : null;
    const group = groups.find(function (g) { return g.key === UI.escenasRec; });
    if (!group) return '<div class="card pad"><p class="muted">No hay recorridos configurados.</p></div>';
    if (!UI.escenaEdit || !group.escenas.some(function (e) { return e.id === UI.escenaEdit; })) UI.escenaEdit = group.escenas[0] ? group.escenas[0].id : null;
    const scene = group.escenas.find(function (e) { return e.id === UI.escenaEdit; }) || null;
    const tabs = groups.map(function (g) {
      return '<a class="tab-btn' + (g.key === group.key ? ' active' : '') + '" href="#/panel/escenas?rec=' + encodeURIComponent(g.key) + '">' + esc(g.nombre) + '</a>';
    }).join('');
    const pruebaUnit = group.tipo === 'unidad' ? group.unit.id : (S.unidades.find(function (u) { return u.modeloId === group.model.id; }) || {}).id;

    const scenesRows = group.escenas.map(function (e) {
      const pano = INMO.PANOS[e.panorama] ? INMO.PANOS[e.panorama].nombre : e.panorama;
      return '<tr' + (scene && scene.id === e.id ? ' class="row-active"' : '') + '>' +
        '<td><strong>' + esc(e.nombre) + '</strong></td><td>' + esc(e.tipo) + '</td><td>' + esc(pano) + '</td>' +
        '<td>' + (e.hotspots || []).length + ' puntos</td>' +
        '<td><label class="switch"><input type="checkbox" data-change="scene-publish" data-id="' + esc(e.id) + '"' + (e.publicada !== false ? ' checked' : '') + '><span>Visible</span></label></td>' +
        '<td class="row-actions"><button type="button" class="btn ghost xs" data-act="scene-select" data-id="' + esc(e.id) + '">Editar puntos</button>' +
        (e.publicada !== false && pruebaUnit ? '<a class="btn ghost xs" href="#/web/recorrido/' + encodeURIComponent(pruebaUnit) + '?e=' + encodeURIComponent(e.id) + '">Probar</a>' : '') + '</td></tr>';
    }).join('');

    let editorHtml = '';
    if (scene) {
      const hotRows = (scene.hotspots || []).map(function (h) {
        const destino = h.tipo === 'ir' ? (group.escenas.find(function (x) { return x.id === h.destino; }) || {}).nombre || h.destino : h.valor;
        return '<tr><td><strong>' + esc(h.label) + '</strong></td><td>' + esc(h.tipo) + '</td><td>' + esc(destino || '') + '</td><td>(' + esc(h.x) + ', ' + esc(h.y) + ')</td>' +
          '<td><button type="button" class="btn danger xs" data-act="hotspot-delete" data-id="' + esc(h.id) + '">Quitar</button></td></tr>';
      }).join('');
      const otros = group.escenas.filter(function (x) { return !scene || x.id !== scene.id; });
      editorHtml = '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Puntos de la escena</p><h3>' + esc(scene.nombre) + '</h3></div><span class="pill">' + (scene.hotspots || []).length + ' puntos</span></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Etiqueta</th><th>Tipo</th><th>Valor / destino</th><th>Posición</th><th></th></tr></thead><tbody>' + (hotRows || '<tr><td colspan="5" class="muted">Esta escena aún no tiene puntos.</td></tr>') + '</tbody></table></div>' +
        '<form class="form-grid compact-form" data-form="hotspot-add" data-id="' + esc(scene.id) + '">' +
        '<label>Etiqueta<input name="label" required maxlength="40" placeholder="Cama 1.50 × 1.90 m"></label>' +
        '<label>Tipo<select name="tipo"><option value="medida">Medida del ambiente</option><option value="mueble">Mueble</option><option value="ir">Ir a otra escena</option></select></label>' +
        '<label>Valor (medida o mueble)<input name="valor" maxlength="120" placeholder="Cama: 1.50 m × 1.90 m"></label>' +
        '<label>Escena destino (si es «ir»)<select name="destino"><option value="">—</option>' + otros.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.nombre) + '</option>'; }).join('') + '</select></label>' +
        '<label>X (0 a 1600)<input name="x" type="number" min="0" max="1600" step="1" value="800" required></label>' +
        '<label>Y (0 a 700)<input name="y" type="number" min="0" max="700" step="1" value="350" required></label>' +
        '<div class="span2"><button type="submit" class="btn primary sm"><i class="fa-solid fa-plus"></i> Agregar punto</button> <span class="muted small">Las etiquetas visibles del recorrido se actualizan al instante.</span></div>' +
        '</form></div>';
    }

    let medidasHtml = '';
    if (group.tipo === 'modelo') {
      const m = group.model;
      medidasHtml = '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Medidas del modelo</p><h3>Ambientes de ' + esc(m.nombre) + '</h3></div><span class="pill">' + esc(m.areaTotalM2) + ' m² totales</span></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Ambiente</th><th>Ancho</th><th>Fondo</th><th>Alto</th><th>Área</th></tr></thead><tbody>' +
        m.ambientes.map(function (a) {
          return '<tr><td><strong>' + esc(a.nombre) + '</strong></td><td>' + a.anchoM.toFixed(2) + ' m</td><td>' + a.profundoM.toFixed(2) + ' m</td><td>' + a.altoM.toFixed(2) + ' m</td><td>' + (a.anchoM * a.profundoM).toFixed(2) + ' m²</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<form class="form-grid compact-form" data-form="room-add" data-id="' + esc(m.id) + '">' +
        '<label>Nuevo ambiente<input name="nombre" required maxlength="40" placeholder="Dormitorio 2"></label>' +
        '<label>Ancho (m)<input name="ancho" type="number" min="0.5" step="0.01" value="2.80" required></label>' +
        '<label>Fondo (m)<input name="fondo" type="number" min="0.5" step="0.01" value="2.60" required></label>' +
        '<label>Alto (m)<input name="alto" type="number" min="1" step="0.01" value="2.50" required></label>' +
        '<div class="span2"><button type="submit" class="btn ghost sm"><i class="fa-solid fa-plus"></i> Agregar ambiente y medida</button></div></form></div>';
    } else {
      const u = group.unit;
      const l = u.linderos || {};
      medidasHtml = '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Medidas del lote</p><h3>' + esc(u.codigo) + ' · ' + esc(u.areaM2) + ' m²</h3></div><span class="pill">Frente ' + esc(u.frenteM) + ' m · Fondo ' + esc(u.fondoM) + ' m</span></div>' +
        '<form class="form-grid compact-form" data-form="lindero-save" data-id="' + esc(u.id) + '">' +
        '<label>Frente (calle)<input name="frente" value="' + esc(l.frente || '') + '" maxlength="60"></label>' +
        '<label>Fondo<input name="fondo" value="' + esc(l.fondo || '') + '" maxlength="60"></label>' +
        '<label>Izquierda<input name="izquierda" value="' + esc(l.izquierda || '') + '" maxlength="60"></label>' +
        '<label>Derecha<input name="derecha" value="' + esc(l.derecha || '') + '" maxlength="60"></label>' +
        '<div class="span2"><button type="submit" class="btn primary sm">Guardar linderos</button> <span class="muted small">Las medidas numéricas (frente, fondo, área) se editan en el Editor de plano.</span></div></form></div>';
    }

    return '<div class="tabs-row wrap">' + tabs + '</div>' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Recorrido seleccionado</p><h3>' + esc(group.nombre) + '</h3></div></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Escena</th><th>Tipo</th><th>Panorama</th><th>Puntos</th><th>Publicada</th><th></th></tr></thead><tbody>' + (scenesRows || '<tr><td colspan="6" class="muted">Aún no hay escenas. Agrega la primera abajo.</td></tr>') + '</tbody></table></div>' +
      '<form class="form-grid compact-form" data-form="scene-add" data-id="' + esc(group.key) + '">' +
      '<label>Nueva escena<input name="nombre" required maxlength="40" placeholder="Dormitorio 2"></label>' +
      '<label>Tipo<select name="tipo"><option>Render</option><option>Foto real</option></select></label>' +
      '<label>Panorama base<select name="panorama">' + Object.keys(INMO.PANOS).map(function (k) { return '<option value="' + esc(k) + '">' + esc(INMO.PANOS[k].nombre) + '</option>'; }).join('') + '</select></label>' +
      '<label class="check-line"><input type="checkbox" name="publicada" checked> Publicar en la web</label>' +
      '<div class="span2"><button type="submit" class="btn primary sm"><i class="fa-solid fa-plus"></i> Agregar escena</button> <span class="muted small">La demo usa panoramas ilustrativos propios; en el piloto se suben fotos 360 (WebP en dos tamaños).</span></div>' +
      '</form></div>' + (editorHtml ? editorHtml : '') + medidasHtml;
  }

  /* ---------------- Prospectos ---------------- */
  function prospectosVisibles() {
    let list = S.prospectos.slice();
    if (session.rol === 'Asesor') list = list.filter(function (p) { return p.asesorId === session.asesorId; });
    return list.sort(function (a, b) { return String(a.proximaAccion || '').localeCompare(String(b.proximaAccion || '')); });
  }

  function viewProspectos() {
    const list = prospectosVisibles();
    const hoy = today();
    const total = S.prospectos.length || 1;
    const sep = S.prospectos.filter(function (p) { return p.estado === 'Separado'; }).length;
    const porAtender = list.filter(function (p) { return p.proximaAccion && p.proximaAccion <= hoy && !['Perdido', 'Separado'].includes(p.estado); }).length;
    const puedeGestionar = ['Asesor', 'Jefe de ventas', 'Gerente'].includes(session.rol);
    const cards = list.map(function (p) {
      const atrasado = p.proximaAccion && p.proximaAccion <= hoy && !['Perdido', 'Separado'].includes(p.estado);
      const assign = ['Jefe de ventas', 'Gerente'].includes(session.rol)
        ? '<select class="select-sm" data-change="prospect-assign" data-id="' + esc(p.id) + '" aria-label="Asignar asesor">' + S.asesores.map(function (a) { return '<option value="' + esc(a.id) + '"' + (p.asesorId === a.id ? ' selected' : '') + '>' + esc(a.nombre) + '</option>'; }).join('') + '</select>'
        : esc(INMO.asesorName(p.asesorId));
      const unidadTxt = p.unidadId && unidad(p.unidadId) ? unidad(p.unidadId).codigo + ' · ' + money(unidad(p.unidadId).precioCents) : 'Sin unidad';
      return '<article class="prospect-card">' +
        '<div class="prospect-top"><div><h3>' + esc(p.nombre) + '</h3><p class="muted small">' + esc(p.interes || '') + ' · <strong>' + esc(unidadTxt) + '</strong></p></div>' + INMO.badgeEstado(p.estado) + '</div>' +
        '<div class="prospect-meta"><span><i class="fa-solid fa-comment-dots" aria-hidden="true"></i> ' + esc(p.origen) + '</span><span><i class="fa-solid fa-phone" aria-hidden="true"></i> ' + esc(p.whatsapp) + '</span><span><i class="fa-solid fa-user" aria-hidden="true"></i> ' + assign + '</span></div>' +
        '<p class="small ' + (atrasado ? 'text-danger' : 'muted') + '"><i class="fa-solid fa-calendar-day" aria-hidden="true"></i> Próxima acción: <strong>' + (p.proximaAccion ? fDate(p.proximaAccion) : 'sin fecha') + '</strong>' + (p.seguimientos && p.seguimientos.length ? ' · ' + p.seguimientos.length + ' seguimiento(s)' : '') + '</p>' +
        (p.seguimientos && p.seguimientos.length ? '<p class="muted small last-note">Última nota: ' + esc(p.seguimientos[p.seguimientos.length - 1].nota) + '</p>' : '') +
        (puedeGestionar ? '<div class="btn-row"><button type="button" class="btn ghost sm" data-act="prospect-call" data-id="' + esc(p.id) + '"><i class="fa-solid fa-pen"></i> Registrar llamada</button></div>' : '') +
        '</article>';
    }).join('');
    return '<div class="kpi-grid four">' +
      '<div class="card kpi-card tone-info"><span class="kpi-label">Prospectos</span><strong class="kpi-value">' + S.prospectos.length + '</strong><span class="kpi-sub">' + (session.rol === 'Asesor' ? list.length + ' asignados a ti' : 'todos los asesores') + '</span></div>' +
      '<div class="card kpi-card tone-warn"><span class="kpi-label">Por atender hoy</span><strong class="kpi-value">' + porAtender + '</strong><span class="kpi-sub">llamada para hoy o atrasada</span></div>' +
      '<div class="card kpi-card tone-ok"><span class="kpi-label">Llegaron a separación</span><strong class="kpi-value">' + Math.round(sep / total * 100) + '%</strong><span class="kpi-sub">' + sep + ' de ' + S.prospectos.length + ' interesados</span></div>' +
      '<div class="card kpi-card tone-info"><span class="kpi-label">Origen principal</span><strong class="kpi-value">' + esc(origenTop()) + '</strong><span class="kpi-sub">de dónde vienen los interesados</span></div>' +
      '</div>' +
      '<div class="panel-title"><div><p class="eyebrow">Seguimiento</p><h3>' + list.length + ' prospecto(s)</h3></div>' +
      (puedeGestionar ? '<button type="button" class="btn primary sm" data-act="prospect-add-open"><i class="fa-solid fa-plus"></i> Registrar interesado</button>' : '<span class="pill">Solo lectura para tu rol</span>') + '</div>' +
      (cards ? '<div class="prospect-grid">' + cards + '</div>' : '<div class="card pad"><p class="muted">No hay prospectos para tu usuario.</p></div>');
  }

  function origenTop() {
    const counts = {};
    S.prospectos.forEach(function (p) { counts[p.origen] = (counts[p.origen] || 0) + 1; });
    const keys = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    return keys.length ? keys[0] : '—';
  }

  /* ---------------- Proformas ---------------- */
  function viewProformas() {
    const rows = S.proformas.slice().reverse().map(function (pr) {
      const u = unidad(pr.unidadId);
      const p = proyecto(pr.proyectoId);
      return '<tr><td><strong>' + esc(pr.codigo) + '</strong></td><td>' + fDate(pr.fecha) + '</td><td>' + esc(pr.cliente) + '</td>' +
        '<td>' + esc(u ? u.codigo : '—') + ' · ' + esc(p ? p.nombre : '') + '</td><td>' + money(pr.precioVentaCents) + '</td>' +
        '<td>' + esc(pr.formaPago) + ' · ' + esc(pr.n) + ' cuotas</td><td>' + fDate(pr.vence) + '</td>' +
        '<td class="row-actions"><button type="button" class="btn primary xs" data-act="proforma-print" data-id="' + esc(pr.id) + '"><i class="fa-solid fa-print"></i> Imprimir / PDF</button></td></tr>';
    }).join('');
    return '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Documentos para el cliente</p><h3>Proformas emitidas</h3></div>' +
      '<button type="button" class="btn primary sm" data-act="proforma-new"><i class="fa-solid fa-plus"></i> Nueva proforma</button></div>' +
      '<p class="muted small">La proforma congela precio, inicial y cuotas por los días de vigencia configurados. Se imprime o guarda como PDF desde el navegador. No es un contrato.</p>' +
      '<div class="table-wrap"><table><thead><tr><th>Código</th><th>Fecha</th><th>Cliente</th><th>Unidad</th><th>Precio</th><th>Plan</th><th>Vigencia</th><th></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="8" class="muted">Aún no hay proformas.</td></tr>') + '</tbody></table></div></div>';
  }

  function printHtml(pr) {
    const p = proyecto(pr.proyectoId);
    const u = unidad(pr.unidadId);
    const emp = S.empresa;
    const cuotasRows = (pr.cuotas || []).map(function (c) {
      return '<tr><td>' + c.n + '</td><td>' + fDate(c.fecha) + '</td><td>' + Core.formatSoles(c.capitalCents) + '</td><td>' + Core.formatSoles(c.interesCents) + '</td><td><strong>' + Core.formatSoles(c.cuotaCents) + '</strong></td></tr>';
    }).join('');
    return '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Proforma ' + esc(pr.codigo) + '</title>' +
      '<style>body{font-family:Georgia,"Times New Roman",serif;color:#1c2733;margin:34px;line-height:1.45}h1{font-size:26px;margin:0}h2{font-size:17px;margin:22px 0 8px;border-bottom:1.5px solid #1c2733;padding-bottom:5px}.head{display:flex;justify-content:space-between;border-bottom:2px solid #1c2733;padding-bottom:14px}.brand{font:700 12px Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#1d6b5a}.muted{color:#566575;font-size:12px}.row{display:flex;gap:28px;margin-top:14px}.row>div{flex:1}table{width:100%;border-collapse:collapse;font:12px Arial,sans-serif;margin-top:8px}th,td{border-bottom:1px solid #d7dde3;padding:6px 6px;text-align:left}th{background:#f2f5f2}.tot{font:700 14px Arial,sans-serif;margin-top:12px}.box{background:#f6f8f4;border:1px solid #d7e2d8;padding:12px 14px;margin-top:14px;font:12px Arial,sans-serif}.sign{display:flex;gap:40px;margin-top:54px}.sign div{flex:1;border-top:1px solid #1c2733;padding-top:8px;font:12px Arial,sans-serif;text-align:center}.foot{margin-top:34px;font:10px Arial,sans-serif;color:#6b7785}</style></head><body>' +
      '<div class="head"><div><div class="brand">' + esc(emp.nombre) + '</div><h1>Proforma ' + esc(pr.codigo) + '</h1><p class="muted">' + esc(emp.direccion || emp.ciudad || '') + ' · RUC ' + esc(emp.ruc) + ' · WhatsApp ' + esc(emp.telefono) + '</p></div>' +
      '<div style="text-align:right"><p class="muted">Fecha: ' + fDate(pr.fecha) + '<br>Vigente hasta: <strong>' + fDate(pr.vence) + '</strong></p></div></div>' +
      '<div class="row"><div><h2>Cliente</h2><p>' + esc(pr.cliente) + '</p></div><div><h2>Unidad</h2><p><strong>' + esc(p ? p.nombre : '') + '</strong><br>' + esc(u ? u.codigo : '') + ' · ' + esc(u ? u.areaM2 : '') + ' m² · ' + esc(p ? p.ubicacion : '') + '</p></div></div>' +
      '<h2>Condiciones económicas</h2><table><tr><th>Precio de lista</th><td>' + Core.formatSoles(pr.precioListaCents) + '</td><th>Descuento</th><td>' + esc(pr.descuentoPct) + ' %</td></tr><tr><th>Precio de venta</th><td><strong>' + Core.formatSoles(pr.precioVentaCents) + '</strong></td><th>Forma de pago</th><td>' + esc(pr.formaPago) + '</td></tr><tr><th>Inicial</th><td>' + Core.formatSoles(pr.inicialCents) + ' (' + esc(pr.inicialPct) + ' %)</td><th>Saldo financiado</th><td>' + Core.formatSoles(pr.saldoCents) + '</td></tr><tr><th>Plazo</th><td>' + esc(pr.n) + ' cuotas meses</td><th>TEA referencial</th><td>' + esc(pr.teaPct) + ' %</td></tr></table>' +
      (cuotasRows ? '<h2>Plan de pagos</h2><table><thead><tr><th>#</th><th>Vencimiento</th><th>Capital</th><th>Interés</th><th>Cuota</th></tr></thead><tbody>' + cuotasRows + '</tbody></table><p class="tot">Total a pagar: ' + Core.formatSoles(pr.inicialCents + pr.totalPagarCents) + ' (intereses ' + Core.formatSoles(pr.totalInteresesCents) + ')</p>' : '<p class="tot">Pago al contado: ' + Core.formatSoles(pr.inicialCents) + '</p>') +
      '<div class="box"><strong>Notas:</strong> ' + esc(pr.notas || 'Precio sujeto a disponibilidad de la unidad. La separación confirma la reserva.') + '</div>' +
      '<div class="sign"><div>Asesor: ' + esc(INMO.asesorName(pr.asesorId)) + '</div><div>Cliente: ' + esc(pr.cliente) + '</div></div>' +
      '<p class="foot">Documento informativo generado por el sistema inmobiliario de SBM TECH en modo demostración. No constituye contrato de compraventa. Los intereses y la mora son referenciales y deben ser confirmados por el contador de la inmobiliaria.</p>' +
      '</body></html>';
  }

  function abrirImpresion(html) {
    const w = window.open('', '_blank');
    if (!w) { INMO.toast('El navegador bloqueó la ventana emergente. Permite ventanas emergentes para imprimir.', 'error'); return; }
    w.document.open();
    w.document.write(html);
    w.document.close();
    setTimeout(function () { try { w.focus(); w.print(); } catch (e) { /* el usuario puede imprimir manualmente */ } }, 380);
  }

  /* ---------------- Separaciones y ventas ---------------- */
  function viewVentas() {
    const hoy = today();
    const seps = S.separaciones.slice().sort(function (a, b) { return String(a.vence).localeCompare(String(b.vence)); });
    const sepRows = seps.map(function (s) {
      const u = unidad(s.unidadId);
      const activa = ['Activa', 'Vencida'].includes(s.estado);
      const dias = diasHasta(s.vence);
      const estadoTxt = s.estado === 'Activa' ? (dias < 0 ? 'Vencida' : dias <= 2 ? 'Por vencer' : 'Activa') : s.estado;
      const acc = activa
        ? btn('vender', 'sale-open', s.unidadId, 'A venta') + ' ' + btn('ampliarSeparacion', 'sep-extend', s.id, 'Ampliar') + ' ' + btn('liberarSeparacion', 'sep-release', s.id, 'Liberar', 'danger')
        : '<span class="muted small">Cerrada</span>';
      return '<tr class="' + (activa && (estadoTxt === 'Vencida' || estadoTxt === 'Por vencer') ? 'row-warn' : '') + '"><td><strong>' + esc(s.id) + '</strong></td><td>' + esc(u ? u.codigo : '—') + '</td><td>' + esc(s.cliente) + '</td><td>' + esc(INMO.asesorName(s.asesorId)) + '</td><td>' + money(s.montoCents) + '</td><td>' + fDate(s.vence) + '</td>' +
        '<td>' + INMO.badgeEstado(estadoTxt) + (s.estado === 'Activa' ? ' <span class="muted small">(' + (dias === 0 ? 'hoy' : dias > 0 ? 'en ' + dias + 'd' : 'vencida') + ')</span>' : '') + '</td><td class="row-actions">' + acc + '</td></tr>';
    }).join('');

    const ventasRows = S.ventas.slice().reverse().map(function (v) {
      const u = unidad(v.unidadId);
      const p = proyecto(v.proyectoId);
      const rv = resumenVenta(v);
      const compradores = v.compradores.map(function (c) { return c.nombre + ' (' + c.pct + '%)'; }).join(', ');
      const acc = v.estado === 'Vigente'
        ? '<a class="btn primary xs" href="#/panel/cobranza?venta=' + encodeURIComponent(v.id) + '">Plan</a> ' +
          (v.entrega !== 'Entregada' ? btn('aprobarEntregas', 'sale-deliver', v.id, 'Entregar') + ' ' : '') +
          btn('anularVenta', 'sale-void', v.id, 'Anular', 'danger')
        : '<span class="muted small">' + esc(v.motivoAnulacion || 'Anulada') + '</span>';
      return '<tr><td><strong>' + esc(v.id) + '</strong></td><td>' + esc(u ? u.codigo : '—') + ' · ' + esc(p ? p.nombre : '') + '</td><td>' + esc(compradores) + '</td>' +
        '<td>' + money(v.precioVentaCents) + '<br><span class="muted small">' + esc(v.formaPago) + ' · ' + esc(v.planId) + '</span></td><td>' + esc(INMO.asesorName(v.asesorId)) + '</td>' +
        '<td>' + INMO.badgeEstado(v.estado) + (v.entrega === 'Entregada' ? '<br>' + INMO.badgeEstado('Entregada') : '') + (v.contrato ? '<br><span class="muted small">Contrato cargado</span>' : '<br><span class="text-danger small">Sin contrato</span>') + '</td>' +
        '<td>' + money(rv.resumen.saldoCapitalCents) + (rv.vencidas ? '<br><span class="text-danger small">' + rv.vencidas + ' vencida(s)</span>' : '') + '</td><td class="row-actions">' + acc + '</td></tr>';
    }).join('');

    const creditoRows = S.ventas.filter(function (v) { return v.estado === 'Vigente' && v.credito; }).map(function (v) {
      const u = unidad(v.unidadId);
      const c = v.credito;
      const estados = ['Por evaluar', 'Documentos completos', 'En evaluación', 'Aprobado', 'Observado', 'Rechazado', 'Desembolsado'];
      const puede = INMO.permiso('vender') || INMO.permiso('aprobarDescuento') || INMO.permiso('registrarPago');
      return '<tr><td><strong>' + esc(v.id) + '</strong> · ' + esc(u ? u.codigo : '') + '</td><td>' + esc(c.banco || 'Por definir') + '</td><td>' + money(c.montoCents) + '</td>' +
        '<td>' + (puede ? '<select class="select-sm" data-change="credito-estado" data-id="' + esc(v.id) + '" aria-label="Estado del crédito">' + estados.map(function (e) { return '<option' + (c.estado === e ? ' selected' : '') + '>' + e + '</option>'; }).join('') + '</select>' : INMO.badgeEstado(c.estado)) + '</td>' +
        '<td>' + (c.proximaFecha ? fDate(c.proximaFecha) : '—') + '</td><td class="muted small">' + esc(c.observacion || c.contacto || '') + '</td></tr>';
    }).join('');

    const aprobPend = S.aprobaciones.filter(function (a) { return a.estado === 'Pendiente'; });
    const aprobHist = S.aprobaciones.filter(function (a) { return a.estado !== 'Pendiente'; }).slice(0, 5);
    const aprobHtml = (aprobPend.length ? aprobPend.map(function (a) {
      const d = a.detalle || {};
      const u = unidad(d.unidadId);
      return '<div class="approval-card"><div><p class="eyebrow">Aprobación ' + esc(a.id) + ' · ' + esc(a.tipo) + '</p>' +
        '<strong>' + esc(u ? u.codigo : (d.unidadId || '')) + ' · ' + esc(d.cliente || '') + ' · descuento ' + esc(d.descuentoPct) + ' %</strong>' +
        '<p class="muted small">Solicita ' + esc(a.solicitadoPor) + ' (' + esc(a.rolSolicitante) + ') · ' + fDate(a.fecha) + ' · ' + esc(d.mensaje || '') + '</p></div>' +
        '<div class="btn-row">' + btn('aprobarDescuento', 'aprob-approve', a.id, 'Aprobar', 'primary') + btn('aprobarDescuento', 'aprob-reject', a.id, 'Rechazar', 'danger') + '</div></div>';
    }).join('') : '<p class="muted small">No hay aprobaciones pendientes.</p>') +
      (aprobHist.length ? '<ul class="mini-list">' + aprobHist.map(function (a) { return '<li><strong>' + esc(a.id) + '</strong> · ' + esc(a.tipo) + ' · ' + INMO.badgeEstado(a.estado) + ' <span class="muted small">' + esc(a.respuestaPor ? 'por ' + a.respuestaPor + ' · ' + fDate(a.respuestaFecha || a.fecha) : '') + '</span></li>'; }).join('') + '</ul>' : '');

    return '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Aprobaciones</p><h3>Decisiones del gerente</h3></div></div>' + aprobHtml + '</div>' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Separaciones</p><h3>' + S.separaciones.length + ' registradas</h3></div></div>' +
      '<div class="table-wrap"><table><thead><tr><th>ID</th><th>Unidad</th><th>Cliente</th><th>Asesor</th><th>Monto</th><th>Vence</th><th>Estado</th><th></th></tr></thead><tbody>' + (sepRows || '<tr><td colspan="8" class="muted">Sin separaciones.</td></tr>') + '</tbody></table></div>' +
      '<p class="muted small">Al vencer una separación no se libera sola: queda «Vencida» y una persona decide ampliar o liberar.</p></div>' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Ventas</p><h3>' + S.ventas.length + ' registradas</h3></div></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Venta</th><th>Unidad</th><th>Compradores</th><th>Precio y plan</th><th>Asesor</th><th>Estado</th><th>Saldo capital</th><th></th></tr></thead><tbody>' + (ventasRows || '<tr><td colspan="8" class="muted">Sin ventas.</td></tr>') + '</tbody></table></div></div>' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Crédito hipotecario</p><h3>Seguimiento de trámites</h3></div></div>' +
      (creditoRows ? '<div class="table-wrap"><table><thead><tr><th>Venta</th><th>Banco</th><th>Monto</th><th>Estado</th><th>Próxima fecha</th><th>Nota</th></tr></thead><tbody>' + creditoRows + '</tbody></table></div>' : '<p class="muted small">Ninguna venta vigente tiene crédito hipotecario.</p>') +
      '<p class="muted small">Si el banco rechaza, se puede simular otra forma de pago (contado o financiamiento directo) y refinanciar la venta.</p></div>';
  }

  /* ---------------- Cobranza ---------------- */
  function viewCobranza() {
    const cob = resumenCobranza();
    const vigentes = ventasVigentes();
    let venta = vigentes.find(function (v) { return v.id === UI.cobranzaVenta; });
    if (!venta) { venta = vigentes[0] || null; if (venta) UI.cobranzaVenta = venta.id; }
    const resumenHtml = '<div class="kpi-grid four">' +
      '<div class="card kpi-card tone-info"><span class="kpi-label">Por cobrar</span><strong class="kpi-value">' + money(cob.porCobrar) + '</strong><span class="kpi-sub">capital + intereses pendientes</span></div>' +
      '<div class="card kpi-card tone-danger"><span class="kpi-label">Vencido + mora</span><strong class="kpi-value">' + money(cob.vencido) + '</strong><span class="kpi-sub">' + cob.vencidas.length + ' cuota(s) vencida(s)</span></div>' +
      '<div class="card kpi-card tone-ok"><span class="kpi-label">Cobrado este mes</span><strong class="kpi-value">' + money(cob.cobradoMes) + '</strong><span class="kpi-sub">total histórico ' + money(cob.cobradoTotal) + '</span></div>' +
      '<div class="card kpi-card tone-warn"><span class="kpi-label">Vencen en 7 días</span><strong class="kpi-value">' + money(cob.semana.reduce(function (a, x) { return a + x.saldo; }, 0)) + '</strong><span class="kpi-sub">' + cob.semana.length + ' cuota(s) próximas</span></div></div>';

    const vencidasHtml = cob.vencidas.length
      ? '<div class="table-wrap"><table><thead><tr><th>Venta</th><th>Unidad</th><th>Cuota</th><th>Vence</th><th>Atraso</th><th>Saldo</th><th>Mora hoy</th><th></th></tr></thead><tbody>' +
        cob.vencidas.slice(0, 8).map(function (x) {
          const u = unidad(x.venta.unidadId);
          return '<tr><td>' + esc(x.venta.id) + '</td><td>' + esc(u ? u.codigo : '') + '</td><td>#' + x.cuota.n + '</td><td>' + fDate(x.cuota.fecha) + '</td><td class="text-danger">' + x.dias + ' días</td><td>' + money(x.saldo) + '</td><td>' + money(x.mora) + '</td>' +
            '<td><button type="button" class="btn ghost xs" data-act="cobranza-ver" data-id="' + esc(x.venta.id) + '">Abrir plan</button></td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<p class="muted small">Sin cuotas vencidas.</p>';

    const semanaHtml = cob.semana.length
      ? '<ul class="mini-list">' + cob.semana.slice(0, 10).map(function (x) {
        const u = unidad(x.venta.unidadId);
        return '<li><strong>' + esc(x.venta.id) + ' · ' + esc(u ? u.codigo : '') + '</strong> · cuota #' + x.cuota.n + ' · ' + money(x.saldo) + ' · vence ' + fDate(x.cuota.fecha) + ' <span class="muted small">(' + (x.dias === 0 ? 'hoy' : 'en ' + x.dias + ' día' + (x.dias === 1 ? '' : 's')) + ')</span> <button type="button" class="btn ghost xs" data-act="cobranza-ver" data-id="' + esc(x.venta.id) + '">Ver</button></li>';
      }).join('') + '</ul>'
      : '<p class="muted small">No hay cuotas por vencer en los próximos 7 días.</p>';

    let planHtml = '<div class="card pad"><p class="muted">No hay ventas vigentes para cobrar.</p></div>';
    if (venta) {
      const rv = resumenVenta(venta);
      const plan = rv.plan;
      const cuotasRows = rv.cuotas.map(function (c) {
        const estado = Core.estadoCuota(c, today());
        const saldo = Math.max(0, c.capitalCents - c.pagadoCapitalCents) + Math.max(0, c.interesCents - c.pagadoInteresCents);
        const pagado = (c.pagadoCapitalCents || 0) + (c.pagadoInteresCents || 0);
        const mora = estado === 'Vencida' ? Core.moraCuota(c, today(), pol().moraMensualPct) : 0;
        return '<tr class="' + (estado === 'Vencida' ? 'row-danger' : estado === 'Por vencer' ? 'row-warn' : '') + '"><td>' + c.n + '</td><td>' + fDate(c.fecha) + '</td><td>' + money(c.capitalCents) + '</td><td>' + money(c.interesCents) + '</td><td><strong>' + money(c.cuotaCents) + '</strong></td>' +
          '<td>' + money(pagado) + (c.pagadoMoraCents ? '<br><small class="muted">mora ' + money(c.pagadoMoraCents) + '</small>' : '') + '</td><td>' + money(saldo) + '</td><td>' + (mora ? '<span class="text-danger">' + money(mora) + '</span>' : '—') + '</td><td>' + INMO.badgeEstado(estado) + '</td></tr>';
      }).join('');
      const pagos = S.pagos.filter(function (p) { return p.ventaId === venta.id; }).slice().reverse();
      const pagosRows = pagos.map(function (p) {
        const anulado = p.estado === 'Anulado';
        return '<tr class="' + (anulado ? 'row-muted' : '') + '"><td><strong>' + esc(p.id) + '</strong></td><td>' + fDate(p.fecha) + '</td><td>' + money(p.montoCents) + '</td><td>' + esc(p.metodo || '') + '</td><td>' + esc(p.comprobante || '—') + '</td>' +
          '<td>' + (anulado ? INMO.badgeEstado('Anulado') + ' <span class="muted small">' + esc(p.motivo || '') + '</span>' : INMO.badgeEstado('Vigente')) + '</td>' +
          '<td class="row-actions">' + (!anulado ? btn('anularPago', 'pago-void', p.id, 'Anular pago', 'danger') : '') + '</td></tr>';
      }).join('');
      const pagadoPct = plan && plan.saldoCents > 0 ? Math.min(100, Math.round((plan.saldoCents - rv.resumen.saldoCapitalCents) / plan.saldoCents * 100)) : 0;
      planHtml = '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Plan de pagos</p><h3>' + esc(venta.id) + ' · ' + esc(unidad(venta.unidadId) ? unidad(venta.unidadId).codigo : '') + ' · ' + esc(venta.compradores.map(function (c) { return c.nombre; }).join(', ')) + '</h3></div>' +
        '<label class="head-select"><span>Venta</span><select data-change="cobranza-venta">' + vigentes.map(function (v) { return '<option value="' + esc(v.id) + '"' + (v.id === venta.id ? ' selected' : '') + '>' + esc(v.id) + ' · ' + esc(unidad(v.unidadId) ? unidad(v.unidadId).codigo : '') + '</option>'; }).join('') + '</select></label></div>' +
        '<div class="plan-summary"><div><span>Precio de venta</span><strong>' + money(venta.precioVentaCents) + '</strong></div><div><span>Inicial</span><strong>' + money(venta.inicialCents) + '</strong></div>' +
        '<div><span>Plan</span><strong>' + (plan ? esc(plan.tipo) + ' · ' + plan.n + ' cuotas · TEA ' + plan.teaPct + ' %' + (plan.teaPct === 0 ? ' (sin interés)' : '') : '—') + '</strong></div>' +
        '<div><span>Saldo capital</span><strong>' + money(rv.resumen.saldoCapitalCents) + '</strong></div><div><span>Vencido + mora</span><strong class="' + (rv.vencido ? 'text-danger' : '') + '">' + money(rv.vencido) + '</strong></div></div>' +
        (plan ? '<div class="progress" role="progressbar" aria-valuenow="' + pagadoPct + '" aria-valuemin="0" aria-valuemax="100" aria-label="Avance de pago de capital"><span style="width:' + pagadoPct + '%"></span></div><p class="muted small">' + pagadoPct + '% del capital pagado · ' + rv.pagadas + ' de ' + rv.total + ' cuotas pagadas · ' + (rv.proxima ? 'próxima: cuota #' + rv.proxima.cuota.n + ' (' + money(rv.proxima.saldo) + ', ' + rv.proxima.estado.toLowerCase() + ')' : 'plan cancelado') + '</p>' : '') +
        '<div class="btn-row"><button type="button" class="btn primary sm" data-act="pago-open" data-id="' + esc(venta.id) + '"' + (INMO.permiso('registrarPago') ? '' : ' disabled title="Tu rol no permite registrar pagos"') + '><i class="fa-solid fa-plus"></i> Registrar pago</button>' +
        '<button type="button" class="btn ghost sm" data-act="refinance-open" data-id="' + esc(venta.id) + '"' + (INMO.permiso('refinanciar') ? '' : ' disabled title="Solo el gerente puede refinanciar"') + '><i class="fa-solid fa-arrows-rotate"></i> Refinanciar</button></div>' +
        '<div class="table-wrap plan-table"><table><thead><tr><th>#</th><th>Vence</th><th>Capital</th><th>Interés</th><th>Cuota</th><th>Pagado</th><th>Saldo</th><th>Mora hoy</th><th>Estado</th></tr></thead><tbody>' + (cuotasRows || '<tr><td colspan="9" class="muted">Plan cancelado al contado, sin cuotas.</td></tr>') + '</tbody></table></div>' +
        '<h4 class="sub-title">Pagos registrados</h4><div class="table-wrap"><table><thead><tr><th>Pago</th><th>Fecha</th><th>Monto</th><th>Método</th><th>Comprobante</th><th>Estado</th><th></th></tr></thead><tbody>' + (pagosRows || '<tr><td colspan="7" class="muted">Sin pagos registrados aún.</td></tr>') + '</tbody></table></div>' +
        '<p class="muted small"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> Un pago no se borra: se anula con motivo y el saldo vuelve a su valor anterior. La mora (2 % mensual en esta demo) y los intereses son referenciales: el contador de la inmobiliaria debe validarlos.</p></div>';
    }

    return resumenHtml +
      '<div class="panel-grid-2"><div class="card pad"><div class="panel-title"><div><p class="eyebrow">Al día</p><h3>Cuotas que vencen esta semana</h3></div></div>' + semanaHtml + '</div>' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Para llamar</p><h3>Cuotas vencidas y mora</h3></div></div>' + vencidasHtml + '</div></div>' +
      planHtml;
  }

  /* ---------------- Reportes ---------------- */
  function viewReportes() {
    const cob = resumenCobranza();
    const ventasVig = ventasVigentes();
    const vendidas = S.unidades.filter(function (u) { return u.estado === 'Vendido'; });
    const disponibles = S.unidades.filter(function (u) { return u.estado === 'Disponible'; });
    const valorVendido = ventasVig.reduce(function (a, v) { return a + v.precioVentaCents; }, 0);
    const valorDisp = disponibles.reduce(function (a, u) { return a + u.precioCents; }, 0);
    const porProy = S.proyectos.map(function (p) {
      const vs = ventasVig.filter(function (v) { return v.proyectoId === p.id; });
      return { name: p.nombre, count: vs.length, amount: vs.reduce(function (a, v) { return a + v.precioVentaCents; }, 0) };
    });
    const porAs = S.asesores.map(function (a) {
      const vs = ventasVig.filter(function (v) { return v.asesorId === a.id; });
      return { name: a.nombre, count: vs.length, amount: vs.reduce(function (x, v) { return x + v.precioVentaCents; }, 0) };
    });
    const origenes = {};
    S.prospectos.forEach(function (p) { origenes[p.origen || 'Otro'] = (origenes[p.origen || 'Otro'] || 0) + 1; });
    const origList = Object.keys(origenes).map(function (k) { return { name: k, count: origenes[k] }; }).sort(function (a, b) { return b.count - a.count; });
    let sumaDias = 0, conDias = 0;
    S.ventas.forEach(function (v) {
      const sep = S.separaciones.find(function (s) { return s.ventaId === v.id || s.id === v.separacionId; });
      if (sep && v.fecha) { const d = Core.daysBetween(sep.fecha, v.fecha); if (d !== null && d >= 0) { sumaDias += d; conDias += 1; } }
    });
    const diasProm = conDias ? (sumaDias / conDias).toFixed(1) : '—';
    const sepTotal = S.prospectos.length ? Math.round(S.prospectos.filter(function (p) { return p.estado === 'Separado'; }).length / S.prospectos.length * 100) : 0;
    const maxP = Math.max.apply(null, porProy.map(function (x) { return x.count; }).concat([1]));
    const maxA = Math.max.apply(null, porAs.map(function (x) { return x.count; }).concat([1]));
    const maxO = Math.max.apply(null, origList.map(function (x) { return x.count; }).concat([1]));
    function bars(list, max, moneyMode) {
      return list.map(function (x) {
        return '<div class="bar-row"><span class="bar-label">' + esc(x.name) + '</span><div class="bar-track"><span class="bar-fill" style="width:' + (x.count / max * 100) + '%"></span></div><span class="bar-value">' + x.count + (moneyMode ? ' · ' + money(x.amount) : '') + '</span></div>';
      }).join('') || '<p class="muted small">Sin datos.</p>';
    }
    return '<div class="kpi-grid four">' +
      '<div class="card kpi-card tone-ok"><span class="kpi-label">Valor disponible</span><strong class="kpi-value">' + money(valorDisp) + '</strong><span class="kpi-sub">' + disponibles.length + ' unidades por vender</span></div>' +
      '<div class="card kpi-card tone-rose"><span class="kpi-label">Valor vendido</span><strong class="kpi-value">' + money(valorVendido) + '</strong><span class="kpi-sub">' + ventasVig.length + ' ventas vigentes</span></div>' +
      '<div class="card kpi-card tone-info"><span class="kpi-label">Por cobrar</span><strong class="kpi-value">' + money(cob.porCobrar) + '</strong><span class="kpi-sub">vencido ' + money(cob.vencido) + '</span></div>' +
      '<div class="card kpi-card tone-warn"><span class="kpi-label">Días separación → venta</span><strong class="kpi-value">' + esc(diasProm) + '</strong><span class="kpi-sub">' + conDias + ' venta(s) con separación previa</span></div>' +
      '</div>' +
      '<div class="panel-grid-2">' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Ventas del mes</p><h3>Por proyecto</h3></div></div>' + bars(porProy, maxP, true) + '</div>' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Equipo</p><h3>Por asesor</h3></div></div>' + bars(porAs, maxA, true) + '</div>' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Interesados</p><h3>Origen de prospectos</h3></div></div>' + bars(origList, maxO, false) +
      '<p class="muted small">Interesados que avanzaron a separación: <strong>' + sepTotal + '%</strong>.</p></div>' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Cobranza</p><h3>Indicadores</h3></div></div>' +
      '<dl class="facts"><div><dt>Cuotas vencidas</dt><dd>' + cob.vencidas.length + ' por ' + money(cob.vencido) + '</dd></div>' +
      '<div><dt>Cobrado este mes</dt><dd>' + money(cob.cobradoMes) + '</dd></div>' +
      '<div><dt>Cobrado histórico</dt><dd>' + money(cob.cobradoTotal) + '</dd></div>' +
      '<div><dt>Separaciones activas</dt><dd>' + S.separaciones.filter(function (s) { return ['Activa', 'Vencida'].includes(s.estado); }).length + '</dd></div>' +
      '<div><dt>Unidades vendidas</dt><dd>' + vendidas.length + ' de ' + S.unidades.length + '</dd></div></dl></div>' +
      '</div>' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Exportar a Excel</p><h3>Descargas CSV (se abren en Excel)</h3></div></div>' +
      '<div class="btn-row"><button type="button" class="btn ghost" data-act="export" data-id="inventario"><i class="fa-solid fa-file-csv"></i> Inventario</button>' +
      '<button type="button" class="btn ghost" data-act="export" data-id="ventas"><i class="fa-solid fa-file-csv"></i> Ventas</button>' +
      '<button type="button" class="btn ghost" data-act="export" data-id="cobranza"><i class="fa-solid fa-file-csv"></i> Cobranza (cuotas)</button>' +
      '<button type="button" class="btn ghost" data-act="export" data-id="prospectos"><i class="fa-solid fa-file-csv"></i> Prospectos</button></div>' +
      '<p class="muted small">Los archivos usan punto y coma como separador y BOM UTF-8 para que Excel en español los abra directamente.</p></div>';
  }

  /* ---------------- Configuración ---------------- */
  function viewConfig() {
    if (!INMO.permiso('configurar')) return '';
    const e = S.empresa, p = pol();
    const rolesMatrix = Object.keys(Core.PERMISOS).filter(function (r) { return r !== 'Visitante'; }).map(function (r) {
      return '<tr><td><strong>' + esc(r) + '</strong></td><td>' + (Core.PERMISOS[r].length ? Core.PERMISOS[r].map(function (x) { return '<span class="pill soft">' + esc(PERM_LABELS[x] || x) + '</span>'; }).join(' ') : '—') + '</td></tr>';
    }).join('');
    return '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Empresa</p><h3>Datos y políticas comerciales</h3></div></div>' +
      '<form class="form-grid" data-form="config-save">' +
      '<label>Nombre o razón social<input name="empresa_nombre" value="' + esc(e.nombre) + '" required></label>' +
      '<label>RUC<input name="empresa_ruc" value="' + esc(e.ruc) + '" maxlength="11"></label>' +
      '<label>WhatsApp de ventas<input name="empresa_telefono" value="' + esc(e.telefono) + '" maxlength="15"></label>' +
      '<label>Dirección / oficina<input name="empresa_direccion" value="' + esc(e.direccion || '') + '"></label>' +
      '<label>Días de separación<input name="diasSeparacion" type="number" min="1" max="60" value="' + esc(p.diasSeparacion) + '" required></label>' +
      '<label>Tope de descuento sin gerente (%)<input name="topeDescuentoPct" type="number" min="0" max="50" step="0.1" value="' + esc(p.topeDescuentoPct) + '" required></label>' +
      '<label>TEA por defecto (%)<input name="teaDefaultPct" type="number" min="0" max="100" step="0.1" value="' + esc(p.teaDefaultPct) + '" required></label>' +
      '<label>Mora mensual referencial (%)<input name="moraMensualPct" type="number" min="0" max="20" step="0.1" value="' + esc(p.moraMensualPct) + '" required></label>' +
      '<label>Vigencia de proforma (días)<input name="validezProformaDias" type="number" min="1" max="30" value="' + esc(p.validezProformaDias) + '" required></label>' +
      '<label>Comisión de asesor (%)<input name="comisionPct" type="number" min="0" max="20" step="0.1" value="' + esc(p.comisionPct) + '" required></label>' +
      '<p class="muted small span2"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> El interés, la mora, el IGV y los comprobantes los debe confirmar el contador de cada inmobiliaria antes de activarlos con datos reales.</p>' +
      '<div class="span2 btn-row"><button type="submit" class="btn primary"><i class="fa-solid fa-floppy-disk"></i> Guardar cambios</button>' +
      '<button type="button" class="btn danger" data-act="reset-demo"><i class="fa-solid fa-rotate-left"></i> Restablecer datos de demostración</button></div>' +
      '</form></div>' +
      '<div class="panel-grid-2"><div class="card pad"><div class="panel-title"><div><p class="eyebrow">Equipo</p><h3>Asesores del sistema</h3></div></div>' +
      '<ul class="mini-list">' + S.asesores.map(function (a) { return '<li><strong>' + esc(a.nombre) + '</strong> · ' + esc(a.rol) + ' <span class="muted small">(' + esc(a.id) + ')</span></li>'; }).join('') + '</ul>' +
      '<form class="form-grid compact-form" data-form="asesor-add"><label>Agregar asesor<input name="nombre" required maxlength="60" placeholder="Nombre del asesor"></label><div class="span2"><button type="submit" class="btn ghost sm"><i class="fa-solid fa-plus"></i> Agregar</button></div></form></div>' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Usuarios demo</p><h3>Roles del equipo</h3></div></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Nombre</th><th>Rol</th></tr></thead><tbody>' + S.usuarios.map(function (u) { return '<tr><td>' + esc(u.nombre) + '</td><td>' + INMO.badgeEstado(u.rol) + '</td></tr>'; }).join('') + '</tbody></table></div></div></div>' +
      '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Permisos</p><h3>Qué puede hacer cada rol</h3></div><span class="pill">Cambia «Ver como» arriba para probarlos</span></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Rol</th><th>Acciones permitidas</th></tr></thead><tbody>' + rolesMatrix + '</tbody></table></div></div>';
  }

  /* ---------------- Auditoría ---------------- */
  function viewAuditoria() {
    if (!INMO.permiso('verAuditoria')) return '';
    const rows = S.auditoria.slice(0, 120).map(function (a) {
      return '<tr><td>' + fDate(a.fecha) + ' ' + esc(a.hora) + '</td><td><strong>' + esc(a.usuario) + '</strong><br><span class="muted small">' + esc(a.rol) + '</span></td><td>' + esc(a.accion) + '</td><td>' + esc(a.entidad) + '</td><td class="muted">' + esc(a.detalle) + '</td></tr>';
    }).join('');
    return '<div class="card pad"><div class="panel-title"><div><p class="eyebrow">Trazabilidad</p><h3>' + S.auditoria.length + ' movimientos registrados</h3></div></div>' +
      '<p class="muted small">Cada cambio de precio, estado, pago, aprobación o configuración guarda quién, cuándo y el detalle. Los pagos anulados no se borran.</p>' +
      '<div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Entidad</th><th>Detalle</th></tr></thead><tbody>' + (rows || '<tr><td colspan="5" class="muted">Sin movimientos.</td></tr>') + '</tbody></table></div></div>';
  }

  const VISTAS = {
    inicio: viewInicio, plano: viewPlano, unidades: viewUnidades, editor: viewEditor, escenas: viewEscenas,
    prospectos: viewProspectos, proformas: viewProformas, ventas: viewVentas, cobranza: viewCobranza,
    reportes: viewReportes, config: viewConfig, auditoria: viewAuditoria,
  };

  INMO.renderPanel = renderPanel;

  /* ================================================================ MODALES */
  function openSepModal(unitId) {
    INMO.refresh();
    const u = unidad(unitId);
    if (!u) { INMO.toast('Unidad no encontrada.', 'error'); return; }
    if (!INMO.exigePermiso('separar', 'separar unidades')) return;
    const check = Core.canReserveUnit(u, S);
    if (!check.ok) {
      INMO.audit('Separación rechazada', u.codigo, check.motivo);
      INMO.save();
      INMO.toast(check.motivo, 'error');
      INMO.renderCurrent();
      return;
    }
    const pol0 = pol();
    const vence = Core.addDays(today(), pol0.diasSeparacion);
    const asesorFijo = session.rol === 'Asesor';
    const html = '<form class="form-grid" data-form="sep-create" data-id="' + esc(u.id) + '">' +
      '<p class="notice info span2"><i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> <strong>' + esc(u.codigo) + ' · ' + money(u.precioCents) + '</strong> · la unidad quedará bloqueada para otros compradores hasta el ' + fDate(vence) + '.</p>' +
      '<label>Cliente<input name="cliente" required maxlength="80" placeholder="Nombre del interesado"></label>' +
      '<label>Asesor' + (asesorFijo ? ' (tú)' : '') + '<select name="asesorId"' + (asesorFijo ? ' disabled' : '') + '>' + S.asesores.map(function (a) { return '<option value="' + esc(a.id) + '"' + (a.id === session.asesorId ? ' selected' : '') + '>' + esc(a.nombre) + '</option>'; }).join('') + '</select>' + (asesorFijo ? '<input type="hidden" name="asesorId" value="' + esc(session.asesorId) + '">' : '') + '</label>' +
      '<label>Monto de separación (S/)<input name="monto" type="number" min="1" step="0.01" value="' + (u.tipo === 'Lote' ? 1000 : 2000) + '" required></label>' +
      '<label>Descuento (%)<input name="descuento" type="number" min="0" max="100" step="0.1" value="0" required><small class="muted">Tope sin gerente: ' + esc(pol0.topeDescuentoPct) + ' %</small></label>' +
      '<label class="check-line span2"><input type="checkbox" name="simular" id="sepSim"> Probar concurrencia: otro asesor intenta separar la misma unidad al mismo tiempo</label>' +
      '<p class="muted small span2">Regla: una unidad solo puede tener una separación o venta activa. Si el descuento supera el tope, el ' + (session.rol === 'Gerente' ? 'gerente puede aprobarlo aquí mismo.' : 'sistema crea una solicitud para que el gerente la apruebe.') + '</p>' +
      '<div class="modal-actions span2"><button type="button" class="btn ghost" data-act="modal-close">Cancelar</button>' +
      '<button type="submit" class="btn primary" data-permiso="separar"><i class="fa-solid fa-hourglass-half"></i> Separar unidad</button></div></form>';
    INMO.openModal({ title: 'Separar unidad · ' + u.codigo, html: html, wide: true });
  }

  function openSaleModal(unitId) {
    INMO.refresh();
    const u = unidad(unitId);
    if (!u) { INMO.toast('Unidad no encontrada.', 'error'); return; }
    if (!INMO.exigePermiso('vender', 'registrar ventas')) return;
    if (u.estado === 'Vendido') { INMO.toast('La unidad ya tiene una venta vigente.', 'error'); return; }
    if (u.estado === 'Bloqueado') { INMO.toast('La unidad está bloqueada por la inmobiliaria.', 'error'); return; }
    const sep = cuentaSep(u.id);
    if (u.estado === 'Separado' && !sep) { INMO.toast('La unidad figura separada, pero no tiene una separación activa. Revisa el inventario.', 'error'); return; }
    const pol0 = pol();
    const asesorFijo = session.rol === 'Asesor';
    const asesorDefault = sep ? sep.asesorId : session.asesorId;
    const html = '<form class="form-grid" data-form="sale-create" data-id="' + esc(u.id) + '" data-sep="' + esc(sep ? sep.id : '') + '">' +
      '<p class="notice info span2"><i class="fa-solid fa-file-signature" aria-hidden="true"></i> <strong>' + esc(u.codigo) + ' · precio de lista ' + money(u.precioCents) + '</strong>' + (sep ? ' · convierte la separación ' + esc(sep.id) + ' de ' + esc(sep.cliente) : ' · venta directa sin separación previa') + '. El precio de venta queda fijado al guardar.</p>' +
      '<fieldset class="span2 buyer-box"><legend>Comprador principal</legend>' +
      '<div class="form-grid two"><label>Nombre completo<input name="nombre1" required maxlength="80" value="' + esc(sep ? sep.cliente : '') + '"></label>' +
      '<label>DNI (8 dígitos)<input name="dni1" required pattern="\\d{8}" maxlength="8" inputmode="numeric" placeholder="00000001" value="00000001"></label>' +
      '<label>Participación (%)<input name="pct1" id="salePct1" type="number" min="1" max="100" step="0.01" value="100" required></label></div></fieldset>' +
      '<fieldset class="span2 buyer-box"><legend>Copropietario <small>(opcional)</small></legend>' +
      '<div class="form-grid two"><label>Nombre completo<input name="nombre2" maxlength="80" placeholder="Vacío si es un solo comprador"></label>' +
      '<label>DNI (8 dígitos)<input name="dni2" pattern="\\d{8}" maxlength="8" inputmode="numeric" placeholder="00000000"></label>' +
      '<label>Participación (%)<input name="pct2" id="salePct2" type="number" min="0" max="100" step="0.01" value="0"></label></div>' +
      '<p class="muted small">Si agregas copropietario, los porcentajes de ambos deben sumar 100 %.</p></fieldset>' +
      '<label>Descuento (%)<input name="descuento" type="number" min="0" max="100" step="0.1" value="' + esc(sep ? sep.descuentoPct : 0) + '" required><small class="muted">Tope sin gerente: ' + esc(pol0.topeDescuentoPct) + ' %</small></label>' +
      '<label>Forma de pago<select name="formaPago" id="saleForma">' + Core.FORMAS_PAGO.map(function (f) { return '<option' + ((sep ? 'Financiamiento directo' : 'Financiamiento directo') === f ? ' selected' : '') + '>' + esc(f) + '</option>'; }).join('') + '</select></label>' +
      '<label>Inicial (%)<input name="inicialPct" id="saleInicial" type="number" min="0" max="100" step="0.1" value="20" required></label>' +
      '<label>Plazo (cuotas)<input name="plazo" type="number" min="1" max="360" step="1" value="24" required></label>' +
      '<label>TEA (%) <small>0 = sin interés</small><input name="tea" type="number" min="0" max="100" step="0.1" value="' + esc(pol0.teaDefaultPct) + '" required></label>' +
      '<label>Primera cuota<input name="fechaPrimera" type="date" value="' + Core.addMonths(today(), 1) + '" required></label>' +
      '<label>Asesor responsable<select name="asesorId"' + (asesorFijo ? ' disabled' : '') + '>' + S.asesores.map(function (a) { return '<option value="' + esc(a.id) + '"' + (a.id === asesorDefault ? ' selected' : '') + '>' + esc(a.nombre) + '</option>'; }).join('') + '</select>' + (asesorFijo ? '<input type="hidden" name="asesorId" value="' + esc(session.asesorId) + '">' : '') + '</label>' +
      '<label class="check-line"><input type="checkbox" name="contrato"' + (sep ? ' checked' : '') + '> Contrato firmado y cargado</label>' +
      '<div class="span2" id="sale-preview"></div>' +
      '<div class="modal-actions span2"><button type="button" class="btn ghost" data-act="modal-close">Cancelar</button>' +
      '<button type="submit" class="btn primary"><i class="fa-solid fa-file-signature"></i> Registrar venta</button></div></form>';
    INMO.openModal({
      title: 'Registrar venta · ' + u.codigo, html: html, wide: true,
      onMount: function (root) {
        const form = root.querySelector('form');
        const p1 = root.querySelector('#salePct1'), p2 = root.querySelector('#salePct2');
        p1.addEventListener('input', function () { if (Number(p2.value) > 0) p2.value = Math.max(0, 100 - Number(p1.value || 0)).toFixed(2).replace(/\.00$/, ''); updateSalePreview(form); });
        p2.addEventListener('input', function () { if (Number(p2.value) > 0) p1.value = Math.max(0, 100 - Number(p2.value || 0)).toFixed(2).replace(/\.00$/, ''); updateSalePreview(form); });
        const forma = root.querySelector('#saleForma');
        forma.addEventListener('change', function () {
          if (forma.value === 'Contado') root.querySelector('#saleInicial').value = 100;
          updateSalePreview(form);
        });
        form.addEventListener('input', function () { updateSalePreview(form); });
        updateSalePreview(form);
      },
    });
  }

  function leerVentaForm(form) {
    const data = Object.fromEntries(new FormData(form).entries());
    const precioLista = unidad(form.dataset.id) ? unidad(form.dataset.id).precioCents : 0;
    const desc = Math.min(100, Math.max(0, Number(data.descuento) || 0));
    const precioVenta = precioLista - Core.roundHalfUp(precioLista * desc / 100);
    const inicialPct = Math.min(100, Math.max(0, Number(data.inicialPct) || 0));
    const n = Math.round(Number(data.plazo) || 1);
    const tea = Math.max(0, Number(data.tea) || 0);
    let sim = null, error = '';
    try {
      sim = Core.simulatePlan({ precioCents: precioVenta, inicialPct: inicialPct, n: n, teaPct: tea, fechaPrimera: data.fechaPrimera || Core.addMonths(today(), 1) });
    } catch (e) { error = e.message; }
    return { data: data, precioLista: precioLista, desc: desc, precioVenta: precioVenta, inicialPct: inicialPct, n: n, tea: tea, sim: sim, error: error };
  }

  function updateSalePreview(form) {
    const box = form.querySelector('#sale-preview');
    if (!box) return;
    const r = leerVentaForm(form);
    if (r.error || !r.sim) { box.innerHTML = '<p class="notice warn">' + esc(r.error || 'Revisa los datos del plan.') + '</p>'; return; }
    const sobreTope = r.desc > pol().topeDescuentoPct;
    box.innerHTML = '<div class="kpi-row">' +
      '<div class="kpi"><span>Precio de venta</span><strong>' + money(r.precioVenta) + '</strong></div>' +
      '<div class="kpi"><span>Inicial</span><strong>' + money(r.sim.inicialCents) + '</strong></div>' +
      '<div class="kpi"><span>Saldo</span><strong>' + money(r.sim.saldoCents) + '</strong></div>' +
      '<div class="kpi"><span>Cuota</span><strong>' + (r.sim.cuotas.length ? money(r.sim.cuotaBaseCents) : 'S/ 0.00') + '</strong></div></div>' +
      '<p class="muted small">' + (r.sim.cuotas.length ? r.sim.cuotas.length + ' cuotas · intereses ' + money(r.sim.totalInteresesCents) : 'Pago al contado, sin cuotas') + (sobreTope ? ' · <span class="text-danger">Descuento sobre el tope: requiere aprobación del gerente.</span>' : '') + '</p>';
  }

  function openPaymentModal(ventaId) {
    INMO.refresh();
    if (!INMO.exigePermiso('registrarPago', 'registrar pagos')) return;
    const venta = S.ventas.find(function (v) { return v.id === ventaId; });
    if (!venta || venta.estado !== 'Vigente') { INMO.toast('La venta no está vigente.', 'error'); return; }
    const rv = resumenVenta(venta);
    if (!rv.proxima) { INMO.toast('La venta ya no tiene cuotas pendientes.', 'info'); return; }
    const c = rv.proxima.cuota;
    const moraHoy = Core.moraCuota(c, today(), pol().moraMensualPct);
    const sugerido = Core.fromCents(rv.proxima.saldo + moraHoy);
    const html = '<form class="form-grid" data-form="pago-create" data-id="' + esc(venta.id) + '">' +
      '<p class="notice info span2"><i class="fa-solid fa-sack-dollar" aria-hidden="true"></i> <strong>' + esc(venta.id) + ' · ' + esc(unidad(venta.unidadId) ? unidad(venta.unidadId).codigo : '') + '</strong> · próxima cuota #' + c.n + ' (' + fDate(c.fecha) + ', ' + rv.proxima.estado.toLowerCase() + '): saldo ' + money(rv.proxima.saldo) + (moraHoy ? ' + mora ' + money(moraHoy) : '') + '. Saldo capital total ' + money(rv.resumen.saldoCapitalCents) + '.</p>' +
      '<label>Monto recibido (S/)<input name="monto" id="pagoMonto" type="number" min="0.01" step="0.01" value="' + sugerido.toFixed(2) + '" required></label>' +
      '<label>Fecha del pago<input name="fecha" id="pagoFecha" type="date" value="' + today() + '" required></label>' +
      '<label>Método<select name="metodo"><option>Yape</option><option>Plin</option><option>Transferencia</option><option>Efectivo</option><option>Depósito</option></select></label>' +
      '<label>Comprobante / referencia<input name="comprobante" maxlength="40" placeholder="Nro. de operación (opcional)"></label>' +
      '<div class="span2" id="pago-preview"></div>' +
      '<p class="muted small span2">El pago se aplica primero a mora, luego a intereses y al final a capital. Si sobra, se adelanta a las siguientes cuotas. No se puede registrar un monto mayor al saldo total.</p>' +
      '<div class="modal-actions span2"><button type="button" class="btn ghost" data-act="modal-close">Cancelar</button>' +
      '<button type="submit" class="btn primary"><i class="fa-solid fa-plus"></i> Registrar pago</button></div></form>';
    INMO.openModal({
      title: 'Registrar pago · ' + venta.id, html: html, wide: true,
      onMount: function (root) {
        const form = root.querySelector('form');
        form.addEventListener('input', function () { updatePagoPreview(venta.id, form); });
        updatePagoPreview(venta.id, form);
      },
    });
  }

  function updatePagoPreview(ventaId, form) {
    const box = form.querySelector('#pago-preview');
    if (!box) return;
    const venta = S.ventas.find(function (v) { return v.id === ventaId; });
    const rv = resumenVenta(venta);
    const monto = Core.toCents(Number(form.monto.value) || 0);
    const fecha = form.fecha.value || today();
    if (!(monto > 0)) { box.innerHTML = '<p class="notice warn">Escribe un monto mayor a 0.</p>'; return; }
    const res = Core.applyPayment(rv.cuotas, { montoCents: monto, fecha: fecha }, pol().moraMensualPct);
    const parts = res.aplicaciones.map(function (a) {
      return '#' + a.cuotaN + (a.moraCents ? ' mora ' + money(a.moraCents) : '') + (a.interesCents ? ' interés ' + money(a.interesCents) : '') + (a.capitalCents ? ' capital ' + money(a.capitalCents) : '');
    });
    box.innerHTML = '<div class="notice ' + (res.sobranteCents > 0 ? 'warn' : 'ok') + '">' +
      (res.aplicaciones.length ? 'Se aplicará: ' + esc(parts.join(' · ')) + '.' : 'El monto no cubre ninguna cuota.') +
      (res.sobranteCents > 0 ? ' Sobra ' + money(res.sobranteCents) + ': ajusta el monto al saldo pendiente.' : '') + '</div>';
  }

  function openProformaModal(unitId) {
    INMO.refresh();
    if (!INMO.exigePermiso('crearProforma', 'crear proformas')) return;
    const disponibles = S.unidades.filter(function (u) { return ['Disponible', 'Separado'].includes(u.estado); });
    if (!disponibles.length) { INMO.toast('No hay unidades disponibles para proformar.', 'error'); return; }
    const sel = unitId && disponibles.some(function (u) { return u.id === unitId; }) ? unitId : disponibles[0].id;
    const html = '<form class="form-grid" data-form="proforma-create">' +
      '<label>Unidad<select name="unidadId" id="pfUnidad" required>' + disponibles.map(function (u) {
        const p = proyecto(u.proyectoId);
        return '<option value="' + esc(u.id) + '"' + (u.id === sel ? ' selected' : '') + '>' + esc(u.codigo) + ' · ' + esc(p ? p.nombre : '') + ' · ' + money(u.precioCents) + ' · ' + esc(u.estado) + '</option>';
      }).join('') + '</select></label>' +
      '<label>Cliente<input name="cliente" required maxlength="80" placeholder="Nombre del interesado"></label>' +
      '<label>Descuento (%)<input name="descuento" type="number" min="0" max="100" step="0.1" value="0" required><small class="muted">Tope sin gerente: ' + esc(pol().topeDescuentoPct) + ' %</small></label>' +
      '<label>Forma de pago<select name="formaPago">' + Core.FORMAS_PAGO.map(function (f) { return '<option>' + esc(f) + '</option>'; }).join('') + '</select></label>' +
      '<label>Inicial (%)<input name="inicialPct" id="pfInicial" type="number" min="0" max="100" step="0.1" value="20" required></label>' +
      '<label>Plazo (cuotas)<input name="plazo" type="number" min="1" max="360" step="1" value="36" required></label>' +
      '<label>TEA (%)<input name="tea" type="number" min="0" max="100" step="0.1" value="' + esc(pol().teaDefaultPct) + '" required></label>' +
      '<label>Vigencia (días)<input name="validez" type="number" min="1" max="30" value="' + esc(pol().validezProformaDias) + '" required></label>' +
      '<div class="span2" id="pf-preview"></div>' +
      '<div class="modal-actions span2"><button type="button" class="btn ghost" data-act="modal-close">Cancelar</button>' +
      '<button type="submit" class="btn primary"><i class="fa-solid fa-file-invoice"></i> Generar proforma</button></div></form>';
    INMO.openModal({
      title: 'Nueva proforma', html: html, wide: true,
      onMount: function (root) {
        const form = root.querySelector('form');
        form.addEventListener('input', function () { updateProformaPreview(form); });
        form.addEventListener('change', function () { updateProformaPreview(form); });
        updateProformaPreview(form);
      },
    });
  }

  function leerProformaForm(form) {
    const data = Object.fromEntries(new FormData(form).entries());
    const u = unidad(data.unidadId);
    if (!u) return { error: 'Elige una unidad válida.' };
    const desc = Math.min(100, Math.max(0, Number(data.descuento) || 0));
    const precioVenta = u.precioCents - Core.roundHalfUp(u.precioCents * desc / 100);
    const inicialPct = Math.min(100, Math.max(0, Number(data.inicialPct) || 0));
    const n = Math.round(Number(data.plazo) || 1);
    const tea = Math.max(0, Number(data.tea) || 0);
    let sim;
    try { sim = Core.simulatePlan({ precioCents: precioVenta, inicialPct: inicialPct, n: n, teaPct: tea, fechaPrimera: Core.addMonths(today(), 1) }); }
    catch (e) { return { error: e.message }; }
    return { data: data, u: u, desc: desc, precioVenta: precioVenta, inicialPct: inicialPct, n: n, tea: tea, sim: sim };
  }

  function updateProformaPreview(form) {
    const box = form.querySelector('#pf-preview');
    if (!box) return;
    const r = leerProformaForm(form);
    if (r.error) { box.innerHTML = '<p class="notice warn">' + esc(r.error) + '</p>'; return; }
    const sobreTope = r.desc > pol().topeDescuentoPct;
    box.innerHTML = '<div class="kpi-row">' +
      '<div class="kpi"><span>Precio de venta</span><strong>' + money(r.precioVenta) + '</strong></div>' +
      '<div class="kpi"><span>Inicial</span><strong>' + money(r.sim.inicialCents) + '</strong></div>' +
      '<div class="kpi"><span>Saldo</span><strong>' + money(r.sim.saldoCents) + '</strong></div>' +
      '<div class="kpi"><span>Cuota</span><strong>' + (r.sim.cuotas.length ? money(r.sim.cuotaBaseCents) : 'S/ 0.00') + '</strong></div></div>' +
      (sobreTope ? '<p class="muted small"><span class="text-danger">Descuento sobre el tope: requiere aprobación del gerente.</span></p>' : '');
  }

  /* ================================================================ ACCIONES */
  PA['panel-nav'] = function (el) {
    INMO.go('/panel/' + el.dataset.id);
  };
  PA['panel-proj'] = function (el) {
    UI.panelProyecto = el.dataset.id;
    UI.panelUnidad = null;
    UI.editorUnidad = null;
    const r = INMO.parseRoute();
    const vista = r.segments[1] || 'plano';
    INMO.go('/panel/' + vista + '?proyecto=' + encodeURIComponent(el.dataset.id));
  };
  PA['panel-unit'] = function (el) {
    UI.panelUnidad = el.dataset.id;
    INMO.renderCurrent();
  };
  PA['unit-goto-plan'] = function (el) {
    const u = unidad(el.dataset.id);
    if (!u) return;
    UI.panelProyecto = u.proyectoId;
    UI.panelUnidad = u.id;
    INMO.go('/panel/plano?proyecto=' + encodeURIComponent(u.proyectoId) + '&u=' + encodeURIComponent(u.id));
  };
  PA['cobranza-ver'] = function (el) {
    UI.cobranzaVenta = el.dataset.id;
    INMO.go('/panel/cobranza?venta=' + encodeURIComponent(el.dataset.id));
  };

  /* --- separaciones --- */
  PA['sep-open'] = function (el) { openSepModal(el.dataset.id); };

  PF['sep-create'] = function (form) {
    INMO.refresh();
    const u = unidad(form.dataset.id);
    if (!u) { INMO.toast('Unidad no encontrada.', 'error'); return; }
    if (!INMO.exigePermiso('separar', 'separar unidades')) return;
    const data = Object.fromEntries(new FormData(form).entries());
    const cliente = String(data.cliente || '').trim();
    const asesorId = data.asesorId || session.asesorId;
    const montoCents = Core.toCents(Number(data.monto));
    const descuento = Math.min(100, Math.max(0, Number(data.descuento) || 0));
    if (cliente.length < 2) { INMO.toast('Escribe el nombre del cliente.', 'error'); return; }
    if (!(montoCents > 0)) { INMO.toast('El monto de separación debe ser mayor a 0.', 'error'); return; }
    if (!S.asesores.some(function (a) { return a.id === asesorId; })) { INMO.toast('Elige un asesor válido.', 'error'); return; }
    const check = Core.canReserveUnit(u, S);
    if (!check.ok) {
      INMO.audit('Separación rechazada', u.codigo, asesorId + ' intentó separar: ' + check.motivo);
      INMO.save();
      INMO.closeModal(true);
      INMO.toast(check.motivo, 'error');
      INMO.renderCurrent();
      return;
    }
    const p0 = pol();
    const vence = Core.addDays(today(), p0.diasSeparacion);
    if (descuento > p0.topeDescuentoPct && session.rol !== 'Gerente') {
      const apId = 'AP-' + pad(S.secuencias.aprobacion++);
      S.aprobaciones.unshift({
        id: apId, tipo: 'Descuento', estado: 'Pendiente', solicitadoPor: INMO.currentUserName(), rolSolicitante: session.rol,
        fecha: today(), detalle: { unidadId: u.id, proyectoId: u.proyectoId, cliente: cliente, asesorId: asesorId, montoCents: montoCents, dias: p0.diasSeparacion, descuentoPct: descuento, extraCents: 0, mensaje: 'Descuento de ' + descuento + ' % supera el tope de ' + p0.topeDescuentoPct + ' %.' },
      });
      INMO.audit('Aprobación solicitada', apId + ' · ' + u.codigo, 'Descuento ' + descuento + ' % para ' + cliente + ' (tope ' + p0.topeDescuentoPct + ' %).');
      INMO.save();
      INMO.closeModal(true);
      INMO.toast('Descuento de ' + descuento + ' % supera el tope. Se creó la solicitud ' + apId + ' para aprobación del gerente.', 'info');
      INMO.renderCurrent();
      return;
    }
    if (descuento > p0.topeDescuentoPct && session.rol === 'Gerente') {
      S.aprobaciones.unshift({
        id: 'AP-' + pad(S.secuencias.aprobacion++), tipo: 'Descuento', estado: 'Aprobada', solicitadoPor: INMO.currentUserName(), rolSolicitante: session.rol,
        fecha: today(), respuestaPor: INMO.currentUserName(), respuestaFecha: today(),
        detalle: { unidadId: u.id, proyectoId: u.proyectoId, cliente: cliente, asesorId: asesorId, montoCents: montoCents, dias: p0.diasSeparacion, descuentoPct: descuento, extraCents: 0, mensaje: 'Descuento aprobado por gerente en la misma operación.' },
      });
    }
    const id = 'S-' + pad(S.secuencias.separacion++);
    S.separaciones.unshift({ id: id, unidadId: u.id, proyectoId: u.proyectoId, asesorId: asesorId, cliente: cliente, montoCents: montoCents, descuentoPct: descuento, fecha: today(), vence: vence, estado: 'Activa', origen: 'Panel' });
    u.estado = 'Separado';
    INMO.audit('Separación creada', id + ' · ' + u.codigo, 'Cliente ' + cliente + ' · asesor ' + INMO.asesorName(asesorId) + ' · ' + money(montoCents) + ' · vence ' + vence + (descuento ? ' · descuento ' + descuento + ' %' : ''));
    INMO.save();
    const simular = Boolean(form.querySelector('#sepSim') && form.querySelector('#sepSim').checked);
    let resultadoConcurrencia = null;
    if (simular) {
      const otro = S.asesores.find(function (a) { return a.id !== asesorId; }) || S.asesores[0];
      const intento = Core.canReserveUnit(u, S);
      resultadoConcurrencia = { otro: otro.nombre, rechazado: !intento.ok, motivo: intento.motivo };
      INMO.audit('Separación rechazada (concurrencia)', u.codigo, otro.nombre + ' intentó separar a la vez: ' + intento.motivo);
      INMO.save();
    }
    INMO.closeModal(true);
    if (resultadoConcurrencia) {
      INMO.openModal({
        title: 'Prueba de concurrencia',
        html: '<div class="notice ok"><i class="fa-solid fa-lock" aria-hidden="true"></i> <strong>' + esc(INMO.asesorName(asesorId)) + '</strong> separó la unidad ' + esc(u.codigo) + ' y quedó bloqueada hasta el ' + fDate(vence) + '.</div>' +
          '<div class="notice danger"><i class="fa-solid fa-ban" aria-hidden="true"></i> <strong>' + esc(resultadoConcurrencia.otro) + '</strong> intentó separar la misma unidad al mismo tiempo y el sistema respondió: «' + esc(resultadoConcurrencia.motivo) + '». Solo se registró una separación.</div>' +
          '<p class="muted small">En producción esto lo garantiza una transacción con bloqueo de la fila de la unidad (SELECT … FOR UPDATE) y la regla de negocio RN-01. Aquí se simula en el mismo navegador; si abres dos pestañas, la segunda recibe el aviso al instante.</p>' +
          '<div class="modal-actions"><button type="button" class="btn primary" data-act="modal-close">Entendido</button></div>',
      });
    } else {
      INMO.toast('Unidad ' + u.codigo + ' separada hasta el ' + fDate(vence) + '. Queda bloqueada para otros asesores.', 'ok');
    }
    INMO.renderCurrent();
  };

  PA['sep-extend'] = function (el) {
    if (!INMO.exigePermiso('ampliarSeparacion', 'ampliar separaciones')) return;
    INMO.refresh();
    const sep = S.separaciones.find(function (s) { return s.id === el.dataset.id; });
    if (!sep || !['Activa', 'Vencida'].includes(sep.estado)) { INMO.toast('La separación ya no está activa.', 'error'); return; }
    const u = unidad(sep.unidadId);
    const base = sep.estado === 'Vencida' ? today() : (sep.vence > today() ? sep.vence : today());
    const anterior = sep.vence;
    sep.vence = Core.addDays(base, pol().diasSeparacion);
    sep.estado = 'Activa';
    if (u) u.estado = 'Separado';
    INMO.audit('Separación ampliada', sep.id + ' · ' + (u ? u.codigo : ''), 'Vencía ' + anterior + ' → ahora ' + sep.vence + ' (+' + pol().diasSeparacion + ' días).');
    INMO.save();
    INMO.toast('Separación ' + sep.id + ' ampliada hasta el ' + fDate(sep.vence) + '.', 'ok');
    INMO.renderCurrent();
  };

  PA['sep-release'] = function (el) {
    if (!INMO.exigePermiso('liberarSeparacion', 'liberar separaciones')) return;
    INMO.refresh();
    const sep = S.separaciones.find(function (s) { return s.id === el.dataset.id; });
    if (!sep || !['Activa', 'Vencida'].includes(sep.estado)) { INMO.toast('La separación ya no está activa.', 'error'); return; }
    const u = unidad(sep.unidadId);
    INMO.openModal({
      title: 'Liberar unidad · ' + (u ? u.codigo : sep.id),
      html: '<form class="form-grid" data-form="sep-release" data-id="' + esc(sep.id) + '">' +
        '<p class="notice warn span2"><i class="fa-solid fa-unlock" aria-hidden="true"></i> La unidad ' + esc(u ? u.codigo : '') + ' volverá a estar <strong>Disponible</strong> para todos. La separación quedará como Liberada.</p>' +
        '<label class="span2">Motivo de liberación<input name="motivo" required minlength="3" maxlength="140" placeholder="Venció y el cliente no confirmó / desistió…"></label>' +
        '<div class="modal-actions span2"><button type="button" class="btn ghost" data-act="modal-close">Cancelar</button><button type="submit" class="btn danger">Liberar unidad</button></div></form>',
    });
  };

  PF['sep-release'] = function (form) {
    INMO.refresh();
    const sep = S.separaciones.find(function (s) { return s.id === form.dataset.id; });
    if (!sep) return;
    const motivo = String(new FormData(form).get('motivo') || '').trim();
    if (motivo.length < 3) { INMO.toast('Escribe el motivo de la liberación.', 'error'); return; }
    const u = unidad(sep.unidadId);
    sep.estado = 'Liberada';
    sep.motivo = motivo;
    sep.resueltoPor = INMO.currentUserName();
    sep.fechaResolucion = today();
    if (u) u.estado = 'Disponible';
    INMO.audit('Separación liberada', sep.id + ' · ' + (u ? u.codigo : ''), 'Motivo: ' + motivo + '. Unidad disponible nuevamente.');
    INMO.save();
    INMO.closeModal(true);
    INMO.toast('Unidad ' + (u ? u.codigo : '') + ' liberada. Ya está disponible en la web.', 'ok');
    INMO.renderCurrent();
  };

  PA['sale-open'] = function (el) { openSaleModal(el.dataset.id); };

  PF['sale-create'] = function (form) {
    INMO.refresh();
    const u = unidad(form.dataset.id);
    if (!u) { INMO.toast('Unidad no encontrada.', 'error'); return; }
    if (!INMO.exigePermiso('vender', 'registrar ventas')) return;
    const r = leerVentaForm(form);
    const data = r.data;
    if (!r.sim || r.error) { INMO.toast(r.error || 'El plan de pagos no es válido.', 'error'); return; }
    // validar compradores
    const compradores = [{ nombre: String(data.nombre1 || '').trim(), dni: String(data.dni1 || '').trim(), pct: Number(data.pct1) }];
    const n2 = String(data.nombre2 || '').trim();
    if (n2 || Number(data.pct2) > 0) compradores.push({ nombre: n2, dni: String(data.dni2 || '').trim(), pct: Number(data.pct2) });
    for (const c of compradores) {
      if (c.nombre.length < 3) { INMO.toast('Cada comprador necesita nombre completo.', 'error'); return; }
      if (!/^\d{8}$/.test(c.dni)) { INMO.toast('El DNI debe tener 8 dígitos (solo demo).', 'error'); return; }
    }
    const co = Core.validateCoowners(compradores);
    if (!co.ok) { INMO.toast(co.motivo, 'error'); return; }
    if (r.desc > pol().topeDescuentoPct && session.rol !== 'Gerente') {
      INMO.toast('El descuento de ' + r.desc + ' % supera el tope de ' + pol().topeDescuentoPct + ' %. Requiere aprobación del gerente.', 'error');
      return;
    }
    const sepId = form.dataset.sep || '';
    let sep = sepId ? S.separaciones.find(function (x) { return x.id === sepId; }) : null;
    if (sepId) {
      if (!sep || !['Activa', 'Vencida'].includes(sep.estado) || sep.unidadId !== u.id) {
        INMO.closeModal(true);
        INMO.toast('La separación ya no está activa. Actualiza el plano.', 'error');
        INMO.renderCurrent();
        return;
      }
    } else {
      const check = Core.canReserveUnit(u, S);
      if (!check.ok) {
        INMO.audit('Venta rechazada', u.codigo, check.motivo);
        INMO.save();
        INMO.closeModal(true);
        INMO.toast(check.motivo, 'error');
        INMO.renderCurrent();
        return;
      }
    }
    const precioLista = u.precioCents;
    const precioVenta = r.precioVenta;
    const descuentoCents = precioLista - precioVenta;
    const asesorId = data.asesorId || session.asesorId;
    if (!S.asesores.some(function (a) { return a.id === asesorId; })) { INMO.toast('Elige un asesor válido.', 'error'); return; }
    const ventaId = 'V-' + pad(S.secuencias.venta++);
    const planId = 'PL-' + pad(S.secuencias.plan++);
    const fechaPrimera = data.fechaPrimera || Core.addMonths(today(), 1);
    const plan = {
      id: planId, ventaId: ventaId, tipo: data.formaPago || 'Financiamiento directo',
      saldoCents: r.sim.saldoCents, n: r.n, teaPct: r.tea, fechaInicio: fechaPrimera, estado: 'Vigente',
      cuotaBaseCents: r.sim.cuotaBaseCents, totalInteresesCents: r.sim.totalInteresesCents, totalPagarCents: r.sim.totalPagarCents,
      cuotasBase: r.sim.cuotas.map(function (c) { return Object.assign({}, c); }),
    };
    const venta = {
      id: ventaId, empresaId: 'E1', unidadId: u.id, proyectoId: u.proyectoId, asesorId: asesorId,
      compradores: compradores, precioListaCents: precioLista, descuentoCents: descuentoCents, precioVentaCents: precioVenta,
      inicialCents: r.sim.inicialCents, fecha: today(), estado: 'Vigente', entrega: 'Pendiente',
      contrato: Boolean(data.contrato), separacionId: sep ? sep.id : null, planId: planId, formaPago: data.formaPago || 'Financiamiento directo',
      comisionCents: Core.calcCommission(precioVenta, pol().comisionPct), comisionPagada: false,
      origen: sep ? (sep.origen || 'Panel') : 'Panel',
    };
    if (venta.formaPago === 'Crédito hipotecario') {
      venta.credito = { banco: 'Por definir', montoCents: r.sim.saldoCents, estado: 'Por evaluar', contacto: '', proximaFecha: Core.addDays(today(), 3), observacion: '' };
    }
    if (sep) { sep.estado = 'Convertida'; sep.ventaId = ventaId; sep.fechaVenta = today(); }
    S.planes.push(plan);
    S.ventas.unshift(venta);
    u.estado = 'Vendido';
    if (r.desc > pol().topeDescuentoPct && session.rol === 'Gerente') {
      S.aprobaciones.unshift({ id: 'AP-' + pad(S.secuencias.aprobacion++), tipo: 'Descuento', estado: 'Aprobada', solicitadoPor: INMO.currentUserName(), rolSolicitante: session.rol, fecha: today(), respuestaPor: INMO.currentUserName(), respuestaFecha: today(), detalle: { unidadId: u.id, proyectoId: u.proyectoId, cliente: compradores[0].nombre, asesorId: asesorId, montoCents: venta.inicialCents, dias: 0, descuentoPct: r.desc, extraCents: 0, mensaje: 'Descuento aprobado por gerente al registrar la venta.' } });
    }
    INMO.audit('Venta registrada', ventaId + ' · ' + u.codigo, compradores.map(function (c) { return c.nombre + ' (' + c.pct + ' %)'; }).join(', ') + ' · ' + money(precioVenta) + ' · ' + venta.formaPago + ' · ' + (r.sim.cuotas.length ? r.sim.cuotas.length + ' cuotas de ' + money(r.sim.cuotaBaseCents) : 'contado') + (sep ? ' · desde ' + sep.id : ''));
    INMO.save();
    INMO.closeModal(true);
    INMO.toast('Venta ' + ventaId + ' registrada. Plan ' + planId + ': ' + (r.sim.cuotas.length ? r.sim.cuotas.length + ' cuotas de ' + money(r.sim.cuotaBaseCents) : 'pago al contado') + '.', 'ok');
    INMO.renderCurrent();
  };

  PA['sale-void'] = function (el) {
    if (!INMO.exigePermiso('anularVenta', 'anular ventas')) return;
    INMO.refresh();
    const v = S.ventas.find(function (x) { return x.id === el.dataset.id; });
    if (!v || v.estado !== 'Vigente') { INMO.toast('La venta ya no está vigente.', 'error'); return; }
    const u = unidad(v.unidadId);
    INMO.openModal({
      title: 'Anular venta · ' + v.id,
      html: '<form class="form-grid" data-form="sale-void" data-id="' + esc(v.id) + '">' +
        '<p class="notice danger span2"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> La venta ' + esc(v.id) + ' de la unidad ' + esc(u ? u.codigo : '') + ' quedará <strong>Anulada</strong> y la unidad volverá a estar <strong>Disponible</strong>. Es una decisión del gerente y queda en auditoría.</p>' +
        '<label class="span2">Motivo de la anulación<input name="motivo" required minlength="4" maxlength="160" placeholder="Incumplimiento del comprador / error de registro…"></label>' +
        '<div class="modal-actions span2"><button type="button" class="btn ghost" data-act="modal-close">Cancelar</button><button type="submit" class="btn danger">Anular venta y liberar unidad</button></div></form>',
    });
  };

  PF['sale-void'] = function (form) {
    INMO.refresh();
    if (!INMO.permiso('anularVenta')) { INMO.toast('Solo el gerente puede anular ventas.', 'error'); return; }
    const v = S.ventas.find(function (x) { return x.id === form.dataset.id; });
    if (!v || v.estado !== 'Vigente') { INMO.toast('La venta no está vigente.', 'error'); return; }
    const motivo = String(new FormData(form).get('motivo') || '').trim();
    if (motivo.length < 4) { INMO.toast('Escribe el motivo de la anulación.', 'error'); return; }
    const u = unidad(v.unidadId);
    v.estado = 'Anulada'; v.motivoAnulacion = motivo; v.anuladaPor = INMO.currentUserName(); v.fechaAnulacion = today();
    S.planes.filter(function (p) { return p.ventaId === v.id; }).forEach(function (p) { p.estado = 'Cerrado'; });
    if (u) u.estado = 'Disponible';
    INMO.audit('Venta anulada', v.id + ' · ' + (u ? u.codigo : ''), 'Motivo: ' + motivo + '. Unidad liberada. Plan cerrado, pagos conservados.');
    INMO.save();
    INMO.closeModal(true);
    INMO.toast('Venta ' + v.id + ' anulada. La unidad ' + (u ? u.codigo : '') + ' volvió a estar disponible.', 'ok');
    INMO.renderCurrent();
  };

  PA['sale-deliver'] = function (el) {
    INMO.refresh();
    const v = S.ventas.find(function (x) { return x.id === el.dataset.id; });
    if (!v || v.estado !== 'Vigente') { INMO.toast('La venta no está vigente.', 'error'); return; }
    if (v.entrega === 'Entregada') { INMO.toast('La unidad ya figura entregada.', 'info'); return; }
    const cuotas = INMO.ventaCuotas(v);
    const chk = Core.puedeEntregar(v, cuotas, pol());
    if (chk.ok) {
      if (!INMO.permiso('aprobarEntregas')) { INMO.toast('Tu rol no permite marcar entregas.', 'error'); return; }
      v.entrega = 'Entregada'; v.fechaEntrega = today();
      INMO.audit('Unidad entregada', v.id + ' · ' + (unidad(v.unidadId) ? unidad(v.unidadId).codigo : ''), 'Saldo capital 0 y contrato cargado. Entrega conforme.');
      INMO.save();
      INMO.toast('Entrega registrada para ' + v.id + '.', 'ok');
      INMO.renderCurrent();
      return;
    }
    if (session.rol !== 'Gerente') {
      INMO.toast('No se puede marcar Entregada: ' + chk.motivo + ' Se requiere aprobación del gerente.', 'error');
      return;
    }
    INMO.confirmModal('Aprobar entrega con excepción',
      'La venta ' + v.id + ' tiene pendiente: ' + chk.motivo + ' Como gerente puedes aprobar la entrega como excepción; quedará registrada en auditoría.',
      'Aprobar entrega', function () {
        INMO.refresh();
        const vv = S.ventas.find(function (x) { return x.id === v.id; });
        vv.entrega = 'Entregada'; vv.fechaEntrega = today();
        vv.excepcionEntrega = { motivo: chk.motivo, aprobadoPor: INMO.currentUserName(), fecha: today() };
        INMO.audit('Entrega aprobada por excepción', vv.id + ' · ' + (unidad(vv.unidadId) ? unidad(vv.unidadId).codigo : ''), 'Motivo pendiente: ' + chk.motivo + '. Aprobó: ' + INMO.currentUserName());
        INMO.save();
        INMO.toast('Entrega aprobada por excepción para ' + vv.id + '.', 'ok');
        INMO.renderCurrent();
      }, true);
  };

  PA['block-open'] = function (el) {
    if (!INMO.exigePermiso('bloquearUnidad', 'bloquear unidades')) return;
    INMO.refresh();
    const u = unidad(el.dataset.id);
    if (!u) return;
    const check = Core.canReserveUnit(u, S);
    if (!check.ok) { INMO.toast(check.motivo, 'error'); return; }
    u.estado = 'Bloqueado';
    INMO.audit('Unidad bloqueada', u.codigo, 'Bloqueada temporalmente por ' + INMO.currentUserName() + '. No se puede separar ni vender.');
    INMO.save();
    INMO.toast('Unidad ' + u.codigo + ' bloqueada temporalmente.', 'ok');
    INMO.renderCurrent();
  };
  PA['unlock-open'] = function (el) {
    if (!INMO.exigePermiso('bloquearUnidad', 'liberar unidades bloqueadas')) return;
    INMO.refresh();
    const u = unidad(el.dataset.id);
    if (!u || u.estado !== 'Bloqueado') return;
    u.estado = 'Disponible';
    INMO.audit('Bloqueo liberado', u.codigo, 'La unidad vuelve a estar Disponible en la web.');
    INMO.save();
    INMO.toast('Unidad ' + u.codigo + ' disponible nuevamente.', 'ok');
    INMO.renderCurrent();
  };

  /* --- aprobaciones --- */
  PA['aprob-approve'] = function (el) {
    if (!INMO.exigePermiso('aprobarDescuento', 'aprobar descuentos')) return;
    INMO.refresh();
    const a = S.aprobaciones.find(function (x) { return x.id === el.dataset.id; });
    if (!a || a.estado !== 'Pendiente') { INMO.toast('La solicitud ya fue respondida.', 'info'); return; }
    const d = a.detalle || {};
    const u = unidad(d.unidadId);
    if (!u) { INMO.toast('La unidad de la solicitud ya no existe.', 'error'); return; }
    const check = Core.canReserveUnit(u, S);
    if (!check.ok) {
      a.estado = 'Rechazada'; a.respuestaPor = INMO.currentUserName(); a.respuestaFecha = today(); a.respuesta = 'La unidad ya no está disponible: ' + check.motivo;
      INMO.audit('Aprobación rechazada', a.id + ' · ' + u.codigo, 'La unidad ya no está disponible: ' + check.motivo);
      INMO.save();
      INMO.toast('No se pudo aprobar: ' + check.motivo, 'error');
      INMO.renderCurrent();
      return;
    }
    const id = 'S-' + pad(S.secuencias.separacion++);
    const vence = Core.addDays(today(), d.dias || pol().diasSeparacion);
    S.separaciones.unshift({ id: id, unidadId: u.id, proyectoId: u.proyectoId, asesorId: d.asesorId || 'A1', cliente: d.cliente || 'Cliente', montoCents: d.montoCents || 0, descuentoPct: d.descuentoPct || 0, fecha: today(), vence: vence, estado: 'Activa', origen: 'Panel', aprobacionId: a.id });
    u.estado = 'Separado';
    a.estado = 'Aprobada'; a.respuestaPor = INMO.currentUserName(); a.respuestaFecha = today(); a.separacionId = id;
    INMO.audit('Aprobación concedida', a.id + ' · ' + u.codigo, 'Descuento ' + (d.descuentoPct || 0) + ' % aprobado por gerente. Se creó la separación ' + id + ' hasta ' + vence + '.');
    INMO.save();
    INMO.toast('Aprobación concedida. Unidad ' + u.codigo + ' separada hasta el ' + fDate(vence) + '.', 'ok');
    INMO.renderCurrent();
  };
  PA['aprob-reject'] = function (el) {
    if (!INMO.exigePermiso('aprobarDescuento', 'rechazar solicitudes')) return;
    INMO.openModal({
      title: 'Rechazar solicitud',
      html: '<form class="form-grid" data-form="aprob-reject" data-id="' + esc(el.dataset.id) + '"><label class="span2">Motivo del rechazo<input name="motivo" required minlength="3" maxlength="140" placeholder="Descuento fuera de política"></label>' +
        '<div class="modal-actions span2"><button type="button" class="btn ghost" data-act="modal-close">Cancelar</button><button type="submit" class="btn danger">Rechazar</button></div></form>',
    });
  };
  PF['aprob-reject'] = function (form) {
    INMO.refresh();
    if (!INMO.permiso('aprobarDescuento')) { INMO.toast('Solo el gerente puede rechazar solicitudes.', 'error'); return; }
    const a = S.aprobaciones.find(function (x) { return x.id === form.dataset.id; });
    if (!a || a.estado !== 'Pendiente') return;
    const motivo = String(new FormData(form).get('motivo') || '').trim();
    if (motivo.length < 3) { INMO.toast('Escribe el motivo del rechazo.', 'error'); return; }
    a.estado = 'Rechazada'; a.respuestaPor = INMO.currentUserName(); a.respuestaFecha = today(); a.motivo = motivo;
    INMO.audit('Aprobación rechazada', a.id + ' · ' + (a.detalle ? a.detalle.unidadId : ''), 'Motivo: ' + motivo);
    INMO.save();
    INMO.closeModal(true);
    INMO.toast('Solicitud ' + a.id + ' rechazada.', 'ok');
    INMO.renderCurrent();
  };

  PC['credito-estado'] = function (el) {
    INMO.refresh();
    if (!(INMO.permiso('vender') || INMO.permiso('verCobranza') || INMO.permiso('aprobarDescuento'))) { INMO.toast('Tu rol no permite actualizar el crédito.', 'error'); return; }
    const v = S.ventas.find(function (x) { return x.id === el.dataset.id; });
    if (!v || !v.credito) return;
    const antes = v.credito.estado;
    v.credito.estado = el.value;
    INMO.audit('Crédito hipotecario actualizado', v.id + ' · ' + (unidad(v.unidadId) ? unidad(v.unidadId).codigo : ''), 'Estado: ' + antes + ' → ' + el.value + '. Banco: ' + (v.credito.banco || 'Por definir'));
    INMO.save();
    INMO.toast('Crédito de ' + v.id + ': ' + el.value + '.', 'ok');
    INMO.renderCurrent();
  };

  /* --- pagos y refinanciamiento --- */
  PA['pago-open'] = function (el) { openPaymentModal(el.dataset.id); };

  PF['pago-create'] = function (form) {
    INMO.refresh();
    if (!INMO.exigePermiso('registrarPago', 'registrar pagos')) return;
    const data = Object.fromEntries(new FormData(form).entries());
    const venta = S.ventas.find(function (v) { return v.id === form.dataset.id; });
    if (!venta || venta.estado !== 'Vigente') { INMO.toast('La venta no está vigente.', 'error'); return; }
    const montoCents = Core.toCents(Number(data.monto));
    if (!(montoCents > 0)) { INMO.toast('El monto debe ser mayor a 0.', 'error'); return; }
    const fecha = data.fecha || today();
    const rv = resumenVenta(venta);
    if (!rv.cuotas.length) { INMO.toast('La venta no tiene cuotas pendientes.', 'info'); return; }
    const totalPendiente = rv.cuotas.reduce(function (a, c) { return a + Math.max(0, c.capitalCents - c.pagadoCapitalCents) + Math.max(0, c.interesCents - c.pagadoInteresCents); }, 0);
    const res = Core.applyPayment(rv.cuotas, { montoCents: montoCents, fecha: fecha }, pol().moraMensualPct);
    if (res.sobranteCents > 0) { INMO.toast('El monto supera el saldo pendiente (' + money(totalPendiente) + '). Ajusta el importe.', 'error'); return; }
    if (res.aplicadoCents <= 0) { INMO.toast('El monto no alcanza a cubrir ninguna cuota.', 'error'); return; }
    const id = 'PG-' + pad(S.secuencias.pago++);
    const pago = {
      id: id, ventaId: venta.id, planId: venta.planId, fecha: fecha, montoCents: montoCents,
      metodo: data.metodo || 'Efectivo', comprobante: String(data.comprobante || '').trim() || ('RC-' + id), estado: 'Vigente',
      aplicaciones: res.aplicaciones, registradoPor: INMO.currentUserName(),
    };
    S.pagos.push(pago);
    const resumen = res.aplicaciones.map(function (a) { return 'cuota #' + a.cuotaN + ' (mora ' + Core.formatSoles(a.moraCents || 0) + ', interés ' + Core.formatSoles(a.interesCents || 0) + ', capital ' + Core.formatSoles(a.capitalCents || 0) + ')'; }).join('; ');
    INMO.audit('Pago registrado', id + ' · ' + venta.id, money(montoCents) + ' · ' + pago.metodo + ' · ' + resumen);
    INMO.save();
    INMO.closeModal(true);
    INMO.toast('Pago ' + id + ' registrado por ' + money(montoCents) + '. Saldo actualizado.', 'ok');
    INMO.renderCurrent();
  };

  PA['pago-void'] = function (el) {
    if (!INMO.exigePermiso('anularPago', 'anular pagos')) return;
    INMO.refresh();
    const p = S.pagos.find(function (x) { return x.id === el.dataset.id; });
    if (!p || p.estado !== 'Vigente') { INMO.toast('El pago ya está anulado.', 'info'); return; }
    INMO.openModal({
      title: 'Anular pago · ' + p.id,
      html: '<form class="form-grid" data-form="pago-void" data-id="' + esc(p.id) + '">' +
        '<p class="notice warn span2"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i> El pago de <strong>' + money(p.montoCents) + '</strong> (' + fDate(p.fecha) + ', ' + esc(p.metodo) + ') no se borra: queda como <strong>Anulado</strong> con su motivo y el saldo vuelve a su valor anterior.</p>' +
        '<label class="span2">Motivo de la anulación<input name="motivo" required minlength="4" maxlength="160" placeholder="Pago duplicado / error de caja…"></label>' +
        '<div class="modal-actions span2"><button type="button" class="btn ghost" data-act="modal-close">Cancelar</button><button type="submit" class="btn danger">Anular pago</button></div></form>',
    });
  };
  PF['pago-void'] = function (form) {
    INMO.refresh();
    if (!INMO.permiso('anularPago')) { INMO.toast('Tu rol no permite anular pagos.', 'error'); return; }
    const p = S.pagos.find(function (x) { return x.id === form.dataset.id; });
    if (!p || p.estado !== 'Vigente') return;
    const motivo = String(new FormData(form).get('motivo') || '').trim();
    if (motivo.length < 4) { INMO.toast('Escribe el motivo de la anulación.', 'error'); return; }
    p.estado = 'Anulado'; p.motivo = motivo; p.anuladoPor = INMO.currentUserName(); p.fechaAnulacion = today();
    INMO.audit('Pago anulado', p.id + ' · ' + p.ventaId, money(p.montoCents) + ' · Motivo: ' + motivo + '. El saldo volvió a su valor anterior.');
    INMO.save();
    INMO.closeModal(true);
    INMO.toast('Pago ' + p.id + ' anulado. El saldo volvió a su valor anterior.', 'ok');
    INMO.renderCurrent();
  };

  PA['refinance-open'] = function (el) {
    if (!INMO.exigePermiso('refinanciar', 'refinanciar planes')) return;
    INMO.refresh();
    const venta = S.ventas.find(function (v) { return v.id === el.dataset.id; });
    if (!venta || venta.estado !== 'Vigente') { INMO.toast('La venta no está vigente.', 'error'); return; }
    const rv = resumenVenta(venta);
    const saldo = rv.resumen.saldoCapitalCents;
    if (saldo <= 0) { INMO.toast('La venta no tiene saldo de capital por refinanciar.', 'info'); return; }
    const html = '<form class="form-grid" data-form="refinance" data-id="' + esc(venta.id) + '">' +
      '<p class="notice info span2"><i class="fa-solid fa-arrows-rotate" aria-hidden="true"></i> Refinanciar <strong>' + esc(venta.id) + '</strong> crea un plan nuevo por el saldo de capital <strong>' + money(saldo) + '</strong> y cierra el plan actual (' + esc(venta.planId) + '). Los pagos anteriores se conservan en el historial.</p>' +
      '<label>Nuevo plazo (cuotas)<input name="plazo" type="number" min="1" max="360" step="1" value="12" required></label>' +
      '<label>Nueva TEA (%)<input name="tea" type="number" min="0" max="100" step="0.1" value="' + esc(pol().teaDefaultPct) + '" required></label>' +
      '<label>Primera cuota<input name="fechaPrimera" type="date" value="' + Core.addMonths(today(), 1) + '" required></label>' +
      '<label>Tipo de plan<select name="tipo">' + Core.FORMAS_PAGO.map(function (f) { return '<option' + (f === 'Financiamiento directo' ? ' selected' : '') + '>' + esc(f) + '</option>'; }).join('') + '</select></label>' +
      '<div class="span2" id="refi-preview"></div>' +
      '<div class="modal-actions span2"><button type="button" class="btn ghost" data-act="modal-close">Cancelar</button><button type="submit" class="btn primary"><i class="fa-solid fa-arrows-rotate"></i> Refinanciar</button></div></form>';
    INMO.openModal({
      title: 'Refinanciar plan · ' + venta.id, html: html, wide: true,
      onMount: function (root) {
        const form = root.querySelector('form');
        function upd() {
          const n = Math.round(Number(form.plazo.value) || 0), tea = Number(form.tea.value) || 0;
          let sim = null;
          try { sim = Core.simulatePlan({ precioCents: saldo, inicialPct: 0, n: n, teaPct: tea, fechaPrimera: form.fechaPrimera.value }); } catch (e) { /* inválido */ }
          form.querySelector('#refi-preview').innerHTML = sim ? '<div class="kpi-row"><div class="kpi"><span>Saldo a financiar</span><strong>' + money(saldo) + '</strong></div><div class="kpi"><span>Nueva cuota</span><strong>' + money(sim.cuotaBaseCents) + '</strong></div><div class="kpi"><span>Intereses</span><strong>' + money(sim.totalInteresesCents) + '</strong></div><div class="kpi"><span>Total a pagar</span><strong>' + money(sim.totalPagarCents) + '</strong></div></div>' : '<p class="notice warn">Revisa el plazo y la tasa.</p>';
        }
        form.addEventListener('input', upd);
        form.addEventListener('change', upd);
        upd();
      },
    });
  };

  PF['refinance'] = function (form) {
    INMO.refresh();
    if (!INMO.exigePermiso('refinanciar', 'refinanciar planes')) return;
    const venta = S.ventas.find(function (v) { return v.id === form.dataset.id; });
    if (!venta || venta.estado !== 'Vigente') { INMO.toast('La venta no está vigente.', 'error'); return; }
    const data = Object.fromEntries(new FormData(form).entries());
    const n = Math.round(Number(data.plazo) || 0), tea = Math.max(0, Number(data.tea) || 0);
    const rv = resumenVenta(venta);
    const saldo = rv.resumen.saldoCapitalCents;
    if (saldo <= 0) { INMO.toast('No hay saldo de capital por refinanciar.', 'info'); return; }
    if (!(n >= 1 && n <= 360)) { INMO.toast('El plazo debe estar entre 1 y 360 cuotas.', 'error'); return; }
    const oldPlan = planDeVenta(venta);
    if (!oldPlan) { INMO.toast('La venta no tiene plan de pagos.', 'error'); return; }
    let res;
    try {
      res = Core.refinancePlan({ id: oldPlan.id, tipo: oldPlan.tipo, cuotas: rv.cuotas }, { n: n, teaPct: tea, fechaPrimera: data.fechaPrimera || Core.addMonths(today(), 1), tipo: data.tipo || 'Financiamiento directo' });
    } catch (e) { INMO.toast(e.message, 'error'); return; }
    const nuevoId = 'PL-' + pad(S.secuencias.plan++);
    const nuevo = res.nuevo;
    nuevo.id = nuevoId; nuevo.ventaId = venta.id; nuevo.fechaCreacion = today();
    nuevo.cuotasBase = (nuevo.cuotasBase || nuevo.cuotas).map(function (c) { return Object.assign({}, c); });
    delete nuevo.cuotas;
    oldPlan.estado = 'Reemplazado'; oldPlan.reemplazadoPor = nuevoId; oldPlan.fechaReemplazo = today();
    S.planes.push(nuevo);
    venta.planId = nuevoId;
    INMO.audit('Plan refinanciado', venta.id + ' · ' + oldPlan.id + ' → ' + nuevoId, 'Saldo capital ' + money(saldo) + ' · ' + n + ' cuotas de ' + money(nuevo.cuotaBaseCents) + ' · TEA ' + tea + ' % · plan anterior cerrado.');
    INMO.save();
    INMO.closeModal(true);
    INMO.toast('Plan refinanciado: ' + nuevoId + ' con ' + n + ' cuotas de ' + money(nuevo.cuotaBaseCents) + '.', 'ok');
    INMO.renderCurrent();
  };

  /* --- prospectos --- */
  function openProspectAddModal() {
    if (!['Asesor', 'Jefe de ventas', 'Gerente'].includes(session.rol)) { INMO.toast('Tu rol no permite registrar prospectos.', 'error'); return; }
    const unidadesDisp = S.unidades.filter(function (u) { return ['Disponible', 'Separado'].includes(u.estado); });
    const asesorFijo = session.rol === 'Asesor';
    const html = '<form class="form-grid" data-form="prospect-add">' +
      '<label>Nombre<input name="nombre" required maxlength="80"></label>' +
      '<label>WhatsApp<input name="whatsapp" type="tel" inputmode="tel" required pattern="\\d{9}" maxlength="9" placeholder="9xx xxx xxx"></label>' +
      '<label>Origen<select name="origen"><option>Oficina</option><option>Facebook</option><option>Web</option><option>Referido</option><option>Llamada</option></select></label>' +
      '<label>Asesor<select name="asesorId"' + (asesorFijo ? ' disabled' : '') + '>' + S.asesores.map(function (a) { return '<option value="' + esc(a.id) + '"' + (a.id === session.asesorId ? ' selected' : '') + '>' + esc(a.nombre) + '</option>'; }).join('') + '</select>' + (asesorFijo ? '<input type="hidden" name="asesorId" value="' + esc(session.asesorId) + '">' : '') + '</label>' +
      '<label class="span2">Unidad de interés<select name="unidadId"><option value="">Sin unidad específica</option>' + unidadesDisp.map(function (u) { const p = proyecto(u.proyectoId); return '<option value="' + esc(u.id) + '">' + esc(u.codigo) + ' · ' + esc(p ? p.nombre : '') + ' · ' + money(u.precioCents) + '</option>'; }).join('') + '</select></label>' +
      '<label>Interés / nota<input name="interes" maxlength="100" placeholder="Busca lote para vivienda"></label>' +
      '<label>Próxima llamada<input name="proxima" type="date" value="' + Core.addDays(today(), 1) + '"></label>' +
      '<div class="modal-actions span2"><button type="button" class="btn ghost" data-act="modal-close">Cancelar</button><button type="submit" class="btn primary">Registrar interesado</button></div></form>';
    INMO.openModal({ title: 'Registrar interesado', html: html, wide: true });
  }
  PA['prospect-add-open'] = openProspectAddModal;
  PF['prospect-add'] = function (form) {
    INMO.refresh();
    if (!['Asesor', 'Jefe de ventas', 'Gerente'].includes(session.rol)) { INMO.toast('Tu rol no permite registrar prospectos.', 'error'); return; }
    const data = Object.fromEntries(new FormData(form).entries());
    const nombre = String(data.nombre || '').trim();
    const wa = String(data.whatsapp || '').replace(/\D/g, '');
    if (nombre.length < 2) { INMO.toast('Escribe el nombre del interesado.', 'error'); return; }
    if (wa.length !== 9) { INMO.toast('El WhatsApp debe tener 9 dígitos.', 'error'); return; }
    const asesorId = data.asesorId || session.asesorId;
    const u = data.unidadId ? unidad(data.unidadId) : null;
    const p = u ? proyecto(u.proyectoId) : null;
    const id = 'P-' + pad(S.secuencias.prospecto++);
    S.prospectos.unshift({ id: id, nombre: nombre, whatsapp: wa, origen: data.origen || 'Oficina', interes: String(data.interes || '').trim() || (p ? p.nombre : 'Proyectos SBM'), unidadId: u ? u.id : '', proyectoId: u ? u.proyectoId : '', asesorId: asesorId, estado: 'Nuevo', proximaAccion: data.proxima || Core.addDays(today(), 1), fecha: today(), seguimientos: [] });
    INMO.audit('Prospecto registrado', id + ' · ' + (u ? u.codigo : 'general'), nombre + ' · origen ' + (data.origen || 'Oficina') + ' · asesor ' + INMO.asesorName(asesorId));
    INMO.save();
    INMO.closeModal(true);
    INMO.toast('Prospecto ' + id + ' registrado.', 'ok');
    INMO.renderCurrent();
  };

  PA['prospect-call'] = function (el) {
    INMO.refresh();
    if (!['Asesor', 'Jefe de ventas', 'Gerente'].includes(session.rol)) { INMO.toast('Tu rol no permite editar prospectos.', 'error'); return; }
    const p = S.prospectos.find(function (x) { return x.id === el.dataset.id; });
    if (!p) return;
    if (session.rol === 'Asesor' && p.asesorId !== session.asesorId) { INMO.toast('Este prospecto está asignado a otro asesor.', 'error'); return; }
    const estados = ['Nuevo', 'Contactado', 'Visita', 'Cotización', 'Separado', 'Perdido'];
    INMO.openModal({
      title: 'Registrar llamada · ' + p.nombre,
      html: '<form class="form-grid" data-form="prospect-call" data-id="' + esc(p.id) + '">' +
        '<label>Nuevo estado<select name="estado">' + estados.map(function (e) { return '<option' + (p.estado === e ? ' selected' : '') + '>' + e + '</option>'; }).join('') + '</select></label>' +
        '<label>Próxima acción<input name="proxima" type="date" value="' + (p.proximaAccion || Core.addDays(today(), 2)) + '"></label>' +
        '<label class="span2">Nota de la llamada<textarea name="nota" rows="3" required minlength="4" maxlength="280" placeholder="Qué pidió, qué duda tiene, qué se acordó…"></textarea></label>' +
        '<div class="modal-actions span2"><button type="button" class="btn ghost" data-act="modal-close">Cancelar</button><button type="submit" class="btn primary">Guardar seguimiento</button></div></form>',
    });
  };
  PF['prospect-call'] = function (form) {
    INMO.refresh();
    const p = S.prospectos.find(function (x) { return x.id === form.dataset.id; });
    if (!p) return;
    if (!['Asesor', 'Jefe de ventas', 'Gerente'].includes(session.rol)) { INMO.toast('Tu rol no permite editar prospectos.', 'error'); return; }
    if (session.rol === 'Asesor' && p.asesorId !== session.asesorId) { INMO.toast('Este prospecto está asignado a otro asesor.', 'error'); return; }
    const data = Object.fromEntries(new FormData(form).entries());
    const nota = String(data.nota || '').trim();
    if (nota.length < 4) { INMO.toast('Escribe la nota de la llamada.', 'error'); return; }
    p.seguimientos = p.seguimientos || [];
    p.seguimientos.push({ fecha: today(), nota: nota, por: INMO.currentUserName() });
    p.estado = data.estado || p.estado;
    p.proximaAccion = data.proxima || p.proximaAccion;
    INMO.audit('Seguimiento de prospecto', p.id + ' · ' + p.nombre, 'Estado ' + p.estado + ' · próxima acción ' + (p.proximaAccion || '—') + ' · ' + nota.slice(0, 90));
    INMO.save();
    INMO.closeModal(true);
    INMO.toast('Seguimiento guardado para ' + p.nombre + '.', 'ok');
    INMO.renderCurrent();
  };
  PC['prospect-assign'] = function (el) {
    INMO.refresh();
    if (!INMO.exigePermiso('asignarProspectos', 'asignar prospectos')) return;
    const p = S.prospectos.find(function (x) { return x.id === el.dataset.id; });
    if (!p) return;
    const antes = p.asesorId;
    p.asesorId = el.value;
    INMO.audit('Prospecto reasignado', p.id + ' · ' + p.nombre, INMO.asesorName(antes) + ' → ' + INMO.asesorName(p.asesorId));
    INMO.save();
    INMO.toast(p.nombre + ' ahora lo atiende ' + INMO.asesorName(p.asesorId) + '.', 'ok');
    INMO.renderCurrent();
  };

  /* --- proformas --- */
  PA['proforma-new'] = function () { openProformaModal(); };
  PA['proforma-open'] = function (el) { openProformaModal(el.dataset.id); };
  PF['proforma-create'] = function (form) {
    INMO.refresh();
    if (!INMO.exigePermiso('crearProforma', 'crear proformas')) return;
    const r = leerProformaForm(form);
    if (r.error) { INMO.toast(r.error, 'error'); return; }
    const data = r.data;
    const cliente = String(data.cliente || '').trim();
    if (cliente.length < 2) { INMO.toast('Escribe el nombre del cliente.', 'error'); return; }
    if (!['Disponible', 'Separado'].includes(r.u.estado)) { INMO.toast('La unidad ya no está disponible.', 'error'); return; }
    if (r.desc > pol().topeDescuentoPct && session.rol !== 'Gerente') { INMO.toast('El descuento supera el tope de ' + pol().topeDescuentoPct + ' %. Requiere aprobación del gerente.', 'error'); return; }
    const validez = Math.round(Number(data.validez) || pol().validezProformaDias);
    const codigo = 'PR-' + pad(S.secuencias.proforma++);
    const proforma = {
      id: codigo, codigo: codigo, fecha: today(), vence: Core.addDays(today(), Math.min(30, Math.max(1, validez))),
      unidadId: r.u.id, proyectoId: r.u.proyectoId, cliente: cliente, asesorId: session.asesorId,
      descuentoPct: r.desc, precioListaCents: r.u.precioCents, precioVentaCents: r.precioVenta,
      formaPago: data.formaPago || 'Financiamiento directo', inicialPct: r.inicialPct, inicialCents: r.sim.inicialCents,
      saldoCents: r.sim.saldoCents, n: r.n, teaPct: r.tea, cuotaBaseCents: r.sim.cuotaBaseCents,
      totalInteresesCents: r.sim.totalInteresesCents, totalPagarCents: r.sim.totalPagarCents,
      cuotas: r.sim.cuotas.map(function (c) { return { n: c.n, fecha: c.fecha, capitalCents: c.capitalCents, interesCents: c.interesCents, cuotaCents: c.cuotaCents }; }),
      estado: 'Vigente', notas: 'Precio sujeto a disponibilidad de la unidad. La separación confirma la reserva.',
      emitidoPor: INMO.currentUserName(),
    };
    S.proformas.push(proforma);
    INMO.audit('Proforma generada', codigo + ' · ' + r.u.codigo, cliente + ' · ' + money(r.precioVenta) + ' · ' + proforma.formaPago + ' · vigencia ' + fDate(proforma.vence) + (r.desc ? ' · descuento ' + r.desc + ' %' : ''));
    INMO.save();
    INMO.closeModal(true);
    INMO.toast('Proforma ' + codigo + ' generada. Puedes imprimirla o guardarla en PDF.', 'ok');
    INMO.renderCurrent();
  };
  PA['proforma-print'] = function (el) {
    const pr = S.proformas.find(function (x) { return x.id === el.dataset.id; });
    if (!pr) return;
    INMO.audit('Proforma impresa', pr.codigo + ' · ' + pr.cliente, 'Vista de impresión / PDF abierta.');
    INMO.save();
    abrirImpresion(printHtml(pr));
  };

  /* --- unidades / importación / editor --- */
  PC['unit-filter'] = function (el) {
    UI.unidFiltros[el.dataset.key] = el.value;
    INMO.renderCurrent();
  };
  PC['unit-search'] = function (el) {
    UI.unidFiltros.q = el.value.trim();
    INMO.renderCurrent();
  };
  PA['units-sample'] = function () {
    const ta = document.getElementById('import-text');
    if (!ta) return;
    const pr = proyecto((document.querySelector('form[data-form="units-import"] select[name="proyectoId"]') || {}).value || UI.panelProyecto);
    const esLote = !pr || pr.tipo === 'lotes';
    ta.value = esLote
      ? 'codigo;zona;area;frente;fondo;precio;estado\nD-01;D;120;8;15;45000;Disponible\nD-02;D;120;8;15;45000;Disponible\nD-03;D;150;10;15;56250;Disponible'
      : 'codigo;zona;area;precio;estado\n105;Piso 1;68;186000;Disponible\n106;Piso 1;68;186000;Disponible\n107;Piso 1;68;186000;Disponible';
    ta.focus();
  };
  PF['units-import'] = function (form) {
    INMO.refresh();
    const data = Object.fromEntries(new FormData(form).entries());
    const pr = proyecto(data.proyectoId);
    if (!pr) { INMO.toast('Elige un proyecto válido.', 'error'); return; }
    const parsed = Core.parseUnitsCSV(data.texto);
    if (!parsed.rows.length) {
      INMO.toast(parsed.errors[0] || 'No se encontraron filas válidas para importar.', 'error');
      return;
    }
    let agregadas = 0, duplicadas = 0;
    const w = pr.tipo === 'lotes' ? 106 : 170, h = pr.tipo === 'lotes' ? 132 : 92;
    parsed.rows.forEach(function (row) {
      const existe = S.unidades.some(function (u) { return u.proyectoId === pr.id && u.codigo.toUpperCase() === row.codigo.toUpperCase(); });
      if (existe) { duplicadas += 1; return; }
      const rect = findFreeRect(pr, w, h);
      const dims = pr.tipo === 'lotes' && row.frenteM && row.fondoM ? [row.frenteM, row.fondoM] : [null, null];
      S.unidades.push({
        id: row.codigo, empresaId: 'E1', proyectoId: pr.id, codigo: row.codigo, tipo: pr.tipo === 'lotes' ? 'Lote' : 'Departamento',
        zona: row.zona || (pr.tipo === 'lotes' ? 'Importada' : 'Sin piso'), piso: pr.tipo === 'edificio' ? 0 : null,
        areaM2: row.areaM2, frenteM: dims[0], fondoM: dims[1], precioCents: row.precioCents, estado: row.estado,
        modeloId: pr.tipo === 'edificio' ? (S.modelos[0] ? S.modelos[0].id : null) : null, rect: rect,
        linderos: pr.tipo === 'lotes' ? { frente: 'Por definir', fondo: 'Por definir', izquierda: 'Por definir', derecha: 'Por definir' } : null,
        escenasTour: [],
      });
      agregadas += 1;
    });
    INMO.audit('Importación de unidades', pr.nombre, agregadas + ' unidades agregadas · ' + duplicadas + ' duplicadas omitidas · ' + parsed.errors.length + ' filas con error.');
    INMO.save();
    UI.panelProyecto = pr.id;
    UI.unidResult = 'Se importaron ' + agregadas + ' unidades' + (duplicadas ? ' (' + duplicadas + ' duplicadas omitidas)' : '') + (parsed.errors.length ? ' · ' + parsed.errors.length + ' fila(s) con error: ' + parsed.errors.slice(0, 2).join(' ') : '') + '.';
    INMO.toast(agregadas + ' unidades importadas al proyecto ' + pr.nombre + '.', agregadas ? 'ok' : 'info');
    INMO.renderCurrent();
  };

  PA['unit-add-open'] = function () {
    INMO.refresh();
    const html = '<form class="form-grid" data-form="unit-add">' +
      '<label>Proyecto<select name="proyectoId" required>' + S.proyectos.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === UI.panelProyecto ? ' selected' : '') + '>' + esc(p.nombre) + ' (' + esc(p.tipo) + ')</option>'; }).join('') + '</select></label>' +
      '<label>Código<input name="codigo" required maxlength="12" placeholder="E-01"></label>' +
      '<label>Zona / piso<input name="zona" maxlength="30" placeholder="D / Piso 1"></label>' +
      '<label>Área (m²)<input name="area" type="number" min="1" step="0.01" value="120" required></label>' +
      '<label>Precio (S/)<input name="precio" type="number" min="100" step="100" value="45000" required></label>' +
      '<label>Frente (m) <small>lotes</small><input name="frente" type="number" min="1" step="0.01" placeholder="8"></label>' +
      '<label>Fondo (m) <small>lotes</small><input name="fondo" type="number" min="1" step="0.01" placeholder="15"></label>' +
      '<label>Estado inicial<select name="estado"><option>Disponible</option><option>Bloqueado</option></select></label>' +
      '<div class="modal-actions span2"><button type="button" class="btn ghost" data-act="modal-close">Cancelar</button><button type="submit" class="btn primary">Agregar unidad</button></div></form>';
    INMO.openModal({ title: 'Agregar unidad', html: html, wide: true });
  };
  PF['unit-add'] = function (form) {
    INMO.refresh();
    const data = Object.fromEntries(new FormData(form).entries());
    const pr = proyecto(data.proyectoId);
    if (!pr) { INMO.toast('Proyecto inválido.', 'error'); return; }
    const codigo = String(data.codigo || '').trim().toUpperCase();
    if (codigo.length < 2) { INMO.toast('Escribe un código de unidad.', 'error'); return; }
    if (S.unidades.some(function (u) { return u.proyectoId === pr.id && u.codigo.toUpperCase() === codigo; })) { INMO.toast('Ya existe una unidad con ese código en el proyecto.', 'error'); return; }
    const area = Number(data.area), precio = Core.toCents(Number(data.precio));
    if (!(area > 0) || !(precio > 0)) { INMO.toast('Área y precio deben ser mayores a 0.', 'error'); return; }
    const w = pr.tipo === 'lotes' ? 106 : 170, h = pr.tipo === 'lotes' ? 132 : 92;
    const rect = findFreeRect(pr, w, h);
    S.unidades.push({
      id: codigo, empresaId: 'E1', proyectoId: pr.id, codigo: codigo, tipo: pr.tipo === 'lotes' ? 'Lote' : 'Departamento',
      zona: String(data.zona || '').trim() || (pr.tipo === 'lotes' ? 'Nueva' : 'Sin piso'), piso: null,
      areaM2: area, frenteM: Number(data.frente) || null, fondoM: Number(data.fondo) || null,
      precioCents: precio, estado: data.estado === 'Bloqueado' ? 'Bloqueado' : 'Disponible',
      modeloId: pr.tipo === 'edificio' ? (S.modelos[0] ? S.modelos[0].id : null) : null, rect: rect,
      linderos: pr.tipo === 'lotes' ? { frente: 'Por definir', fondo: 'Por definir', izquierda: 'Por definir', derecha: 'Por definir' } : null,
      escenasTour: [],
    });
    INMO.audit('Unidad agregada', codigo + ' · ' + pr.nombre, 'Área ' + area + ' m² · ' + money(precio) + ' · estado ' + (data.estado || 'Disponible'));
    INMO.save();
    INMO.closeModal(true);
    INMO.toast('Unidad ' + codigo + ' agregada al plano de ' + pr.nombre + '.', 'ok');
    INMO.renderCurrent();
  };

  /* --- editor --- */
  PA['editor-select'] = function (el) { UI.editorUnidad = el.dataset.id; INMO.renderCurrent(); };
  INMO.editorAddAt = function (svg, rect, clientX, clientY, pr) {
    if (!INMO.exigePermiso('editarPlano', 'editar el plano')) return;
    pr = pr || proyecto(UI.panelProyecto);
    if (!pr) return;
    INMO.refresh();
    if (pr.id !== (proyecto(UI.panelProyecto) || {}).id) UI.panelProyecto = pr.id;
    const x = (clientX - rect.left) / rect.width * pr.plano.w;
    const y = (clientY - rect.top) / rect.height * pr.plano.h;
    const w = pr.tipo === 'lotes' ? 106 : 170, h = pr.tipo === 'lotes' ? 132 : 92;
    const rx = Math.round(Math.min(Math.max(x - w / 2, 4), pr.plano.w - w - 4));
    const ry = Math.round(Math.min(Math.max(y - h / 2, 4), pr.plano.h - h - 4));
    let n = 1;
    let code = 'N-' + pad(n, 2);
    while (S.unidades.some(function (u) { return u.proyectoId === pr.id && u.codigo === code; })) { n += 1; code = 'N-' + pad(n, 2); }
    const avg = Math.round(S.unidades.filter(function (u) { return u.proyectoId === pr.id; }).reduce(function (a, u) { return a + u.precioCents; }, 0) / Math.max(1, S.unidades.filter(function (u) { return u.proyectoId === pr.id; }).length));
    const nueva = {
      id: code, empresaId: 'E1', proyectoId: pr.id, codigo: code, tipo: pr.tipo === 'lotes' ? 'Lote' : 'Departamento',
      zona: pr.tipo === 'lotes' ? 'Sin zona' : 'Sin piso', piso: null, areaM2: pr.tipo === 'lotes' ? 120 : 68,
      frenteM: pr.tipo === 'lotes' ? 8 : null, fondoM: pr.tipo === 'lotes' ? 15 : null,
      precioCents: Math.round(avg / 100) * 100 || 4500000, estado: 'Disponible',
      modeloId: pr.tipo === 'edificio' ? (S.modelos[0] ? S.modelos[0].id : null) : null, rect: [rx, ry, w, h],
      linderos: pr.tipo === 'lotes' ? { frente: 'Por definir', fondo: 'Por definir', izquierda: 'Por definir', derecha: 'Por definir' } : null,
      escenasTour: [],
    };
    S.unidades.push(nueva);
    UI.editorUnidad = code;
    INMO.audit('Unidad dibujada en el plano', code + ' · ' + pr.nombre, 'Rectángulo en (' + rx + ', ' + ry + ') de ' + w + '×' + h + ' en el plano.');
    INMO.save();
    INMO.toast('Unidad ' + code + ' creada. Ajusta sus datos en el panel derecho.', 'ok');
    INMO.renderCurrent();
  };
  PF['editor-save'] = function (form) {
    INMO.refresh();
    if (!INMO.exigePermiso('editarPlano', 'editar el plano')) return;
    const u = unidad(form.dataset.id);
    if (!u) { INMO.toast('Unidad no encontrada.', 'error'); return; }
    const pr = proyecto(u.proyectoId);
    const data = Object.fromEntries(new FormData(form).entries());
    const codigo = String(data.codigo || '').trim().toUpperCase();
    if (codigo.length < 2) { INMO.toast('El código es obligatorio.', 'error'); return; }
    if (S.unidades.some(function (x) { return x.id !== u.id && x.proyectoId === u.proyectoId && x.codigo.toUpperCase() === codigo; })) { INMO.toast('Ya existe otra unidad con ese código.', 'error'); return; }
    const area = Number(data.area), precioCents = Core.toCents(Number(data.precio));
    if (!(area > 0) || !(precioCents > 0)) { INMO.toast('Área y precio deben ser mayores a 0.', 'error'); return; }
    const rw = Math.max(40, Number(data.rw) || u.rect[2]), rh = Math.max(40, Number(data.rh) || u.rect[3]);
    const rx = Math.min(Math.max(0, Number(data.rx) || 0), Math.max(0, pr.plano.w - rw));
    const ry = Math.min(Math.max(0, Number(data.ry) || 0), Math.max(0, pr.plano.h - rh));
    const antes = u.codigo + ' · ' + u.areaM2 + ' m² · ' + Core.formatSoles(u.precioCents);
    const oldId = u.id;
    u.codigo = codigo; u.id = codigo; u.zona = String(data.zona || '').trim(); u.areaM2 = area; u.precioCents = precioCents;
    if (u.tipo === 'Lote') { u.frenteM = Number(data.frente) || u.frenteM; u.fondoM = Number(data.fondo) || u.fondoM; }
    u.rect = [rx, ry, rw, rh];
    if (oldId !== codigo) {
      S.escenas.forEach(function (e) { if (e.ambito === 'unidad' && e.refId === oldId) e.refId = codigo; });
      S.prospectos.forEach(function (x) { if (x.unidadId === oldId) x.unidadId = codigo; });
      UI.editorUnidad = codigo; UI.panelUnidad = null;
    }
    INMO.audit('Unidad editada', codigo + ' · ' + (pr ? pr.nombre : ''), 'Antes: ' + antes + ' → ahora: ' + u.areaM2 + ' m² · ' + Core.formatSoles(u.precioCents));
    INMO.save();
    INMO.toast('Cambios guardados en ' + codigo + '. La web pública ya los muestra.', 'ok');
    INMO.renderCurrent();
  };
  PA['editor-delete'] = function (el) {
    if (!INMO.exigePermiso('editarPlano', 'eliminar unidades')) return;
    INMO.refresh();
    const u = unidad(el.dataset.id);
    if (!u) return;
    if (u.estado !== 'Disponible' || cuentaSep(u.id) || ventaActiva(u.id)) { INMO.toast('Solo se puede eliminar una unidad disponible sin separación ni venta.', 'error'); return; }
    INMO.confirmModal('Eliminar unidad ' + u.codigo, 'Se quitará la unidad del plano y del inventario. Esta acción queda en auditoría.', 'Eliminar', function () {
      const idx = S.unidades.findIndex(function (x) { return x.id === u.id; });
      if (idx >= 0) S.unidades.splice(idx, 1);
      S.escenas = S.escenas.filter(function (e) { return !(e.ambito === 'unidad' && e.refId === u.id); });
      INMO.audit('Unidad eliminada', u.codigo, 'Unidad disponible eliminada del inventario por ' + INMO.currentUserName() + '.');
      UI.editorUnidad = null;
      INMO.save();
      INMO.toast('Unidad ' + u.codigo + ' eliminada.', 'ok');
      INMO.renderCurrent();
    }, true);
  };

  /* --- escenas --- */
  PA['scene-select'] = function (el) { UI.escenaEdit = el.dataset.id; INMO.renderCurrent(); };
  PC['scene-publish'] = function (el) {
    INMO.refresh();
    if (!INMO.exigePermiso('editarEscenas', 'editar escenas')) { INMO.toast('Tu rol no permite editar escenas.', 'error'); el.checked = !el.checked; return; }
    const sc = S.escenas.find(function (e) { return e.id === el.dataset.id; });
    if (!sc) return;
    sc.publicada = el.checked;
    INMO.audit(el.checked ? 'Escena publicada' : 'Escena ocultada', sc.nombre, 'Recorrido: ' + sc.ambito + ' ' + sc.refId + '.');
    INMO.save();
    INMO.toast('Escena «' + sc.nombre + '» ' + (el.checked ? 'visible' : 'oculta') + ' en la web pública.', 'ok');
  };
  PF['scene-add'] = function (form) {
    INMO.refresh();
    if (!INMO.exigePermiso('editarEscenas', 'agregar escenas')) return;
    const key = form.dataset.id;
    const parts = key.split(':');
    const ambito = parts[0], refId = parts.slice(1).join(':');
    const data = Object.fromEntries(new FormData(form).entries());
    const nombre = String(data.nombre || '').trim();
    if (nombre.length < 2) { INMO.toast('Escribe el nombre de la escena.', 'error'); return; }
    if (!INMO.PANOS[data.panorama]) { INMO.toast('Elige un panorama válido.', 'error'); return; }
    const grupo = INMO.tourSceneForGroup(ambito, refId);
    const id = 'esc-' + refId.replace(/[^a-z0-9]/gi, '').toLowerCase() + '-' + Date.now().toString(36).slice(-4) + (grupo.length + 1);
    const escena = { id: id, ambito: ambito, refId: refId, nombre: nombre, tipo: data.tipo || 'Render', panorama: data.panorama, orden: grupo.length + 1, publicada: Boolean(data.publicada), hotspots: [] };
    S.escenas.push(escena);
    if (ambito === 'unidad') {
      const u = unidad(refId);
      if (u) { u.escenasTour = Array.isArray(u.escenasTour) ? u.escenasTour : []; u.escenasTour.push(id); }
    }
    INMO.audit('Escena agregada', nombre, 'Recorrido ' + ambito + ' ' + refId + ' · panorama ' + data.panorama + ' · ' + escena.tipo);
    UI.escenaEdit = id;
    INMO.save();
    INMO.toast('Escena «' + nombre + '» agregada.', 'ok');
    INMO.renderCurrent();
  };
  PF['hotspot-add'] = function (form) {
    INMO.refresh();
    if (!INMO.exigePermiso('editarEscenas', 'editar escenas')) return;
    const sc = S.escenas.find(function (e) { return e.id === form.dataset.id; });
    if (!sc) return;
    const data = Object.fromEntries(new FormData(form).entries());
    const label = String(data.label || '').trim();
    const tipo = data.tipo || 'medida';
    const valor = String(data.valor || '').trim();
    const destino = data.destino || '';
    const x = Number(data.x), y = Number(data.y);
    if (label.length < 2) { INMO.toast('Escribe la etiqueta del punto.', 'error'); return; }
    if (tipo === 'ir' && !destino) { INMO.toast('Elige la escena destino para un punto «ir».', 'error'); return; }
    if (tipo !== 'ir' && valor.length < 2) { INMO.toast('Escribe el valor (medida o mueble) que verá el comprador.', 'error'); return; }
    if (!(x >= 0 && x <= 1600) || !(y >= 0 && y <= 700)) { INMO.toast('La posición debe estar entre X 0-1600 e Y 0-700.', 'error'); return; }
    sc.hotspots = sc.hotspots || [];
    const h = { id: 'h' + Date.now().toString(36).slice(-5), x: Math.round(x), y: Math.round(y), label: label, tipo: tipo };
    if (tipo === 'ir') h.destino = destino; else h.valor = valor;
    sc.hotspots.push(h);
    INMO.audit('Punto agregado a escena', sc.nombre, label + ' · ' + tipo + ' · (' + h.x + ', ' + h.y + ')');
    INMO.save();
    INMO.toast('Punto agregado a «' + sc.nombre + '».', 'ok');
    INMO.renderCurrent();
  };
  PA['hotspot-delete'] = function (el) {
    if (!INMO.exigePermiso('editarEscenas', 'editar escenas')) return;
    INMO.refresh();
    if (!UI.escenaEdit) return;
    const sc = S.escenas.find(function (e) { return e.id === UI.escenaEdit; });
    if (!sc) return;
    const h = (sc.hotspots || []).find(function (x) { return x.id === el.dataset.id; });
    if (!h) return;
    sc.hotspots = sc.hotspots.filter(function (x) { return x.id !== h.id; });
    INMO.audit('Punto eliminado', sc.nombre, h.label);
    INMO.save();
    INMO.toast('Punto «' + h.label + '» quitado.', 'ok');
    INMO.renderCurrent();
  };
  PF['room-add'] = function (form) {
    INMO.refresh();
    if (!INMO.exigePermiso('editarEscenas', 'editar medidas')) return;
    const m = INMO.modeloById(form.dataset.id);
    if (!m) return;
    const data = Object.fromEntries(new FormData(form).entries());
    const nombre = String(data.nombre || '').trim();
    const ancho = Number(data.ancho), fondo = Number(data.fondo), alto = Number(data.alto);
    if (nombre.length < 2 || !(ancho > 0) || !(fondo > 0) || !(alto > 0)) { INMO.toast('Completa nombre y medidas mayores a 0.', 'error'); return; }
    m.ambientes.push({ id: 'amb-' + Date.now().toString(36).slice(-4), nombre: nombre, anchoM: ancho, profundoM: fondo, altoM: alto });
    INMO.audit('Ambiente agregado al modelo', m.nombre, nombre + ': ' + ancho + ' × ' + fondo + ' × ' + alto + ' m');
    INMO.save();
    INMO.toast('Ambiente «' + nombre + '» agregado. Ya se puede medir en el recorrido.', 'ok');
    INMO.renderCurrent();
  };
  PF['lindero-save'] = function (form) {
    INMO.refresh();
    if (!INMO.exigePermiso('editarEscenas', 'editar medidas')) return;
    const u = unidad(form.dataset.id);
    if (!u) return;
    const data = Object.fromEntries(new FormData(form).entries());
    u.linderos = { frente: String(data.frente || '').trim(), fondo: String(data.fondo || '').trim(), izquierda: String(data.izquierda || '').trim(), derecha: String(data.derecha || '').trim() };
    INMO.audit('Linderos actualizados', u.codigo, 'Frente: ' + u.linderos.frente + ' · Fondo: ' + u.linderos.fondo + ' · Izq.: ' + u.linderos.izquierda + ' · Der.: ' + u.linderos.derecha);
    INMO.save();
    INMO.toast('Linderos guardados para ' + u.codigo + '.', 'ok');
    INMO.renderCurrent();
  };

  /* --- configuración --- */
  PF['config-save'] = function (form) {
    INMO.refresh();
    if (!INMO.exigePermiso('configurar', 'cambiar la configuración')) return;
    const data = Object.fromEntries(new FormData(form).entries());
    const antes = JSON.stringify({ e: S.empresa, p: pol() });
    const nombre = String(data.empresa_nombre || '').trim();
    if (nombre.length < 3) { INMO.toast('El nombre de la empresa es obligatorio.', 'error'); return; }
    const reglas = {
      diasSeparacion: [1, 60, 1], topeDescuentoPct: [0, 50, 0.1], teaDefaultPct: [0, 100, 0.1],
      moraMensualPct: [0, 20, 0.1], validezProformaDias: [1, 30, 1], comisionPct: [0, 20, 0.1],
    };
    const nuevas = {};
    for (const k of Object.keys(reglas)) {
      const v = Number(data[k]); const [min, max] = reglas[k];
      if (!Number.isFinite(v) || v < min || v > max) { INMO.toast('Revisa el valor de ' + k + ' (entre ' + min + ' y ' + max + ').', 'error'); return; }
      nuevas[k] = v;
    }
    S.empresa.nombre = nombre;
    S.empresa.ruc = String(data.empresa_ruc || '').trim();
    S.empresa.telefono = String(data.empresa_telefono || '').replace(/\D/g, '') || S.empresa.telefono;
    S.empresa.direccion = String(data.empresa_direccion || '').trim();
    Object.assign(S.politicas, nuevas);
    const despues = JSON.stringify({ e: S.empresa, p: pol() });
    INMO.audit('Configuración actualizada', S.empresa.nombre, 'Políticas: separación ' + nuevas.diasSeparacion + ' días · tope ' + nuevas.topeDescuentoPct + ' % · TEA ' + nuevas.teaDefaultPct + ' % · mora ' + nuevas.moraMensualPct + ' % · comisión ' + nuevas.comisionPct + ' %');
    INMO.save();
    INMO.toast('Configuración guardada. Se aplica a las nuevas operaciones.', 'ok');
    INMO.renderCurrent();
  };
  PF['asesor-add'] = function (form) {
    INMO.refresh();
    if (!INMO.exigePermiso('configurar', 'agregar asesores')) return;
    const nombre = String(new FormData(form).get('nombre') || '').trim();
    if (nombre.length < 3) { INMO.toast('Escribe el nombre del asesor.', 'error'); return; }
    let n = S.asesores.length + 1;
    let id = 'A' + n;
    while (S.asesores.some(function (a) { return a.id === id; })) { n += 1; id = 'A' + n; }
    S.asesores.push({ id: id, nombre: nombre, rol: 'Asesor' });
    INMO.audit('Asesor agregado', id + ' · ' + nombre, 'Nuevo asesor disponible para asignar prospectos y ventas.');
    INMO.save();
    INMO.toast('Asesor ' + nombre + ' agregado.', 'ok');
    INMO.renderCurrent();
  };
  PA['reset-demo'] = function () {
    if (!INMO.exigePermiso('configurar', 'restablecer la demo')) return;
    INMO.confirmModal('Restablecer datos de demostración', 'Se borrarán los cambios guardados en este navegador y volverán los datos de ejemplo originales. No se puede deshacer.', 'Restablecer', function () {
      const fresh = JSON.parse(JSON.stringify(window.INMO_SEED));
      Object.keys(S).forEach(function (k) { delete S[k]; });
      Object.assign(S, fresh);
      UI.panelUnidad = null; UI.editorUnidad = null; UI.escenasRec = null; UI.escenaEdit = null; UI.cobranzaVenta = null; UI.unidFiltros = { proyecto: '', estado: '', q: '' };
      INMO.audit('Demo restablecida', S.empresa.nombre, 'Datos de ejemplo originales restaurados por ' + INMO.currentUserName() + '.');
      INMO.save();
      INMO.toast('Datos de demostración restablecidos.', 'ok');
      INMO.renderCurrent();
    }, true);
  };

  /* --- exportar --- */
  PA['export'] = function (el) {
    if (!INMO.permiso('verReportes') && !INMO.permiso('panel')) return;
    const kind = el.dataset.id;
    const hoy = today().replace(/-/g, '');
    let rows, file;
    if (kind === 'inventario') {
      rows = [['codigo', 'proyecto', 'tipo', 'zona', 'area_m2', 'frente_m', 'fondo_m', 'precio_soles', 'estado']];
      S.unidades.forEach(function (u) {
        const p = proyecto(u.proyectoId);
        rows.push([u.codigo, p ? p.nombre : '', u.tipo, u.zona || '', u.areaM2, u.frenteM || '', u.fondoM || '', Core.fromCents(u.precioCents).toFixed(2), u.estado]);
      });
      file = 'inventario-' + hoy + '.csv';
    } else if (kind === 'ventas') {
      rows = [['venta', 'unidad', 'proyecto', 'compradores', 'precio_lista', 'descuento', 'precio_venta', 'inicial', 'forma_pago', 'asesor', 'estado', 'entrega', 'saldo_capital', 'comision']];
      S.ventas.forEach(function (v) {
        const u = unidad(v.unidadId), p = proyecto(v.proyectoId);
        const rv = resumenVenta(v);
        rows.push([v.id, u ? u.codigo : '', p ? p.nombre : '', v.compradores.map(function (c) { return c.nombre + ' ' + c.pct + '%'; }).join(' + '), Core.fromCents(v.precioListaCents).toFixed(2), Core.fromCents(v.descuentoCents).toFixed(2), Core.fromCents(v.precioVentaCents).toFixed(2), Core.fromCents(v.inicialCents).toFixed(2), v.formaPago, INMO.asesorName(v.asesorId), v.estado, v.entrega, Core.fromCents(rv.resumen.saldoCapitalCents).toFixed(2), Core.fromCents(v.comisionCents || 0).toFixed(2)]);
      });
      file = 'ventas-' + hoy + '.csv';
    } else if (kind === 'cobranza') {
      rows = [['venta', 'unidad', 'comprador', 'cuota', 'vence', 'capital', 'interes', 'cuota_total', 'pagado', 'saldo', 'mora_pendiente', 'estado']];
      S.ventas.filter(function (v) { return v.estado === 'Vigente'; }).forEach(function (v) {
        const u = unidad(v.unidadId);
        const rv = resumenVenta(v);
        rv.cuotas.forEach(function (c) {
          const estado = Core.estadoCuota(c, today());
          const saldo = Math.max(0, c.capitalCents - c.pagadoCapitalCents) + Math.max(0, c.interesCents - c.pagadoInteresCents);
          const pagado = (c.pagadoCapitalCents || 0) + (c.pagadoInteresCents || 0);
          const mora = estado === 'Vencida' ? Core.moraCuota(c, today(), pol().moraMensualPct) : 0;
          rows.push([v.id, u ? u.codigo : '', v.compradores.map(function (x) { return x.nombre; }).join(' + '), c.n, c.fecha, Core.fromCents(c.capitalCents).toFixed(2), Core.fromCents(c.interesCents).toFixed(2), Core.fromCents(c.cuotaCents).toFixed(2), Core.fromCents(pagado).toFixed(2), Core.fromCents(saldo).toFixed(2), Core.fromCents(mora).toFixed(2), estado]);
        });
      });
      file = 'cobranza-' + hoy + '.csv';
    } else if (kind === 'prospectos') {
      rows = [['id', 'nombre', 'whatsapp', 'origen', 'interes', 'unidad', 'asesor', 'estado', 'proxima_accion', 'seguimientos']];
      S.prospectos.forEach(function (p) {
        const u = p.unidadId ? unidad(p.unidadId) : null;
        rows.push([p.id, p.nombre, p.whatsapp, p.origen, p.interes || '', u ? u.codigo : '', INMO.asesorName(p.asesorId), p.estado, p.proximaAccion || '', (p.seguimientos || []).length]);
      });
      file = 'prospectos-' + hoy + '.csv';
    } else return;
    INMO.downloadCSV(file, rows);
    INMO.audit('Exportación CSV', kind, 'Archivo ' + file + ' · ' + (rows.length - 1) + ' filas.');
    INMO.save();
    INMO.toast('Archivo ' + file + ' descargado.', 'ok');
  };

  /* --- sesión / cambios de cabecera --- */
  PC.rol = function (el) {
    if (!Core.ROLES.includes(el.value)) return;
    session.rol = el.value;
    INMO.saveSession();
    INMO.toast('Ahora ves el panel como ' + session.rol + '.', 'info');
    INMO.renderCurrent();
  };
  PC['asesor-sesion'] = function (el) {
    session.asesorId = el.value;
    INMO.saveSession();
    INMO.toast('Trabajando como ' + INMO.asesorName(session.asesorId) + '.', 'info');
    INMO.renderCurrent();
  };
  PC['cobranza-venta'] = function (el) {
    UI.cobranzaVenta = el.value;
    INMO.go('/panel/cobranza?venta=' + encodeURIComponent(el.value));
  };
}());
