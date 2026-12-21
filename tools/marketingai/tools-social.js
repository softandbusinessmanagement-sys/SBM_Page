/* SBM TECH · MARKETING AI · Redes sociales */
(function () {
  'use strict';
  const M = window.SBM_MKT;
  const { F, register, trim, lines, num, pct, money, mdTable, csv, esc, kpi, stamp, TONE } = M;

  const CANAL = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok'], ['linkedin', 'LinkedIn'], ['whatsapp', 'WhatsApp / Estados'], ['x', 'X (Twitter)']];
  const RED_LABEL = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', linkedin: 'LinkedIn', whatsapp: 'WhatsApp', x: 'X (Twitter)' };

  register('gestor-redes', {
    label: 'Gestor de Redes Sociales', short: 'Calendario semanal de borradores por día, formato, idea y CTA.', category: 'redes', icon: 'fa-share-nodes',
    fields: [
      F('marca', 'Marca o negocio', 'text', '', { required: true, placeholder: 'Ej: SBM TECH' }),
      F('tema', 'Tema o servicio principal', 'text', '', { required: true, placeholder: 'Ej: soporte técnico para mypes' }),
      F('publico', 'Público objetivo', 'text', '', { placeholder: 'Ej: dueños de pequeñas empresas' }),
      F('canal', 'Red social principal', 'select', 'instagram', { options: CANAL }),
      F('frecuencia', 'Publicaciones por semana', 'select', '3', { options: [['3', '3 (lunes, miércoles y viernes)'], ['5', '5 (lunes a viernes)'], ['7', '7 (todos los días)']] }),
      F('tono', 'Tono de comunicación', 'select', 'cercano', { options: TONE }),
      F('cta', 'Llamada a la acción', 'text', 'Escríbenos para más información', { full: true }),
    ],
    build(v) {
      const tema = trim(v.tema);
      const marca = trim(v.marca);
      const publico = trim(v.publico) || 'tu público';
      const cta = trim(v.cta) || 'Escríbenos para más información.';
      const canal = RED_LABEL[v.canal] || 'Instagram';
      const freq = Number(v.frecuencia) || 3;
      const days = freq >= 7 ? ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] : freq >= 5 ? ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'] : ['Lunes', 'Miércoles', 'Viernes'];
      const angles = [
        { formato: 'Publicación educativa', idea: `Presenta el problema que resuelve ${tema}`, gancho: `¿Todavía resuelves ${tema} de forma manual?` },
        { formato: 'Carrusel de 4 a 5 láminas', idea: `3 pasos prácticos para aprovechar ${tema}`, gancho: `Guarda esta guía rápida sobre ${tema}` },
        { formato: 'Video corto (15-30 s)', idea: `Error frecuente al elegir ${tema}`, gancho: `Evita este error antes de contratar ${tema}` },
        { formato: 'Historia interactiva', idea: `Encuesta: ¿qué duda tienes sobre ${tema}?`, gancho: `Cuéntanos qué te frena con ${tema}` },
        { formato: 'Publicación con ejemplo', idea: `Cómo se usa ${tema} en la práctica (solo datos verificados)`, gancho: `Así se ve ${tema} en el día a día de ${publico}` },
        { formato: 'Preguntas y respuestas', idea: `Dudas frecuentes de ${publico} sobre ${tema}`, gancho: `Nos preguntaron esto sobre ${tema}` },
        { formato: 'Publicación de oferta', idea: `Recordatorio de la oferta real de ${marca}`, gancho: `¿Listo para resolver ${tema} con ${marca}?` },
      ];
      const rows = days.map((day, i) => {
        const a = angles[i % angles.length];
        return [day, a.formato, a.idea, a.gancho, cta];
      });
      const text = [
        `# Calendario de borradores · ${canal}`,
        `Marca: ${marca} · Tema: ${tema} · Público: ${publico}`,
        `Frecuencia: ${freq} publicaciones por semana · Tono: ${v.tono || 'cercano'}`,
        '',
        '> Borradores locales. No programa ni publica en redes: adapta los textos, revisa datos y publica manualmente.',
        '',
        mdTable(['Día', 'Formato', 'Idea', 'Gancho sugerido', 'CTA'], rows),
        '',
        '## Antes de publicar',
        '- Verifica que cualquier dato, precio o caso sea real y esté autorizado.',
        '- Acompaña cada publicación con una imagen o video propio y texto alternativo.',
        '- Revisa el resultado semanal y ajusta los temas que generan más consultas.',
      ].join('\n');
      return {
        title: `Calendario de borradores · ${canal}`,
        text,
        csv: csv(['Día', 'Formato', 'Idea', 'Gancho', 'CTA'], rows),
        csvName: 'calendario-redes.csv',
      };
    },
  });

  register('analitica-redes', {
    label: 'Registro de métricas de redes', short: 'Calcula alcance, engagement, CTR y crecimiento con datos que ya tienes.', category: 'redes', icon: 'fa-chart-simple',
    fields: [
      F('plataforma', 'Plataforma', 'select', 'instagram', { options: CANAL }),
      F('periodo', 'Periodo medido', 'text', 'Últimos 7 días'),
      F('seguidores', 'Seguidores actuales', 'number', '', { required: true, inputmode: 'decimal', min: '0' }),
      F('alcance', 'Alcance (cuentas alcanzadas)', 'number', '0', { inputmode: 'decimal', min: '0' }),
      F('impresiones', 'Impresiones', 'number', '', { required: true, inputmode: 'decimal', min: '0' }),
      F('interacciones', 'Interacciones (me gusta, comentarios, guardados, compartidos)', 'number', '0', { inputmode: 'decimal', min: '0' }),
      F('clics', 'Clics en enlace o perfil', 'number', '0', { inputmode: 'decimal', min: '0' }),
      F('mensajes', 'Mensajes o consultas iniciadas', 'number', '0', { inputmode: 'decimal', min: '0' }),
      F('nuevosSeguidores', 'Seguidores nuevos en el periodo', 'number', '0', { inputmode: 'decimal', min: '0' }),
    ],
    build(v) {
      const seg = num(v.seguidores), alcance = num(v.alcance), imp = num(v.impresiones), inter = num(v.interacciones), clics = num(v.clics), msgs = num(v.mensajes), nuevos = num(v.nuevosSeguidores);
      if ([seg, alcance, imp, inter, clics, msgs, nuevos].some((n) => n < 0)) throw new Error('Las métricas no pueden ser negativas.');
      if (!(seg > 0)) throw new Error('Ingresa los seguidores actuales (mayor que cero).');
      if (!(imp > 0 || alcance > 0)) throw new Error('Ingresa impresiones o alcance mayores que cero.');
      const base = imp > 0 ? imp : alcance;
      const round2 = (n) => Math.round(n * 100) / 100;
      const engagement = round2((inter / base) * 100);
      const reachRate = alcance > 0 ? round2((alcance / seg) * 100) : null;
      const ctr = alcance > 0 ? round2((clics / alcance) * 100) : null;
      const msgRate = clics > 0 ? round2((msgs / clics) * 100) : null;
      const growth = round2((nuevos / seg) * 100);
      const plataforma = RED_LABEL[v.plataforma] || 'red social';
      const rows = [
        ['Alcance / seguidores', pct(reachRate), alcance > 0 ? `${alcance} ÷ ${seg} × 100` : 'Sin alcance registrado'],
        ['Engagement', pct(engagement), `${inter} ÷ ${base} × 100`],
        ['CTR a clics', pct(ctr), clics > 0 ? `${clics} ÷ ${alcance} × 100` : 'Sin clics o alcance'],
        ['Mensajes por clic', pct(msgRate), clics > 0 ? `${msgs} ÷ ${clics} × 100` : 'Sin clics registrados'],
        ['Crecimiento de seguidores', pct(growth), `${nuevos} ÷ ${seg} × 100`],
      ];
      const tips = [];
      if (engagement < 1) tips.push('El engagement es bajo (menos de 1%): prueba ganchos más concretos, formatos breves y publicaciones con pregunta.');
      else if (engagement <= 3) tips.push('El engagement es moderado (1% a 3%): identifica las publicaciones con más interacciones y repite ese enfoque.');
      else tips.push('El engagement supera el 3%: documenta qué formatos y temas funcionan para mantener la línea editorial.');
      if (reachRate != null) {
        if (reachRate < 10) tips.push('El alcance representa menos del 10% de tus seguidores: revisa horarios, frecuencia y si el contenido invita a compartir.');
        else tips.push('El alcance está por encima del 10% de tus seguidores: mantén la frecuencia y refuerza los temas con mejor respuesta.');
      }
      if (ctr != null && clics > 0 && clics / Math.max(alcance, 1) < 0.01) tips.push('Pocos clics frente al alcance: revisa la llamada a la acción y la claridad del enlace.');
      if (clics > 0 && msgs === 0) tips.push('Hay clics pero no mensajes: asegúrate de que el enlace o el perfil lleven directamente a un canal de atención activo.');
      if (nuevos === 0) tips.push('No se registraron seguidores nuevos: refuerza la razón para seguir la cuenta (utilidad, frecuencia, oferta clara).');
      const html = kpi([
        ['Engagement', pct(engagement)], ['Alcance / seguidores', pct(reachRate)], ['CTR a clics', pct(ctr)],
        ['Mensajes por clic', pct(msgRate)], ['Crecimiento', pct(growth)], ['Interacciones', `${inter}`],
      ]);
      const text = [
        `# Registro de métricas · ${plataforma}`,
        `Periodo: ${trim(v.periodo) || 'No indicado'}`,
        '',
        '> Cálculo local con los datos que ingresaste. No se conecta a ninguna red social ni importa métricas.',
        '',
        mdTable(['Indicador', 'Valor', 'Cálculo'], rows),
        '',
        '## Observaciones automáticas',
        ...tips.map((t) => `- ${t}`),
        '',
        `Nota: ${stamp()}.`,
      ].join('\n');
      return {
        title: `Métricas · ${plataforma}`,
        text,
        html: `${html}<p class="sbm-app-footer-note">Indicadores calculados con tus datos. Verifica que las métricas de la plataforma usen la misma definición de alcance e impresiones.</p>`,
        csv: csv(['Indicador', 'Valor'], [['Seguidores', seg], ['Alcance', alcance], ['Impresiones', imp], ['Interacciones', inter], ['Clics', clics], ['Mensajes', msgs], ['Seguidores nuevos', nuevos], ['Engagement (%)', engagement], ['Alcance / seguidores (%)', reachRate == null ? '' : reachRate], ['CTR (%)', ctr == null ? '' : ctr]]),
        csvName: 'metricas-redes.csv',
      };
    },
  });

  const genFields = [
    F('marca', 'Marca o negocio', 'text', '', { required: true, placeholder: 'Ej: SBM TECH' }),
    F('tema', 'Tema de la publicación', 'text', '', { required: true, placeholder: 'Ej: cómo ordenar la facturación de una mype' }),
    F('red', 'Red social', 'select', 'instagram', { options: CANAL }),
    F('formato', 'Formato', 'select', 'post', { options: [['post', 'Publicación de texto'], ['carrusel', 'Carrusel'], ['reel', 'Video corto / Reel'], ['historia', 'Historia interactiva']] }),
    F('publico', 'Público objetivo', 'text', '', { required: true, placeholder: 'Ej: emprendedores de Huancayo' }),
    F('tono', 'Tono', 'select', 'cercano', { options: TONE }),
    F('detalle', 'Detalle o beneficio que no debe faltar', 'textarea', '', { full: true, rows: 2, placeholder: 'Ej: atención local, soporte por WhatsApp y acompañamiento en la implementación.' }),
    F('cta', 'Llamada a la acción', 'text', 'Escríbenos por WhatsApp para más información', { full: true }),
  ];

  register('generador-contenido', {
    label: 'Borradores para redes', short: 'Tres propuestas de texto con gancho, desarrollo, CTA y hashtags.', category: 'redes', icon: 'fa-pen-nib',
    fields: genFields,
    build(v) {
      const marca = trim(v.marca), tema = trim(v.tema), publico = trim(v.publico), detalle = trim(v.detalle);
      const red = RED_LABEL[v.red] || 'red social';
      const formato = v.formato;
      const cta = trim(v.cta) || 'Escríbenos para más información.';
      const tagify = (s) => '#' + trim(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-zA-Z0-9]+/).filter((w) => w.length > 1).slice(0, 4).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
      const hashtags = [tagify(tema), tagify(marca), tagify(red)].filter((h) => h.length > 2);
      const variants = [
        {
          name: 'Problema y solución',
          hook: `¿Te cuesta avanzar con ${tema}?`,
          body: [
            `A muchas personas de ${publico} les pasa lo mismo: pierden tiempo y cometen errores evitables.`,
            `${marca} te ayuda a resolverlo de forma práctica${detalle ? `: ${detalle}` : '.'}`,
            'Empieza con un paso pequeño y medible; no necesitas cambiarlo todo de golpe.',
          ],
        },
        {
          name: 'Consejo práctico',
          hook: `3 cosas que debes revisar antes de decidir sobre ${tema}:`,
          body: [
            '1) Define el resultado concreto que necesitas lograr.',
            `2) Pide ejemplos reales de uso y confirma que se adapten a tu caso${detalle ? ` (${detalle})` : '.'}`,
            '3) Aclara alcance, plazos y costos por escrito antes de empezar.',
          ],
        },
        {
          name: 'Detrás de escena o ejemplo verificable',
          hook: `Así trabajamos ${tema} en ${marca}`,
          body: [
            `Cada caso de ${publico} empieza con una conversación para entender el punto de partida.`,
            detalle || 'Luego definimos entregables, responsables y un plan de trabajo sencillo.',
            'Comparte el avance con el cliente y ajusta antes de cerrar. (Si publicas un caso real, pide autorización y no inventes resultados.)',
          ],
        },
      ];
      const blocks = variants.map((variant, index) => {
        const out = [`## Variante ${index + 1} · ${variant.name}`, ''];
        if (formato === 'carrusel') {
          out.push(`Portada: ${variant.hook}`, '');
          out.push(`Lámina 1: ${variant.body[0]}`, '', `Lámina 2: ${variant.body[1]}`, '', `Lámina 3: ${variant.body[2]}`, '', `Lámina final: ${cta}`);
        } else if (formato === 'reel') {
          out.push(`Escena 1 (0-3 s): ${variant.hook}`, '', `Escena 2 (3-10 s): ${variant.body[0]}`, '', `Escena 3 (10-20 s): ${variant.body[1]}`, '', `Escena 4 (20-30 s): ${variant.body[2]} Cierre y texto en pantalla: ${cta}`);
        } else if (formato === 'historia') {
          out.push(`Historia 1: ${variant.hook} (con encuesta o sticker de pregunta)`, '', `Historia 2: ${variant.body[0]}`, '', `Historia 3: ${variant.body[1]}`, '', `Historia 4: ${cta} con enlace o sticker de mensaje`);
        } else {
          out.push(`Gancho: ${variant.hook}`, '', 'Desarrollo:', ...variant.body.map((line) => `- ${line}`), '', `CTA: ${cta}`);
        }
        if (!['reel', 'historia'].includes(formato)) out.push('', `Hashtags sugeridos: ${hashtags.join(' ')}`);
        return out.join('\n');
      });
      const text = [
        `# 3 borradores para ${red} · ${marca}`,
        `Tema: ${tema} · Público: ${publico} · Tono: ${v.tono || 'cercano'}`,
        '',
        '> Borradores locales escritos con plantillas. Revísalos, adáptalos a tu voz de marca y publica manualmente.',
        '',
        ...blocks.flatMap((b, i) => (i ? ['', '---', ''] : []).concat([b])),
      ].join('\n');
      return { title: `3 borradores · ${red}`, text };
    },
  });

  register('hashtag-generator', {
    label: 'Generador de Hashtags', short: 'Sugiere hashtags por tema, nicho, ubicación y marca, sin consultar tendencias.', category: 'redes', icon: 'fa-hashtag',
    fields: [
      F('tema', 'Tema principal', 'text', '', { required: true, placeholder: 'Ej: mantenimiento de computadoras' }),
      F('publico', 'Público objetivo', 'text', '', { placeholder: 'Ej: empresas pequeñas' }),
      F('nicho', 'Nicho o sector', 'text', '', { placeholder: 'Ej: soporte técnico' }),
      F('ubicacion', 'Ciudad o región', 'text', '', { placeholder: 'Ej: Huancayo' }),
      F('marca', 'Marca o negocio', 'text', '', { placeholder: 'Ej: SBM TECH' }),
      F('red', 'Red social', 'select', 'instagram', { options: CANAL }),
    ],
    build(v) {
      const STOP = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'para', 'y', 'en', 'con', 'por', 'un', 'una', 'al', 'tu', 'su']);
      const words = (s) => trim(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w));
      const cap = (w) => w ? w[0].toUpperCase() + w.slice(1) : '';
      const tagify = (s, limit = 4) => {
        const ws = words(s).slice(0, limit);
        return ws.length ? `#${ws.map(cap).join('')}` : '';
      };
      const groups = {};
      const seen = new Set();
      const add = (group, tag) => {
        const clean = trim(tag);
        if (!clean || clean.length < 4 || clean.length > 34 || seen.has(clean.toLowerCase())) return;
        seen.add(clean.toLowerCase());
        if (!groups[group]) groups[group] = [];
        groups[group].push(clean);
      };
      const temaWords = words(v.tema).slice(0, 4);
      const base = tagify(v.tema, 4);
      add('Tema', base);
      if (temaWords.length > 1) {
        add('Tema', `#${cap(temaWords[0])}${cap(temaWords[1])}Tips`);
        add('Tema', `#Guia${cap(temaWords[0])}`);
      } else if (temaWords.length === 1) {
        add('Tema', `#${cap(temaWords[0])}Tips`);
        add('Tema', `#Guia${cap(temaWords[0])}`);
      }
      const pubWords = words(v.publico).slice(0, 2);
      if (pubWords.length && temaWords.length) add('Público', `#${cap(temaWords[0])}Para${pubWords.map(cap).join('')}`);
      if (trim(v.publico)) {
        add('Público', tagify(v.publico, 2));
      }
      if (trim(v.nicho)) {
        const nichoWords = words(v.nicho);
        add('Nicho', tagify(v.nicho, 3));
        if (temaWords.length && nichoWords.length) add('Nicho', `#${cap(temaWords[0])}${cap(nichoWords[0])}`);
        if (nichoWords.length) add('Nicho', `#${cap(nichoWords[0])}Peru`);
      }
      const locWords = words(v.ubicacion);
      if (locWords.length) {
        const city = cap(locWords[0]);
        add('Ubicación', `#${city}`);
        if (temaWords.length) add('Ubicación', `#${cap(temaWords[0])}${city}`);
        add('Ubicación', `#${city}Peru`);
        if (locWords.length > 1) add('Ubicación', `#${cap(words(v.ubicacion).join('').slice(0, 18))}`);
      }
      if (trim(v.marca)) {
        add('Marca', tagify(v.marca, 3));
        if (words(v.marca)[0]) add('Marca', `#${cap(words(v.marca)[0])}Peru`);
      }
      const redTag = RED_LABEL[v.red] ? `#${RED_LABEL[v.red].replace(/[^A-Za-z0-9]/g, '')}` : '';
      if (redTag) add('Plataforma', redTag);
      const groupLines = Object.entries(groups).map(([group, tags]) => `- ${group}: ${tags.join(' ')}`);
      const allTags = Object.values(groups).flat();
      const rows = Object.entries(groups).flatMap(([group, tags]) => tags.map((tag) => [group, tag]));
      const text = [
        '# Ideas de hashtags',
        `Tema: ${trim(v.tema)}${trim(v.ubicacion) ? ` · Ubicación: ${trim(v.ubicacion)}` : ''}`,
        '',
        '> Sugerencias locales basadas en las palabras que ingresaste. No se consultan tendencias, volúmenes de búsqueda ni hashtags bloqueados.',
        '',
        ...groupLines,
        '',
        `Total de ideas: ${allTags.length}. Elige entre 5 y 8 hashtags realmente relacionados con cada publicación y varíalos con el tiempo. Evita hashtags engañosos, repetidos en exceso o ajenos al tema.`,
      ].join('\n');
      return {
        title: 'Ideas de hashtags',
        text,
        csv: csv(['Grupo', 'Hashtag'], rows),
        csvName: 'hashtags.csv',
      };
    },
  });
})();
