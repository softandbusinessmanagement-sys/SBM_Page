(function () {
  'use strict';
  const root = document.getElementById('toolRoot');
  if (!root || !window.SBM) return;
  const { escape: esc, uid } = SBM;
  const L = window.SBMToolLogic;
  const DRAFT_KEY = 'sbm_linkpro_draft_v2';

  const defaultState = () => ({
    name: '', handle: '', tagline: '', avatar: '', accent: '#38bdf8',
    whatsapp: '', whatsappMsg: 'Hola, vengo desde tu página de enlaces y quisiera más información.',
    email: '', website: '', instagram: '', facebook: '', tiktok: '', linkedin: '',
    links: [{ id: uid('link'), label: '', url: '' }],
  });
  let state = defaultState();
  const saved = SBM.store.get(DRAFT_KEY, null);
  if (saved && typeof saved === 'object') {
    state = { ...state, ...saved, links: Array.isArray(saved.links) && saved.links.length ? saved.links.map((l) => ({ ...l, id: l.id || uid('link') })) : defaultState().links };
    if (!/^#[0-9a-f]{6}$/i.test(state.accent || '')) state.accent = '#38bdf8';
  }
  const saveDraft = SBM.debounce(() => SBM.store.set(DRAFT_KEY, state), 300);

  function normalizeUrl(raw) {
    const value = String(raw || '').trim();
    if (!value) return '';
    if (/^(https?:\/\/|mailto:|tel:)/i.test(value)) return SBM.safeUrl(value);
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return `mailto:${value}`;
    if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(value)) return SBM.safeUrl(`https://${value}`);
    return '';
  }
  function socialUrl(platform, raw) {
    const value = String(raw || '').trim();
    if (!value) return '';
    if (/^https?:\/\//i.test(value)) return SBM.safeUrl(value);
    const handle = value.replace(/^@/, '').replace(/[^\w.]/g, '');
    if (!handle) return '';
    const bases = { instagram: 'https://instagram.com/', facebook: 'https://facebook.com/', tiktok: 'https://tiktok.com/@', linkedin: 'https://linkedin.com/in/' };
    return bases[platform] ? bases[platform] + handle : '';
  }
  function profileLinks() {
    const list = [];
    if (L.normalizePhone(state.whatsapp)) list.push({ label: 'Escríbeme por WhatsApp', icon: 'fa-whatsapp', brand: true, url: L.buildWhatsAppUrl(state.whatsapp, state.whatsappMsg) });
    if (state.email.trim()) list.push({ label: 'Enviar correo', icon: 'fa-envelope', url: `mailto:${state.email.trim()}` });
    const web = normalizeUrl(state.website);
    if (web && /^https?:/i.test(web)) list.push({ label: 'Visitar sitio web', icon: 'fa-globe', url: web });
    const socials = [
      ['instagram', 'Instagram', 'fa-instagram'], ['facebook', 'Facebook', 'fa-facebook-f'],
      ['tiktok', 'TikTok', 'fa-tiktok'], ['linkedin', 'LinkedIn', 'fa-linkedin-in'],
    ];
    socials.forEach(([key, label, icon]) => {
      const url = socialUrl(key, state[key]);
      if (url) list.push({ label, icon, brand: true, url });
    });
    state.links.forEach((l) => {
      const url = normalizeUrl(l.url);
      const label = l.label.trim() || 'Enlace';
      if (url) list.push({ label, icon: url.startsWith('mailto:') ? 'fa-envelope' : url.startsWith('tel:') ? 'fa-phone' : 'fa-arrow-up-right-from-square', url });
    });
    return list;
  }
  function initials() {
    const source = state.name.trim() || state.handle.trim() || 'SBM';
    return source.split(/\s+/).slice(0, 2).map((w) => w[0] ? w[0].toUpperCase() : '').join('') || 'S';
  }
  function renderPreview() {
    const box = root.querySelector('#linkPreview');
    if (!box) return;
    const links = profileLinks();
    box.innerHTML = `<div class="phone-screen" style="--phone-accent:${esc(state.accent)}">
      <div class="phone-avatar">${state.avatar ? `<img src="${esc(state.avatar)}" alt="Foto de ${esc(state.name || 'perfil')}">` : esc(initials())}</div>
      <h2 class="phone-name">${esc(state.name.trim() || 'Tu nombre o marca')}</h2>
      ${state.handle.trim() ? `<p class="sbm-small" style="margin:.15rem 0 .35rem;color:color-mix(in srgb, ${esc(state.accent)} 75%, #fff)">@${esc(state.handle.trim().replace(/^@/, ''))}</p>` : ''}
      <p class="phone-bio">${esc(state.tagline.trim() || 'Agrega una descripción breve para presentar tu negocio.')}</p>
      ${links.length ? links.map((l) => `<a class="phone-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><i class="${l.brand ? 'fa-brands' : 'fa-solid'} ${esc(l.icon)}" aria-hidden="true"></i>${esc(l.label)}</a>`).join('') : '<p class="phone-bio" style="margin-top:1.4rem">Tus enlaces aparecerán aquí.</p>'}
      <p class="phone-foot">Creado con LINKPRO · SBM TECH</p>
    </div>`;
  }
  function renderLinkRows() {
    const wrap = root.querySelector('#linksEditor');
    if (!wrap) return;
    wrap.innerHTML = state.links.map((l, i) => `<div class="sbm-entry" data-link-row="${esc(l.id)}">
        <div class="sbm-entry-head"><span>Enlace ${i + 1}</span><span class="sbm-row">
          <button type="button" class="sbm-mini-btn" data-move-link="${i}:-1" aria-label="Subir enlace" title="Subir"><i class="fa-solid fa-arrow-up"></i></button>
          <button type="button" class="sbm-mini-btn" data-move-link="${i}:1" aria-label="Bajar enlace" title="Bajar"><i class="fa-solid fa-arrow-down"></i></button>
          <button type="button" class="sbm-mini-btn sbm-danger" data-remove-link="${i}" aria-label="Eliminar enlace" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
        </span></div>
        <div class="sbm-form-grid">
          <label class="sbm-field">Texto del botón<input class="sbm-input" data-link-index="${i}" data-link-key="label" value="${esc(l.label)}" placeholder="Ver catálogo"></label>
          <label class="sbm-field">URL<input class="sbm-input" data-link-index="${i}" data-link-key="url" value="${esc(l.url)}" placeholder="https://..."></label>
        </div>
      </div>`).join('');
  }
  function updateQr() {
    const box = root.querySelector('#linkQr');
    const label = root.querySelector('#linkQrLabel');
    if (!box || !window.QRCodeLib) return;
    const links = profileLinks();
    const primary = links.find((l) => /^https?:/i.test(l.url));
    if (!primary) {
      box.innerHTML = '<p class="sbm-empty"><i class="fa-solid fa-qrcode"></i>Agrega WhatsApp, una web o un enlace HTTPS para generar el QR.</p>';
      if (label) label.textContent = 'Sin destino';
      return;
    }
    box.innerHTML = '';
    QRCodeLib.toCanvas(primary.url, { width: 190, margin: 1, color: { dark: '#0b1324', light: '#ffffff' } }).then((canvas) => {
      canvas.style.borderRadius = '10px';
      canvas.style.background = '#fff';
      canvas.style.padding = '8px';
      canvas.style.maxWidth = '100%';
      canvas.style.height = 'auto';
      canvas.dataset.qrUrl = primary.url;
      box.appendChild(canvas);
      if (label) label.textContent = primary.label;
    }).catch(() => {
      box.innerHTML = '<p class="sbm-empty">No se pudo generar el QR.</p>';
    });
  }
  const updateQrDebounced = SBM.debounce(updateQr, 350);

  function standaloneHtml() {
    const links = profileLinks();
    const accent = /^#[0-9a-f]{6}$/i.test(state.accent) ? state.accent : '#38bdf8';
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(state.name || 'Mi página de enlaces')}</title>
      <style>
        *{box-sizing:border-box}body{margin:0;min-height:100vh;padding:40px 18px;display:grid;place-items:start center;background:radial-gradient(600px 400px at 50% 0%,${accent}40,transparent 70%),#070b17;color:#f3f7fd;font:15px/1.5 Inter,"Segoe UI",Arial,sans-serif}
        main{width:min(430px,100%);text-align:center}.avatar{width:92px;height:92px;margin:0 auto 14px;display:grid;place-items:center;overflow:hidden;border-radius:50%;border:3px solid ${accent};background:${accent}30;font-size:28px;font-weight:800}.avatar img{width:100%;height:100%;object-fit:cover}
        h1{margin:0;font-size:1.35rem}.handle{margin:.15rem 0 .4rem;color:${accent};font-size:.85rem}.bio{margin:.5rem 0 1.4rem;color:#b9c7dc;font-size:.9rem}
        a.link{display:flex;align-items:center;justify-content:center;gap:10px;margin:11px 0;padding:14px 16px;border:1px solid ${accent}70;border-radius:14px;background:${accent}22;color:#fff;font-weight:650;text-decoration:none;word-break:break-word}a.link:hover{background:${accent}38}
        .foot{margin-top:22px;color:#7f90a8;font-size:11px}
      </style></head><body><main>
        <div class="avatar">${state.avatar ? `<img src="${esc(state.avatar)}" alt="">` : esc(initials())}</div>
        <h1>${esc(state.name.trim() || 'Mi página de enlaces')}</h1>
        ${state.handle.trim() ? `<p class="handle">@${esc(state.handle.trim().replace(/^@/, ''))}</p>` : ''}
        ${state.tagline.trim() ? `<p class="bio">${esc(state.tagline.trim())}</p>` : ''}
        ${links.map((l) => `<a class="link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}</a>`).join('')}
        <p class="foot">Creado con LINKPRO · SBM TECH</p>
      </main></body></html>`;
  }
  function copyAllLinks() {
    const links = profileLinks();
    if (!links.length) { SBM.toast('Agrega al menos un enlace válido.', 'error'); return; }
    SBM.copy(links.map((l) => `${l.label}: ${l.url}`).join('\n'), 'Enlaces copiados.');
  }
  function downloadProfile() {
    const links = profileLinks();
    if (!state.name.trim() && !links.length) { SBM.toast('Agrega tu nombre o un enlace antes de descargar.', 'error'); return; }
    SBM.download(`${SBM.slugify(state.name || 'linkpro')}-enlaces.html`, standaloneHtml(), 'text/html;charset=utf-8');
    SBM.toast('Página HTML descargada. Súbela a tu hosting para obtener una URL pública.', 'ok');
  }
  function downloadQr() {
    const canvas = root.querySelector('#linkQr canvas');
    if (!canvas) { SBM.toast('Primero agrega un enlace HTTPS o WhatsApp para generar el QR.', 'error'); return; }
    SBM.downloadDataUrl(`${SBM.slugify(state.name || 'linkpro')}-qr.png`, canvas.toDataURL('image/png'));
    SBM.toast('QR descargado en PNG.', 'ok');
  }

  root.innerHTML = `
    <div class="sbm-layout sbm-layout-wide">
      <section class="sbm-panel">
        <div class="sbm-panel-head"><div><h2>Perfil y enlaces</h2><p>Completa tus canales; los vacíos no aparecen en la vista previa.</p></div></div>
        <div class="sbm-form-grid">
          <label class="sbm-field">Nombre o marca<input class="sbm-input" data-bind="name" value="${esc(state.name)}" placeholder="Ej: Estudio Contable Andino"></label>
          <label class="sbm-field">Usuario o identificador (opcional)<input class="sbm-input" data-bind="handle" value="${esc(state.handle)}" placeholder="estudioandino"></label>
          <label class="sbm-field sbm-full">Descripción breve<textarea class="sbm-textarea" rows="2" data-bind="tagline" placeholder="Asesoría contable y tributaria para pequeñas empresas en Huancayo.">${esc(state.tagline)}</textarea></label>
          <label class="sbm-field">Color de acento<input type="color" class="sbm-color-input" data-bind="accent" value="${esc(state.accent)}"></label>
          <div class="sbm-field">Foto o logo (opcional)
            <div class="sbm-row">
              <input type="file" id="linkAvatarFile" accept="image/png,image/jpeg,image/webp" hidden>
              <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="upload-avatar"><i class="fa-solid fa-image"></i> Subir imagen</button>
              ${state.avatar ? '<button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="remove-avatar">Quitar</button>' : ''}
            </div>
            <small>Se reduce a 256 px y se guarda solo en tu borrador local.</small>
          </div>
        </div>
        <div class="sbm-divider-label">Contacto y redes</div>
        <div class="sbm-form-grid">
          <label class="sbm-field">WhatsApp (con código de país)<input class="sbm-input" type="tel" data-bind="whatsapp" value="${esc(state.whatsapp)}" placeholder="51973012326"></label>
          <label class="sbm-field">Correo<input class="sbm-input" type="email" data-bind="email" value="${esc(state.email)}" placeholder="contacto@empresa.com"></label>
          <label class="sbm-field sbm-full">Mensaje inicial de WhatsApp<input class="sbm-input" data-bind="whatsappMsg" value="${esc(state.whatsappMsg)}" placeholder="Hola, quisiera más información."></label>
          <label class="sbm-field">Sitio web<input class="sbm-input" data-bind="website" value="${esc(state.website)}" placeholder="https://miempresa.com"></label>
          <label class="sbm-field">Instagram<input class="sbm-input" data-bind="instagram" value="${esc(state.instagram)}" placeholder="@miempresa"></label>
          <label class="sbm-field">Facebook<input class="sbm-input" data-bind="facebook" value="${esc(state.facebook)}" placeholder="https://facebook.com/miempresa"></label>
          <label class="sbm-field">TikTok<input class="sbm-input" data-bind="tiktok" value="${esc(state.tiktok)}" placeholder="@miempresa"></label>
          <label class="sbm-field">LinkedIn<input class="sbm-input" data-bind="linkedin" value="${esc(state.linkedin)}" placeholder="https://linkedin.com/in/tu-perfil"></label>
        </div>
        <div class="sbm-divider-label">Enlaces personalizados</div>
        <div class="sbm-stack" id="linksEditor"></div>
        <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm sbm-mt" data-action="add-link"><i class="fa-solid fa-plus"></i> Agregar enlace</button>
        <hr class="sbm-divider">
        <div class="sbm-row">
          <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-action="download"><i class="fa-solid fa-download"></i> Descargar página HTML</button>
          <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="copy-links"><i class="fa-solid fa-copy"></i> Copiar enlaces</button>
          <button type="button" class="sbm-btn sbm-btn-danger sbm-btn-sm" data-action="clear"><i class="fa-solid fa-eraser"></i> Limpiar todo</button>
        </div>
        <p class="sbm-app-footer-note">La descarga crea un archivo HTML autónomo. Para compartir una dirección como sbmtech.pe/tu-marca necesitas publicarlo en un hosting; LINKPRO no aloja páginas.</p>
      </section>
      <aside class="sbm-sticky sbm-stack">
        <section class="sbm-panel">
          <div class="sbm-panel-head"><div><h2>Vista previa móvil</h2><p>Así se verán tus enlaces en un celular.</p></div></div>
          <div class="phone-frame" id="linkPreview"></div>
        </section>
        <section class="sbm-panel sbm-panel-soft">
          <div class="sbm-panel-head"><div><h2>QR del enlace principal</h2><p id="linkQrLabel">Sin destino</p></div></div>
          <div id="linkQr" class="sbm-center"></div>
          <div class="sbm-row sbm-mt" style="justify-content:center">
            <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="download-qr"><i class="fa-solid fa-qrcode"></i> Descargar QR</button>
          </div>
        </section>
      </aside>
    </div>`;

  function refreshPreview() {
    renderPreview();
    updateQrDebounced();
  }
  root.addEventListener('input', (event) => {
    const t = event.target;
    if (t.dataset.bind) {
      state[t.dataset.bind] = t.value;
      saveDraft();
      refreshPreview();
    } else if (t.dataset.linkKey) {
      const item = state.links[Number(t.dataset.linkIndex)];
      if (item) item[t.dataset.linkKey] = t.value;
      saveDraft();
      refreshPreview();
    }
    if (t.dataset.bind === 'accent') {
      const screen = root.querySelector('.phone-screen');
      if (screen) screen.style.setProperty('--phone-accent', state.accent);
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
      renderLinkRows(); saveDraft(); refreshPreview();
      return;
    }
    const del = event.target.closest('[data-remove-link]');
    if (del) {
      state.links.splice(Number(del.dataset.removeLink), 1);
      if (!state.links.length) state.links.push({ id: uid('link'), label: '', url: '' });
      renderLinkRows(); saveDraft(); refreshPreview();
      return;
    }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    if (action.dataset.action === 'add-link') {
      if (state.links.length >= 20) { SBM.toast('Puedes agregar hasta 20 enlaces personalizados.', 'error'); return; }
      state.links.push({ id: uid('link'), label: '', url: '' });
      renderLinkRows(); saveDraft(); refreshPreview();
      const inputs = root.querySelectorAll('[data-link-index]');
      if (inputs.length) inputs[inputs.length - 2].focus();
      return;
    }
    if (action.dataset.action === 'upload-avatar') { root.querySelector('#linkAvatarFile').click(); return; }
    if (action.dataset.action === 'remove-avatar') {
      state.avatar = ''; saveDraft();
      root.querySelector('[data-action="upload-avatar"]').closest('.sbm-field').querySelectorAll('[data-action="remove-avatar"]').forEach((b) => b.remove());
      refreshPreview();
      return;
    }
    if (action.dataset.action === 'download') { downloadProfile(); return; }
    if (action.dataset.action === 'copy-links') { copyAllLinks(); return; }
    if (action.dataset.action === 'download-qr') { downloadQr(); return; }
    if (action.dataset.action === 'clear') {
      if (!confirm('¿Limpiar tu perfil y todos los enlaces?')) return;
      state = defaultState();
      SBM.store.remove(DRAFT_KEY);
      root.querySelectorAll('[data-bind]').forEach((el) => {
        if (el.type !== 'file') el.value = state[el.dataset.bind] ?? '';
      });
      renderLinkRows(); renderPreview(); updateQr();
      SBM.toast('Perfil reiniciado.', 'ok');
    }
  });

  root.addEventListener('change', (event) => {
    if (event.target.id !== 'linkAvatarFile') return;
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { SBM.toast('Usa una imagen PNG, JPG o WebP.', 'error'); return; }
    if (file.size > 4 * 1024 * 1024) { SBM.toast('La imagen supera 4 MB. Elige una más pequeña.', 'error'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext('2d');
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale, h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        try {
          state.avatar = canvas.toDataURL('image/jpeg', 0.82);
          saveDraft();
          if (!root.querySelector('[data-action="remove-avatar"]')) {
            const uploadBtn = root.querySelector('[data-action="upload-avatar"]');
            const removeBtn = document.createElement('button');
            removeBtn.type = 'button'; removeBtn.className = 'sbm-btn sbm-btn-ghost sbm-btn-sm';
            removeBtn.dataset.action = 'remove-avatar'; removeBtn.textContent = 'Quitar';
            uploadBtn.after(removeBtn);
          }
          refreshPreview();
          SBM.toast('Imagen cargada en la vista previa.', 'ok');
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
