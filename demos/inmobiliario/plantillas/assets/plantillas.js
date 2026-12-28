/* Interacciones compartidas de las plantillas inmobiliarias SBM TECH (sin dependencias). */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    /* Menú móvil */
    document.querySelectorAll('[data-nav-toggle]').forEach(function (btn) {
      const menu = document.getElementById(btn.getAttribute('aria-controls'));
      if (!menu) return;
      btn.addEventListener('click', function () {
        const open = menu.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', String(open));
        document.body.classList.toggle('nav-open', open);
      });
      menu.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
          menu.classList.remove('is-open');
          btn.setAttribute('aria-expanded', 'false');
          document.body.classList.remove('nav-open');
        });
      });
    });

    /* Slider del hero (plantilla Verde Corporativo) */
    document.querySelectorAll('[data-slider]').forEach(function (slider) {
      const slides = Array.from(slider.querySelectorAll('.vv-slide'));
      const dots = Array.from(slider.querySelectorAll('[data-slide-to]'));
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let index = Math.max(0, slides.findIndex(function (s) { return s.classList.contains('is-active'); }));
      let timer = null;
      let paused = false;
      function show(n) {
        index = (n + slides.length) % slides.length;
        slides.forEach(function (s, i) {
          const on = i === index;
          s.classList.toggle('is-active', on);
          s.setAttribute('aria-hidden', String(!on));
          s.querySelectorAll('a, button').forEach(function (el) {
            if (on) el.removeAttribute('tabindex');
            else el.setAttribute('tabindex', '-1');
          });
        });
        dots.forEach(function (d, i) {
          const on = i === index;
          d.classList.toggle('is-active', on);
          if (on) d.setAttribute('aria-current', 'true');
          else d.removeAttribute('aria-current');
        });
      }
      function stop() { if (timer) { clearInterval(timer); timer = null; } }
      function start() {
        stop();
        if (reduce) return;
        timer = setInterval(function () {
          if (!paused && !document.hidden) show(index + 1);
        }, 6500);
      }
      slider.querySelectorAll('[data-slide-prev]').forEach(function (b) {
        b.addEventListener('click', function () { show(index - 1); start(); });
      });
      slider.querySelectorAll('[data-slide-next]').forEach(function (b) {
        b.addEventListener('click', function () { show(index + 1); start(); });
      });
      dots.forEach(function (d) {
        d.addEventListener('click', function () { show(Number(d.dataset.slideTo)); start(); });
      });
      slider.addEventListener('mouseenter', function () { paused = true; });
      slider.addEventListener('mouseleave', function () { paused = false; });
      slider.addEventListener('focusin', function () { paused = true; });
      slider.addEventListener('focusout', function () { paused = false; });
      show(index);
      start();
    });

    /* Formularios que abren WhatsApp con el mensaje armado */
    document.querySelectorAll('form[data-wa-form]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;
        const number = form.dataset.waNumber || '51973012326';
        const prefix = form.dataset.waPrefix || 'Hola, quiero información';
        const lines = [prefix];
        form.querySelectorAll('input[name], select[name], textarea[name]').forEach(function (field) {
          if (field.type === 'hidden') return;
          let value = '';
          if (field.type === 'checkbox') value = field.checked ? 'Sí' : '';
          else value = String(field.value || '').trim();
          if (!value) return;
          lines.push((field.dataset.label || field.name) + ': ' + value);
        });
        const url = 'https://wa.me/' + number + '?text=' + encodeURIComponent(lines.join('\n'));
        const status = form.querySelector('[data-form-status]');
        if (status) status.textContent = 'Abrimos WhatsApp con tu consulta. Si no se abrió, escríbenos al 973 012 326.';
        window.open(url, '_blank', 'noopener,noreferrer');
      });
    });

    /* Buscador de proyectos (plantilla Lotes del Valle) */
    document.querySelectorAll('[data-filter-form]').forEach(function (form) {
      const cards = Array.from(document.querySelectorAll('.lv-card[data-tipo]'));
      const empty = document.querySelector('[data-filter-empty]');
      function apply() {
        const price = Number((form.querySelector('[data-filter-price]') || {}).value || 0);
        const type = (form.querySelector('[data-filter-type]') || {}).value || '';
        const district = (form.querySelector('[data-filter-district]') || {}).value || '';
        let visible = 0;
        cards.forEach(function (card) {
          const okPrice = !price || Number(card.dataset.precio) <= price;
          const okType = !type || card.dataset.tipo === type;
          const okDistrict = !district || card.dataset.distrito === district;
          const show = okPrice && okType && okDistrict;
          card.hidden = !show;
          if (show) visible += 1;
        });
        if (empty) empty.hidden = visible > 0;
        return visible;
      }
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        apply();
        const target = document.getElementById('proyectos');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      form.querySelectorAll('select').forEach(function (sel) {
        sel.addEventListener('change', function () { if (form.dataset.live === 'true') apply(); });
      });
    });

    /* Evaluación de financiamiento de 4 pasos (plantilla Lotes del Valle) */
    document.querySelectorAll('[data-quiz]').forEach(function (quiz) {
      const steps = Array.from(quiz.querySelectorAll('[data-step]'));
      const progress = quiz.querySelector('[data-quiz-progress]');
      const income = quiz.querySelector('[data-quiz-income]');
      const incomeOut = quiz.querySelector('[data-quiz-income-out]');
      const savings = quiz.querySelector('[data-quiz-savings]');
      const savingsOut = quiz.querySelector('[data-quiz-savings-out]');
      const summary = quiz.querySelector('[data-quiz-summary]');
      const wa = quiz.querySelector('[data-quiz-wa]');
      const fmt = function (n) { return 'S/ ' + Number(n).toLocaleString('es-PE'); };
      function sync() {
        if (income && incomeOut) incomeOut.textContent = fmt(income.value);
        if (savings && savingsOut) savingsOut.textContent = fmt(savings.value);
      }
      function show(i) {
        steps.forEach(function (step, n) { step.hidden = n !== i; });
        if (progress) progress.textContent = i < 4 ? 'PASO ' + (i + 1) + ' DE 4' : 'TU RESULTADO PRELIMINAR';
        const title = steps[i] ? steps[i].querySelector('h3') : null;
        if (title) { title.setAttribute('tabindex', '-1'); title.focus({ preventScroll: true }); }
      }
      function compute() {
        const inc = Number((income && income.value) || 0);
        const sav = Number((savings && savings.value) || 0);
        const own = (quiz.querySelector('input[name="propiedad"]:checked') || {}).value || 'No';
        const type = (quiz.querySelector('input[name="tipo"]:checked') || {}).value || 'Lote';
        let detail;
        if (own === 'Sí') {
          detail = 'Al ya tener una propiedad, las alternativas suelen ser crédito hipotecario o financiamiento directo según tu capacidad de pago.';
        } else if (inc <= 6000) {
          detail = 'Según estos datos, podrías revisar alternativas de financiamiento directo o programas habitacionales para primera vivienda, según tu perfil.';
        } else {
          detail = 'Con estos datos podrías comparar financiamiento directo y crédito hipotecario; un asesor calcula la cuota según el proyecto que elijas.';
        }
        const text = 'Ingreso mensual: ' + fmt(inc) + ' · Ahorro inicial: ' + fmt(sav) + ' · Primera propiedad: ' + own + ' · Busca: ' + type + '. ' + detail;
        if (summary) summary.textContent = text;
        if (wa) wa.href = 'https://wa.me/51973012326?text=' + encodeURIComponent('Hola Lotes del Valle, hice la evaluación preliminar. ' + text);
      }
      quiz.querySelectorAll('[data-quiz-next]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.dataset.quizNext === 'result') { compute(); show(4); }
          else show(Math.min(3, Number(b.dataset.quizNext || 0)));
        });
      });
      quiz.querySelectorAll('[data-quiz-back]').forEach(function (b) {
        b.addEventListener('click', function () { show(Math.max(0, Number(b.dataset.quizBack || 0))); });
      });
      quiz.querySelectorAll('[data-quiz-restart]').forEach(function (b) {
        b.addEventListener('click', function () { show(0); });
      });
      if (income) income.addEventListener('input', sync);
      if (savings) savings.addEventListener('input', sync);
      sync();
      show(0);
    });

    /* Aparición suave al hacer scroll */
    const reveals = Array.from(document.querySelectorAll('.reveal'));
    if (reveals.length) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if ('IntersectionObserver' in window && !reduce) {
        const io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
          });
        }, { threshold: 0.12 });
        reveals.forEach(function (el) { io.observe(el); });
      } else {
        reveals.forEach(function (el) { el.classList.add('in'); });
      }
    }
  });
}());
