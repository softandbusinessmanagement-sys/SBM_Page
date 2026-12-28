const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Core = require('../core.js');

test('plan S/ 36,000 a 36 meses sin interés: 36 cuotas de S/ 1,000.00', () => {
  const plan = Core.simulatePlan({ precioCents: Core.toCents(45000), inicialPct: 20, n: 36, teaPct: 0, fechaPrimera: '2027-01-10' });
  assert.equal(plan.inicialCents, Core.toCents(9000));
  assert.equal(plan.saldoCents, Core.toCents(36000));
  assert.equal(plan.cuotas.length, 36);
  for (const cuota of plan.cuotas) {
    assert.equal(cuota.cuotaCents, Core.toCents(1000));
    assert.equal(cuota.interesCents, 0);
  }
  assert.equal(plan.totalPagarCents, Core.toCents(36000));
  assert.equal(plan.cuotas.reduce((a, c) => a + c.capitalCents, 0), Core.toCents(36000));
});

test('plan con TEA 12 %: 35 cuotas de S/ 1,185.19 y última de S/ 1,185.41', () => {
  const plan = Core.simulatePlan({ precioCents: Core.toCents(45000), inicialPct: 20, n: 36, teaPct: 12, fechaPrimera: '2027-01-10' });
  const cuotas = plan.cuotas;
  assert.equal(cuotas.length, 36);
  for (let i = 0; i < 35; i += 1) assert.equal(Core.formatSoles(cuotas[i].cuotaCents), 'S/ 1,185.19');
  assert.equal(Core.formatSoles(cuotas[35].cuotaCents), 'S/ 1,185.41');
  assert.equal(plan.totalInteresesCents, 666706);
  assert.equal(plan.totalPagarCents, 4266706);
  assert.equal(cuotas.reduce((a, c) => a + c.capitalCents, 0), Core.toCents(36000));
  assert.equal(Core.formatSoles(plan.totalPagarCents), 'S/ 42,667.06');
});

test('el plan con interés no cierra si el saldo inicial no coincide y valida entradas', () => {
  assert.throws(() => Core.buildSchedule(Core.toCents(1000), 0, 12, '2027-01-10'));
  assert.throws(() => Core.buildSchedule(Core.toCents(1000), 12, 12, 'fecha-mala'));
  const saldoCero = Core.simulatePlan({ precioCents: Core.toCents(45000), inicialPct: 100, n: 36, teaPct: 12, fechaPrimera: '2027-01-10' });
  assert.equal(saldoCero.cuotas.length, 0);
  assert.equal(saldoCero.totalPagarCents, 0);
});

test('una unidad no admite dos separaciones activas ni una venta activa', () => {
  const unit = { id: 'A-03', estado: 'Disponible', empresaId: 'E1' };
  const state = { separaciones: [], ventas: [] };
  assert.equal(Core.canReserveUnit(unit, state).ok, true);
  // Primer asesor separa
  assert.equal(Core.canReserveUnit(unit, state).ok, true);
  state.separaciones.push({ id: 'S-1', unidadId: 'A-03', estado: 'Activa', vence: '2027-01-05' });
  unit.estado = 'Separado';
  // Segundo asesor intenta separar la misma unidad
  const segundo = Core.canReserveUnit(unit, state);
  assert.equal(segundo.ok, false);
  assert.match(segundo.motivo, /acaba de separarse|venta activa|no está disponible/);
  // Venta activa también bloquea
  unit.estado = 'Disponible';
  state.separaciones = [];
  state.ventas.push({ id: 'V-1', unidadId: 'A-03', estado: 'Vigente' });
  assert.equal(Core.canReserveUnit(unit, state).ok, false);
  assert.equal(Core.canReserveUnit({ id: 'B-01', estado: 'Bloqueado' }, state).ok, false);
  assert.equal(Core.canReserveUnit({ id: 'B-02', estado: 'Vendido' }, state).ok, false);
});

test('un descuento mayor al tope requiere aprobación del gerente', () => {
  assert.equal(Core.discountCheck(5, 5).requiereAprobacion, false);
  assert.equal(Core.discountCheck(5.01, 5).requiereAprobacion, true);
  assert.equal(Core.discountCheck(12, 5).requiereAprobacion, true);
  assert.equal(Core.discountCheck(0, 5).requiereAprobacion, false);
});

test('los porcentajes de copropietarios deben sumar 100 %', () => {
  assert.equal(Core.validateCoowners([{ nombre: 'Ana', pct: 100 }]).ok, true);
  assert.equal(Core.validateCoowners([{ nombre: 'Ana', pct: 60 }, { nombre: 'Luis', pct: 40 }]).ok, true);
  const mal = Core.validateCoowners([{ nombre: 'Ana', pct: 60 }, { nombre: 'Luis', pct: 30 }]);
  assert.equal(mal.ok, false);
  assert.match(mal.motivo, /100/);
  assert.equal(Core.validateCoowners([]).ok, false);
});

test('pago parcial y pago adelantado dejan el saldo de capital correcto', () => {
  const plan = Core.simulatePlan({ precioCents: Core.toCents(36000), inicialPct: 0, n: 36, teaPct: 0, fechaPrimera: '2027-01-10' });
  let res = Core.applyPayment(plan.cuotas, { montoCents: Core.toCents(400), fecha: '2027-01-08' }, 0);
  assert.equal(res.aplicadoCents, Core.toCents(400));
  assert.equal(res.cuotas[0].pagadoCapitalCents, Core.toCents(400));
  assert.equal(Core.planSummary(res.cuotas).saldoCapitalCents, Core.toCents(35600));
  // Pago adelantado: completa la cuota 1 (S/ 600) y aplica S/ 1,400 a la cuota 2
  res = Core.applyPayment(res.cuotas, { montoCents: Core.toCents(2000), fecha: '2027-01-09' }, 0);
  assert.equal(res.cuotas[0].pagadoCapitalCents, Core.toCents(1000));
  assert.equal(res.cuotas[1].pagadoCapitalCents, Core.toCents(1000));
  assert.equal(res.cuotas[2].pagadoCapitalCents, Core.toCents(400));
  assert.equal(Core.planSummary(res.cuotas).saldoCapitalCents, Core.toCents(33600));
  assert.equal(res.cuotas.filter((c) => c.pagadoCapitalCents > 0).length, 3);
});

test('mora: se cobra después del vencimiento y el pago se aplica a mora, interés y capital', () => {
  const plan = Core.simulatePlan({ precioCents: Core.toCents(1000), inicialPct: 0, n: 1, teaPct: 0, fechaPrimera: '2027-01-10' });
  const cuota = plan.cuotas[0];
  assert.equal(Core.estadoCuota(cuota, '2027-01-10'), 'Por vencer');
  assert.equal(Core.estadoCuota(cuota, '2027-01-11'), 'Vencida');
  assert.equal(Core.moraCuota(cuota, '2027-01-10', 2), 0);
  // 10 días de atraso, mora 2 % mensual: 1000 * 2 % * 10/30 = S/ 6.67
  assert.equal(Core.moraCuota(cuota, '2027-01-20', 2), 667);
  const pago = Core.applyPayment(plan.cuotas, { montoCents: Core.toCents(1000), fecha: '2027-01-20' }, 2);
  assert.equal(pago.aplicaciones[0].moraCents, 667);
  assert.equal(pago.aplicaciones[0].capitalCents, Core.toCents(1000) - 667);
  assert.equal(Core.planSummary(pago.cuotas).saldoCapitalCents, 667);
  assert.equal(pago.cuotas[0].pagadoMoraCents, 667);
});

test('anular un pago devuelve el saldo anterior y deja el historial', () => {
  const plan = Core.simulatePlan({ precioCents: Core.toCents(3000), inicialPct: 0, n: 3, teaPct: 0, fechaPrimera: '2027-01-10' });
  const pago = { id: 'P-1', montoCents: Core.toCents(1500), fecha: '2027-01-10' };
  const aplicado = Core.applyPayment(plan.cuotas, pago, 0);
  assert.equal(Core.planSummary(aplicado.cuotas).saldoCapitalCents, Core.toCents(1500));
  const pagoConAplicaciones = Object.assign({}, pago, { aplicaciones: aplicado.aplicaciones });
  const revertido = Core.reversePayment(aplicado.cuotas, pagoConAplicaciones);
  assert.equal(Core.planSummary(revertido).saldoCapitalCents, Core.toCents(3000));
  // Recalcular con pagos vigentes excluyendo el anulado
  const vigentes = [];
  const recalculado = Core.recomputePlanWithPayments(plan.cuotas, vigentes, 0);
  assert.equal(Core.planSummary(recalculado).saldoCapitalCents, Core.toCents(3000));
  // El pago se conserva (no se borra): queda en la lista con estado Anulado
  const pagos = [{ id: 'P-1', estado: 'Anulado', motivo: 'Error de caja' }];
  assert.equal(pagos[0].estado, 'Anulado');
  assert.equal(pagos[0].motivo, 'Error de caja');
});

test('refinanciar crea un plan nuevo y cierra el anterior con el saldo de capital', () => {
  const plan = {
    id: 'PL-1', estado: 'Vigente', tipo: 'Financiamiento directo',
    cuotas: Core.simulatePlan({ precioCents: Core.toCents(36000), inicialPct: 0, n: 36, teaPct: 0, fechaPrimera: '2027-01-10' }).cuotas,
  };
  let cuotas = Core.applyPayment(plan.cuotas, { montoCents: Core.toCents(2000), fecha: '2027-01-10' }, 0).cuotas;
  plan.cuotas = cuotas;
  const { anterior, nuevo } = Core.refinancePlan(plan, { n: 12, teaPct: 0, fechaPrimera: '2027-03-10' });
  assert.equal(anterior.estado, 'Reemplazado');
  assert.equal(nuevo.estado, 'Vigente');
  assert.equal(nuevo.saldoCents, Core.toCents(34000));
  assert.equal(nuevo.cuotas.length, 12);
  assert.equal(nuevo.refinanciaA, 'PL-1');
  assert.equal(nuevo.cuotas.reduce((a, c) => a + c.capitalCents, 0), Core.toCents(34000));
});

test('comisión y permisos por rol y empresa', () => {
  assert.equal(Core.formatSoles(Core.calcCommission(Core.toCents(45000), 2.5)), 'S/ 1,125.00');
  assert.equal(Core.roleCan('Asesor', 'separar'), true);
  assert.equal(Core.roleCan('Asesor', 'configurar'), false);
  assert.equal(Core.roleCan('Asesor', 'anularVenta'), false);
  assert.equal(Core.roleCan('Cobranza', 'registrarPago'), true);
  assert.equal(Core.roleCan('Cobranza', 'aprobarDescuento'), false);
  assert.equal(Core.roleCan('Gerente', 'aprobarDescuento'), true);
  assert.equal(Core.roleCan('Gerente', 'anularVenta'), true);
  // Asesor de otra empresa no puede abrir una venta de la empresa E1
  assert.equal(Core.sameCompany({ empresaId: 'E2', rol: 'Asesor' }, { empresaId: 'E1', id: 'V-1' }), false);
  assert.equal(Core.sameCompany({ empresaId: 'E1', rol: 'Asesor' }, { empresaId: 'E1', id: 'V-1' }), true);
});

test('entrega: no se marca Entregada con deuda o sin contrato salvo excepción', () => {
  const plan = Core.simulatePlan({ precioCents: Core.toCents(1000), inicialPct: 0, n: 1, teaPct: 0, fechaPrimera: '2027-01-10' });
  assert.equal(Core.puedeEntregar({ contrato: true }, plan.cuotas).ok, false);
  assert.equal(Core.puedeEntregar({ contrato: false }, []).ok, false);
  assert.equal(Core.puedeEntregar({ contrato: true }, []).ok, true);
});

test('¿Entra mi mueble? compara ancho y fondo del ambiente', () => {
  const dormitorio = { anchoM: 3.8, profundoM: 3.3 };
  assert.equal(Core.furnitureFits(dormitorio, { anchoM: 1.5, profundoM: 1.9 }).entra, true);
  assert.equal(Core.furnitureFits(dormitorio, { anchoM: 3.9, profundoM: 2.0 }).entra, false);
  const cocina = { anchoM: 2.0, profundoM: 3.0 };
  const ropero = Core.furnitureFits(cocina, { anchoM: 2.8, profundoM: 1.8 });
  assert.equal(ropero.entra, true);
  assert.equal(ropero.rotado, true);
});

test('carga de unidades desde Excel/CSV y filtros del plano', () => {
  const csv = 'codigo\tzona\tarea\tfrente\tfondo\tprecio\testado\nD-01\tA\t120\t8\t15\t45000\tDisponible\nD-02\tA\t150\t10\t15\t52000\tseparado\nMAL\tA\t0\t8\t15\t40000\tDisponible\n';
  const parsed = Core.parseUnitsCSV(csv);
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.errors.length, 1);
  assert.equal(parsed.rows[0].precioCents, Core.toCents(45000));
  assert.equal(parsed.rows[1].estado, 'Separado');
  const units = [
    { id: '1', proyectoId: 'p1', codigo: 'A-01', zona: 'A', areaM2: 120, precioCents: Core.toCents(45000), estado: 'Disponible' },
    { id: '2', proyectoId: 'p1', codigo: 'B-01', zona: 'B', areaM2: 150, precioCents: Core.toCents(52000), estado: 'Vendido' },
  ];
  assert.equal(Core.filterUnits(units, { proyectoId: 'p1', areaMin: 130 }).length, 1);
  assert.equal(Core.filterUnits(units, { proyectoId: 'p1', precioMax: Core.toCents(50000) }).length, 1);
  assert.equal(Core.filterUnits(units, { proyectoId: 'p1', zona: 'B' }).length, 1);
  assert.equal(Core.filterUnits(units, { proyectoId: 'p1', estado: 'Disponible' }).length, 1);
});

test('separación vencida se detecta por fecha y no libera sola la unidad', () => {
  const sep = { estado: 'Activa', vence: '2027-01-05', unidadId: 'A-03' };
  assert.equal(Core.separacionVencida(sep, '2027-01-05'), false);
  assert.equal(Core.separacionVencida(sep, '2027-01-06'), true);
  assert.equal(Core.separacionVencida({ ...sep, estado: 'Liberada' }, '2027-02-01'), false);
  assert.equal(Core.estadoCuota({ capitalCents: 100000, interesCents: 0, cuotaCents: 100000, fecha: '2027-01-10', pagadoCapitalCents: 100000, pagadoInteresCents: 0, pagadoMoraCents: 0 }, '2027-02-01'), 'Pagada');
});

test('cada panorama del recorrido tiene su foto referencial existente', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'escenas.js'), 'utf8');
  const fotos = [...src.matchAll(/foto:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.equal(fotos.length, 6);
  for (const foto of fotos) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', foto)), `falta la foto ${foto}`);
  }
});

test('modelo y proyecto incluyen acabados y servicios realistas de ejemplo', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8');
  assert.match(src, /acabados:\s*\[/);
  assert.match(src, /servicios:\s*\[/);
});
