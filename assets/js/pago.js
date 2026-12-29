/* SBM TECH · página de pago: concepto/monto por URL, copiar datos y mensaje de WhatsApp */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    var params = new URLSearchParams(window.location.search);
    var concepto = (params.get('concepto') || '').trim().slice(0, 120);
    var montoRaw = (params.get('monto') || '').trim();
    var monto = Number(String(montoRaw).replace(',', '.'));
    var conceptEl = document.getElementById('payConcept');
    var amountEl = document.getElementById('payAmount');
    if (conceptEl && concepto) conceptEl.textContent = concepto;
    var montoTexto = '';
    if (montoRaw && monto > 0) {
      montoTexto = 'S/ ' + monto.toLocaleString('es-PE', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
      if (amountEl) amountEl.textContent = montoTexto;
    }
    var wa = document.getElementById('waProof');
    if (wa) {
      var texto = 'Hola SBM TECH, quiero enviar mi comprobante de pago';
      if (concepto) texto += ' del servicio: ' + concepto;
      if (montoTexto) texto += ' por ' + montoTexto;
      texto += '. Adjunto el comprobante.';
      wa.href = 'https://wa.me/51973012326?text=' + encodeURIComponent(texto);
    }
    document.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var valor = btn.dataset.copy || '';
        var done = function () {
          var prev = btn.textContent;
          btn.textContent = 'Copiado';
          setTimeout(function () { btn.textContent = prev; }, 1600);
        };
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(valor).then(done).catch(function () {});
        } else {
          var ta = document.createElement('textarea');
          ta.value = valor;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.left = '-999px';
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand('copy'); done(); } catch (err) { /* sin portapapeles */ }
          document.body.removeChild(ta);
        }
      });
    });
  });
}());
