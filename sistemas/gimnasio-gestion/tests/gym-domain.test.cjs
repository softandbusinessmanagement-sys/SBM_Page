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
  assert.equal(GymDomain.membershipStatus({ ...base, end: '2026-12-30', status: 'Suspendida' }, '2026-12-02'), 'Suspendida');
  assert.equal(GymDomain.canEnter([{ ...base, start: '2026-12-01', end: '2026-12-31', status: 'Suspendida' }], 'CLI-1', '2026-12-02'), false);
  assert.equal(GymDomain.canEnter([{ ...base, start: '2026-12-01', end: '2026-12-31', restrictions: 'Solo mañanas' }], 'CLI-1', '2026-12-02'), false);
});

test('attendance access validates membership, restrictions and duplicates', () => {
  const client = { id: 'CLI-1', status: 'Activo' };
  const membership = {
    id: 'MEM-1',
    clientId: 'CLI-1',
    start: '2026-12-01',
    end: '2026-12-31',
    amount: 80,
    paid: 80,
    status: 'Activa',
    restrictions: '',
  };
  const allowed = GymDomain.attendanceAccess({
    client,
    memberships: [membership],
    attendances: [],
    date: '2026-12-02',
  });
  assert.equal(allowed.allowed, true);
  assert.equal(allowed.membershipId, 'MEM-1');

  assert.equal(GymDomain.attendanceAccess({
    client: { id: 'CLI-1', status: 'Inactivo' },
    memberships: [membership],
    attendances: [],
    date: '2026-12-02',
  }).allowed, false);

  const pending = GymDomain.attendanceAccess({
    client,
    memberships: [{ ...membership, paid: 30 }],
    attendances: [],
    date: '2026-12-02',
  });
  assert.equal(pending.allowed, false);
  assert.match(pending.reason, /Saldo pendiente/);

  const suspended = GymDomain.attendanceAccess({
    client,
    memberships: [{ ...membership, status: 'Suspendida' }],
    attendances: [],
    date: '2026-12-02',
  });
  assert.equal(suspended.allowed, false);
  assert.match(suspended.reason, /suspendida/);

  const restricted = GymDomain.attendanceAccess({
    client,
    memberships: [{ ...membership, restrictions: 'Solo horario diurno' }],
    attendances: [],
    date: '2026-12-02',
  });
  assert.equal(restricted.allowed, false);
  assert.match(restricted.reason, /Restricción/);

  const expired = GymDomain.attendanceAccess({
    client,
    memberships: [{ ...membership, end: '2026-12-01' }],
    attendances: [],
    date: '2026-12-02',
  });
  assert.equal(expired.allowed, false);
  assert.match(expired.reason, /membresía/i);

  const duplicate = GymDomain.attendanceAccess({
    client,
    memberships: [membership],
    attendances: [{ clientId: 'CLI-1', date: '2026-12-02', result: 'Permitido' }],
    date: '2026-12-02',
  });
  assert.equal(duplicate.allowed, false);
  assert.match(duplicate.reason, /duplicado/i);

  const otherDay = GymDomain.attendanceAccess({
    client,
    memberships: [membership],
    attendances: [{ clientId: 'CLI-1', date: '2026-12-01', result: 'Permitido' }],
    date: '2026-12-02',
  });
  assert.equal(otherDay.allowed, true);
});

test('peak hours count allowed entries per hour, highest first', () => {
  const attendances = [
    { time: '19:00', result: 'Permitido' },
    { time: '19:30', result: 'Permitido' },
    { time: '07:00', result: 'Permitido' },
    { time: '08:00', result: 'Denegado' },
    { time: 'hora inválida', result: 'Permitido' },
  ];
  const peaks = GymDomain.peakHours(attendances);
  assert.deepEqual(peaks.map((item) => [item.label, item.count]), [['19:00', 2], ['07:00', 1]]);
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

test('a finalized membership stops granting entry even inside its dates', () => {
  const membership = {
    clientId: 'CLI-1',
    start: '2026-12-01',
    end: '2026-12-31',
    amount: 80,
    paid: 80,
    status: 'Finalizada',
  };
  assert.equal(GymDomain.membershipStatus(membership, '2026-12-02'), 'Finalizada');
  assert.equal(GymDomain.canEnter([membership], 'CLI-1', '2026-12-02'), false);
  assert.equal(GymDomain.membershipRemainingDays(membership, '2026-12-02'), 0);
});

test('membership credit values the unused days of a paid plan', () => {
  const membership = { start: '2026-12-01', end: '2026-12-31', amount: 80, paid: 80, status: 'Activa' };
  assert.equal(GymDomain.membershipCredit(membership, '2026-12-01'), 80);
  assert.equal(GymDomain.membershipCredit(membership, '2026-12-16'), 40);
  assert.equal(GymDomain.membershipCredit(membership, '2027-01-05'), 0);
  assert.equal(GymDomain.membershipCredit({ ...membership, paid: 40 }, '2026-12-16'), 20);
});
