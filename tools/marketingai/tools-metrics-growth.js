/* SBM TECH · MARKETING AI · Medición y crecimiento */
(function () {
  'use strict';
  const M = window.SBM_MKT;
  const { F, register, trim, lines, num, pct, money, mdTable, csv, esc, kpi, stamp } = M;

  const CANALES = [['todas', 'Todos los canales'], ['meta', 'Facebook / Instagram'], ['google', 'Google Ads / Search'], ['tiktok', 'TikTok'], ['linkedin', 'LinkedIn'], ['organico', 'Orgánico / contenido'], ['email', 'Email'], ['presencial', 'Presencial / referidos']];

  function metricDiagnostics(metrics) {
    const items = [];
    const add = (tipo, hallazgo, accion) => items.push({ tipo, hallazgo, accion });
    if (metrics.clicks === 0 && metrics.impressions > 0) add('Alta', 'Impresiones sin clics', 'Revisa el gancho, la oferta y la segmentación; prueba una variante por vez.');
    else if (metrics.ctr != null && metrics.ctr < 1) add('Alta', `CTR bajo (${pct(metrics.ctr)})`, 'El mensaje no está generando interés suficiente; revisa el beneficio principal y la claridad de la llamada a la acción.');
    else if (metrics.ctr != null) add('Baja', `CTR de ${pct(metrics.ctr)}`, 'Mantén el ángulo que funciona y documenta la pieza para repetirla.');
    if (metrics.clicks > 0 && metrics.leads === 0) add('Alta', 'Clics sin consultas', 'Revisa la página de destino, el formulario o WhatsApp y el tiempo de respuesta.');
    if (metrics.leads > 0 && metrics.sales === 0) add('Media', 'Consultas sin ventas', 'Registra el estado de cada consulta y revisa seguimiento, oferta y objeciones.');
    if (metrics.spend > 0) {
      if (metrics.roas == null) add('Media', 'Inversión sin ingresos atribuidos', 'Confirma que los ingresos estén registrados y que la atribución sea correcta.');
      else if (metrics.roas < 1) add('Alta', `ROAS de ${metrics.roas.toFixed(2)}x`, 'Los ingresos no cubren la inversión; pausa o corrige las acciones con peor desempeño.');
      else if (metrics.roas < 2) add('Media', `ROAS de ${metrics.roas.toFixed(2)}x`, 'El retorno está cerca del punto de equilibrio; revisa márgenes y costos adicionales.');
      else add('Baja', `ROAS de ${metrics.roas.toFixed(2)}x`, 'El retorno es favorable con los datos ingresados; verifica la atribución y el margen real.');
    } else {
      add('Baja', 'Sin inversión registrada', 'El análisis se centra en conversión orgánica; registra inversión si también hay campañas pagadas.');
    }
    if (metrics.leads > 0 && metrics.cpl != null) add(metrics.cpl > (metrics.ticket || 0) && metrics.ticket ? 'Alta' : 'Baja', `Costo por consulta: ${money(metrics.cpl)}`, 'Compáralo con el margen real por venta, no solo con el precio de lista.');
    return items;
  }

  register('dashboard-marketing', {
    label: 'Resumen de métricas', short: 'Calcula el embudo completo, CPL, CPA, ROAS y ticket promedio.', category: 'medicion', icon: 'fa-chart-pie',
    fields: [
      F('periodo', 'Periodo', 'text', 'Últimos 30 días'),
      F('canal', 'Canal', 'select', 'todas', { options: CANALES }),
      F('impressions', 'Impresiones', 'number', '', { required: true, min: '0', inputmode: 'decimal' }),
      F('clicks', 'Clics', 'number', '', { required: true, min: '0', inputmode: 'decimal' }),
      F('leads', 'Consultas o leads', 'number', '0', { min: '0', inputmode: 'decimal' }),
      F('sales', 'Ventas', 'number', '0', { min: '0', inputmode: 'decimal' }),
      F('revenue', 'Ingresos atribuidos (S/)', 'number', '0', { min: '0', inputmode: 'decimal' }),
      F('spend', 'Inversión (S/)', 'number', '0', { min: '0', inputmode: 'decimal' }),
    ],
    build(v) {
      const metrics = window.SBMToolLogic.calculateMarketingMetrics({
        impressions: trim(v.impressions), clicks: trim(v.clicks), leads: trim(v.leads),
        sales: trim(v.sales), revenue: trim(v.revenue), spend: trim(v.spend),
      });
      if (!(metrics.impressions > 0)) throw new Error('Ingresa impresiones mayores que cero.');
      if (metrics.clicks > metrics.impressions) throw new Error('Los clics no pueden superar las impresiones.');
      const diagnostics = metricDiagnostics(metrics);
      const canal = CANALES.find(([id]) => id === v.canal);
      const html = `${kpi([
        ['CTR', pct(metrics.ctr)], ['Clic a consulta', pct(metrics.clickToLead)], ['Consulta a venta', pct(metrics.leadToSale)],
        ['Costo por consulta', money(metrics.cpl)], ['Costo por venta', money(metrics.cpa)], ['ROAS', metrics.roas == null ? '—' : `${metrics.roas.toFixed(2)}x`],
        ['Ticket promedio', money(metrics.ticket)], ['Ingresos', money(metrics.revenue)],
      ])}<div class="sbm-table-wrap"><table class="sbm-table"><thead><tr><th>Prioridad</th><th>Hallazgo</th><th>Acción sugerida</th></tr></thead><tbody>${diagnostics.map((d) => `<tr><td><span class="sbm-chip ${d.tipo === 'Alta' ? 'sbm-chip-warn' : d.tipo === 'Media' ? 'sbm-chip-accent' : 'sbm-chip-ok'}">${esc(d.tipo)}</span></td><td>${esc(d.hallazgo)}</td><td>${esc(d.accion)}</td></tr>`).join('')}</tbody></table></div><p class="sbm-app-footer-note">Datos calculados localmente. No se conecta a plataformas publicitarias ni a analítica externa.</p>`;
      const text = [
        `# Resumen de métricas · ${canal ? canal[1] : 'Todos los canales'}`,
        `Periodo: ${trim(v.periodo) || 'No indicado'}`,
        '',
        '> Cálculo local con los datos que ingresaste. No se conecta a ninguna plataforma ni importa métricas.',
        '',
        mdTable(['Indicador', 'Valor'], [
          ['Impresiones', metrics.impressions], ['Clics', metrics.clicks], ['CTR', pct(metrics.ctr)],
          ['Consultas', metrics.leads], ['Ventas', metrics.sales], ['Clic a consulta', pct(metrics.clickToLead)],
          ['Consulta a venta', pct(metrics.leadToSale)], ['Inversión', money(metrics.spend)], ['Ingresos', money(metrics.revenue)],
          ['Costo por consulta', money(metrics.cpl)], ['Costo por venta', money(metrics.cpa)],
          ['ROAS', metrics.roas == null ? '—' : `${metrics.roas.toFixed(2)}x`], ['Ticket promedio', money(metrics.ticket)],
        ]),
        '',
        '## Observaciones',
        ...diagnostics.map((d) => `- [${d.tipo}] ${d.hallazgo}: ${d.accion}`),
        '',
        `Nota: ${stamp()}.`,
      ].join('\n');
      return {
        title: 'Resumen de métricas',
        text,
        html,
        csv: csv(['Indicador', 'Valor'], [
          ['Impresiones', metrics.impressions], ['Clics', metrics.clicks], ['CTR (%)', metrics.ctr], ['Consultas', metrics.leads],
          ['Ventas', metrics.sales], ['Inversión', metrics.spend], ['Ingresos', metrics.revenue], ['CPL', metrics.cpl],
          ['CPA', metrics.cpa], ['ROAS', metrics.roas], ['Ticket promedio', metrics.ticket],
        ]),
        csvName: 'resumen-metricas.csv',
      };
    },
  });

  register('tracking-conversiones', {
    label: 'Plantilla de conversiones', short: 'Define eventos, medición manual y un enlace UTM válido.', category: 'medicion', icon: 'fa-diagram-project',
    fields: [
      F('sitio', 'Sitio o marca', 'text', '', { required: true, placeholder: 'Ej: SBM TECH' }),
      F('objetivo', 'Conversión principal', 'text', '', { required: true, placeholder: 'Ej: consulta por WhatsApp o formulario' }),
      F('herramientas', 'Herramientas de medición', 'text', 'Google Analytics 4, Search Console, registro manual', { full: true }),
      F('eventos', 'Eventos a registrar (uno por línea)', 'textarea', 'Visita a página de servicio\nClic en WhatsApp\nEnvío de formulario\nCompra o pago confirmado\nDescarga de catálogo', { full: true, rows: 5 }),
      F('urlBase', 'URL base para el ejemplo UTM', 'url', '', { required: true, full: true, placeholder: 'https://www.tudominio.pe/servicio' }),
      F('utmSource', 'utm_source', 'text', 'instagram'),
      F('utmMedium', 'utm_medium', 'text', 'social'),
      F('utmCampaign', 'utm_campaign', 'text', 'campana-1'),
    ],
    build(v) {
      const eventos = lines(v.eventos);
      if (!eventos.length) throw new Error('Agrega al menos un evento a registrar.');
      if (eventos.length > 20) throw new Error('Registra hasta 20 eventos para mantener el plan manejable.');
      const herramientas = trim(v.herramientas) || 'registro manual';
      const tipoEvento = (evento) => {
        const e = evento.toLowerCase();
        if (/compra|pago|venta|pedido/.test(e)) return 'Conversión principal';
        if (/whatsapp|llamada|mensaje|formulario|consulta|lead|contacto/.test(e)) return 'Lead / consulta';
        if (/registro|suscrip|descarga|catálogo|catalogo/.test(e)) return 'Microconversión';
        return 'Evento de apoyo';
      };
      const pregunta = (tipo) => tipo === 'Conversión principal'
        ? '¿La compra se completó y quedó registrada con su origen?'
        : tipo === 'Lead / consulta'
          ? '¿La consulta llegó y se respondió? ¿De qué canal provino?'
          : tipo === 'Microconversión'
            ? '¿La descarga o registro se completó y se puede atribuir?'
            : '¿El evento ocurrió y aporta información útil para decidir?';
      const rows = eventos.map((evento) => [evento, tipoEvento(evento), `${herramientas} o registro manual`, pregunta(tipoEvento(evento))]);
      let raw = trim(v.urlBase);
      if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = `https://${raw}`;
      let utmUrl;
      try { utmUrl = new URL(raw); } catch (error) { throw new Error('La URL base no es válida. Revisa el dominio e inténtalo otra vez.'); }
      if (!/^https?:$/i.test(utmUrl.protocol)) throw new Error('La URL base debe usar http o https.');
      const source = trim(v.utmSource), medium = trim(v.utmMedium), campaign = trim(v.utmCampaign);
      if (!source || !medium || !campaign) throw new Error('Completa utm_source, utm_medium y utm_campaign.');
      utmUrl.searchParams.set('utm_source', source);
      utmUrl.searchParams.set('utm_medium', medium);
      utmUrl.searchParams.set('utm_campaign', campaign);
      const utmFinal = utmUrl.toString();
      const html = `${kpi([['Eventos definidos', `${rows.length}`], ['Conversión principal', trim(v.objetivo)], ['Herramientas', herramientas]])}<div class="sbm-table-wrap"><table class="sbm-table"><thead><tr><th>Evento</th><th>Tipo</th><th>Dónde medir</th><th>Pregunta clave</th></tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="sbm-app-footer-note">Plan manual. La herramienta no instala etiquetas ni verifica la configuración de analítica.</p>`;
      const text = [
        `# Plan de conversiones · ${trim(v.sitio)}`,
        `Conversión principal: ${trim(v.objetivo)}`,
        `Herramientas: ${herramientas}`,
        '',
        '> Plantilla local. No instala etiquetas ni se conecta a herramientas de analítica. Configura y valida cada evento en tus propias cuentas.',
        '',
        mdTable(['Evento', 'Tipo', 'Dónde medir', 'Pregunta clave'], rows),
        '',
        '## Enlace UTM de ejemplo',
        '```',
        utmFinal,
        '```',
        'Usa enlaces UTM distintos por canal y campaña; mantén nombres consistentes y en minúsculas.',
        '',
        '## Rutina de revisión',
        '- [ ] Semanal: revisar consultas y ventas reales, no solo clics.',
        '- [ ] Semanal: confirmar que WhatsApp y formularios respondan y registren el origen.',
        '- [ ] Mensual: comparar canales con el mismo periodo y revisar la calidad de los leads.',
        '- [ ] Mensual: documentar cambios de campaña para interpretar las variaciones.',
        '',
        `Nota: ${stamp()}.`,
      ].join('\n');
      return {
        title: `Plan de conversiones · ${trim(v.sitio)}`,
        text,
        html,
        csv: csv(['Evento', 'Tipo', 'Dónde medir', 'Pregunta clave'], rows),
        csvName: 'plan-conversiones.csv',
      };
    },
  });

  register('estrategias-growth', {
    label: 'Ideas de experimentos de crecimiento', short: 'Cinco experimentos con hipótesis, acción, métrica y prioridad.', category: 'growth', icon: 'fa-rocket',
    fields: [
      F('negocio', 'Negocio o marca', 'text', '', { required: true, placeholder: 'Ej: servicio técnico de computadoras' }),
      F('publico', 'Público objetivo', 'text', '', { required: true, placeholder: 'Ej: oficinas pequeñas de Huancayo' }),
      F('hipotesis', 'Hipótesis o situación actual', 'textarea', '', { required: true, full: true, rows: 3, placeholder: 'Ej: muchos clientes preguntan por precios, pero pocos dejan sus datos de contacto.' }),
      F('canal', 'Canal principal', 'select', 'whatsapp', { options: [['whatsapp', 'WhatsApp'], ['instagram', 'Instagram'], ['email', 'Email'], ['contenido', 'Contenido / SEO'], ['referidos', 'Referidos'], ['presencial', 'Presencial']] }),
      F('presupuesto', 'Presupuesto disponible', 'select', 'bajo', { options: [['bajo', 'Bajo (S/ 0 a 200)'], ['medio', 'Medio (S/ 200 a 800)'], ['alto', 'Alto (más de S/ 800)']] }),
      F('plazo', 'Plazo del experimento', 'select', '30', { options: [['14', '2 semanas'], ['30', '30 días'], ['60', '60 días']] }),
      F('metrica', 'Métrica principal', 'text', 'Consultas calificadas', { full: true }),
    ],
    build(v) {
      const negocio = trim(v.negocio), publico = trim(v.publico), metrica = trim(v.metrica) || 'Consultas calificadas';
      const plazo = `${v.plazo || '30'} días`;
      const canal = { whatsapp: 'WhatsApp', instagram: 'Instagram', email: 'Email', contenido: 'Contenido / SEO', referidos: 'Referidos', presencial: 'Presencial' }[v.canal] || 'WhatsApp';
      const presupuesto = { bajo: 'Bajo', medio: 'Medio', alto: 'Alto' }[v.presupuesto] || 'Bajo';
      const rows = [
        ['1. Entrevistas de validación', `Si hablamos con 5 personas de ${publico}, entenderemos qué les frena para contactar a ${negocio}.`, 'Contacta a 5 personas reales (no clientes actuales) y haz 4 preguntas abiertas sobre su problema y decisión.', 'Aprendizajes documentados y 3 objeciones recurrentes', 'Bajo', 'Alto', '2 semanas'],
        ['2. Oferta de entrada clara', `Si presentamos una oferta inicial acotada y transparente en ${canal}, más personas iniciarán una conversación.`, 'Define un paquete pequeño con alcance, precio y plazo reales; publícalo con una sola llamada a la acción.', metrica, 'Medio', 'Alto', plazo],
        ['3. Seguimiento a 24-48 horas', 'Si damos seguimiento oportuno a cada consulta, aumentará la tasa de conversión a venta.', 'Responde toda consulta en menos de 24 horas y registra el estado: nuevo, cotizado, cerrado o perdido.', 'Tasa consulta → venta', 'Bajo', 'Alto', '30 días'],
        ['4. Contenido que responde dudas', `Si publicamos respuestas útiles a las dudas de ${publico}, mejorará la calidad de las consultas.`, `Prepara 3 piezas breves sobre precios, tiempos y errores frecuentes; enlaza a un canal de contacto.`, 'Consultas atribuidas al contenido', 'Bajo', 'Medio', plazo],
        ['5. Programa simple de referidos', 'Si facilitamos que clientes satisfechos recomienden el servicio, aparecerán consultas nuevas sin gran inversión.', 'Pide una recomendación con un mensaje listo para reenviar y agradece de forma honesta; no inventes incentivos.', 'Consultas por referidos', presupuesto, 'Medio', '60 días'],
      ];
      const text = [
        `# Experimentos de crecimiento · ${negocio}`,
        `Público: ${publico} · Canal: ${canal} · Presupuesto: ${presupuesto} · Plazo: ${plazo}`,
        `Hipótesis de partida: ${trim(v.hipotesis)}`,
        '',
        '> Plan local con plantillas. No ejecuta campañas, no garantiza resultados y no sustituye una validación con datos reales.',
        '',
        mdTable(['Experimento', 'Hipótesis', 'Acción concreta', 'Métrica', 'Esfuerzo', 'Impacto', 'Plazo'], rows),
        '',
        '## Cómo elegir',
        '- Empieza por los experimentos de bajo esfuerzo y alto impacto; no los ejecutes todos a la vez.',
        '- Define una línea base antes de cambiar nada y compara el mismo periodo.',
        '- Si un experimento no funciona, documenta qué aprendiste y ajusta la hipótesis.',
        '- No prometas resultados a clientes ni publiques cifras que no puedas verificar.',
        '',
        `Nota: ${stamp()}.`,
      ].join('\n');
      return {
        title: `Experimentos de crecimiento · ${negocio}`,
        text,
        csv: csv(['Experimento', 'Hipótesis', 'Acción concreta', 'Métrica', 'Esfuerzo', 'Impacto', 'Plazo'], rows),
        csvName: 'experimentos-growth.csv',
      };
    },
  });

  register('analizador-competencia', {
    label: 'Ficha de análisis de competencia', short: 'Ordena competidores, precios visibles y oportunidades en una tabla manual.', category: 'growth', icon: 'fa-binoculars',
    fields: [
      F('negocio', 'Tu negocio o marca', 'text', '', { required: true, placeholder: 'Ej: SBM TECH' }),
      F('competidores', 'Competidores (uno por línea)', 'textarea', '', { required: true, full: true, rows: 5, placeholder: 'Nombre | fortalezas observadas | debilidades observadas | precio visible\nEj: Técnicos XYZ | atención rápida | sin soporte remoto | S/ 80 por visita' }),
      F('propuestaPropia', 'Tu propuesta de valor', 'textarea', '', { full: true, rows: 2, placeholder: 'Ej: soporte local con tiempos de respuesta definidos y capacitación incluida.' }),
      F('precioPropio', 'Tu precio o rango visible', 'text', '', { placeholder: 'Ej: desde S/ 120 por atención' }),
      F('canalPropio', 'Tu canal principal', 'text', '', { placeholder: 'Ej: WhatsApp y visitas locales' }),
    ],
    build(v) {
      const raw = lines(v.competidores);
      if (!raw.length) throw new Error('Agrega al menos un competidor, una línea por competidor.');
      if (raw.length > 12) throw new Error('Analiza hasta 12 competidores por ficha.');
      const comps = raw.map((line, index) => {
        const parts = line.split('|').map((x) => x.trim());
        if (!parts[0]) throw new Error(`La línea ${index + 1} debe empezar con el nombre del competidor.`);
        return {
          nombre: parts[0],
          fortalezas: parts[1] || 'No indicado',
          debilidades: parts[2] || 'No indicado',
          precio: parts[3] || 'No indicado',
        };
      });
      const own = [trim(v.negocio) + ' (nuestra oferta)', trim(v.propuestaPropia) || 'Definir propuesta de valor', '—', trim(v.precioPropio) || 'No definido', `Canal: ${trim(v.canalPropio) || 'por definir'}`];
      const rows = [
        own,
        ...comps.map((c) => [c.nombre, c.fortalezas, c.debilidades, c.precio, c.debilidades !== 'No indicado' ? `Atender la debilidad observada: ${c.debilidades}` : 'Comparar su propuesta y validar con clientes']),
      ];
      const html = `<div class="sbm-table-wrap"><table class="sbm-table"><thead><tr><th>Competidor</th><th>Fortalezas</th><th>Debilidades</th><th>Precio visible</th><th>Oportunidad</th></tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td>${i === 0 && r === own ? `<strong>${esc(c)}</strong>` : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="sbm-app-footer-note">Ficha manual con los datos que ingresaste. No se consultaron sitios web ni fuentes externas.</p>`;
      const text = [
        `# Ficha de competencia · ${trim(v.negocio)}`,
        '',
        '> Ficha armada solo con los datos que ingresaste. No se consultaron sitios web, reseñas ni plataformas externas. Verifica la información pública antes de usarla.',
        '',
        mdTable(['Competidor', 'Fortalezas observadas', 'Debilidades observadas', 'Precio visible', 'Oportunidad'], rows),
        '',
        '## Qué revisar públicamente',
        '- Propuesta de valor y servicios que anuncia cada competidor.',
        '- Precios publicados y qué incluyen (sin asumir condiciones no visibles).',
        '- Reseñas y quejas recurrentes, distinguiendo opiniones de hechos.',
        '- Canales de atención, tiempos de respuesta y presencia local.',
        '- Contenido y redes activas: frecuencia, temas y calidad.',
        '',
        '## Preguntas para tus clientes',
        '- ¿Qué alternativas comparaste antes de contactarnos?',
        '- ¿Qué te hizo dudar de la otra opción?',
        '- ¿Qué información necesitabas y no encontrabas?',
        '',
        'No copies textos, diseños ni precios de terceros sin autorización. Usa la ficha para mejorar tu propia propuesta, no para desacreditar competidores.',
        '',
        `Nota: ${stamp()}.`,
      ].join('\n');
      return {
        title: `Ficha de competencia · ${trim(v.negocio)}`,
        text,
        html,
        csv: csv(['Competidor', 'Fortalezas observadas', 'Debilidades observadas', 'Precio visible', 'Oportunidad'], rows),
        csvName: 'analisis-competencia.csv',
      };
    },
  });
})();
