/* DMA GYM · interacciones de las landings (propuestas SBM TECH) */
(() => {
  'use strict';

  const form = document.querySelector('#leadForm');
  const feedback = document.querySelector('#formFeedback');
  if (!form) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;
    const data = new FormData(form);
    const nombre = String(data.get('nombre') || '').trim();
    const telefono = String(data.get('telefono') || '').trim();
    const interes = String(data.get('interes') || '').trim();
    if (!nombre || !telefono || !interes) {
      if (feedback) feedback.textContent = 'Completa tu nombre, WhatsApp y el motivo de consulta.';
      return;
    }
    const lines = [
      'Hola DMA GYM, quiero más información.',
      `Mi nombre: ${nombre}`,
      `Mi WhatsApp: ${telefono}`,
      `Me interesa: ${interes}`,
      '¿Me confirman disponibilidad y condiciones vigentes?',
    ];
    const url = `https://wa.me/51977238786?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener');
    if (feedback) {
      feedback.textContent = 'Abrimos WhatsApp con tu consulta lista. Si no se abrió, escríbenos al 977 238 786.';
    }
    form.reset();
  });
})();
