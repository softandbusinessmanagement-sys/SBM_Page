/* SBM TECH · Catálogo de demos por rubro y motor de demos (landing + sistema). */
(function () {
  'use strict';

  const { CATEGORIAS, PLANTILLAS, RUBROS } = window.SBM_DEMOS;
  const FOTOS = window.SBM_FOTOS || {};
  const WHATSAPP_BASE = 'https://wa.me/51973012326?text=';
  const WHATSAPP = `${WHATSAPP_BASE}${encodeURIComponent('Hola SBM TECH, quiero una demo para mi negocio')}`;
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
  const money = (value) => `S/ ${Number(value || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const price = (text) => Number(String(text).replace(/[^\d.]/g, '')) || 0;
  const byId = (id) => RUBROS.find((item) => item.id === id);
  const categoria = (id) => CATEGORIAS.find((item) => item.id === id);
  const telHref = (tel) => `tel:${String(tel).replace(/[^\d+]/g, '')}`;
  const esEstadoOk = (estado) => /Pagado|Atendido|Confirmado|firmado|Becado/i.test(String(estado));

  /* Elige texto oscuro o claro según la luminancia del color del rubro. */
  function inkFor(hex) {
    const clean = String(hex || '').replace('#', '');
    if (clean.length !== 6) return '#ffffff';
    const channels = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16) / 255)
      .map((value) => (value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4)));
    const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
    return luminance > 0.179 ? '#0d1117' : '#ffffff';
  }

  function waDemo(rubro) {
    const text = encodeURIComponent(`Hola SBM TECH, me interesa una demo como la de ${rubro.nombre} (${rubro.rubro})`);
    return `${WHATSAPP_BASE}${text}`;
  }

  function notaProducto(rubro) {
    const notas = {
      gastronomia: 'Preparado al momento. Consulta disponibilidad.',
      salud: 'Atención en local. Consulta stock y condiciones.',
      educacion: 'Vacantes y condiciones según disponibilidad.',
      comercio: 'Stock y entrega sujetos a confirmación.',
      servicios: 'Agenda sujeta a disponibilidad.',
      turismo: 'Reserva sujeta a disponibilidad y temporada.',
      inmobiliaria: 'Precio referencial. Consulta condiciones.',
    };
    return notas[rubro.categoria] || 'Consulta disponibilidad y condiciones.';
  }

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
        const isActive = cat.id === 'todos';
        return `<button type="button" class="chip${isActive ? ' is-active' : ''}" data-cat="${cat.id}" aria-pressed="${isActive}">
          <i class="fa-solid ${cat.icono}" aria-hidden="true"></i><span>${esc(cat.nombre)}</span><b>${total}</b>
        </button>`;
      }).join('');

    function card(rubro) {
      const cat = categoria(rubro.categoria);
      const foto = FOTOS[rubro.id];
      const index = String(RUBROS.indexOf(rubro) + 1).padStart(2, '0');
      const id = encodeURIComponent(rubro.id);
      return `<article class="rubro-card" style="--c:${rubro.color};--c2:${rubro.color2};--c-ink:${inkFor(rubro.color)}">
        <a class="rubro-card-media" href="demo.html?rubro=${id}&amp;vista=landing" tabindex="-1" aria-hidden="true">
          ${foto
            ? `<img src="assets/fotos/${esc(foto.file)}" alt="" width="800" height="500" loading="lazy" decoding="async" title="${esc(foto.credit)}">`
            : `<span class="rubro-fallback"><i class="fa-solid ${rubro.icono}"></i></span>`}
          <span class="rubro-cat">${esc(cat ? cat.nombre : '')}</span>
          <span class="rubro-index">${index}</span>
        </a>
        <div class="rubro-card-body">
          <div class="rubro-card-head">
            <span class="rubro-icon"><i class="fa-solid ${rubro.icono}" aria-hidden="true"></i></span>
            <div>
              <p class="rubro-tipo">${esc(rubro.rubro)}</p>
              <h3>${esc(rubro.nombre)}</h3>
            </div>
          </div>
          <p class="rubro-lema">${esc(rubro.lema)}</p>
          <div class="rubro-actions">
            <a class="rubro-action is-primary" href="demo.html?rubro=${id}&amp;vista=landing">Ver landing <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
            <a class="rubro-action" href="demo.html?rubro=${id}&amp;vista=sistema">Probar sistema</a>
          </div>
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
      chips.querySelectorAll('.chip').forEach((chip) => {
        const selected = chip === button;
        chip.classList.toggle('is-active', selected);
        chip.setAttribute('aria-pressed', String(selected));
      });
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
    document.documentElement.style.setProperty('--c-ink', inkFor(rubro.color));
    root.innerHTML = vista === 'sistema' ? sistema(rubro, tpl) : landing(rubro, tpl);
    if (vista === 'sistema') initSistema(rubro, tpl);
  }

  function baseLink(rubro, vista) {
    return `demo.html?rubro=${encodeURIComponent(rubro.id)}&amp;vista=${vista}`;
  }

  function header(rubro, vista) {
    const dark = vista === 'sistema';
    return `<header class="demo-header${dark ? ' is-dark' : ''}">
      <a class="demo-brand" href="index.html" aria-label="Volver al catálogo de demos de SBM TECH">
        <span class="demo-brand-mark"><i class="fa-solid ${rubro.icono}" aria-hidden="true"></i></span>
        <span class="demo-brand-text"><strong>${esc(rubro.nombre)}</strong><small>${esc(rubro.rubro)} · Demo</small></span>
      </a>
      <nav class="demo-nav" aria-label="Vistas de la demo">
        <a href="${baseLink(rubro, 'landing')}" class="${vista === 'landing' ? 'is-active' : ''}"${vista === 'landing' ? ' aria-current="page"' : ''}>Landing</a>
        <a href="${baseLink(rubro, 'sistema')}" class="${vista === 'sistema' ? 'is-active' : ''}"${vista === 'sistema' ? ' aria-current="page"' : ''}>Sistema</a>
        <a class="demo-nav-all" href="index.html">Todos los rubros</a>
      </nav>
      <a class="demo-header-cta" href="${WHATSAPP}" target="_blank" rel="noopener noreferrer" aria-label="Escribir a SBM TECH por WhatsApp" title="Escribir a SBM TECH por WhatsApp">
        <i class="fab fa-whatsapp" aria-hidden="true"></i><span>WhatsApp</span>
      </a>
    </header>`;
  }

  function heroMedia(rubro) {
    const foto = FOTOS[rubro.id];
    if (foto) {
      return `<div class="hero-visual">
        <figure class="hero-photo">
          <img src="assets/fotos/${esc(foto.file)}" alt="Imagen de referencia de ${esc(rubro.rubro.toLowerCase())}" width="800" height="500" fetchpriority="high" decoding="async">
          <figcaption>${esc(foto.credit)}</figcaption>
        </figure>
        <div class="hero-float">
          <span class="hero-float-icon"><i class="fab fa-whatsapp" aria-hidden="true"></i></span>
          <span><strong>Atención por WhatsApp</strong><small>Respuesta directa en horario de atención</small></span>
        </div>
      </div>`;
    }
    return `<div class="hero-visual">
      <div class="hero-board" aria-hidden="true">
        <div class="hero-board-head">
          <span class="hero-board-mark"><i class="fa-solid ${rubro.icono}"></i></span>
          <div><small>${esc(rubro.rubro)} · Huancayo</small><strong>${esc(rubro.nombre)}</strong></div>
        </div>
        <p>${esc(rubro.lema)}</p>
        <ul>
          ${rubro.productos.slice(0, 3).map(([name, amount]) => `<li><span>${esc(name)}</span><b>${esc(amount)}</b></li>`).join('')}
        </ul>
        <span class="hero-board-foot"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Atención directa por WhatsApp</span>
      </div>
    </div>`;
  }

  function miniDashboard(rubro, tpl) {
    const rows = estadoFilas(rubro, tpl);
    const pendientes = rows.filter((row) => !esEstadoOk(row.cells[3])).length;
    const bars = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul'].map((month, index) => {
      const height = Math.round(34 + ((rubro.movimiento / 90 + index * 13) % 56));
      return `<span><i style="height:${height}%"></i><small>${month}</small></span>`;
    }).join('');
    return `<div class="mini-dashboard" aria-hidden="true">
      <div class="mini-dash-head">
        <span><i class="fa-solid ${rubro.icono}"></i> ${esc(rubro.nombre)}</span>
        <em>Vista demo</em>
      </div>
      <div class="mini-kpis">
        <div><small>${esc(tpl.kpi[0])}</small><strong>${money(rubro.movimiento)}</strong></div>
        <div><small>${esc(tpl.kpi[3])}</small><strong>${pendientes}</strong></div>
      </div>
      <div class="mini-chart">${bars}</div>
      <div class="mini-foot"><span>Módulos: ${tpl.modulos.map(([, label]) => esc(label)).join(' · ')}</span></div>
    </div>`;
  }

  function landing(rubro, tpl) {
    const foto = FOTOS[rubro.id];
    const cat = categoria(rubro.categoria);
    const wa = waDemo(rubro);
    const trust = [
      ['fa-location-dot', 'Atención local', 'En Huancayo y alrededores'],
      ['fa-comments', 'Respuesta por WhatsApp', 'Sin formularios ni esperas'],
      ['fa-file-invoice', 'Comprobantes', 'Para cada operación'],
      ['fa-mobile-screen-button', 'Diseño adaptable', 'En celular y computadora'],
    ];
    return `<div class="landing-page">
      <a class="skip-link" href="#contenido">Saltar al contenido principal</a>
      ${header(rubro, 'landing')}
      <main id="contenido">
        <section class="landing-hero">
          <div class="landing-hero-copy">
            <p class="demo-eyebrow"><span></span>${esc(cat ? cat.nombre : rubro.rubro)} · Huancayo, Perú · Demo</p>
            <h1>${esc(rubro.nombre)}</h1>
            <p class="landing-lema">${esc(rubro.lema)}</p>
            <p class="landing-desc">${esc(rubro.desc)}</p>
            <div class="landing-cta">
              <a class="btn-solid" href="#productos">Ver productos y precios <i class="fa-solid fa-arrow-down" aria-hidden="true"></i></a>
              <a class="btn-line" href="${wa}" target="_blank" rel="noopener noreferrer"><i class="fab fa-whatsapp" aria-hidden="true"></i> Escríbenos</a>
            </div>
            <ul class="landing-facts">
              <li><span class="fact-icon"><i class="fa-solid fa-location-dot" aria-hidden="true"></i></span><span><small>Dirección</small>${esc(rubro.direccion)}</span></li>
              <li><span class="fact-icon"><i class="fa-regular fa-clock" aria-hidden="true"></i></span><span><small>Horario</small>${esc(rubro.horario)}</span></li>
              <li><span class="fact-icon"><i class="fa-solid fa-phone" aria-hidden="true"></i></span><span><small>Teléfono</small><a href="${telHref(rubro.telefono)}">${esc(rubro.telefono)}</a></span></li>
            </ul>
          </div>
          ${heroMedia(rubro)}
        </section>

        <section class="landing-strip" aria-label="Características de la atención">
          ${trust.map(([icon, title, text]) => `<div class="trust-item">
            <span><i class="fa-solid ${icon}" aria-hidden="true"></i></span>
            <div><strong>${title}</strong><small>${text}</small></div>
          </div>`).join('')}
        </section>

        <section class="landing-section" id="servicios">
          <div class="landing-heading">
            <div>
              <p class="demo-eyebrow"><span></span> Lo que ofrecemos</p>
              <h2>Pensado para lo que necesitas</h2>
            </div>
            <p class="landing-heading-lead">Cada detalle está pensado para que atender a tus clientes sea más simple, tanto en el local como por WhatsApp.</p>
          </div>
          <div class="service-grid">
            ${rubro.servicios.map(([icon, title, text], index) => `<article class="service-item">
              <span class="service-num">${String(index + 1).padStart(2, '0')}</span>
              <span class="service-icon"><i class="fa-solid ${icon}" aria-hidden="true"></i></span>
              <h3>${esc(title)}</h3>
              <p>${esc(text)}</p>
            </article>`).join('')}
          </div>
        </section>

        <section class="landing-products" id="productos">
          <div class="products-inner">
            <div class="products-layout">
              <div class="products-intro">
                <p class="demo-eyebrow"><span></span> Precios de referencia</p>
                <h2>Productos y servicios</h2>
                <p>Una lista clara de lo que ofrece ${esc(rubro.nombre)}, con precios de ejemplo listos para adaptar a tu negocio real.</p>
                <a class="btn-solid" href="${wa}" target="_blank" rel="noopener noreferrer"><i class="fab fa-whatsapp" aria-hidden="true"></i> Consultar por WhatsApp</a>
              </div>
              <div class="price-list">
                ${rubro.productos.map(([name, amount], index) => `<article class="price-row">
                  <span class="price-num">${String(index + 1).padStart(2, '0')}</span>
                  <div class="price-info"><h3>${esc(name)}</h3><p>${esc(notaProducto(rubro))}</p></div>
                  <strong class="price-amount">${esc(amount)}</strong>
                  <a class="price-action" href="${wa}" target="_blank" rel="noopener noreferrer" aria-label="Consultar ${esc(name)} por WhatsApp"><i class="fab fa-whatsapp" aria-hidden="true"></i></a>
                </article>`).join('')}
              </div>
            </div>
            <p class="landing-note"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> Precios y stock de demostración. Un negocio real confirma sus tarifas, stock y condiciones.</p>
          </div>
        </section>

        <section class="system-promo" id="sistema">
          <div class="system-promo-inner">
            <div class="system-promo-copy">
              <p class="demo-eyebrow is-light"><span></span> Incluye sistema de gestión</p>
              <h2>Tu negocio en la web y tu operación en un solo lugar.</h2>
              <p>Además de la landing, esta demo incluye un panel de ${esc(tpl.sistema.toLowerCase())}. Puedes agregar registros, revisar la caja y ver cómo se ordenaría la operación diaria de ${esc(rubro.nombre)}.</p>
              <ul class="system-promo-list">
                ${tpl.modulos.map(([, label, icon]) => `<li><i class="fa-solid ${icon}" aria-hidden="true"></i> ${esc(label)}</li>`).join('')}
              </ul>
              <a class="btn-light" href="${baseLink(rubro, 'sistema')}">Probar el sistema <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
            </div>
            ${miniDashboard(rubro, tpl)}
          </div>
        </section>

        <section class="landing-contact" id="contacto">
          <div class="contact-info">
            <p class="demo-eyebrow"><span></span> Visítanos</p>
            <h2>Estamos cerca</h2>
            <p class="contact-lead">Escríbenos o visítanos en el horario de atención. Esta demo muestra cómo se presentarían tus datos reales en la web.</p>
            <ul class="contact-list">
              <li><span class="contact-icon"><i class="fa-solid fa-location-dot" aria-hidden="true"></i></span><span><small>Dirección</small>${esc(rubro.direccion)}</span></li>
              <li><span class="contact-icon"><i class="fa-regular fa-clock" aria-hidden="true"></i></span><span><small>Horario</small>${esc(rubro.horario)}</span></li>
              <li><span class="contact-icon"><i class="fa-solid fa-phone" aria-hidden="true"></i></span><span><small>Teléfono</small><a href="${telHref(rubro.telefono)}">${esc(rubro.telefono)}</a></span></li>
            </ul>
          </div>
          <aside class="contact-card">
            <p class="demo-eyebrow is-light"><span></span> Hecho por SBM TECH</p>
            <h3>¿Quieres tu propia web así?</h3>
            <p>Esta demo fue creada por SBM TECH. Podemos adaptarla a tu negocio con tu nombre, tus servicios, tus fotos y tu catálogo.</p>
            <a class="btn-light is-full" href="${WHATSAPP}" target="_blank" rel="noopener noreferrer"><i class="fab fa-whatsapp" aria-hidden="true"></i> Hablar con SBM TECH</a>
            <div class="contact-card-links">
              <a href="${baseLink(rubro, 'sistema')}">Probar el sistema <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
              <a href="index.html">Ver otros rubros</a>
            </div>
          </aside>
        </section>
      </main>
      <footer class="demo-footer">
        <span>Demo de <strong>SBM TECH</strong> · Datos ficticios</span>
        <span>${foto ? esc(foto.credit) : 'Imágenes de identidad'}</span>
        <span><a href="index.html">Catálogo de demos</a> · <a href="../../index.html">sbmtech.pe</a></span>
      </footer>
    </div>`;
  }

  /* ======================= SISTEMA ======================= */
  function estadoFilas(rubro, tpl) {
    return rubro.productos.map(([name, amount], index) => {
      const priceText = money(price(amount));
      const estado = tpl.estados[index % tpl.estados.length];
      let cells;
      switch (rubro.categoria) {
        case 'gastronomia': cells = [tpl.clientes[index], `Mesa ${index + 1}`, priceText, estado]; break;
        case 'comercio': cells = [name, tpl.clientes[index], priceText, estado]; break;
        case 'educacion': cells = [tpl.clientes[index], ['1° A', '2° B', '3° A', '4° B'][index], priceText, estado]; break;
        case 'turismo': cells = [tpl.clientes[index], ['Hab. 101', 'Hab. 102', 'Cabaña 1', 'Suite'][index], priceText, estado]; break;
        case 'inmobiliaria': cells = [tpl.clientes[index], name, priceText, estado]; break;
        default: cells = [tpl.clientes[index], name, priceText, estado];
      }
      return { id: index + 1, cells };
    });
  }

  function siguienteEstado(actual, tpl) {
    const index = tpl.estados.indexOf(actual);
    if (index >= 0) return tpl.estados[(index + 1) % tpl.estados.length];
    return esEstadoOk(actual)
      ? tpl.estados.find((estado) => !esEstadoOk(estado)) || tpl.estados[0]
      : tpl.estados.find((estado) => esEstadoOk(estado)) || tpl.estados[0];
  }

  function sistema(rubro, tpl) {
    return `<div class="system-page">
      <a class="skip-link" href="#systemContent">Saltar al contenido del panel</a>
      ${header(rubro, 'sistema')}
      <div class="system-shell">
        <aside class="system-sidebar" aria-label="Módulos del panel">
          <div class="system-side-brand">
            <span class="system-brand-mark"><i class="fa-solid ${rubro.icono}" aria-hidden="true"></i></span>
            <div><strong>${esc(rubro.nombre)}</strong><small>Panel de gestión · Demo</small></div>
          </div>
          <p class="system-nav-label">Módulos</p>
          <nav id="systemNav" aria-label="Módulos del sistema">
            ${tpl.modulos.map(([id, label, icon], index) => `<button type="button" data-view="${id}" class="${index === 0 ? 'is-active' : ''}"${index === 0 ? ' aria-current="page"' : ''}>
              <i class="fa-solid ${icon}" aria-hidden="true"></i><span>${esc(label)}</span>
            </button>`).join('')}
          </nav>
          <div class="system-side-foot">
            <div class="system-side-note">
              <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
              <p>Demo con datos ficticios. No se conecta a SUNAT ni a una base de datos real.</p>
            </div>
            <a href="${baseLink(rubro, 'landing')}"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Ver landing</a>
          </div>
        </aside>
        <div class="system-main">
          <header class="system-topbar">
            <div>
              <p class="system-topbar-kicker">${esc(tpl.sistema)} · ${esc(rubro.rubro)}</p>
              <h1 id="systemTitle">Inicio</h1>
            </div>
            <div class="system-top-actions">
              <span class="system-chip"><i class="fa-solid fa-circle" aria-hidden="true"></i> Demo interactiva</span>
              <a href="${baseLink(rubro, 'landing')}" class="system-ghost-link"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> Ver landing</a>
            </div>
          </header>
          <div id="systemContent" class="system-content" tabindex="-1"></div>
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
    const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const gastosDemo = tpl.gastos.map(([name, amount], index) => ({
      id: 100 + index, tipo: 'egreso', concepto: name, monto: amount,
    }));
    const totalGastos = gastosDemo.reduce((sum, mov) => sum + mov.monto, 0);
    /* Si los gastos superan el ingreso base, se añade un fondo inicial para que la caja de ejemplo quede en positivo. */
    const fondoInicial = rubro.movimiento < totalGastos
      ? totalGastos - rubro.movimiento + Math.round(rubro.movimiento * 0.12)
      : 0;
    const state = {
      rows: estadoFilas(rubro, tpl),
      movimientos: [
        ...(fondoInicial ? [{ id: 2, tipo: 'ingreso', concepto: 'Fondo inicial de caja', monto: fondoInicial }] : []),
        { id: 1, tipo: 'ingreso', concepto: tpl.kpi[0], monto: rubro.movimiento },
        ...gastosDemo,
      ],
      search: '',
      view: 'inicio',
    };
    const ingresos = () => state.movimientos.filter((mov) => mov.tipo === 'ingreso').reduce((sum, mov) => sum + mov.monto, 0);
    const egresos = () => state.movimientos.filter((mov) => mov.tipo === 'egreso').reduce((sum, mov) => sum + mov.monto, 0);
    const pendientes = () => state.rows.filter((row) => !esEstadoOk(row.cells[3])).length;
    let seq = state.rows.length;
    let toastTimer;

    function aviso(text) {
      toast.textContent = text;
      toast.classList.add('is-visible');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2800);
    }

    function kpis() {
      const ventas = rubro.movimiento + state.rows.filter((row) => row.id > 4).reduce((sum, row) => sum + price(row.cells[2]), 0);
      const tickets = Math.max(1, state.rows.length + 14);
      return [
        [tpl.kpi[0], money(ventas), 'Acumulado de la demo'],
        [tpl.kpi[1], String(tickets), 'Operaciones registradas'],
        [tpl.kpi[2], money(ventas / tickets), 'Promedio por operación'],
        [tpl.kpi[3], String(pendientes()), pendientes() ? 'Registros por revisar' : 'Todo al día en la demo'],
      ];
    }

    function kpiCards() {
      const icons = ['fa-sack-dollar', 'fa-receipt', 'fa-chart-line', 'fa-hourglass-half'];
      return kpis().map(([label, value, note], index) => `<article class="kpi-card${index === 3 && pendientes() > 0 ? ' is-alert' : ''}">
        <div class="kpi-top">
          <span class="kpi-icon"><i class="fa-solid ${icons[index]}" aria-hidden="true"></i></span>
          <span class="kpi-label">${esc(label)}</span>
        </div>
        <strong>${esc(value)}</strong>
        <small>${esc(note)}</small>
      </article>`).join('');
    }

    function monthlyValues() {
      const base = rubro.movimiento;
      return MESES.map((_, index) => Math.round(base * (0.72 + ((index * 7 + (index % 3) * 5) % 9) * 0.055)));
    }

    function activityChart() {
      const values = monthlyValues();
      const max = Math.max(...values);
      const avg = Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
      return `<section class="system-panel chart-panel">
        <div class="system-panel-head">
          <div><h2>Actividad de los últimos meses</h2><p>Ingresos estimados · promedio ${money(avg)}</p></div>
          <span class="panel-chip">12 meses</span>
        </div>
        <div class="system-chart" role="img" aria-label="Gráfico de ingresos mensuales de la demo">
          <div class="chart-grid" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
          <div class="chart-bars">
            ${values.map((value, index) => {
              const height = Math.max(8, Math.round((value / max) * 100));
              return `<div class="chart-col" title="${MESES[index]}: ${money(value)}"><span class="chart-bar" style="height:${height}%"></span><small>${MESES[index]}</small></div>`;
            }).join('')}
          </div>
        </div>
      </section>`;
    }

    function table() {
      const rows = state.rows.filter((row) => !state.search
        || row.cells.join(' ').toLowerCase().includes(state.search.toLowerCase()));
      return `<div class="system-table-wrap">
        <table class="system-table">
          <thead><tr>${tpl.columnas.map((col) => `<th scope="col">${esc(col)}</th>`).join('')}<th scope="col"><span class="sr-only">Acciones</span></th></tr></thead>
          <tbody>
            ${rows.length ? rows.map((row) => `<tr>
              ${row.cells.map((cell, index) => `<td>${index === 3 ? `<span class="state-pill ${esEstadoOk(cell) ? 'is-ok' : 'is-pending'}">${esc(cell)}</span>` : esc(cell)}</td>`).join('')}
              <td class="row-actions">
                <button type="button" data-toggle="${row.id}" title="Cambiar estado" aria-label="Cambiar estado de ${esc(row.cells[0])}"><i class="fa-solid fa-rotate" aria-hidden="true"></i></button>
                <button type="button" data-delete="${row.id}" title="Eliminar registro" aria-label="Eliminar registro de ${esc(row.cells[0])}"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button>
              </td>
            </tr>`).join('') : `<tr><td colspan="${tpl.columnas.length + 1}" class="system-empty"><i class="fa-solid fa-inbox" aria-hidden="true"></i><span>No hay registros que coincidan con la búsqueda.</span></td></tr>`}
          </tbody>
        </table>
      </div>`;
    }

    function form() {
      return `<form id="recordForm" class="system-form" autocomplete="off">
        ${tpl.campos.map(([name, label, type]) => `<label>${esc(label)}
          <input name="${name}" type="${type}" ${type === 'number' ? 'min="0" step="0.01" inputmode="decimal"' : ''} required placeholder="${esc(label)}" maxlength="${type === 'number' ? '12' : '80'}">
        </label>`).join('')}
        <button type="submit" class="system-primary"><i class="fa-solid fa-plus" aria-hidden="true"></i> Agregar</button>
      </form>`;
    }

    function viewInicio() {
      return `<div class="kpi-grid">${kpiCards()}</div>
        <div class="system-two-col">
          ${activityChart()}
          <section class="system-panel">
            <div class="system-panel-head">
              <div><h2>Últimos registros</h2><p>Movimientos recientes de la demo</p></div>
              <button type="button" class="system-link" data-go="registros">Ver todos <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button>
            </div>
            ${table()}
          </section>
        </div>
        <section class="system-panel system-help">
          <span class="system-help-icon"><i class="fa-solid fa-circle-play" aria-hidden="true"></i></span>
          <div>
            <h2>¿Cómo funciona esta demo?</h2>
            <p>Este panel simula la operación de ${esc(rubro.rubro.toLowerCase())}. Puedes agregar registros, cambiar su estado y revisar la caja; todo vive solo en esta sesión del navegador.</p>
          </div>
          <button type="button" class="system-primary" data-go="registros"><i class="fa-solid fa-plus" aria-hidden="true"></i> Probar registros</button>
        </section>`;
    }

    function viewRegistros() {
      return `<section class="system-panel">
        <div class="system-panel-head system-panel-head-wrap">
          <div><h2>Registros de ${esc(tpl.modulos[1][1].toLowerCase())}</h2><p>${state.rows.length} registros en esta demo · los cambios se guardan solo en esta sesión</p></div>
          <label class="system-search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
            <input id="recordSearch" type="search" placeholder="Buscar registro…" value="${esc(state.search)}" aria-label="Buscar registros">
          </label>
        </div>
        <div class="system-form-card">
          <div class="system-form-title"><h3>Agregar registro</h3><p>Completa los campos para simular una nueva operación.</p></div>
          ${form()}
        </div>
        ${table()}
      </section>`;
    }

    function viewCaja() {
      const income = ingresos();
      const expense = egresos();
      return `<div class="kpi-grid kpi-grid-3">
          <article class="kpi-card">
            <div class="kpi-top"><span class="kpi-icon is-income"><i class="fa-solid fa-arrow-down" aria-hidden="true"></i></span><span class="kpi-label">Ingresos</span></div>
            <strong>${money(income)}</strong><small>Entradas registradas</small>
          </article>
          <article class="kpi-card">
            <div class="kpi-top"><span class="kpi-icon is-expense"><i class="fa-solid fa-arrow-up" aria-hidden="true"></i></span><span class="kpi-label">Egresos</span></div>
            <strong>${money(expense)}</strong><small>Salidas registradas</small>
          </article>
          <article class="kpi-card is-accent">
            <div class="kpi-top"><span class="kpi-icon"><i class="fa-solid fa-scale-balanced" aria-hidden="true"></i></span><span class="kpi-label">Saldo de la sesión</span></div>
            <strong>${money(income - expense)}</strong><small>Ingresos menos egresos</small>
          </article>
        </div>
        <div class="system-two-col">
          <section class="system-panel">
            <div class="system-panel-head"><div><h2>Movimientos</h2><p>${state.movimientos.length} operaciones registradas</p></div><span class="panel-chip">Sesión demo</span></div>
            <ul class="movement-list">
              ${state.movimientos.map((mov) => `<li>
                <span class="movement-icon ${mov.tipo}"><i class="fa-solid ${mov.tipo === 'ingreso' ? 'fa-arrow-down' : 'fa-arrow-up'}" aria-hidden="true"></i></span>
                <span><strong>${esc(mov.concepto)}</strong><small>${mov.tipo === 'ingreso' ? 'Ingreso' : 'Egreso'}</small></span>
                <b class="${mov.tipo}">${mov.tipo === 'ingreso' ? '+' : '−'} ${money(mov.monto)}</b>
              </li>`).join('')}
            </ul>
          </section>
          <section class="system-panel">
            <div class="system-panel-head"><div><h2>Registrar movimiento</h2><p>Agrega un ingreso o egreso a la caja de ejemplo.</p></div></div>
            <form id="cashForm" class="system-form system-form-col" autocomplete="off">
              <label>Concepto<input name="concepto" type="text" required maxlength="80" placeholder="Ej.: Pago de servicio"></label>
              <label>Monto (S/)<input name="monto" type="number" min="0.01" step="0.01" inputmode="decimal" required placeholder="0.00"></label>
              <label>Tipo
                <select name="tipo"><option value="ingreso">Ingreso</option><option value="egreso">Egreso</option></select>
              </label>
              <button type="submit" class="system-primary"><i class="fa-solid fa-plus" aria-hidden="true"></i> Registrar movimiento</button>
            </form>
          </section>
        </div>`;
    }

    function viewConfig() {
      return `<section class="system-panel">
        <div class="system-panel-head"><div><h2>Datos del negocio</h2><p>Información de ejemplo del negocio y su panel</p></div><span class="panel-chip">Solo demo</span></div>
        <dl class="business-data">
          <div><dt>Nombre</dt><dd>${esc(rubro.nombre)}</dd></div>
          <div><dt>Rubro</dt><dd>${esc(rubro.rubro)}</dd></div>
          <div><dt>Sistema</dt><dd>${esc(tpl.sistema)}</dd></div>
          <div><dt>Dirección</dt><dd>${esc(rubro.direccion)}</dd></div>
          <div><dt>Horario</dt><dd>${esc(rubro.horario)}</dd></div>
          <div><dt>Teléfono</dt><dd>${esc(rubro.telefono)}</dd></div>
          <div><dt>Moneda</dt><dd>Soles (PEN)</dd></div>
          <div><dt>Módulos</dt><dd>${tpl.modulos.map(([, label]) => esc(label)).join(' · ')}</dd></div>
        </dl>
        <p class="system-note"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> Los datos son ficticios y esta demo no se conecta a SUNAT, una base de datos ni un sistema de facturación. En un proyecto real, aquí se configurarían series, usuarios y permisos.</p>
        <a class="system-primary system-primary-link" href="${baseLink(rubro, 'landing')}"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> Ver la landing del negocio</a>
      </section>`;
    }

    function render() {
      nav.querySelectorAll('[data-view]').forEach((button) => {
        const active = button.dataset.view === state.view;
        button.classList.toggle('is-active', active);
        if (active) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
      });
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
          const monto = Number(data.get('monto'));
          const cells = [
            String(data.get('cliente') || '').trim(),
            String(data.get('detalle') || '').trim(),
            money(monto),
            'Pendiente',
          ];
          if (!cells[0] || !cells[1] || !(monto > 0)) {
            aviso('Completa los campos con un monto mayor a cero.');
            return;
          }
          state.rows.unshift({ id: ++seq, cells });
          state.search = '';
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
          const monto = Number(data.get('monto'));
          const concepto = String(data.get('concepto') || '').trim();
          if (!concepto || !(monto > 0)) {
            aviso('Ingresa un concepto y un monto mayor a cero.');
            return;
          }
          state.movimientos.unshift({
            id: ++seq,
            tipo: String(data.get('tipo')),
            concepto,
            monto,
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
          row.cells[3] = siguienteEstado(row.cells[3], tpl);
          aviso(`Estado actualizado: ${row.cells[3]}.`);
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
