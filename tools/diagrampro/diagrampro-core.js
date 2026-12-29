/* DIAGRAMPRO · núcleo del modelador entidad-relación (sin dependencias, ejecutable en navegador y Node). */
(function (global, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.SBM_DiagramCore = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const TYPE_OPTIONS = [
    'INT', 'BIGINT', 'SMALLINT',
    'VARCHAR(60)', 'VARCHAR(120)', 'VARCHAR(160)', 'VARCHAR(255)', 'TEXT',
    'DECIMAL(10,2)', 'DECIMAL(12,2)',
    'BOOLEAN', 'DATE', 'DATETIME', 'TIMESTAMP',
    'UUID', 'JSON', 'BLOB',
  ];
  const DIALECTS = {
    postgres: 'PostgreSQL',
    mysql: 'MySQL / MariaDB',
    sqlite: 'SQLite',
  };
  const ON_DELETE_OPTIONS = ['', 'RESTRICT', 'CASCADE', 'SET NULL', 'NO ACTION', 'SET DEFAULT'];
  const RESERVED_WORDS = new Set([
    'select', 'from', 'where', 'group', 'order', 'by', 'table', 'create', 'insert', 'update',
    'delete', 'drop', 'alter', 'primary', 'foreign', 'key', 'references', 'constraint', 'unique',
    'index', 'join', 'on', 'as', 'and', 'or', 'not', 'null', 'default', 'check', 'user', 'limit',
    'offset', 'union', 'all', 'distinct', 'having', 'into', 'values', 'set', 'database', 'schema',
    'grant', 'revoke', 'trigger', 'view', 'begin', 'commit', 'rollback', 'transaction', 'column',
    'int', 'integer', 'varchar', 'text', 'date', 'time', 'timestamp', 'boolean', 'true', 'false',
    'end', 'case', 'when', 'then', 'else', 'inner', 'outer', 'left', 'right', 'cross', 'using',
  ]);
  const COLORS = {
    bg: '#0b1424', card: '#101c30', header: '#162844', text: '#e7eefc',
    muted: '#8ea3bf', line: '#38bdf8', accent: '#67e8f9', pk: '#fbbf24',
  };
  const FIXED_ID = (value, fallback) => (typeof value === 'string' && value.trim() ? value.trim() : fallback);
  const HEX = /^#[0-9a-f]{6}$/i;
  const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;
  const MAX_IDENT_LENGTH = 63;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function defaultTheme() {
    return { ...COLORS, fontSize: 12, lineWidth: 2 };
  }

  function newField(overrides) {
    return {
      id: FIXED_ID(overrides && overrides.id, 'field'),
      name: FIXED_ID(overrides && overrides.name, 'campo'),
      type: TYPE_OPTIONS.includes(overrides && overrides.type) ? overrides.type : 'VARCHAR(120)',
      pk: false, nn: false, uq: false, ai: false,
      fk: null, default: '',
      ...(overrides || {}),
    };
  }

  function normalizeFk(fk) {
    if (!fk || typeof fk !== 'object') return null;
    const tableId = FIXED_ID(fk.tableId, '');
    const fieldId = FIXED_ID(fk.fieldId, '');
    if (!tableId || !fieldId) return null;
    return {
      tableId,
      fieldId,
      onDelete: ON_DELETE_OPTIONS.includes(fk.onDelete) ? fk.onDelete : '',
    };
  }

  function normalizeState(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    const incomingTheme = source.theme && typeof source.theme === 'object' ? source.theme : {};
    const theme = defaultTheme();
    Object.keys(COLORS).forEach((key) => {
      if (HEX.test(String(incomingTheme[key] || ''))) theme[key] = String(incomingTheme[key]).toLowerCase();
    });
    const fontSize = Number(incomingTheme.fontSize);
    theme.fontSize = Number.isFinite(fontSize) ? Math.min(16, Math.max(10, Math.round(fontSize))) : 12;
    const lineWidth = Number(incomingTheme.lineWidth);
    theme.lineWidth = Number.isFinite(lineWidth) ? Math.min(4, Math.max(1, lineWidth)) : 2;

    const seenEntityIds = new Set();
    const entities = (Array.isArray(source.entities) ? source.entities : []).map((item, eIndex) => {
      const entity = item && typeof item === 'object' ? item : {};
      let id = FIXED_ID(entity.id, `tabla_${eIndex + 1}`);
      while (seenEntityIds.has(id)) id = `${id}_${eIndex + 1}`;
      seenEntityIds.add(id);
      const seenFieldIds = new Set();
      const fields = (Array.isArray(entity.fields) ? entity.fields : []).map((fieldItem, fIndex) => {
        const field = fieldItem && typeof fieldItem === 'object' ? fieldItem : {};
        let fieldId = FIXED_ID(field.id, `${id}_campo_${fIndex + 1}`);
        while (seenFieldIds.has(fieldId)) fieldId = `${fieldId}_${fIndex + 1}`;
        seenFieldIds.add(fieldId);
        const type = TYPE_OPTIONS.includes(field.type) ? field.type : 'VARCHAR(120)';
        return {
          id: fieldId,
          name: typeof field.name === 'string' ? field.name.slice(0, 64) : 'campo',
          type,
          pk: Boolean(field.pk),
          nn: Boolean(field.nn) || Boolean(field.pk),
          uq: Boolean(field.uq),
          ai: Boolean(field.ai),
          fk: normalizeFk(field.fk),
          default: typeof field.default === 'string' ? field.default.slice(0, 80) : '',
        };
      });
      return {
        id,
        name: typeof entity.name === 'string' ? entity.name.slice(0, 64) : `tabla_${eIndex + 1}`,
        x: Number.isFinite(Number(entity.x)) ? Math.round(Number(entity.x)) : 40 + (eIndex % 3) * 280,
        y: Number.isFinite(Number(entity.y)) ? Math.round(Number(entity.y)) : 40 + Math.floor(eIndex / 3) * 220,
        color: HEX.test(String(entity.color || '')) ? String(entity.color).toLowerCase() : '',
        fields,
      };
    });
    if (!entities.length) {
      return { dialect: DIALECTS[source.dialect] ? source.dialect : 'postgres', entities: [], theme };
    }
    return { dialect: DIALECTS[source.dialect] ? source.dialect : 'postgres', entities, theme };
  }

  function baseState() {
    return { dialect: 'postgres', entities: [], theme: defaultTheme() };
  }

  function sampleState() {
    return normalizeState({
      dialect: 'postgres',
      theme: defaultTheme(),
      entities: [
        {
          id: 'clientes', name: 'clientes', x: 24, y: 30, color: '',
          fields: [
            { id: 'cli_id', name: 'id', type: 'INT', pk: true, nn: true, ai: true },
            { id: 'cli_nombre', name: 'nombre', type: 'VARCHAR(120)', nn: true },
            { id: 'cli_email', name: 'email', type: 'VARCHAR(160)', nn: true, uq: true },
            { id: 'cli_telefono', name: 'telefono', type: 'VARCHAR(20)' },
            { id: 'cli_ciudad', name: 'ciudad', type: 'VARCHAR(80)' },
            { id: 'cli_creado', name: 'creado_en', type: 'TIMESTAMP', nn: true, default: 'CURRENT_TIMESTAMP' },
          ],
        },
        {
          id: 'pedidos', name: 'pedidos', x: 304, y: 30, color: '',
          fields: [
            { id: 'ped_id', name: 'id', type: 'INT', pk: true, nn: true, ai: true },
            { id: 'ped_cliente', name: 'cliente_id', type: 'INT', nn: true, fk: { tableId: 'clientes', fieldId: 'cli_id', onDelete: 'RESTRICT' } },
            { id: 'ped_estado', name: 'estado', type: 'VARCHAR(20)', nn: true, default: "'pendiente'" },
            { id: 'ped_total', name: 'total', type: 'DECIMAL(10,2)', nn: true, default: '0' },
            { id: 'ped_fecha', name: 'fecha', type: 'TIMESTAMP', nn: true, default: 'CURRENT_TIMESTAMP' },
          ],
        },
        {
          id: 'productos', name: 'productos', x: 304, y: 300, color: '',
          fields: [
            { id: 'pro_id', name: 'id', type: 'INT', pk: true, nn: true, ai: true },
            { id: 'pro_nombre', name: 'nombre', type: 'VARCHAR(120)', nn: true },
            { id: 'pro_precio', name: 'precio', type: 'DECIMAL(10,2)', nn: true },
            { id: 'pro_stock', name: 'stock', type: 'INT', nn: true, default: '0' },
            { id: 'pro_activo', name: 'activo', type: 'BOOLEAN', nn: true, default: 'true' },
          ],
        },
        {
          id: 'pedido_items', name: 'pedido_items', x: 24, y: 320, color: '',
          fields: [
            { id: 'item_pedido', name: 'pedido_id', type: 'INT', pk: true, nn: true, fk: { tableId: 'pedidos', fieldId: 'ped_id', onDelete: 'CASCADE' } },
            { id: 'item_producto', name: 'producto_id', type: 'INT', pk: true, nn: true, fk: { tableId: 'productos', fieldId: 'pro_id', onDelete: 'RESTRICT' } },
            { id: 'item_cantidad', name: 'cantidad', type: 'INT', nn: true, default: '1' },
            { id: 'item_precio', name: 'precio_unitario', type: 'DECIMAL(10,2)', nn: true },
          ],
        },
      ],
    });
  }

  function entitySize(entity) {
    return { width: 236, header: 34, row: 24, height: 34 + Math.max(1, entity.fields ? entity.fields.length : 0) * 24 + 8 };
  }

  function parseType(type) {
    const match = String(type || '').trim().toUpperCase().match(/^([A-Z]+)(?:\(([^)]+)\))?$/);
    if (!match) return null;
    const base = match[1];
    const args = match[2] ? match[2].split(',').map((part) => part.trim()) : [];
    const allowed = ['INT', 'BIGINT', 'SMALLINT', 'VARCHAR', 'TEXT', 'DECIMAL', 'BOOLEAN', 'DATE', 'DATETIME', 'TIMESTAMP', 'UUID', 'JSON', 'BLOB'];
    if (!allowed.includes(base)) return null;
    if (base === 'VARCHAR' && !(args.length === 1 && /^\d+$/.test(args[0]))) return null;
    if (base === 'DECIMAL' && !(args.length === 2 && args.every((part) => /^\d+$/.test(part)))) return null;
    return { base, args };
  }

  function typeGroup(type) {
    const parsed = parseType(type);
    if (!parsed) return 'unknown';
    if (['INT', 'BIGINT', 'SMALLINT'].includes(parsed.base)) return 'integer';
    if (['VARCHAR', 'TEXT', 'UUID'].includes(parsed.base)) return 'string';
    if (['DECIMAL'].includes(parsed.base)) return 'decimal';
    if (['DATE', 'DATETIME', 'TIMESTAMP'].includes(parsed.base)) return 'date';
    if (parsed.base === 'BOOLEAN') return 'boolean';
    if (['JSON'].includes(parsed.base)) return 'json';
    if (['BLOB'].includes(parsed.base)) return 'blob';
    return 'unknown';
  }

  function findEntity(state, id) {
    return (state.entities || []).find((entity) => entity.id === id) || null;
  }

  function findField(entity, fieldId) {
    return entity && (entity.fields || []).find((field) => field.id === fieldId) || null;
  }

  function primaryKeys(entity) {
    return entity && entity.fields ? entity.fields.filter((field) => field.pk) : [];
  }

  function isUniqueField(entity, field) {
    if (!field) return false;
    return Boolean(field.uq) || (Boolean(field.pk) && primaryKeys(entity).length === 1);
  }

  function resolveFk(state, field) {
    if (!field || !field.fk) return null;
    const target = findEntity(state, field.fk.tableId);
    if (!target) return null;
    const targetField = findField(target, field.fk.fieldId);
    if (!targetField) return null;
    return { target, targetField };
  }

  function relations(state) {
    const list = [];
    (state.entities || []).forEach((source) => {
      (source.fields || []).forEach((field) => {
        const resolved = resolveFk(state, field);
        if (!resolved) return;
        list.push({
          field,
          source,
          target: resolved.target,
          targetField: resolved.targetField,
          cardinality: isUniqueField(source, field) ? '1:1' : '1:N',
        });
      });
    });
    return list;
  }

  function validateModel(state) {
    const issues = [];
    const add = (level, code, message, extra) => issues.push({ level, code, message, ...(extra || {}) });
    const entities = state.entities || [];
    if (!entities.length) {
      add('info', 'empty_model', 'Agrega una tabla para comenzar tu diagrama.');
      return issues;
    }
    const tableNames = new Map();
    entities.forEach((entity) => {
      const name = String(entity.name || '').trim();
      if (!name) add('error', 'table_name_empty', 'Hay una tabla sin nombre.', { tableId: entity.id });
      else if (!IDENT.test(name)) add('error', 'table_name_invalid', `«${name}» no es un nombre de tabla válido. Usa letras, números y guion bajo, sin espacios ni signos.`, { tableId: entity.id });
      else if (name.length > MAX_IDENT_LENGTH) add('warning', 'table_name_long', `El nombre «${name}» supera ${MAX_IDENT_LENGTH} caracteres y podría truncarse en algunos motores.`, { tableId: entity.id });
      if (name) {
        const key = name.toLowerCase();
        if (tableNames.has(key)) add('error', 'table_duplicate', `La tabla «${name}» está repetida (también existe como «${tableNames.get(key)}»).`, { tableId: entity.id });
        else tableNames.set(key, name);
        if (RESERVED_WORDS.has(key)) add('warning', 'table_reserved', `«${name}» es una palabra reservada de SQL; se escribirá entre comillas.`, { tableId: entity.id });
      }
      const fields = entity.fields || [];
      if (!fields.length) add('error', 'table_no_fields', `La tabla «${name || 'sin nombre'}» no tiene columnas.`, { tableId: entity.id });
      const pkFields = fields.filter((field) => field.pk);
      if (!fields.some((field) => field.pk)) add('warning', 'table_no_pk', `La tabla «${name || 'sin nombre'}» no tiene llave primaria (PK).`, { tableId: entity.id });
      const fieldNames = new Map();
      const aiFields = fields.filter((field) => field.ai);
      if (aiFields.length > 1) add('warning', 'table_multiple_ai', `La tabla «${name}» tiene más de una columna AUTO_INCREMENT.`, { tableId: entity.id });
      if (aiFields.length === 1 && pkFields.length > 1) add('warning', 'table_ai_composite', `En «${name}», AUTO_INCREMENT no se recomienda con una PK compuesta.`, { tableId: entity.id });
      fields.forEach((field) => {
        const fname = String(field.name || '').trim();
        const label = fname || 'sin nombre';
        if (!fname) add('error', 'field_name_empty', `Hay una columna sin nombre en «${name || 'sin nombre'}».`, { tableId: entity.id, fieldId: field.id });
        else if (!IDENT.test(fname)) add('error', 'field_name_invalid', `«${fname}» no es un nombre de columna válido en «${name || 'sin nombre'}».`, { tableId: entity.id, fieldId: field.id });
        else if (fname.length > MAX_IDENT_LENGTH) add('warning', 'field_name_long', `La columna «${fname}» supera ${MAX_IDENT_LENGTH} caracteres.`, { tableId: entity.id, fieldId: field.id });
        if (fname) {
          const fkey = fname.toLowerCase();
          if (fieldNames.has(fkey)) add('error', 'field_duplicate', `La columna «${fname}» está repetida en «${name}».`, { tableId: entity.id, fieldId: field.id });
          else fieldNames.set(fkey, fname);
          if (RESERVED_WORDS.has(fkey)) add('warning', 'field_reserved', `La columna «${fname}» es una palabra reservada de SQL; se escribirá entre comillas.`, { tableId: entity.id, fieldId: field.id });
        }
        if (!parseType(field.type)) add('error', 'field_type_invalid', `El tipo «${field.type}» de «${label}» no es reconocido.`, { tableId: entity.id, fieldId: field.id });
        if (field.pk && !field.nn) add('warning', 'pk_nullable', `La PK «${label}» en «${name}» debe ser NOT NULL; se forzará en el SQL.`, { tableId: entity.id, fieldId: field.id });
        if (field.ai) {
          const parsed = parseType(field.type);
          if (!parsed || parsed.base !== 'INT' && parsed.base !== 'BIGINT' && parsed.base !== 'SMALLINT') add('error', 'ai_type', `AUTO_INCREMENT en «${label}» requiere un tipo entero (INT, BIGINT o SMALLINT).`, { tableId: entity.id, fieldId: field.id });
          if (!field.pk) add('warning', 'ai_without_pk', `AUTO_INCREMENT en «${label}» normalmente se usa en la llave primaria.`, { tableId: entity.id, fieldId: field.id });
          if (field.default) add('warning', 'ai_default', `«${label}» es AUTO_INCREMENT y también tiene valor por defecto; revisa si ambos son necesarios.`, { tableId: entity.id, fieldId: field.id });
        }
        if (field.default && /[;]|--|\/\*/.test(field.default)) add('warning', 'default_unsafe', `El valor por defecto de «${label}» contiene signos que podrían romper el SQL.`, { tableId: entity.id, fieldId: field.id });
        if (field.fk) {
          const target = findEntity(state, field.fk.tableId);
          const targetField = target ? findField(target, field.fk.fieldId) : null;
          if (!target) add('error', 'fk_table_missing', `La FK de «${label}» apunta a una tabla que ya no existe.`, { tableId: entity.id, fieldId: field.id });
          else if (!targetField) add('error', 'fk_field_missing', `La FK de «${label}» apunta a una columna que ya no existe en «${target.name}».`, { tableId: entity.id, fieldId: field.id });
          else {
            if (target.id === entity.id && targetField.id === field.id) add('error', 'fk_self_same', `La FK de «${label}» no puede apuntarse a sí misma.`, { tableId: entity.id, fieldId: field.id });
            if (!isUniqueField(target, targetField)) add('error', 'fk_target_not_unique', `La FK de «${label}» apunta a «${target.name}.${targetField.name}», que no es PK ni UNIQUE.`, { tableId: entity.id, fieldId: field.id });
            if (typeGroup(field.type) !== typeGroup(targetField.type)) add('error', 'fk_type_mismatch', `La FK «${name}.${label}» (${field.type}) no es compatible con «${target.name}.${targetField.name}» (${targetField.type}).`, { tableId: entity.id, fieldId: field.id });
            else if (field.type !== targetField.type) add('warning', 'fk_type_warning', `La FK «${name}.${label}» usa ${field.type} y referencia ${target.name}.${targetField.name} de tipo ${targetField.type}.`, { tableId: entity.id, fieldId: field.id });
            if (field.fk.onDelete === 'SET NULL' && field.nn) add('error', 'fk_set_null_nn', `La FK «${name}.${label}» usa ON DELETE SET NULL pero es NOT NULL.`, { tableId: entity.id, fieldId: field.id });
          }
        }
      });
    });
    // Tablas sin relaciones (solo informativo una vez que hay más de una tabla).
    if (entities.length > 1) {
      const linked = new Set();
      relations(state).forEach((rel) => { linked.add(rel.source.id); linked.add(rel.target.id); });
      entities.forEach((entity) => {
        if (!linked.has(entity.id)) add('info', 'table_isolated', `La tabla «${entity.name}» todavía no tiene relaciones.`, { tableId: entity.id });
      });
    }
    return issues;
  }

  function quoteIdentifier(name, dialect) {
    const clean = String(name == null ? '' : name).trim() || 'sin_nombre';
    if (dialect === 'mysql') return `\`${clean.replace(/`/g, '``')}\``;
    return `"${clean.replace(/"/g, '""')}"`;
  }

  function sqlType(type, dialect) {
    const parsed = parseType(type) || { base: 'VARCHAR', args: ['120'] };
    if (dialect === 'mysql') {
      if (parsed.base === 'BOOLEAN') return 'TINYINT(1)';
      if (parsed.base === 'UUID') return 'CHAR(36)';
      return parsed.args.length ? `${parsed.base}(${parsed.args.join(',')})` : parsed.base;
    }
    if (dialect === 'sqlite') {
      if (['INT', 'BIGINT', 'SMALLINT'].includes(parsed.base)) return 'INTEGER';
      if (['VARCHAR', 'UUID', 'DATETIME', 'TIMESTAMP', 'JSON'].includes(parsed.base)) return 'TEXT';
      if (parsed.base === 'BOOLEAN') return 'INTEGER';
      if (parsed.base === 'DECIMAL') return parsed.args.length ? `NUMERIC(${parsed.args.join(',')})` : 'NUMERIC';
      if (parsed.base === 'BLOB') return 'BLOB';
      return parsed.base;
    }
    if (parsed.base === 'DATETIME') return 'TIMESTAMP';
    if (parsed.base === 'BLOB') return 'BYTEA';
    if (parsed.base === 'JSON') return 'JSONB';
    return parsed.args.length ? `${parsed.base}(${parsed.args.join(',')})` : parsed.base;
  }

  function columnType(field, dialect) {
    const parsed = parseType(field.type) || { base: 'VARCHAR', args: ['120'] };
    const isInteger = ['INT', 'BIGINT', 'SMALLINT'].includes(parsed.base);
    if (field.ai && isInteger) {
      if (dialect === 'postgres') return parsed.base === 'BIGINT' ? 'BIGSERIAL' : parsed.base === 'SMALLINT' ? 'SMALLSERIAL' : 'SERIAL';
      if (dialect === 'mysql') return `${parsed.base} AUTO_INCREMENT`;
    }
    return sqlType(field.type, dialect);
  }

  function fkClause(relation, dialect) {
    const target = relation.target;
    const targetField = relation.targetField;
    let sql = ` REFERENCES ${quoteIdentifier(target.name, dialect)} (${quoteIdentifier(targetField.name, dialect)})`;
    if (relation.field.fk && relation.field.fk.onDelete) sql += ` ON DELETE ${relation.field.fk.onDelete}`;
    return sql;
  }

  function generateSQL(state, dialect) {
    const engine = DIALECTS[dialect] ? dialect : 'postgres';
    const lines = [
      '-- Generado con DIAGRAMPRO · SBM TECH',
      `-- Motor de base de datos: ${DIALECTS[engine]}`,
      '',
    ];
    const entities = state.entities || [];
    if (!entities.length) {
      lines.push('-- Agrega al menos una tabla para generar el código SQL.');
      return lines.join('\n') + '\n';
    }
    entities.forEach((entity) => {
      const pks = primaryKeys(entity);
      const tableSql = quoteIdentifier(entity.name, engine);
      const definitions = [];
      (entity.fields || []).forEach((field) => {
        const fieldSql = quoteIdentifier(field.name, engine);
        let definition = `  ${fieldSql} ${columnType(field, engine)}`;
        const inlineSqlitePk = engine === 'sqlite' && field.pk && pks.length === 1 && field.ai && ['INT', 'BIGINT', 'SMALLINT'].includes((parseType(field.type) || {}).base);
        if (inlineSqlitePk) definition += ' PRIMARY KEY AUTOINCREMENT';
        if (field.pk || field.nn) definition += ' NOT NULL';
        if (field.uq && !(field.pk && pks.length === 1)) definition += ' UNIQUE';
        if (field.default && field.default.trim()) definition += ` DEFAULT ${field.default.trim()}`;
        if (engine === 'sqlite') {
          const resolved = resolveFk(state, field);
          if (resolved) {
            const relation = { field, source: entity, target: resolved.target, targetField: resolved.targetField };
            definition += fkClause(relation, engine);
          }
        }
        definitions.push(definition);
      });
      if (pks.length && !(engine === 'sqlite' && pks.length === 1 && pks[0].ai && ['INT', 'BIGINT', 'SMALLINT'].includes((parseType(pks[0].type) || {}).base))) {
        definitions.push(`  PRIMARY KEY (${pks.map((field) => quoteIdentifier(field.name, engine)).join(', ')})`);
      }
      lines.push(`CREATE TABLE ${tableSql} (`);
      lines.push(definitions.join(',\n'));
      lines.push(');', '');
    });
    if (engine !== 'sqlite') {
      entities.forEach((entity) => {
        (entity.fields || []).forEach((field) => {
          const resolved = resolveFk(state, field);
          if (!resolved) return;
          const relation = { field, source: entity, target: resolved.target, targetField: resolved.targetField };
          const constraint = `fk_${entity.name}_${field.name}`.replace(/[^A-Za-z0-9_]/g, '_').slice(0, 60);
          const onDelete = field.fk && field.fk.onDelete ? ` ON DELETE ${field.fk.onDelete}` : '';
          lines.push(
            `ALTER TABLE ${quoteIdentifier(entity.name, engine)} ADD CONSTRAINT ${quoteIdentifier(constraint, engine)} `
            + `FOREIGN KEY (${quoteIdentifier(field.name, engine)}) REFERENCES ${quoteIdentifier(resolved.target.name, engine)} (${quoteIdentifier(resolved.targetField.name, engine)})${onDelete};`
          );
        });
      });
      if (lines[lines.length - 1] !== '') lines.push('');
    }
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
  }

  function uniqueFieldName(entity, desired) {
    const base = desired.trim() || 'campo';
    const used = new Set((entity.fields || []).map((field) => field.name.toLowerCase()));
    if (!used.has(base.toLowerCase())) return base;
    let index = 2;
    while (used.has(`${base}_${index}`.toLowerCase())) index += 1;
    return `${base}_${index}`;
  }

  function uniqueTableName(state, desired) {
    const base = desired.trim() || 'tabla';
    const used = new Set((state.entities || []).map((entity) => entity.name.toLowerCase()));
    if (!used.has(base.toLowerCase())) return base;
    let index = 2;
    while (used.has(`${base}_${index}`.toLowerCase())) index += 1;
    return `${base}_${index}`;
  }

  function connectTables(state, sourceId, targetId, kind) {
    const next = clone(state);
    const source = findEntity(next, sourceId);
    const target = findEntity(next, targetId);
    if (!source || !target) return { error: 'Selecciona dos tablas existentes.' };
    if (source.id === target.id) return { error: 'Para una relación entre tablas distintas, elige una tabla hija y una tabla padre diferentes.' };
    const targetPk = primaryKeys(target);
    if (!targetPk.length) return { error: `La tabla «${target.name}» necesita una llave primaria antes de recibir una relación.` };
    if (targetPk.length > 1) return { error: `La tabla «${target.name}» tiene PK compuesta; conecta la relación desde la columna correspondiente.` };
    const parentKey = targetPk[0];
    const type = kind === 'n:m' ? 'junction' : (kind === '1:1' ? '1:1' : '1:N');
    if (type === 'junction') {
      if (!primaryKeys(source).length) return { error: `La tabla «${source.name}» también necesita una llave primaria para crear la tabla intermedia.` };
      const tableName = uniqueTableName(next, `${source.name}_${target.name}`);
      const fields = [];
      const addJunctionField = (ownerTable, ownerPk, suffix) => {
        let fieldName = `${ownerTable.name}_id`;
        const used = new Set(fields.map((field) => field.name.toLowerCase()));
        if (used.has(fieldName.toLowerCase())) {
          let n = 2;
          while (used.has(`${fieldName}_${n}`.toLowerCase())) n += 1;
          fieldName = `${fieldName}_${n}`;
        }
        fields.push({
          id: `${tableName}_${fieldName}_${fields.length + 1}`,
          name: fieldName,
          type: ownerPk.type,
          pk: true,
          nn: true,
          uq: false,
          ai: false,
          fk: { tableId: ownerTable.id, fieldId: ownerPk.id, onDelete: suffix },
          default: '',
        });
      };
      addJunctionField(source, primaryKeys(source)[0] || parentKey, 'CASCADE');
      addJunctionField(target, parentKey, 'CASCADE');
      const junction = {
        id: `tabla_${Date.now()}_${Math.round(Math.random() * 1e6)}`,
        name: tableName,
        x: Math.round((source.x + target.x) / 2),
        y: Math.round(Math.max(source.y, target.y) + 220),
        color: '',
        fields,
      };
      next.entities.push(junction);
      return { state: next, tableId: junction.id, fieldId: fields[0].id, junction: true, message: `Tabla intermedia «${junction.name}» creada para la relación N:M.` };
    }
    const baseName = `${target.name}_id`;
    const fieldName = uniqueFieldName(source, baseName);
    const field = {
      id: `${source.id}_${fieldName}_${Date.now()}`,
      name: fieldName,
      type: parentKey.type,
      pk: false,
      nn: false,
      uq: type === '1:1',
      ai: false,
      fk: { tableId: target.id, fieldId: parentKey.id, onDelete: '' },
      default: '',
    };
    source.fields.push(field);
    return {
      state: next,
      tableId: source.id,
      fieldId: field.id,
      message: type === '1:1'
        ? `Relación 1:1 creada: «${source.name}.${fieldName}» referencia «${target.name}.${parentKey.name}».`
        : `Relación 1:N creada: «${source.name}.${fieldName}» referencia «${target.name}.${parentKey.name}».`,
    };
  }

  function connectionPoints(source, target) {
    const aSize = entitySize(source);
    const bSize = entitySize(target);
    if (source.id === target.id) {
      const x = source.x + aSize.width;
      const y = source.y + aSize.header + 18;
      return {
        self: true,
        d: `M ${x} ${y} C ${x + 62} ${y - 22}, ${x + 62} ${y + 68}, ${x} ${y + 46}`,
        labelX: x + 48,
        labelY: y + 22,
      };
    }
    const ac = { x: source.x + aSize.width / 2, y: source.y + aSize.height / 2 };
    const bc = { x: target.x + bSize.width / 2, y: target.y + bSize.height / 2 };
    const dx = bc.x - ac.x;
    const dy = bc.y - ac.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    const edge = (size, sign) => {
      const tx = Math.abs(ux) > 1e-6 ? (size.width / 2 + 4) / Math.abs(ux) : Infinity;
      const ty = Math.abs(uy) > 1e-6 ? (size.height / 2 + 4) / Math.abs(uy) : Infinity;
      const t = Math.min(tx, ty);
      return { x: sign > 0 ? ux * t : -ux * t, y: sign > 0 ? uy * t : -uy * t };
    };
    const start = edge(aSize, 1);
    const end = edge(bSize, -1);
    const x1 = ac.x + start.x;
    const y1 = ac.y + start.y;
    const x2 = bc.x + end.x;
    const y2 = bc.y + end.y;
    return {
      self: false,
      d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`,
      labelX: (x1 + x2) / 2,
      labelY: (y1 + y2) / 2 - 9,
    };
  }

  function escapeXml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[character]));
  }

  function truncate(value, max) {
    const text = String(value == null ? '' : value);
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
  }

  function generateSVG(state) {
    const model = normalizeState(state);
    const theme = model.theme;
    const entities = model.entities;
    if (!entities.length) {
      return '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="220" viewBox="0 0 640 220"><rect width="640" height="220" fill="#0b1424"/><text x="320" y="115" fill="#8ea3bf" font-family="Arial, sans-serif" font-size="14" text-anchor="middle">DIAGRAMPRO · Agrega tablas para exportar el diagrama</text></svg>';
    }
    const pad = 48;
    let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
    entities.forEach((entity) => {
      const size = entitySize(entity);
      minX = Math.min(minX, entity.x); minY = Math.min(minY, entity.y);
      maxX = Math.max(maxX, entity.x + size.width); maxY = Math.max(maxY, entity.y + size.height);
    });
    const offsetX = pad - minX; const offsetY = pad - minY;
    const width = Math.ceil(maxX - minX + pad * 2); const height = Math.ceil(maxY - minY + pad * 2);
    const parts = [];
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`);
    parts.push(`<defs><marker id="dp-arrow" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto-start-reverse"><path d="M0,0 L9,4.5 L0,9 z" fill="${theme.line}"/></marker></defs>`);
    parts.push(`<rect width="${width}" height="${height}" fill="${theme.bg}"/>`);
    relations(model).forEach((relation) => {
      const source = { ...relation.source, x: relation.source.x + offsetX, y: relation.source.y + offsetY };
      const target = { ...relation.target, x: relation.target.x + offsetX, y: relation.target.y + offsetY };
      const geo = connectionPoints(source, target);
      parts.push(`<path d="${geo.d}" fill="none" stroke="${theme.line}" stroke-width="${theme.lineWidth}" stroke-linecap="round" marker-end="url(#dp-arrow)"/>`);
      const label = relation.cardinality;
      const labelW = 34;
      parts.push(`<rect x="${(geo.labelX - labelW / 2).toFixed(1)}" y="${(geo.labelY - 9).toFixed(1)}" width="${labelW}" height="17" rx="8" fill="${theme.card}" stroke="${theme.line}" stroke-width="1"/>`);
      parts.push(`<text x="${geo.labelX.toFixed(1)}" y="${(geo.labelY + 4).toFixed(1)}" fill="${theme.text}" font-family="Arial, sans-serif" font-size="10" font-weight="700" text-anchor="middle">${escapeXml(label)}</text>`);
    });
    entities.forEach((entity) => {
      const size = entitySize(entity);
      const headerColor = entity.color || theme.header;
      const x = entity.x + offsetX; const y = entity.y + offsetY;
      parts.push(`<g transform="translate(${x},${y})">`);
      parts.push(`<rect width="${size.width}" height="${size.height}" rx="10" fill="${theme.card}" stroke="${theme.muted}" stroke-opacity=".45"/>`);
      parts.push(`<path d="M0 10 Q0 0 10 0 H${size.width - 10} Q${size.width} 0 ${size.width} 10 V${size.header} H0 Z" fill="${headerColor}"/>`);
      parts.push(`<text x="12" y="22" fill="#ffffff" font-family="Arial, sans-serif" font-size="${Math.max(11, theme.fontSize + 1)}" font-weight="700">${escapeXml(truncate(entity.name, 25))}</text>`);
      entity.fields.forEach((field, index) => {
        const rowY = size.header + index * size.row;
        const baseline = rowY + 16;
        const badges = [];
        if (field.pk) badges.push('PK');
        if (field.fk) badges.push('FK');
        if (field.nn && !field.pk) badges.push('NN');
        if (field.uq && !field.pk) badges.push('UQ');
        const badgeText = badges.join(' ');
        let cursorX = 12;
        if (badgeText) {
          parts.push(`<rect x="8" y="${rowY + 4}" width="${Math.min(66, badgeText.length * 6.2 + 8)}" height="16" rx="4" fill="${theme.accent}" fill-opacity=".15"/>`);
          parts.push(`<text x="12" y="${baseline - 2}" fill="${theme.pk}" font-family="Arial, sans-serif" font-size="8.5" font-weight="700">${escapeXml(badgeText)}</text>`);
          cursorX = 8 + Math.min(66, badgeText.length * 6.2 + 8) + 6;
        }
        const typeText = truncate(field.type, 14);
        parts.push(`<text x="${cursorX}" y="${baseline}" fill="${theme.text}" font-family="Arial, sans-serif" font-size="${theme.fontSize}">${escapeXml(truncate(field.name, 20))}</text>`);
        parts.push(`<text x="${size.width - 10}" y="${baseline}" fill="${theme.muted}" font-family="Arial, sans-serif" font-size="${Math.max(9, theme.fontSize - 1)}" text-anchor="end">${escapeXml(typeText)}</text>`);
        if (index < entity.fields.length - 1) {
          parts.push(`<line x1="10" y1="${rowY + size.row}" x2="${size.width - 10}" y2="${rowY + size.row}" stroke="${theme.muted}" stroke-opacity=".14"/>`);
        }
      });
      parts.push('</g>');
    });
    parts.push(`<text x="${width - 16}" y="${height - 14}" fill="${theme.muted}" font-family="Arial, sans-serif" font-size="10" text-anchor="end">DIAGRAMPRO · SBM TECH</text>`);
    parts.push('</svg>');
    return parts.join('');
  }

  function generateJSON(state) {
    const model = normalizeState(state);
    return JSON.stringify({ app: 'DIAGRAMPRO', version: 1, dialect: model.dialect, theme: model.theme, entities: model.entities }, null, 2) + '\n';
  }

  return {
    TYPE_OPTIONS, DIALECTS, ON_DELETE_OPTIONS, RESERVED_WORDS,
    clone, defaultTheme, baseState, sampleState, normalizeState,
    entitySize, parseType, typeGroup, findEntity, findField, primaryKeys, isUniqueField,
    resolveFk, relations, validateModel, quoteIdentifier, sqlType, columnType,
    generateSQL, connectTables, uniqueFieldName, uniqueTableName,
    connectionPoints, generateSVG, generateJSON, escapeXml,
  };
});
