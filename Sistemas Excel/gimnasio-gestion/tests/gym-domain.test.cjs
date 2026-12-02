const test = require('node:test');
const assert = require('node:assert/strict');
const GymDomain = require('../gym-domain.js');

test('membership expiry uses the plan duration and handles year boundaries', () => {
  assert.equal(GymDomain.addDays('2026-12-01', 30), '2026-12-31');
  assert.equal(GymDomain.addDays('2026-12-31', 1), '2027-01-01');
});

test('entry requires a fully paid, active membership covering the visit date', () => {
  const membership = {
    clientId: 'CLI-1',
    start: '2026-12-01',
    end: '2026-12-31',
    amount: 80,
    paid: 80,
    status: 'Activa',
  };
  assert.equal(GymDomain.canEnter([membership], 'CLI-1', '2026-12-02'), true);
  assert.equal(GymDomain.canClientEnter({ id: 'CLI-1', status: 'Activo' }, [membership], '2026-12-02'), true);
  assert.equal(GymDomain.canClientEnter({ id: 'CLI-1', status: 'Inactivo' }, [membership], '2026-12-02'), false);
  assert.equal(GymDomain.canEnter([{ ...membership, paid: 30 }], 'CLI-1', '2026-12-02'), false);
  assert.equal(GymDomain.canEnter([membership], 'CLI-2', '2026-12-02'), false);
  assert.equal(GymDomain.canEnter([membership], 'CLI-1', '2027-01-01'), false);
});

test('membership status reports overdue and upcoming renewals', () => {
  const base = { clientId: 'CLI-1', amount: 80, paid: 80, status: 'Activa' };
  assert.equal(GymDomain.membershipStatus({ ...base, end: '2026-12-01' }, '2026-12-02'), 'Vencida');
  assert.equal(GymDomain.membershipStatus({ ...base, end: '2026-12-08' }, '2026-12-02'), 'Por vencer');
  assert.equal(GymDomain.membershipStatus({ ...base, end: '2026-12-30' }, '2026-12-02'), 'Activa');
});

test('inventory stock includes entries, exits, and signed adjustments', () => {
  const product = { id: 'PRO-1', initialStock: 10 };
  const movements = [
    { productId: 'PRO-1', type: 'Entrada', quantity: 5 },
    { productId: 'PRO-1', type: 'Salida', quantity: 3 },
    { productId: 'PRO-1', type: 'Ajuste', quantity: -2 },
    { productId: 'PRO-2', type: 'Entrada', quantity: 100 },
  ];
  assert.equal(GymDomain.stockOnHand(product, movements), 10);
});

test('invalid dates and durations fail explicitly', () => {
  assert.throws(() => GymDomain.addDays('2026-02-30', 30), /fecha o duración/);
  assert.throws(() => GymDomain.addDays('2026-12-01', 0), /fecha o duración/);
});
