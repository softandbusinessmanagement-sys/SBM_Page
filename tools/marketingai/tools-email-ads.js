/* SBM TECH · MARKETING AI · Email marketing y publicidad */
(function () {
  'use strict';
  const M = window.SBM_MKT;
  const { F, register, trim, lines, num, pct, money, mdTable, csv, esc, kpi, stamp, TONE } = M;

  register('creador-campanas', {
    label: 'Borrador de campaña de email', short: 'Secuencia de 3 correos con asuntos A/B, cuerpo, CTA y firma.', category: 'email', icon: 'fa-envelope-open-text',
    fields: [
      F('producto', 'Producto o servicio', 'text', '', { required: true, placeholder: 'Ej: sistema de inventario para bodegas' }),
      F('oferta', 'Oferta o condición real', 'text', '', { placeholder: 'Ej: instalación desde S/ 990 con capacitación' }),
      F('publico', 'Público objetivo', 'text', '', { required: true, placeholder: 'Ej: dueños de bodegas de Huancayo' }),
      F('objetivo', 'Objetivo de la campaña', 'text', '', { required: true, placeholder: 'Ej: conseguir 15 demostraciones' }),
      F('remitente', 'Nombre del remitente o equipo', 'text', '', { placeholder: 'Ej: Equipo SBM TECH' }),
      F('tono', 'Tono', 'select', 'cercano', { options: TONE }),
      F('cta', 'Llamada a la acción', 'text', 'Responde a este correo o escríbenos por WhatsApp', { full: true }),
    ],
    build(v) {
      const producto = trim(v.producto), oferta = trim(v.oferta), publico = trim(v.publico), objetivo = trim(v.objetivo);
      const remitente = trim(v.remitente) || 'Equipo';
      const cta = trim(v.cta) || 'Responde a este correo para conversar.';
      const ofertaLine = oferta || 'Podemos compartirte el alcance y las condiciones reales antes de que decidas.';
      const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
      const emails = [
        {
          day: 'Día 1', goal: 'Presentación y apertura',
          subjects: [`${cap(producto)}: una forma práctica de avanzar`, `¿Sigues resolviendo ${producto} de forma manual?`],
          preheader: `Conoce cómo ${producto} puede ayudarte según tu caso.`,
          body: [
            'Hola,',
            `Sabemos que para ${publico} mantener todo bajo control con ${producto} puede ser un reto.`,
            `Te escribimos para presentarte ${producto}. ${ofertaLine}.`,
            `Si quieres saber si encaja en tu caso, ${cta.charAt(0).toLowerCase() + cta.slice(1)}.`,
          ],
        },
        {
          day: 'Día 3', goal: 'Valor y respuesta a dudas',
          subjects: [`Cómo te ayuda ${producto} en el día a día`, `3 dudas frecuentes sobre ${producto}`],
          preheader: 'Criterios prácticos para decidir con información real.',
          body: [
            'Hola de nuevo,',
            `Estas son las dudas que más nos hacen sobre ${producto}:`,
            '- ¿Cuánto tiempo toma implementarlo? Te damos un plazo estimado por escrito según el alcance.',
            '- ¿Necesito conocimientos técnicos? Definimos quién lo usa y qué capacitación incluimos.',
            '- ¿Cuánto cuesta? Revisamos contigo el alcance antes de enviarte una propuesta.',
            `Nuestro objetivo con esta campaña es claro: ${objetivo}.`,
            `${cta}.`,
          ],
        },
        {
          day: 'Día 6', goal: 'Cierre y siguiente paso',
          subjects: [`¿Seguimos con ${producto}?`, `Último recordatorio: ${producto} para ${publico}`],
          preheader: 'Si no es el momento, no hay problema; puedes responder y te orientamos.',
          body: [
            'Hola,',
            `Te escribimos una última vez en esta secuencia sobre ${producto}.`,
            `${ofertaLine}. Si es el momento de evaluarlo, ${cta.charAt(0).toLowerCase() + cta.slice(1)}.`,
            'Si todavía no es el momento, responde «no gracias» y no te enviaremos más correos sobre este tema.',
            'Gracias por tu tiempo.',
          ],
        },
      ];
      const blocks = emails.map((email) => [
        `## Correo ${email.day.slice(-1)} · ${email.day} · ${email.goal}`,
        `Asunto A: ${email.subjects[0]}`,
        `Asunto B: ${email.subjects[1]}`,
        `Preencabezado: ${email.preheader}`,
        '',
        'Cuerpo:',
        ...email.body,
        '',
        `CTA: ${cta}.`,
        `Firma: ${remitente}`,
      ].join('\n'));
      const text = [
        `# Secuencia de 3 correos · ${producto}`,
        `Público: ${publico} · Objetivo: ${objetivo} · Tono: ${v.tono || 'cercano'}`,
        '',
        '> Borradores locales. No envía correos ni se conecta a plataformas. Envía solo a personas que dieron su consentimiento e incluye siempre una forma de darse de baja.',
        '',
        ...blocks.flatMap((b, i) => (i ? ['', '---', ''] : []).concat([b])),
        '',
        '## Plan de medición y buenas prácticas',
        '- Envía una prueba a tu propio correo y revisa enlaces, ortografía y vista móvil.',
        '- Mide apertura, clics, respuestas y bajas; compara Asunto A frente a Asunto B con una sola variable.',
        '- Personaliza el primer párrafo si tienes datos reales del destinatario y respeta su privacidad.',
        '- No uses asuntos engañosos ni promesas que no puedas cumplir.',
        '',
        `Nota: ${stamp()}.`,
      ].join('\n');
      return { title: `Secuencia de correos · ${producto}`, text };
    },
  });

  register('segmentador-emails', {
    label: 'Ideas de segmentación', short: 'Define grupos, criterios y mensajes sin procesar ni almacenar contactos.', category: 'email', icon: 'fa-users',
    fields: [
      F('negocio', 'Negocio o marca', 'text', '', { required: true, placeholder: 'Ej: SBM TECH' }),
      F('oferta', 'Oferta principal', 'text', '', { required: true, placeholder: 'Ej: plan de mantenimiento mensual' }),
      F('publico', 'Público o base actual', 'text', '', { required: true, placeholder: 'Ej: clientes y suscriptores de la web' }),
      F('objetivo', 'Objetivo de la segmentación', 'text', '', { placeholder: 'Ej: aumentar recompra y consultas' }),
      F('frecuencia', 'Frecuencia sugerida', 'select', 'quincenal', { options: [['semanal', 'Semanal'], ['quincenal', 'Quincenal'], ['mensual', 'Mensual']] }),
    ],
    build(v) {
      const negocio = trim(v.negocio), oferta = trim(v.oferta), publico = trim(v.publico);
      const objetivo = trim(v.objetivo) || 'mantener la relación y generar nuevas consultas';
      const frecuencia = v.frecuencia || 'quincenal';
      const rows = [
        ['Nuevos suscriptores', 'Se registraron en los últimos 30 días y aún no compran', `Bienvenida breve, entrega de valor y presentación de ${oferta}`, `${frecuencia} · CTA: conocer ${oferta}`],
        ['Interesados sin compra', 'Abrieron o hicieron clic pero no compraron en los últimos 60 días', `Resolver dudas frecuentes y explicar alcance real de ${oferta}`, `${frecuencia} · CTA: agendar una conversación`],
        ['Clientes activos', 'Compraron en los últimos 90 días', `Seguimiento útil, consejos de uso y solicitud de opinión sobre ${negocio}`, `${frecuencia} · CTA: pedir recomendación o renovación`],
        ['Clientes inactivos', 'Compraron hace más de 6 meses y no interactúan', `Recordatorio de valor de ${oferta} con opción clara para dejar de recibir correos`, `${frecuencia} · CTA: reactivar o darse de baja`],
        ['Aliados o referidores', 'Contactos que pueden recomendar el servicio (no clientes finales)', `Resumen claro de ${oferta} y condiciones para referir`, 'Mensual · CTA: conversar sobre colaboración'],
      ];
      const text = [
        `# Plan de segmentación · ${negocio}`,
        `Base descrita: ${publico} · Objetivo: ${objetivo}`,
        '',
        '> Plantilla local. No procesa, importa ni almacena contactos y no envía correos. Aplica los segmentos solo con consentimiento y datos actualizados conforme a la normativa de protección de datos personales.',
        '',
        mdTable(['Segmento', 'Criterio sugerido', 'Mensaje clave', 'Frecuencia / CTA'], rows),
        '',
        '## Buenas prácticas',
        '- Pide y registra consentimiento; permite darse de baja en cada envío.',
        '- No compres bases de contactos ni envíes a quien no espera tus correos.',
        '- Revisa métricas por segmento (apertura, clics, bajas) y ajusta la frecuencia.',
        '- Evita incluir datos personales sensibles en el nombre del segmento o en notas compartidas.',
        '',
        `Nota: ${stamp()}.`,
      ].join('\n');
      return { title: `Plan de segmentación · ${negocio}`, text, csv: csv(['Segmento', 'Criterio', 'Mensaje clave', 'Frecuencia / CTA'], rows), csvName: 'segmentacion-emails.csv' };
    },
  });

  register('creador-ads', {
    label: 'Borrador de anuncio', short: 'Tres variantes con texto, titular, descripción, CTA e idea visual.', category: 'publicidad', icon: 'fa-rectangle-ad',
    fields: [
      F('producto', 'Producto o servicio', 'text', '', { required: true, placeholder: 'Ej: soporte técnico para empresas' }),
      F('oferta', 'Oferta o condición real', 'text', '', { placeholder: 'Ej: primera visita de diagnóstico sin costo dentro de Huancayo' }),
      F('publico', 'Público objetivo', 'text', '', { required: true, placeholder: 'Ej: oficinas y pequeñas empresas' }),
      F('plataforma', 'Plataforma', 'select', 'meta', { options: [['meta', 'Facebook / Instagram'], ['google', 'Google Search'], ['tiktok', 'TikTok'], ['linkedin', 'LinkedIn'], ['display', 'Google Display']] }),
      F('objetivo', 'Objetivo', 'select', 'consultas', { options: [['consultas', 'Conseguir consultas'], ['ventas', 'Generar ventas'], ['reconocimiento', 'Reconocimiento de marca']] }),
      F('presupuesto', 'Presupuesto diario o total (referencial)', 'text', '', { placeholder: 'Ej: S/ 20 diarios' }),
      F('diferenciador', 'Diferenciador real', 'textarea', '', { full: true, rows: 2, placeholder: 'Ej: atención local, tiempos de respuesta definidos, soporte posterior.' }),
      F('cta', 'Llamada a la acción', 'text', 'Escríbenos para más información', { full: true }),
    ],
    build(v) {
      const producto = trim(v.producto), publico = trim(v.publico);
      const oferta = trim(v.oferta) || 'Conoce el alcance y las condiciones antes de decidir.';
      const dif = trim(v.diferenciador) || 'Atención clara y alcance definido por escrito.';
      const cta = trim(v.cta) || 'Escríbenos para más información.';
      const platformMap = { meta: 'Facebook / Instagram', google: 'Google Search', tiktok: 'TikTok', linkedin: 'LinkedIn', display: 'Google Display' };
      const plataforma = platformMap[v.plataforma] || 'Facebook / Instagram';
      const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
      const variants = [
        { name: 'Beneficio directo', texto: `¿Necesitas avanzar con ${producto}? ${oferta} ${dif} ${cta}.`, titular: `${cap(producto)} para ${publico}`, descripcion: 'Revisa alcance, plazos y condiciones reales.', visual: 'Imagen o video corto mostrando el servicio en uso, con texto breve y logo.' },
        { name: 'Pregunta y objeción', texto: `Antes de contratar ${producto}, revisa esto: ${dif} Te explicamos el alcance y los costos sin compromiso.`, titular: `¿Buscas ${producto}?`, descripcion: `Atención para ${publico}.`, visual: 'Pieza con una pregunta como titular y una imagen real del equipo o del resultado.' },
        { name: 'Oferta concreta', texto: `Para ${publico} que necesitan ${producto}: ${oferta} ${dif} ${cta}.`, titular: `Oferta de ${cap(producto)}`, descripcion: cta, visual: 'Gráfico simple con la oferta real, condiciones visibles y botón claro.' },
      ];
      const blocks = variants.map((variant, i) => [
        `## Variante ${i + 1} · ${variant.name}`,
        `Texto principal: ${variant.texto}`,
        `Titular: ${variant.titular} (${variant.titular.length} caracteres; recomendado hasta 40 en varias plataformas).`,
        `Descripción: ${variant.descripcion} (${variant.descripcion.length} caracteres).`,
        `CTA: ${cta}`,
        `Idea visual: ${variant.visual}`,
      ].join('\n'));
      const text = [
        `# 3 borradores de anuncio · ${plataforma}`,
        `Producto: ${producto} · Público: ${publico} · Objetivo: ${v.objetivo || 'consultas'}${trim(v.presupuesto) ? ` · Presupuesto: ${trim(v.presupuesto)}` : ''}`,
        '',
        '> Borradores locales. No administra campañas ni publica anuncios. Revisa las políticas de la plataforma antes de publicar y evita promesas absolutas, testimonios inventados o lenguaje discriminatorio.',
        '',
        ...blocks.flatMap((b, i) => (i ? ['', '---', ''] : []).concat([b])),
        '',
        '## Plan de prueba',
        '- Cambia una sola variable por vez (titular, imagen o público) para saber qué funcionó.',
        '- Mide clics, consultas, costo por consulta y ventas atribuidas con un registro simple.',
        '- No uses afirmaciones que no puedas demostrar ni datos personales de clientes sin autorización.',
        '- Verifica que la página de destino cumpla lo que promete el anuncio y tenga un canal de contacto activo.',
        '',
        `Nota: ${stamp()}.`,
      ].join('\n');
      return {
        title: `Borradores de anuncio · ${plataforma}`,
        text,
        csv: csv(['Variante', 'Texto principal', 'Titular', 'Descripción', 'CTA', 'Idea visual'], variants.map((x) => [x.name, x.texto, x.titular, x.descripcion, cta, x.visual])),
        csvName: 'borradores-anuncio.csv',
      };
    },
  });

  register('optimizador-ads', {
    label: 'Lista de revisión de anuncios', short: 'Calcula CTR, CPL, CPA y ROAS y prioriza acciones generales.', category: 'publicidad', icon: 'fa-sliders',
    fields: [
      F('campaña', 'Nombre de la campaña', 'text', '', { required: true, placeholder: 'Ej: Servicio técnico · junio', full: true }),
      F('impressions', 'Impresiones', 'number', '', { required: true, min: '0', inputmode: 'decimal' }),
      F('clicks', 'Clics', 'number', '', { required: true, min: '0', inputmode: 'decimal' }),
      F('leads', 'Consultas o leads', 'number', '0', { min: '0', inputmode: 'decimal' }),
      F('sales', 'Ventas', 'number', '0', { min: '0', inputmode: 'decimal' }),
      F('spend', 'Inversión total (S/)', 'number', '', { required: true, min: '0', inputmode: 'decimal' }),
      F('revenue', 'Ingresos atribuidos (S/)', 'number', '0', { min: '0', inputmode: 'decimal' }),
    ],
    build(v) {
      const metrics = window.SBMToolLogic.calculateMarketingMetrics({
        impressions: trim(v.impressions), clicks: trim(v.clicks), leads: trim(v.leads),
        sales: trim(v.sales), spend: trim(v.spend), revenue: trim(v.revenue),
      });
      if (!(metrics.impressions > 0)) throw new Error('Ingresa impresiones mayores que cero.');
      if (metrics.clicks > metrics.impressions) throw new Error('Los clics no pueden superar las impresiones registradas.');
      if (!(metrics.spend > 0)) throw new Error('Ingresa una inversión (spend) mayor que cero.');
      const items = [];
      const add = (prioridad, hallazgo, accion) => items.push({ prioridad, hallazgo, accion });
      if (metrics.clicks === 0) add('Alta', 'La campaña registra impresiones pero ningún clic', 'Revisa segmentación, presupuesto, estado de aprobación del anuncio y claridad del gancho.');
      else if (metrics.ctr != null && metrics.ctr < 1) add('Alta', `CTR bajo (${pct(metrics.ctr)})`, 'Revisa el gancho del anuncio, la coincidencia con el público y la claridad de la oferta; prueba una variante por vez.');
      else add('Baja', `CTR de ${pct(metrics.ctr)}`, 'El anuncio genera clics; mantén el ángulo y documenta qué pieza funciona.');
      if (metrics.clicks > 0 && metrics.leads === 0) add('Alta', 'Hay clics pero no se registraron consultas', 'Revisa la página de destino, la velocidad de carga, el formulario o WhatsApp y la claridad de la llamada a la acción.');
      else if (metrics.leads > 0 && metrics.ctr != null && metrics.clickToLead != null && metrics.clickToLead < 10) add('Media', `Solo ${pct(metrics.clickToLead)} de los clics generan consultas`, 'Alinea el mensaje del anuncio con la página de destino y reduce pasos para contactar.');
      if (metrics.leads > 0 && metrics.sales === 0) add('Media', 'Hay consultas pero no ventas registradas', 'Revisa el seguimiento, el tiempo de respuesta y las objeciones; registra el estado de cada consulta.');
      else if (metrics.leads > 0 && metrics.sales > 0 && metrics.leadToSale != null && metrics.leadToSale < 20) add('Media', `La conversión de consulta a venta es ${pct(metrics.leadToSale)}`, 'Refuerza el seguimiento comercial y la propuesta de valor; revisa cuántas consultas son calificadas.');
      if (metrics.cpl != null) add(metrics.cpl > metrics.ticket ? 'Alta' : 'Baja', `Costo por consulta: ${money(metrics.cpl)}${metrics.ticket != null ? ` · Ticket promedio: ${money(metrics.ticket)}` : ''}`, metrics.cpl > metrics.ticket ? 'El costo por consulta supera el ticket promedio: ajusta la oferta, el público o el presupuesto.' : 'Vigila el costo por consulta frente al margen real de cada venta.');
      if (metrics.roas != null) {
        if (metrics.roas < 1) add('Alta', `ROAS de ${metrics.roas.toFixed(2)}x`, 'Los ingresos atribuidos no cubren la inversión: pausa o corrige los anuncios con peor desempeño.');
        else if (metrics.roas < 2) add('Media', `ROAS de ${metrics.roas.toFixed(2)}x`, 'El retorno está cerca del punto de equilibrio; revisa márgenes y costos adicionales.');
        else add('Baja', `ROAS de ${metrics.roas.toFixed(2)}x`, 'El retorno es favorable según los datos ingresados; verifica la atribución y cuida el margen real.');
      }
      const kpiHtml = kpi([
        ['CTR', pct(metrics.ctr)], ['Clic a consulta', pct(metrics.clickToLead)], ['Consulta a venta', pct(metrics.leadToSale)],
        ['Costo por consulta', money(metrics.cpl)], ['Costo por venta', money(metrics.cpa)], ['ROAS', metrics.roas == null ? '—' : `${metrics.roas.toFixed(2)}x`],
        ['Ticket promedio', money(metrics.ticket)], ['Ingresos atribuidos', money(metrics.revenue)],
      ]);
      const diagHtml = `<div class="sbm-table-wrap"><table class="sbm-table"><thead><tr><th>Prioridad</th><th>Hallazgo</th><th>Acción sugerida</th></tr></thead><tbody>${items.map((it) => `<tr><td><span class="sbm-chip ${it.prioridad === 'Alta' ? 'sbm-chip-warn' : it.prioridad === 'Media' ? 'sbm-chip-accent' : 'sbm-chip-ok'}">${esc(it.prioridad)}</span></td><td>${esc(it.hallazgo)}</td><td>${esc(it.accion)}</td></tr>`).join('')}</tbody></table></div>`;
      const text = [
        `# Revisión de campaña · ${trim(v.campaña)}`,
        '',
        '> Análisis local con los datos que ingresaste. No se conecta a plataformas de anuncios ni modifica campañas. Las recomendaciones son generales.',
        '',
        mdTable(['Indicador', 'Valor'], [
          ['Impresiones', metrics.impressions], ['Clics', metrics.clicks], ['CTR', pct(metrics.ctr)], ['Consultas', metrics.leads],
          ['Ventas', metrics.sales], ['Inversión', money(metrics.spend)], ['Ingresos atribuidos', money(metrics.revenue)],
          ['Costo por consulta', money(metrics.cpl)], ['Costo por venta', money(metrics.cpa)], ['ROAS', metrics.roas == null ? '—' : `${metrics.roas.toFixed(2)}x`],
        ]),
        '',
        '## Acciones priorizadas',
        mdTable(['Prioridad', 'Hallazgo', 'Acción sugerida'], items.map((it) => [it.prioridad, it.hallazgo, it.accion])),
        '',
        `Nota: ${stamp()}.`,
      ].join('\n');
      return {
        title: `Revisión de campaña · ${trim(v.campaña)}`,
        text,
        html: `${kpiHtml}${diagHtml}<p class="sbm-app-footer-note">Recomendaciones generales basadas en tus métricas. Verifica la atribución de ingresos y el margen real antes de decidir.</p>`,
        csv: csv(['Prioridad', 'Hallazgo', 'Acción sugerida'], items.map((it) => [it.prioridad, it.hallazgo, it.accion])),
        csvName: 'revision-anuncios.csv',
      };
    },
  });
})();
