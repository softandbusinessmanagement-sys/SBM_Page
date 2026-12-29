/* DIAGRAMPRO · interfaz del modelador entidad-relación (SBM TECH) */
(function () {
  'use strict';

  var root = document.getElementById('toolRoot');
  var Core = window.SBM_DiagramCore;
  if (!root || !window.SBM || !Core) return;

  var esc = window.SBM.escape;
  var DRAFT_KEY = 'sbm_diagrampro_v1';
  var STAGE = { width: 1500, height: 1000 };
  var THEME_KEYS = ['bg', 'card', 'header', 'text', 'muted', 'line', 'accent', 'pk'];
  var PRESETS = {
    noche: { bg: '#0b1424', card: '#101c30', header: '#162844', text: '#e7eefc', muted: '#8ea3bf', line: '#38bdf8', accent: '#67e8f9', pk: '#fbbf24' },
    claro: { bg: '#f6f3ec', card: '#ffffff', header: '#e8dfcf', text: '#2f2a22', muted: '#7a6f5e', line: '#0f766e', accent: '#0d9488', pk: '#b45309' },
    bosque: { bg: '#0c1a16', card: '#10261f', header: '#17382d', text: '#e6f4ec', muted: '#8fb3a1', line: '#34d399', accent: '#6ee7b7', pk: '#fbbf24' },
    grafito: { bg: '#111214', card: '#1a1c20', header: '#2b2f36', text: '#f1f3f5', muted: '#9ca3af', line: '#f59e0b', accent: '#fbbf24', pk: '#fb7185' }
  };

  var els = {
    stage: document.getElementById('dpStage'),
    stageWrap: document.getElementById('dpStageWrap'),
    canvas: document.getElementById('dpCanvas'),
    links: document.getElementById('dpLinks'),
    entities: document.getElementById('dpEntities'),
    tableList: document.getElementById('dpTableList'),
    tableCount: document.getElementById('dpTableCount'),
    inspector: document.getElementById('dpInspector'),
    inspectorTitle: document.getElementById('dpInspectorTitle'),
    issues: document.getElementById('dpIssues'),
    issueBadge: document.getElementById('dpIssueBadge'),
    sql: document.getElementById('dpSql'),
    dialect: document.getElementById('dpDialect'),
    relationType: document.getElementById('dpRelationType'),
    relateBtn: document.getElementById('dpRelate'),
    relateHint: document.getElementById('dpRelateHint'),
    relateText: document.getElementById('dpRelateText'),
    zoomLabel: document.getElementById('dpZoomLabel'),
    savedStatus: document.getElementById('dpSavedStatus'),
    fontSize: document.getElementById('dpFontSize'),
    fontSizeVal: document.getElementById('dpFontSizeVal'),
    lineWidth: document.getElementById('dpLineWidth'),
    lineWidthVal: document.getElementById('dpLineWidthVal'),
    importFile: document.getElementById('dpImportFile')
  };

  var state = loadState();
  var selection = { entityId: null, fieldId: null };
  var relateMode = false;
  var relateFirst = null;
  var zoom = 1;
  var didDrag = false;
  var saveTimer = null;
  var savedFlashTimer = null;

  function loadState() {
    var saved = window.SBM.store.get(DRAFT_KEY, null);
    if (saved && typeof saved === 'object' && Array.isArray(saved.entities)) return Core.normalizeState(saved);
    return Core.sampleState();
  }

  function saveNow() {
    var ok = window.SBM.store.set(DRAFT_KEY, state);
    if (!els.savedStatus) return;
    if (savedFlashTimer) window.clearTimeout(savedFlashTimer);
    els.savedStatus.textContent = ok ? 'Guardado local' : 'No se pudo guardar en este navegador';
    els.savedStatus.style.color = ok ? '#86efac' : '#fca5a5';
    if (ok) {
      savedFlashTimer = window.setTimeout(function () { els.savedStatus.textContent = 'Guardado local'; }, 1200);
    }
  }

  function saveSoon() {
    if (els.savedStatus) {
      els.savedStatus.textContent = 'Guardando…';
      els.savedStatus.style.color = '#93c5fd';
    }
    if (saveTimer) window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(saveNow, 220);
  }

  function selectedEntity() {
    return selection.entityId ? Core.findEntity(state, selection.entityId) : null;
  }

  function applyTheme() {
    if (!els.stage) return;
    var theme = state.theme;
    THEME_KEYS.forEach(function (key) {
      els.stage.style.setProperty('--dp-' + key, theme[key]);
    });
    els.stage.style.setProperty('--dp-font-size', theme.fontSize + 'px');
    els.stage.style.setProperty('--dp-line-width', theme.lineWidth + 'px');
  }

  function updateStageSize() {
    if (!els.stage) return;
    var maxX = 0;
    var maxY = 0;
    state.entities.forEach(function (entity) {
      var size = Core.entitySize(entity);
      maxX = Math.max(maxX, entity.x + size.width);
      maxY = Math.max(maxY, entity.y + size.height);
    });
    var stageW = Math.max(STAGE.width, maxX + 340);
    var stageH = Math.max(STAGE.height, maxY + 280);
    els.stage.style.width = stageW + 'px';
    els.stage.style.height = stageH + 'px';
    els.stage.style.transform = 'scale(' + zoom + ')';
    els.stageWrap.style.width = Math.round(stageW * zoom) + 'px';
    els.stageWrap.style.height = Math.round(stageH * zoom) + 'px';
    els.links.setAttribute('width', String(stageW));
    els.links.setAttribute('height', String(stageH));
  }

  function entityMarkup(entity) {
    var theme = state.theme;
    var header = entity.color || theme.header;
    var selected = selection.entityId === entity.id;
    var pkCount = Core.primaryKeys(entity).length;
    var rows = entity.fields.length ? entity.fields.map(function (field) {
      var badges = '';
      if (field.pk) badges += '<span class="dp-badge is-pk" title="Primary key">PK</span>';
      if (field.fk) badges += '<span class="dp-badge is-fk" title="Foreign key">FK</span>';
      if (field.uq) badges += '<span class="dp-badge is-uq" title="Unique">UQ</span>';
      if (field.ai) badges += '<span class="dp-badge" title="Auto increment">AI</span>';
      var title = [field.name, field.type, field.pk ? 'PK' : '', field.fk ? 'FK' : '', field.nn ? 'NOT NULL' : '', field.uq ? 'UNIQUE' : '', field.ai ? 'AUTO_INCREMENT' : ''].filter(Boolean).join(' · ');
      var fieldSelected = selected && selection.fieldId === field.id ? ' is-selected' : '';
      return '<div class="dp-field-row' + fieldSelected + '" data-field-row data-field-id="' + esc(field.id) + '" title="' + esc(title) + '">'
        + badges
        + '<span class="dp-field-name">' + esc(field.name || 'sin_nombre') + '</span>'
        + '<span class="dp-field-type">' + esc(field.type) + '</span>'
        + '</div>';
    }).join('') : '<div class="dp-entity-empty">Sin columnas</div>';
    return '<div class="dp-entity' + (selected ? ' is-selected' : '') + '" data-entity-id="' + esc(entity.id) + '" role="group" aria-label="Tabla ' + esc(entity.name || 'sin nombre') + '" style="left:' + Math.round(entity.x) + 'px;top:' + Math.round(entity.y) + 'px;--dp-header:' + esc(header) + '">'
      + '<div class="dp-entity-head" data-drag-handle><strong>' + esc(entity.name || 'sin nombre') + '</strong><span>' + entity.fields.length + ' col.</span></div>'
      + '<div class="dp-entity-fields">' + rows + '</div>'
      + '</div>';
  }

  function renderEntities() {
    if (!els.entities) return;
    els.entities.innerHTML = state.entities.map(entityMarkup).join('');
  }

  function renderLinks() {
    if (!els.links) return;
    var theme = state.theme;
    var defs = '<defs><marker id="dpArrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
      + '<path d="M0,0 L10,5 L0,10 z" fill="' + esc(theme.line) + '"/></marker></defs>';
    var pieces = [defs];
    Core.relations(state).forEach(function (relation) {
      var geo = Core.connectionPoints(relation.source, relation.target);
      var selected = selection.entityId === relation.source.id && selection.fieldId === relation.field.id;
      var attrs = ' data-link-entity="' + esc(relation.source.id) + '" data-link-field="' + esc(relation.field.id) + '"';
      pieces.push('<path class="dp-link-hit" d="' + geo.d + '"' + attrs + '/>');
      pieces.push('<path class="dp-link' + (selected ? ' is-selected' : '') + '" d="' + geo.d + '" marker-end="url(#dpArrow)"/>');
      pieces.push('<g class="dp-link-label' + (selected ? ' is-selected' : '') + '"' + attrs + ' transform="translate(' + geo.labelX.toFixed(1) + ',' + (geo.labelY - 9).toFixed(1) + ')">'
        + '<rect x="-17" y="0" width="34" height="17" rx="8"/>'
        + '<text x="0" y="12" text-anchor="middle">' + esc(relation.cardinality) + '</text>'
        + '</g>');
    });
    els.links.innerHTML = pieces.join('');
  }

  function renderTableList() {
    if (!els.tableList) return;
    els.tableCount.textContent = String(state.entities.length);
    if (!state.entities.length) {
      els.tableList.innerHTML = '<p class="dp-table-empty">Aún no hay tablas. Usa «Nueva tabla» para comenzar.</p>';
      return;
    }
    els.tableList.innerHTML = state.entities.map(function (entity) {
      var active = selection.entityId === entity.id ? ' is-active' : '';
      var dot = entity.color || state.theme.header;
      return '<button type="button" class="dp-table-item' + active + '" data-select-entity="' + esc(entity.id) + '">'
        + '<span class="dp-table-dot" style="--dot:' + esc(dot) + '"></span>'
        + '<strong>' + esc(entity.name || 'sin nombre') + '</strong>'
        + '<small>' + entity.fields.length + '</small>'
        + '</button>';
    }).join('');
  }

  function fkOptions(field) {
    var current = field.fk ? field.fk.tableId + '|' + field.fk.fieldId : '';
    var options = ['<option value="">Elegir destino…</option>'];
    state.entities.forEach(function (entity) {
      entity.fields.forEach(function (candidate) {
        var value = entity.id + '|' + candidate.id;
        var marks = [];
        if (candidate.pk) marks.push('PK');
        if (candidate.uq) marks.push('UQ');
        options.push('<option value="' + esc(value) + '"' + (value === current ? ' selected' : '') + '>'
          + esc((entity.name || 'sin_nombre') + '.' + (candidate.name || 'sin_nombre')) + (marks.length ? ' (' + marks.join('/') + ')' : '') + '</option>');
      });
    });
    return options.join('');
  }

  function fieldCardMarkup(entity, field, index) {
    var selected = selection.fieldId === field.id ? ' is-selected' : '';
    var typeOptions = Core.TYPE_OPTIONS.map(function (type) {
      return '<option value="' + esc(type) + '"' + (type === field.type ? ' selected' : '') + '>' + esc(type) + '</option>';
    }).join('');
    var fkRow = field.fk ? (
      '<div class="dp-fk-row">'
      + '<select class="sbm-select" data-field-fk aria-label="Tabla y columna destino de la llave foránea">' + fkOptions(field) + '</select>'
      + '<select class="sbm-select" data-field-ondel aria-label="Acción ON DELETE">'
      + Core.ON_DELETE_OPTIONS.map(function (option) {
        return '<option value="' + esc(option) + '"' + ((field.fk.onDelete || '') === option ? ' selected' : '') + '>' + (option || 'ON DELETE —') + '</option>';
      }).join('')
      + '</select></div>'
    ) : '';
    return '<div class="dp-field-card' + selected + '" data-field-card="' + esc(field.id) + '">'
      + '<div class="dp-field-card-head"><strong>Columna ' + (index + 1) + '</strong>'
      + '<button type="button" class="dp-icon-btn" data-action="delete-field" data-field-id="' + esc(field.id) + '" aria-label="Eliminar columna ' + esc(field.name || index + 1) + '" title="Eliminar columna"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button></div>'
      + '<div class="dp-field-grid">'
      + '<input class="sbm-input" type="text" data-field-prop="name" value="' + esc(field.name) + '" maxlength="64" aria-label="Nombre de columna" placeholder="nombre_columna">'
      + '<select class="sbm-select" data-field-prop="type" aria-label="Tipo de dato">' + typeOptions + '</select>'
      + '</div>'
      + '<div class="dp-flags">'
      + '<label class="dp-flag" title="Llave primaria"><input type="checkbox" data-field-flag="pk"' + (field.pk ? ' checked' : '') + '> PK</label>'
      + '<label class="dp-flag" title="Llave foránea"><input type="checkbox" data-field-flag="fk"' + (field.fk ? ' checked' : '') + '> FK</label>'
      + '<label class="dp-flag" title="NOT NULL"><input type="checkbox" data-field-flag="nn"' + (field.nn ? ' checked' : '') + '> NN</label>'
      + '<label class="dp-flag" title="UNIQUE"><input type="checkbox" data-field-flag="uq"' + (field.uq ? ' checked' : '') + '> UQ</label>'
      + '<label class="dp-flag" title="AUTO_INCREMENT"><input type="checkbox" data-field-flag="ai"' + (field.ai ? ' checked' : '') + '> AI</label>'
      + '</div>'
      + fkRow
      + '<input class="sbm-input sbm-mono" type="text" data-field-prop="default" value="' + esc(field.default) + '" maxlength="80" aria-label="Valor por defecto" placeholder="Por defecto: 0, \'activo\', CURRENT_TIMESTAMP">'
      + '</div>';
  }

  function renderInspector() {
    if (!els.inspector) return;
    var entity = selectedEntity();
    if (!entity) {
      els.inspectorTitle.textContent = 'Propiedades';
      els.inspector.innerHTML = '<p class="dp-empty-state">Selecciona una tabla del lienzo o de la lista para editar su nombre, columnas, llaves y color. Arrastra desde la cabecera para moverla.<br><br><strong>'
        + state.entities.length + ' tablas · ' + Core.relations(state).length + ' relaciones</strong></p>';
      return;
    }
    els.inspectorTitle.textContent = 'Tabla ' + (entity.name || 'sin nombre');
    var colorValue = entity.color || state.theme.header;
    els.inspector.innerHTML = '<div class="dp-inspector-section">'
      + '<label class="dp-inspector-label">Nombre de la tabla<input class="sbm-input" type="text" data-entity-name value="' + esc(entity.name) + '" maxlength="64"></label>'
      + '<div class="dp-color-row">'
      + '<label class="dp-inspector-label">Color de cabecera<input type="color" data-entity-color value="' + esc(colorValue) + '"></label>'
      + '<button type="button" class="dp-mini-btn" data-action="reset-entity-color"' + (entity.color ? '' : ' disabled') + '>Usar color global</button>'
      + '</div>'
      + '</div>'
      + '<div class="dp-field-card-head"><strong>Columnas (' + entity.fields.length + ')</strong>'
      + '<button type="button" class="dp-mini-btn" data-action="add-field"><i class="fa-solid fa-plus" aria-hidden="true"></i> Columna</button></div>'
      + '<div class="dp-inspector">'
      + (entity.fields.length ? entity.fields.map(function (field, index) { return fieldCardMarkup(entity, field, index); }).join('') : '<p class="dp-empty-state">Esta tabla aún no tiene columnas. Agrega al menos una.</p>')
      + '</div>'
      + '<div class="dp-inspector-actions"><button type="button" class="sbm-btn sbm-btn-danger sbm-btn-sm" data-action="delete-table"><i class="fa-solid fa-trash-can" aria-hidden="true"></i> Eliminar tabla</button></div>';
  }

  function renderValidation() {
    if (!els.issues) return;
    var issues = Core.validateModel(state);
    var rank = { error: 0, warning: 1, info: 2 };
    issues.sort(function (a, b) { return (rank[a.level] || 3) - (rank[b.level] || 3); });
    var errors = issues.filter(function (issue) { return issue.level === 'error'; }).length;
    var warnings = issues.filter(function (issue) { return issue.level === 'warning'; }).length;
    els.issueBadge.textContent = issues.length
      ? (errors ? errors + ' error' + (errors === 1 ? '' : 'es') : (warnings ? warnings + ' aviso' + (warnings === 1 ? '' : 's') : issues.length + ' nota' + (issues.length === 1 ? '' : 's')))
      : 'OK';
    els.issueBadge.className = 'sbm-chip ' + (errors ? 'sbm-chip-warn' : (warnings ? 'sbm-chip-accent' : 'sbm-chip-ok'));
    if (!issues.length) {
      els.issues.innerHTML = '<p class="dp-issue-ok"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> Modelo coherente: no se detectaron errores ni avisos.</p>';
      return;
    }
    var icons = { error: 'fa-circle-xmark', warning: 'fa-triangle-exclamation', info: 'fa-circle-info' };
    els.issues.innerHTML = issues.map(function (issue) {
      var attrs = '';
      if (issue.tableId) attrs += ' data-issue-entity="' + esc(issue.tableId) + '"';
      if (issue.fieldId) attrs += ' data-issue-field="' + esc(issue.fieldId) + '"';
      return '<button type="button" class="dp-issue is-' + esc(issue.level) + '"' + attrs + '>'
        + '<i class="fa-solid ' + icons[issue.level] + '" aria-hidden="true"></i>'
        + '<span>' + esc(issue.message) + '</span></button>';
    }).join('');
  }

  function renderSql() {
    if (!els.sql) return;
    var sql = Core.generateSQL(state, state.dialect);
    els.sql.textContent = sql;
  }

  function syncStyleControls() {
    if (!els.stage) return;
    document.querySelectorAll('[data-theme-key]').forEach(function (input) {
      input.value = state.theme[input.getAttribute('data-theme-key')] || '#000000';
    });
    if (els.fontSize) { els.fontSize.value = String(state.theme.fontSize); els.fontSizeVal.textContent = String(state.theme.fontSize); }
    if (els.lineWidth) { els.lineWidth.value = String(state.theme.lineWidth); els.lineWidthVal.textContent = String(state.theme.lineWidth); }
    if (els.dialect) els.dialect.value = state.dialect;
    document.querySelectorAll('.dp-preset').forEach(function (button) {
      var preset = PRESETS[button.getAttribute('data-preset')];
      var active = preset && THEME_KEYS.every(function (key) { return state.theme[key].toLowerCase() === preset[key].toLowerCase(); });
      button.classList.toggle('is-active', Boolean(active));
    });
  }

  function renderAll(options) {
    var opts = options || {};
    applyTheme();
    renderEntities();
    renderLinks();
    updateStageSize();
    renderTableList();
    renderValidation();
    renderSql();
    if (opts.inspector !== false) renderInspector();
    if (opts.styles !== false) syncStyleControls();
    updateRelateUI();
  }

  function syncSelectionClasses() {
    document.querySelectorAll('.dp-entity').forEach(function (node) {
      var id = node.getAttribute('data-entity-id');
      node.classList.toggle('is-selected', id === selection.entityId);
      node.classList.toggle('is-relate-source', relateMode && id === relateFirst);
      node.querySelectorAll('.dp-field-row').forEach(function (row) {
        row.classList.toggle('is-selected', id === selection.entityId && row.getAttribute('data-field-id') === selection.fieldId);
      });
    });
  }

  function updateRelateUI() {
    if (!els.relateBtn || !els.relateHint) return;
    els.relateBtn.setAttribute('aria-pressed', String(relateMode));
    els.relateBtn.classList.toggle('sbm-btn-primary', relateMode);
    els.relateBtn.classList.toggle('sbm-btn-violet', !relateMode);
    els.relateHint.hidden = !relateMode;
    if (relateMode) {
      var first = relateFirst ? Core.findEntity(state, relateFirst) : null;
      var kind = els.relationType ? els.relationType.value : '1:n';
      els.relateText.textContent = !first
        ? 'Haz clic en la tabla hija (la que tendrá la llave foránea). Relación: ' + kind.toUpperCase() + '.'
        : 'Origen: «' + (first.name || 'sin nombre') + '». Ahora haz clic en la tabla padre. Relación: ' + kind.toUpperCase() + '.';
      syncSelectionClasses();
    }
  }

  function selectEntity(entityId, fieldId, options) {
    var opts = options || {};
    selection.entityId = entityId || null;
    selection.fieldId = fieldId || null;
    if (opts.duringDrag) {
      syncSelectionClasses();
      renderTableList();
      renderLinks();
      renderInspector();
      return;
    }
    renderEntities();
    renderLinks();
    syncSelectionClasses();
    renderTableList();
    renderInspector();
  }

  function clearSelection() {
    selection = { entityId: null, fieldId: null };
    renderEntities();
    renderLinks();
    renderTableList();
    renderInspector();
  }

  function addTable() {
    var id = 'tabla_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var name = Core.uniqueTableName(state, 'tabla');
    var count = state.entities.length;
    var table = {
      id: id,
      name: name,
      x: 40 + (count % 3) * 280,
      y: 40 + Math.floor(count / 3) * 230,
      color: '',
      fields: [
        { id: id + '_id', name: 'id', type: 'INT', pk: true, nn: true, uq: false, ai: true, fk: null, default: '' },
        { id: id + '_nombre', name: 'nombre', type: 'VARCHAR(120)', pk: false, nn: true, uq: false, ai: false, fk: null, default: '' }
      ]
    };
    state.entities.push(table);
    selectEntity(id);
    renderAll();
    saveNow();
    window.SBM.toast('Tabla «' + name + '» agregada.', 'ok');
  }

  function addField() {
    var entity = selectedEntity();
    if (!entity) return;
    var fieldName = Core.uniqueFieldName(entity, 'campo');
    var field = {
      id: entity.id + '_' + fieldName + '_' + Date.now().toString(36),
      name: fieldName, type: 'VARCHAR(120)', pk: false, nn: false, uq: false, ai: false, fk: null, default: ''
    };
    entity.fields.push(field);
    selection.fieldId = field.id;
    renderAll();
    saveNow();
  }

  function deleteField(fieldId) {
    var entity = selectedEntity();
    if (!entity) return;
    var field = Core.findField(entity, fieldId);
    if (!field) return;
    if (!window.confirm('¿Eliminar la columna «' + (field.name || 'sin nombre') + '»? Si otras tablas la referencian, esas relaciones quedarán como error de validación.')) return;
    entity.fields = entity.fields.filter(function (item) { return item.id !== fieldId; });
    if (selection.fieldId === fieldId) selection.fieldId = null;
    renderAll();
    saveNow();
  }

  function deleteTable() {
    var entity = selectedEntity();
    if (!entity) return;
    if (!window.confirm('¿Eliminar la tabla «' + (entity.name || 'sin nombre') + '» y las referencias hacia ella?')) return;
    var removedId = entity.id;
    state.entities = state.entities.filter(function (item) { return item.id !== removedId; });
    state.entities.forEach(function (item) {
      item.fields.forEach(function (field) {
        if (field.fk && field.fk.tableId === removedId) field.fk = null;
      });
    });
    selection = { entityId: null, fieldId: null };
    renderAll();
    saveNow();
    window.SBM.toast('Tabla eliminada.', 'ok');
  }

  function resetEntityColor() {
    var entity = selectedEntity();
    if (!entity) return;
    entity.color = '';
    renderAll();
    saveNow();
  }

  function setEntityColor(value) {
    var entity = selectedEntity();
    if (!entity) return;
    entity.color = /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : '';
    renderAll();
    saveNow();
  }

  function applyPreset(name) {
    var preset = PRESETS[name];
    if (!preset) return;
    THEME_KEYS.forEach(function (key) { state.theme[key] = preset[key]; });
    syncStyleControls();
    renderAll();
    saveNow();
  }

  function resetTheme() {
    state.theme = Core.defaultTheme();
    syncStyleControls();
    renderAll();
    saveNow();
  }

  function handleFieldFlag(field, flag, checked) {
    if (!field) return;
    if (flag === 'pk') {
      field.pk = checked;
      if (checked) field.nn = true;
    } else if (flag === 'fk') {
      if (!checked) {
        field.fk = null;
      } else {
        var targetEntity = null;
        var targetField = null;
        for (var i = 0; i < state.entities.length; i += 1) {
          var candidate = state.entities[i];
          if (candidate.id === selection.entityId) continue;
          var pk = Core.primaryKeys(candidate);
          if (pk.length) { targetEntity = candidate; targetField = pk[0]; break; }
        }
        if (!targetEntity) {
          field.fk = null;
          window.SBM.toast('Primero crea otra tabla con llave primaria para relacionarla.', 'error');
          renderInspector();
          return;
        }
        field.fk = { tableId: targetEntity.id, fieldId: targetField.id, onDelete: '' };
      }
    } else if (flag === 'nn') {
      field.nn = checked;
    } else if (flag === 'uq') {
      field.uq = checked;
    } else if (flag === 'ai') {
      field.ai = checked;
    }
    renderAll();
    saveNow();
  }

  function handleRelateClick(entityId) {
    if (!relateFirst) {
      relateFirst = entityId;
      updateRelateUI();
      return;
    }
    if (relateFirst === entityId) {
      window.SBM.toast('Elige una tabla distinta para completar la relación.', 'error');
      return;
    }
    var kind = els.relationType ? els.relationType.value : '1:n';
    var result = Core.connectTables(state, relateFirst, entityId, kind);
    if (result.error) {
      window.SBM.toast(result.error, 'error');
      return;
    }
    state = result.state;
    relateMode = false;
    relateFirst = null;
    selection = { entityId: result.tableId, fieldId: result.fieldId || null };
    renderAll();
    saveNow();
    window.SBM.toast(result.message || 'Relación creada.', 'ok');
  }

  function toggleRelate() {
    relateMode = !relateMode;
    relateFirst = null;
    updateRelateUI();
    if (relateMode && !state.entities.length) {
      window.SBM.toast('Agrega al menos dos tablas para relacionarlas.', 'error');
      relateMode = false;
      updateRelateUI();
    }
  }

  function cancelRelate() {
    relateMode = false;
    relateFirst = null;
    updateRelateUI();
    syncSelectionClasses();
  }

  function setZoom(next) {
    zoom = Math.min(1.4, Math.max(0.5, Math.round(next * 10) / 10));
    if (els.zoomLabel) els.zoomLabel.textContent = Math.round(zoom * 100) + '%';
    updateStageSize();
  }

  function fitZoom() {
    if (!els.canvas) return;
    var maxX = 0;
    state.entities.forEach(function (entity) { maxX = Math.max(maxX, entity.x + Core.entitySize(entity).width); });
    var available = Math.max(280, els.canvas.clientWidth - 32);
    var needed = Math.max(320, maxX + 40);
    var next = Math.min(1, available / needed);
    els.canvas.scrollLeft = 0;
    els.canvas.scrollTop = 0;
    setZoom(next);
  }

  function newDiagram() {
    if (state.entities.length && !window.confirm('¿Vaciar el diagrama actual para empezar uno nuevo?')) return;
    state = Core.baseState();
    selection = { entityId: null, fieldId: null };
    relateMode = false;
    relateFirst = null;
    renderAll();
    saveNow();
    window.SBM.toast('Diagrama nuevo listo. Usa «Nueva tabla» para empezar.', 'ok');
  }

  function loadSample() {
    if (state.entities.length && !window.confirm('¿Reemplazar el diagrama actual por el ejemplo de tienda?')) return;
    state = Core.sampleState();
    selection = { entityId: null, fieldId: null };
    relateMode = false;
    relateFirst = null;
    renderAll();
    saveNow();
    window.SBM.toast('Ejemplo de tienda cargado.', 'ok');
  }

  function importFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(String(reader.result || ''));
        if (!data || !Array.isArray(data.entities)) throw new Error('El archivo no contiene una lista de tablas.');
        state = Core.normalizeState(data);
        selection = { entityId: null, fieldId: null };
        relateMode = false;
        relateFirst = null;
        renderAll();
        saveNow();
        window.SBM.toast('Diagrama importado.', 'ok');
      } catch (error) {
        window.SBM.toast('No se pudo importar el JSON: ' + error.message, 'error');
      }
      if (els.importFile) els.importFile.value = '';
    };
    reader.onerror = function () {
      window.SBM.toast('No se pudo leer el archivo.', 'error');
      if (els.importFile) els.importFile.value = '';
    };
    reader.readAsText(file);
  }

  /* ---------- Eventos estáticos ---------- */
  var staticButtons = {
    dpAddTable: addTable,
    dpRelate: toggleRelate,
    dpCancelRelate: cancelRelate,
    dpZoomIn: function () { setZoom(zoom + 0.1); },
    dpZoomOut: function () { setZoom(zoom - 0.1); },
    dpZoomFit: fitZoom,
    dpLoadSample: loadSample,
    dpNew: newDiagram,
    dpResetTheme: resetTheme,
    dpImportBtn: function () { if (els.importFile) els.importFile.click(); },
    dpExportJson: function () {
      window.SBM.download('diagrama-er.json', Core.generateJSON(state), 'application/json;charset=utf-8');
      window.SBM.toast('JSON descargado.', 'ok');
    },
    dpExportSvg: function () {
      window.SBM.download('diagrama-er.svg', Core.generateSVG(state), 'image/svg+xml;charset=utf-8');
      window.SBM.toast('SVG descargado.', 'ok');
    },
    dpDownloadSql: function () {
      window.SBM.download('diagrama-er.sql', Core.generateSQL(state, state.dialect), 'application/sql;charset=utf-8');
      window.SBM.toast('SQL descargado.', 'ok');
    },
    dpCopySql: function () { window.SBM.copy(Core.generateSQL(state, state.dialect), 'SQL copiado al portapapeles.'); }
  };
  Object.keys(staticButtons).forEach(function (id) {
    var button = document.getElementById(id);
    if (button) button.addEventListener('click', staticButtons[id]);
  });

  if (els.dialect) {
    els.dialect.addEventListener('change', function () {
      state.dialect = Core.DIALECTS[els.dialect.value] ? els.dialect.value : 'postgres';
      renderSql();
      saveNow();
    });
  }
  if (els.relationType) {
    els.relationType.addEventListener('change', updateRelateUI);
  }
  if (els.importFile) {
    els.importFile.addEventListener('change', function () {
      if (els.importFile.files && els.importFile.files[0]) importFile(els.importFile.files[0]);
    });
  }
  if (els.fontSize) {
    els.fontSize.addEventListener('input', function () {
      var value = Math.min(16, Math.max(10, Number(els.fontSize.value) || 12));
      state.theme.fontSize = value;
      els.fontSizeVal.textContent = String(value);
      applyTheme();
      renderEntities();
      renderLinks();
      updateStageSize();
      saveSoon();
    });
  }
  if (els.lineWidth) {
    els.lineWidth.addEventListener('input', function () {
      var value = Math.min(4, Math.max(1, Number(els.lineWidth.value) || 2));
      state.theme.lineWidth = value;
      els.lineWidthVal.textContent = String(value);
      applyTheme();
      renderLinks();
      saveSoon();
    });
  }

  /* ---------- Delegación de eventos del área de trabajo ---------- */
  root.addEventListener('input', function (event) {
    var target = event.target;
    if (!target) return;
    if (target.matches && target.matches('[data-theme-key]')) {
      var key = target.getAttribute('data-theme-key');
      if (THEME_KEYS.includes(key) && /^#[0-9a-f]{6}$/i.test(target.value)) {
        state.theme[key] = target.value.toLowerCase();
        applyTheme();
        renderEntities();
        renderLinks();
        syncStyleControls();
        saveSoon();
      }
      return;
    }
    if (target.matches && target.matches('[data-entity-name]')) {
      var entity = selectedEntity();
      if (!entity) return;
      entity.name = target.value;
      els.inspectorTitle.textContent = 'Tabla ' + (entity.name || 'sin nombre');
      renderEntities();
      renderLinks();
      renderTableList();
      renderValidation();
      renderSql();
      saveSoon();
      return;
    }
    if (target.matches && target.matches('[data-field-prop]')) {
      var prop = target.getAttribute('data-field-prop');
      if (prop !== 'name' && prop !== 'default') return;
      var card = target.closest('[data-field-card]');
      var current = selectedEntity();
      var field = current && card ? Core.findField(current, card.getAttribute('data-field-card')) : null;
      if (!field) return;
      field[prop] = target.value;
      renderEntities();
      renderLinks();
      renderValidation();
      renderSql();
      saveSoon();
    }
  });

  root.addEventListener('change', function (event) {
    var target = event.target;
    if (!target) return;
    if (target.matches && target.matches('[data-field-flag]')) {
      var card = target.closest('[data-field-card]');
      var current = selectedEntity();
      var field = current && card ? Core.findField(current, card.getAttribute('data-field-card')) : null;
      if (!field) return;
      handleFieldFlag(field, target.getAttribute('data-field-flag'), target.checked);
      return;
    }
    if (target.matches && target.matches('[data-field-prop="type"]')) {
      var cardType = target.closest('[data-field-card]');
      var entityType = selectedEntity();
      var fieldType = entityType && cardType ? Core.findField(entityType, cardType.getAttribute('data-field-card')) : null;
      if (!fieldType) return;
      fieldType.type = target.value;
      renderEntities();
      renderLinks();
      renderValidation();
      renderSql();
      renderInspector();
      saveSoon();
      return;
    }
    if (target.matches && target.matches('[data-field-fk]')) {
      var cardFk = target.closest('[data-field-card]');
      var entityFk = selectedEntity();
      var fieldFk = entityFk && cardFk ? Core.findField(entityFk, cardFk.getAttribute('data-field-card')) : null;
      if (!fieldFk) return;
      var parts = String(target.value || '').split('|');
      if (parts.length === 2 && parts[0] && parts[1]) {
        fieldFk.fk = { tableId: parts[0], fieldId: parts[1], onDelete: fieldFk.fk ? fieldFk.fk.onDelete : '' };
      } else {
        fieldFk.fk = null;
      }
      renderAll();
      saveNow();
      return;
    }
    if (target.matches && target.matches('[data-field-ondel]')) {
      var cardDel = target.closest('[data-field-card]');
      var entityDel = selectedEntity();
      var fieldDel = entityDel && cardDel ? Core.findField(entityDel, cardDel.getAttribute('data-field-card')) : null;
      if (!fieldDel || !fieldDel.fk) return;
      fieldDel.fk.onDelete = Core.ON_DELETE_OPTIONS.includes(target.value) ? target.value : '';
      renderValidation();
      renderSql();
      saveSoon();
      return;
    }
    if (target.matches && target.matches('[data-entity-color]')) {
      setEntityColor(target.value);
    }
  });

  root.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;

    var actionButton = target.closest('[data-action]');
    if (actionButton) {
      var action = actionButton.getAttribute('data-action');
      if (action === 'add-field') { addField(); return; }
      if (action === 'delete-field') { deleteField(actionButton.getAttribute('data-field-id')); return; }
      if (action === 'delete-table') { deleteTable(); return; }
      if (action === 'reset-entity-color') { resetEntityColor(); return; }
    }

    var presetButton = target.closest('.dp-preset');
    if (presetButton) { applyPreset(presetButton.getAttribute('data-preset')); return; }

    var tableItem = target.closest('[data-select-entity]');
    if (tableItem) {
      selectEntity(tableItem.getAttribute('data-select-entity'), null);
      return;
    }

    var issueButton = target.closest('[data-issue-entity]');
    if (issueButton) {
      selectEntity(issueButton.getAttribute('data-issue-entity'), issueButton.getAttribute('data-issue-field') || null);
      return;
    }

    var link = target.closest('[data-link-entity]');
    if (link) {
      selectEntity(link.getAttribute('data-link-entity'), link.getAttribute('data-link-field') || null);
      return;
    }

    var entityNode = target.closest('.dp-entity');
    if (entityNode) {
      if (didDrag) { didDrag = false; return; }
      var entityId = entityNode.getAttribute('data-entity-id');
      if (relateMode) { handleRelateClick(entityId); return; }
      var fieldRow = target.closest('[data-field-row]');
      selectEntity(entityId, fieldRow ? fieldRow.getAttribute('data-field-id') : null);
      return;
    }

    if (target.matches('#dpCanvas, #dpStage, #dpStageWrap, #dpEntities')) {
      clearSelection();
    }
  });

  /* ---------- Arrastrar tablas ---------- */
  root.addEventListener('pointerdown', function (event) {
    if (relateMode || (event.button !== undefined && event.button !== 0)) return;
    var handle = event.target && event.target.closest ? event.target.closest('[data-drag-handle]') : null;
    if (!handle) return;
    var entityNode = handle.closest('.dp-entity');
    if (!entityNode) return;
    var entity = Core.findEntity(state, entityNode.getAttribute('data-entity-id'));
    if (!entity) return;
    event.preventDefault();
    selectEntity(entity.id, null, { duringDrag: true });
    var startX = event.clientX;
    var startY = event.clientY;
    var origX = entity.x;
    var origY = entity.y;
    var moved = false;
    didDrag = false;
    entityNode.classList.add('is-dragging');

    function onMove(moveEvent) {
      var dx = (moveEvent.clientX - startX) / zoom;
      var dy = (moveEvent.clientY - startY) / zoom;
      if (!moved && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
      moved = true;
      entity.x = Math.max(0, Math.round(origX + dx));
      entity.y = Math.max(0, Math.round(origY + dy));
      entityNode.style.left = entity.x + 'px';
      entityNode.style.top = entity.y + 'px';
      renderLinks();
    }
    function onUp() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      entityNode.classList.remove('is-dragging');
      didDrag = moved;
      if (moved) {
        didDrag = true;
        window.setTimeout(function () { didDrag = false; }, 0);
        renderAll({ inspector: false, styles: false });
        saveNow();
      }
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });

  /* ---------- Inicio ---------- */
  syncStyleControls();
  renderAll();
  if (els.zoomLabel) els.zoomLabel.textContent = Math.round(zoom * 100) + '%';
}());
