const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
    addDays,
    calculateQuote,
    formatMoney,
    toBasisPoints,
    toCents,
    toQuantityMilli,
} = require('./cotizapro-core.js');

function quote(overrides = {}) {
    return {
        taxEnabled: true,
        taxRate: '18',
        globalDiscount: '0',
        pricesIncludeTax: false,
        items: [{ description: 'Servicio', quantity: '1', unitPrice: '100', discount: '0', taxable: true }],
        charges: [],
        ...overrides,
    };
}

test('calculates tax-exclusive prices, line discounts, general discounts, and taxable charges', () => {
    const result = calculateQuote(quote({
        globalDiscount: '10',
        items: [
            { description: 'Servicio A', quantity: '1', unitPrice: '100', discount: '10', taxable: true },
            { description: 'Servicio B', quantity: '1', unitPrice: '50', discount: '0', taxable: false },
        ],
        charges: [{ description: 'Envío', amount: '10', taxable: true }],
    }));
    assert.equal(result.subtotalBeforeDiscountCents, 15000n);
    assert.equal(result.lineDiscountCents, 1000n);
    assert.equal(result.generalDiscountCents, 1400n);
    assert.equal(result.taxableBaseCents, 8100n);
    assert.equal(result.nonTaxableBaseCents, 4500n);
    assert.equal(result.itemTaxCents, 1458n);
    assert.equal(result.chargesTaxCents, 180n);
    assert.equal(result.totalCents, 15238n);
});

test('extracts included tax after both line and general discounts', () => {
    const result = calculateQuote(quote({
        pricesIncludeTax: true,
        globalDiscount: '10',
        items: [{ description: 'Producto', quantity: '1', unitPrice: '118', discount: '10', taxable: true }],
    }));
    assert.equal(result.subtotalBeforeDiscountCents, 10000n);
    assert.equal(result.lineDiscountCents, 1000n);
    assert.equal(result.generalDiscountCents, 900n);
    assert.equal(result.taxableBaseCents, 8100n);
    assert.equal(result.itemTaxCents, 1458n);
    assert.equal(result.totalCents, 9558n);
    assert.equal(result.lines[0].displayTotalCents, 10620n);
});

test('does not apply configured tax to exempt items or non-taxable charges', () => {
    const result = calculateQuote(quote({
        items: [{ description: 'Exento', quantity: '2', unitPrice: '25', discount: '0', taxable: false }],
        charges: [{ description: 'Transporte', amount: '5', taxable: false }],
    }));
    assert.equal(result.taxableBaseCents, 0n);
    assert.equal(result.nonTaxableBaseCents, 5000n);
    assert.equal(result.totalTaxCents, 0n);
    assert.equal(result.totalCents, 5500n);
});

test('rounds quantity multiplication to cents and supports zero-tax calculations', () => {
    const result = calculateQuote(quote({
        taxRate: '0',
        items: [{ description: 'Material', quantity: '1.333', unitPrice: '0.10', discount: '0', taxable: true }],
    }));
    assert.equal(result.subtotalBeforeDiscountCents, 13n);
    assert.equal(result.totalCents, 13n);
});

test('allocates rounded global discounts without negative per-line allocations', () => {
    const result = calculateQuote(quote({
        taxRate: '0',
        globalDiscount: '60',
        items: Array.from({ length: 5 }, (_, index) => ({
            description: `Ítem ${index + 1}`,
            quantity: '1',
            unitPrice: '0.01',
            discount: '0',
            taxable: true,
        })),
    }));
    assert.equal(result.generalDiscountCents, 3n);
    assert.equal(result.totalCents, 2n);
});

test('rejects invalid monetary, quantity, and percentage input', () => {
    assert.throws(() => toCents('-1', 'Precio'), /sin valores negativos/);
    assert.throws(() => toCents('1.001', 'Precio'), /máximo 2 decimales/);
    assert.throws(() => toQuantityMilli('0', 'Cantidad'), /mayor que cero/);
    assert.throws(() => toBasisPoints('100.01', 'Descuento'), /entre 0 y 100/);
    assert.throws(() => calculateQuote(quote({ items: [{ description: '', quantity: '1', unitPrice: '1' }] })), /descripción/);
});

test('calculates validity dates and formats currencies', () => {
    assert.equal(addDays('2024-02-28', 2), '2024-03-01');
    assert.throws(() => addDays('2024-01-01', 0), /1 a 365 días/);
    assert.throws(() => addDays('2024-02-31', 1), /fecha de emisión no es válida/);
    assert.equal(formatMoney(12345n, 'USD').includes('123.45'), true);
    assert.equal(formatMoney(12345n, 'CLP').includes('123'), true);
});
