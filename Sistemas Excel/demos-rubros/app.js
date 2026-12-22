/* SBM TECH · Catálogo de demos por rubro y motor de demos (landing + sistema). */
(function () {
  'use strict';

  const { CATEGORIAS, PLANTILLAS, RUBROS } = window.SBM_DEMOS;
  const FOTOS = window.SBM_FOTOS || {};
  const WHATSAPP = 'https://wa.me/51973012326?text=Hola%20SBM%20TECH%2C%20quiero%20una%20demo%20para%20mi%20negocio';
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
  const money = (value) => `S/ ${Number(value || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const price = (text) => Number(String(text).replace(/[^\d.]/g, '')) || 0;
  const byId = (id) => RUBROS.find((item) => item.id === id);
  const categoria = (id) => CATEGORIAS.find((item) => item.id === id);

  /* ======================= CATÁLOGO ======================= */
  function initCatalog() {
    const grid = document.getElementById('rubroGrid');
    if (!grid) return;
    const search = document.getElementById('rubroSearch');
    const chips = document.getElementById('rubroChips');
    const count = document.getElementById('rubroCount');
    const empty = document.getElementById('rubroEmpty');
    let active = 'todos';
    let query = '';

    chips.innerHTML = [{ id: 'todos', nombre: 'Todos', icono: 'fa-border-all' }, ...CATEGORIAS]
      .map((cat) => {
        const total = cat.id === 'todos' ? RUBROS.length : RUBROS.filter((r) => r.categoria === cat.id).length;
        return `<button type="button" class="chip${cat.id === 'todos' ? ' is-active' : ''}" data-cat="${cat.id}">
          <i class="fa-solid ${cat.icono}" aria-hidden="true"></i> ${esc(cat.nombre)} <span>${total}</span>
        </button>`;
      }).join('');

    function card(rubro) {
      const cat = categoria(rubro.categoria);
      return `<article class="rubro-card" style="--c:${rubro.color};--c2:${rubro.color2}">
        <div class="rubro-card-top">
          <span class="rubro-icon"><i class="fa-solid ${rubro.icono}" aria-hidden="true"></i></span>
          <span class="rubro-cat">${esc(cat ? cat.nombre : '')}</span>
        </div>
        <h3>${esc(rubro.nombre)}</h3>
        <p class="rubro-tipo">${esc(rubro.rubro)}</p>
        <p class="rubro-lema">${esc(rubro.lema)}</p>
        <div class="rubro-actions">
          <a href="demo.html?rubro=${rubro.id}&amp;vista=landing">Ver landing <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
          <a href="demo.html?rubro=${rubro.id}&amp;vista=sistema">Probar sistema</a>
        </div>
      </article>`;
    }

    function render() {
      const q = query.trim().toLowerCase();
      const list = RUBROS.filter((rubro) => (active === 'todos' || rubro.categoria === active)
        && (!q || `${rubro.rubro} ${rubro.nombre} ${rubro.lema} ${rubro.desc}`.toLowerCase().includes(q)));
      grid.innerHTML = list.map(card).join('');
      count.textContent = `${list.length} de ${RUBROS.length} rubros`;
      empty.hidden = list.length > 0;
    }

    chips.addEventListener('click', (event) => {
      const button = event.target.closest('[data-cat]');
      if (!button) return;
      active = button.dataset.cat;
      chips.querySelectorAll('.chip').forEach((chip) => chip.classList.toggle('is-active', chip === button));
      render();
    });
    search.addEventListener('input', () => { query = search.value; render(); });
    render();
  }

  /* ======================= DEMO ======================= */
  function initDemo() {
    const root = document.getElementById('demoRoot');
    if (!root) return;
    const params = new URLSearchParams(location.search);
    const rubro = byId(params.get('rubro')) || RUBROS[0];
    const vista = params.get('vista') === 'sistema' ? 'sistema' : 'landing';
    const tpl = PLANTILLAS[rubro.plantilla] || PLANTILLAS.servicios;
    document.title = `${rubro.nombre} · ${vista === 'sistema' ? 'Sistema de gestión' : 'Landing'} | SBM TECH`;
    document.documentElement.style.setProperty('--c', rubro.color);
    document.documentElement.style.setProperty('--c2', rubro.color2);
    root.innerHTML = vista === 'sistema' ? sistema(rubro, tpl, params) : landing(rubro, params);
    if (vista === 'sistema') initSistema(rubro, tpl);
    else {
      const skip = document.getElementById('demoSkip');
      if (skip) skip.addEventListener('click', () => document.getElementById('contenido').scrollIntoView());
    }
  }

  function baseLink(rubro, vista) {
    return `demo.html?rubro=${encodeURIComponent(rubro.id)}&amp;vista=${vista}`;
  }

  function header(rubro, dark) {
    return `<header class="demo-header${dark ? ' is-dark' : ''}">
      <a class="demo-brand" href="index.html">
        <span class="demo-brand-mark"><i class="fa-solid ${rubro.icono}" aria-hidden="true"></i></span>
        <span><strong>${esc(rubro.nombre)}</strong><small>${esc(rubro.rubro)}</small></span>
      </a>
      <nav class="demo-nav" aria-label="Secciones de la demo">
        <a href="${baseLink(rubro, 'landing')}" class="${dark ? '' : 'is-active'}">Landing</a>
        <a href="${baseLink(rubro, 'sistema')}" class="${dark ? 'is-active' : ''}">Sistema</a>
        <a href="index.html">Todos los rubros</a>
      </nav>
      <a class="demo-header-cta" href="${WHATSAPP}" target="_blank" rel="noopener noreferrer"><i class="fab fa-whatsapp" aria-hidden="true"></i> WhatsApp</a>
    </header>`;
  }

  function heroMedia(rubro) {
    const foto = FOTOS[rubro.id];
    if (foto) {
      return `<figure class="hero-media">
        <img src="assets/fotos/${esc(foto.file)}" alt="Ambiente de ${esc(rubro.rubro.toLowerCase())}" width="800" height="500" loading="eager" decoding="async">
        <figcaption>${esc(foto.credit)}</figcaption>
      </figure>`;
    }
    return `<div class="hero-mock" aria-hidden="true">
      <div class="hero-mock-bar"><span></span><span></span><span></span><small>${esc(rubro.nombre)}</small></div>
      <div class="hero-mock-body">
        <span class="mock-kicker">${esc(rubro.rubro)} · Huancayo</span>
        <strong class="mock-title">${esc(rubro.lema)}</strong>
        <div class="mock-lines"><span></span><span></span><span class="short"></span></div>
        <div class="mock-grid">
          ${rubro.productos.slice(0, 3).map(([name, amount]) => `<div>
            <i class="fa-solid ${rubro.icono}"></i><b>${esc(name)}</b><small>${esc(amount)}</small>
          </div>`).join('')}
        </div>
        <span class="mock-cta"><i class="fa-brands fa-whatsapp"></i> Escríbenos</span>
      </div>
    </div>`;
  }

  function landing(rubro, params) {
    const foto = FOTOS[rubro.id];
    return `<div class="landing-page">
      ${header(rubro, false)}
      <main id="contenido">
        <section class="landing-hero">
          <div class="landing-hero-copy">
            <p class="demo-eyebrow"><span></span> Huancayo, Perú · Demo</p>
            <h1>${esc(rubro.nombre)}</h1>
            <p class="landing-lema">${esc(rubro.lema)}</p>
            <p class="landing-desc">${esc(rubro.desc)}</p>
            <div class="landing-cta">
              <a class="btn-solid" href="#productos">Ver productos y precios</a>
              <a class="btn-line" href="${WHATSAPP}" target="_blank" rel="noopener noreferrer"><i class="fab fa-whatsapp" aria-hidden="true"></i> Escríbenos</a>
            </div>
            <ul class="landing-facts">
              <li><i class="fa-solid fa-location-dot" aria-hidden="true"></i>${esc(rubro.direccion)}</li>
              <li><i class="fa-solid fa-clock" aria-hidden="true"></i>${esc(rubro.horario)}</li>
              <li><i class="fa-solid fa-phone" aria-hidden="true"></i>${esc(rubro.telefono)}</li>
            </ul>
          </div>
          ${heroMedia(rubro)}
        </section>

        <section class="landing-strip" aria-label="Características de la atención">
          <span><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> Atención local</span>
          <span><i class="fa-solid fa-comments" aria-hidden="true"></i> Respuesta por WhatsApp</span>
          <span><i class="fa-solid fa-file-invoice" aria-hidden="true"></i> Comprobantes de tu operación</span>
          <span><i class="fa-solid fa-mobile-screen" aria-hidden="true"></i> Se ve bien en el celular</span>
        </section>

        <section class="landing-section" id="servicios">
          <div class="landing-heading"><p class="demo-eyebrow"><span></span> Lo que ofrecemos</p><h2>Pensado para lo que necesitas</h2></div>
          <div class="service-grid">
            ${rubro.servicios.map(([icon, title, text]) => `<article class="service-item">
              <span class="service-icon"><i class="fa-solid ${icon}" aria-hidden="true"></i></span>
              <h3>${esc(title)}</h3><p>${esc(text)}</p>
            </article>`).join('')}
          </div>
        </section>

        <section class="landing-section landing-products" id="productos">
          <div class="landing-heading"><p class="demo-eyebrow"><span></span> Precios de referencia</p><h2>Productos y servicios</h2></div>
          <div class="product-grid">
            ${rubro.productos.map(([name, amount]) => `<article class="product-item">
              <div><h3>${esc(name)}</h3><p>Consulta disponibilidad y condiciones.</p></div>
              <div class="product-bottom"><strong>${esc(amount)}</strong>
                <a href="${WHATSAPP}" target="_blank" rel="noopener noreferrer" aria-label="Consultar ${esc(name)} por WhatsApp"><i class="fab fa-whatsapp" aria-hidden="true"></i></a>
              </div>
            </article>`).join('')}
          </div>
          <p class="landing-note">Precios de demostración. Un negocio real confirma sus tarifas y stock.</p>
        </section>

        <section class="landing-contact" id="contacto">
          <div>
            <p class="demo-eyebrow"><span></span> Visítanos</p>
            <h2>Estamos cerca</h2>
            <ul class="contact-list">
              <li><i class="fa-solid fa-location-dot" aria-hidden="true"></i><span><small>Dirección</small>${esc(rubro.direccion)}</span></li>
              <li><i class="fa-solid fa-clock" aria-hidden="true"></i><span><small>Horario</small>${esc(rubro.horario)}</span></li>
              <li><i class="fa-solid fa-phone" aria-hidden="true"></i><span><small>Teléfono</small>${esc(rubro.telefono)}</span></li>
            </ul>
          </div>
          <aside class="contact-card">
            <h3>¿Quieres tu propia web así?</h3>
            <p>Esta demo fue creada por SBM TECH. Podemos adaptarla a tu negocio, con tu nombre, tus servicios y tu catálogo.</p>
            <a class="btn-solid" href="${WHATSAPP}" target="_blank" rel="noopener noreferrer">Hablar con SBM TECH</a>
            <a class="contact-card-link" href="index.html">Ver otros rubros <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
          </aside>
        </section>
      </main>
      <footer class="demo-footer">
        <span>Demo de <strong>SBM TECH</strong> · Datos ficticios</span>
        <span>${foto ? `Foto: ${esc(foto.credit)}` : 'Imágenes de identidad'}</span>
        <a href="index.html">Catálogo de demos</a>
      </footer>
    </div>`;
  }

  /* ---------- Sistema ---------- */
  function estadoFilas(rubro, tpl) {
    return rubro.productos.map(([name, amount], index) => {
      const priceText = money(price(amount));
      const estado = tpl.estados[index % tpl.estados.length];
      let cells;
      switch (rubro.categoria) {
        case 'gastronomia': cells = [`#00${index + 1}`, `Mesa ${index + 1}`, priceText, estado]; break;
        case 'comercio': cells = [name, tpl.clientes[index], priceText, estado]; break;
        case 'educacion': cells = [tpl.clientes[index], ['1° A', '2° B', '3° A', '4° B'][index], priceText, estado]; break;
        case 'turismo': cells = [tpl.clientes[index], ['Hab. 101', 'Hab. 102', 'Cabaña 1', 'Suite'][index], priceText, estado]; break;
        case 'inmobiliaria': cells = [tpl.clientes[index], name, priceText, estado]; break;
        default: cells = [tpl.clientes[index], name, priceText, estado];
      }
      return { id: index + 1, cells };
    });
  }

  function sistema(rubro, tpl, params) {
    return `<div class="system-page">
      ${header(rubro, true)}
      <div class="system-shell">
        <aside class="system-sidebar">
          <div class="system-side-brand">
            <span class="system-brand-dot"><i class="fa-solid ${rubro.icono}" aria-hidden="true"></i></span>
            <div><strong>${esc(rubro.nombre)}</strong><small>Panel de demostración</small></div>
          </div>
          <nav id="systemNav" aria-label="Módulos del sistema">
            ${tpl.modulos.map(([id, label, icon], index) => `<button type="button" data-view="${id}" class="${index === 0 ? 'is-active' : ''}">
              <i class="fa-solid ${icon}" aria-hidden="true"></i> ${esc(label)}
            </button>`).join('')}
          </nav>
          <div class="system-side-foot">
            <p><i class="fa-solid fa-circle-info" aria-hidden="true"></i> Demo con datos ficticios. No se conecta a SUNAT ni a una base de datos real.</p>
            <a href="${baseLink(rubro, 'landing')}"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Ver landing</a>
          </div>
        </aside>
        <div class="system-main">
          <header class="system-topbar">
            <div><h1 id="systemTitle">Inicio</h1><p>${esc(rubro.rubro)} · ${esc(rubro.nombre)}</p></div>
            <div class="system-top-actions">
              <span class="system-chip">Demo interactiva</span>
              <a href="index.html" class="system-exit"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Rubros</a>
            </div>
          </header>
          <div id="systemContent" class="system-content"></div>
        </div>
      </div>
      <div id="systemToast" class="system-toast" role="status" aria-live="polite"></div>
    </div>`;
  }

  function initSistema(rubro, tpl) {
    const content = document.getElementById('systemContent');
    const nav = document.getElementById('systemNav');
    const title = document.getElementById('systemTitle');
    const toast = document.getElementById('systemToast');
    if (!content || !nav) return;
    const state = {
      rows: estadoFilas(rubro, tpl),
      movimientos: [
        ...rubro.productos.slice(0, 3).map(([name, amount], index) => ({
          id: index + 1, tipo: 'ingreso', concepto: name, monto: price(amount),
        })),
        ...tpl.gastos.map(([name, amount], index) => ({
          id: 100 + index, tipo: 'egreso', concepto: name, monto: amount,
        })),
      ],
      search: '',
      view: 'inicio',
    };
    const ingresos = () => state.movimientos.filter((m) => m.tipo === 'ingreso').reduce((sum, m) => sum + m.monto, 0);
    const egresos = () => state.movimientos.filter((m) => m.tipo === 'egreso').reduce((sum, m) => sum + m.monto, 0);
    const pendientes = () => state.rows.filter((row) => !['Pagado', 'Atendido', 'Confirmado', 'Contrato firmado'].includes(row.cells[3])).length;
    let seq = state.rows.length;

    function aviso(text) {
      toast.textContent = text;
      toast.classList.add('is-visible');
      window.setTimeout(() => toast.classList.remove('is-visible'), 2600);
    }

    function kpis() {
      const ventas = rubro.movimiento + state.rows.slice(4).reduce((sum, row) => sum + price(row.cells[2]), 0);
      const tickets = Math.max(1, state.rows.length + 14);
      return [
        [tpl.kpi[0], money(ventas)],
        [tpl.kpi[1], String(tickets)],
        [tpl.kpi[2], money(ventas / tickets)],
        [tpl.kpi[3], String(pendientes())],
      ];
    }

    function kpiCards() {
      return kpis().map(([label, value], index) => `<article class="kpi-card">
        <span class="kpi-index">0${index + 1}</span><span class="kpi-label">${esc(label)}</span><strong>${esc(value)}</strong>
      </article>`).join('');
    }

    function table() {
      const rows = state.rows.filter((row) => !state.search
        || row.cells.join(' ').toLowerCase().includes(state.search.toLowerCase()));
      return `<div class="system-table-wrap">
        <table class="system-table">
          <thead><tr>${tpl.columnas.map((col) => `<th scope="col">${esc(col)}</th>`).join('')}<th scope="col"><span class="sr-only">Acciones</span></th></tr></thead>
          <tbody>
            ${rows.length ? rows.map((row) => `<tr>
              ${row.cells.map((cell, index) => `<td>${index === 3 ? `<span class="state-pill ${/Pagado|Atendido|Confirmado|firmado|Becado/.test(cell) ? 'is-ok' : 'is-pending'}">${esc(cell)}</span>` : esc(cell)}</td>`).join('')}
              <td class="row-actions">
                <button type="button" data-toggle="${row.id}" title="Cambiar estado" aria-label="Cambiar estado del registro ${row.id}"><i class="fa-solid fa-rotate" aria-hidden="true"></i></button>
                <button type="button" data-delete="${row.id}" title="Eliminar" aria-label="Eliminar registro ${row.id}"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button>
              </td>
            </tr>`).join('') : `<tr><td colspan="${tpl.columnas.length + 1}" class="system-empty">No hay registros que coincidan.</td></tr>`}
          </tbody>
        </table>
      </div>`;
    }

    function form() {
      return `<form id="recordForm" class="system-form">
        ${tpl.campos.map(([name, label, type]) => `<label>${esc(label)}
          <input name="${name}" type="${type}" ${type === 'number' ? 'min="0" step="0.01"' : ''} required placeholder="${esc(label)}">
        </label>`).join('')}
        <button type="submit" class="system-primary"><i class="fa-solid fa-plus" aria-hidden="true"></i> Agregar</button>
      </form>`;
    }

    function viewInicio() {
      const max = Math.max(...Array.from({ length: 12 }, (_, i) => 30 + ((rubro.movimiento / 10 + i * 17) % 70)));
      return `<div class="kpi-grid">${kpiCards()}</div>
        <div class="system-two-col">
          <section class="system-panel">
            <div class="system-panel-head"><h2>Actividad de los últimos meses</h2><span>Ingresos</span></div>
            <div class="system-chart" aria-hidden="true">
              ${Array.from({ length: 12 }, (_, i) => {
                const height = 30 + ((rubro.movimiento / 10 + i * 17) % 70);
                return `<span style="height:${Math.round((height / max) * 100)}%"><i>${['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'][i]}</i></span>`;
              }).join('')}
            </div>
          </section>
          <section class="system-panel">
            <div class="system-panel-head"><h2>Últimos registros</h2><button type="button" class="system-link" data-go="registros">Ver todos</button></div>
            ${table()}
          </section>
        </div>
        <section class="system-panel system-help">
          <div><h2>¿Cómo funciona esta demo?</h2><p>Este panel simula la operación de ${esc(rubro.rubro.toLowerCase())}. Puedes agregar registros, cambiar su estado y revisar la caja; todo vive solo en esta sesión del navegador.</p></div>
          <button type="button" class="system-primary" data-go="registros"><i class="fa-solid fa-arrow-right" aria-hidden="true"></i> Probar registros</button>
        </section>`;
    }

    function viewRegistros() {
      return `<section class="system-panel">
        <div class="system-panel-head system-panel-head-wrap">
          <div><h2>${esc(tpl.columnas[0])} registrados</h2><span>${state.rows.length} registros en esta demo</span></div>
          <label class="system-search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
            <input id="recordSearch" type="search" placeholder="Buscar..." value="${esc(state.search)}">
          </label>
        </div>
        ${form()}
        ${table()}
      </section>`;
    }

    function viewCaja() {
      const income = ingresos();
      const expense = egresos();
      return `<div class="kpi-grid kpi-grid-3">
          <article class="kpi-card"><span class="kpi-label">Ingresos</span><strong>${money(income)}</strong></article>
          <article class="kpi-card"><span class="kpi-label">Egresos</span><strong>${money(expense)}</strong></article>
          <article class="kpi-card is-accent"><span class="kpi-label">Saldo del día</span><strong>${money(income - expense)}</strong></article>
        </div>
        <div class="system-two-col">
          <section class="system-panel">
            <div class="system-panel-head"><h2>Movimientos</h2><span>${state.movimientos.length} operaciones</span></div>
            <ul class="movement-list">
              ${state.movimientos.map((m) => `<li>
                <span class="movement-icon ${m.tipo}"><i class="fa-solid ${m.tipo === 'ingreso' ? 'fa-arrow-down' : 'fa-arrow-up'}" aria-hidden="true"></i></span>
                <span><strong>${esc(m.concepto)}</strong><small>${m.tipo === 'ingreso' ? 'Ingreso' : 'Egreso'}</small></span>
                <b>${m.tipo === 'ingreso' ? '+' : '−'} ${money(m.monto)}</b>
              </li>`).join('')}
            </ul>
          </section>
          <section class="system-panel">
            <div class="system-panel-head"><h2>Registrar movimiento</h2></div>
            <form id="cashForm" class="system-form system-form-col">
              <label>Concepto<input name="concepto" type="text" required maxlength="80" placeholder="Ej.: Pago de servicio"></label>
              <label>Monto (S/)<input name="monto" type="number" min="0.01" step="0.01" required></label>
              <label>Tipo
                <select name="tipo"><option value="ingreso">Ingreso</option><option value="egreso">Egreso</option></select>
              </label>
              <button type="submit" class="system-primary"><i class="fa-solid fa-plus" aria-hidden="true"></i> Registrar</button>
            </form>
          </section>
        </div>`;
    }

    function viewConfig() {
      return `<section class="system-panel">
        <div class="system-panel-head"><h2>Datos del negocio</h2><span>Demo</span></div>
        <dl class="business-data">
          <div><dt>Nombre</dt><dd>${esc(rubro.nombre)}</dd></div>
          <div><dt>Rubro</dt><dd>${esc(rubro.rubro)}</dd></div>
          <div><dt>Dirección</dt><dd>${esc(rubro.direccion)}</dd></div>
          <div><dt>Horario</dt><dd>${esc(rubro.horario)}</dd></div>
          <div><dt>Teléfono</dt><dd>${esc(rubro.telefono)}</dd></div>
          <div><dt>Moneda</dt><dd>Soles (PEN)</dd></div>
        </dl>
        <p class="system-note"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> Los datos son ficticios y esta demo no se conecta a SUNAT, una base de datos ni un sistema de facturación. En un proyecto real, aquí se configurarían series, usuarios y permisos.</p>
        <a class="system-primary" href="${baseLink(rubro, 'landing')}"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> Ver la landing del negocio</a>
      </section>`;
    }

    function render() {
      nav.querySelectorAll('[data-view]').forEach((button) => button.classList.toggle('is-active', button.dataset.view === state.view));
      title.textContent = tpl.modulos.find(([id]) => id === state.view)?.[1] || 'Inicio';
      content.innerHTML = state.view === 'registros' ? viewRegistros()
        : state.view === 'caja' ? viewCaja()
          : state.view === 'config' ? viewConfig() : viewInicio();
      bindContent();
    }

    function bindContent() {
      const formRecord = document.getElementById('recordForm');
      if (formRecord) {
        formRecord.addEventListener('submit', (event) => {
          event.preventDefault();
          const data = new FormData(formRecord);
          const cells = [
            String(data.get('cliente') || '').trim(),
            String(data.get('detalle') || '').trim(),
            money(data.get('monto')),
            'Pendiente',
          ];
          if (!cells[0] || !cells[1]) return;
          state.rows.unshift({ id: ++seq, cells });
          aviso('Registro agregado a la demo.');
          render();
        });
      }
      const search = document.getElementById('recordSearch');
      if (search) {
        search.addEventListener('input', () => {
          state.search = search.value;
          const position = search.selectionStart;
          render();
          const next = document.getElementById('recordSearch');
          if (next) { next.focus(); next.setSelectionRange(position, position); }
        });
      }
      const formCash = document.getElementById('cashForm');
      if (formCash) {
        formCash.addEventListener('submit', (event) => {
          event.preventDefault();
          const data = new FormData(formCash);
          state.movimientos.unshift({
            id: ++seq,
            tipo: String(data.get('tipo')),
            concepto: String(data.get('concepto') || '').trim(),
            monto: Number(data.get('monto')) || 0,
          });
          aviso('Movimiento registrado.');
          render();
        });
      }
    }

    nav.addEventListener('click', (event) => {
      const button = event.target.closest('[data-view]');
      if (!button) return;
      state.view = button.dataset.view;
      render();
    });
    content.addEventListener('click', (event) => {
      const go = event.target.closest('[data-go]');
      if (go) { state.view = go.dataset.go; render(); return; }
      const toggle = event.target.closest('[data-toggle]');
      if (toggle) {
        const row = state.rows.find((item) => item.id === Number(toggle.dataset.toggle));
        if (row) {
          row.cells[3] = row.cells[3] === 'Pagado' ? 'Pendiente' : 'Pagado';
          aviso('Estado actualizado.');
          render();
        }
        return;
      }
      const remove = event.target.closest('[data-delete]');
      if (remove) {
        state.rows = state.rows.filter((item) => item.id !== Number(remove.dataset.delete));
        aviso('Registro eliminado de la demo.');
        render();
      }
    });
    render();
  }

  function init() {
    initCatalog();
    initDemo();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
