(function () {
  'use strict';
  const root = document.getElementById('toolRoot');
  if (!root || !window.SBM) return;
  const { escape: esc } = SBM;
  const DRAFT_KEY = 'sbm_promptia_v2';
  const HISTORY_KEY = 'sbm_promptia_history_v1';
  const MAX_HISTORY = 12;

  const F = (key, label, type = 'text', def = '', extra = {}) => ({ key, label, type, def, ...extra });

  const TONE_OPTIONS = [
    ['claro', 'Claro y directo'],
    ['profesional', 'Profesional y formal'],
    ['cercano', 'Cercano y amable'],
    ['tecnico', 'Técnico y preciso'],
    ['comercial', 'Comercial y persuasivo'],
    ['academico', 'Académico y ordenado'],
  ];

  const CATEGORIES = {
    general: {
      label: 'Uso general', icon: 'fa-comment-dots', hint: 'Cualquier tarea de redacción, análisis u organización.',
      roleDef: 'Asistente experto en organizar información y redactar con claridad.',
      fields: [
        F('rol', 'Rol que debe asumir el asistente', 'text', 'Asistente experto en organizar información y redactar con claridad.', { full: true }),
        F('objetivo', 'Objetivo de la tarea', 'textarea', '', { required: true, full: true, rows: 3, placeholder: 'Ej: Redactar un correo para pedir una cotización de materiales de construcción.' }),
        F('contexto', 'Contexto y datos disponibles', 'textarea', '', { full: true, rows: 3, placeholder: 'Describe el público, la situación, lo que ya tienes y lo que no debes inventar.' }),
        F('publico', 'Público destinatario', 'text', '', { placeholder: 'Ej: proveedores locales de Huancayo' }),
        F('tono', 'Tono', 'select', 'claro', { options: TONE_OPTIONS }),
        F('formato', 'Formato de salida', 'select', 'lista', { options: [['lista', 'Lista de puntos'], ['parrafos', 'Párrafos breves'], ['tabla', 'Tabla comparativa'], ['json', 'JSON estructurado'], ['guion', 'Guion o esquema']] }),
        F('restricciones', 'Restricciones y lo que debe evitar', 'textarea', '', { full: true, rows: 2, placeholder: 'Ej: máximo 150 palabras, sin tecnicismos, no inventar precios.' }),
      ],
      build(v) {
        return {
          objective: v.objetivo,
          instructions: [
            'Entrega una primera versión completa y lista para revisar.',
            'Si falta información esencial, indica los supuestos usados al final en lugar de inventar datos.',
            'Organiza las ideas con jerarquía y elimina relleno.',
          ],
          format: formatHint(v.formato),
        };
      },
    },
    seo: {
      label: 'SEO', icon: 'fa-magnifying-glass-chart', hint: 'Contenido, títulos y meta descripciones para buscar en Google.',
      roleDef: 'Especialista en SEO de contenidos con enfoque en utilidad para la persona que busca.',
      fields: [
        F('rol', 'Rol del asistente', 'text', 'Especialista en SEO de contenidos con enfoque en utilidad para la persona que busca.', { full: true }),
        F('tema', 'Tema o página', 'text', '', { required: true, placeholder: 'Ej: mantenimiento preventivo de computadoras para empresas' }),
        F('keyword', 'Palabra clave principal', 'text', '', { placeholder: 'Ej: mantenimiento de computadoras' }),
        F('publico', 'Público y país', 'text', 'Perú', {}),
        F('intencion', 'Intención de búsqueda', 'select', 'informacional', { options: [['informacional', 'Informacional (aprender)'], ['comercial', 'Comercial (comparar)'], ['transaccional', 'Transaccional (comprar/contratar)'], ['local', 'Local (cerca de mí)']] }),
        F('formato', 'Entregable', 'select', 'esquema', { options: [['esquema', 'Esquema de artículo con H2/H3'], ['articulo', 'Artículo completo'], ['metas', 'Títulos y meta descripciones'], ['auditoria', 'Revisión de contenido existente']] }),
        F('contexto', 'Contexto, servicios o datos propios', 'textarea', '', { full: true, rows: 3, placeholder: 'Describe la empresa, la oferta real y lo que diferencia la página.' }),
        F('restricciones', 'Restricciones', 'textarea', 'No inventes datos, cifras, estudios ni testimonios. No prometas primeros puestos en buscadores.', { full: true, rows: 2 }),
      ],
      build(v) {
        const intenciones = { informacional: 'resolver una duda o aprender', comercial: 'comparar opciones antes de decidir', transaccional: 'contratar o comprar', local: 'encontrar un proveedor cercano' };
        return {
          objective: `Preparar ${formatLabel(v.formato).toLowerCase()} sobre «${v.tema}»${v.keyword ? ` para la palabra clave «${v.keyword}»` : ''}.`,
          instructions: [
            `La intención de búsqueda es ${intenciones[v.intencion] || 'informacional'}; adapta el enfoque, los títulos y la llamada a la acción a esa intención.`,
            'Propón una estructura con encabezados jerárquicos (H1, H2, H3) y explica en una línea la idea de cada sección.',
            'Incluye preguntas frecuentes basadas en dudas reales del público y sugerencias de enlaces internos genéricos.',
            'Redacta una meta descripción y un title alternativos dentro de los límites recomendados.',
            'Marca explícitamente cualquier dato que deba verificarse antes de publicar.',
          ],
          format: formatHint(v.formato),
        };
      },
    },
    marketing: {
      label: 'Marketing', icon: 'fa-bullhorn', hint: 'Campañas, emails, anuncios y propuestas comerciales.',
      roleDef: 'Estratega de marketing digital orientado a resultados medibles y mensajes honestos.',
      fields: [
        F('rol', 'Rol del asistente', 'text', 'Estratega de marketing digital orientado a resultados medibles y mensajes honestos.', { full: true }),
        F('producto', 'Producto o servicio', 'text', '', { required: true, placeholder: 'Ej: sistema de inventario para bodegas' }),
        F('objetivo', 'Objetivo de la campaña', 'text', '', { required: true, placeholder: 'Ej: conseguir 20 demostraciones en 30 días' }),
        F('publico', 'Público objetivo', 'text', '', { placeholder: 'Ej: dueños de bodegas en Huancayo' }),
        F('canal', 'Canal principal', 'select', 'email', { options: [['email', 'Email'], ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn'], ['whatsapp', 'WhatsApp'], ['tiktok', 'TikTok'], ['blog', 'Blog / SEO']] }),
        F('oferta', 'Oferta, precio o condición real', 'text', '', { placeholder: 'Ej: instalación desde S/ 990, incluye capacitación' }),
        F('tono', 'Tono', 'select', 'comercial', { options: TONE_OPTIONS }),
        F('formato', 'Entregable', 'select', 'campana', { options: [['campana', 'Plan de campaña'], ['anuncios', '3 variantes de anuncio'], ['email', 'Secuencia de 3 correos'], ['contenido', 'Calendario de contenidos']] }),
        F('contexto', 'Contexto adicional', 'textarea', '', { full: true, rows: 2 }),
        F('restricciones', 'Restricciones y claims prohibidos', 'textarea', 'No inventes precios, testimonios, descuentos ni resultados garantizados. Evita promesas absolutas.', { full: true, rows: 2 }),
      ],
      build(v) {
        const canal = v.canal ? formatLabel(v.canal).toLowerCase() : 'el canal elegido';
        return {
          objective: `Diseñar ${formatLabel(v.formato).toLowerCase()} para «${v.producto}» enfocada en: ${v.objetivo}.`,
          instructions: [
            `Propón mensajes adecuados para ${canal} y el público indicado.`,
            'Incluye una promesa concreta, beneficios respaldados por la oferta real y una llamada a la acción clara.',
            'Añade una forma sencilla de medir el resultado (indica qué métricas revisar y con qué frecuencia).',
            'Presenta el contenido listo para copiar, editarlo y publicarlo; no supongas acceso a cuentas ni herramientas.',
          ],
          format: formatHint(v.formato),
        };
      },
    },
    programacion: {
      label: 'Programación', icon: 'fa-code', hint: 'Código, revisión, pruebas y documentación técnica.',
      roleDef: 'Desarrollador de software senior que prioriza código legible, seguro y fácil de mantener.',
      fields: [
        F('rol', 'Rol del asistente', 'text', 'Desarrollador de software senior que prioriza código legible, seguro y fácil de mantener.', { full: true }),
        F('lenguaje', 'Lenguaje y versión', 'text', 'JavaScript (ES2022)', { placeholder: 'Ej: Python 3.12, PHP 8.2' }),
        F('entorno', 'Framework, librerías o entorno', 'text', '', { placeholder: 'Ej: navegador sin dependencias, Node.js, Supabase' }),
        F('tarea', 'Tarea o problema a resolver', 'textarea', '', { required: true, full: true, rows: 3, placeholder: 'Describe entrada, comportamiento esperado, errores actuales y restricciones.' }),
        F('formato', 'Entregable', 'select', 'codigo', { options: [['codigo', 'Código completo + explicación breve'], ['revision', 'Revisión y corrección de código'], ['pruebas', 'Casos de prueba'], ['diseno', 'Diseño técnico paso a paso'], ['sql', 'Consulta o migración SQL']] }),
        F('contexto', 'Código, error o datos de entrada', 'textarea', '', { full: true, rows: 3, placeholder: 'Pega solo el fragmento necesario. No incluyas claves, tokens ni datos personales reales.' }),
        F('restricciones', 'Restricciones técnicas', 'textarea', 'No uses librerías no indicadas. Señala complejidad, validaciones y casos límite. No inventes APIs.', { full: true, rows: 2 }),
      ],
      build(v) {
        return {
          objective: `Resolver la siguiente tarea de desarrollo: ${v.tarea}`,
          instructions: [
            `Usa ${v.lenguaje || 'el lenguaje indicado'}${v.entorno ? ` en el entorno ${v.entorno}` : ''}.`,
            'Explica primero los supuestos y el enfoque en pocas líneas, luego entrega la solución completa.',
            'Incluye validación de entradas, manejo de errores y casos límite relevantes.',
            'No pidas ni incluyas claves, contraseñas o datos personales reales.',
            'Cierra indicando cómo probar el resultado y qué limitaciones tiene.',
          ],
          format: formatHint(v.formato),
        };
      },
    },
    redes: {
      label: 'Redes sociales', icon: 'fa-share-nodes', hint: 'Publicaciones, guiones cortos y calendarios por plataforma.',
      roleDef: 'Community manager con experiencia en contenido orgánico para marcas pequeñas.',
      fields: [
        F('rol', 'Rol del asistente', 'text', 'Community manager con experiencia en contenido orgánico para marcas pequeñas.', { full: true }),
        F('tema', 'Tema o publicación', 'text', '', { required: true, placeholder: 'Ej: cómo elegir un sistema de facturación para una mype' }),
        F('red', 'Red social', 'select', 'instagram', { options: [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok'], ['linkedin', 'LinkedIn'], ['whatsapp', 'WhatsApp / Estados'], ['x', 'X (Twitter)']] }),
        F('formato', 'Formato', 'select', 'post', { options: [['post', 'Publicación con texto y CTA'], ['carrusel', 'Carrusel con diapositivas'], ['reel', 'Guion de video corto'], ['historia', 'Historia interactiva'], ['hilo', 'Hilo o secuencia']] }),
        F('publico', 'Público', 'text', '', { placeholder: 'Ej: emprendedores de Huancayo' }),
        F('tono', 'Tono', 'select', 'cercano', { options: TONE_OPTIONS }),
        F('cta', 'Llamada a la acción', 'text', '', { placeholder: 'Ej: escríbenos por WhatsApp' }),
        F('contexto', 'Contexto de marca', 'textarea', '', { full: true, rows: 2, placeholder: 'Qué hace la marca, qué la diferencia y qué no debe decir.' }),
        F('restricciones', 'Restricciones', 'textarea', 'Sin promesas exageradas ni datos inventados. Incluye texto alternativo para imágenes cuando aplique.', { full: true, rows: 2 }),
      ],
      build(v) {
        return {
          objective: `Crear ${formatLabel(v.formato).toLowerCase()} para ${formatLabel(v.red)} sobre «${v.tema}».`,
          instructions: [
            'Abre con un gancho breve y concreto; evita frases genéricas como «¿Sabías que...?».',
            'Desarrolla una idea principal con ejemplos útiles y lenguaje natural para la plataforma.',
            'Cierra con la llamada a la acción indicada o una versión mejorada de esta.',
            'Sugiere hashtags relevantes (máximo 8) solo si son útiles para la plataforma.',
            'Entrega el texto listo para publicar y una indicación breve de la imagen o video que lo acompaña.',
          ],
          format: formatHint(v.formato),
        };
      },
    },
    negocios: {
      label: 'Negocios', icon: 'fa-briefcase', hint: 'Planes, propuestas, análisis y decisiones para mypes.',
      roleDef: 'Consultor de negocios práctico, enfocado en mypes peruanas y decisiones con recursos limitados.',
      fields: [
        F('rol', 'Rol del asistente', 'text', 'Consultor de negocios práctico, enfocado en mypes peruanas y decisiones con recursos limitados.', { full: true }),
        F('negocio', 'Nombre o tipo de negocio', 'text', '', { required: true, placeholder: 'Ej: servicio técnico de computadoras' }),
        F('reto', 'Reto u objetivo', 'textarea', '', { required: true, full: true, rows: 3, placeholder: 'Ej: aumentar la recompra de clientes actuales en 3 meses sin gastar más en publicidad.' }),
        F('contexto', 'Contexto: recursos, equipo, números disponibles', 'textarea', '', { full: true, rows: 3, placeholder: 'Indica presupuesto, tiempo, capacidad y datos reales del negocio.' }),
        F('publico', 'Cliente objetivo', 'text', '', { placeholder: 'Ej: pequeñas empresas de Huancayo' }),
        F('formato', 'Entregable', 'select', 'plan', { options: [['plan', 'Plan de acción de 30/60/90 días'], ['analisis', 'Análisis con opciones y riesgos'], ['propuesta', 'Propuesta comercial breve'], ['entrevista', 'Preguntas guía para decidir']] }),
        F('restricciones', 'Restricciones y supuestos', 'textarea', 'Distingue supuestos de hechos. No prometas rentabilidad garantizada. Prioriza acciones de bajo costo.', { full: true, rows: 2 }),
      ],
      build(v) {
        return {
          objective: `Ayudar a resolver este reto de «${v.negocio}»: ${v.reto}`,
          instructions: [
            'Formula entre 2 y 3 supuestos clave antes de recomendar; pide validarlos si son decisivos.',
            'Propón acciones concretas, ordenadas por impacto y esfuerzo, con responsable sugerido y métrica de control.',
            'Incluye riesgos previsibles y una alternativa más conservadora.',
            'No inventes cifras del negocio: usa solo los datos aportados y marca los cálculos como estimaciones.',
          ],
          format: formatHint(v.formato),
        };
      },
    },
    educacion: {
      label: 'Educación', icon: 'fa-graduation-cap', hint: 'Clases, materiales de estudio, evaluaciones y explicaciones.',
      roleDef: 'Diseñador instruccional que explica con ejemplos y verifica la comprensión paso a paso.',
      fields: [
        F('rol', 'Rol del asistente', 'text', 'Diseñador instruccional que explica con ejemplos y verifica la comprensión paso a paso.', { full: true }),
        F('tema', 'Tema de la clase o material', 'text', '', { required: true, placeholder: 'Ej: fórmulas básicas en hojas de cálculo' }),
        F('nivel', 'Nivel del estudiante', 'select', 'principiante', { options: [['principiante', 'Principiante'], ['intermedio', 'Intermedio'], ['avanzado', 'Avanzado'], ['docente', 'Material para docentes']] }),
        F('duracion', 'Duración o extensión', 'text', '45 minutos', {}),
        F('objetivo', 'Objetivo de aprendizaje', 'text', '', { placeholder: 'Ej: aplicar suma y promedio en un caso real' }),
        F('formato', 'Entregable', 'select', 'plan', { options: [['plan', 'Plan de clase'], ['explicacion', 'Explicación con ejemplos'], ['quiz', 'Cuestionario con respuestas'], ['resumen', 'Resumen y mapa de conceptos'], ['actividad', 'Actividad práctica evaluable']] }),
        F('contexto', 'Contexto o recursos disponibles', 'textarea', '', { full: true, rows: 2, placeholder: 'Ej: aula con laptop y proyector, sin internet estable.' }),
        F('restricciones', 'Restricciones', 'textarea', 'Usa lenguaje claro, ejemplos locales y sin contenido inventado. Incluye criterios de evaluación cuando aplique.', { full: true, rows: 2 }),
      ],
      build(v) {
        return {
          objective: `Crear ${formatLabel(v.formato).toLowerCase()} sobre «${v.tema}» para nivel ${formatLabel(v.nivel).toLowerCase()}${v.duracion ? `, con extensión aproximada de ${v.duracion}` : ''}.`,
          instructions: [
            'Define un objetivo observable al inicio y verifica la comprensión con una pregunta o actividad breve.',
            'Explica cada concepto con un ejemplo cotidiano y, si hay errores comunes, menciónalos.',
            'Divide el contenido en pasos numerados o secciones con títulos claros.',
            'No supongas acceso a herramientas que no se indicaron en el contexto.',
          ],
          format: formatHint(v.formato),
        };
      },
    },
    personalizado: {
      label: 'Personalizado', icon: 'fa-sliders', hint: 'Construye el prompt desde cero con tus propias secciones.',
      roleDef: '',
      fields: [
        F('rol', 'Rol del asistente', 'text', '', { full: true, placeholder: 'Ej: editora de textos corporativos' }),
        F('objetivo', 'Instrucción principal', 'textarea', '', { required: true, full: true, rows: 3, placeholder: 'Describe exactamente qué quieres que haga el asistente.' }),
        F('contexto', 'Contexto', 'textarea', '', { full: true, rows: 3, placeholder: 'Información necesaria, antecedentes y límites del caso.' }),
        F('pasos', 'Pasos o método deseado', 'textarea', '', { full: true, rows: 3, placeholder: 'Ej: 1) resumir el caso, 2) proponer tres alternativas, 3) recomendar una.' }),
        F('formato', 'Formato de salida', 'text', 'Explica tus respuestas en párrafos breves con títulos.', { full: true }),
        F('restricciones', 'Restricciones y qué evitar', 'textarea', '', { full: true, rows: 2, placeholder: 'Lo que el asistente no debe hacer o incluir.' }),
        F('criterios', 'Criterios para revisar la respuesta', 'textarea', '', { full: true, rows: 2, placeholder: 'Ej: que use solo la información dada y señale lo que falta.' }),
      ],
      build(v) {
        const pasos = String(v.pasos || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
        return {
          objective: v.objetivo,
          instructions: pasos.length ? pasos : [
            'Presenta primero los supuestos necesarios y luego desarrolla la respuesta.',
            'Señala al final qué información falta o conviene verificar antes de usar el resultado.',
          ],
          format: String(v.formato || '').trim() || 'Párrafos breves con títulos y una lista final de siguientes pasos.',
        };
      },
    },
  };

  const FORMAT_HINTS = {
    lista: 'Lista numerada con puntos concretos; añade una frase de cierre con el siguiente paso.',
    parrafos: 'Párrafos breves con títulos; máximo 6 párrafos.',
    tabla: 'Tabla en Markdown con columnas claras y una recomendación final.',
    json: 'JSON válido con claves descriptivas; sin texto adicional fuera del JSON.',
    guion: 'Guion con secciones, tiempos aproximados y notas de apoyo.',
    esquema: 'Esquema con H1, H2, H3, una línea de idea por sección, meta título y meta descripción.',
    articulo: 'Artículo completo en Markdown con título, subtítulos, ejemplos y preguntas frecuentes.',
    metas: 'Tres propuestas de título/meta descripción con su conteo de caracteres.',
    auditoria: 'Diagnóstico por puntos (qué está bien, qué falta, prioridad) y correcciones sugeridas.',
    campana: 'Plan con objetivo, mensaje, piezas por fase, calendario básico y métricas de control.',
    anuncios: 'Tres variantes de anuncio con gancho, texto principal, titular y llamada a la acción.',
    email: 'Tres correos: bienvenida, valor y cierre; con asunto y preencabezado.',
    contenido: 'Calendario en tabla con día, formato, idea, gancho y llamada a la acción.',
    post: 'Texto de publicación, llamada a la acción y hashtags opcionales.',
    carrusel: 'Portada + 5 diapositivas con título y una idea breve por lámina, más CTA.',
    reel: 'Guion por escenas: tiempo, imagen/acción, texto en pantalla y voz en off.',
    historia: 'Secuencia de 3 a 5 historias con encuesta o pregunta interactiva.',
    hilo: 'Hilo numerado de 5 a 8 publicaciones, cada una con una idea.',
    plan: 'Plan con objetivo, acciones por semana, responsables y métricas.',
    analisis: 'Análisis con contexto, opciones, ventajas/riesgos y recomendación.',
    propuesta: 'Propuesta breve: problema, solución, alcance, precio o inversión y siguiente paso.',
    entrevista: 'Preguntas guía agrupadas por tema y cómo interpretar las respuestas.',
    explicacion: 'Explicación con ejemplo inicial, pasos, ejemplo resuelto y error común.',
    quiz: 'Cuestionario de 5 a 10 preguntas con respuesta correcta y justificación breve.',
    resumen: 'Resumen con ideas clave, definiciones y mapa jerárquico de conceptos.',
    actividad: 'Actividad con instrucciones, entregable, tiempo estimado y rúbrica simple.',
    codigo: 'Código completo en un bloque, explicación breve de decisiones y cómo probarlo.',
    revision: 'Lista de hallazgos priorizados (crítico, medio, menor) y versión corregida.',
    pruebas: 'Tabla de casos (entrada, resultado esperado, tipo) y código de prueba sugerido.',
    diseno: 'Diseño paso a paso: componentes, datos, flujo, errores y plan de implementación.',
    sql: 'Consulta SQL comentada, supuestos del esquema y notas de rendimiento.',
  };
  function formatHint(format) { return FORMAT_HINTS[format] || format || 'Texto claro y organizado.'; }
  function formatLabel(value) {
    const map = {
      general: 'Uso general', seo: 'SEO', marketing: 'Marketing', programacion: 'Programación', redes: 'Redes sociales',
      negocios: 'Negocios', educacion: 'Educación', personalizado: 'Personalizado',
      email: 'Email', facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', whatsapp: 'WhatsApp', tiktok: 'TikTok', blog: 'Blog', x: 'X (Twitter)',
      campana: 'Plan de campaña', anuncios: 'Tres variantes de anuncio', contenido: 'Calendario de contenidos',
      esquema: 'Esquema de artículo', articulo: 'Artículo completo', metas: 'Metas y títulos', auditoria: 'Auditoría de contenido',
      post: 'Publicación', carrusel: 'Carrusel', reel: 'Guion de video corto', historia: 'Historia interactiva', hilo: 'Hilo',
      plan: 'Plan de acción', analisis: 'Análisis de opciones', propuesta: 'Propuesta comercial', entrevista: 'Entrevista guía',
      explicacion: 'Explicación con ejemplos', quiz: 'Cuestionario', resumen: 'Resumen y mapa de conceptos', actividad: 'Actividad práctica',
      codigo: 'Código y explicación', revision: 'Revisión de código', pruebas: 'Casos de prueba', diseno: 'Diseño técnico', sql: 'SQL',
      principiante: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado', docente: 'Docente',
      claro: 'Claro y directo', profesional: 'Profesional y formal', cercano: 'Cercano y amable', tecnico: 'Técnico y preciso', comercial: 'Comercial y persuasivo', academico: 'Académico y ordenado',
      informacional: 'Informacional', comercialB: 'Comercial', transaccional: 'Transaccional', local: 'Local',
      lista: 'Lista de puntos', parrafos: 'Párrafos breves', tabla: 'Tabla comparativa', json: 'JSON estructurado', guion: 'Guion o esquema',
    };
    return map[value] || value || '';
  }

  function defaultCategoryValues(id) {
    const cat = CATEGORIES[id];
    const vals = {};
    cat.fields.forEach((field) => {
      vals[field.key] = field.type === 'checkbox' ? Boolean(field.def) : field.def == null ? '' : String(field.def);
    });
    return vals;
  }
  function defaultState() {
    const data = {};
    Object.keys(CATEGORIES).forEach((id) => { data[id] = defaultCategoryValues(id); });
    return { category: 'general', data };
  }

  let state = defaultState();
  const saved = SBM.store.get(DRAFT_KEY, null);
  if (saved && typeof saved === 'object') {
    if (CATEGORIES[saved.category]) state.category = saved.category;
    Object.keys(CATEGORIES).forEach((id) => {
      if (!saved.data || !saved.data[id] || typeof saved.data[id] !== 'object') return;
      Object.keys(state.data[id]).forEach((key) => {
        if (saved.data[id][key] !== undefined) state.data[id][key] = String(saved.data[id][key]);
      });
    });
  }
  const saveDraft = SBM.debounce(() => SBM.store.set(DRAFT_KEY, state), 250);

  let history = SBM.store.get(HISTORY_KEY, []);
  if (!Array.isArray(history)) history = [];
  let lastResult = null;

  function buildPrompt(categoryId, values) {
    const cat = CATEGORIES[categoryId];
    const built = cat.build(values);
    const role = String(values.rol || cat.roleDef || '').trim();
    const objective = String(built.objective || '').trim();
    const contextLines = [];
    if (values.contexto && values.contexto.trim()) contextLines.push(values.contexto.trim());
    if (values.publico && values.publico.trim()) contextLines.push(`Público destinatario: ${values.publico.trim()}.`);
    if (categoryId === 'seo') {
      if (values.tema) contextLines.unshift(`Página o tema: ${String(values.tema).trim()}.`);
      if (values.keyword) contextLines.push(`Palabra clave principal: «${String(values.keyword).trim()}».`);
      contextLines.push(`Intención de búsqueda: ${formatLabel(values.intencion === 'comercial' ? 'comercialB' : values.intencion) || values.intencion}.`);
    }
    if (categoryId === 'marketing') {
      if (values.producto) contextLines.unshift(`Producto o servicio: ${String(values.producto).trim()}.`);
      if (values.oferta) contextLines.push(`Oferta real: ${String(values.oferta).trim()}.`);
      if (values.canal) contextLines.push(`Canal: ${formatLabel(values.canal)}.`);
    }
    if (categoryId === 'programacion') {
      if (values.lenguaje) contextLines.unshift(`Lenguaje/versión: ${String(values.lenguaje).trim()}.`);
      if (values.entorno) contextLines.push(`Entorno o librerías: ${String(values.entorno).trim()}.`);
      if (values.contexto) contextLines.push(String(values.contexto).trim());
    }
    if (categoryId === 'redes') {
      if (values.tema) contextLines.unshift(`Tema: ${String(values.tema).trim()}.`);
      if (values.red) contextLines.push(`Red social: ${formatLabel(values.red)}.`);
      if (values.formato) contextLines.push(`Formato: ${formatLabel(values.formato)}.`);
      if (values.cta) contextLines.push(`Llamada a la acción sugerida: ${String(values.cta).trim()}.`);
    }
    if (categoryId === 'negocios') {
      if (values.negocio) contextLines.unshift(`Negocio: ${String(values.negocio).trim()}.`);
    }
    if (categoryId === 'educacion') {
      if (values.tema) contextLines.unshift(`Tema: ${String(values.tema).trim()}.`);
      if (values.nivel) contextLines.push(`Nivel: ${formatLabel(values.nivel)}.`);
      if (values.duracion) contextLines.push(`Duración o extensión: ${String(values.duracion).trim()}.`);
      if (values.objetivo) contextLines.push(`Objetivo de aprendizaje: ${String(values.objetivo).trim()}.`);
    }
    const restrictions = String(values.restricciones || '').trim();
    const criteria = String(values.criterios || (categoryId === 'personalizado' ? '' : 'Revisa que la respuesta cumpla el objetivo, use solo la información aportada y señale lo que falta.')).trim();
    const tone = values.tono ? `Tono: ${formatLabel(values.tono)}.` : '';
    if (tone) contextLines.push(tone);
    const lines = [];
    lines.push(`# ${cat.label} · Plantilla de prompt`);
    lines.push('> Plantilla generada localmente con PROMPTIA. No es una respuesta de IA: cópiala en el asistente que elijas y ajústala.');
    lines.push('');
    lines.push('## Rol');
    lines.push(role || 'Actúa como un profesional experimentado en la materia descrita.');
    lines.push('');
    lines.push('## Objetivo');
    lines.push(objective);
    lines.push('');
    lines.push('## Contexto');
    if (contextLines.length) contextLines.forEach((line) => lines.push(`- ${line}`));
    else lines.push('- Sin contexto adicional; indica los supuestos que necesites antes de responder.');
    lines.push('');
    lines.push('## Instrucciones');
    built.instructions.forEach((line, i) => lines.push(`${i + 1}. ${line}`));
    lines.push('');
    lines.push('## Formato de salida');
    lines.push(built.format || 'Texto claro y organizado.');
    lines.push('');
    lines.push('## Restricciones');
    if (restrictions) restrictions.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).forEach((line) => lines.push(`- ${line.replace(/^[-•]\s*/, '')}`));
    else lines.push('- No inventes datos, cifras, fuentes ni experiencias.');
    lines.push('- Si falta información clave, indícalo explícitamente antes de asumir.');
    lines.push('');
    lines.push('## Criterios para revisar la respuesta');
    if (criteria) criteria.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).forEach((line) => lines.push(`- ${line.replace(/^[-•]\s*/, '')}`));
    else lines.push('- Verifica que la respuesta sea aplicable y esté basada en la información dada.');
    return lines.join('\n');
  }

  function validate(categoryId, values) {
    const cat = CATEGORIES[categoryId];
    const missing = cat.fields.filter((field) => field.required && !String(values[field.key] == null ? '' : values[field.key]).trim());
    return missing.length ? `Completa: ${missing.map((f) => f.label.toLowerCase()).join(', ')}.` : '';
  }

  function updateOutput() {
    const output = root.querySelector('#promptOutput');
    const meta = root.querySelector('#promptMeta');
    const error = validate(state.category, state.data[state.category]);
    if (!output) return;
    if (error) {
      lastResult = null;
      output.textContent = `Completa el formulario para armar el prompt.\n\n${error}`;
      if (meta) meta.textContent = 'Faltan datos obligatorios.';
      root.querySelectorAll('[data-action="copy-output"], [data-action="download"], [data-action="print"], [data-action="save-history"]').forEach((b) => { b.disabled = true; });
      return;
    }
    const text = buildPrompt(state.category, state.data[state.category]);
    lastResult = { category: state.category, label: CATEGORIES[state.category].label, text, date: new Date().toISOString() };
    output.textContent = text;
    const words = text.split(/\s+/).filter(Boolean).length;
    if (meta) meta.textContent = `${text.length} caracteres · ${words} palabras`;
    root.querySelectorAll('[data-action="copy-output"], [data-action="download"], [data-action="print"], [data-action="save-history"]').forEach((b) => { b.disabled = false; });
  }

  function renderHistory() {
    const wrap = root.querySelector('#promptHistory');
    if (!wrap) return;
    const action = root.querySelector('#promptHistoryAction');
    if (action) action.innerHTML = history.length ? '<button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="clear-history"><i class="fa-solid fa-trash-can"></i> Vaciar</button>' : '';
    if (!history.length) {
      wrap.innerHTML = '<p class="sbm-empty"><i class="fa-solid fa-clock-rotate-left"></i>Aún no guardaste prompts en este dispositivo.</p>';
      return;
    }
    wrap.innerHTML = history.map((item, index) => `<div class="sbm-list-item">
      <div class="sbm-grow"><strong>${esc(item.label || 'Prompt')}</strong><small>${esc(SBM.formatDate(item.date))} · ${esc(String(item.text || '').slice(0, 90))}${String(item.text || '').length > 90 ? '…' : ''}</small></div>
      <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-history-load="${index}">Cargar</button>
      <button type="button" class="sbm-mini-btn sbm-danger" data-history-remove="${index}" aria-label="Eliminar del historial" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
    </div>`).join('');
  }

  function loadHistory(index) {
    const item = history[index];
    if (!item || !CATEGORIES[item.category]) return;
    const values = defaultCategoryValues(item.category);
    if (item.values && typeof item.values === 'object') {
      Object.keys(values).forEach((key) => {
        if (item.values[key] !== undefined) values[key] = String(item.values[key]);
      });
    }
    state.category = item.category;
    state.data[item.category] = values;
    saveDraft();
    renderForm();
    updateOutput();
    SBM.toast('Prompt cargado desde el historial.', 'ok');
  }

  function fieldHtml(field, value) {
    const full = field.full ? ' sbm-full' : '';
    const id = `pr_${state.category}_${field.key}`;
    const req = field.required ? ' *' : '';
    if (field.type === 'checkbox') {
      return `<label class="sbm-check${full}"><input type="checkbox" id="${id}" data-field="${field.key}"${value ? ' checked' : ''}> ${esc(field.label)}</label>`;
    }
    if (field.type === 'textarea') {
      return `<label class="sbm-field${full}">${esc(field.label)}${req}<textarea class="sbm-textarea" id="${id}" rows="${field.rows || 3}" data-field="${field.key}" placeholder="${esc(field.placeholder || '')}">${esc(value)}</textarea></label>`;
    }
    if (field.type === 'select') {
      return `<label class="sbm-field${full}">${esc(field.label)}${req}<select class="sbm-select" id="${id}" data-field="${field.key}">${(field.options || []).map(([val, text]) => `<option value="${esc(val)}"${String(value) === String(val) ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
    }
    return `<label class="sbm-field${full}">${esc(field.label)}${req}<input class="sbm-input" id="${id}" type="${field.type || 'text'}" data-field="${field.key}" value="${esc(value)}" placeholder="${esc(field.placeholder || '')}"></label>`;
  }

  function renderForm() {
    const cat = CATEGORIES[state.category];
    const values = state.data[state.category];
    const form = root.querySelector('#promptForm');
    const hint = root.querySelector('#promptHint');
    const label = root.querySelector('#promptLabel');
    const outLabel = root.querySelector('#promptOutputLabel');
    if (label) label.textContent = cat.label;
    if (outLabel) outLabel.textContent = cat.label;
    if (hint) hint.textContent = cat.hint;
    if (form) form.innerHTML = cat.fields.map((field) => fieldHtml(field, values[field.key])).join('');
    root.querySelectorAll('[data-category]').forEach((btn) => {
      const active = btn.dataset.category === state.category;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    updateOutput();
  }

  function renderShell() {
    root.innerHTML = `
      <div class="sbm-stack">
        <section class="sbm-panel">
          <div class="sbm-panel-head"><div><h2><span class="sbm-step">1</span> Elige el tipo de instrucción</h2><p>Cada categoría ajusta los campos y las instrucciones sugeridas.</p></div></div>
          <div class="sbm-cards" role="group" aria-label="Categorías de prompt">
            ${Object.entries(CATEGORIES).map(([id, c]) => `<button type="button" class="sbm-card-option${state.category === id ? ' is-active' : ''}" data-category="${id}" aria-pressed="${state.category === id ? 'true' : 'false'}">
              <i class="fa-solid ${c.icon}" aria-hidden="true"></i><strong>${esc(c.label)}</strong><small>${esc(c.hint)}</small>
            </button>`).join('')}
          </div>
        </section>

        <div class="sbm-layout sbm-layout-wide">
          <section class="sbm-panel">
            <div class="sbm-panel-head"><div><h2><span class="sbm-step">2</span> Completa el contexto</h2><p id="promptHint"></p></div><span class="sbm-chip" id="promptLabel"></span></div>
            <div id="promptForm" class="sbm-form-grid"></div>
            <div class="sbm-row sbm-mt">
              <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-action="build"><i class="fa-solid fa-wand-magic-sparkles"></i> Actualizar prompt</button>
              <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="reset-prompt"><i class="fa-solid fa-eraser"></i> Limpiar campos</button>
            </div>
            <p class="sbm-app-footer-note">Los campos con * son obligatorios. Tus datos quedan solo en este navegador. No pegues secretos, contraseñas ni datos personales sensibles.</p>
          </section>

          <aside class="sbm-sticky">
            <section class="sbm-panel">
              <div class="sbm-panel-head">
                <div><h2><span class="sbm-step">3</span> Prompt listo para copiar</h2><p id="promptMeta">Completa el formulario.</p></div>
                <span class="sbm-chip sbm-chip-accent" id="promptOutputLabel">Uso general</span>
              </div>
              <pre class="sbm-output" id="promptOutput" tabindex="0" aria-live="polite"></pre>
              <div class="sbm-row sbm-mt">
                <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-action="copy-output" disabled><i class="fa-solid fa-copy"></i> Copiar</button>
                <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="download" disabled><i class="fa-solid fa-download"></i> .md</button>
                <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="print" disabled><i class="fa-solid fa-print"></i> Imprimir</button>
                <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="save-history" disabled><i class="fa-solid fa-bookmark"></i> Guardar</button>
              </div>
              <p class="sbm-app-footer-note">PROMPTIA solo arma la instrucción. No se conecta a ningún modelo de IA ni genera respuestas. Revisa el resultado del asistente antes de usarlo.</p>
            </section>
            <section class="sbm-panel sbm-mt">
              <div class="sbm-panel-head"><div><h3>Historial local</h3><p>Últimos prompts guardados en este navegador.</p></div><span id="promptHistoryAction"></span></div>
              <div id="promptHistory" class="sbm-list"></div>
            </section>
          </aside>
        </div>
      </div>`;
    renderForm();
    renderHistory();
  }

  root.addEventListener('click', (event) => {
    const catBtn = event.target.closest('[data-category]');
    if (catBtn) {
      state.category = catBtn.dataset.category;
      const values = state.data[state.category];
      saveDraft();
      renderForm();
      const label = root.querySelector('#promptOutputLabel');
      if (label) label.textContent = CATEGORIES[state.category].label;
      return;
    }
    const loadBtn = event.target.closest('[data-history-load]');
    if (loadBtn) { loadHistory(Number(loadBtn.dataset.historyLoad)); return; }
    const removeBtn = event.target.closest('[data-history-remove]');
    if (removeBtn) {
      history.splice(Number(removeBtn.dataset.historyRemove), 1);
      SBM.store.set(HISTORY_KEY, history);
      renderHistory();
      return;
    }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    const act = action.dataset.action;
    if (act === 'build') {
      state.data[state.category];
      updateOutput();
      const error = validate(state.category, state.data[state.category]);
      if (error) SBM.toast(error, 'error');
      else SBM.toast('Prompt actualizado.', 'ok');
    }
    if (act === 'reset-prompt') {
      state.data[state.category] = defaultCategoryValues(state.category);
      saveDraft();
      renderForm();
      SBM.toast('Campos restablecidos.', 'ok');
    }
    if (act === 'copy-output' && lastResult) SBM.copy(lastResult.text, 'Prompt copiado al portapapeles.');
    if (act === 'download' && lastResult) {
      SBM.download(`prompt-${lastResult.category}.md`, `${lastResult.text}\n`, 'text/markdown;charset=utf-8');
      SBM.toast('Prompt descargado en Markdown.', 'ok');
    }
    if (act === 'print' && lastResult) {
      const body = lastResult.text.split('\n').map((line) => {
        if (line.startsWith('# ')) return `<h1>${esc(line.slice(2))}</h1>`;
        if (line.startsWith('## ')) return `<h2>${esc(line.slice(3))}</h2>`;
        if (line.startsWith('> ')) return `<p class="doc-muted">${esc(line.slice(2))}</p>`;
        if (!line.trim()) return '';
        return `<p>${esc(line)}</p>`;
      }).join('');
      SBM.printHtml(`Prompt · ${lastResult.label}`, body);
    }
    if (act === 'save-history' && lastResult) {
      history.unshift({ ...lastResult, values: { ...state.data[state.category] } });
      history = history.slice(0, MAX_HISTORY);
      SBM.store.set(HISTORY_KEY, history);
      renderHistory();
      SBM.toast('Prompt guardado en el historial local.', 'ok');
    }
    if (act === 'clear-history') {
      if (!confirm('¿Vaciar el historial de prompts guardados en este navegador?')) return;
      history = [];
      SBM.store.set(HISTORY_KEY, history);
      renderHistory();
      SBM.toast('Historial vaciado.', 'ok');
    }
  });

  root.addEventListener('input', (event) => {
    const t = event.target;
    if (!t.dataset || !t.dataset.field) return;
    const values = state.data[state.category];
    values[t.dataset.field] = t.type === 'checkbox' ? t.checked : t.value;
    saveDraft();
    const label = root.querySelector('#promptOutputLabel');
    if (label) label.textContent = CATEGORIES[state.category].label;
    updateOutput();
  });
  root.addEventListener('change', (event) => {
    const t = event.target;
    if (t.dataset && t.dataset.field && t.tagName === 'SELECT') {
      state.data[state.category][t.dataset.field] = t.value;
      saveDraft();
      updateOutput();
    }
  });

  renderShell();
})();
