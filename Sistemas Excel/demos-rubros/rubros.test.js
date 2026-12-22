const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

/* rubros.js es un script de navegador: se carga en un contexto aislado con
   un `window` mínimo y se valida el catálogo completo de las demos. */
function cargarCatalogo() {
    const contexto = { window: {}, console };
    vm.createContext(contexto);
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'rubros.js'), 'utf8'), contexto, { filename: 'rubros.js' });
    return JSON.parse(JSON.stringify(contexto.window.SBM_DEMOS));
}

const { CATEGORIAS, PLANTILLAS, RUBROS } = cargarCatalogo();

test('el catálogo tiene los 23 rubros con identificadores únicos', () => {
    assert.equal(RUBROS.length, 23);
    assert.equal(new Set(RUBROS.map((rubro) => rubro.id)).size, 23);
});

test('cada rubro tiene categoría, plantilla y datos de contacto completos', () => {
    const categoriaIds = new Set(CATEGORIAS.map((cat) => cat.id));
    for (const rubro of RUBROS) {
        assert.ok(categoriaIds.has(rubro.categoria), `${rubro.id}: categoría inexistente`);
        assert.ok(PLANTILLAS[rubro.plantilla], `${rubro.id}: plantilla inexistente`);
        for (const campo of ['nombre', 'rubro', 'lema', 'desc', 'direccion', 'horario', 'telefono', 'icono', 'color', 'color2']) {
            assert.ok(String(rubro[campo] || '').trim(), `${rubro.id}: falta ${campo}`);
        }
        assert.match(rubro.color, /^#[0-9a-f]{6}$/i, `${rubro.id}: color inválido`);
        assert.equal(rubro.productos.length, 4, `${rubro.id}: se esperan 4 productos`);
        assert.ok(rubro.servicios.length >= 3, `${rubro.id}: se esperan al menos 3 servicios`);
        assert.ok(rubro.movimiento > 0, `${rubro.id}: movimiento inválido`);
        for (const [nombre, monto] of rubro.productos) {
            assert.ok(nombre.trim(), `${rubro.id}: producto sin nombre`);
            assert.match(monto, /^S\/ [\d,.]+$/, `${rubro.id}: monto inválido (${monto})`);
        }
    }
});

test('cada plantilla define módulos, columnas, campos y estados coherentes', () => {
    for (const [id, plantilla] of Object.entries(PLANTILLAS)) {
        assert.ok(plantilla.modulos.length >= 4, `${id}: módulos insuficientes`);
        assert.equal(plantilla.kpi.length, 4, `${id}: se esperan 4 KPI`);
        assert.equal(plantilla.columnas.length, 4, `${id}: se esperan 4 columnas`);
        assert.equal(plantilla.campos.length, 3, `${id}: se esperan 3 campos de formulario`);
        assert.ok(plantilla.estados.length >= 2, `${id}: estados insuficientes`);
        assert.ok(plantilla.gastos.length >= 2, `${id}: gastos insuficientes`);
    }
});
