(function (root, factory) {
    const core = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = core;
    } else {
        root.PDFMasterCore = core;
    }
}(typeof globalThis === 'object' ? globalThis : this, function () {
    'use strict';

    function parsePageRanges(value, pageCount, options = {}) {
        if (!Number.isInteger(pageCount) || pageCount < 1) {
            throw new RangeError('El documento no contiene páginas.');
        }

        const input = String(value ?? '').trim();
        if (!input) {
            throw new Error('Indica las páginas que quieres procesar.');
        }

        const pages = [];
        const seenPages = new Set();
        for (const rawPart of input.split(',')) {
            const part = rawPart.trim();
            if (!part) {
                throw new Error('Revisa el rango de páginas. Ejemplo: 1-3,5.');
            }

            const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
            if (!match) {
                throw new Error('Usa números separados por comas o rangos como 1-3,5.');
            }

            const start = Number(match[1]);
            const end = match[2] ? Number(match[2]) : start;
            if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
                start < 1 || end < 1 || start > pageCount || end > pageCount) {
                throw new RangeError(`Las páginas deben estar entre 1 y ${pageCount}.`);
            }
            if (start > end) {
                throw new Error('El inicio de un rango debe ser menor o igual que su final.');
            }

            for (let page = start; page <= end; page += 1) {
                if (!options.allowDuplicates && seenPages.has(page)) {
                    throw new Error(`La página ${page} aparece más de una vez.`);
                }
                pages.push(page);
                seenPages.add(page);
            }
        }

        return pages;
    }

    function splitPageGroups(value, pageCount) {
        const groups = String(value ?? '').split(';').map((group) => group.trim());
        if (!groups.length || groups.some((group) => !group)) {
            throw new Error('Separa cada grupo de páginas con punto y coma. Ejemplo: 1-3;4-6.');
        }
        if (groups.length > 100) {
            throw new RangeError('Puedes crear hasta 100 documentos en una operación.');
        }
        return groups.map((group) => parsePageRanges(group, pageCount));
    }

    function safeFileStem(value) {
        const stem = String(value ?? 'documento')
            .replace(/\.pdf$/i, '')
            .normalize('NFKC')
            .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '-')
            .replace(/\s+/g, ' ')
            .replace(/^[-.]+|[-.]+$/g, '')
            .trim()
            .slice(0, 100);
        return stem || 'documento';
    }

    function formatBytes(value) {
        const bytes = Number(value);
        if (!Number.isFinite(bytes) || bytes < 0) {
            return '0 B';
        }
        if (bytes < 1024) {
            return `${bytes} B`;
        }
        const units = ['KB', 'MB', 'GB'];
        let size = bytes / 1024;
        let unit = 0;
        while (size >= 1024 && unit < units.length - 1) {
            size /= 1024;
            unit += 1;
        }
        return `${size.toFixed(size < 10 ? 1 : 0)} ${units[unit]}`;
    }

    return Object.freeze({ parsePageRanges, splitPageGroups, safeFileStem, formatBytes });
}));
