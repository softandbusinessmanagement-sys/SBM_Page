/*
 * Sustituye los atributos onclick/onchange/oninput en línea por delegación de
 * eventos, para poder aplicar una CSP sin 'unsafe-inline' en script-src.
 * Los elementos declaran la acción en data-onclick / data-onchange / data-oninput
 * con la forma  funcion(arg, ...)  donde cada arg es 'texto' o this, o bien
 * document.getElementById('id').click()
 */
(function () {
  'use strict';
  var CALL = /^([A-Za-z_$][\w$]*)\(([^()]*)\)$/;
  var ARG = /^\s*(?:'([^']*)'|(this))\s*$/;
  var CLICK_BY_ID = /^document\.getElementById\('([^']+)'\)\.click\(\)$/;

  function parseArgs(raw, node) {
    if (!raw.trim()) return [];
    var args = [];
    var parts = raw.split(',');
    for (var i = 0; i < parts.length; i++) {
      var m = ARG.exec(parts[i]);
      if (!m) return null;
      args.push(m[2] ? node : m[1]);
    }
    return args;
  }

  function run(action, node) {
    var match = CALL.exec(action);
    if (match && typeof window[match[1]] === 'function') {
      var args = parseArgs(match[2], node);
      if (args) return window[match[1]].apply(window, args);
    }
    var byId = CLICK_BY_ID.exec(action);
    if (byId) {
      var el = document.getElementById(byId[1]);
      if (el) el.click();
    }
  }

  ['click', 'change', 'input'].forEach(function (type) {
    var attr = 'data-on' + type;
    document.addEventListener(type, function (event) {
      var node = event.target && event.target.closest ? event.target.closest('[' + attr + ']') : null;
      if (node) run(node.getAttribute(attr), node);
    });
  });
})();
