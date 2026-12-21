(function () {
  'use strict';
  const root = document.getElementById('toolRoot');
  if (!root || !window.SBM) return;
  const { escape: esc, uid } = SBM;

  const DRAFT_KEY = 'sbm_cvpro_draft_v2';
  const TEMPLATES = {
    modern: { name: 'Moderno', hint: 'Acento de color y lectura ágil' },
    classic: { name: 'Clásico', hint: 'Sobrio, ideal para sectores formales' },
    compact: { name: 'Compacto', hint: 'Una página para mucha experiencia' },
  };
  const emptyExperience = () => ({ id: uid('exp'), role: '', company: '', period: '', desc: '' });
  const emptyEducation = () => ({ id: uid('edu'), title: '', institution: '', period: '' });
  const defaultState = () => ({
    template: 'modern', accent: '#0891b2',
    name: '', role: '', email: '', phone: '', location: '', linkedin: '', summary: '',
    experience: [emptyExperience()], education: [emptyEducation()],
    skills: '', languages: '', extra: '',
  });

  let state = defaultState();
  const saved = SBM.store.get(DRAFT_KEY, null);
  if (saved && typeof saved === 'object') {
    state = { ...state, ...saved };
    state.experience = Array.isArray(saved.experience) && saved.experience.length ? saved.experience.map((e) => ({ ...emptyExperience(), ...e, id: e.id || uid('exp') })) : [emptyExperience()];
    state.education = Array.isArray(saved.education) && saved.education.length ? saved.education.map((e) => ({ ...emptyEducation(), ...e, id: e.id || uid('edu') })) : [emptyEducation()];
    if (!TEMPLATES[state.template]) state.template = 'modern';
  }

  const saveDraft = SBM.debounce(() => SBM.store.set(DRAFT_KEY, state), 300);

  function listLines(text) {
    return String(text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  }
  function splitList(text) {
    return String(text || '').split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
  }
  function contactLine() {
    return [state.email, state.phone, state.location, state.linkedin].filter(Boolean).map(esc).join(' · ');
  }
  function buildCvHtml() {
    const exp = state.experience.filter((e) => e.role || e.company || e.desc).map((e) => `
      <div class="cv-item">
        <strong>${esc(e.role || 'Cargo')}</strong>
        <small>${[e.company, e.period].filter(Boolean).map(esc).join(' · ')}</small>
        ${e.desc ? `<ul>${listLines(e.desc).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
      </div>`).join('');
    const edu = state.education.filter((e) => e.title || e.institution).map((e) => `
      <div class="cv-item">
        <strong>${esc(e.title || 'Estudio')}</strong>
        <small>${[e.institution, e.period].filter(Boolean).map(esc).join(' · ')}</small>
      </div>`).join('');
    const skills = splitList(state.skills).map(esc).join(' · ');
    const langs = splitList(state.languages).map(esc).join(' · ');
    return `<article class="cv-sheet cv-${esc(state.template)}" style="--cv-accent:${esc(state.accent)}">
      <header>
        <h1>${esc(state.name || 'Tu nombre completo')}</h1>
        <p class="cv-role">${esc(state.role || 'Puesto o especialidad')}</p>
        ${contactLine() ? `<p class="cv-contact">${contactLine()}</p>` : ''}
      </header>
      ${state.summary.trim() ? `<h2>Perfil profesional</h2><p>${esc(state.summary.trim()).replace(/\n/g, '<br>')}</p>` : ''}
      ${exp ? `<h2>Experiencia profesional</h2>${exp}` : ''}
      ${edu ? `<h2>Formación académica</h2>${edu}` : ''}
      ${skills ? `<h2>Habilidades</h2><p>${skills}</p>` : ''}
      ${langs ? `<h2>Idiomas</h2><p>${langs}</p>` : ''}
      ${state.extra.trim() ? `<h2>Cursos y logros adicionales</h2><p>${esc(state.extra.trim()).replace(/\n/g, '<br>')}</p>` : ''}
    </article>`;
  }
  function completeness() {
    const checks = [
      Boolean(state.name.trim()), Boolean(state.role.trim()), Boolean(state.email.trim()),
      Boolean(state.phone.trim()), Boolean(state.summary.trim().length > 30),
      state.experience.some((e) => e.role && e.company && e.desc),
      state.education.some((e) => e.title && e.institution),
      splitList(state.skills).length >= 3,
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }
  function renderPreview() {
    const preview = root.querySelector('#cvPreview');
    const meter = root.querySelector('#cvMeter');
    if (preview) preview.innerHTML = buildCvHtml();
    if (meter) {
      const pct = completeness();
      meter.style.width = `${pct}%`;
      const label = root.querySelector('#cvMeterLabel');
      if (label) label.textContent = `${pct}% completo`;
    }
  }

  function field(label, key, value, opts = {}) {
    const type = opts.type || 'text';
    const tag = opts.textarea ? 'textarea' : 'input';
    const attrs = tag === 'input' ? `type="${type}"` : `rows="${opts.rows || 3}"`;
    const extra = opts.placeholder ? ` placeholder="${esc(opts.placeholder)}"` : '';
    const full = opts.full ? ' sbm-full' : '';
    const input = tag === 'textarea'
      ? `<textarea class="sbm-textarea" data-bind="${key}" ${attrs}${extra}>${esc(value || '')}</textarea>`
      : `<input class="sbm-input" data-bind="${key}" ${attrs} value="${esc(value || '')}"${extra}>`;
    return `<label class="sbm-field${full}">${esc(label)}${input}${opts.hint ? `<small>${opts.hint}</small>` : ''}</label>`;
  }
  function renderEntryList(kind) {
    const items = state[kind];
    const wrap = root.querySelector(`[data-list-wrap="${kind}"]`);
    if (!wrap) return;
    if (kind === 'experience') {
      wrap.innerHTML = items.map((item, index) => `
        <div class="sbm-entry" data-entry="${esc(item.id)}">
          <div class="sbm-entry-head">
            <span>Experiencia ${index + 1}</span>
            <span class="sbm-row">
              <button type="button" class="sbm-mini-btn" data-move="experience:${index}:-1" aria-label="Subir experiencia" title="Subir"><i class="fa-solid fa-arrow-up"></i></button>
              <button type="button" class="sbm-mini-btn" data-move="experience:${index}:1" aria-label="Bajar experiencia" title="Bajar"><i class="fa-solid fa-arrow-down"></i></button>
              <button type="button" class="sbm-mini-btn sbm-danger" data-remove="experience:${index}" aria-label="Eliminar experiencia" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
            </span>
          </div>
          <div class="sbm-form-grid">
            <label class="sbm-field">Cargo<input class="sbm-input" data-list="experience" data-index="${index}" data-key="role" value="${esc(item.role)}" placeholder="Analista de operaciones"></label>
            <label class="sbm-field">Empresa<input class="sbm-input" data-list="experience" data-index="${index}" data-key="company" value="${esc(item.company)}" placeholder="Nombre de la empresa"></label>
            <label class="sbm-field sbm-full">Periodo<input class="sbm-input" data-list="experience" data-index="${index}" data-key="period" value="${esc(item.period)}" placeholder="Ene 2023 – Actualidad"></label>
            <label class="sbm-field sbm-full">Logros y responsabilidades<textarea class="sbm-textarea" rows="3" data-list="experience" data-index="${index}" data-key="desc" placeholder="Una idea por línea. Empieza con un verbo y agrega resultados medibles.">${esc(item.desc)}</textarea></label>
          </div>
        </div>`).join('');
    } else {
      wrap.innerHTML = items.map((item, index) => `
        <div class="sbm-entry" data-entry="${esc(item.id)}">
          <div class="sbm-entry-head">
            <span>Formación ${index + 1}</span>
            <span class="sbm-row">
              <button type="button" class="sbm-mini-btn" data-move="education:${index}:-1" aria-label="Subir formación" title="Subir"><i class="fa-solid fa-arrow-up"></i></button>
              <button type="button" class="sbm-mini-btn" data-move="education:${index}:1" aria-label="Bajar formación" title="Bajar"><i class="fa-solid fa-arrow-down"></i></button>
              <button type="button" class="sbm-mini-btn sbm-danger" data-remove="education:${index}" aria-label="Eliminar formación" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
            </span>
          </div>
          <div class="sbm-form-grid">
            <label class="sbm-field">Título o grado<input class="sbm-input" data-list="education" data-index="${index}" data-key="title" value="${esc(item.title)}" placeholder="Administración de Empresas"></label>
            <label class="sbm-field">Institución<input class="sbm-input" data-list="education" data-index="${index}" data-key="institution" value="${esc(item.institution)}" placeholder="Universidad / Instituto"></label>
            <label class="sbm-field sbm-full">Periodo<input class="sbm-input" data-list="education" data-index="${index}" data-key="period" value="${esc(item.period)}" placeholder="2018 – 2023"></label>
          </div>
        </div>`).join('');
    }
  }

  function renderShell() {
    root.innerHTML = `
      <div class="sbm-layout sbm-layout-wide">
        <section class="sbm-panel">
          <div class="sbm-panel-head">
            <div>
              <h2><span class="sbm-step">1</span> Completa tu currículum</h2>
              <p>Los cambios se reflejan al instante en la vista previa.</p>
            </div>
          </div>
          <div class="sbm-row sbm-mb">
            <span class="sbm-chip" id="cvMeterChip"><span id="cvMeterLabel">0% completo</span></span>
            <div class="sbm-progress" style="flex:1;min-width:140px"><span id="cvMeter" style="width:0%"></span></div>
          </div>
          <div data-tabs role="tablist" aria-label="Plantilla" class="sbm-cards sbm-mb">
            ${Object.entries(TEMPLATES).map(([id, t]) => `<button type="button" class="sbm-card-option${state.template === id ? ' is-active' : ''}" data-template="${id}" role="tab" aria-selected="${state.template === id}"><strong>${t.name}</strong><small>${t.hint}</small></button>`).join('')}
          </div>
          <div class="sbm-form-grid sbm-mb">
            <label class="sbm-field">Color de acento<input type="color" class="sbm-color-input" data-bind="accent" value="${esc(state.accent)}"></label>
            <div class="sbm-field">Acciones rápidas
              <div class="sbm-row">
                <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-action="print"><i class="fa-solid fa-file-pdf"></i> Imprimir / PDF</button>
                <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="download-html"><i class="fa-solid fa-file-code"></i> HTML</button>
              </div>
            </div>
          </div>
          <div class="sbm-divider-label">Datos personales</div>
          <div class="sbm-form-grid">
            ${field('Nombre completo', 'name', state.name, { placeholder: 'Joseph Huatuco', full: true })}
            ${field('Puesto o especialidad', 'role', state.role, { placeholder: 'Analista de sistemas', full: true })}
            ${field('Correo', 'email', state.email, { type: 'email', placeholder: 'nombre@correo.com' })}
            ${field('Teléfono', 'phone', state.phone, { type: 'tel', placeholder: '+51 999 999 999' })}
            ${field('Ciudad / país', 'location', state.location, { placeholder: 'Huancayo, Perú' })}
            ${field('LinkedIn o portafolio', 'linkedin', state.linkedin, { placeholder: 'linkedin.com/in/tu-perfil' })}
            ${field('Resumen profesional', 'summary', state.summary, { textarea: true, rows: 4, full: true, placeholder: '3 a 4 líneas con tu experiencia, fortalezas y el valor que aportas.', hint: 'Idealmente entre 30 y 70 palabras. Sin datos sensibles.' })}
          </div>
          <div class="sbm-divider-label">Experiencia</div>
          <div class="sbm-stack" data-list-wrap="experience"></div>
          <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm sbm-mt" data-add="experience"><i class="fa-solid fa-plus"></i> Agregar experiencia</button>
          <div class="sbm-divider-label">Formación</div>
          <div class="sbm-stack" data-list-wrap="education"></div>
          <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm sbm-mt" data-add="education"><i class="fa-solid fa-plus"></i> Agregar formación</button>
          <div class="sbm-divider-label">Habilidades y cierre</div>
          <div class="sbm-form-grid">
            ${field('Habilidades', 'skills', state.skills, { full: true, placeholder: 'Excel avanzado, SQL, gestión de equipos, atención al cliente' })}
            ${field('Idiomas', 'languages', state.languages, { full: true, placeholder: 'Español (nativo), inglés (intermedio)' })}
            ${field('Cursos, certificaciones o logros', 'extra', state.extra, { textarea: true, rows: 3, full: true, placeholder: 'Certificación Google Analytics 2025 · Scrum Fundamentals' })}
          </div>
          <hr class="sbm-divider">
          <div class="sbm-row">
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="export-json"><i class="fa-solid fa-download"></i> Exportar borrador</button>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="import-json"><i class="fa-solid fa-upload"></i> Importar</button>
            <button type="button" class="sbm-btn sbm-btn-danger sbm-btn-sm" data-action="clear"><i class="fa-solid fa-eraser"></i> Limpiar todo</button>
            <input type="file" id="cvImport" accept="application/json,.json" hidden>
          </div>
        </section>
        <aside class="sbm-sticky">
          <div class="sbm-panel">
            <div class="sbm-panel-head">
              <div>
                <h2><span class="sbm-step">2</span> Vista previa</h2>
                <p>Así se verá tu currículum al imprimir o guardar en PDF.</p>
              </div>
              <span class="sbm-chip"><i class="fa-solid fa-eye"></i> En vivo</span>
            </div>
            <div id="cvPreview" aria-live="polite"></div>
            <p class="sbm-app-footer-note">Sugencia: para postular, adapta el perfil y los logros a cada oferta. Evita incluir DNI, dirección exacta o datos que no sean necesarios.</p>
          </div>
        </aside>
      </div>`;
    renderEntryList('experience');
    renderEntryList('education');
    renderPreview();
  }

  function syncField(target) {
    if (target.dataset.bind) {
      const key = target.dataset.bind;
      state[key] = target.type === 'color' ? target.value : target.value;
      return;
    }
    if (target.dataset.list) {
      const list = state[target.dataset.list];
      const item = list && list[Number(target.dataset.index)];
      if (item) item[target.dataset.key] = target.value;
    }
  }

  function saveAndRender() {
    saveDraft();
    renderPreview();
  }

  function downloadHtml() {
    const css = Array.from(document.styleSheets).length ? '' : '';
    const standalone = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(state.name || 'Currículum')} – CV</title><style>
      body{margin:0;padding:28px;background:#eef2f7;font-family:Arial,Helvetica,sans-serif}
      .cv-sheet{width:100%;max-width:800px;min-height:1050px;margin:0 auto;padding:34px 38px;border-radius:4px;color:#1b2738;background:#fff;font:12.5px/1.5 Arial,Helvetica,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.14)}
      .cv-sheet h1{margin:0;font-size:1.9rem;color:#102a43}.cv-sheet .cv-role{margin:2px 0 8px;color:#0b6f88;font-size:1rem;font-weight:700}.cv-sheet .cv-contact{color:#4b5c70;font-size:11px}
      .cv-sheet h2{margin:16px 0 6px;padding-bottom:3px;border-bottom:2px solid #d7e4ee;color:#102a43;font-size:.8rem;letter-spacing:.1em;text-transform:uppercase}
      .cv-sheet p{margin:4px 0}.cv-sheet ul{margin:4px 0 0;padding-left:17px}.cv-sheet li{margin:2px 0}.cv-sheet .cv-item{margin-bottom:9px}.cv-sheet .cv-item strong{display:block}.cv-sheet .cv-item small{display:block;color:#5c6d80;font-size:11px}
      .cv-sheet.cv-modern{border-top:8px solid var(--cv-accent,#0891b2)}.cv-sheet.cv-modern h2{border-color:var(--cv-accent,#0891b2);color:var(--cv-accent,#0e7490)}.cv-sheet.cv-modern .cv-role{color:var(--cv-accent,#0e7490)}
      .cv-sheet.cv-compact{padding:26px 30px;font-size:11.5px;line-height:1.4}.cv-sheet.cv-compact h1{font-size:1.55rem}.cv-sheet.cv-compact h2{margin:11px 0 4px;border-bottom-width:1px}
      .cv-sheet.cv-classic{font-family:Georgia,"Times New Roman",serif}.cv-sheet.cv-classic h1,.cv-sheet.cv-classic h2{color:#1c1917}.cv-sheet.cv-classic h2{border-color:#a8a29e}.cv-sheet.cv-classic .cv-role{color:#57534e}
      @media print{body{padding:0;background:#fff}.cv-sheet{box-shadow:none;max-width:none;min-height:auto}@page{margin:13mm}}
    </style></head><body>${buildCvHtml()}</body></html>`;
    SBM.download(`${SBM.slugify(state.name || 'curriculum')}-cv.html`, standalone, 'text/html;charset=utf-8');
    SBM.toast('Currículum descargado como HTML.', 'ok');
  }
  function printCv() {
    const css = `
      .cv-sheet{width:100%;max-width:800px;min-height:auto;margin:0 auto;padding:0;color:#1b2738;background:#fff;font:12.5px/1.5 Arial,Helvetica,sans-serif;box-shadow:none}
      .cv-sheet h1{margin:0;font-size:1.9rem;color:#102a43}.cv-sheet .cv-role{margin:2px 0 8px;color:#0b6f88;font-size:1rem;font-weight:700}.cv-sheet .cv-contact{color:#4b5c70;font-size:11px}
      .cv-sheet h2{margin:16px 0 6px;padding-bottom:3px;border-bottom:2px solid #d7e4ee;color:#102a43;font-size:.8rem;letter-spacing:.1em;text-transform:uppercase}
      .cv-sheet p{margin:4px 0}.cv-sheet ul{margin:4px 0 0;padding-left:17px}.cv-sheet li{margin:2px 0}.cv-sheet .cv-item{margin-bottom:9px}.cv-sheet .cv-item strong{display:block}.cv-sheet .cv-item small{display:block;color:#5c6d80;font-size:11px}
      .cv-sheet.cv-modern{border-top:8px solid var(--cv-accent,#0891b2)}.cv-sheet.cv-modern h2{border-color:var(--cv-accent,#0891b2);color:var(--cv-accent,#0e7490)}.cv-sheet.cv-modern .cv-role{color:var(--cv-accent,#0e7490)}
      .cv-sheet.cv-compact{padding:0;font-size:11.5px;line-height:1.4}.cv-sheet.cv-compact h1{font-size:1.55rem}.cv-sheet.cv-compact h2{margin:11px 0 4px;border-bottom-width:1px}
      .cv-sheet.cv-classic{font-family:Georgia,"Times New Roman",serif}.cv-sheet.cv-classic h1,.cv-sheet.cv-classic h2{color:#1c1917}.cv-sheet.cv-classic h2{border-color:#a8a29e}.cv-sheet.cv-classic .cv-role{color:#57534e}
      @media print{@page{margin:14mm}}
    `;
    if (!state.name.trim()) { SBM.toast('Agrega tu nombre antes de imprimir.', 'error'); return; }
    SBM.printHtml(`CV – ${state.name}`, buildCvHtml(), css);
  }

  root.addEventListener('input', (event) => {
    const target = event.target;
    if (!target.matches('[data-bind], [data-list]')) return;
    syncField(target);
    if (target.dataset.bind === 'accent') {
      const sheet = root.querySelector('.cv-sheet');
      if (sheet) sheet.style.setProperty('--cv-accent', state.accent);
    }
    saveAndRender();
  });

  root.addEventListener('click', (event) => {
    const templateBtn = event.target.closest('[data-template]');
    if (templateBtn) {
      state.template = templateBtn.dataset.template;
      root.querySelectorAll('[data-template]').forEach((b) => {
        const active = b.dataset.template === state.template;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      saveAndRender();
      return;
    }
    const addBtn = event.target.closest('[data-add]');
    if (addBtn) {
      const kind = addBtn.dataset.add;
      state[kind].push(kind === 'experience' ? emptyExperience() : emptyEducation());
      renderEntryList(kind);
      saveAndRender();
      return;
    }
    const removeBtn = event.target.closest('[data-remove]');
    if (removeBtn) {
      const [kind, idx] = removeBtn.dataset.remove.split(':');
      if (state[kind].length <= 1) {
        state[kind][0] = kind === 'experience' ? emptyExperience() : emptyEducation();
      } else {
        state[kind].splice(Number(idx), 1);
      }
      renderEntryList(kind);
      saveAndRender();
      return;
    }
    const moveBtn = event.target.closest('[data-move]');
    if (moveBtn) {
      const [kind, idx, dir] = moveBtn.dataset.move.split(':');
      const from = Number(idx);
      const to = from + Number(dir);
      if (to < 0 || to >= state[kind].length) return;
      const [item] = state[kind].splice(from, 1);
      state[kind].splice(to, 0, item);
      renderEntryList(kind);
      saveAndRender();
      return;
    }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    if (action.dataset.action === 'print') printCv();
    if (action.dataset.action === 'download-html') downloadHtml();
    if (action.dataset.action === 'export-json') {
      SBM.download(`${SBM.slugify(state.name || 'curriculum')}-borrador.json`, JSON.stringify(state, null, 2), 'application/json');
      SBM.toast('Borrador exportado en JSON.', 'ok');
    }
    if (action.dataset.action === 'import-json') root.querySelector('#cvImport').click();
    if (action.dataset.action === 'clear') {
      if (!confirm('¿Limpiar todo el currículum y el borrador guardado?')) return;
      state = defaultState();
      SBM.store.remove(DRAFT_KEY);
      renderShell();
      SBM.toast('Currículum reiniciado.', 'ok');
    }
  });

  root.addEventListener('change', (event) => {
    if (event.target.id !== 'cvImport') return;
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('formato');
        const next = defaultState();
        ['name', 'role', 'email', 'phone', 'location', 'linkedin', 'summary', 'skills', 'languages', 'extra', 'template', 'accent'].forEach((k) => {
          if (typeof data[k] === 'string') next[k] = data[k];
        });
        if (!TEMPLATES[next.template]) next.template = 'modern';
        if (Array.isArray(data.experience) && data.experience.length) next.experience = data.experience.slice(0, 12).map((e) => ({ ...emptyExperience(), ...e, id: uid('exp') }));
        if (Array.isArray(data.education) && data.education.length) next.education = data.education.slice(0, 8).map((e) => ({ ...emptyEducation(), ...e, id: uid('edu') }));
        state = next;
        renderShell();
        saveDraft();
        SBM.toast('Borrador importado.', 'ok');
      } catch (error) {
        SBM.toast('El archivo no es un borrador válido de CVPRO.', 'error');
      }
      event.target.value = '';
    };
    reader.readAsText(file);
  });

  renderShell();
})();
