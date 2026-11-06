(function (root, factory) {
    const core = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = core;
    } else {
        root.CalculaProCore = core;
    }
}(typeof globalThis === 'object' ? globalThis : this, function () {
    'use strict';

    const MAX_AMOUNT = 1_000_000_000_000;

    function number(value, label, options = {}) {
        const text = String(value ?? '').trim().replace(',', '.');
        if (!text) throw new Error(`${label}: este campo es obligatorio.`);
        const parsed = Number(text);
        if (!Number.isFinite(parsed)) throw new Error(`${label}: ingresa un número válido.`);
        if (options.min !== undefined && parsed < options.min) throw new RangeError(`${label}: debe ser al menos ${options.min}.`);
        if (options.max !== undefined && parsed > options.max) throw new RangeError(`${label}: no puede superar ${options.max}.`);
        if (options.integer && !Number.isInteger(parsed)) throw new Error(`${label}: debe ser un número entero.`);
        if (options.money && parsed > MAX_AMOUNT) throw new RangeError(`${label}: el importe es demasiado grande.`);
        return parsed;
    }

    function cents(value, label, options = {}) {
        return Math.round((number(value, label, { min: options.min ?? 0, max: MAX_AMOUNT, money: true }) + Number.EPSILON) * 100);
    }

    function fromCents(value) {
        return value / 100;
    }

    function percentage(value, label, max = 1000) {
        return number(value, label, { min: 0, max });
    }

    function calculateTaxFromGross(totalValue, rateValue) {
        const totalCents = cents(totalValue, 'Monto total');
        const rate = percentage(rateValue, 'Tasa de impuesto');
        const netCents = Math.round(totalCents / (1 + rate / 100));
        return { total: fromCents(totalCents), net: fromCents(netCents), tax: fromCents(totalCents - netCents), rate };
    }

    function calculateDetraction(amountValue, rateValue) {
        const amountCents = cents(amountValue, 'Monto de operación');
        const rate = percentage(rateValue, 'Tasa de detracción', 100);
        const withholdingCents = Math.round(amountCents * (rate / 100));
        return { amount: fromCents(amountCents), rate, detraction: fromCents(withholdingCents), balance: fromCents(amountCents - withholdingCents) };
    }

    function calculateProfitability(investmentValue, finalValue) {
        const investmentCents = cents(investmentValue, 'Inversión inicial', { min: 0.01 });
        const finalCents = cents(finalValue, 'Valor final');
        const gainCents = finalCents - investmentCents;
        return {
            investment: fromCents(investmentCents),
            finalValue: fromCents(finalCents),
            gain: fromCents(gainCents),
            returnPercent: gainCents / investmentCents * 100,
        };
    }

    function calculateCommission(salesValue, rateValue) {
        const salesCents = cents(salesValue, 'Ventas');
        const rate = percentage(rateValue, 'Comisión');
        return { sales: fromCents(salesCents), rate, commission: fromCents(Math.round(salesCents * (rate / 100))) };
    }

    function calculateFutureValue(principalValue, annualRateValue, monthsValue) {
        const principalCents = cents(principalValue, 'Capital inicial');
        const annualRate = percentage(annualRateValue, 'Tasa anual');
        const months = number(monthsValue, 'Plazo', { min: 0, max: 6000, integer: true });
        const factor = Math.pow(1 + annualRate / 1200, months);
        const futureCents = Math.round(principalCents * factor);
        if (!Number.isSafeInteger(futureCents)) throw new RangeError('El resultado excede el rango calculable.');
        return { principal: fromCents(principalCents), annualRate, months, interest: fromCents(futureCents - principalCents), futureValue: fromCents(futureCents) };
    }

    function calculateCts(monthlySalaryValue, monthsValue) {
        const salaryCents = cents(monthlySalaryValue, 'Sueldo mensual');
        const months = number(monthsValue, 'Meses computables', { min: 0, max: 12, integer: true });
        const estimatedCents = Math.round(salaryCents * months / 12);
        return { monthlySalary: fromCents(salaryCents), months, estimate: fromCents(estimatedCents) };
    }

    function calculateAmortization(principalValue, annualRateValue, monthsValue) {
        let balanceCents = cents(principalValue, 'Monto del préstamo', { min: 0.01 });
        const initialCents = balanceCents;
        const annualRate = percentage(annualRateValue, 'Tasa anual');
        const months = number(monthsValue, 'Plazo', { min: 1, max: 600, integer: true });
        const monthlyRate = annualRate / 1200;
        const rawPayment = monthlyRate === 0
            ? initialCents / months
            : initialCents * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months));
        if (!Number.isFinite(rawPayment)) throw new RangeError('No se pudo calcular la cuota con esos valores.');
        const regularPaymentCents = Math.round(rawPayment);
        const schedule = [];
        let totalInterestCents = 0;
        let totalPaidCents = 0;

        for (let month = 1; month <= months; month += 1) {
            const interestCents = Math.round(balanceCents * monthlyRate);
            const principalCents = month === months
                ? balanceCents
                : Math.min(balanceCents, Math.max(0, regularPaymentCents - interestCents));
            const paymentCents = principalCents + interestCents;
            balanceCents = Math.max(0, balanceCents - principalCents);
            totalInterestCents += interestCents;
            totalPaidCents += paymentCents;
            if (!Number.isSafeInteger(totalInterestCents) || !Number.isSafeInteger(totalPaidCents)) {
                throw new RangeError('El total excede el rango monetario que se puede representar con precisión.');
            }
            schedule.push({
                month,
                payment: fromCents(paymentCents),
                interest: fromCents(interestCents),
                principal: fromCents(principalCents),
                balance: fromCents(balanceCents),
            });
        }

        return {
            principal: fromCents(initialCents),
            annualRate,
            months,
            monthlyPayment: fromCents(regularPaymentCents),
            totalInterest: fromCents(totalInterestCents),
            totalPaid: fromCents(totalPaidCents),
            schedule,
        };
    }

    function calculateStatistics(values) {
        if (!Array.isArray(values) || values.length < 1 || values.length > 10_000) {
            throw new RangeError('Ingresa entre 1 y 10 000 valores.');
        }
        const parsed = values.map((value, index) => {
            const result = number(value, `Valor ${index + 1}`);
            if (Math.abs(result) > MAX_AMOUNT) throw new RangeError(`Valor ${index + 1}: no puede superar ${MAX_AMOUNT} en valor absoluto.`);
            return result;
        });
        const sorted = [...parsed].sort((a, b) => a - b);
        const mean = parsed.reduce((sum, value) => sum + value, 0) / parsed.length;
        const middle = Math.floor(sorted.length / 2);
        const median = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
        const frequency = new Map();
        parsed.forEach((value) => frequency.set(value, (frequency.get(value) || 0) + 1));
        const highestFrequency = Math.max(...frequency.values());
        const modes = highestFrequency === 1
            ? []
            : [...frequency.entries()].filter(([, count]) => count === highestFrequency).map(([value]) => value).sort((a, b) => a - b);
        const variance = parsed.reduce((sum, value) => sum + (value - mean) ** 2, 0) / parsed.length;
        return {
            count: parsed.length,
            mean,
            median,
            modes,
            min: sorted[0],
            max: sorted[sorted.length - 1],
            range: sorted[sorted.length - 1] - sorted[0],
            variance,
            standardDeviation: Math.sqrt(variance),
        };
    }

    return Object.freeze({
        calculateAmortization,
        calculateCommission,
        calculateCts,
        calculateDetraction,
        calculateFutureValue,
        calculateProfitability,
        calculateStatistics,
        calculateTaxFromGross,
    });
}));
