/* ============================================================
   ONTABLE - Exportacion para el contador (SUNAT)
   - Registro de Ventas  -> PLE 14.1 (txt separado por pipes)
   - Registro de Compras -> PLE 8.1  (txt separado por pipes)
   - CSV compatible con Excel para ambos libros
   - Resumen de datos para el Formulario Virtual 621
   Nota: version base orientativa. Antes de subir el archivo a
   SUNAT-SOL, el contador debe validar contra la estructura
   oficial del periodo (campos, caratula y nombre de archivo).
   ============================================================ */

function pleFecha(iso) {
  if (!iso) return '';
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

function pleNum(x) {
  return round2(x || 0).toFixed(2);
}

/* Nombre sugerido de archivo PLE: LE<RUC><AAAAMM00><libro>000<1/2><11>.txt */
function pleNombreArchivo(empresa, periodoYYYYMM, libro) {
  const digitoRuc = String(empresa.ruc || '').slice(-1);
  const op = digitoRuc === '0' ? '1' : '2';
  return `LE${empresa.ruc}${periodoYYYYMM}00${libro}000${op}11.txt`;
}

/* ---- Registro de Ventas (14.1, codigo 070000) ---- */
function generarPLEVentas(empresa, ventas, periodoYYYYMM) {
  const periodo = `${periodoYYYYMM}00`;
  const lineas = [];
  let n = 0;
  for (const v of ventas || []) {
    n++;
    const anulado = v.estado === '9';
    const cero = anulado;
    const g = cero ? '0.00' : pleNum(v.gravadas);
    const igv = cero ? '0.00' : pleNum(v.igv);
    const exo = cero ? '0.00' : pleNum(v.exoneradas);
    const ina = cero ? '0.00' : pleNum(v.inafectas);
    const tot = cero ? '0.00' : pleNum(v.total);
    lineas.push([
      periodo,
      String(n),                     // codigo unico de la operacion
      String(n),                     // numero correlativo
      pleFecha(v.fecha),
      '',                            // fecha de vencimiento (opcional)
      v.tipoDoc || '03',
      (v.serie || '0000'),
      String(v.numero || 0),
      v.docTipo || '0',
      v.docNum && v.docNum !== '-' ? v.docNum : '-',
      (v.cliente || 'CLIENTES VARIOS').toUpperCase().replace(/[|]/g, ' '),
      g, igv, exo, ina,
      '0.00',                        // ISC
      '0.00',                        // base IVAP
      '0.00',                        // IGV IVAP
      '0.00',                        // ISC otros
      '0.00',                        // otros cargos
      tot,
      '1.000',                       // tipo de cambio (soles)
      pleFecha(v.fechaDocRef || ''), // fecha emision comp. original (NC/ND)
      v.tipoDocRef || '',            // tipo comp. original
      (v.serieRef || ''),            // serie original
      String(v.numeroRef || ''),     // numero original
      '',                            // fecha de vencimiento/permitida
      pleFecha(v.fecha),             // fecha de anotacion
      anulado ? '9' : '1'            // estado
    ].join('|') + '|');
  }
  return lineas.join('\n');
}

/* ---- Registro de Compras (8.1, codigo 080000) ---- */
function generarPLECompras(empresa, compras, periodoYYYYMM) {
  const periodo = `${periodoYYYYMM}00`;
  const lineas = [];
  let n = 0;
  for (const c of compras || []) {
    n++;
    const anulado = c.estado === '9';
    const cero = anulado;
    const g = cero ? '0.00' : pleNum(c.gravadas);
    const igv = cero ? '0.00' : pleNum(c.igv);
    const exo = cero ? '0.00' : pleNum(c.exoneradas);
    const ina = cero ? '0.00' : pleNum(c.inafectas);
    const tot = cero ? '0.00' : pleNum(c.total);
    lineas.push([
      periodo,
      String(n),
      String(n),
      pleFecha(c.fecha),
      c.tipoDoc || '01',
      (c.serie || '0000'),
      String(c.numero || 0),
      c.docTipo || '6',
      c.docNum || '-',
      (c.proveedor || 'PROVEEDOR VARIOS').toUpperCase().replace(/[|]/g, ' '),
      '0.00',                        // IMBP adquisiciones excluidas
      '0.00',                        // IMBP no domiciliados
      '0.00',                        // percepcion IGV
      g, igv, '0.00',                // base, IGV, IGV no acreditable
      '0.00', '0.00', '0.00',        // ISC, base IVAP, IGV IVAP
      exo, ina,
      '0.00',                        // ISC otros
      '0.00',                        // otros cargos
      '0.00',                        // base detraccion
      '0.00',                        // monto detraccion
      '0.00',                        // porcentaje detraccion
      tot,
      '1.000',                       // tipo de cambio
      pleFecha(c.fechaDocRef || ''),
      c.tipoDocRef || '',
      (c.serieRef || ''),
      String(c.numeroRef || ''),
      pleFecha(c.fecha),             // fecha de anotacion
      anulado ? '9' : '1'
    ].join('|') + '|');
  }
  return lineas.join('\n');
}

/* ---- CSV compatible con Excel en espanol (separador ;, BOM, CRLF) ---- */
function csvString(cabecera, filas) {
  const esc = (x) => {
    const s = String(x == null ? '' : x);
    return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const lineas = [cabecera.map(esc).join(';')]
    .concat(filas.map(f => f.map(esc).join(';')));
  return '\ufeff' + lineas.join('\r\n');
}

function generarCSVVentas(ventas, periodoYYYYMM) {
  const cab = ['Periodo', 'Fecha', 'Tipo doc', 'Comprobante', 'Serie', 'Numero',
    'Tipo doc. cliente', 'Nro doc. cliente', 'Cliente', 'Base gravada', 'IGV',
    'Exoneradas', 'Inafectas', 'Total', 'Estado'];
  const filas = (ventas || []).map(v => [
    periodoYYYYMM, v.fecha, v.tipoDoc, TIPO_DOC_CPE[v.tipoDoc] || v.tipoDoc,
    v.serie, v.numero, v.docTipo, v.docNum, v.cliente,
    money(v.gravadas), money(v.igv), money(v.exoneradas), money(v.inafectas),
    money(v.total), v.estado === '9' ? 'ANULADO' : 'ACTIVO'
  ]);
  return csvString(cab, filas);
}

function generarCSVCompras(compras, periodoYYYYMM) {
  const cab = ['Periodo', 'Fecha', 'Tipo doc', 'Comprobante', 'Serie', 'Numero',
    'Tipo doc. proveedor', 'Nro doc. proveedor', 'Proveedor', 'Base gravada', 'IGV',
    'Exoneradas', 'Inafectas', 'Total', 'Estado'];
  const filas = (compras || []).map(c => [
    periodoYYYYMM, c.fecha, c.tipoDoc, TIPO_DOC_CPE[c.tipoDoc] || c.tipoDoc,
    c.serie, c.numero, c.docTipo, c.docNum, c.proveedor,
    money(c.gravadas), money(c.igv), money(c.exoneradas), money(c.inafectas),
    money(c.total), c.estado === '9' ? 'ANULADO' : 'ACTIVO'
  ]);
  return csvString(cab, filas);
}

/* ---- Resumen para el FV 621 (CSV de dos columnas Campo;Valor) ---- */
function generarCSVResumen621(resumen, empresa) {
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
    ['Compras', 'Exoneradas', money(resumen.compras.exoneradas)],
    ['Compras', 'Inafectas', money(resumen.compras.inafectas)],
    ['Determinacion IGV', 'IGV ventas - IGV compras', money(resumen.igvNeto)],
    ['Determinacion IGV', 'Saldo a favor anterior', money(resumen.saldoPrevio)],
    ['Determinacion IGV', 'IGV por pagar', money(resumen.igvPorPagar)],
    ['Determinacion IGV', 'Nuevo saldo a favor', money(resumen.nuevoSaldoAFavor)],
    ['Renta', resumen.rentaMensualEtiqueta, money(resumen.rentaMensual)],
    ['Total a pagar', 'IGV + Renta mensual', money(resumen.totalPagar)],
    ['Vencimiento estimado', resumen.vencimiento, 'Confirmar calendario SUNAT']
  ];
  return csvString(['Campo', 'Valor', 'Detalle'], filas);
}
