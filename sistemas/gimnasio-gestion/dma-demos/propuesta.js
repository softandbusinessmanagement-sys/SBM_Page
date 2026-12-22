(() => {
  'use strict';

  const styles = {
    impacto: {
      title: 'DMA GYM | Potencia',
      kicker: 'EL TAMBO · HUANCAYO',
      headline: 'ROMPE TUS LÍMITES. TRANSFORMA TU CUERPO.',
      subhead: 'La disciplina te lleva donde la motivación no alcanza. Entrena con energía en DMA GYM.',
      side: 'ENTRENA CON PROPÓSITO · SUPERA TUS LÍMITES',
    },
    propuesta: {
      title: 'DMA GYM | Propuesta web',
      kicker: 'BIENVENIDO A DMA GYM · EL TAMBO',
      headline: 'ES HORA DE LOGRAR TUS OBJETIVOS.',
      subhead: '¡Únete a nosotros y descubre el poder de tu potencial!',
      side: 'FUERZA PARA CADA META',
    },
    legado: {
      title: 'DMA GYM | Legado',
      kicker: 'FUERZA CON HISTORIA · EL TAMBO',
      headline: 'CINCO AÑOS DE FUERZA. TODA UNA VIDA DE METAS.',
      subhead: 'Celebra tus logros, descubre tu potencial y escribe el siguiente capítulo con DMA.',
      side: 'UNA COMUNIDAD · MUCHAS HISTORIAS',
    },
    comunidad: {
      title: 'DMA GYM | Movimiento',
      kicker: 'TU ESPACIO · TU RITMO · TU META',
      headline: 'ENTRENA A TU RITMO. AVANZA A TU MANERA.',
      subhead: 'Musculación, clases y acompañamiento para que entrenes a tu manera.',
      side: 'MÁS MOVIMIENTO · MÁS BIENESTAR',
    },
  };

  const selectedStyle = new URLSearchParams(window.location.search).get('estilo')
    || document.documentElement.dataset.style;
  const style = styles[selectedStyle] ? selectedStyle : 'impacto';
  document.documentElement.dataset.style = style;
  document.title = styles[style].title;
  document.querySelectorAll('[data-copy]').forEach((element) => {
    element.textContent = styles[style][element.dataset.copy];
  });

  document.querySelector('#free-pass-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const feedback = document.querySelector('#form-feedback');
    feedback.textContent = '¡Gracias! Esto es una demo: no guardamos tus datos. Escríbenos por WhatsApp para coordinar tu visita.';
    event.currentTarget.reset();
  });
})();
