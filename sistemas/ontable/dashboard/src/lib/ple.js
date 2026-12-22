/* ============================================================
   ONTABLE - Exportacion para el contador (SUNAT)
   PLE 14.1 (ventas) y 8.1 (compras) en txt con pipes, CSV y
   resumen 621. Version base orientativa: validar contra la
   estructura oficial del periodo antes de subir a SUNAT-SOL.
   ============================================================ */
import { round2, money, REGIMENES, TIPO_DOC_CPE } from './tax.js';

function pleFecha(iso) {
  if (!iso) return '';
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

function pleNum(x) {
  return round2(x || 0).toFixed(2);
}

export function pleNombreArchivo(empresa, periodoYYYYMM, libro) {
  const digitoRuc = String(empresa.ruc || '').slice(-1);
  const op = digitoRuc === '0' ? '1' : '2';
  return `LE${empresa.ruc}${periodoYYYYMM}00${libro}000${op}11.txt`;
}

/* Registro de Ventas (14.1, codigo 070000): 29 campos */
export function generarPLEVentas(empresa, ventas, periodoYYYYMM) {
  const periodo = `${periodoYYYYMM}00`;
  const lineas = [];
  let n = 0;
  for (const v of ventas || []) {
    n++;
    const cero = v.estado === '9';
    lineas.push(
      [
        periodo,
        String(n),
        String(n),
        pleFecha(v.fecha),
        '',
        v.tipoDoc || '03',
        v.serie || '0000',
        String(v.numero || 0),
        v.docTipo || '0',
        v.docNum && v.docNum !== '-' ? v.docNum : '-',
        (v.cliente || 'CLIENTES VARIOS').toUpperCase().replace(/[|]/g, ' '),
        cero ? '0.00' : pleNum(v.gravadas),
        cero ? '0.00' : pleNum(v.igv),
        cero ? '0.00' : pleNum(v.exoneradas),
        cero ? '0.00' : pleNum(v.inafectas),
        '0.00', '0.00', '0.00', '0.00', '0.00',
        cero ? '0.00' : pleNum(v.total),
        '1.000',
        pleFecha(v.fechaDocRef || ''),
        v.tipoDocRef || '',
        v.serieRef || '',
        String(v.numeroRef || ''),
        '',
        pleFecha(v.fecha),
        v.estado === '9' ? '9' : '1',
      ].join('|') + '|',
    );
  }
  return lineas.join('\n');
}

/* Registro de Compras (8.1, codigo 080000): 34 campos */
export function generarPLECompras(empresa, compras, periodoYYYYMM) {
  const periodo = `${periodoYYYYMM}00`;
  const lineas = [];
  let n = 0;
  for (const c of compras || []) {
    n++;
    const cero = c.estado === '9';
    lineas.push(
      [
        periodo,
        String(n),
        String(n),
        pleFecha(c.fecha),
        c.tipoDoc || '01',
        c.serie || '0000',
        String(c.numero || 0),
        c.docTipo || '6',
        c.docNum || '-',
        (c.proveedor || 'PROVEEDOR VARIOS').toUpperCase().replace(/[|]/g, ' '),
        '0.00', '0.00', '0.00',
        cero ? '0.00' : pleNum(c.gravadas),
        cero ? '0.00' : pleNum(c.igv),
        '0.00', '0.00', '0.00', '0.00',
        cero ? '0.00' : pleNum(c.exoneradas),
        cero ? '0.00' : pleNum(c.inafectas),
        '0.00', '0.00',
        '0.00', '0.00', '0.00',
        cero ? '0.00' : pleNum(c.total),
        '1.000',
        pleFecha(c.fechaDocRef || ''),
        c.tipoDocRef || '',
        c.serieRef || '',
        String(c.numeroRef || ''),
        pleFecha(c.fecha),
        c.estado === '9' ? '9' : '1',
      ].join('|') + '|',
    );
  }
  return lineas.join('\n');
}

function csvString(cabecera, filas) {
  const esc = (x) => {
    const s = String(x == null ? '' : x);
    return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return '\ufeff' + [cabecera.map(esc).join(';')].concat(filas.map((f) => f.map(esc).join(';'))).join('\r\n');
}

export function generarCSVVentas(ventas, periodoYYYYMM) {
  const cab = ['Periodo','Fecha','Tipo doc','Comprobante','Serie','Numero','Tipo doc. cliente','Nro doc. cliente','Cliente','Base gravada','IGV','Exoneradas','Inafectas','Total','Estado'];
  const filas = (ventas || []).map((v) => [
    periodoYYYYMM, v.fecha, v.tipoDoc, TIPO_DOC_CPE[v.tipoDoc] || v.tipoDoc, v.serie, v.numero,
    v.docTipo, v.docNum, v.cliente, money(v.gravadas), money(v.igv), money(v.exoneradas),
    money(v.inafectas), money(v.total), v.estado === '9' ? 'ANULADO' : 'ACTIVO',
  ]);
  return csvString(cab, filas);
}

export function generarCSVCompras(compras, periodoYYYYMM) {
  const cab = ['Periodo','Fecha','Tipo doc','Comprobante','Serie','Numero','Tipo doc. proveedor','Nro doc. proveedor','Proveedor','Base gravada','IGV','Exoneradas','Inafectas','Total','Estado'];
  const filas = (compras || []).map((c) => [
    periodoYYYYMM, c.fecha, c.tipoDoc, TIPO_DOC_CPE[c.tipoDoc] || c.tipoDoc, c.serie, c.numero,
    c.docTipo, c.docNum, c.proveedor, money(c.gravadas), money(c.igv), money(c.exoneradas),
    money(c.inafectas), money(c.total), c.estado === '9' ? 'ANULADO' : 'ACTIVO',
  ]);
  return csvString(cab, filas);
}

export function generarCSVResumen621(resumen, empresa) {
  const filas = [
    ['Empresa', empresa.razonSocial],
    ['RUC', empresa.ruc],
    ['Regimen', (REGIMENES[empresa.regimen] || {}).nombre || empresa.regimen],
    ['Periodo', `${resumen.periodo.slice(4, 6)}/${resumen.periodo.slice(0, 4)}`],
    ['Seccion', 'Concepto', 'Monto (S/)'],
    ['Ventas', 'Base imponible gravadas', money(resumen.ventas.gravadas)],
    ['Ventas', 'IGV', money(resumen.ventas.igv)],
    ['Ventas', 'Exoneradas', money(resumen.ventas.exoneradas)],
    ['Ventas', 'Inafectas', money(resumen.ventas.inafectas)],
    ['Compras', 'Base imponible gravadas', money(resumen.compras.gravadas)],
    ['Compras', 'IGV (credito fiscal)', money(resumen.compras.igv)],
    ['Gastos', 'Total gastos del periodo', money(resumen.gastos.total)],
    ['Determinacion IGV', 'IGV ventas - IGV compras', money(resumen.igvNeto)],
    ['Determinacion IGV', 'Saldo a favor anterior', money(resumen.saldoPrevio)],
    ['Determinacion IGV', 'IGV por pagar', money(resumen.igvPorPagar)],
    ['Determinacion IGV', 'Nuevo saldo a favor', money(resumen.nuevoSaldoAFavor)],
    ['Resultados', 'Ganancia estimada (ventas - compras - gastos)', money(resumen.ganancia)],
    ['Renta', resumen.rentaMensualEtiqueta, money(resumen.rentaMensual)],
    ['Total a pagar', 'IGV + Renta mensual', money(resumen.totalPagar)],
    ['Vencimiento estimado', resumen.vencimiento, 'Confirmar calendario SUNAT'],
  ];
  return csvString(['Campo', 'Valor', 'Detalle'], filas);
}
