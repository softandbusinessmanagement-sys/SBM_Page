const assert = require('node:assert/strict');
const { test } = require('node:test');
const Core = require('./diagrampro-core');

test('el modelo de ejemplo es coherente y genera relaciones 1:N y 1:1', () => {
  const state = Core.sampleState();
  const issues = Core.validateModel(state);
  assert.deepEqual(issues.filter((issue) => issue.level === 'error'), []);
  const rels = Core.relations(state);
  assert.equal(rels.length, 3);
  assert.ok(rels.every((relation) => relation.cardinality === '1:N'));
  assert.equal(Core.relations(state).filter((relation) => relation.source.id === 'pedido_items').length, 2);
  assert.equal(Core.primaryKeys(Core.findEntity(state, 'pedido_items')).length, 2);
});

test('PostgreSQL genera CREATE TABLE y ALTER TABLE con llaves foráneas', () => {
  const state = Core.sampleState();
  const sql = Core.generateSQL(state, 'postgres');
  assert.match(sql, /CREATE TABLE "clientes"/);
  assert.match(sql, /"id" SERIAL NOT NULL/);
  assert.match(sql, /PRIMARY KEY \("id"\)/);
  assert.match(sql, /"email" VARCHAR\(160\) NOT NULL UNIQUE/);
  assert.match(sql, /CREATE TABLE "pedido_items"/);
  assert.match(sql, /PRIMARY KEY \("pedido_id", "producto_id"\)/);
  assert.match(sql, /ALTER TABLE "pedidos" ADD CONSTRAINT "fk_pedidos_cliente_id" FOREIGN KEY \("cliente_id"\) REFERENCES "clientes" \("id"\) ON DELETE RESTRICT;/);
  assert.match(sql, /ON DELETE CASCADE/);
  assert.doesNotMatch(sql, /REFERENCES .* REFERENCES/);
});

test('MySQL y SQLite adaptan tipos y sintaxis de llaves', () => {
  const state = Core.sampleState();
  const mysql = Core.generateSQL(state, 'mysql');
  assert.match(mysql, /CREATE TABLE `clientes`/);
  assert.match(mysql, /`id` INT AUTO_INCREMENT NOT NULL/);
  assert.match(mysql, /`activo` TINYINT\(1\) NOT NULL DEFAULT true/);
  assert.match(mysql, /ALTER TABLE `pedido_items` ADD CONSTRAINT `fk_pedido_items_pedido_id` FOREIGN KEY/);

  const sqlite = Core.generateSQL(state, 'sqlite');
  assert.match(sqlite, /"id" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL/);
  assert.match(sqlite, /"cliente_id" INTEGER NOT NULL REFERENCES "clientes" \("id"\) ON DELETE RESTRICT/);
  assert.doesNotMatch(sqlite, /ALTER TABLE/);
  assert.match(sqlite, /"total" NUMERIC\(10,2\)/);
});

test('valida nombres duplicados, PK ausente, FK inválida y tipos incompatibles', () => {
  const state = Core.baseState();
  state.entities = [
    {
      id: 'a', name: 'clientes', x: 0, y: 0, color: '', fields: [
        { id: 'a1', name: 'id', type: 'INT', pk: true, nn: true, uq: false, ai: false, fk: null, default: '' },
        { id: 'a2', name: 'código', type: 'VARCHAR(20)', pk: false, nn: false, uq: false, ai: false, fk: null, default: '' },
      ],
    },
    {
      id: 'b', name: 'pedidos', x: 0, y: 0, color: '', fields: [
        { id: 'b1', name: 'cliente_id', type: 'VARCHAR(120)', pk: false, nn: true, uq: false, ai: false, fk: { tableId: 'a', fieldId: 'a2', onDelete: 'SET NULL' }, default: '' },
        { id: 'b2', name: 'cliente_id', type: 'TEXT', pk: false, nn: false, uq: false, ai: false, fk: null, default: '' },
        { id: 'b3', name: 'order', type: 'TEXT', pk: false, nn: false, uq: false, ai: true, fk: null, default: '' },
        { id: 'b4', name: 'fecha_ref', type: 'DATE', pk: false, nn: false, uq: false, ai: false, fk: { tableId: 'a', fieldId: 'a1', onDelete: '' }, default: '' },
      ],
    },
  ];
  const issues = Core.validateModel(state);
  const codes = issues.map((issue) => issue.code);
  assert.ok(codes.includes('table_no_pk'));
  assert.ok(codes.includes('field_name_invalid'));
  assert.ok(codes.includes('field_duplicate'));
  assert.ok(codes.includes('fk_type_mismatch'));
  assert.ok(codes.includes('fk_type_warning'));
  assert.ok(codes.includes('fk_target_not_unique'));
  assert.ok(codes.includes('field_reserved'));
  assert.ok(codes.includes('ai_without_pk'));
  assert.ok(codes.includes('ai_type'));
  assert.ok(issues.some((issue) => issue.level === 'error'));
});

test('connectTables crea FK 1:N, 1:1 y tabla intermedia N:M', () => {
  const base = Core.sampleState();
  const oneMany = Core.connectTables(base, 'pedidos', 'clientes', '1:n');
  assert.equal(oneMany.error, undefined);
  const pedidos = Core.findEntity(oneMany.state, 'pedidos');
  const created = Core.findField(pedidos, oneMany.fieldId);
  assert.ok(created.fk);
  assert.equal(created.fk.tableId, 'clientes');
  assert.equal(created.uq, false);
  assert.equal(created.name, 'clientes_id');

  const oneOne = Core.connectTables(base, 'pedidos', 'productos', '1:1');
  const field11 = Core.findField(Core.findEntity(oneOne.state, 'pedidos'), oneOne.fieldId);
  assert.equal(field11.uq, true);
  assert.equal(Core.relations(oneOne.state).find((relation) => relation.field.id === field11.id).cardinality, '1:1');

  const many = Core.connectTables(base, 'pedidos', 'productos', 'n:m');
  assert.equal(many.error, undefined);
  assert.ok(many.junction);
  const junction = Core.findEntity(many.state, many.tableId);
  assert.equal(junction.name, 'pedidos_productos');
  assert.equal(junction.fields.length, 2);
  assert.equal(Core.primaryKeys(junction).length, 2);
  assert.ok(junction.fields.every((field) => field.fk && field.pk && field.nn));
  assert.ok(junction.fields.every((field) => field.fk.onDelete === 'CASCADE'));

  const noPk = Core.baseState();
  noPk.entities = [{ id: 'x', name: 'sin_pk', x: 0, y: 0, color: '', fields: [] }];
  assert.match(Core.connectTables(noPk, 'x', 'x', '1:n').error, /existentes|diferentes/);
  assert.match(Core.connectTables(noPk, 'x', 'x', '1:n').error, /diferentes/);
  const targetNoPk = Core.baseState();
  targetNoPk.entities = [
    { id: 'x', name: 'hija', x: 0, y: 0, color: '', fields: [{ id: 'xf', name: 'id', type: 'INT', pk: true, nn: true }] },
    { id: 'y', name: 'padre_sin_pk', x: 0, y: 0, color: '', fields: [{ id: 'yf', name: 'nombre', type: 'TEXT' }] },
  ];
  assert.match(Core.connectTables(targetNoPk, 'x', 'y', '1:n').error, /llave primaria/);
});

test('normaliza estado importado y exporta SVG/JSON seguro', () => {
  const state = Core.normalizeState({
    dialect: 'inventado',
    theme: { bg: 'rojo', fontSize: 99, lineWidth: 9 },
    entities: [
      { id: 't', name: 'tabla <script>', x: -40, y: 'mal', color: '#ABC123', fields: [{ id: 'f', name: '<b>nombre</b>', type: 'TIPO_RARO', pk: true, fk: { tableId: 'x' } }] },
    ],
  });
  assert.equal(state.dialect, 'postgres');
  assert.equal(state.theme.fontSize, 16);
  assert.equal(state.theme.lineWidth, 4);
  assert.equal(state.theme.bg, '#0b1424');
  assert.equal(state.entities[0].color, '#abc123');
  assert.equal(state.entities[0].y, 40);
  assert.equal(state.entities[0].fields[0].type, 'VARCHAR(120)');
  assert.equal(state.entities[0].fields[0].fk, null);
  const json = Core.generateJSON(state);
  assert.equal(JSON.parse(json).app, 'DIAGRAMPRO');
  const svg = Core.generateSVG(Core.sampleState());
  assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  assert.match(svg, /clientes/);
  assert.match(svg, /1:N/);
  assert.match(Core.generateSVG(state), /&lt;script&gt;/);
  assert.doesNotMatch(Core.generateSVG(state), /<script>/);
});

test('connectionPoints devuelve recta entre tablas y bucle para autorreferencias', () => {
  const state = Core.sampleState();
  const pedidos = Core.findEntity(state, 'pedidos');
  const clientes = Core.findEntity(state, 'clientes');
  const line = Core.connectionPoints(pedidos, clientes);
  assert.equal(line.self, false);
  assert.match(line.d, /^M [\d.-]+ [\d.-]+ L [\d.-]+ [\d.-]+$/);
  const loop = Core.connectionPoints(pedidos, pedidos);
  assert.equal(loop.self, true);
  assert.match(loop.d, /^M .* C /);
});
