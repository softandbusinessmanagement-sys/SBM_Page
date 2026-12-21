(function () {
  'use strict';
  const root = document.getElementById('toolRoot');
  if (!root || !window.SBM) return;
  const { escape: esc } = SBM;
  const DRAFT_KEY = 'sbm_legaldoc_draft_v2';

  const DISCLAIMER = 'Borrador orientativo generado localmente. No constituye asesoría legal ni garantiza validez jurídica. Revisa el texto con un abogado y verifica requisitos, plazos y normativa aplicable antes de presentarlo o firmarlo.';

  const DOCS = {
    solicitud: {
      label: 'Carta de solicitud', icon: 'fa-envelope-open-text',
      fields: [
        ['place', 'Lugar y fecha', 'text', 'Huancayo, Perú', false],
        ['sender', 'Nombre del solicitante', 'text', 'Nombres y apellidos', true],
        ['senderId', 'DNI / CE (opcional)', 'text', 'Documento de identidad', false],
        ['recipient', 'Entidad o persona destinataria', 'text', 'Municipalidad, empresa o funcionario', true],
        ['recipientRole', 'Cargo del destinatario (opcional)', 'text', 'Ej: Alcaldía / Gerencia General', false],
        ['subject', 'Asunto', 'text', 'Solicitud de información / acceso / revisión', true],
        ['body', 'Hechos y pedido concreto', 'textarea', 'Explica de forma clara qué solicitas, los antecedentes y el plazo o respuesta que esperas.', true],
      ],
      build(v, data) {
        return `
          <p class="legal-meta">${esc(v.place || 'Lugar, fecha')}</p>
          <p><strong>Señor(a):</strong><br><strong>${esc(v.recipient)}</strong>${v.recipientRole ? `<br>${esc(v.recipientRole)}` : ''}</p>
          <h2>Asunto: ${esc(v.subject || 'Solicitud')}</h2>
          <p>De mi consideración:</p>
          <p>Yo, <strong>${esc(v.sender || '[Nombre del solicitante]')}</strong>${v.senderId ? `, identificado(a) con documento N.° ${esc(v.senderId)}` : ''}, me dirijo a usted para exponer lo siguiente:</p>
          ${paragraphs(v.body)}
          <p>En espera de una respuesta favorable, agradezco su atención.</p>
          <p>Atentamente,</p>
          <div class="legal-sign" style="grid-template-columns:1fr;max-width:320px">
            <div><span>${esc(v.sender || 'Firma del solicitante')}${v.senderId ? `<br>Doc. ${esc(v.senderId)}` : ''}</span></div>
          </div>`;
      },
    },
    comercial: {
      label: 'Carta comercial', icon: 'fa-handshake',
      fields: [
        ['place', 'Lugar y fecha', 'text', 'Huancayo, Perú', false],
        ['sender', 'Empresa o remitente', 'text', 'Nombre de la empresa', true],
        ['senderId', 'RUC / identificación (opcional)', 'text', 'RUC de la empresa', false],
        ['recipient', 'Cliente o destinatario', 'text', 'Nombre del cliente o empresa', true],
        ['subject', 'Asunto', 'text', 'Presentación de propuesta / seguimiento', true],
        ['body', 'Presentación y beneficios', 'textarea', 'Explica qué ofreces y por qué le conviene al cliente.', true],
        ['offer', 'Condiciones comerciales', 'textarea', 'Precio, vigencia de la oferta, forma de pago y plazos de entrega.', false],
      ],
      build(v) {
        return `
          <p class="legal-meta">${esc(v.place || 'Lugar, fecha')}</p>
          <p><strong>Señor(a):</strong><br><strong>${esc(v.recipient)}</strong></p>
          <h2>Asunto: ${esc(v.subject || 'Presentación comercial')}</h2>
          <p>Estimado(a) cliente:</p>
          <p>Reciba un cordial saludo de parte de <strong>${esc(v.sender || '[Nombre de la empresa]')}</strong>${v.senderId ? ` (RUC ${esc(v.senderId)})` : ''}. Nos dirigimos a usted para presentarle nuestra propuesta:</p>
          ${paragraphs(v.body)}
          ${v.offer.trim() ? `<h2>Condiciones de la oferta</h2>${paragraphs(v.offer)}` : ''}
          <p>Quedamos atentos a sus consultas y comentarios para coordinar una reunión o atender su respuesta.</p>
          <p>Atentamente,</p>
          <div class="legal-sign" style="grid-template-columns:1fr;max-width:320px">
            <div><span>${esc(v.sender || 'Remitente')}${v.senderId ? `<br>RUC ${esc(v.senderId)}` : ''}</span></div>
          </div>`;
      },
    },
    constancia: {
      label: 'Constancia de trabajo', icon: 'fa-certificate',
      fields: [
        ['place', 'Lugar y fecha', 'text', 'Huancayo, Perú', false],
        ['sender', 'Empleador o representante', 'text', 'Nombre o razón social', true],
        ['senderId', 'RUC / DNI del empleador (opcional)', 'text', 'Identificación de la empresa', false],
        ['worker', 'Nombre del trabajador', 'text', 'Nombres y apellidos', true],
        ['workerId', 'DNI del trabajador (opcional)', 'text', 'Documento de identidad', false],
        ['role', 'Cargo o función', 'text', 'Ej: Desarrollador de software', true],
        ['startDate', 'Fecha de ingreso', 'date', '', true],
        ['income', 'Remuneración mensual (opcional)', 'text', 'Ej: S/ 2,500.00', false],
        ['purpose', 'Propósito de la constancia', 'text', 'Ej: Trámite bancario / postulación', false],
      ],
      build(v) {
        const period = v.startDate ? `desde el ${SBM.formatDate(v.startDate)} hasta la fecha` : 'desde la fecha indicada hasta la actualidad';
        return `
          <p class="legal-meta">${esc(v.place || 'Lugar, fecha')}</p>
          <h2 style="text-align:center">CONSTANCIA DE TRABAJO</h2>
          <p>Quien suscribe, <strong>${esc(v.sender || '[Empleador o representante]')}</strong>${v.senderId ? `, identificado con RUC/DNI N.° ${esc(v.senderId)}` : ''}, en calidad de empleador, deja constancia de lo siguiente:</p>
          <p>El(la) señor(a) <strong>${esc(v.worker || '[Nombre del trabajador]')}</strong>${v.workerId ? `, identificado(a) con DNI N.° ${esc(v.workerId)}` : ''}, viene prestando servicios para nuestra organización como <strong>${esc(v.role || '[Cargo]')}</strong>, ${period}.${v.income.trim() ? ` Su remuneración mensual asciende a ${esc(v.income.trim())}.` : ''}</p>
          <p>Se expide la presente constancia a solicitud del interesado para los fines que estime convenientes${v.purpose.trim() ? `, en relación con: ${esc(v.purpose.trim())}` : ''}.</p>
          <p>Atentamente,</p>
          <div class="legal-sign" style="grid-template-columns:1fr;max-width:340px">
            <div><span>${esc(v.sender || 'Empleador')}${v.senderId ? `<br>RUC/DNI ${esc(v.senderId)}` : ''}</span></div>
          </div>`;
      },
    },
    acta: {
      label: 'Acta de reunión', icon: 'fa-users',
      fields: [
        ['place', 'Lugar y fecha', 'text', 'Huancayo, Perú', true],
        ['sender', 'Empresa u organización', 'text', 'Nombre de la organización', false],
        ['subject', 'Tema de la reunión', 'text', 'Ej: Revisión de avances del proyecto', true],
        ['attendees', 'Asistentes', 'textarea', 'Nombre y cargo de cada asistente, uno por línea', true],
        ['agenda', 'Agenda y puntos tratados', 'textarea', 'Describe los temas revisados y los datos relevantes.', true],
        ['agreements', 'Acuerdos y decisiones', 'textarea', 'Acuerdos concretos adoptados en la reunión.', true],
        ['responsibilities', 'Responsables y plazos', 'textarea', 'Acción | Responsable | Fecha límite', false],
      ],
      build(v) {
        const people = lines(v.attendees).map((p) => `<li>${esc(p)}</li>`).join('');
        const resp = lines(v.responsibilities);
        return `
          <h2 style="text-align:center">ACTA DE REUNIÓN</h2>
          <p class="legal-meta">${esc(v.place || 'Lugar, fecha')}${v.sender ? ` · ${esc(v.sender)}` : ''}</p>
          <p><strong>Tema:</strong> ${esc(v.subject || '[Tema de la reunión]')}</p>
          <p><strong>Asistentes:</strong></p>
          <ul>${people || '<li>(Completa los asistentes)</li>'}</ul>
          <h2>1. Agenda y puntos tratados</h2>
          ${paragraphs(v.agenda)}
          <h2>2. Acuerdos y decisiones</h2>
          ${paragraphs(v.agreements)}
          ${resp.length ? `<h2>3. Responsables y plazos</h2><ul>${resp.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
          <p style="margin-top:26px">En señal de conformidad, firman los asistentes:</p>
          <div class="legal-sign">
            <div><span>Asistente 1</span></div>
            <div><span>Asistente 2</span></div>
          </div>`;
      },
    },
    acuerdo: {
      label: 'Acuerdo de confidencialidad', icon: 'fa-user-secret',
      fields: [
        ['place', 'Lugar y fecha', 'text', 'Huancayo, Perú', false],
        ['sender', 'Parte A (reveladora)', 'text', 'Nombre o razón social', true],
        ['senderId', 'DNI / RUC de la Parte A', 'text', 'Documento de identidad', false],
        ['recipient', 'Parte B (receptora)', 'text', 'Nombre o razón social', true],
        ['recipientId', 'DNI / RUC de la Parte B', 'text', 'Documento de identidad', false],
        ['purpose', 'Objeto de la confidencialidad', 'textarea', 'Información técnica, comercial o de negocio que se compartirá y para qué.', true],
        ['obligations', 'Obligaciones de las partes', 'textarea', 'Uso permitido, medidas de resguardo, exclusiones y devolución de información.', true],
        ['term', 'Plazo de vigencia', 'text', 'Ej: 2 años desde la firma', true],
        ['penalty', 'Consecuencias por incumplimiento', 'textarea', 'Ej: responsabilidad por daños y perjuicios conforme a ley.', false],
      ],
      build(v) {
        return `
          <h2 style="text-align:center">ACUERDO DE CONFIDENCIALIDAD</h2>
          <p class="legal-meta">${esc(v.place || 'Lugar, fecha')}</p>
          <p>Conste por el presente documento el acuerdo de confidencialidad que celebran, por una parte, <strong>${esc(v.sender || '[Parte A]')}</strong>${v.senderId ? `, con documento N.° ${esc(v.senderId)}` : ''} (en adelante, la «Parte Reveladora»); y, por otra, <strong>${esc(v.recipient || '[Parte B]')}</strong>${v.recipientId ? `, con documento N.° ${esc(v.recipientId)}` : ''} (en adelante, la «Parte Receptora»), bajo las siguientes cláusulas:</p>
          <h2>Primera. Objeto</h2>
          ${paragraphs(v.purpose)}
          <h2>Segunda. Obligaciones</h2>
          ${paragraphs(v.obligations)}
          <h2>Tercera. Plazo</h2>
          <p>Las obligaciones de confidencialidad tendrán una vigencia de ${esc(v.term || '[plazo por definir]')}, contados desde la fecha de suscripción del presente acuerdo.</p>
          ${v.penalty.trim() ? `<h2>Cuarta. Incumplimiento</h2>${paragraphs(v.penalty)}` : ''}
          <p>Las partes declaran haber leído y aceptado las condiciones anteriores.</p>
          <div class="legal-sign">
            <div><span>${esc(v.sender || 'Parte A')}${v.senderId ? `<br>Doc. ${esc(v.senderId)}` : ''}</span></div>
            <div><span>${esc(v.recipient || 'Parte B')}${v.recipientId ? `<br>Doc. ${esc(v.recipientId)}` : ''}</span></div>
          </div>`;
      },
      disclaimer: 'Borrador orientativo de cláusulas de confidencialidad. No constituye asesoría legal. Un abogado debe revisar la información protegida, excepciones legales, plazo, jurisdicción y consecuencias por incumplimiento.',
    },
    servicios: {
      label: 'Contrato de prestación de servicios', icon: 'fa-file-contract',
      fields: [
        ['place', 'Lugar y fecha', 'text', 'Huancayo, Perú', false],
        ['sender', 'Proveedor del servicio', 'text', 'Nombre o razón social', true],
        ['senderId', 'DNI / RUC del proveedor', 'text', 'Documento de identidad', false],
        ['recipient', 'Cliente', 'text', 'Nombre o razón social', true],
        ['recipientId', 'DNI / RUC del cliente', 'text', 'Documento de identidad', false],
        ['service', 'Servicio contratado', 'text', 'Ej: Desarrollo de sitio web institucional', true],
        ['deliverables', 'Alcance y entregables', 'textarea', 'Describe entregables, fechas y qué no incluye el servicio.', true],
        ['term', 'Plazo de ejecución', 'text', 'Ej: 30 días calendario desde la firma', true],
        ['fees', 'Honorarios', 'text', 'Ej: S/ 3,500.00 más IGV, si corresponde', true],
        ['payment', 'Forma de pago', 'text', 'Ej: 50% al inicio y 50% contra entrega', true],
        ['extra', 'Condiciones adicionales (opcional)', 'textarea', 'Propiedad intelectual, soporte, confidencialidad u otras condiciones acordadas.', false],
      ],
      build(v) {
        return `
          <h2 style="text-align:center">CONTRATO DE PRESTACIÓN DE SERVICIOS</h2>
          <p class="legal-meta">${esc(v.place || 'Lugar, fecha')}</p>
          <p>Conste por el presente contrato de prestación de servicios que celebran, por una parte, <strong>${esc(v.sender || '[Proveedor]')}</strong>${v.senderId ? `, con documento N.° ${esc(v.senderId)}` : ''} (en adelante, el «Proveedor»); y, por otra, <strong>${esc(v.recipient || '[Cliente]')}</strong>${v.recipientId ? `, con documento N.° ${esc(v.recipientId)}` : ''} (en adelante, el «Cliente»), conforme a las siguientes cláusulas:</p>
          <h2>Primera. Objeto</h2>
          <p>El Proveedor se obliga a prestar el siguiente servicio: <strong>${esc(v.service || '[Servicio contratado]')}</strong>.</p>
          <h2>Segunda. Alcance y entregables</h2>
          ${paragraphs(v.deliverables)}
          <h2>Tercera. Plazo</h2>
          <p>El servicio se ejecutará en un plazo de ${esc(v.term || '[plazo por definir]')}.</p>
          <h2>Cuarta. Contraprestación y pago</h2>
          <p>El Cliente pagará al Proveedor la suma de <strong>${esc(v.fees || '[honorarios por definir]')}</strong>. Forma de pago: ${esc(v.payment || '[forma de pago por definir]')}.</p>
          ${v.extra.trim() ? `<h2>Quinta. Condiciones adicionales</h2>${paragraphs(v.extra)}` : ''}
          <p>Las partes declaran que el presente documento refleja su voluntad y lo suscriben en dos ejemplares.</p>
          <div class="legal-sign">
            <div><span>${esc(v.sender || 'Proveedor')}${v.senderId ? `<br>Doc. ${esc(v.senderId)}` : ''}</span></div>
            <div><span>${esc(v.recipient || 'Cliente')}${v.recipientId ? `<br>Doc. ${esc(v.recipientId)}` : ''}</span></div>
          </div>`;
      },
      disclaimer: 'Borrador orientativo de contrato de servicios. No constituye asesoría legal. Un abogado debe revisar alcance, propiedad intelectual, confidencialidad, penalidades, tributación, solución de controversias y firmas.',
    },
    comunicacion: {
      label: 'Comunicación administrativa', icon: 'fa-file-lines',
      fields: [
        ['place', 'Lugar y fecha', 'text', 'Huancayo, Perú', false],
        ['sender', 'Remitente', 'text', 'Nombre, cargo o área', true],
        ['recipient', 'Destinatario', 'text', 'Persona, área o entidad', true],
        ['subject', 'Asunto', 'text', 'Ej: Informe de avance / Comunicado interno', true],
        ['body', 'Contenido del comunicado', 'textarea', 'Redacta el mensaje con claridad, indicando antecedentes, detalle y acción esperada.', true],
        ['closing', 'Cierre o acción solicitada (opcional)', 'text', 'Ej: Agradezco confirmar recepción hasta el viernes.', false],
      ],
      build(v) {
        return `
          <p class="legal-meta">${esc(v.place || 'Lugar, fecha')}</p>
          <p><strong>De:</strong> ${esc(v.sender || '[Remitente]')}<br><strong>Para:</strong> ${esc(v.recipient || '[Destinatario]')}</p>
          <h2>Asunto: ${esc(v.subject || 'Comunicación')}</h2>
          ${paragraphs(v.body)}
          ${v.closing.trim() ? `<p>${esc(v.closing.trim())}</p>` : ''}
          <p>Atentamente,</p>
          <div class="legal-sign" style="grid-template-columns:1fr;max-width:320px">
            <div><span>${esc(v.sender || 'Remitente')}</span></div>
          </div>`;
      },
    },
  };

  function lines(text) {
    return String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  }
  function paragraphs(text) {
    const list = lines(text);
    if (!list.length) return '<p class="doc-muted">[Completa este apartado en el formulario]</p>';
    return list.map((line) => `<p>${esc(line)}</p>`).join('');
  }
  function defaults() {
    return { docType: 'solicitud', values: { place: `${SBM.formatDate(SBM.today())}` } };
  }
  let state = defaults();
  const saved = SBM.store.get(DRAFT_KEY, null);
  if (saved && typeof saved === 'object' && DOCS[saved.docType]) {
    state = { docType: saved.docType, values: { ...(saved.values || {}) } };
  }
  const saveDraft = SBM.debounce(() => SBM.store.set(DRAFT_KEY, state), 300);

  function ensureValues() {
    const doc = DOCS[state.docType];
    if (!doc) return;
    if (!state.values || typeof state.values !== 'object') state.values = {};
    doc.fields.forEach(([key]) => {
      const value = state.values[key];
      if (typeof value !== 'string') state.values[key] = value == null ? '' : String(value);
    });
  }
  function renderFields() {
    const doc = DOCS[state.docType];
    const wrap = root.querySelector('#legalFields');
    if (!wrap) return;
    ensureValues();
    wrap.innerHTML = doc.fields.map(([key, label, type, placeholder, required]) => {
      const value = state.values[key] || '';
      const inputAttrs = `data-field="${key}" ${required ? 'required' : ''}`;
      if (type === 'textarea') {
        return `<label class="sbm-field sbm-full">${esc(label)}<textarea class="sbm-textarea" rows="4" id="legal_${key}" ${inputAttrs} placeholder="${esc(placeholder)}">${esc(value)}</textarea></label>`;
      }
      return `<label class="sbm-field">${esc(label)}<input class="sbm-input" type="${type}" id="legal_${key}" ${inputAttrs} value="${esc(value)}" placeholder="${esc(placeholder)}"></label>`;
    }).join('');
  }
  function buildDoc() {
    const doc = DOCS[state.docType];
    ensureValues();
    const v = state.values;
    return `<article class="legal-sheet" id="legalSheet">
      ${doc.build(v, state)}
      <p class="legal-disclaimer">${esc(doc.disclaimer || DISCLAIMER)}</p>
    </article>`;
  }
  function renderPreview() {
    const doc = DOCS[state.docType];
    const preview = root.querySelector('#legalPreview');
    const titleChip = root.querySelector('#legalDocLabel');
    if (titleChip) titleChip.textContent = doc.label;
    if (preview) preview.innerHTML = buildDoc();
  }
  function renderAll() {
    const select = root.querySelector('#legalType');
    if (select) select.value = state.docType;
    renderFields();
    renderPreview();
  }
  function printDoc() {
    const doc = DOCS[state.docType];
    const css = `
      .legal-sheet{width:100%;max-width:800px;margin:0 auto;padding:0;color:#1a2333;background:#fff;font:13px/1.65 Georgia,"Times New Roman",serif;box-shadow:none}
      .legal-sheet h1{margin:0 0 4px;text-align:center;font-size:1.2rem;letter-spacing:.08em;text-transform:uppercase}
      .legal-sheet .legal-ref{margin:0 0 26px;text-align:center;color:#5b6779;font-size:11px}
      .legal-sheet h2{margin:18px 0 5px;font-size:.86rem;text-transform:uppercase;letter-spacing:.05em;color:#1a2333}
      .legal-sheet p{margin:8px 0;text-align:justify}.legal-sheet .legal-meta{margin-bottom:18px}
      .legal-sheet ul{margin:6px 0;padding-left:20px}
      .legal-sheet .legal-sign{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:70px;text-align:center;font-size:12px}
      .legal-sheet .legal-sign span{display:block;padding-top:6px;border-top:1px solid #586174}
      .legal-sheet .legal-disclaimer{margin-top:34px;padding-top:8px;border-top:1px solid #d8dee7;color:#687386;font-size:10px;font-style:italic;text-align:left}
      @media print{@page{margin:16mm}}
    `;
    SBM.printHtml(`${doc.label} – ${state.values.subject || state.values.service || 'Documento'}`, buildDoc(), css);
  }
  function downloadHtml() {
    const doc = DOCS[state.docType];
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(doc.label)} – ${esc(state.values.subject || state.values.service || 'Borrador')}</title><style>
      body{margin:0;padding:30px;background:#eef2f7;font-family:Georgia,"Times New Roman",serif}
      .legal-sheet{width:100%;max-width:800px;min-height:980px;margin:0 auto;padding:46px 52px;color:#1a2333;background:#fff;font:13px/1.65 Georgia,"Times New Roman",serif;box-shadow:0 12px 32px rgba(0,0,0,.14)}
      .legal-sheet h2{text-align:center;font-size:1.15rem;letter-spacing:.08em;text-transform:uppercase}.legal-sheet h2{margin:18px 0 5px;font-size:.86rem;text-align:left;letter-spacing:.05em}
      .legal-sheet p{margin:8px 0;text-align:justify}.legal-sheet .legal-meta{margin-bottom:18px}.legal-sheet ul{margin:6px 0;padding-left:20px}
      .legal-sheet .legal-sign{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:70px;text-align:center;font-size:12px}.legal-sheet .legal-sign span{display:block;padding-top:6px;border-top:1px solid #586174}
      .legal-sheet .legal-disclaimer{margin-top:34px;padding-top:8px;border-top:1px solid #d8dee7;color:#687386;font-size:10px;font-style:italic;text-align:left}
      @media print{body{padding:0;background:#fff}.legal-sheet{box-shadow:none;min-height:auto}}
    </style></head><body>${buildDoc()}</body></html>`;
    SBM.download(`${SBM.slugify(doc.label)}-borrador.html`, html, 'text/html;charset=utf-8');
    SBM.toast('Documento descargado en HTML.', 'ok');
  }
  function copyText() {
    const sheet = root.querySelector('#legalSheet');
    if (sheet) SBM.copy(sheet.innerText, 'Texto del borrador copiado.');
  }

  root.innerHTML = `
    <div class="sbm-layout sbm-layout-wide">
      <section class="sbm-panel">
        <div class="sbm-panel-head"><div><h2>Datos del documento</h2><p>El borrador se actualiza mientras completas los campos.</p></div></div>
        <label class="sbm-field sbm-mb">Tipo de documento
          <select class="sbm-select" id="legalType">
            ${Object.entries(DOCS).map(([id, d]) => `<option value="${id}">${d.label}</option>`).join('')}
          </select>
        </label>
        <div class="sbm-form-grid" id="legalFields"></div>
        <hr class="sbm-divider">
        <div class="sbm-row">
          <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-action="print"><i class="fa-solid fa-file-pdf"></i> Imprimir / PDF</button>
          <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="html"><i class="fa-solid fa-file-code"></i> Descargar HTML</button>
          <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="copy"><i class="fa-solid fa-copy"></i> Copiar texto</button>
          <button type="button" class="sbm-btn sbm-btn-danger sbm-btn-sm" data-action="clear"><i class="fa-solid fa-eraser"></i> Limpiar campos</button>
        </div>
        <p class="sbm-app-footer-note">${esc(DISCLAIMER)}</p>
      </section>
      <aside class="sbm-sticky">
        <div class="sbm-panel">
          <div class="sbm-panel-head"><div><h2>Vista previa</h2><p><span id="legalDocLabel"></span> · formato A4.</p></div><span class="sbm-chip"><i class="fa-solid fa-eye"></i> En vivo</span></div>
          <div id="legalPreview" aria-live="polite"></div>
        </div>
      </aside>
    </div>`;

  root.querySelector('#legalType').addEventListener('change', (event) => {
    state.docType = event.target.value;
    saveDraft();
    renderFields();
    renderPreview();
  });
  root.addEventListener('input', (event) => {
    const t = event.target;
    if (!t.dataset.field) return;
    state.values[t.dataset.field] = t.value;
    saveDraft();
    renderPreview();
  });
  root.addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]');
    if (!action) return;
    if (action.dataset.action === 'print') printDoc();
    if (action.dataset.action === 'html') downloadHtml();
    if (action.dataset.action === 'copy') copyText();
    if (action.dataset.action === 'clear') {
      if (!confirm('¿Limpiar los campos del borrador actual?')) return;
      const docType = state.docType;
      state = defaults();
      state.docType = docType;
      SBM.store.remove(DRAFT_KEY);
      renderFields();
      renderPreview();
      SBM.toast('Campos reiniciados.', 'ok');
    }
  });

  renderAll();
})();
