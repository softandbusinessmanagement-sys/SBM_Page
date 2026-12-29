/* SBM TECH · Centro de ventas interno (localStorage, sin dependencias) */
(function () {
  'use strict';

  const STORE = 'sbm-ventas-v1';
  const ESTADOS = ['Nuevo', 'Contactado', 'Interesado', 'Propuesta enviada', 'Cerrado', 'Perdido'];

  const OFERTAS = {
    maps: { nombre: 'Google Maps', precio: 80, categoria: 'web', items: ['Ficha de Google Maps completa', 'Fotos, horarios y servicios', 'Enlace directo a WhatsApp y cómo llegar'], nota: 'Ideal como primer paso si el negocio aún no responde mensajes.' },
    imagen: { nombre: 'Anuncio en imagen', precio: 80, categoria: 'anuncios', items: ['1 diseño para publicación e historia', 'Texto y oferta redactados', 'Enlace de WhatsApp listo para usar'] },
    video: { nombre: 'Anuncio en video', precio: 150, categoria: 'anuncios', items: ['1 video vertical de 15 a 20 segundos', 'Voz y subtítulos', 'Adaptado para reels e historias'] },
    audio: { nombre: 'Anuncio de audio', precio: 100, categoria: 'anuncios', items: ['Guion de 20 a 30 segundos', 'Grabación con voz'] },
    imprimir: { nombre: 'Diseño para imprimir', precio: 80, categoria: 'anuncios', items: ['Volante, afiche o banner', 'Archivo listo para imprenta'] },
    arranque: { nombre: 'Paquete Arranque de anuncios', precio: 350, categoria: 'anuncios', items: ['2 imágenes para publicación e historia', '1 video vertical de 15 a 20 segundos con voz y subtítulos', '1 campaña configurada en la cuenta del cliente', 'Seguimiento por 10 días', 'Informe con alcance, conversaciones y costo por conversación'], nota: 'No incluye el presupuesto de publicidad de Facebook e Instagram, que el cliente paga directo a Meta. Se sugiere S/ 20 al día por 10 días (S/ 200 + IGV).' },
    basico: { nombre: 'Plan Mensual Básico de anuncios', precio: 490, categoria: 'anuncios', items: ['3 imágenes y 1 video vertical', '1 campaña con revisión semanal', 'Informe mensual con conversaciones y costo por conversación'], nota: 'No incluye el presupuesto de publicidad, que se paga directo a Meta. Pago mensual por adelantado.' },
    completo: { nombre: 'Plan Mensual Completo de anuncios', precio: 790, categoria: 'anuncios', items: ['5 imágenes y 3 videos', '2 campañas activas', 'Revisión dos veces por semana', 'Informe mensual con recomendaciones'], nota: 'No incluye el presupuesto de publicidad, que se paga directo a Meta. Pago mensual por adelantado.' },
    web: { nombre: 'Página web', precio: 800, categoria: 'web', items: ['1 página para celular y computadora', 'Botón de WhatsApp, mapa y formulario', 'Dominio y hosting del primer año', 'Publicación en 5 a 7 días hábiles'] },
    webqr: { nombre: 'Web con carta y QR', precio: 950, categoria: 'web', items: ['Carta digital con platos y precios', 'Código QR para las mesas', 'Reservas directo a WhatsApp', 'Dominio y hosting del primer año'] },
    catalogo: { nombre: 'Catálogo con pedidos', precio: 1700, categoria: 'web', items: ['Hasta 50 productos con carrito', 'Pedido ordenado directo a WhatsApp', 'Capacitación incluida', 'Dominio y hosting del primer año'] },
    sistema: { nombre: 'Sistema de ventas e inventario', precio: 2800, categoria: 'sistema', items: ['Productos, entradas, salidas y stock bajo', 'Ventas y caja diaria', 'Usuarios, permisos y capacitación', 'Implementación y acompañamiento inicial'] }
  };

  const SEED = [
    { id: 'p-tuki', negocio: 'Tuki Llajta Lodge', rubro: 'Lodge / cabañas', zona: 'San Jerónimo de Tunán', telefono: '51926686455', email: '', web: 'https://www.tukillajta.com/', oferta: 'basico', estado: 'Nuevo', siguiente: 'Enviar mensaje con idea de video + campaña Meta', notas: 'Cabañas con restaurante y vista al valle. Tiene reserva directa en su web. Oportunidad: video vertical para temporada y campaña de conversaciones.', fuente: 'Web pública del negocio' },
    { id: 'p-camelias', negocio: 'Salón Las Camelias', rubro: 'Salón de eventos', zona: 'Huancayo', telefono: '51904672875', email: '', web: 'https://salonlascamelias.com/', oferta: 'completo', estado: 'Nuevo', siguiente: 'Proponer paquete de temporada de bodas y quinceañeros', notas: 'Salón de recepciones premium. Oportunidad: videos de montaje y 2 campañas para fechas disponibles.', fuente: 'Web pública del negocio' },
    { id: 'p-andesmar', negocio: 'Hotel Andesmar & Convention Center', rubro: 'Hotel / hospedaje', zona: 'Chupaca', telefono: '51973630777', email: '', web: 'https://www.andesmarhotel.com/', oferta: 'completo', estado: 'Nuevo', siguiente: 'Ofrecer campaña de habitaciones + eventos', notas: 'Hotel con piscina, restaurante y centro de convenciones. Oportunidad: paquetes de fin de semana y eventos corporativos.', fuente: 'Web pública del negocio' },
    { id: 'p-llamita', negocio: 'Llamita Hoteles', rubro: 'Hotel / hospedaje', zona: 'Huancayo', telefono: '51916389171', email: '', web: 'https://www.llamitahoteles.com/', oferta: 'basico', estado: 'Nuevo', siguiente: 'Proponer video de habitaciones y campaña de reservas directas', notas: 'Cadena con página de reservas. Oportunidad: anuncios para habitaciones y escapadas.', fuente: 'Web pública del negocio' },
    { id: 'p-qalida', negocio: 'Qálida Hotel', rubro: 'Hotel / hospedaje', zona: 'San Carlos, Huancayo', telefono: '51920057050', email: 'reservas@qalidahotel.com', web: 'https://qalidahotel.com/contactanos', oferta: 'arranque', estado: 'Nuevo', siguiente: 'Escribir por WhatsApp y presentar Arranque', notas: 'Hotel boutique. Oportunidad: imágenes de habitaciones y campaña de fin de semana.', fuente: 'Web pública del negocio' },
    { id: 'p-orlak', negocio: 'Hostal Orlak', rubro: 'Hotel / hospedaje', zona: 'Huancayo centro', telefono: '51992279677', email: '', web: 'https://hostalorlak.com/', oferta: 'arranque', estado: 'Nuevo', siguiente: 'Consultar si hacen publicidad en Facebook', notas: 'Hostal céntrico con desayunos, traslados, tours y salón de eventos. Oportunidad: paquete de anuncios y fotos.', fuente: 'Web pública del negocio' },
    { id: 'p-unu', negocio: 'Hotel Unu', rubro: 'Hotel / hospedaje', zona: 'Huancayo', telefono: '51922060504', email: 'reservas@unuhotel.com', web: 'https://www.unuhotel.com/', oferta: 'basico', estado: 'Nuevo', siguiente: 'Ofrecer campaña de reservas y video corto', notas: 'Hotel con enfoque en viajeros de negocios. Oportunidad: campaña de habitaciones y desayuno.', fuente: 'Web pública del negocio' },
    { id: 'p-huayta', negocio: 'Huaytapallana Hotel Suite', rubro: 'Hotel / hospedaje', zona: 'Calle Real 851, Huancayo', telefono: '', email: '', web: 'https://huaytapallanahotelsuite.com.pe/', oferta: 'arranque', estado: 'Nuevo', siguiente: 'Buscar WhatsApp en su web y contactar', notas: 'Hotel céntrico. Oportunidad: imágenes y campaña para reservas directas.', fuente: 'Web pública del negocio' },
    { id: 'p-valledorado', negocio: 'Hotel Valle Dorado', rubro: 'Hotel / hospedaje', zona: 'Calle Las Rosas 116, Huancayo', telefono: '51969900649', email: 'hotelvalledorado20@gmail.com', web: 'https://hotelvalledorado.pe/', oferta: 'arranque', estado: 'Nuevo', siguiente: 'Enviar mensaje inicial por WhatsApp', notas: 'Hotel con cochera y reservas. Oportunidad: anuncios con oferta de habitación familiar.', fuente: 'Web pública del negocio' },
    { id: 'p-jb', negocio: 'Hotel JB Huancayo', rubro: 'Hotel / hospedaje', zona: 'Av. Huancavelica 219, Huancayo', telefono: '51945621237', email: '', web: 'https://hoteljbhuancayo.com/', oferta: 'arranque', estado: 'Nuevo', siguiente: 'Enviar mensaje inicial y ofrecer Arranque', notas: 'Hotel céntrico, recepción 24 h. Oportunidad: video vertical y campaña de conversaciones.', fuente: 'Web pública del negocio' },
    { id: 'p-galio', negocio: 'Galio Hotel', rubro: 'Hotel / hospedaje', zona: 'Calle Real 1106, Huancayo', telefono: '064212891', email: 'reservas@galiohotel.com', web: 'https://galiohotel.com/', oferta: 'basico', estado: 'Nuevo', siguiente: 'Llamar y pedir correo de gerencia', notas: 'Hotel céntrico con reservas por correo. Oportunidad: campaña de habitaciones y promociones.', fuente: 'Web pública del negocio' },
    { id: 'p-marro', negocio: 'Hacienda Marro', rubro: 'Restaurante / cafetería', zona: 'Huancayo', telefono: '', email: '', web: 'https://haciendamarro.com/', oferta: 'arranque', estado: 'Nuevo', siguiente: 'Ubicar WhatsApp en su web y escribir', notas: 'Restaurante campestre a 20 min del centro. Oportunidad: video de platos y campaña de fin de semana.', fuente: 'Web pública del negocio' },
    { id: 'p-tioloco', negocio: 'La Casa del Tío Loco', rubro: 'Salón de eventos', zona: 'Huancayo', telefono: '51903409476', email: '', web: 'https://www.lacasadeltioloco.com/', oferta: 'basico', estado: 'Nuevo', siguiente: 'Proponer video del espacio y campaña de fechas', notas: 'Espacio para bodas, XV años, cumpleaños y eventos corporativos. Oportunidad: anuncios con fechas disponibles.', fuente: 'Web pública del negocio' },
    { id: 'p-retamas', negocio: 'Salón Las Retamas', rubro: 'Salón de eventos', zona: 'Huancayo', telefono: '51910000060', email: '', web: 'https://salonlasretamas.com/', oferta: 'arranque', estado: 'Nuevo', siguiente: 'Enviar mensaje inicial por WhatsApp', notas: 'Salón multiusos céntrico para 50 personas. Oportunidad: imagen y campaña para reuniones y capacitaciones.', fuente: 'Web pública del negocio' },
    { id: 'p-chili', negocio: 'El Chili Negro', rubro: 'Restaurante / cafetería', zona: 'Huancayo', telefono: '51917896311', email: '', web: 'https://elchilinegro.com/', oferta: 'basico', estado: 'Nuevo', siguiente: 'Ofrecer video de platos y campaña de eventos', notas: 'Restaurante mexicano con música en vivo y eventos. Oportunidad: videos cortos y campaña de fin de semana.', fuente: 'Web pública del negocio' },
    { id: 'p-azotea', negocio: 'Azotea 18', rubro: 'Restaurante / cafetería', zona: 'Huancayo', telefono: '51908802462', email: '', web: 'https://azotea18.com/', oferta: 'completo', estado: 'Nuevo', siguiente: 'Proponer campaña para eventos corporativos y rooftop', notas: 'Rooftop y espacio para eventos. Oportunidad: 3 videos, 2 campañas y paquete para empresas.', fuente: 'Web pública del negocio' }
  ];

  const SCRIPTS = [
    { id: 's1', titulo: 'Primer contacto (no llevar precio)', texto: 'Buenos días, ¿me comunico con [negocio]? Soy Joseph, gerente de SBM TECH, de Huancayo. Hacemos anuncios para que más personas les escriban por WhatsApp. ¿Hoy hacen publicidad en Facebook o les llegan clientes por recomendación?' },
    { id: 's2', titulo: 'Seguimiento a las 48 horas', texto: 'Hola, [nombre]. Le escribo de nuevo de SBM TECH. ¿Pudo ver mi mensaje? Le puedo preparar una idea sencilla para [negocio] sin compromiso: una imagen o un video corto y le digo cuánto costaría. ¿Le parece si se la muestro?' },
    { id: 's3', titulo: 'Cuando pregunta el precio', texto: 'El paquete para empezar cuesta S/ 350 con IGV: dos imágenes, un video, la campaña configurada y un informe. Aparte, usted decide cuánto invertir en Facebook y lo paga directo con su tarjeta; para probar sugiero S/ 20 al día por 10 días, más IGV. ¿Qué producto le gustaría anunciar primero?' },
    { id: 's4', titulo: 'Cuando pregunta si garantizas ventas', texto: 'No puedo garantizarle un número de ventas, porque también depende del precio y de la atención. Lo que sí le muestro es cuántas personas le escribieron y cuánto costó cada una, para que decida si continúa.' },
    { id: 's5', titulo: 'Si ya hizo publicidad y no funcionó', texto: 'Lo entiendo. ¿Recuerda qué anunció y a dónde llegaban las personas? Con eso le digo qué cambiaría antes de que vuelva a invertir.' },
    { id: 's6', titulo: 'Cierre del Arranque', texto: 'Perfecto, [nombre]. Para empezar necesitamos: su logo, 5 a 10 fotos propias y las respuestas de estas preguntas. El pago es 50 % al inicio y 50 % antes de publicar. Le envío la propuesta por escrito y coordinamos la fecha de entrega. ¿Le parece hoy?' },
    { id: 's7', titulo: 'Oferta de lanzamiento (3 primeros)', texto: 'Estamos lanzando el servicio de anuncios y los 3 primeros clientes pagan S/ 250 por el paquete Arranque, en lugar de S/ 350, a cambio de que nos permitan mostrar sus resultados reales. Incluye dos imágenes, un video, la campaña configurada y el informe. ¿Le interesa que le reserve uno de los cupos?' },
    { id: 's8', titulo: 'Pedir referidos a un cliente', texto: 'Gracias por confiar en SBM TECH, [nombre]. ¿Conoce a otro negocio al que le vendría bien recibir más mensajes por WhatsApp? Si me recomienda, le doy un descuento en su siguiente pieza o mes.' }
,
    { id: 's9', titulo: 'Enviar enlace de pago', texto: 'Perfecto, [nombre]. Puede realizar el pago por Yape o BCP desde este enlace seguro de SBM TECH: https://www.sbmtech.pe/pago.html?concepto=[servicio]&monto=[monto]\nCuando lo hagas, envíame el comprobante por aquí y empezamos. Si prefieres link de pago con tarjeta, también te lo gestiono.' }
  ];

  const PLAN = [
    ['Día 1', 'Revisar precios y elegir la oferta estrella (Arranque S/ 350).'],
    ['Día 2', 'Preparar 3 piezas de muestra (restaurante, hotel y tienda) y revisar que estén marcadas como ejemplo.'],
    ['Día 3', 'Actualizar WhatsApp Business, catálogo y foto de perfil de SBM TECH.'],
    ['Día 4', 'Publicar el servicio en Facebook e Instagram con enlace a /anuncios.html.'],
    ['Día 5', 'Enviar 5 mensajes personalizados a hoteles y lodges (usar guion 1).'],
    ['Día 6', 'Enviar 5 mensajes a salones de eventos y restaurantes.'],
    ['Día 7', 'Hacer seguimiento a los 10 contactados; enviar propuesta a quien responda.'],
    ['Día 8', 'Cerrar el primer Arranque y cobrar el 50 % inicial.'],
    ['Día 9', 'Definir la idea del primer cliente: una oferta, un público y una acción.'],
    ['Día 10', 'Entregar el primer diseño y pedir aprobación por escrito.'],
    ['Día 11', 'Publicar la campaña y revisar el primer día de resultados.'],
    ['Día 12', 'Enviar 5 mensajes nuevos y pedir 2 referidos al primer cliente.'],
    ['Día 13', 'Presentar el informe al cliente y ofrecer el paso a plan mensual.'],
    ['Día 14', 'Revisar cuántos mensajes, respuestas y cierres hubo y ajustar el plan.']
  ];

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => 'S/ ' + Number(n || 0).toLocaleString('es-PE');
  const digits = (p) => String(p || '').replace(/\D/g, '');
  const today = () => new Date().toISOString().slice(0, 10);
  const safeUrl = (u) => { const t = String(u || '').trim(); if (!t) return ''; return /^https?:\/\//i.test(t) ? t : (t.includes('.') && !/^javascript:/i.test(t) ? 'https://' + t : ''); };

  function load() {
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) {
        const data = JSON.parse(raw);
        return { prospects: Array.isArray(data.prospects) ? data.prospects : SEED.map((p) => ({ ...p })), checklist: data.checklist || {} };
      }
    } catch (err) { /* sin almacenamiento */ }
    return { prospects: SEED.map((p) => ({ ...p })), checklist: {} };
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (err) { /* modo privado */ }
  }

  let state = load();
  let editingId = null;
  let currentProposal = null;

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('is-show'), 2400);
  }

  function offerOptions(selected) {
    return Object.keys(OFERTAS).map((key) => '<option value="' + key + '"' + (key === selected ? ' selected' : '') + '>' + esc(OFERTAS[key].nombre + ' · ' + money(OFERTAS[key].precio)) + '</option>').join('');
  }

  function waLink(phone, text) {
    let n = digits(phone);
    if (n.length === 9 && n.startsWith('9')) n = '51' + n;
    return 'https://wa.me/' + (n ? n : '') + '?text=' + encodeURIComponent(text);
  }

  function firstMessage(p) {
    return 'Buenos días, ¿me comunico con ' + p.negocio + '? Soy Joseph, gerente de SBM TECH, de Huancayo. Hacemos anuncios para que más personas les escriban por WhatsApp. ¿Hoy hacen publicidad en Facebook o les llegan clientes por recomendación?';
  }

  function renderKpis() {
    const list = state.prospects;
    const contactados = list.filter((p) => ['Contactado', 'Interesado', 'Propuesta enviada'].includes(p.estado)).length;
    const propuestas = list.filter((p) => p.estado === 'Propuesta enviada').length;
    const cerrados = list.filter((p) => p.estado === 'Cerrado');
    const ingresoCerrado = cerrados.reduce((a, p) => a + Number((OFERTAS[p.oferta] || {}).precio || 0), 0);
    const potencial = list.filter((p) => !['Cerrado', 'Perdido'].includes(p.estado)).reduce((a, p) => a + Number((OFERTAS[p.oferta] || {}).precio || 0), 0);
    $('kpiTotal').textContent = list.length;
    $('kpiContactados').textContent = contactados;
    $('kpiPropuestas').textContent = propuestas;
    $('kpiCerrados').textContent = cerrados.length;
    $('kpiMonto').textContent = money(ingresoCerrado) + ' + ' + money(potencial);
    $('tabCount').textContent = list.length;
  }

  function renderProspects() {
    const q = ($('searchProspects').value || '').trim().toLowerCase();
    const rows = state.prospects.filter((p) => !q || [p.negocio, p.rubro, p.zona, p.notas, p.email].some((v) => String(v || '').toLowerCase().includes(q)));
    const tbody = $('prospectRows');
    tbody.innerHTML = rows.map((p) => {
      const tel = digits(p.telefono);
      const wa = tel ? '<a class="v-btn sm wa" href="' + esc(waLink(p.telefono, firstMessage(p))) + '" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> WhatsApp</a>' : '<span class="v-btn sm" title="Sin teléfono verificado">Sin número</span>';
      return '<tr data-id="' + esc(p.id) + '">' +
        '<td><div class="v-biz"><strong>' + esc(p.negocio) + '</strong><small>' + esc(p.rubro) + (p.zona ? ' · ' + esc(p.zona) : '') + '</small>' + (p.web ? '<a href="' + esc(safeUrl(p.web)) + '" target="_blank" rel="noopener noreferrer">' + esc(p.web.replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</a>' : '') + '</div></td>' +
        '<td><div class="v-contact">' + (p.telefono ? '<a href="tel:' + esc(p.telefono) + '">' + esc(p.telefono) + '</a>' : '<span>Sin teléfono</span>') + (p.email ? '<a href="mailto:' + esc(p.email) + '">' + esc(p.email) + '</a>' : '') + '<small>' + esc(p.fuente || '') + '</small></div></td>' +
        '<td><select class="v-input" data-action="offer" data-id="' + esc(p.id) + '" aria-label="Oferta sugerida para ' + esc(p.negocio) + '">' + offerOptions(p.oferta) + '</select></td>' +
        '<td><select class="v-input" data-action="status" data-id="' + esc(p.id) + '" aria-label="Estado de ' + esc(p.negocio) + '">' + ESTADOS.map((e) => '<option' + (e === p.estado ? ' selected' : '') + '>' + e + '</option>').join('') + '</select></td>' +
        '<td><div style="min-width:150px">' + esc(p.siguiente || '—') + (p.notas ? '<details style="margin-top:4px"><summary style="cursor:pointer;color:var(--muted);font-size:11px">Notas</summary><p style="margin:4px 0 0;color:var(--muted);font-size:11.5px">' + esc(p.notas) + '</p></details>' : '') + '</div></td>' +
        '<td><div class="v-row-actions">' + wa + '<button class="v-btn sm" type="button" data-action="edit" data-id="' + esc(p.id) + '">Editar</button><button class="v-btn sm danger" type="button" data-action="del" data-id="' + esc(p.id) + '">Borrar</button></div></td>' +
        '</tr>';
    }).join('');
    $('emptyProspects').hidden = rows.length > 0;
    renderKpis();
    renderProspectSelect();
  }

  function renderProspectSelect() {
    const sel = $('propProspecto');
    const current = sel.value;
    sel.innerHTML = '<option value="">— Escribir negocio nuevo —</option>' + state.prospects.map((p) => '<option value="' + esc(p.id) + '">' + esc(p.negocio) + '</option>').join('');
    if (state.prospects.some((p) => p.id === current)) sel.value = current;
  }

  function showForm(p) {
    editingId = p ? p.id : null;
    $('formTitle').textContent = p ? 'Editar prospecto' : 'Nuevo prospecto';
    $('editId').value = p ? p.id : '';
    $('fNegocio').value = p ? p.negocio : '';
    $('fRubro').value = p ? p.rubro : 'Hotel / hospedaje';
    $('fZona').value = p ? p.zona || '' : '';
    $('fTelefono').value = p ? p.telefono || '' : '';
    $('fEmail').value = p ? p.email || '' : '';
    $('fWeb').value = p ? p.web || '' : '';
    $('fOferta').value = p ? p.oferta : 'arranque';
    $('fEstado').value = p ? p.estado : 'Nuevo';
    $('fSiguiente').value = p ? p.siguiente || '' : '';
    $('fNotas').value = p ? p.notas || '' : '';
    const form = $('prospectForm');
    form.hidden = false;
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function hideForm() { $('prospectForm').hidden = true; editingId = null; }

  function findProspect(id) { return state.prospects.find((p) => p.id === id); }

  function renderScripts() {
    $('scriptsList').innerHTML = SCRIPTS.map((s) => '<article class="v-script"><header><h3>' + esc(s.titulo) + '</h3><button class="v-btn sm" type="button" data-copy="' + esc(s.id) + '"><i class="fa-regular fa-copy" aria-hidden="true"></i> Copiar</button></header><pre>' + esc(s.texto) + '</pre></article>').join('');
  }

  function renderPlan() {
    $('planList').innerHTML = PLAN.map((item, i) => '<label class="v-plan-day"><input type="checkbox" data-plan="' + i + '"' + (state.checklist[i] ? ' checked' : '') + '><span><strong>' + esc(item[0]) + '</strong><span>' + esc(item[1]) + '</span></span></label>').join('');
    const done = Object.keys(state.checklist).filter((k) => state.checklist[k]).length;
    $('planProgress').style.width = (PLAN.length ? Math.round(done / PLAN.length * 100) : 0) + '%';
    $('planProgressText').textContent = done + ' de ' + PLAN.length + ' tareas completadas';
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => toast(okMsg || 'Copiado al portapapeles')).catch(() => fallbackCopy(text, okMsg));
    } else fallbackCopy(text, okMsg);
  }
  function fallbackCopy(text, okMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast(okMsg || 'Copiado al portapapeles'); } catch (err) { toast('No se pudo copiar. Selecciona el texto manualmente.'); }
    document.body.removeChild(ta);
  }

  function proposalText(p) {
    const d = p;
    const saludo = d.contacto ? 'Hola ' + d.contacto : 'Hola, equipo de ' + d.negocio;
    const items = d.oferta.items.map((x) => '• ' + x).join('\n');
    return saludo + ', soy Joseph de SBM TECH. Te comparto la propuesta de ' + d.oferta.nombre + ':\n' + items + '\n\nInversión: ' + money(d.precio) + ' con IGV.' + (d.oferta.nota ? '\n' + d.oferta.nota : '') + '\nVálida hasta el ' + d.validaHasta + '. ¿La revisamos y coordinamos una llamada?' + (d.nota ? '\nNota: ' + d.nota : '');
  }

  function buildProposalDoc(d) {
    const cat = d.oferta.categoria;
    const pago = cat === 'web' || cat === 'sistema'
      ? 'Forma de pago: 50 % al empezar, 30 % al ver el avance y 20 % al entregar. Plazos sujetos a entrega del material y aprobación del cliente.'
      : 'Forma de pago: 50 % al inicio y 50 % antes de publicar o entregar. Los planes mensuales se pagan por adelantado y se pueden cancelar avisando 7 días antes del siguiente pago.';
    const aclaracion = cat === 'anuncios'
      ? 'El presupuesto de publicidad de Facebook e Instagram no está incluido: el cliente lo paga directo a Meta con su propia tarjeta. No se garantiza un número de ventas; sí el trabajo acordado y el informe de conversaciones y costo por conversación. Si Meta rechaza un anuncio por diseño o texto, se corrige sin costo.'
      : 'Precios en soles con IGV incluido. Dominio y hosting del primer año incluidos donde se indica. Los plazos comienzan cuando llegan el pago y el material completo.';
    return '<div class="prop-doc">' +
      '<div class="prop-doc-head"><div class="prop-brand"><img src="../assets/images/logos/sbmtech-logo.png" alt=""><div><strong>SBM TECH</strong><small>Marketing y tecnología · Huancayo</small></div></div>' +
      '<div class="prop-meta">Propuesta del ' + esc(d.fecha) + '<br>Válida hasta el ' + esc(d.validaHasta) + '<br>WhatsApp: 973 012 326</div></div>' +
      '<h1>Propuesta de ' + esc(d.oferta.nombre) + '</h1>' +
      '<p class="prop-client">Para <strong>' + esc(d.negocio) + '</strong>' + (d.contacto ? ' · Atn. ' + esc(d.contacto) : '') + '</p>' +
      '<h2>Qué incluye</h2><ul>' + d.oferta.items.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
      (d.nota ? '<h2>Observación</h2><p>' + esc(d.nota) + '</p>' : '') +
      '<h2>Inversión</h2><div class="prop-box"><p class="prop-price">' + money(d.precio) + '<small>Precio con IGV incluido' + (cat === 'anuncios' ? ' · No incluye presupuesto de publicidad de Meta' : '') + '</small></p></div>' +
      '<div class="prop-conditions"><strong>' + esc(pago) + '</strong><br>' + esc(aclaracion) + '<br>Esta propuesta es un resumen comercial; el contrato final se entrega por escrito antes de iniciar.</div>' +
      '<div class="prop-foot"><span>SBM TECH E.I.R.L. · RUC 20616631528</span><span>sbmtech.pe · Huancayo, Perú</span></div></div>';
  }

  function buildProposal() {
    const negocio = $('propNegocio').value.trim();
    if (!negocio) { toast('Escribe el nombre del negocio'); $('propNegocio').focus(); return; }
    const key = $('propOferta').value;
    const oferta = OFERTAS[key];
    const baseDate = $('propFecha').value || today();
    const days = Math.max(1, Math.min(30, Number($('propValidez').value) || 7));
    const dt = new Date(baseDate + 'T12:00:00');
    dt.setDate(dt.getDate() + days);
    const validaHasta = dt.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
    const custom = $('propPrecio').value === '' ? null : Number($('propPrecio').value);
    currentProposal = {
      negocio,
      contacto: $('propContacto').value.trim(),
      telefono: $('propTelefono').value.trim(),
      oferta,
      precio: custom != null && custom >= 0 ? custom : oferta.precio,
      fecha: new Date(baseDate + 'T12:00:00').toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' }),
      validaHasta,
      nota: $('propNota').value.trim()
    };
    const html = buildProposalDoc(currentProposal);
    $('proposalPreview').innerHTML = html;
    $('print-area').innerHTML = html;
    $('btnProposalWa').dataset.ready = '1';
    toast('Propuesta generada');
  }

  // ---- Eventos ----
  document.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-tab]');
    if (tab) {
      document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('is-active', b === tab));
      document.querySelectorAll('.v-panel').forEach((p) => { p.hidden = p.id !== 'panel-' + tab.dataset.tab; });
      return;
    }
    const copy = e.target.closest('[data-copy]');
    if (copy) {
      const s = SCRIPTS.find((x) => x.id === copy.dataset.copy);
      if (s) copyText(s.texto, 'Guion copiado');
      return;
    }
    const act = e.target.closest('[data-action]');
    if (!act) return;
    const p = findProspect(act.dataset.id);
    if (!p) return;
    if (act.dataset.action === 'edit') showForm(p);
    if (act.dataset.action === 'del') {
      if (confirm('¿Borrar a ' + p.negocio + ' de la lista?')) {
        state.prospects = state.prospects.filter((x) => x.id !== p.id);
        save(); renderProspects(); toast('Prospecto borrado');
      }
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.action === 'status') {
      const p = findProspect(el.dataset.id);
      if (p) { p.estado = el.value; save(); renderKpis(); }
    }
    if (el.dataset.action === 'offer') {
      const p = findProspect(el.dataset.id);
      if (p) { p.oferta = el.value; save(); renderKpis(); }
    }
    if (el.dataset.plan !== undefined) {
      state.checklist[el.dataset.plan] = el.checked;
      save(); renderPlan();
    }
  });

  $('searchProspects').addEventListener('input', renderProspects);
  $('btnNewProspect').addEventListener('click', () => showForm(null));
  $('btnCancelProspect').addEventListener('click', hideForm);

  $('prospectForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const negocio = $('fNegocio').value.trim();
    if (!negocio) return;
    const data = {
      negocio,
      rubro: $('fRubro').value,
      zona: $('fZona').value.trim(),
      telefono: $('fTelefono').value.trim(),
      email: $('fEmail').value.trim(),
      web: $('fWeb').value.trim(),
      oferta: $('fOferta').value,
      estado: $('fEstado').value,
      siguiente: $('fSiguiente').value.trim(),
      notas: $('fNotas').value.trim(),
      fuente: 'Registro manual'
    };
    if (editingId) {
      const p = findProspect(editingId);
      if (p) Object.assign(p, data);
    } else {
      state.prospects.unshift(Object.assign({ id: 'p-' + Date.now() }, data));
    }
    save(); renderProspects(); hideForm(); toast('Prospecto guardado');
  });

  $('btnExportCsv').addEventListener('click', () => {
    const head = ['negocio', 'rubro', 'zona', 'telefono', 'email', 'web', 'oferta', 'precio', 'estado', 'siguiente', 'notas', 'fuente'];
    const quote = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const lines = [head.join(',')].concat(state.prospects.map((p) => [p.negocio, p.rubro, p.zona, p.telefono, p.email, p.web, p.oferta, (OFERTAS[p.oferta] || {}).precio || '', p.estado, p.siguiente, p.notas, p.fuente].map(quote).join(',')));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'prospectos-sbmtech.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('CSV exportado');
  });

  $('btnResetData').addEventListener('click', () => {
    if (!confirm('¿Restaurar la lista inicial de prospectos? Se perderán tus cambios en la lista.')) return;
    state.prospects = SEED.map((p) => ({ ...p }));
    save(); renderProspects(); toast('Lista restaurada');
  });

  $('propProspecto').addEventListener('change', () => {
    const p = findProspect($('propProspecto').value);
    if (!p) return;
    $('propNegocio').value = p.negocio;
    $('propTelefono').value = p.telefono || '';
    $('propOferta').value = p.oferta || 'arranque';
    $('propPrecio').value = '';
  });
  $('btnBuildProposal').addEventListener('click', buildProposal);
  $('btnPrintProposal').addEventListener('click', () => {
    if (!currentProposal) buildProposal();
    if (currentProposal) window.print();
  });
  $('btnProposalWa').addEventListener('click', () => {
    if (!currentProposal) buildProposal();
    if (!currentProposal) return;
    const url = waLink(currentProposal.telefono, proposalText(currentProposal));
    window.open(url, '_blank', 'noopener,noreferrer');
  });
  $('btnCopyProposal').addEventListener('click', () => {
    if (!currentProposal) buildProposal();
    if (currentProposal) copyText(proposalText(currentProposal), 'Mensaje de propuesta copiado');
  });

  // ---- Init ----
  $('fOferta').innerHTML = offerOptions('arranque');
  $('propOferta').innerHTML = offerOptions('arranque');
  $('propFecha').value = today();
  $('fRubro').value = 'Hotel / hospedaje';
  renderScripts();
  renderPlan();
  renderProspects();
}());
