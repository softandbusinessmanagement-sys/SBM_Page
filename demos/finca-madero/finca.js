/* Muestra de diseño · Finca Madero (SBM TECH) */
(function () {
  'use strict';
  const $ = (s, ctx) => (ctx || document).querySelector(s);
  const $$ = (s, ctx) => Array.from((ctx || document).querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* menú móvil */
  const toggle = $('[data-nav-toggle]');
  const menu = $('#fm-menu');
  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const open = menu.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    $$('a', menu).forEach((a) => a.addEventListener('click', () => {
      menu.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }));
  }

  /* carrusel de portada */
  const slides = $$('.fm-slide');
  const dots = $$('[data-slide-to]');
  let current = 0;
  let timer = null;
  function showSlide(i) {
    if (!slides.length) return;
    current = (i + slides.length) % slides.length;
    slides.forEach((img, idx) => {
      const on = idx === current;
      img.classList.toggle('is-active', on);
      img.setAttribute('aria-hidden', String(!on));
    });
    dots.forEach((dot, idx) => {
      const on = idx === current;
      dot.classList.toggle('is-active', on);
      if (on) dot.setAttribute('aria-current', 'true'); else dot.removeAttribute('aria-current');
    });
  }
  function restart() {
    if (timer) clearInterval(timer);
    if (reduce || slides.length < 2) return;
    timer = setInterval(() => { if (!document.hidden) showSlide(current + 1); }, 6500);
  }
  const prevBtn = $('[data-slide="prev"]');
  const nextBtn = $('[data-slide="next"]');
  if (prevBtn) prevBtn.addEventListener('click', () => { showSlide(current - 1); restart(); });
  if (nextBtn) nextBtn.addEventListener('click', () => { showSlide(current + 1); restart(); });
  dots.forEach((dot) => dot.addEventListener('click', () => { showSlide(Number(dot.dataset.slideTo)); restart(); }));
  const hero = $('.fm-hero');
  if (hero) {
    hero.addEventListener('mouseenter', () => { if (timer) clearInterval(timer); timer = null; });
    hero.addEventListener('mouseleave', restart);
    hero.addEventListener('focusin', () => { if (timer) clearInterval(timer); timer = null; });
    hero.addEventListener('focusout', restart);
  }
  showSlide(0);
  restart();

  /* carrusel de galería */
  const track = $('#galleryTrack');
  if (track) {
    const step = () => {
      const item = track.querySelector('.fm-gal-item');
      return item ? item.getBoundingClientRect().width + 14 : 320;
    };
    const prev = $('[data-gal-prev]');
    const next = $('[data-gal-next]');
    if (prev) prev.addEventListener('click', () => track.scrollBy({ left: -step() * 1.5, behavior: reduce ? 'auto' : 'smooth' }));
    if (next) next.addEventListener('click', () => track.scrollBy({ left: step() * 1.5, behavior: reduce ? 'auto' : 'smooth' }));
  }

  /* lightbox de galería */
  const galItems = $$('.fm-gal-item');
  const lightbox = $('#lightbox');
  const lbImg = $('#lightboxImg');
  const lbCap = $('#lightboxCaption');
  const lbCount = $('#lightboxCount');
  let lbIndex = 0;
  const photos = galItems.map((btn) => ({
    full: btn.dataset.full || (btn.querySelector('img') || {}).src || '',
    caption: btn.dataset.caption || '',
    alt: (btn.querySelector('img') || {}).alt || ''
  }));
  function renderLightbox() {
    const p = photos[lbIndex];
    if (!p || !lbImg) return;
    lbImg.src = p.full;
    lbImg.alt = p.alt;
    if (lbCap) lbCap.textContent = p.caption;
    if (lbCount) lbCount.textContent = (lbIndex + 1) + ' / ' + photos.length;
  }
  function openLightbox(index) {
    if (!lightbox || !photos.length) return;
    lbIndex = (index + photos.length) % photos.length;
    renderLightbox();
    if (typeof lightbox.showModal === 'function') {
      if (!lightbox.open) lightbox.showModal();
    } else {
      lightbox.setAttribute('open', '');
    }
    document.body.classList.add('fm-lightbox-open');
  }
  function closeLightbox() {
    if (!lightbox) return;
    if (typeof lightbox.close === 'function' && lightbox.open) lightbox.close();
    else lightbox.removeAttribute('open');
    document.body.classList.remove('fm-lightbox-open');
  }
  galItems.forEach((btn, idx) => btn.addEventListener('click', () => openLightbox(idx)));
  const lbClose = $('#lightboxClose');
  const lbPrev = $('#lightboxPrev');
  const lbNext = $('#lightboxNext');
  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', () => { lbIndex = (lbIndex - 1 + photos.length) % photos.length; renderLightbox(); });
  if (lbNext) lbNext.addEventListener('click', () => { lbIndex = (lbIndex + 1) % photos.length; renderLightbox(); });
  if (lightbox) {
    lightbox.addEventListener('close', () => document.body.classList.remove('fm-lightbox-open'));
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
    lightbox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { lbIndex = (lbIndex - 1 + photos.length) % photos.length; renderLightbox(); }
      if (e.key === 'ArrowRight') { lbIndex = (lbIndex + 1) % photos.length; renderLightbox(); }
    });
    document.addEventListener('keydown', (e) => {
      if (!lightbox.open) return;
      if (e.key === 'ArrowLeft') { lbIndex = (lbIndex - 1 + photos.length) % photos.length; renderLightbox(); }
      if (e.key === 'ArrowRight') { lbIndex = (lbIndex + 1) % photos.length; renderLightbox(); }
    });
  }

  /* formulario consulta -> WhatsApp 982 048 563 */
  const form = $('#consultaForm');
  const dateInput = $('#eventDate');
  if (dateInput) {
    const today = new Date();
    const iso = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    dateInput.min = iso;
  }
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const status = $('#formStatus');
      const tipo = $('#eventType').value;
      const fecha = $('#eventDate').value;
      const invitados = Number($('#eventGuests').value);
      const nombre = ($('#eventName').value || '').trim();
      if (!tipo || !fecha || !Number.isFinite(invitados) || invitados < 1) {
        if (status) status.textContent = 'Completa tipo de evento, fecha e invitados para armar tu mensaje.';
        return;
      }
      const fechaLarga = new Date(fecha + 'T12:00:00').toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      const lines = ['Hola Finca Madero, quisiera consultar disponibilidad para mi evento.'];
      if (nombre) lines.push('Mi nombre: ' + nombre);
      lines.push('Tipo de evento: ' + tipo);
      lines.push('Fecha estimada: ' + fechaLarga);
      lines.push('Número de invitados: ' + invitados);
      lines.push('¿Podrían confirmarme disponibilidad y paquetes?');
      const url = 'https://wa.me/51982048563?text=' + encodeURIComponent(lines.join('\n'));
      window.open(url, '_blank', 'noopener,noreferrer');
      if (status) status.textContent = 'Abrimos WhatsApp con tu consulta lista. Si no se abrió, escríbenos al 982 048 563.';
    });
  }

  /* aparición suave */
  const revealTargets = $$('.fm-ambiente, .fm-package, .fm-step-grid li, .fm-event-grid article');
  if (revealTargets.length && !reduce && 'IntersectionObserver' in window) {
    revealTargets.forEach((el) => el.classList.add('reveal'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12 });
    revealTargets.forEach((el) => io.observe(el));
  }
}());
