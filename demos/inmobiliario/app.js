/* Sistema inmobiliario SBM TECH · demo interactiva
   Portal público, recorrido panorámico con medidas, simulador y prospectos.
   El panel de ventas vive en panel.js. Datos de ejemplo en localStorage (sin servidor). */
(function () {
  'use strict';

  const Core = window.InmobiliariaCore;
  const PANOS = window.INMO_PANORAMAS;
  const SEED = window.INMO_SEED;
  const LS_STATE = 'sbm-inmobiliaria-v1';
  const LS_SESSION = 'sbm-inmobiliaria-sesion-v1';

  const appEl = document.getElementById('app');
  const modalRoot = document.getElementById('modal-root');
  const toastEl = document.getElementById('toast');
  const titleEl = document.getElementById('titulo-vista');

  const state = {};
  const session = { rol: 'Asesor', asesorId: 'A1', empresaId: 'E1' };
  const ui = {
    pubProj: null, pubFiltros: { area: '', precio: '', zona: '' }, pubUnidad: null,
    tourPan: 0.5, tourVacio: false, tourHotspot: null,
    panelProyecto: null, panelUnidad: null, unidFiltros: { proyecto: '', estado: '', q: '' },
    editorUnidad: null, escenasRec: null, escenaEdit: null, escenaHotspot: null,
  };
  const actions = {};
  const forms = {};
  const changes = {};
  let lastFocus = null;
  let modalOpen = false;
  let toastTimer = null;

  /* ---------------------------------------------------------------- utilidades */
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  const esc = escapeHtml;

  function money(cents) { return esc(Core.formatSoles(cents)); }
  function fDate(iso) { return Core.formatDateES(iso); }
  function today() { return Core.todayISO(); }
  function pad(n, len) { return String(n).padStart(len || 3, '0'); }

  function normalizarEstadoInicial() {
    // Reconciliación de separaciones vencidas: avisa, no libera sola (RN-03).
    const hoy = today();
    let cambio = false;
    for (const sep of state.separaciones) {
      if (Core.separacionVencida(sep, hoy)) {
        sep.estado = 'Vencida';
        cambio = true;
      }
    }
    return cambio;
  }

  function load() {
    let stored = null;
    try { stored = JSON.parse(localStorage.getItem(LS_STATE) || 'null'); } catch (e) { stored = null; }
    const initial = stored && stored.version === SEED.version ? stored : clone(SEED);
    Object.keys(state).forEach(function (k) { delete state[k]; });
    Object.assign(state, initial);
    let ses = null;
    try { ses = JSON.parse(localStorage.getItem(LS_SESSION) || 'null'); } catch (e) { ses = null; }
    if (ses && ses.rol) Object.assign(session, ses);
    state.empresaId = state.empresaId || 'E1';
    normalizarEstadoInicial();
    if (!stored) saveState();
  }

  function saveState() {
    state._updatedAt = Date.now();
    try { localStorage.setItem(LS_STATE, JSON.stringify(state)); } catch (e) { /* cuota llena */ }
  }

  function saveSession() {
    try { localStorage.setItem(LS_SESSION, JSON.stringify(session)); } catch (e) { /* ignora */ }
  }

  /* Relee localStorage si otra pestaña guardó datos más recientes (concurrencia real). */
  function refreshState() {
    let stored = null;
    try { stored = JSON.parse(localStorage.getItem(LS_STATE) || 'null'); } catch (e) { stored = null; }
    if (stored && stored.version === state.version && stored._updatedAt && (!state._updatedAt || stored._updatedAt > state._updatedAt)) {
      Object.keys(state).forEach(function (k) { delete state[k]; });
      Object.assign(state, stored);
      normalizarEstadoInicial();
      return true;
    }
    return false;
  }

  function saveSessionAndState() { saveState(); saveSession(); }

  function toast(message, kind) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.className = 'toast show ' + (kind || 'info');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = 'toast'; }, 4600);
  }

  /* ---------------------------------------------------------------- consultas */
  function unitById(id) { return state.unidades.find(function (u) { return u.id === id; }) || null; }
  function projectById(id) { return state.proyectos.find(function (p) { return p.id === id; }) || null; }
  function projectBySlug(slug) { return state.proyectos.find(function (p) { return p.slug === slug; }) || null; }
  function asesorById(id) { return state.asesores.find(function (a) { return a.id === id; }) || null; }
  function asesorName(id) { const a = asesorById(id); return a ? a.nombre : 'Sin asesor'; }
  function modeloById(id) { return state.modelos.find(function (m) { return m.id === id; }) || null; }
  function planById(id) { return state.planes.find(function (p) { return p.id === id; }) || null; }

  function pagosDePlan(planId) {
    return state.pagos.filter(function (p) { return p.planId === planId && p.estado === 'Vigente'; });
  }
  function cuotasDePlan(plan) {
    if (!plan) return [];
    return Core.recomputePlanWithPayments(plan.cuotasBase || [], pagosDePlan(plan.id), state.politicas.moraMensualPct);
  }
  function ventaCuotas(venta) {
    const plan = planById(venta.planId);
    return plan ? cuotasDePlan(plan) : [];
  }
  function planDeVenta(venta) { return venta ? planById(venta.planId) : null; }

  function rolActual() { return session.rol; }
  function permiso(p) { return Core.roleCan(rolActual(), p); }
  function currentUserName() {
    if (rolActual() === 'Asesor') return asesorName(session.asesorId);
    const u = state.usuarios.find(function (x) { return x.rol === rolActual(); });
    return u ? u.nombre : rolActual();
  }
  function exigePermiso(p, etiqueta) {
    if (permiso(p)) return true;
    toast('Tu rol (' + rolActual() + ') no permite ' + (etiqueta || 'esta acción') + '.', 'error');
    return false;
  }

  function audit(accion, entidad, detalle) {
    state.auditoria.unshift({
      id: 'AU-' + pad(state.secuencias.auditoria++),
      fecha: today(), hora: new Date().toTimeString().slice(0, 5),
      usuario: currentUserName(), rol: rolActual(),
      accion: accion, entidad: entidad, detalle: detalle,
    });
    if (state.auditoria.length > 250) state.auditoria.length = 250;
  }

  function tourScenesForUnit(unit) {
    if (!unit) return [];
    let scenes;
    if (Array.isArray(unit.escenasTour) && unit.escenasTour.length) {
      scenes = state.escenas.filter(function (e) { return unit.escenasTour.includes(e.id); });
    } else if (unit.modeloId) {
      scenes = state.escenas.filter(function (e) { return e.ambito === 'modelo' && e.refId === unit.modeloId; });
    } else {
      scenes = [];
    }
    return scenes.filter(function (e) { return e.publicada !== false; }).sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); });
  }

  function tourSceneForGroup(ambito, refId) {
    return state.escenas.filter(function (e) { return e.ambito === ambito && e.refId === refId; }).sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); });
  }

  /* ---------------------------------------------------------------- modal */
  function openModal(opts) {
    if (!modalRoot) return;
    lastFocus = document.activeElement;
    const wide = opts.wide ? ' modal-wide' : '';
    modalRoot.innerHTML =
      '<div class="modal-backdrop" data-act="modal-close"></div>' +
      '<div class="modal-card' + wide + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="modal-head"><h2 id="modal-title">' + esc(opts.title) + '</h2>' +
      '<button type="button" class="icon-btn" data-act="modal-close" aria-label="Cerrar ventana">✕</button></div>' +
      '<div class="modal-body">' + (opts.html || '') + '</div>' +
      (opts.footer ? '<div class="modal-foot">' + opts.footer + '</div>' : '') +
      '</div>';
    modalRoot.hidden = false;
    modalOpen = true;
    document.body.classList.add('modal-open');
    if (typeof opts.onMount === 'function') opts.onMount(modalRoot);
    const focusable = modalRoot.querySelector('input:not([type=hidden]), select, textarea, button');
    if (focusable) focusable.focus();
  }

  function closeModal(silent) {
    if (!modalRoot || !modalOpen) return;
    modalRoot.hidden = true;
    modalRoot.innerHTML = '';
    modalOpen = false;
    document.body.classList.remove('modal-open');
    if (!silent && lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  function confirmModal(title, text, confirmLabel, onConfirm, danger) {
    openModal({
      title: title,
      html: '<p class="modal-text">' + esc(text) + '</p>' +
        '<div class="modal-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancelar</button>' +
        '<button type="button" class="btn ' + (danger ? 'danger' : 'primary') + '" id="modal-confirm">' + esc(confirmLabel || 'Confirmar') + '</button></div>',
      onMount: function (root) {
        const btn = root.querySelector('#modal-confirm');
        btn.addEventListener('click', function () { closeModal(true); onConfirm(); });
      },
    });
  }

  /* ---------------------------------------------------------------- insignias y tarjetas */
  function badgeEstado(estado) {
    const cls = String(estado || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return '<span class="badge badge-' + esc(cls) + '">' + esc(estado) + '</span>';
  }

  function unitFactsHtml(unit) {
    const p = projectById(unit.proyectoId);
    const parts = [];
    parts.push(['Código', '<strong>' + esc(unit.codigo) + '</strong>']);
    parts.push(['Proyecto', esc(p ? p.nombre : '')]);
    parts.push(['Tipo', esc(unit.tipo)]);
    if (unit.zona) parts.push([p && p.tipo === 'edificio' ? 'Piso' : 'Manzana', esc(unit.zona)]);
    parts.push(['Área', esc(unit.areaM2) + ' m²']);
    if (unit.frenteM && unit.fondoM) {
      parts.push(['Frente × fondo', esc(unit.frenteM) + ' m × ' + esc(unit.fondoM) + ' m']);
    }
    if (unit.linderos) {
      const l = unit.linderos;
      parts.push(['Linderos', [l.frente && 'Frente: ' + l.frente, l.fondo && 'Fondo: ' + l.fondo, l.izquierda && 'Izq.: ' + l.izquierda, l.derecha && 'Der.: ' + l.derecha].filter(Boolean).map(esc).join(' · ')]);
    }
    parts.push(['Precio', '<strong class="price-inline">' + money(unit.precioCents) + '</strong>']);
    if (unit.areaM2 > 0) parts.push(['Precio por m²', money(Math.round(unit.precioCents / unit.areaM2))]);
    return '<dl class="facts">' + parts.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl>';
  }

  /* ---------------------------------------------------------------- PLANO SVG */
  function planSvg(proyecto, opts) {
    opts = opts || {};
    const units = state.unidades.filter(function (u) { return u.proyectoId === proyecto.id; });
    const w = proyecto.plano.w, h = proyecto.plano.h;
    let bg = '<rect width="' + w + '" height="' + h + '" fill="#eef3e9"/>';
    if (proyecto.tipo === 'lotes') {
      bg += '<rect x="0" y="204" width="' + w + '" height="46" fill="#e6e0d3"/><line x1="0" y1="227" x2="' + w + '" y2="227" stroke="#fbf9f4" stroke-width="3" stroke-dasharray="18 14"/>';
      bg += '<rect x="0" y="400" width="' + w + '" height="46" fill="#e6e0d3"/><line x1="0" y1="423" x2="' + w + '" y2="423" stroke="#fbf9f4" stroke-width="3" stroke-dasharray="18 14"/>';
      (proyecto.plano.calles || []).forEach(function (c) {
        bg += '<text x="' + (w / 2) + '" y="' + (c.y + 5) + '" text-anchor="middle" class="plan-label calle">' + esc(c.texto) + '</text>';
      });
      (proyecto.plano.zonas || []).forEach(function (z) {
        bg += '<text x="10" y="' + (z.y + 16) + '" class="plan-label zona">' + esc(z.texto) + '</text>';
      });
      bg += '<text x="' + (w - 16) + '" y="' + (h - 12) + '" text-anchor="end" class="plan-label suave">Plano referencial · medidas en el recorrido</text>';
    } else {
      bg += '<rect width="' + w + '" height="' + h + '" fill="#eef1f6"/>';
      (proyecto.plano.pisos || []).forEach(function (pz) {
        bg += '<text x="20" y="' + (pz.y + 60) + '" class="plan-label zona">' + esc(pz.texto) + '</text>';
      });
      bg += '<text x="' + (w - 16) + '" y="' + (h - 12) + '" text-anchor="end" class="plan-label suave">Departamento Tipo A · 68 m² · plano referencial</text>';
    }
    let cells = '';
    units.forEach(function (u) {
      if (!u.rect) return;
      const dim = opts.dimFn ? !opts.dimFn(u) : false;
      const selected = opts.selectedId === u.id;
      const cls = 'unit unit-' + u.estado + (selected ? ' selected' : '') + (dim ? ' dim' : '') + (opts.editor ? ' editable' : '');
      const x = u.rect[0], y = u.rect[1], rw = u.rect[2], rh = u.rect[3];
      const small = rw < 150;
      const title = u.codigo + ' · ' + u.estado + ' · ' + Core.formatSoles(u.precioCents);
      const attrAct = opts.act ? ' data-act="' + opts.act + '" data-id="' + esc(u.id) + '" tabindex="0" role="button"' : '';
      cells += '<g class="' + cls + '"' + attrAct + ' aria-label="' + esc(title) + '">' +
        '<title>' + esc(title) + '</title>' +
        '<rect x="' + x + '" y="' + y + '" width="' + rw + '" height="' + rh + '" rx="9" class="unit-rect"/>' +
        '<text x="' + (x + rw / 2) + '" y="' + (y + (small ? 25 : 29)) + '" text-anchor="middle" class="unit-code">' + esc(u.codigo) + '</text>' +
        '<text x="' + (x + rw / 2) + '" y="' + (y + (small ? 44 : 50)) + '" text-anchor="middle" class="unit-sub">' + esc(u.areaM2) + ' m²</text>' +
        '<text x="' + (x + rw / 2) + '" y="' + (y + (small ? 62 : 70)) + '" text-anchor="middle" class="unit-sub">' + esc('S/ ' + Core.formatNumber(u.precioCents, 0)) + '</text>' +
        (small ? '' : '<text x="' + (x + rw / 2) + '" y="' + (y + rh - 11) + '" text-anchor="middle" class="unit-estado">' + esc(u.estado) + '</text>') +
        '</g>';
    });
    const style = '<style>' +
      '.unit-rect{stroke-width:2.5;transition:opacity .15s}' +
      '.unit-Disponible .unit-rect{fill:#d8f0e4;stroke:#22876a}' +
      '.unit-Separado .unit-rect{fill:#fdebc4;stroke:#c48915}' +
      '.unit-Vendido .unit-rect{fill:#f7d9dd;stroke:#bd4a5c}' +
      '.unit-Bloqueado .unit-rect{fill:#e1e6ea;stroke:#6f7c89}' +
      '.unit.selected .unit-rect{stroke:#0d6efd;stroke-width:4}' +
      '.unit.dim{opacity:.2}' +
      '.unit[role=button]{cursor:pointer}' +
      '.unit[role=button]:focus{outline:none}.unit[role=button]:focus-visible .unit-rect{stroke:#0d6efd;stroke-width:4}' +
      '.unit-code{font:800 17px Arial,Helvetica,sans-serif;fill:#14233b;pointer-events:none}' +
      '.unit-sub{font:600 10.5px Arial,Helvetica,sans-serif;fill:#3f526b;pointer-events:none}' +
      '.unit-estado{font:700 10px Arial,Helvetica,sans-serif;fill:#4a5a70;letter-spacing:.06em;text-transform:uppercase;pointer-events:none}' +
      '.plan-label{font:700 13px Arial,Helvetica,sans-serif;fill:#2a7a62;letter-spacing:.08em;pointer-events:none}' +
      '.plan-label.calle{fill:#7b6a4e;font-size:11px;letter-spacing:.22em}' +
      '.plan-label.suave{font-weight:500;fill:#8191a1;font-size:11px}' +
      '.plan-svg{width:100%;height:auto;display:block;border-radius:14px}' +
      '</style>';
    const editorAttr = opts.editor ? ' data-plan-editor="1"' : '';
    return '<svg class="plan-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Plano interactivo de ' + esc(proyecto.nombre) + '"' + editorAttr + '>' + style + bg + cells + '</svg>';
  }

  /* ---------------------------------------------------------------- portal público */
  function reconcile() { return normalizarEstadoInicial(); }

  function renderWebHome() {
    setMeta('Sistema inmobiliario | SBM TECH', 'Sistema inmobiliario SBM TECH');
    const cards = state.proyectos.map(function (p) {
      const units = state.unidades.filter(function (u) { return u.proyectoId === p.id; });
      const disp = units.filter(function (u) { return u.estado === 'Disponible'; });
      const areas = units.map(function (u) { return Number(u.areaM2); });
      const precios = units.map(function (u) { return Number(u.precioCents); });
      const minArea = Math.min.apply(null, areas), maxArea = Math.max.apply(null, areas);
      const minPrecio = Math.min.apply(null, precios);
      return '<article class="card project-card">' +
        '<div class="project-cover cover-' + esc(p.tipo) + '">' +
        '<img class="project-cover-img" src="assets/fotos/' + (p.tipo === 'lotes' ? 'lotes-valle.webp' : 'torre-dia.webp') + '" alt="" loading="lazy">' +
        '<span class="cover-tag">' + (p.tipo === 'lotes' ? 'Proyecto de lotes' : 'Departamentos') + '</span>' +
        '</div>' +
        '<div class="project-body">' +
        '<p class="eyebrow">' + esc(p.etapa) + ' · Avance ' + esc(p.avance) + '%</p>' +
        '<h3>' + esc(p.nombre) + '</h3>' +
        '<p class="muted"><i class="fa-solid fa-location-dot" aria-hidden="true"></i> ' + esc(p.ubicacion) + '</p>' +
        '<p>' + esc(p.descripcion) + '</p>' +
        '<div class="stat-row">' +
        '<div><strong>' + disp.length + '</strong><span>disponibles</span></div>' +
        '<div><strong>' + (minArea === maxArea ? minArea : minArea + '–' + maxArea) + ' m²</strong><span>área</span></div>' +
        '<div><strong>' + money(minPrecio) + '</strong><span>desde</span></div>' +
        '</div>' +
        '<a class="btn primary block" href="#/web/proyecto/' + esc(p.slug) + '">Ver plano y unidades <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>' +
        '</div></article>';
    }).join('');

    return '<div class="page-web">' +
      '<section class="hero">' +
      '<div class="hero-copy">' +
      '<p class="eyebrow light"><i class="fa-solid fa-building-columns" aria-hidden="true"></i> Proyecto de software SBM TECH · v1.0</p>' +
      '<h2 class="display">Lo que ve es <em>lo que mide</em>.</h2>' +
      '<p class="hero-lead">Una web donde el comprador recorre el lote o el departamento con <strong>recorrido panorámico y medidas reales</strong>, y un sistema donde la inmobiliaria vende, cobra y controla su disponibilidad desde un solo lugar.</p>' +
      '<div class="hero-actions">' +
      '<button type="button" class="btn primary lg" data-act="scroll-to" data-id="proyectos-pub"><i class="fa-solid fa-map" aria-hidden="true"></i> Ver proyectos</button>' +
      '<a class="btn ghost lg" href="#/panel/inicio"><i class="fa-solid fa-chart-pie" aria-hidden="true"></i> Probar el panel de ventas</a>' +
      '</div>' +
      '<p class="hero-note">Demo interactiva con datos de ejemplo guardados en tu navegador. Sin registro.</p>' +
      '</div>' +
      '<div class="hero-visual" aria-hidden="true">' +
      '<div class="phone-mock"><div class="phone-bar"></div>' +
      '<div class="phone-screen">' +
      '<span class="phone-chip">Lote A-03 · 120 m²</span>' +
      '<div class="phone-pano"><i class="fa-solid fa-rotate" aria-hidden="true"></i><span>Recorrido 360°</span></div>' +
      '<div class="phone-rows"><span>Frente 8.00 m</span><span>Fondo 15.00 m</span><span>Cuota desde S/ 1,000</span></div>' +
      '</div></div>' +
      '</div>' +
      '</section>' +
      '<section class="section" id="proyectos-pub">' +
      '<div class="section-head"><p class="eyebrow">Proyectos de ejemplo</p><h2 class="display sm">Dos formas de vender: <em>lotes</em> y <em>departamentos</em></h2>' +
      '<p class="muted">Cada proyecto tiene su plano interactivo, ficha de unidad, recorrido con medidas y simulador de cuotas. Los estados cambian en tiempo real cuando el panel registra una separación o venta.</p></div>' +
      '<div class="grid-2">' + cards + '</div>' +
      '</section>' +
      '<section class="section">' +
      '<div class="feature-grid">' +
      feat('fa-rotate', 'Recorrido con medidas reales', 'Navega entre ambientes o linderos. Cada punto muestra medidas de ambiente y muebles: “cama de 1.50 × 1.90 m”.') +
      feat('fa-ruler-combined', '¿Entra mi mueble?', 'El comprador escribe las medidas de su sofá o cama y comprueba sobre el plano del ambiente si entra, incluso girándolo.') +
      feat('fa-hand-pointer', 'Plano vivo', 'Lotes o pisos con color por estado. Al separar una unidad cambia para todos al instante: nunca dos compradores en la misma unidad.') +
      feat('fa-calculator', 'Simulador y plan de pagos', 'Inicial, plazo y TEA: cuotas exactas al céntimo. Ej.: S/ 36,000 a 36 meses sin interés = 36 cuotas de S/ 1,000.00.') +
      feat('fa-file-signature', 'Proformas y cobranza', 'Proforma en PDF simulada con vigencia, separación, venta, pagos parciales y adelantados, mora, anulación con motivo y refinanciamiento.') +
      feat('fa-shield-halved', 'Roles y auditoría', 'Asesor, jefe de ventas, cobranza y gerente ven solo lo suyo. Precios, estados y pagos guardan quién y cuándo.') +
      '</div>' +
      '</section>' +
      '<section class="section">' +
      '<div class="section-head"><p class="eyebrow">Cómo compra el cliente</p><h2 class="display sm">Del plano al <em>“quiero información”</em> en cuatro pasos</h2></div>' +
      '<ol class="steps">' +
      '<li><span class="step-n">01</span><strong>Elige en el plano</strong><p>Toca una unidad disponible y revisa área, linderos, precio y estado.</p></li>' +
      '<li><span class="step-n">02</span><strong>Recorre</strong><p>Gira la vista, pasa de un ambiente a otro y lee las medidas tomadas con láser.</p></li>' +
      '<li><span class="step-n">03</span><strong>Simula sus cuotas</strong><p>Ajusta inicial, plazo y tasa; ve el plan completo antes de comprometerse.</p></li>' +
      '<li><span class="step-n">04</span><strong>Pide información</strong><p>Deja sus datos: el prospecto entra al panel y se abre WhatsApp con la unidad elegida.</p></li>' +
      '</ol>' +
      '</section>' +
      '<section class="section cta-band">' +
      '<div><p class="eyebrow light">¿Tienes una inmobiliaria o un proyecto de lotes?</p>' +
      '<h2 class="display sm">Empieza con un <em>piloto</em> de un proyecto</h2>' +
      '<p>Web pública con panel, plano y hasta 10 puntos 360 con medidas. Luego se suman ventas, plan de pagos y cobranza.</p></div>' +
      '<div class="cta-actions"><a class="btn primary lg" href="https://wa.me/51973012326?text=' + encodeURIComponent('Hola SBM TECH, quiero información sobre el sistema inmobiliario.') + '" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Hablar con SBM TECH</a>' +
      '<a class="btn ghost lg" href="plantillas/index.html"><i class="fa-solid fa-layer-group" aria-hidden="true"></i> Ver 3 diseños de landing</a>' +
      '<a class="btn ghost lg" href="#/panel/inicio">Entrar al panel</a></div>' +
      '</section>' +
      '</div>';
  }

  function feat(icon, title, text) {
    return '<article class="card feature"><span class="feature-icon"><i class="fa-solid ' + icon + '" aria-hidden="true"></i></span><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p></article>';
  }

  function filterBins(units) {
    const areas = Array.from(new Set(units.map(function (u) { return Number(u.areaM2); }))).sort(function (a, b) { return a - b; });
    const prices = Array.from(new Set(units.map(function (u) { return Number(u.precioCents); }))).sort(function (a, b) { return a - b; });
    const zonas = Array.from(new Set(units.map(function (u) { return u.zona; }).filter(Boolean)));
    function bins(list, labelFn) {
      if (list.length < 2) return [];
      const t1 = list[Math.floor((list.length - 1) * 0.45)];
      const t2 = list[Math.floor((list.length - 1) * 0.8)];
      const out = [];
      out.push({ value: t1, label: 'Hasta ' + labelFn(t1) });
      if (t2 > t1) out.push({ value: t2, label: 'Hasta ' + labelFn(t2) });
      return out;
    }
    return {
      area: bins(areas, function (v) { return v + ' m²'; }),
      precio: bins(prices, function (v) { return Core.formatSoles(v); }),
      zona: zonas,
    };
  }

  function renderWebProject(slug) {
    const p = projectBySlug(slug);
    if (!p) { renderNotFound('Proyecto no encontrado'); return; }
    setMeta(p.nombre + ' | Sistema inmobiliario SBM TECH', p.nombre);
    if (ui.pubProj !== slug) { ui.pubProj = slug; ui.pubFiltros = { area: '', precio: '', zona: '' }; ui.pubUnidad = null; }
    const units = state.unidades.filter(function (u) { return u.proyectoId === p.id; });
    const f = ui.pubFiltros;
    const filter = {
      proyectoId: p.id,
      areaMax: f.area !== '' ? f.area : '',
      precioMax: f.precio !== '' ? f.precio : '',
      zona: f.zona || '',
    };
    const matching = new Set(Core.filterUnits(units, filter).map(function (u) { return u.id; }));
    const disponibles = units.filter(function (u) { return u.estado === 'Disponible'; }).length;
    const bins = filterBins(units);
    const sel = ui.pubUnidad ? unitById(ui.pubUnidad) : null;
    const selBueno = sel && sel.proyectoId === p.id ? sel : null;

    function opts(list, current, placeholder, labelFn) {
      return '<option value="">' + placeholder + '</option>' + list.map(function (item) {
        const val = typeof item === 'object' ? String(item.value) : String(item);
        const label = typeof item === 'object' ? item.label : (labelFn ? labelFn(item) : item);
        return '<option value="' + esc(val) + '"' + (String(current) === val ? ' selected' : '') + '>' + esc(label) + '</option>';
      }).join('');
    }

    let filtersHtml = '';
    if (bins.area.length) {
      filtersHtml += '<label>Área<select data-change="pub-filter" data-key="area">' + opts(bins.area, f.area, 'Todas', null) + '</select></label>';
    }
    if (bins.precio.length) {
      filtersHtml += '<label>Precio<select data-change="pub-filter" data-key="precio">' + opts(bins.precio, f.precio, 'Todos', null) + '</select></label>';
    }
    if (bins.zona.length) {
      filtersHtml += '<label>' + (p.tipo === 'lotes' ? 'Manzana' : 'Piso') + '<select data-change="pub-filter" data-key="zona">' + opts(bins.zona, f.zona, 'Todos', function (z) { return (p.tipo === 'lotes' ? 'Mz. ' : '') + z; }) + '</select></label>';
    }

    const minimo = Math.min.apply(null, units.map(function (u) { return Number(u.precioCents); }));
    const maxArea = Math.max.apply(null, units.map(function (u) { return Number(u.areaM2); }));
    const minArea = Math.min.apply(null, units.map(function (u) { return Number(u.areaM2); }));

    return '<div class="page-web">' +
      '<nav class="crumbs" aria-label="Migas de pan"><a href="#/web">Proyectos</a><span>/</span><span>' + esc(p.nombre) + '</span></nav>' +
      '<header class="project-header">' +
      '<div><p class="eyebrow">' + esc(p.etapa) + ' · ' + esc(p.ubicacion) + '</p>' +
      '<h2 class="display">' + esc(p.nombre) + '</h2>' +
      '<p class="muted">' + esc(p.descripcion) + '</p>' +
      '<ul class="chips">' + p.caracteristicas.map(function (c) { return '<li><i class="fa-solid fa-check" aria-hidden="true"></i> ' + esc(c) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="project-stats card">' +
      '<div><strong>' + disponibles + '</strong><span>disponibles hoy</span></div>' +
      '<div><strong>' + (minArea === maxArea ? minArea : minArea + '–' + maxArea) + ' m²</strong><span>área</span></div>' +
      '<div><strong>' + money(minimo) + '</strong><span>desde</span></div>' +
      '<div><strong>' + esc(p.avance) + '%</strong><span>avance de obra</span></div>' +
      '</div></header>' +

      '<section class="plan-layout" aria-label="Plano y unidades">' +
      '<div class="plan-panel card">' +
      '<div class="panel-title"><div><p class="eyebrow">' + (p.tipo === 'lotes' ? 'Plano de lotes' : 'Plano por pisos') + '</p><h3>Elige una unidad</h3></div>' +
      '<span class="pill">' + matching.size + ' de ' + units.length + ' visibles</span></div>' +
      '<div class="filters">' + (filtersHtml || '<p class="muted small">Todas las unidades comparten área; usa el plano.</p>') +
      (filtersHtml ? '<button type="button" class="btn ghost sm" data-act="pub-filter-clear">Limpiar</button>' : '') + '</div>' +
      '<div class="plan-canvas">' + planSvg(p, { act: 'public-unit', selectedId: selBueno ? selBueno.id : null, dimFn: function (u) { return matching.has(u.id); } }) + '</div>' +
      '<div class="legend" aria-label="Leyenda de estados"><span><i class="dot st-disponible"></i> Disponible</span><span><i class="dot st-separado"></i> Separado</span><span><i class="dot st-vendido"></i> Vendido</span><span><i class="dot st-bloqueado"></i> Bloqueado</span></div>' +
      '<p class="muted small"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> Toca una unidad para ver su ficha. En el celular, desliza el plano de lado para leer los códigos. Los colores reflejan el estado en tiempo real del sistema.</p>' +
      '</div>' +

      '<aside class="unit-panel card" aria-live="polite">' + renderPublicUnitPanel(selBueno, p) + '</aside>' +
      '</section>' +

      '<section class="section">' +
      '<div class="grid-2">' +
      '<div class="card pad"><p class="eyebrow">Documentos del proyecto</p><h3>Información para decidir</h3>' +
      ((p.servicios || p.acabados || []).length ? '<ul class="finish-list">' + (p.servicios || p.acabados).map(function (x) { return '<li><i class="fa-solid fa-check" aria-hidden="true"></i> ' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      '<p class="muted">Descarga la lista de precios actualizada o el plano para revisarlo con calma. En el piloto real se reemplazan por el plano del arquitecto y los documentos firmados.</p>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn ghost" data-act="download-units" data-id="' + esc(p.id) + '"><i class="fa-solid fa-file-csv" aria-hidden="true"></i> Lista de precios (CSV)</button>' +
      '<button type="button" class="btn ghost" data-act="download-plan" data-id="' + esc(p.id) + '"><i class="fa-solid fa-file-code" aria-hidden="true"></i> Plano (SVG)</button>' +
      '</div></div>' +
      '<div class="card pad"><p class="eyebrow">Cómo se compra</p><h3>Separación y plan de pagos</h3>' +
      '<ol class="mini-steps"><li>Eliges tu unidad y revisas medidas en el recorrido.</li><li>Confirmamos disponibilidad y firmas la separación.</li><li>Pagas la inicial y eliges contado, financiamiento directo o crédito hipotecario.</li><li>El saldo se paga en cuotas mensuales con recordatorios y comprobante.</li></ol>' +
      '<p class="muted small">Precios de ejemplo con IGV incluido. La disponibilidad puede cambiar mientras conversas: el panel bloquea la unidad al separarla.</p></div>' +
      '</div></section>' +
      '</div>';
  }

  function renderPublicUnitPanel(unit, p) {
    if (!unit) {
      return '<div class="empty-panel"><span class="empty-icon"><i class="fa-solid fa-hand-pointer" aria-hidden="true"></i></span>' +
        '<h3>Selecciona una unidad</h3><p class="muted">Toca un lote o departamento en el plano para ver área, medidas, precio y opciones.</p>' +
        '<p class="muted small">Los lotes marcados como <strong>Disponible</strong> se pueden recorrer y simular.</p></div>';
    }
    const scenes = tourScenesForUnit(unit);
    const sep = Core.separacionActiva(state, unit.id);
    let actionsHtml = '';
    if (unit.estado === 'Disponible') {
      if (scenes.length) actionsHtml += '<a class="btn primary block" href="#/web/recorrido/' + encodeURIComponent(unit.id) + '"><i class="fa-solid fa-rotate" aria-hidden="true"></i> Recorrer 360° con medidas</a>';
      actionsHtml += '<div class="btn-row"><button type="button" class="btn ghost" data-act="public-sim" data-id="' + esc(unit.id) + '"><i class="fa-solid fa-calculator" aria-hidden="true"></i> Simular cuotas</button>' +
        '<button type="button" class="btn primary" data-act="public-lead" data-id="' + esc(unit.id) + '"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Quiero información</button></div>';
    } else if (unit.estado === 'Separado') {
      actionsHtml += '<div class="notice warn"><i class="fa-solid fa-clock" aria-hidden="true"></i> Unidad separada' + (sep ? ' hasta el ' + fDate(sep.vence) : '') + '. Si la separación vence, vuelve a estar disponible.</div>' +
        '<button type="button" class="btn ghost block" data-act="public-lead" data-id="' + esc(unit.id) + '">Consultar por unidades similares</button>';
    } else if (unit.estado === 'Vendido') {
      actionsHtml += '<div class="notice info"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> Esta unidad ya fue vendida. Mira las disponibles en el plano.</div>' +
        '<button type="button" class="btn ghost block" data-act="public-lead" data-id="' + esc(unit.id) + '">Quiero ver otras unidades</button>';
    } else {
      actionsHtml += '<div class="notice info"><i class="fa-solid fa-lock" aria-hidden="true"></i> Unidad bloqueada temporalmente por la inmobiliaria.</div>';
    }
    return '<div class="unit-head"><p class="eyebrow">' + (p.tipo === 'lotes' ? 'Lote' : 'Departamento') + ' · ' + esc(p.nombre) + '</p>' +
      '<div class="unit-title"><h3>' + esc(unit.codigo) + '</h3>' + badgeEstado(unit.estado) + '</div></div>' +
      unitFactsHtml(unit) +
      (scenes.length ? '<p class="muted small"><i class="fa-solid fa-panorama" aria-hidden="true"></i> Recorrido disponible: ' + scenes.length + ' escena' + (scenes.length > 1 ? 's' : '') + ' con medidas.</p>' : '<p class="muted small">Este lote aún no tiene recorrido publicado. El asesor puede coordinar una visita.</p>') +
      '<div class="unit-actions">' + actionsHtml + '</div>' +
      '<p class="muted small">Precios referenciales en soles con IGV. La separación y el plan final se confirman por escrito.</p>';
  }

  /* ---------------------------------------------------------------- recorrido panorámico */
  function renderTour(unitId, params) {
    const unit = unitById(unitId);
    if (!unit) { renderNotFound('Unidad no encontrada'); return; }
    const p = projectById(unit.proyectoId);
    const scenes = tourScenesForUnit(unit);
    if (!scenes.length) {
      appEl.innerHTML = '<div class="page-web"><nav class="crumbs"><a href="#/web/proyecto/' + esc(p.slug) + '">← Volver al proyecto</a></nav><div class="card pad center"><h2 class="display sm">Este lote todavía no tiene recorrido 360°</h2><p class="muted">El asesor puede coordinar una visita al terreno.</p><a class="btn primary" href="#/web/proyecto/' + esc(p.slug) + '">Volver al plano</a></div></div>';
      return;
    }
    const sceneId = params.get('e');
    const active = scenes.find(function (s) { return s.id === sceneId; }) || scenes[0];
    const pano = PANOS[active.panorama] || PANOS.sala;
    const hasPhoto = Boolean(pano.foto);
    const model = unit.modeloId ? modeloById(unit.modeloId) : null;
    setMeta('Recorrido ' + unit.codigo + ' | ' + p.nombre + ' | SBM TECH', 'Recorrido 360° · ' + unit.codigo);
    ui.tourHotspot = null;

    const idx = scenes.findIndex(function (s) { return s.id === active.id; });
    const prev = scenes[(idx - 1 + scenes.length) % scenes.length];
    const next = scenes[(idx + 1) % scenes.length];
    const chips = scenes.map(function (s) {
      return '<a class="chip' + (s.id === active.id ? ' active' : '') + '" href="#/web/recorrido/' + encodeURIComponent(unit.id) + '?e=' + encodeURIComponent(s.id) + '">' + esc(s.nombre) + '</a>';
    }).join('');
    const hotspotButtons = active.hotspots.map(function (h) {
      return '<button type="button" class="hotspot hotspot-' + esc(h.tipo) + '" data-act="hotspot" data-id="' + esc(h.id) + '" style="left:' + (h.x / 1600 * 100).toFixed(2) + '%;top:' + (h.y / 700 * 100).toFixed(2) + '%" aria-label="' + esc(h.label) + '"><span>' + esc(h.label) + '</span></button>';
    }).join('');
    const hotspotList = active.hotspots.map(function (h) {
      return '<button type="button" class="hotspot-pill" data-act="hotspot" data-id="' + esc(h.id) + '">' + esc(h.label) + '</button>';
    }).join('');

    let measurementHtml = '';
    let furnitureHtml = '';
    if (model) {
      measurementHtml = '<div class="measure-block"><h4>Medidas de ambientes <span class="pill">medidas de la ficha</span></h4><ul class="measure-list">' +
        model.ambientes.map(function (a) {
          return '<li><span>' + esc(a.nombre) + '</span><strong>' + a.anchoM.toFixed(2) + ' × ' + a.profundoM.toFixed(2) + ' m</strong><small>Alto ' + a.altoM.toFixed(2) + ' m</small></li>';
        }).join('') + '</ul>' +
        '<h4>Muebles de referencia</h4><ul class="measure-list compact">' +
        model.muebles.map(function (m) {
          return '<li><span>' + esc(m.nombre) + '</span><strong>' + m.anchoM.toFixed(2) + ' × ' + m.profundoM.toFixed(2) + ' m</strong></li>';
        }).join('') + '</ul>' +
        (model.acabados && model.acabados.length ? '<div class="measure-block"><h4>Acabados y equipamiento</h4><ul class="finish-list">' + model.acabados.map(function (a) { return '<li><i class="fa-solid fa-check" aria-hidden="true"></i> ' + esc(a) + '</li>'; }).join('') + '</ul></div>' : '') +
        '</div>';
      furnitureHtml = '<div class="measure-block"><h4>¿Entra mi mueble?</h4>' +
        '<p class="muted small">Elige el ambiente y escribe las medidas de tu mueble. Comprobamos si cabe (también girado).</p>' +
        '<form class="furn-form" data-form="furniture" data-id="' + esc(model.id) + '">' +
        '<label>Ambiente<select name="ambiente" required>' + model.ambientes.map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(a.nombre) + ' · ' + a.anchoM.toFixed(2) + ' × ' + a.profundoM.toFixed(2) + ' m</option>'; }).join('') + '</select></label>' +
        '<div class="furn-inputs"><label>Ancho (m)<input name="ancho" type="number" step="0.01" min="0.1" max="20" value="2.10" required></label>' +
        '<label>Largo / fondo (m)<input name="largo" type="number" step="0.01" min="0.1" max="20" value="0.90" required></label></div>' +
        '<button type="submit" class="btn ghost block"><i class="fa-solid fa-ruler-combined" aria-hidden="true"></i> Comprobar medidas</button>' +
        '</form><div id="furn-result" class="furn-result" aria-live="polite"></div></div>';
    } else {
      const l = unit.linderos || {};
      measurementHtml = '<div class="measure-block"><h4>Linderos y medidas del lote</h4><ul class="measure-list">' +
        '<li><span>Frente</span><strong>' + esc(unit.frenteM) + ' m</strong><small>' + esc(l.frente || 'Vía') + '</small></li>' +
        '<li><span>Fondo</span><strong>' + esc(unit.fondoM) + ' m</strong><small>' + esc(l.fondo || 'Lindero posterior') + '</small></li>' +
        '<li><span>Izquierda</span><strong>' + esc(unit.fondoM) + ' m</strong><small>' + esc(l.izquierda || '') + '</small></li>' +
        '<li><span>Derecha</span><strong>' + esc(unit.fondoM) + ' m</strong><small>' + esc(l.derecha || '') + '</small></li>' +
        '<li><span>Área</span><strong>' + esc(unit.areaM2) + ' m²</strong></li></ul>' +
        (p.servicios && p.servicios.length ? '<div class="measure-block"><h4>Servicios y título</h4><ul class="finish-list">' + p.servicios.map(function (s) { return '<li><i class="fa-solid fa-check" aria-hidden="true"></i> ' + esc(s) + '</li>'; }).join('') + '</ul></div>' : '') +
        '<p class="muted small">Medidas de ejemplo de la demo. En el piloto se toman en campo con medidor láser y el cliente firma el cuadro de medidas.</p></div>';
      furnitureHtml = '<div class="notice info"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> El comprobador de muebles está disponible en departamentos. En lotes puedes revisar linderos y medidas sobre el recorrido.</div>';
    }

    appEl.innerHTML = '<div class="page-web tour-page">' +
      '<nav class="crumbs" aria-label="Migas de pan"><a href="#/web">Proyectos</a><span>/</span><a href="#/web/proyecto/' + esc(p.slug) + '">' + esc(p.nombre) + '</a><span>/</span><span>' + esc(unit.codigo) + '</span></nav>' +
      '<header class="tour-head"><div><p class="eyebrow">Recorrido con medidas · ' + esc(p.nombre) + '</p><h2 class="display">' + esc(unit.codigo) + ' <em>en detalle</em></h2></div>' +
      '<div class="tour-head-actions">' + badgeEstado(unit.estado) + '<span class="pill gold">' + money(unit.precioCents) + '</span>' +
      '<a class="btn ghost sm" href="#/web/proyecto/' + esc(p.slug) + '"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Volver al plano</a></div></header>' +

      '<div class="tour-layout">' +
      '<div class="tour-viewer card">' +
      '<div class="tour-viewer-head"><div><p class="eyebrow">' + esc(active.tipo || 'Escena') + '</p><h3 id="tour-scene-title">' + esc(active.nombre) + '</h3></div>' +
      '<div class="tour-viewer-tools">' + (hasPhoto
        ? '<span class="pill gold"><i class="fa-solid fa-camera" aria-hidden="true"></i> Imagen referencial</span>'
        : '<button type="button" class="btn ghost sm" data-act="toggle-furnished" id="btn-vacio" aria-pressed="' + (ui.tourVacio ? 'true' : 'false') + '">' + (ui.tourVacio ? 'Ver amoblado' : 'Ver vacío') + '</button>') + '</div></div>' +
      '<div class="pano-shell' + (!hasPhoto && ui.tourVacio ? ' vacio' : '') + '" id="pano-shell">' +
      '<a class="pano-nav prev" href="#/web/recorrido/' + encodeURIComponent(unit.id) + '?e=' + encodeURIComponent(prev.id) + '" aria-label="Escena anterior"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></a>' +
      '<a class="pano-nav next" href="#/web/recorrido/' + encodeURIComponent(unit.id) + '?e=' + encodeURIComponent(next.id) + '" aria-label="Escena siguiente"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></a>' +
      '<div class="pano-viewport" id="pano-viewport" tabindex="0" role="application" aria-label="Vista panorámica de ' + esc(active.nombre) + '. Arrastra o usa las flechas del teclado para mirar alrededor.">' +
      '<div class="pano-world" id="pano-world">' + (hasPhoto
        ? '<img class="pano-photo" src="' + esc(pano.foto) + '" alt="' + esc((pano.alt || active.nombre) + ' · imagen referencial') + '" draggable="false">'
        : pano.svg) + hotspotButtons + '</div>' +
      '<span class="pano-hint"><i class="fa-solid fa-hand-pointer" aria-hidden="true"></i> Arrastra para mirar · toca los puntos para ver medidas</span>' +
      '</div></div>' +
      '<div class="tour-chips" role="tablist" aria-label="Ambientes del recorrido">' + chips + '</div>' +
      '<div class="hotspot-list" aria-label="Puntos de la escena"><span class="muted small">Puntos:</span> ' + (hotspotList || '<span class="muted small">Sin puntos en esta escena</span>') + '</div>' +
      '<div class="tour-info" id="tour-info" aria-live="polite"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> Toca un punto del panorama para leer su medida. Los puntos dorados son muebles y los celestes, ambientes o linderos.</div>' +
      '<p class="muted small">' + (hasPhoto
        ? 'Foto referencial (' + esc(pano.fuente || 'banco fotográfico') + ') para mostrar cómo se vería la unidad o el lote; no corresponde a una propiedad real.'
        : (active.tipo === 'Render' ? 'Render ilustrativo de la distribución y medidas del modelo.' : 'Escena ilustrativa de la demo.')) + ' En el piloto real las fotos 360 se toman a 1.60 m de altura con cámara certificada y las medidas con medidor láser.</p>' +
      '</div>' +

      '<aside class="tour-side">' +
      '<div class="card pad"><div class="unit-title"><h3>' + esc(unit.codigo) + '</h3>' + badgeEstado(unit.estado) + '</div>' +
      '<p class="muted">' + esc(unit.tipo === 'Lote' ? 'Lote de ' + unit.areaM2 + ' m²' : 'Departamento de ' + unit.areaM2 + ' m²') + ' · ' + esc(p.nombre) + '</p>' +
      measurementHtml + furnitureHtml +
      '<div class="unit-actions"><button type="button" class="btn ghost block" data-act="public-sim" data-id="' + esc(unit.id) + '"><i class="fa-solid fa-calculator" aria-hidden="true"></i> Simular cuotas de ' + money(unit.precioCents) + '</button>' +
      '<button type="button" class="btn primary block" data-act="public-lead" data-id="' + esc(unit.id) + '"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Quiero información de esta unidad</button></div>' +
      '<p class="muted small">La unidad mide lo que se muestra. Si separas, queda bloqueada para otros compradores.</p></div>' +
      '</aside></div></div>';
    bindTour(unit, scenes, active);
  }

  let tourDrag = null;
  let tourJustDragged = false;

  function applyTourPan() {
    const vp = document.getElementById('pano-viewport');
    const world = document.getElementById('pano-world');
    if (!vp || !world) return;
    const maxShift = Math.max(0, vp.clientWidth * 0.4);
    world.style.transform = 'translate(' + (-ui.tourPan * maxShift).toFixed(1) + 'px, -50%)';
  }

  function bindTour(unit, scenes, active) {
    ui._tour = { unit: unit, scenes: scenes, active: active };
    const vp = document.getElementById('pano-viewport');
    if (!vp) return;
    applyTourPan();
    vp.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target.closest && e.target.closest('button, a')) return;
      tourDrag = { x: e.clientX, pan: ui.tourPan, moved: false, id: e.pointerId };
      try { vp.setPointerCapture(e.pointerId); } catch (err) { /* ignora */ }
    });
    vp.addEventListener('pointermove', function (e) {
      if (!tourDrag) return;
      const dx = e.clientX - tourDrag.x;
      if (Math.abs(dx) > 4) tourDrag.moved = true;
      if (tourDrag.moved) {
        e.preventDefault();
        ui.tourPan = Math.min(1, Math.max(0, tourDrag.pan - dx / vp.clientWidth / 0.4));
        applyTourPan();
      }
    });
    function endDrag(e) {
      if (!tourDrag) return;
      if (tourDrag.moved) tourJustDragged = true;
      tourDrag = null;
      try { vp.releasePointerCapture(e.pointerId); } catch (err) { /* ignora */ }
      setTimeout(function () { tourJustDragged = false; }, 80);
    }
    vp.addEventListener('pointerup', endDrag);
    vp.addEventListener('pointercancel', endDrag);
    vp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); ui.tourPan = Math.max(0, ui.tourPan - 0.12); applyTourPan(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); ui.tourPan = Math.min(1, ui.tourPan + 0.12); applyTourPan(); }
    });
  }

  function showHotspot(hotspotId) {
    const ctx = ui._tour;
    if (!ctx) return;
    const h = ctx.active.hotspots.find(function (x) { return x.id === hotspotId; });
    if (!h) return;
    if (h.tipo === 'ir' && h.destino) {
      go('/web/recorrido/' + encodeURIComponent(ctx.unit.id) + '?e=' + encodeURIComponent(h.destino));
      return;
    }
    document.querySelectorAll('[data-act="hotspot"]').forEach(function (el) {
      el.classList.toggle('active', el.dataset.id === hotspotId);
    });
    const info = document.getElementById('tour-info');
    if (info) {
      const icon = h.tipo === 'mueble' ? 'fa-couch' : 'fa-ruler-combined';
      info.innerHTML = '<i class="fa-solid ' + icon + '" aria-hidden="true"></i> <strong>' + esc(h.label) + '</strong><span>' + esc(h.valor || '') + '</span>';
    }
  }

  /* ---------------------------------------------------------------- simulador */
  function openSimulator(unit) {
    if (!unit) return;
    const pol = state.politicas;
    const defaultN = unit.tipo === 'Lote' ? 36 : 60;
    const html = '<form class="form-grid" id="sim-form" novalidate>' +
      '<label class="span2">Precio de la unidad (S/)<input type="number" id="simPrecio" min="1000" step="100" value="' + (unit.precioCents / 100) + '"></label>' +
      '<label>Inicial (%)<input type="number" id="simInicial" min="0" max="100" step="1" value="20"></label>' +
      '<label>Plazo (cuotas)<input type="number" id="simPlazo" min="1" max="120" step="1" value="' + defaultN + '"></label>' +
      '<label>TEA (%) <small>0 = sin interés</small><input type="number" id="simTea" min="0" max="100" step="0.1" value="' + pol.teaDefaultPct + '"></label>' +
      '<label>Primera cuota<input type="date" id="simFecha" value="' + Core.addMonths(today(), 1) + '"></label>' +
      '</form>' +
      '<div id="sim-result" class="sim-result" aria-live="polite"></div>' +
      '<div class="modal-actions"><button type="button" class="btn ghost" data-act="modal-close">Cerrar</button>' +
      '<button type="button" class="btn primary" id="sim-use" data-id="' + esc(unit.id) + '"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Pedir información con este plan</button></div>';
    openModal({
      title: 'Simular cuotas · ' + unit.codigo, wide: true, html: html,
      onMount: function (root) {
        ['simPrecio', 'simInicial', 'simPlazo', 'simTea', 'simFecha'].forEach(function (id) {
          const el = root.querySelector('#' + id);
          if (el) el.addEventListener('input', recalcSim);
        });
        recalcSim();
      },
    });
  }

  let lastSim = null;
  function recalcSim() {
    const box = document.getElementById('sim-result');
    if (!box) return;
    const precio = Number(document.getElementById('simPrecio').value) || 0;
    const inicialPct = Number(document.getElementById('simInicial').value);
    const n = Math.round(Number(document.getElementById('simPlazo').value) || 1);
    const tea = Number(document.getElementById('simTea').value) || 0;
    const fecha = document.getElementById('simFecha').value || Core.addMonths(today(), 1);
    if (!(precio > 0) || !(inicialPct >= 0 && inicialPct <= 100) || !(n >= 1 && n <= 120) || !(tea >= 0)) {
      box.innerHTML = '<p class="notice warn">Revisa los datos: precio mayor a 0, inicial entre 0 y 100 %, plazo de 1 a 120 cuotas y TEA desde 0 %.</p>';
      lastSim = null;
      return;
    }
    let sim;
    try { sim = Core.simulatePlan({ precioCents: Core.toCents(precio), inicialPct: inicialPct, n: n, teaPct: tea, fechaPrimera: fecha }); }
    catch (err) { box.innerHTML = '<p class="notice warn">' + esc(err.message) + '</p>'; lastSim = null; return; }
    lastSim = { precioCents: sim.precioCents, inicialPct: inicialPct, n: n, teaPct: tea, fechaPrimera: fecha, sim: sim };
    const cuota = sim.cuotaBaseCents;
    const rows = sim.cuotas.map(function (c) {
      const lastDiff = c === sim.cuotas[sim.cuotas.length - 1] && sim.cuotas.length > 1 && c.cuotaCents !== sim.cuotaBaseCents;
      return '<tr><td>' + c.n + '</td><td>' + fDate(c.fecha) + '</td><td>' + money(c.capitalCents) + '</td><td>' + money(c.interesCents) + '</td><td><strong>' + money(c.cuotaCents) + '</strong>' + (lastDiff ? ' <span class="pill gold">ajuste</span>' : '') + '</td></tr>';
    }).join('');
    box.innerHTML =
      '<div class="kpi-row">' +
      '<div class="kpi"><span>Inicial</span><strong>' + money(sim.inicialCents) + '</strong></div>' +
      '<div class="kpi"><span>Saldo a financiar</span><strong>' + money(sim.saldoCents) + '</strong></div>' +
      '<div class="kpi"><span>Cuota mensual</span><strong>' + (sim.cuotas.length ? money(cuota) : 'S/ 0.00') + '</strong></div>' +
      '<div class="kpi"><span>Total a pagar</span><strong>' + money(sim.inicialCents + sim.totalPagarCents) + '</strong></div>' +
      '</div>' +
      '<p class="muted small">Intereses: ' + money(sim.totalInteresesCents) + ' · ' + (sim.cuotas.length ? sim.cuotas.length + ' cuota' + (sim.cuotas.length > 1 ? 's' : '') : 'sin cuotas: pago al contado') + ' · TEA ' + tea.toFixed(2) + ' %' + (tea === 0 ? ' (sin interés)' : '') + '. El interés y la mora son referenciales; la tasa final la confirma la inmobiliaria.</p>' +
      (sim.cuotas.length ? '<div class="table-wrap sim-table"><table><thead><tr><th>#</th><th>Fecha</th><th>Capital</th><th>Interés</th><th>Cuota</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '');
  }

  /* ---------------------------------------------------------------- prospecto (lead) */
  function openLeadModal(unitId, presetText) {
    refreshState();
    const unit = unitId ? unitById(unitId) : null;
    const p = unit ? projectById(unit.proyectoId) : null;
    const msgDefault = unit
      ? ('Hola SBM TECH, me interesa la ' + (unit.tipo === 'Lote' ? 'lote ' : 'unidad ') + unit.codigo + ' de ' + (p ? p.nombre : '') + '. Quiero más información.')
      : 'Hola SBM TECH, quiero información sobre sus proyectos inmobiliarios.';
    const html = '<form class="form-grid" data-form="lead" data-id="' + esc(unit ? unit.id : '') + '">' +
      '<input type="hidden" name="unidadId" value="' + esc(unit ? unit.id : '') + '">' +
      '<label>Tu nombre<input name="nombre" type="text" autocomplete="name" required minlength="2" maxlength="80"></label>' +
      '<label>Tu WhatsApp<input name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="9xx xxx xxx" required></label>' +
      '<label class="span2">Mensaje<textarea name="mensaje" rows="3" maxlength="400">' + esc(presetText || msgDefault) + '</textarea></label>' +
      (unit ? '<p class="notice info span2"><i class="fa-solid fa-house" aria-hidden="true"></i> ' + esc(unit.codigo) + ' · ' + money(unit.precioCents) + ' · ' + esc(unit.estado) + '</p>' : '') +
      '<p class="muted small span2">Demo: tus datos se guardan solo en este navegador para que el asesor vea el prospecto. No se envían a un servidor. Al continuar se abre WhatsApp con tu mensaje listo; tú decides enviarlo.</p>' +
      '<div class="modal-actions span2"><button type="button" class="btn ghost" data-act="modal-close">Cancelar</button>' +
      '<button type="submit" class="btn primary"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Enviar por WhatsApp</button></div>' +
      '</form>';
    openModal({ title: unit ? 'Pedir información · ' + unit.codigo : 'Pedir información', html: html, wide: false });
  }

  /* ---------------------------------------------------------------- acciones públicas */
  actions.nav = function (el) { go(el.dataset.id); };
  actions['scroll-to'] = function (el) { const target = document.getElementById(el.dataset.id); if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  actions['modal-close'] = function () { closeModal(); };
  actions['public-unit'] = function (el) { ui.pubUnidad = el.dataset.id; renderCurrent(); };
  actions['pub-filter-clear'] = function () { ui.pubFiltros = { area: '', precio: '', zona: '' }; renderCurrent(); };
  actions['public-sim'] = function (el) { openSimulator(unitById(el.dataset.id)); };
  actions['public-lead'] = function (el) { openLeadModal(el.dataset.id); };
  actions['toggle-furnished'] = function () {
    ui.tourVacio = !ui.tourVacio;
    const shell = document.getElementById('pano-shell');
    if (shell) shell.classList.toggle('vacio', ui.tourVacio);
    const btn = document.getElementById('btn-vacio');
    if (btn) { btn.textContent = ui.tourVacio ? 'Ver amoblado' : 'Ver vacío'; btn.setAttribute('aria-pressed', ui.tourVacio ? 'true' : 'false'); }
  };
  actions.hotspot = function (el) {
    if (tourJustDragged) return;
    showHotspot(el.dataset.id);
  };
  actions['sim-use'] = function (el) {
    if (!lastSim) { toast('Completa primero una simulación válida.', 'error'); return; }
    const unit = unitById(el.dataset.id);
    const sim = lastSim.sim;
    const resumen = 'Plan simulado: inicial ' + Core.formatSoles(sim.inicialCents) + ' (' + lastSim.inicialPct + ' %)' + (sim.cuotas.length ? ', ' + sim.cuotas.length + ' cuotas de ' + Core.formatSoles(sim.cuotaBaseCents) : ', pago al contado') + (lastSim.teaPct > 0 ? ', TEA ' + lastSim.teaPct + ' %' : ', sin interés') + '.';
    closeModal(true);
    ui._lastPlanText = resumen;
    openLeadModal(unit ? unit.id : '', unit ? 'Hola SBM TECH, me interesa la ' + (unit.tipo === 'Lote' ? 'lote ' : 'unidad ') + unit.codigo + '. ' + resumen + ' ¿Podemos coordinar la separación?' : resumen);
  };
  actions['download-plan'] = function (el) {
    const p = projectById(el.dataset.id);
    if (!p) return;
    downloadFile('plano-' + p.slug + '.svg', planSvg(p, { act: '' }), 'image/svg+xml;charset=utf-8');
    toast('Plano descargado en SVG.', 'info');
  };
  actions['download-units'] = function (el) {
    const p = projectById(el.dataset.id);
    if (!p) return;
    const rows = [['codigo', 'zona', 'tipo', 'area_m2', 'frente_m', 'fondo_m', 'precio_soles', 'estado']];
    state.unidades.filter(function (u) { return u.proyectoId === p.id; }).forEach(function (u) {
      rows.push([u.codigo, u.zona || '', u.tipo, u.areaM2, u.frenteM || '', u.fondoM || '', Core.fromCents(u.precioCents).toFixed(2), u.estado]);
    });
    downloadCSV('lista-' + p.slug + '.csv', rows);
    toast('Lista de precios descargada.', 'info');
  };

  /* ---------------------------------------------------------------- cambio de tema y bindings */
  changes['pub-filter'] = function (el) {
    ui.pubFiltros[el.dataset.key] = el.value;
    renderCurrent();
  };

  forms.furniture = function (form) {
    const model = modeloById(form.dataset.id);
    const result = document.getElementById('furn-result');
    if (!model || !result) return;
    const ambiente = model.ambientes.find(function (a) { return a.id === form.ambiente.value; });
    const ancho = Number(form.ancho.value), largo = Number(form.largo.value);
    if (!ambiente || !(ancho > 0) || !(largo > 0)) { result.innerHTML = '<p class="notice warn">Escribe medidas válidas mayores a 0.</p>'; return; }
    const res = Core.furnitureFits({ anchoM: ambiente.anchoM, profundoM: ambiente.profundoM }, { anchoM: ancho, profundoM: largo });
    const rw = ambiente.anchoM, rd = ambiente.profundoM;
    const mw = res.rotado ? largo : ancho, md = res.rotado ? ancho : largo;
    const pad = 18, W = 300, H = 190;
    const sc = Math.min((W - pad * 2) / rw, (H - pad * 2) / rd);
    const roomW = rw * sc, roomH = rd * sc;
    const rx = (W - roomW) / 2, ry = (H - roomH) / 2;
    const fw = Math.min(mw, rw) * sc, fh = Math.min(md, rd) * sc;
    const fx = rx + (roomW - fw) / 2, fy = ry + 6;
    const svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="furn-svg" role="img" aria-label="Plano del ambiente con el mueble a escala">' +
      '<rect x="' + rx + '" y="' + ry + '" width="' + roomW + '" height="' + roomH + '" rx="4" fill="#f4f5ef" stroke="#2a3b52" stroke-width="2"/>' +
      '<text x="' + (rx + roomW / 2) + '" y="' + (ry + roomH + 17) + '" text-anchor="middle" font-size="11" fill="#4a5a70">' + ambiente.anchoM.toFixed(2) + ' m × ' + ambiente.profundoM.toFixed(2) + ' m</text>' +
      '<rect x="' + fx + '" y="' + fy + '" width="' + Math.max(4, fw) + '" height="' + Math.max(4, fh) + '" rx="4" fill="' + (res.entra ? '#bfe7cf' : '#f6c9cd') + '" stroke="' + (res.entra ? '#1f7a5a' : '#b3261e') + '" stroke-width="2"/>' +
      '<text x="' + (fx + Math.max(4, fw) / 2) + '" y="' + (fy + Math.max(4, fh) / 2 + 4) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#172435">' + ancho.toFixed(2) + ' × ' + largo.toFixed(2) + ' m</text>' +
      '</svg>';
    const fila = res.entra
      ? '<div class="notice ok"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> <strong>Sí entra' + (res.rotado ? ' (girado)' : '') + '.</strong> Sobran ' + res.sobraAnchoM.toFixed(2) + ' m al ancho y ' + res.sobraFondoM.toFixed(2) + ' m al fondo.</div>'
      : '<div class="notice danger"><i class="fa-solid fa-circle-xmark" aria-hidden="true"></i> <strong>No entra recto ni girado.</strong> ' + (res.faltaAnchoM > 0 ? 'Faltan ' + res.faltaAnchoM.toFixed(2) + ' m. ' : '') + 'Prueba con medidas menores o revisa otro ambiente.</div>';
    result.innerHTML = '<div class="furn-grid">' + svg + '<div><p class="muted small"><strong>' + esc(ambiente.nombre) + '</strong><br>Ambiente: ' + rw.toFixed(2) + ' × ' + rd.toFixed(2) + ' m<br>Mueble: ' + ancho.toFixed(2) + ' × ' + largo.toFixed(2) + ' m</p>' + fila + '</div></div>';
  };

  forms.lead = function (form) {
    const data = Object.fromEntries(new FormData(form).entries());
    const nombre = String(data.nombre || '').trim();
    const wa = String(data.whatsapp || '').replace(/\D/g, '');
    if (nombre.length < 2) { toast('Escribe tu nombre.', 'error'); return; }
    if (wa.length < 9) { toast('Escribe un WhatsApp válido de 9 dígitos.', 'error'); return; }
    refreshState();
    const unit = data.unidadId ? unitById(data.unidadId) : null;
    const p = unit ? projectById(unit.proyectoId) : null;
    // repartir al asesor con menos prospectos
    const counts = state.asesores.map(function (a) { return { id: a.id, n: state.prospectos.filter(function (pr) { return pr.asesorId === a.id; }).length }; });
    counts.sort(function (a, b) { return a.n - b.n; });
    const asesorId = counts.length ? counts[0].id : 'A1';
    const id = 'P-' + pad(state.secuencias.prospecto++);
    state.prospectos.unshift({
      id: id, nombre: nombre, whatsapp: wa, origen: 'Web',
      interes: unit ? (p ? p.nombre : '') : 'Proyectos SBM', unidadId: unit ? unit.id : '',
      proyectoId: unit ? unit.proyectoId : '', asesorId: asesorId,
      estado: 'Nuevo', proximaAccion: Core.addDays(today(), 1), fecha: today(), seguimientos: [],
    });
    audit('Prospecto web registrado', id + ' · ' + (unit ? unit.codigo : 'general'), nombre + ' · asignado a ' + asesorName(asesorId) + (unit ? ' · ' + Core.formatSoles(unit.precioCents) : ''));
    saveState();
    const msg = 'Hola SBM TECH, soy ' + nombre + '. ' + (data.mensaje || '').trim();
    const tel = p && p.telefono ? p.telefono : '51973012326';
    closeModal(true);
    toast('Prospecto ' + id + ' registrado. Se abrió WhatsApp para enviar tu consulta.', 'ok');
    window.open('https://wa.me/' + tel + '?text=' + encodeURIComponent(msg), '_blank', 'noopener,noreferrer');
    renderCurrent();
  };

  /* ---------------------------------------------------------------- exportaciones */
  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function downloadCSV(filename, rows) {
    const csv = rows.map(function (row) {
      return row.map(function (cell) {
        const s = String(cell == null ? '' : cell);
        return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(';');
    }).join('\r\n');
    downloadFile(filename, '\ufeff' + csv, 'text/csv;charset=utf-8');
  }

  /* ----------------------------------------------------------------router */
  function parseRoute() {
    const raw = location.hash.replace(/^#/, '') || '/web';
    const qIndex = raw.indexOf('?');
    const pathPart = qIndex === -1 ? raw : raw.slice(0, qIndex);
    const query = new URLSearchParams(qIndex === -1 ? '' : raw.slice(qIndex + 1));
    const segments = pathPart.split('/').filter(Boolean);
    return { segments: segments, params: query };
  }

  function go(path) {
    const target = path.replace(/^#/, '');
    if (location.hash.replace(/^#/, '') === target) route();
    else location.hash = target;
  }

  function setMeta(title, h1) {
    document.title = title;
    if (titleEl) titleEl.textContent = h1 || title;
  }

  function renderNotFound(msg) {
    setMeta('No encontrado | Sistema inmobiliario SBM TECH', msg || 'No encontrado');
    appEl.innerHTML = '<div class="page-web"><div class="card pad center"><span class="empty-icon"><i class="fa-solid fa-map-pin" aria-hidden="true"></i></span><h2 class="display sm">' + esc(msg || 'No encontramos esa página') + '</h2><p class="muted">Revisa el enlace o vuelve al inicio de la demo.</p><a class="btn primary" href="#/web">Ver proyectos</a></div></div>';
    return '';
  }

  function render() {
    const route = parseRoute();
    const seg = route.segments;
    const mode = seg[0] === 'panel' ? 'panel' : 'web';
    document.querySelectorAll('.top-nav [data-mode]').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.mode === mode);
      if (btn.dataset.mode === mode) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
    });
    if (mode === 'panel') {
      if (typeof window.INMO.renderPanel === 'function') {
        window.INMO.renderPanel(route, route.params);
      } else {
        renderNotFound('Panel no disponible');
      }
      return;
    }
    if (seg[1] === 'proyecto' && seg[2]) {
      const html = renderWebProject(seg[2]);
      if (typeof html === 'string') appEl.innerHTML = html;
      return;
    }
    if (seg[1] === 'recorrido' && seg[2]) { renderTour(seg[2], route.params); return; }
    appEl.innerHTML = renderWebHome();
  }

  /* Vuelve a pintar la vista actual sin mover el scroll ni cerrar modales. */
  function renderCurrent() { render(); }

  let lastScrollRoute = '';
  function route() {
    if (modalOpen) closeModal(true);
    ui.tourPan = 0.5;
    tourDrag = null;
    reconcile();
    const raw = location.hash.replace(/^#/, '') || '/web';
    if (raw.split('?')[0] !== lastScrollRoute) { window.scrollTo(0, 0); lastScrollRoute = raw.split('?')[0]; }
    render();
  }

  /* ---------------------------------------------------------------- evento global */
  function runAction(el, e) {
    const act = el.dataset.act;
    const fn = actions[act] || (window.INMO && window.INMO.panelActions && window.INMO.panelActions[act]);
    if (typeof fn !== 'function') return;
    e.preventDefault();
    fn(el, e);
  }

  function bindGlobal() {
    document.addEventListener('click', function (e) {
      const el = e.target.closest && e.target.closest('[data-act]');
      if (el) { runAction(el, e); return; }
      // Editor de plano: clic en el fondo del SVG para dibujar una unidad
      const svg = e.target.closest && e.target.closest('svg[data-plan-editor]');
      if (svg && window.INMO && window.INMO.editorAddAt) {
        const rect = svg.getBoundingClientRect();
        if (rect.width && rect.height) {
          const routeNow = parseRoute();
          const proyecto = projectBySlug(routeNow.params.get('proyecto') || '');
          e.preventDefault();
          window.INMO.editorAddAt(svg, rect, e.clientX, e.clientY, proyecto);
        }
      }
    });
    document.addEventListener('submit', function (e) {
      const form = e.target.closest && e.target.closest('form[data-form]');
      if (!form) return;
      e.preventDefault();
      const fn = forms[form.dataset.form] || (window.INMO && window.INMO.panelForms && window.INMO.panelForms[form.dataset.form]);
      if (typeof fn === 'function') fn(form, e);
    });
    document.addEventListener('change', function (e) {
      const el = e.target.closest && e.target.closest('[data-change]');
      if (!el) return;
      const name = el.dataset.change;
      const fn = changes[name] || (window.INMO && window.INMO.panelChanges && window.INMO.panelChanges[name]);
      if (typeof fn === 'function') fn(el, e);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modalOpen) { closeModal(); return; }
      if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.matches && e.target.matches('.unit[role="button"]')) {
        e.preventDefault();
        e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      }
    });
    window.addEventListener('resize', function () { applyTourPan(); });
    window.addEventListener('storage', function (e) {
      if (e.key !== LS_STATE) return;
      const changed = refreshState();
      if (changed) {
        if (!modalOpen) { renderCurrent(); }
        toast('Los datos se actualizaron desde otro panel o pestaña.', 'info');
      }
    });
    window.addEventListener('hashchange', route);
  }

  /* ---------------------------------------------------------------- API compartida con panel.js */
  window.INMO = {
    Core: Core, PANOS: PANOS,
    state: state, session: session, ui: ui,
    actions: actions, forms: forms, changes: changes,
    save: saveState, saveSession: saveSessionAndState, refresh: refreshState, reconcile: reconcile,
    audit: audit, toast: toast, esc: esc, money: money, fDate: fDate, today: today, pad: pad,
    unitById: unitById, projectById: projectById, projectBySlug: projectBySlug, asesorName: asesorName,
    modeloById: modeloById, planById: planById, cuotasDePlan: cuotasDePlan, ventaCuotas: ventaCuotas,
    pagosDePlan: pagosDePlan, planDeVenta: planDeVenta,
    permiso: permiso, exigePermiso: exigePermiso, currentUserName: currentUserName, rolActual: rolActual,
    badgeEstado: badgeEstado, unitFactsHtml: unitFactsHtml, planSvg: planSvg,
    openModal: openModal, closeModal: closeModal, confirmModal: confirmModal,
    go: go, renderCurrent: renderCurrent, route: route, parseRoute: parseRoute,
    downloadCSV: downloadCSV, downloadFile: downloadFile,
    openSimulator: openSimulator, openLeadModal: openLeadModal,
    tourScenesForUnit: tourScenesForUnit, tourSceneForGroup: tourSceneForGroup,
    filterState: function () { return state; },
    actionsExtra: actions, renderPanel: null, panelActions: {}, panelForms: {}, panelChanges: {},
  };

  function init() {
    load();
    bindGlobal();
    if (!location.hash && /[?&]panel=1/.test(location.search)) location.hash = '/panel/inicio';
    route();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());
