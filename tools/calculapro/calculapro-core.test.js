const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
    calculateAmortization,
    calculateCommission,
    calculateCts,
    calculateDetraction,
    calculateFutureValue,
    calculateProfitability,
    calculateStatistics,
    calculateTaxFromGross,
} = require('./calculapro-core.js');

test('separates a configurable tax from a total that already includes it', () => {
    assert.deepEqual(calculateTaxFromGross('118', '18'), { total: 118, net: 100, tax: 18, rate: 18 });
    assert.deepEqual(calculateTaxFromGross('120', '20'), { total: 120, net: 100, tax: 20, rate: 20 });
    assert.equal(calculateTaxFromGross('0.01', '100').net, 0.01);
});

test('calculates withholding, commission, and investment return with cent rounding', () => {
    assert.deepEqual(calculateDetraction('1000', '10'), { amount: 1000, rate: 10, detraction: 100, balance: 900 });
    assert.equal(calculateCommission('2500', '4.5').commission, 112.5);
    assert.deepEqual(calculateProfitability('100', '80'), { investment: 100, finalValue: 80, gain: -20, returnPercent: -20 });
});

test('projects monthly compound interest from an annual nominal rate', () => {
    const result = calculateFutureValue('1000', '12', '12');
    assert.equal(result.principal, 1000);
    assert.equal(result.futureValue, 1126.83);
    assert.equal(result.interest, 126.83);
});

test('estimates simplified CTS without silently capping an invalid period', () => {
    assert.deepEqual(calculateCts('2400', '6'), { monthlySalary: 2400, months: 6, estimate: 1200 });
    assert.throws(() => calculateCts('2400', '13'), /no puede superar 12/);
});

test('builds a complete rounded amortization schedule, including a zero-rate loan', () => {
    const zeroRate = calculateAmortization('1000', '0', '4');
    assert.equal(zeroRate.schedule.length, 4);
    assert.equal(zeroRate.totalPaid, 1000);
    assert.equal(zeroRate.totalInterest, 0);
    assert.equal(zeroRate.schedule.at(-1).balance, 0);

    const interestLoan = calculateAmortization('1000', '12', '12');
    assert.equal(interestLoan.schedule.length, 12);
    assert.equal(interestLoan.schedule.at(-1).balance, 0);
    assert.ok(Math.abs(interestLoan.schedule.reduce((sum, row) => sum + row.principal, 0) - 1000) < 0.001);
    assert.ok(Math.abs(interestLoan.totalPaid - interestLoan.totalInterest - 1000) < 0.001);
});

test('calculates descriptive statistics and reports no mode for unique values', () => {
    const result = calculateStatistics(['2', '2', '4']);
    assert.equal(result.count, 3);
    assert.equal(result.mean, 8 / 3);
    assert.equal(result.median, 2);
    assert.deepEqual(result.modes, [2]);
    assert.equal(result.variance, 8 / 9);
    assert.deepEqual(calculateStatistics([1, 2, 3]).modes, []);
});

test('rejects empty, negative, out-of-range, fractional-period, and malformed inputs', () => {
    assert.throws(() => calculateTaxFromGross('', '18'), /obligatorio/);
    assert.throws(() => calculateDetraction('100', '100.01'), /no puede superar 100/);
    assert.throws(() => calculateProfitability('0', '10'), /al menos 0.01/);
    assert.throws(() => calculateFutureValue('100', '-1', '12'), /al menos 0/);
    assert.throws(() => calculateAmortization('100', '5', '1.5'), /número entero/);
    assert.throws(() => calculateStatistics(['1', 'no-numérico']), /número válido/);
    assert.throws(() => calculateStatistics([]), /entre 1 y 10 000/);
    assert.throws(() => calculateStatistics(Array(10_001).fill(1)), /entre 1 y 10 000/);
});
