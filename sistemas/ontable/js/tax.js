/* ============================================================
   ONTABLE - Nucleo tributario Peru (SUNAT)
   Regimenes, IGV, renta mensual y calendario de vencimientos.
   Los valores de UIT y tasas se parametrizan aqui para poder
   actualizarlos cada anio sin tocar el resto del sistema.
   ============================================================ */

const IGV_TASA = 0.18; // 16% IGV + 2% IPM

/* UIT por anio ( referencia para limites de regimenes ) */
const UIT = { 2024: 5150, 2025: 5350 };

const REGIMENES = {
  NRUS: {
    nombre: 'Nuevo RUS',
    igv: false,
    // Pago mensual: 1% por ingresos netos + 0.5% por activos fijos (se calcula el 1%)
    rentaMensual: (ingresosNetos) => round2(ingresosNetos * 0.01),
    rentaMensualEtiqueta: 'Pago mensual NRUS (1% ingresos netos)',
    rentaAnual: () => 0, // no declara renta anual
    comprobantes: ['03'], // solo boletas
    descripcion: 'Hasta S/ 96,000 de ingresos anuales (15 UIT). No emite facturas.'
  },
  RER: {
    nombre: 'Regimen Especial de Renta (RER)',
    igv: true,
    rentaMensual: (ingresosNetos) => round2(ingresosNetos * 0.015),
    rentaMensualEtiqueta: 'Pago mensual RER (1.5% ingresos netos)',
    rentaAnual: (ingresosNetos, costoVentas, gastos) =>
      round2(Math.max(0, ingresosNetos - costoVentas - gastos) * 0.03),
    rentaAnualEtiqueta: 'Renta RER (3% renta neta)',
    comprobantes: ['01', '03'],
    descripcion: 'Hasta 525 UIT de ingresos anuales. Solo Registro de Compras y Ventas.'
  },
  MYPE: {
    nombre: 'Regimen MYPE Tributario',
    igv: true,
    rentaMensual: (ingresosNetos) => round2(ingresosNetos * 0.01),
    rentaMensualEtiqueta: 'Pago a cuenta MYPE (1% ingresos netos)',
    rentaAnual: (ingresosNetos, costoVentas, gastos, uit) => {
      const renta = Math.max(0, ingresosNetos - costoVentas - gastos);
      const tramo1 = Math.min(renta, 15 * (uit || UIT[2025]));
      return round2(tramo1 * 0.10 + Math.max(0, renta - tramo1) * 0.295);
    },
    rentaAnualEtiqueta: 'Renta MYPE (10% hasta 15 UIT, 29.5% exceso)',
    comprobantes: ['01', '03'],
    descripcion: 'Hasta 1,700 UIT. 10% en los primeros 15 UIT de renta neta, 29.5% por el exceso.'
  },
  RG: {
    nombre: 'Regimen General',
    igv: true,
    rentaMensual: (ingresosNetos) => round2(ingresosNetos * 0.01),
    rentaMensualEtiqueta: 'Pago a cuenta RG (1% ingresos netos)',
    rentaAnual: (ingresosNetos, costoVentas, gastos) =>
      round2(Math.max(0, ingresosNetos - costoVentas - gastos) * 0.295),
    rentaAnualEtiqueta: 'Renta RG (29.5% renta neta)',
    comprobantes: ['01', '03'],
    descripcion: 'Sin limites. Libros completos (diario, mayor, inventarios y balances).'
  }
};

/* Tipo de comprobante de pago (Tabla 3 SUNAT, los usados aqui) */
const TIPO_DOC_CPE = {
  '01': 'Factura',
  '03': 'Boleta de venta',
  '07': 'Nota de credito',
  '08': 'Nota de debito'
};

/* Tipo de documento de identidad (Tabla 2 SUNAT) */
const TIPO_DOC_IDENTIDAD = {
  '0': 'No registrado / varios',
  '1': 'DNI',
  '4': 'Carnet de extranjeria',
  '6': 'RUC',
  '7': 'Pasaporte'
};

/* Vencimiento estimado de la declaracion mensual (FV 621) segun
   el ultimo digito del RUC. INDICATIVO: confirmar el calendario
   vigente publicado por SUNAT cada periodo. */
const VENCIMIENTO_DIGITO = { 0: 18, 1: 12, 2: 13, 3: 14, 4: 15, 5: 16, 6: 17, 7: 18, 8: 13, 9: 14 };

function round2(x) {
  return Math.round((Number(x) + Number.EPSILON) * 100) / 100;
}

function money(x) {
  return round2(x || 0).toFixed(2);
}

/* Descompone un importe total (con IGV) o base (sin IGV) segun el tipo de operacion.
   Devuelve { gravadas, exoneradas, inafectas, igv, total } */
function calcularImporte(tipoOperacion, monto, conIgvIncluido) {
  const m = round2(monto || 0);
  if (tipoOperacion === 'exonerada' || tipoOperacion === 'inafecta') {
    return { gravadas: 0, exoneradas: tipoOperacion === 'exonerada' ? m : 0,
             inafectas: tipoOperacion === 'inafecta' ? m : 0, igv: 0, total: m };
  }
  let base, igv;
  if (conIgvIncluido) {
    base = round2(m / (1 + IGV_TASA));
    igv = round2(m - base);
  } else {
    base = m;
    igv = round2(m * IGV_TASA);
  }
  return { gravadas: base, exoneradas: 0, inafectas: 0, igv, total: round2(base + igv) };
}

/* Suma un conjunto de comprobantes (ventas o compras) respetando el signo
   de notas de credito/debito. Excluye anulados (estado '9').
   Nota de credito (07) resta; nota de debito (08) suma al comprobante original. */
function sumarComprobantes(comprobantes) {
  const t = { gravadas: 0, exoneradas: 0, inafectas: 0, igv: 0, total: 0, cantidad: 0 };
  for (const c of comprobantes || []) {
    if (c.estado === '9') continue;
    const signo = c.tipoDoc === '07' ? -1 : 1;
    t.gravadas += signo * (c.gravadas || 0);
    t.exoneradas += signo * (c.exoneradas || 0);
    t.inafectas += signo * (c.inafectas || 0);
    t.igv += signo * (c.igv || 0);
    t.total += signo * (c.total || 0);
    t.cantidad++;
  }
  return {
    gravadas: round2(t.gravadas), exoneradas: round2(t.exoneradas),
    inafectas: round2(t.inafectas), igv: round2(t.igv),
    total: round2(t.total), cantidad: t.cantidad
  };
}

/* Resumen tributario de un periodo, base para el FV 621 */
function resumenTributario(empresa, ventas, compras, periodoYYYYMM, saldoAFavorAnterior) {
  const v = sumarComprobantes(ventas);
  const c = sumarComprobantes(compras);
  const regimen = REGIMENES[empresa.regimen] || REGIMENES.RG;
  const uit = UIT[parseInt(periodoYYYYMM.slice(0, 4), 10)] || UIT[2025];
  const aplicaIGV = regimen.igv !== false;

  const ingresosNetos = round2(v.gravadas + v.exoneradas + v.inafectas);
  const igvVentas = v.igv;
  const igvCompras = c.igv;
  const igvNeto = round2(igvVentas - igvCompras);
  const saldoPrevio = round2(saldoAFavorAnterior || 0);
  /* El Nuevo RUS no declara IGV por separado: su cuota mensual ya lo incluye. */
  const igvPorPagar = aplicaIGV && igvNeto - saldoPrevio > 0 ? round2(igvNeto - saldoPrevio) : 0;
  const nuevoSaldoAFavor = !aplicaIGV ? 0 : igvNeto - saldoPrevio > 0 ? 0 : round2(saldoPrevio - igvNeto);

  const rentaMensual = regimen.rentaMensual(ingresosNetos);
  const ultimoDigito = String(empresa.ruc || '').slice(-1);
  const diaVenc = VENCIMIENTO_DIGITO[ultimoDigito] || 18;
  const vencimiento = vencimientoDePeriodo(periodoYYYYMM, diaVenc);

  return {
    periodo: periodoYYYYMM,
    regimen: empresa.regimen,
    ventas: v,
    compras: c,
    ingresosNetos,
    igvVentas, igvCompras, igvNeto, saldoPrevio, igvPorPagar, nuevoSaldoAFavor,
    aplicaIGV,
    rentaMensual, rentaMensualEtiqueta: regimen.rentaMensualEtiqueta,
    totalPagar: round2(igvPorPagar + rentaMensual),
    vencimiento,
    vencimientoEstimado: true
  };
}

/* El periodo mayo se declara en junio: el vencimiento cae en el mes siguiente.
   Se calcula sobre el dia 1 del mes siguiente y se limita al ultimo dia real
   de ese mes (asi el dia 30 de un periodo que vence en febrero no se desborda
   a marzo). */
function vencimientoDePeriodo(yyyymm, dia) {
  const anio = parseInt(yyyymm.slice(0, 4), 10);
  const mes = parseInt(yyyymm.slice(4, 6), 10); // 1-12
  const fecha = new Date(anio, mes, 1); // mes siguiente (0-indexado)
  const ultimoDia = new Date(fecha.getFullYear(), fecha.getMonth() + 1, 0).getDate();
  const diaFinal = Math.min(dia, ultimoDia);
  return `${String(diaFinal).padStart(2, '0')}/${String(fecha.getMonth() + 1).padStart(2, '0')}/${fecha.getFullYear()}`;
}
