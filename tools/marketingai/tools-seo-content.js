/* SBM TECH · MARKETING AI · SEO y contenido */
(function () {
  'use strict';
  const M = window.SBM_MKT;
  const { F, register, trim, num, mdTable, csv, esc, kpi, checkTable, stamp, TONE } = M;

  register('analizador-seo', {
    label: 'Revisión SEO básica', short: 'Evalúa título, descripción, densidad y estructura con reglas locales.', category: 'seo', icon: 'fa-magnifying-glass-chart',
    fields: [
      F('url', 'URL de la página (opcional)', 'url', '', { full: true, placeholder: 'https://www.tudominio.pe/servicio' }),
      F('title', 'Título SEO (etiqueta title)', 'text', '', { required: true, full: true, placeholder: 'Hasta 60 caracteres recomendados' }),
      F('keyword', 'Palabra clave principal', 'text', '', { placeholder: 'Ej: mantenimiento de computadoras' }),
      F('description', 'Meta descripción', 'textarea', '', { full: true, rows: 2, placeholder: 'Entre 70 y 160 caracteres recomendados' }),
      F('text', 'Texto visible de la página o borrador', 'textarea', '', { required: true, full: true, rows: 6, placeholder: 'Pega aquí el contenido del artículo o página.' }),
    ],
    build(v) {
      const r = window.SBMToolLogic.analyzeSeoText({
        title: trim(v.title), description: trim(v.description), text: trim(v.text), keyword: trim(v.keyword),
      });
      const failed = r.checks.filter((c) => !c.ok);
      const linesOut = [
        '# Revisión SEO local',
        trim(v.url) ? `URL: ${trim(v.url)}` : 'URL: no indicada',
        `Palabra clave: ${trim(v.keyword) || 'no definida'}`,
        '',
        '> Revisión local con reglas básicas de longitud, palabras y densidad. No consulta Google, no rastrea el sitio ni mide rendimiento real.',
        '',
        `## ${r.passed} de ${r.total} controles aprobados`,
        ...r.checks.map((c) => `- [${c.ok ? 'OK' : 'REVISAR'}] ${c.label} — ${c.detail}`),
        '',
        '## Sugerencias',
        ...(failed.length ? failed.map((c) => `- Revisar: ${c.label} (${c.detail}).`) : ['- Los controles básicos están aprobados. Revisa también intención de búsqueda, enlaces y experiencia real del usuario.']),
        '',
        `Métricas del texto: ${r.words} palabras, ${r.characters} caracteres, ${r.paragraphs} párrafos. Densidad de palabra clave: ${r.keywordDensity}%.`,
        '',
        `Nota: ${stamp()}.`,
      ];
      const html = `${kpi([
        ['Controles aprobados', `${r.passed}/${r.total}`], ['Palabras', `${r.words}`], ['Densidad', `${r.keywordDensity}%`],
        ['Título', `${r.titleLength} car.`], ['Descripción', `${r.descriptionLength} car.`],
      ])}${checkTable(r.checks)}<p class="sbm-app-footer-note">El análisis no consulta buscadores ni usa datos de terceros. Úsalo como lista de verificación editorial.</p>`;
      return {
        title: 'Revisión SEO local',
        text: linesOut.join('\n'),
        html,
        csv: csv(['Control', 'Estado', 'Detalle'], r.checks.map((c) => [c.label, c.ok ? 'Aprobado' : 'Revisar', c.detail])),
        csvName: 'revision-seo.csv',
      };
    },
  });

  register('generador-palabras', {
    label: 'Ideas de palabras clave', short: 'Genera variantes por intención y ubicación, sin volúmenes de búsqueda.', category: 'seo', icon: 'fa-key',
    fields: [
      F('semilla', 'Tema o servicio semilla', 'text', '', { required: true, placeholder: 'Ej: mantenimiento de computadoras' }),
      F('ubicacion', 'Ciudad o región (opcional)', 'text', '', { placeholder: 'Ej: Huancayo' }),
      F('publico', 'Público objetivo (opcional)', 'text', '', { placeholder: 'Ej: pequeñas empresas' }),
      F('intencion', 'Filtrar por intención', 'select', 'todas', { options: [['todas', 'Todas las intenciones'], ['informacional', 'Informacional'], ['comercial', 'Comercial'], ['transaccional', 'Transaccional'], ['local', 'Local']] }),
    ],
    build(v) {
      const s = trim(v.semilla).toLowerCase();
      const loc = trim(v.ubicacion);
      const pub = trim(v.publico);
      const items = [];
      const add = (intencion, keyword, uso) => items.push({ intencion, keyword, uso });
      add('Informacional', `qué es ${s}`, 'Artículo introductorio o sección de FAQ');
      add('Informacional', `cómo funciona ${s}`, 'Explorador de dudas frecuentes');
      add('Informacional', `cómo elegir ${s}`, 'Guía de compra con criterios');
      add('Informacional', `ventajas de ${s}`, 'Comparativa de beneficios reales');
      add('Informacional', `errores al elegir ${s}`, 'Artículo de errores comunes');
      add('Comercial', `mejores ${s}`, 'Comparativa de opciones del mercado');
      add('Comercial', `cuánto cuesta ${s}`, 'Página de precios o factores');
      add('Comercial', `${s} opiniones`, 'Casos y reseñas verificadas');
      add('Comercial', `${s} comparativa`, 'Tabla comparativa de alternativas');
      add('Transaccional', `contratar ${s}`, 'Página de servicio con CTA');
      add('Transaccional', `${s} profesional`, 'Página de servicio y confianza');
      add('Transaccional', `servicio de ${s}`, 'Landing de servicio local');
      add('Transaccional', `comprar ${s}`, 'Página de producto o catálogo');
      add('Local', `${s} cerca de mí`, 'Página local con datos verificables');
      add('Local', `mejor ${s} cerca de mí`, 'Guía local con criterios');
      if (loc) {
        add('Local', `${s} en ${loc}`, 'Landing local con zona de atención');
        add('Local', `${s} ${loc} precio`, 'Página de precios local');
        add('Local', `empresa de ${s} en ${loc}`, 'Página de empresa y contacto');
      }
      if (pub) add('Comercial', `${s} para ${pub}`, 'Página orientada a un segmento');
      const filter = v.intencion || 'todas';
      const selected = items.filter((item) => filter === 'todas' || item.intencion.toLowerCase() === filter);
      const rows = selected.map((item) => {
        const label = item.intencion === 'Local' ? 'Local' : item.intencion;
        return [item.keyword, label, item.uso];
      });
      const text = [
        '# Ideas de palabras clave',
        `Semilla: ${s}${loc ? ` · Ubicación: ${loc}` : ''}${pub ? ` · Público: ${pub}` : ''}`,
        '',
        '> Sugerencias locales por combinación de palabras. No se consultan volúmenes de búsqueda, competencia ni tendencias reales. Valida cada término con Search Console, herramientas de pago o conversaciones con clientes.',
        '',
        mdTable(['Palabra clave', 'Intención', 'Uso sugerido'], rows),
        '',
        `Total: ${rows.length} ideas.${loc ? '' : ' Agrega una ubicación para obtener variantes locales con tu ciudad.'}`,
      ].join('\n');
      return { title: 'Ideas de palabras clave', text, csv: csv(['Palabra clave', 'Intención', 'Uso sugerido'], rows), csvName: 'palabras-clave.csv' };
    },
  });

  register('auditoria-seo', {
    label: 'Lista de revisión SEO', short: 'Contrasta datos de una página y arma una lista de verificación manual.', category: 'seo', icon: 'fa-clipboard-check',
    fields: [
      F('url', 'URL o página a revisar', 'url', '', { required: true, full: true, placeholder: 'https://www.tudominio.pe/pagina' }),
      F('keyword', 'Palabra clave objetivo', 'text', '', { required: true, placeholder: 'Ej: soporte técnico empresarial' }),
      F('title', 'Título SEO', 'text', '', { full: true, placeholder: 'Título de la página' }),
      F('description', 'Meta descripción', 'textarea', '', { full: true, rows: 2 }),
      F('h1', 'Encabezado H1 visible', 'text', '', { full: true }),
      F('palabras', 'Cantidad aproximada de palabras', 'number', '500', { inputmode: 'decimal', min: '0' }),
      F('enlacesInternos', 'Enlaces internos en la página', 'number', '3', { inputmode: 'decimal', min: '0' }),
      F('imagenesSinAlt', 'Imágenes sin texto alternativo', 'number', '0', { inputmode: 'decimal', min: '0' }),
      F('mobile', '¿Se revisó en móvil?', 'select', 'Sí', { options: [['Sí', 'Sí'], ['No', 'No'], ['Por revisar', 'Por revisar']] }),
      F('velocidad', 'Velocidad percibida', 'select', 'Buena', { options: [['Buena', 'Buena'], ['Mejorable', 'Mejorable'], ['Lenta / por revisar', 'Lenta / por revisar']] }),
      F('indexable', '¿Indexable y sin bloqueo noindex?', 'select', 'Sí', { options: [['Sí', 'Sí'], ['No', 'No'], ['No sé', 'No sé']] }),
    ],
    build(v) {
      const title = trim(v.title), desc = trim(v.description), h1 = trim(v.h1), keyword = trim(v.keyword).toLowerCase();
      const wordsCount = num(v.palabras, 0), links = num(v.enlacesInternos, 0), noAlt = num(v.imagenesSinAlt, 0);
      const checks = [
        { label: 'URL con HTTPS', ok: /^https:\/\//i.test(trim(v.url)), detail: trim(v.url) },
        { label: 'Título entre 30 y 60 caracteres', ok: title.length >= 30 && title.length <= 60, detail: `${title.length} caracteres` },
        { label: 'Meta descripción entre 70 y 160 caracteres', ok: desc.length >= 70 && desc.length <= 160, detail: `${desc.length} caracteres` },
        { label: 'Palabra clave presente en el título', ok: Boolean(keyword) && title.toLowerCase().includes(keyword), detail: keyword || 'Sin palabra clave' },
        { label: 'Palabra clave presente en el H1', ok: Boolean(keyword) && h1.toLowerCase().includes(keyword), detail: h1 || 'Sin H1' },
        { label: 'Contenido de al menos 300 palabras', ok: wordsCount >= 300, detail: `${wordsCount} palabras` },
        { label: 'Al menos 2 enlaces internos', ok: links >= 2, detail: `${links} enlaces` },
        { label: 'Imágenes con texto alternativo', ok: noAlt === 0, detail: `${noAlt} imágenes sin alt` },
        { label: 'Revisión en móvil realizada', ok: v.mobile === 'Sí', detail: v.mobile || 'Sin dato' },
        { label: 'Velocidad percibida buena', ok: v.velocidad === 'Buena', detail: v.velocidad || 'Sin dato' },
        { label: 'Página indexable', ok: v.indexable === 'Sí', detail: v.indexable || 'Sin dato' },
      ];
      const passed = checks.filter((c) => c.ok).length;
      const manual = [
        'Verificar que la página responde a una intención de búsqueda concreta.',
        'Revisar en Search Console qué consultas ya generan impresiones y clics.',
        'Confirmar que canónica, robots.txt y sitemap.xml sean correctos.',
        'Revisar que los encabezados sigan una jerarquía lógica (H1 único, H2/H3 ordenados).',
        'Comprobar que los datos, precios y enlaces estén actualizados y sean reales.',
        'Revisar datos estructurados solo si describen contenido visible y verídico.',
        'Medir Core Web Vitals en PageSpeed Insights y probar en un teléfono real.',
        'Revisar contenido duplicado o páginas muy parecidas dentro del mismo sitio.',
      ];
      const html = `${kpi([['Controles', `${passed}/${checks.length}`], ['Palabras', `${wordsCount}`], ['Enlaces internos', `${links}`], ['Imágenes sin alt', `${noAlt}`]])}${checkTable(checks)}<p class="sbm-app-footer-note">Lista basada en los datos que ingresaste. La herramienta no rastrea el sitio ni consulta plataformas externas.</p>`;
      const text = [
        '# Lista de revisión SEO',
        `Página: ${trim(v.url)} · Palabra clave: ${trim(v.keyword)}`,
        '',
        '> Revisión local con la información que ingresaste. No se rastrea el sitio ni se consultan buscadores.',
        '',
        `## ${passed} de ${checks.length} controles aprobados`,
        ...checks.map((c) => `- [${c.ok ? 'OK' : 'REVISAR'}] ${c.label} — ${c.detail}`),
        '',
        '## Lista de verificación manual',
        ...manual.map((item) => `- [ ] ${item}`),
        '',
        `Nota: ${stamp()}.`,
      ].join('\n');
      return {
        title: 'Lista de revisión SEO',
        text,
        html,
        csv: csv(['Control', 'Estado', 'Detalle'], checks.map((c) => [c.label, c.ok ? 'Aprobado' : 'Revisar', c.detail])),
        csvName: 'checklist-seo.csv',
      };
    },
  });

  register('calendario-contenidos', {
    label: 'Calendario de contenido', short: 'Organiza semanas, canales, formatos y temas en una tabla exportable.', category: 'contenido', icon: 'fa-calendar-days',
    fields: [
      F('marca', 'Marca o negocio', 'text', '', { required: true, placeholder: 'Ej: SBM TECH' }),
      F('tema', 'Tema central', 'text', '', { required: true, placeholder: 'Ej: facturación y orden para mypes' }),
      F('publico', 'Público objetivo', 'text', '', { placeholder: 'Ej: dueños de bodegas y talleres' }),
      F('canales', 'Canales (separados por coma)', 'text', 'Instagram, LinkedIn', { full: true }),
      F('frecuencia', 'Publicaciones por semana', 'select', '3', { options: [['3', '3 por semana'], ['5', '5 por semana']] }),
      F('semanas', 'Duración del calendario', 'select', '2', { options: [['1', '1 semana'], ['2', '2 semanas'], ['4', '4 semanas']] }),
      F('objetivo', 'Objetivo principal', 'select', 'consultas', { options: [['informar', 'Informar y educar'], ['consultas', 'Generar consultas'], ['ventas', 'Vender una oferta concreta'], ['fidelizar', 'Fidelizar clientes']] }),
      F('cta', 'Llamada a la acción base', 'text', 'Escríbenos para más información', { full: true }),
    ],
    build(v) {
      const marca = trim(v.marca), tema = trim(v.tema), publico = trim(v.publico) || 'tu público';
      const canales = trim(v.canales).split(/[,;]/).map((x) => x.trim()).filter(Boolean);
      const channelList = canales.length ? canales : ['Instagram'];
      const freq = Number(v.frecuencia) || 3;
      const days = freq >= 5 ? ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'] : ['Lunes', 'Miércoles', 'Viernes'];
      const weeks = Number(v.semanas) || 2;
      const cta = trim(v.cta) || 'Escríbenos para más información.';
      const objectiveMap = { informar: 'Informar', consultas: 'Generar consultas', ventas: 'Vender', fidelizar: 'Fidelizar' };
      const angles = [
        { formato: 'Publicación educativa', idea: `Problema común: por qué cuesta organizar ${tema}`, objetivo: objectiveMap.informar },
        { formato: 'Carrusel', idea: `3 pasos prácticos para avanzar con ${tema}`, objetivo: objectiveMap.informar },
        { formato: 'Video corto', idea: `Error frecuente al elegir ${tema}`, objetivo: 'Generar confianza' },
        { formato: 'Publicación con ejemplo', idea: `Cómo se aplica ${tema} en un caso real (con permiso y datos verificados)`, objetivo: 'Generar confianza' },
        { formato: 'Preguntas y respuestas', idea: `Dudas frecuentes de ${publico} sobre ${tema}`, objetivo: 'Resolver dudas' },
        { formato: 'Publicación de oferta', idea: `Presenta la oferta real de ${marca} con condiciones claras`, objetivo: v.objetivo === 'ventas' ? objectiveMap.ventas : objectiveMap.consultas },
        { formato: 'Historia interactiva', idea: `Encuesta sobre ${tema} y siguiente paso`, objetivo: 'Generar interacción' },
        { formato: 'Publicación de recordatorio', idea: `Consejo breve + recordatorio de contacto`, objetivo: objectiveMap.consultas },
      ];
      const rows = [];
      let idx = 0;
      for (let w = 1; w <= weeks; w += 1) {
        days.forEach((day) => {
          const angle = angles[idx % angles.length];
          const canal = channelList[idx % channelList.length];
          rows.push([`Semana ${w}`, day, canal, angle.formato, angle.idea, angle.objetivo || objectiveMap[v.objetivo] || 'Informar']);
          idx += 1;
        });
      }
      const text = [
        `# Calendario de contenido · ${marca}`,
        `Tema: ${tema} · Público: ${publico} · Objetivo: ${v.objetivo}`,
        '',
        '> Plan local de borradores. No programa ni publica automáticamente; úsalo como guía para preparar y revisar cada pieza.',
        '',
        mdTable(['Semana', 'Día', 'Canal', 'Formato', 'Idea o tema', 'Objetivo'], rows),
        '',
        `CTA base: ${cta}`,
        '',
        'Consejo: al final de cada semana revisa qué publicaciones generaron más consultas y ajusta la siguiente.',
      ].join('\n');
      return { title: 'Calendario de contenido', text, csv: csv(['Semana', 'Día', 'Canal', 'Formato', 'Idea', 'Objetivo'], rows), csvName: 'calendario-contenido.csv' };
    },
  });

  register('generador-blog', {
    label: 'Esquema de artículo', short: 'Títulos, meta descripción, secciones y FAQ para tu blog.', category: 'contenido', icon: 'fa-newspaper',
    fields: [
      F('tema', 'Tema del artículo', 'text', '', { required: true, placeholder: 'Ej: cómo organizar la facturación de una mype' }),
      F('keyword', 'Palabra clave principal', 'text', '', { placeholder: 'Ej: facturación para mypes' }),
      F('publico', 'Público objetivo', 'text', '', { placeholder: 'Ej: emprendedores de Huancayo' }),
      F('tono', 'Tono', 'select', 'profesional', { options: TONE }),
      F('extension', 'Extensión aproximada', 'select', '1200', { options: [['800', '800 palabras'], ['1200', '1200 palabras'], ['1500', '1500 palabras']] }),
      F('marca', 'Marca o negocio', 'text', '', { placeholder: 'Ej: SBM TECH' }),
      F('cta', 'Llamada a la acción final', 'text', 'Escríbenos para evaluar tu caso', { full: true }),
    ],
    build(v) {
      const tema = trim(v.tema), kw = trim(v.keyword) || tema, publico = trim(v.publico) || 'tu público';
      const marca = trim(v.marca) || 'tu marca', ext = Number(v.extension) || 1200;
      const cta = trim(v.cta) || 'Escríbenos para más información.';
      const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
      const titles = [
        `${cap(tema)}: guía práctica para ${publico}`,
        `Cómo elegir ${kw} sin errores: pasos y consejos`,
        `${cap(tema)}: qué revisar antes de decidir`,
      ].map((t) => `${t} (${t.length} caracteres${t.length > 60 ? ' · acortar a 60 o menos' : ''})`);
      let meta = `${cap(tema)} para ${publico}: criterios, pasos y errores a evitar antes de decidir.`;
      if (meta.length > 155) meta = `${meta.slice(0, 152).replace(/\s+\S*$/, '')}…`;
      const sections = [
        { name: 'Introducción', pct: 10, detail: `Presenta el problema de ${publico} con ${tema} y lo que resolverá el artículo.` },
        { name: `¿Qué es ${tema} y por qué importa?`, pct: 15, detail: 'Definición sencilla, beneficio concreto y un ejemplo cercano. Incluye H3 con conceptos clave.' },
        { name: `Errores frecuentes al elegir ${tema}`, pct: 15, detail: 'Tres errores reales, por qué ocurren y cómo evitarlos. Sin inventar estadísticas.' },
        { name: `Cómo elegir ${tema} paso a paso`, pct: 20, detail: 'Lista de criterios verificables: alcance, plazos, soporte, costos totales y experiencia.' },
        { name: `Cuánto cuesta ${tema}`, pct: 10, detail: 'Factores que afectan el precio y rangos reales si los tienes. Aclara que los costos varían.' },
        { name: 'Preguntas frecuentes', pct: 20, detail: 'Responde 4 dudas reales con respuestas breves y útiles.' },
        { name: 'Conclusión y siguiente paso', pct: 10, detail: `Resume la idea principal y cierra con: ${cta}` },
      ];
      const outlineRows = sections.map((s) => [s.name, `${Math.max(60, Math.round(ext * s.pct / 100 / 10) * 10)}`, s.detail]);
      const text = [
        `# Esquema de artículo · ${cap(tema)}`,
        `Palabra clave: ${kw} · Público: ${publico} · Extensión objetivo: ${ext} palabras · Tono: ${v.tono || 'profesional'}`,
        '',
        '> Esquema local para redactar tú mismo. No consulta buscadores ni redacta el artículo completo.',
        '',
        '## Propuestas de título',
        ...titles.map((t) => `- ${t}`),
        '',
        '## Meta descripción sugerida',
        `${meta} (${meta.length} caracteres)`,
        '',
        '## URL sugerida',
        `/${window.SBM.slugify(kw)}/`,
        '',
        '## Estructura propuesta',
        ...outlineRows.map(([name, words, detail], i) => `${i + 1}. **${name}** (~${words} palabras): ${detail}`),
        '',
        '## Preguntas frecuentes sugeridas',
        `- ¿Qué es ${tema} y para quién sirve?`,
        `- ¿Cuánto cuesta ${tema} y de qué depende el precio?`,
        `- ¿Cómo elegir un proveedor de ${tema}?`,
        `- ¿Cada cuánto conviene revisar o actualizar ${tema}?`,
        '',
        '## Antes de publicar',
        '- [ ] Verificar datos, precios y afirmaciones con fuentes o experiencia propia.',
        '- [ ] Usar la palabra clave con naturalidad; evitar relleno.',
        '- [ ] Añadir enlaces internos a servicios o artículos relacionados.',
        '- [ ] Colocar texto alternativo en imágenes y revisar la vista móvil.',
        '- [ ] Incluir el CTA final y un canal de contacto activo.',
        '',
        `Artículo para ${marca}. Nota: ${stamp()}.`,
      ].join('\n');
      return {
        title: `Esquema de artículo · ${cap(tema)}`,
        text,
        csv: csv(['Sección', 'Palabras aprox.', 'Qué incluir'], outlineRows),
        csvName: 'esquema-articulo.csv',
      };
    },
  });
})();
