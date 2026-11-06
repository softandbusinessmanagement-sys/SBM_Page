const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
    formatBytes,
    parsePageRanges,
    safeFileStem,
    splitPageGroups,
} = require('./pdfmaster-core.js');

test('parses page numbers and ascending ranges in the requested order', () => {
    assert.deepEqual(parsePageRanges('5, 1-3, 7', 8), [5, 1, 2, 3, 7]);
});

test('rejects duplicate pages in an extraction range', () => {
    assert.throws(() => parsePageRanges('1-3,3', 8), /aparece más de una vez/);
});

test('rejects invalid syntax, reversed ranges, and pages outside the document', () => {
    assert.throws(() => parsePageRanges('1,,2', 8), /Revisa el rango/);
    assert.throws(() => parsePageRanges('4-2', 8), /menor o igual/);
    assert.throws(() => parsePageRanges('1-9', 8), /entre 1 y 8/);
});

test('splits multiple output groups without changing page order', () => {
    assert.deepEqual(splitPageGroups('1-2,4; 5-6', 8), [[1, 2, 4], [5, 6]]);
});

test('rejects missing groups and duplicate output groups', () => {
    assert.throws(() => splitPageGroups('1-2;;4', 8), /punto y coma/);
    assert.throws(() => splitPageGroups('1-2,2;4', 8), /aparece más de una vez/);
    assert.throws(() => splitPageGroups(Array(101).fill('1').join(';'), 8), /hasta 100 documentos/);
});

test('creates safe file stems and formats file sizes', () => {
    assert.equal(safeFileStem('../reporte:<final>.PDF'), 'reporte--final');
    assert.equal(safeFileStem('   '), 'documento');
    assert.equal(formatBytes(1024), '1.0 KB');
    assert.equal(formatBytes(-5), '0 B');
});
