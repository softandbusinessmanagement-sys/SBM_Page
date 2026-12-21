(function () {
  'use strict';
  const root = document.getElementById('toolRoot');
  if (!root || !window.SBM) return;
  const { escape: esc, uid } = SBM;
  const L = window.SBMToolLogic;
  const DRAFT_KEY = 'sbm_biopro_draft_v2';

  const defaultState = () => ({
    name: '', role: '', company: '', bio: '', phone: '', email: '', website: '', location: '',
    photo: '', accent: '#a78bfa',
    links: [{ id: uid('link'), label: '', url: '' }],
  });
  let state = defaultState();
  const saved = SBM.store.get(DRAFT_KEY, null);
  if (saved && typeof saved === 'object') {
    state = { ...state, ...saved, links: Array.isArray(saved.links) && saved.links.length ? saved.links.map((l) => ({ ...l, id: l.id || uid('link') })) : defaultState().links };
    if (!/^#[0-9a-f]{6}$/i.test(state.accent || '')) state.accent = '#a78bfa';
  }
  const saveDraft = SBM.debounce(() => SBM.store.set(DRAFT_KEY, state), 300);

  function normalizeUrl(raw) {
    const value = String(raw || '').trim();
    if (!value) return '';
    if (/^(https?:\/\/|mailto:|tel:)/i.test(value)) return SBM.safeUrl(value);
    if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(value)) return SBM.safeUrl(`https://${value}`);
    return '';
  }
  function activeLinks() {
    const list = [];
    if (L.normalizePhone(state.phone)) list.push({ label: 'Llamar o WhatsApp', icon: 'fa-phone', url: `tel:+${L.normalizePhone(state.phone)}` });
    if (state.email.trim()) list.push({ label: state.email.trim(), icon: 'fa-envelope', url: `mailto:${state.email.trim()}` });
    const web = normalizeUrl(state.website);
    if (web && /^https?:/i.test(web)) list.push({ label: state.website.trim(), icon: 'fa-globe', url: web });
    state.links.forEach((l) => {
      const url = normalizeUrl(l.url);
      if (url) list.push({ label: l.label.trim() || 'Enlace', icon: 'fa-arrow-up-right-from-square', url });
    });
    return list;
  }
  function initials() {
    return (state.name.trim() || 'SBM').split(/\s+/).slice(0, 2).map((w) => (w[0] || '').toUpperCase()).join('') || 'S';
  }
  function renderPreview() {
    const box = root.querySelector('#bioPreview');
    if (!box) return;
    const links = activeLinks();
    box.innerHTML = `<div class="phone-screen" style="--phone-accent:${esc(state.accent)}">
      <div class="phone-avatar">${state.photo ? `<img src="${esc(state.photo)}" alt="Foto de ${esc(state.name || 'perfil')}">` : esc(initials())}</div>
      <h2 class="phone-name">${esc(state.name.trim() || 'Tu nombre profesional')}</h2>
      <p class="sbm-small" style="margin:.2rem 0;color:color-mix(in srgb, ${esc(state.accent)} 75%, #fff)">${esc([state.role, state.company].filter(Boolean).join(' · ') || 'Profesión o cargo')}</p>
      <p class="phone-bio">${esc(state.bio.trim() || 'Agrega una biografía breve para presentar lo que haces.')}</p>
      ${links.length ? links.map((l) => `<a class="phone-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid ${l.icon}" aria-hidden="true"></i>${esc(l.label)}</a>`).join('') : '<p class="phone-bio" style="margin-top:1.2rem">Tus canales de contacto aparecerán aquí.</p>'}
      ${state.location.trim() ? `<p class="phone-foot" style="margin-top:1rem"><i class="fa-solid fa-location-dot" aria-hidden="true"></i> ${esc(state.location.trim())}</p>` : ''}
      <p class="phone-foot">Tarjeta digital · BIOPRO SBM TECH</p>
    </div>`;
    const count = root.querySelector('#bioLinkCount');
    if (count) count.textContent = `${links.length} canal${links.length === 1 ? '' : 'es'} visible${links.length === 1 ? '' : 's'}`;
  }
  function renderLinkRows() {
    const wrap = root.querySelector('#bioLinksEditor');
    if (!wrap) return;
    wrap.innerHTML = state.links.map((l, i) => `<div class="sbm-entry">
        <div class="sbm-entry-head"><span>Enlace ${i + 1}</span><span class="sbm-row">
          <button type="button" class="sbm-mini-btn" data-move-link="${i}:-1" aria-label="Subir enlace" title="Subir"><i class="fa-solid fa-arrow-up"></i></button>
          <button type="button" class="sbm-mini-btn" data-move-link="${i}:1" aria-label="Bajar enlace" title="Bajar"><i class="fa-solid fa-arrow-down"></i></button>
          <button type="button" class="sbm-mini-btn sbm-danger" data-remove-link="${i}" aria-label="Eliminar enlace" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
        </span></div>
        <div class="sbm-form-grid">
          <label class="sbm-field">Texto<input class="sbm-input" data-link-index="${i}" data-link-key="label" value="${esc(l.label)}" placeholder="Portafolio / Catálogo"></label>
          <label class="sbm-field">URL<input class="sbm-input" data-link-index="${i}" data-link-key="url" value="${esc(l.url)}" placeholder="https://..."></label>
        </div>
      </div>`).join('');
  }
  function vCardData(full = true) {
    const data = {
      name: state.name.trim() || 'Sin nombre', role: state.role.trim(), company: state.company.trim(),
      phone: state.phone.trim(), email: state.email.trim(), website: normalizeUrl(state.website),
    };
    if (full) {
      data.address = state.location.trim();
      const links = activeLinks().filter((l) => /^https?:/i.test(l.url) && l.url !== data.website).map((l) => `${l.label}: ${l.url}`);
      data.note = [state.bio.trim(), ...links].filter(Boolean).join('\n');
    }
    return L.encodeVCard(data);
  }
  async function updateQr() {
    const box = root.querySelector('#bioQr');
    if (!box || !window.QRCodeLib) return;
    if (!state.name.trim() && !state.phone.trim() && !state.email.trim()) {
      box.innerHTML = '<p class="sbm-empty"><i class="fa-solid fa-qrcode"></i>Completa al menos tu nombre o un dato de contacto para crear el QR.</p>';
      return;
    }
    const payload = vCardData(false);
    try {
      const canvas = await QRCodeLib.toCanvas(payload, { width: 190, margin: 1, errorCorrectionLevel: 'L', color: { dark: '#0b1324', light: '#ffffff' } });
      canvas.style.borderRadius = '10px';
      canvas.style.background = '#fff';
      canvas.style.padding = '8px';
      canvas.style.maxWidth = '100%';
      canvas.style.height = 'auto';
      box.replaceChildren(canvas);
    } catch (error) {
      box.innerHTML = '<p class="sbm-empty">No se pudo generar el QR con estos datos.</p>';
    }
  }
  const updateQrDebounced = SBM.debounce(updateQr, 350);

  function downloadVcard() {
    if (!state.name.trim()) { SBM.toast('Agrega tu nombre antes de descargar la vCard.', 'error'); return; }
    SBM.download(`${SBM.slugify(state.name)}-contacto.vcf`, vCardData(true), 'text/vcard;charset=utf-8');
    SBM.toast('vCard descargada. Ábrela para agregar el contacto a tu teléfono.', 'ok');
  }
  function copyVcard() {
    if (!state.name.trim()) { SBM.toast('Agrega tu nombre antes de copiar la vCard.', 'error'); return; }
    SBM.copy(vCardData(true), 'vCard copiada al portapapeles.');
  }
  async function downloadQrSvg() {
    if (!window.QRCodeLib) return;
    const canvas = root.querySelector('#bioQr canvas');
    if (!canvas) { SBM.toast('Completa tus datos para generar el QR.', 'error'); return; }
    try {
      const svg = await QRCodeLib.toString(vCardData(false), { width: 320, margin: 1, errorCorrectionLevel: 'L', color: { dark: '#0b1324', light: '#ffffff' } });
      SBM.download(`${SBM.slugify(state.name || 'biopro')}-qr.svg`, svg, 'image/svg+xml;charset=utf-8');
      SBM.toast('QR vectorial descargado en SVG.', 'ok');
    } catch (error) { SBM.toast('No se pudo exportar el QR en SVG.', 'error'); }
  }
  function downloadQrPng() {
    const canvas = root.querySelector('#bioQr canvas');
    if (!canvas) { SBM.toast('Completa tus datos para generar el QR.', 'error'); return; }
    SBM.downloadDataUrl(`${SBM.slugify(state.name || 'biopro')}-qr.png`, canvas.toDataURL('image/png'));
    SBM.toast('QR descargado en PNG.', 'ok');
  }
  function standaloneHtml() {
    const accent = /^#[0-9a-f]{6}$/i.test(state.accent) ? state.accent : '#a78bfa';
    const links = activeLinks();
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(state.name || 'Tarjeta profesional')}</title>
      <style>
        *{box-sizing:border-box}body{margin:0;min-height:100vh;padding:40px 18px;display:grid;place-items:start center;background:radial-gradient(600px 400px at 50% 0%,${accent}40,transparent 70%),#070b17;color:#f3f7fd;font:15px/1.5 Inter,"Segoe UI",Arial,sans-serif}
        main{width:min(440px,100%);text-align:center}.avatar{width:96px;height:96px;margin:0 auto 14px;display:grid;place-items:center;overflow:hidden;border-radius:50%;border:3px solid ${accent};background:${accent}30;font-size:28px;font-weight:800}.avatar img{width:100%;height:100%;object-fit:cover}
        h1{margin:0;font-size:1.35rem}.role{margin:.2rem 0;color:${accent};font-size:.88rem;font-weight:650}.bio{margin:.6rem 0 1.2rem;color:#b9c7dc;font-size:.9rem}
        .meta{color:#8192a9;font-size:.78rem;margin:.5rem 0 1.1rem}
        a.link{display:flex;align-items:center;justify-content:center;gap:10px;margin:10px 0;padding:13px 16px;border:1px solid ${accent}70;border-radius:14px;background:${accent}22;color:#fff;font-weight:650;text-decoration:none;word-break:break-word}a.link:hover{background:${accent}38}
        .foot{margin-top:22px;color:#7f90a8;font-size:11px}
      </style></head><body><main>
        <div class="avatar">${state.photo ? `<img src="${esc(state.photo)}" alt="">` : esc(initials())}</div>
        <h1>${esc(state.name.trim() || 'Tu nombre profesional')}</h1>
        <p class="role">${esc([state.role.trim(), state.company.trim()].filter(Boolean).join(' · '))}</p>
        ${state.bio.trim() ? `<p class="bio">${esc(state.bio.trim())}</p>` : ''}
        ${state.location.trim() ? `<p class="meta">${esc(state.location.trim())}</p>` : ''}
        ${links.map((l) => `<a class="link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}</a>`).join('')}
        <p class="foot">Tarjeta digital creada con BIOPRO · SBM TECH</p>
      </main></body></html>`;
  }

  root.innerHTML = `
    <div class="sbm-layout sbm-layout-wide">
      <section class="sbm-panel">
        <div class="sbm-panel-head"><div><h2>Tu perfil profesional</h2><p>Los campos vacíos no se muestran en la tarjeta ni en la vCard.</p></div></div>
        <div class="sbm-form-grid">
          <label class="sbm-field">Nombre completo<input class="sbm-input" data-bind="name" value="${esc(state.name)}" placeholder="Joseph Huatuco Buendia"></label>
          <label class="sbm-field">Profesión o cargo<input class="sbm-input" data-bind="role" value="${esc(state.role)}" placeholder="Gerente de tecnología"></label>
          <label class="sbm-field">Empresa o marca<input class="sbm-input" data-bind="company" value="${esc(state.company)}" placeholder="SBM TECH"></label>
          <label class="sbm-field">Ubicación<input class="sbm-input" data-bind="location" value="${esc(state.location)}" placeholder="Huancayo, Perú"></label>
          <label class="sbm-field sbm-full">Biografía breve<textarea class="sbm-textarea" rows="3" data-bind="bio" placeholder="Ayudo a pequeñas empresas a ordenar su tecnología y procesos.">${esc(state.bio)}</textarea></label>
          <label class="sbm-field">Teléfono / WhatsApp<input class="sbm-input" type="tel" data-bind="phone" value="${esc(state.phone)}" placeholder="51973012326"></label>
          <label class="sbm-field">Correo<input class="sbm-input" type="email" data-bind="email" value="${esc(state.email)}" placeholder="nombre@empresa.com"></label>
          <label class="sbm-field">Sitio web<input class="sbm-input" data-bind="website" value="${esc(state.website)}" placeholder="https://www.sbmtech.pe"></label>
          <label class="sbm-field">Color de acento<input type="color" class="sbm-color-input" data-bind="accent" value="${esc(state.accent)}"></label>
          <div class="sbm-field sbm-full">Foto (opcional)
            <div class="sbm-row">
              <input type="file" id="bioPhotoFile" accept="image/png,image/jpeg,image/webp" hidden>
              <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="upload-photo"><i class="fa-solid fa-camera"></i> Subir foto</button>
              ${state.photo ? '<button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="remove-photo">Quitar foto</button>' : ''}
            </div>
            <small>Se recorta en formato circular y se reduce a 320 px; se guarda solo en tu navegador.</small>
          </div>
        </div>
        <div class="sbm-divider-label">Enlaces adicionales</div>
        <div class="sbm-stack" id="bioLinksEditor"></div>
        <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm sbm-mt" data-action="add-link"><i class="fa-solid fa-plus"></i> Agregar enlace</button>
        <hr class="sbm-divider">
        <div class="sbm-row">
          <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-action="vcard"><i class="fa-solid fa-address-card"></i> Descargar vCard</button>
          <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="html"><i class="fa-solid fa-download"></i> Página HTML</button>
          <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="copy-vcard"><i class="fa-solid fa-copy"></i> Copiar vCard</button>
          <button type="button" class="sbm-btn sbm-btn-danger sbm-btn-sm" data-action="clear"><i class="fa-solid fa-eraser"></i> Limpiar todo</button>
        </div>
        <p class="sbm-app-footer-note">La vCard (.vcf) se abre con la app de contactos del teléfono. La página HTML es un archivo local; para compartirla por URL necesitas alojarla.</p>
      </section>
      <aside class="sbm-sticky sbm-stack">
        <section class="sbm-panel">
          <div class="sbm-panel-head"><div><h2>Vista previa de la tarjeta</h2><p id="bioLinkCount">0 canales visibles</p></div></div>
          <div class="phone-frame" id="bioPreview"></div>
        </section>
        <section class="sbm-panel sbm-panel-soft">
          <div class="sbm-panel-head"><div><h2>QR de contacto</h2><p>Al escanearlo, el teléfono reconoce tus datos de contacto.</p></div></div>
          <div id="bioQr" class="sbm-center"></div>
          <div class="sbm-row sbm-mt" style="justify-content:center">
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="qr-png"><i class="fa-solid fa-download"></i> PNG</button>
            <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="qr-svg"><i class="fa-solid fa-download"></i> SVG</button>
          </div>
          <p class="sbm-app-footer-note">El QR contiene solo los datos esenciales de contacto para mantenerlo legible.</p>
        </section>
      </aside>
    </div>`;

  root.addEventListener('input', (event) => {
    const t = event.target;
    if (t.dataset.bind) {
      state[t.dataset.bind] = t.value;
      saveDraft();
      renderPreview();
      updateQrDebounced();
      if (t.dataset.bind === 'accent') {
        const screen = root.querySelector('.phone-screen');
        if (screen) screen.style.setProperty('--phone-accent', state.accent);
      }
    } else if (t.dataset.linkKey) {
      const item = state.links[Number(t.dataset.linkIndex)];
      if (item) item[t.dataset.linkKey] = t.value;
      saveDraft();
      renderPreview();
      updateQrDebounced();
    }
  });
  root.addEventListener('click', (event) => {
    const move = event.target.closest('[data-move-link]');
    if (move) {
      const [idx, dir] = move.dataset.moveLink.split(':').map(Number);
      const to = idx + dir;
      if (to < 0 || to >= state.links.length) return;
      const [item] = state.links.splice(idx, 1);
      state.links.splice(to, 0, item);
      renderLinkRows(); saveDraft(); renderPreview(); updateQrDebounced();
      return;
    }
    const del = event.target.closest('[data-remove-link]');
    if (del) {
      state.links.splice(Number(del.dataset.removeLink), 1);
      if (!state.links.length) state.links.push({ id: uid('link'), label: '', url: '' });
      renderLinkRows(); saveDraft(); renderPreview(); updateQrDebounced();
      return;
    }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    const act = action.dataset.action;
    if (act === 'add-link') {
      if (state.links.length >= 15) { SBM.toast('Puedes agregar hasta 15 enlaces adicionales.', 'error'); return; }
      state.links.push({ id: uid('link'), label: '', url: '' });
      renderLinkRows(); saveDraft(); renderPreview();
      return;
    }
    if (act === 'upload-photo') { root.querySelector('#bioPhotoFile').click(); return; }
    if (act === 'remove-photo') {
      state.photo = ''; saveDraft();
      root.querySelector('[data-action="remove-photo"]')?.remove();
      renderPreview(); updateQr();
      return;
    }
    if (act === 'vcard') { downloadVcard(); return; }
    if (act === 'copy-vcard') { copyVcard(); return; }
    if (act === 'html') {
      if (!state.name.trim()) { SBM.toast('Agrega tu nombre antes de descargar la página.', 'error'); return; }
      SBM.download(`${SBM.slugify(state.name)}-tarjeta.html`, standaloneHtml(), 'text/html;charset=utf-8');
      SBM.toast('Página HTML descargada.', 'ok');
      return;
    }
    if (act === 'qr-png') { downloadQrPng(); return; }
    if (act === 'qr-svg') { downloadQrSvg(); return; }
    if (act === 'clear') {
      if (!confirm('¿Limpiar tu tarjeta profesional guardada?')) return;
      state = defaultState();
      SBM.store.remove(DRAFT_KEY);
      root.querySelectorAll('[data-bind]').forEach((el) => { if (el.type !== 'file') el.value = state[el.dataset.bind] ?? ''; });
      root.querySelector('[data-action="remove-photo"]')?.remove();
      renderLinkRows(); renderPreview(); updateQr();
      SBM.toast('Tarjeta reiniciada.', 'ok');
    }
  });
  root.addEventListener('change', (event) => {
    if (event.target.id !== 'bioPhotoFile') return;
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { SBM.toast('Usa una imagen PNG, JPG o WebP.', 'error'); return; }
    if (file.size > 4 * 1024 * 1024) { SBM.toast('La imagen supera 4 MB. Elige una más pequeña.', 'error'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext('2d');
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale, h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        try {
          state.photo = canvas.toDataURL('image/jpeg', 0.84);
          saveDraft();
          if (!root.querySelector('[data-action="remove-photo"]')) {
            const uploadBtn = root.querySelector('[data-action="upload-photo"]');
            const removeBtn = document.createElement('button');
            removeBtn.type = 'button'; removeBtn.className = 'sbm-btn sbm-btn-ghost sbm-btn-sm';
            removeBtn.dataset.action = 'remove-photo'; removeBtn.textContent = 'Quitar foto';
            uploadBtn.after(removeBtn);
          }
          renderPreview();
          SBM.toast('Foto actualizada en la tarjeta.', 'ok');
        } catch (error) { SBM.toast('No se pudo procesar la imagen.', 'error'); }
      };
      img.onerror = () => SBM.toast('No se pudo leer la imagen.', 'error');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  });

  renderLinkRows();
  renderPreview();
  updateQr();
})();
