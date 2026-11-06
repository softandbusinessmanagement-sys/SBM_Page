(function (root, factory) {
    const core = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = core;
    } else {
        root.CotizaProCore = core;
    }
}(typeof globalThis === 'object' ? globalThis : this, function () {
    'use strict';

    const MAX_CENTS = 9_000_000_000_000n;

    function parseScaled(value, scaleDigits, label) {
        const text = String(value ?? '').trim().replace(',', '.');
        if (!text || !/^\d+(?:\.\d+)?$/.test(text)) {
            throw new Error(`${label}: ingresa un número válido, sin valores negativos.`);
        }
        const [whole, fraction = ''] = text.split('.');
        if (fraction.length > scaleDigits) {
            throw new Error(`${label}: admite como máximo ${scaleDigits} decimales.`);
        }
        const scale = 10n ** BigInt(scaleDigits);
        const paddedFraction = (fraction + '0'.repeat(scaleDigits)).slice(0, scaleDigits);
        const result = BigInt(whole) * scale + BigInt(paddedFraction || '0');
        if (result > MAX_CENTS * scale) {
            throw new RangeError(`${label}: el valor es demasiado grande.`);
        }
        return result;
    }

    function roundDivide(numerator, denominator) {
        if (denominator <= 0n) {
            throw new RangeError('El divisor debe ser mayor que cero.');
        }
        return (numerator + denominator / 2n) / denominator;
    }

    function allocateProportionally(lines, amountForLine, total, target) {
        let cumulativeAmount = 0n;
        let previousAllocation = 0n;
        return lines.map((line) => {
            cumulativeAmount += amountForLine(line);
            const cumulativeAllocation = total > 0n
                ? roundDivide(cumulativeAmount * target, total)
                : 0n;
            const allocation = cumulativeAllocation - previousAllocation;
            previousAllocation = cumulativeAllocation;
            return allocation;
        });
    }

    function toCents(value, label) {
        return parseScaled(value, 2, label);
    }

    function toQuantityMilli(value, label) {
        const result = parseScaled(value, 3, label);
        if (result <= 0n) {
            throw new RangeError(`${label}: la cantidad debe ser mayor que cero.`);
        }
        return result;
    }

    function toBasisPoints(value, label) {
        const result = parseScaled(value, 2, label);
        if (result > 10_000n) {
            throw new RangeError(`${label}: el porcentaje debe estar entre 0 y 100.`);
        }
        return result;
    }

    function formatMoney(cents, currency = 'PEN', locale = 'es-PE') {
        const amount = Number(cents) / 100;
        if (!Number.isFinite(amount)) {
            throw new RangeError('El importe excede el rango que se puede mostrar.');
        }
        return new Intl.NumberFormat(locale, {
            style: 'currency',
            currency,
            minimumFractionDigits: currency === 'CLP' ? 0 : 2,
            maximumFractionDigits: currency === 'CLP' ? 0 : 2,
        }).format(amount);
    }

    function calculateQuote(quote) {
        const taxEnabled = quote.taxEnabled !== false;
        const taxRateBps = toBasisPoints(quote.taxRate ?? '0', 'Impuesto');
        const generalDiscountBps = toBasisPoints(quote.globalDiscount ?? '0', 'Descuento general');
        const lines = quote.items.map((item, index) => {
            const label = `Ítem ${index + 1}`;
            const description = String(item.description ?? '').trim();
            if (!description || description.length > 160) {
                throw new Error(`${label}: escribe una descripción de hasta 160 caracteres.`);
            }
            const quantityMilli = toQuantityMilli(item.quantity, `${label}, cantidad`);
            const unitPriceCents = toCents(item.unitPrice, `${label}, precio`);
            const discountBps = toBasisPoints(item.discount ?? '0', `${label}, descuento`);
            const enteredAmountCents = roundDivide(quantityMilli * unitPriceCents, 1000n);
            const taxable = taxEnabled && item.taxable !== false;
            const enteredDiscountCents = roundDivide(enteredAmountCents * discountBps, 10_000n);
            const enteredAfterDiscountCents = enteredAmountCents - enteredDiscountCents;
            const includesTax = taxable && quote.pricesIncludeTax && taxRateBps > 0n;
            const netBeforeDiscountCents = includesTax
                ? roundDivide(enteredAmountCents * 10_000n, 10_000n + taxRateBps)
                : enteredAmountCents;
            const netAfterDiscountCents = includesTax
                ? roundDivide(enteredAfterDiscountCents * 10_000n, 10_000n + taxRateBps)
                : enteredAfterDiscountCents;
            const lineDiscountCents = netBeforeDiscountCents - netAfterDiscountCents;
            return {
                description,
                detail: String(item.detail ?? '').trim(),
                unit: String(item.unit ?? 'unidad').trim() || 'unidad',
                quantityMilli,
                unitPriceCents,
                enteredAmountCents,
                enteredDiscountCents,
                enteredAfterDiscountCents,
                netBeforeDiscountCents,
                lineDiscountCents,
                netAfterDiscountCents,
                taxable,
                includesTax,
            };
        });

        const subtotalBeforeDiscountCents = lines.reduce((sum, line) => sum + line.netBeforeDiscountCents, 0n);
        const lineDiscountCents = lines.reduce((sum, line) => sum + line.lineDiscountCents, 0n);
        const subtotalAfterLineDiscountCents = subtotalBeforeDiscountCents - lineDiscountCents;
        const pricesIncludeTax = taxEnabled && quote.pricesIncludeTax && taxRateBps > 0n;
        const discountableSubtotalCents = pricesIncludeTax
            ? lines.reduce((sum, line) => sum + line.enteredAfterDiscountCents, 0n)
            : subtotalAfterLineDiscountCents;
        const enteredGeneralDiscountCents = roundDivide(discountableSubtotalCents * generalDiscountBps, 10_000n);
        let netAfterDiscountCents = 0n;
        let taxableBaseCents = 0n;
        let itemTaxCents = 0n;

        if (pricesIncludeTax) {
            const lineDiscounts = allocateProportionally(
                lines,
                (line) => line.enteredAfterDiscountCents,
                discountableSubtotalCents,
                enteredGeneralDiscountCents,
            );
            lines.forEach((line, index) => {
                const lineDiscount = lineDiscounts[index];
                const grossAfterDiscountCents = line.enteredAfterDiscountCents - lineDiscount;
                const netCents = line.taxable
                    ? roundDivide(grossAfterDiscountCents * 10_000n, 10_000n + taxRateBps)
                    : grossAfterDiscountCents;
                line.displayTotalCents = line.enteredAfterDiscountCents;
                netAfterDiscountCents += netCents;
                if (line.taxable) {
                    taxableBaseCents += netCents;
                    itemTaxCents += grossAfterDiscountCents - netCents;
                }
            });
        } else {
            const lineDiscounts = allocateProportionally(
                lines,
                (line) => line.netAfterDiscountCents,
                subtotalAfterLineDiscountCents,
                enteredGeneralDiscountCents,
            );
            lines.forEach((line, index) => {
                const discount = lineDiscounts[index];
                const netCents = line.netAfterDiscountCents - discount;
                line.displayTotalCents = line.netAfterDiscountCents;
                netAfterDiscountCents += netCents;
                if (line.taxable) {
                    taxableBaseCents += netCents;
                }
            });
            itemTaxCents = taxEnabled ? roundDivide(taxableBaseCents * taxRateBps, 10_000n) : 0n;
        }
        const generalDiscountCents = subtotalAfterLineDiscountCents - netAfterDiscountCents;
        const nonTaxableBaseCents = netAfterDiscountCents - taxableBaseCents;

        const charges = (quote.charges ?? []).map((charge, index) => {
            const description = String(charge.description ?? '').trim();
            const amountCents = toCents(charge.amount ?? '0', `Cargo ${index + 1}`);
            if (!description && amountCents > 0n) {
                throw new Error(`Cargo ${index + 1}: escribe una descripción.`);
            }
            const taxable = taxEnabled && charge.taxable === true;
            return {
                description,
                amountCents,
                taxable,
                taxCents: taxable ? roundDivide(amountCents * taxRateBps, 10_000n) : 0n,
            };
        }).filter((charge) => charge.description && charge.amountCents > 0n);

        const chargesCents = charges.reduce((sum, charge) => sum + charge.amountCents, 0n);
        const chargesTaxCents = charges.reduce((sum, charge) => sum + charge.taxCents, 0n);
        const totalTaxCents = itemTaxCents + chargesTaxCents;
        const totalCents = netAfterDiscountCents + chargesCents + totalTaxCents;
        if (totalCents > MAX_CENTS) {
            throw new RangeError('El total excede el importe máximo permitido.');
        }

        return {
            lines,
            charges,
            subtotalBeforeDiscountCents,
            lineDiscountCents,
            subtotalAfterLineDiscountCents,
            generalDiscountCents,
            netAfterDiscountCents,
            taxableBaseCents,
            nonTaxableBaseCents,
            itemTaxCents,
            chargesCents,
            chargesTaxCents,
            totalTaxCents,
            totalCents,
        };
    }

    function addDays(dateText, daysValue) {
        const days = Number(daysValue);
        if (!Number.isInteger(days) || days < 1 || days > 365) {
            throw new RangeError('La vigencia debe ser de 1 a 365 días.');
        }
        const date = new Date(`${dateText}T12:00:00Z`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText) ||
            !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== dateText) {
            throw new Error('La fecha de emisión no es válida.');
        }
        date.setUTCDate(date.getUTCDate() + days);
        return date.toISOString().slice(0, 10);
    }

    return Object.freeze({
        addDays,
        calculateQuote,
        formatMoney,
        roundDivide,
        toBasisPoints,
        toCents,
        toQuantityMilli,
    });
}));
