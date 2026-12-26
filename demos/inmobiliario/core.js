/* SBM Inmobiliario · motor de reglas para la demo (sin dependencias).
   Los importes se manejan en centavos enteros (nunca en floats) y las fechas en ISO YYYY-MM-DD. */
(function (root, factory) {
  const core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  if (root) root.InmobiliariaCore = core;
}(typeof globalThis === 'undefined' ? this : globalThis, function () {
  'use strict';

  const EPS = 0.005;
  const ESTADOS_UNIDAD = ['Disponible', 'Separado', 'Vendido', 'Bloqueado'];
  const ESTADOS_SEPARACION = ['Activa', 'Vencida', 'Convertida', 'Liberada'];
  const ESTADOS_VENTA = ['Vigente', 'Anulada'];
  const FORMAS_PAGO = ['Contado', 'Financiamiento directo', 'Crédito hipotecario', 'Mixto'];

  /* ---------- utilidades numéricas y fechas ---------- */
  function roundHalfUp(x) {
    if (!Number.isFinite(x)) return 0;
    return Math.sign(x) * Math.round(Math.abs(x) + 1e-7);
  }

  function toCents(value) {
    if (typeof value === 'number') return Number.isFinite(value) ? roundHalfUp(value * 100) : 0;
    let s = String(value == null ? '' : value).replace(/\s/g, '').replace(/S\//gi, '').trim();
    if (!s) return 0;
    if (s.includes(',') && s.includes('.')) s = s.replace(/,/g, '');
    else if (s.includes(',')) s = s.replace(',', '.');
    const n = Number(s);
    return Number.isFinite(n) ? roundHalfUp(n * 100) : 0;
  }

  function fromCents(cents) { return (Number(cents) || 0) / 100; }

  function formatNumber(cents, decimals) {
    const dec = decimals == null ? 2 : decimals;
    const value = fromCents(cents);
    const abs = Math.abs(value);
    const fixed = abs.toFixed(dec);
    const parts = fixed.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (value < 0 ? '-' : '') + parts.join('.');
  }

  function formatSoles(cents) { return 'S/ ' + formatNumber(cents, 2); }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function parseISODate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return null;
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    const date = new Date(Date.UTC(y, mo - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
    return date;
  }

  function isoFromUTC(date) {
    return date.getUTCFullYear() + '-' + pad2(date.getUTCMonth() + 1) + '-' + pad2(date.getUTCDate());
  }

  function todayISO() {
    const d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function addDays(iso, days) {
    const d = parseISODate(iso);
    if (!d) throw new Error('Fecha inválida: ' + iso);
    d.setUTCDate(d.getUTCDate() + Number(days || 0));
    return isoFromUTC(d);
  }

  function addMonths(iso, months) {
    const d = parseISODate(iso);
    if (!d) throw new Error('Fecha inválida: ' + iso);
    const day = d.getUTCDate();
    const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + Number(months || 0), 1));
    const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
    target.setUTCDate(Math.min(day, lastDay));
    return isoFromUTC(target);
  }

  function daysBetween(from, to) {
    const a = parseISODate(from), b = parseISODate(to);
    if (!a || !b) return null;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  function formatDateES(iso) {
    const d = parseISODate(iso);
    if (!d) return '';
    return pad2(d.getUTCDate()) + '/' + pad2(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear();
  }

  /* ---------- motor de plan de pagos ---------- */
  function monthlyRate(teaPct) {
    const tea = Number(teaPct) || 0;
    if (tea <= 0) return 0;
    return Math.pow(1 + tea / 100, 1 / 12) - 1;
  }

  function buildSchedule(saldoCents, n, teaPct, fechaPrimera) {
    saldoCents = Math.round(Number(saldoCents) || 0);
    n = Number(n);
    if (!Number.isFinite(saldoCents) || saldoCents <= 0) {
      return { cuotas: [], totalInteresesCents: 0, totalPagarCents: 0, cuotaBaseCents: 0 };
    }
    if (!Number.isInteger(n) || n < 1 || n > 360) throw new Error('El plazo debe estar entre 1 y 360 cuotas.');
    if (!parseISODate(fechaPrimera)) throw new Error('La fecha de la primera cuota no es válida.');
    const i = monthlyRate(teaPct);
    const cuotas = [];
    if (i === 0) {
      const base = Math.floor(saldoCents / n);
      let resto = saldoCents - base * n;
      let saldo = saldoCents;
      for (let k = 1; k <= n; k += 1) {
        const capital = k < n ? base : base + resto;
        cuotas.push({
          n: k, fecha: addMonths(fechaPrimera, k - 1),
          capitalCents: capital, interesCents: 0, cuotaCents: capital,
          saldoCapitalCents: saldo - capital,
          pagadoCapitalCents: 0, pagadoInteresCents: 0, pagadoMoraCents: 0,
        });
        saldo -= capital;
        if (k === n) resto = 0;
      }
    } else {
      const baseCuota = roundHalfUp((saldoCents * i) / (1 - Math.pow(1 + i, -n)));
      let saldo = saldoCents;
      for (let k = 1; k <= n; k += 1) {
        const interes = roundHalfUp(saldo * i);
        let capital;
        let cuota;
        if (k < n) {
          cuota = baseCuota;
          capital = cuota - interes;
          if (capital > saldo) capital = saldo;
          if (capital < 0) capital = 0;
          cuota = capital + interes;
        } else {
          capital = saldo;
          cuota = capital + interes;
        }
        cuotas.push({
          n: k, fecha: addMonths(fechaPrimera, k - 1),
          capitalCents: capital, interesCents: interes, cuotaCents: cuota,
          saldoCapitalCents: saldo - capital,
          pagadoCapitalCents: 0, pagadoInteresCents: 0, pagadoMoraCents: 0,
        });
        saldo -= capital;
      }
    }
    const totalInteresesCents = cuotas.reduce((acc, c) => acc + c.interesCents, 0);
    const totalPagarCents = cuotas.reduce((acc, c) => acc + c.cuotaCents, 0);
    return { cuotas, totalInteresesCents, totalPagarCents, cuotaBaseCents: cuotas.length ? cuotas[0].cuotaCents : 0 };
  }

  function simulatePlan(opts) {
    const precioCents = Math.max(0, Math.round(Number(opts.precioCents) || 0));
    let inicialPct = Number(opts.inicialPct);
    if (!Number.isFinite(inicialPct)) inicialPct = 0;
    inicialPct = Math.min(100, Math.max(0, inicialPct));
    const inicialCents = Math.min(precioCents, roundHalfUp(precioCents * inicialPct / 100));
    const saldoCents = precioCents - inicialCents;
    const n = Number(opts.n) || 1;
    const teaPct = Math.max(0, Number(opts.teaPct) || 0);
    const fechaPrimera = opts.fechaPrimera || todayISO();
    let schedule;
    if (saldoCents === 0) {
      schedule = { cuotas: [], totalInteresesCents: 0, totalPagarCents: 0, cuotaBaseCents: 0 };
    } else {
      schedule = buildSchedule(saldoCents, n, teaPct, fechaPrimera);
    }
    return {
      precioCents, inicialPct, inicialCents, saldoCents, n, teaPct,
      fechaPrimera,
      cuotas: schedule.cuotas,
      cuotaBaseCents: schedule.cuotaBaseCents,
      totalInteresesCents: schedule.totalInteresesCents,
      totalPagarCents: schedule.totalPagarCents,
      totalCreditoCents: inicialCents + schedule.totalPagarCents,
    };
  }

  /* ---------- pagos, mora y cuotas ---------- */
  function saldoCuota(c) {
    return Math.max(0, c.capitalCents - c.pagadoCapitalCents) + Math.max(0, c.interesCents - c.pagadoInteresCents);
  }

  function estadoCuota(cuota, hoyISO) {
    if (saldoCuota(cuota) <= 0) return 'Pagada';
    const days = daysBetween(cuota.fecha, hoyISO || todayISO());
    if (days == null) return 'Pendiente';
    if (days > 0) return 'Vencida';
    if (days >= -5) return 'Por vencer';
    return 'Pendiente';
  }

  function moraCuota(cuota, fechaPago, moraMensualPct) {
    const pct = Math.max(0, Number(moraMensualPct) || 0);
    if (pct === 0) return 0;
    const saldo = saldoCuota(cuota);
    if (saldo <= 0) return 0;
    const days = Math.max(0, daysBetween(cuota.fecha, fechaPago) || 0);
    if (days === 0) return 0;
    const total = roundHalfUp(saldo * (pct / 100) * (days / 30));
    return Math.max(0, total - (cuota.pagadoMoraCents || 0));
  }

  function clonarCuotas(cuotas) { return cuotas.map((c) => Object.assign({}, c)); }

  function applyPayment(cuotasBase, pago, moraMensualPct) {
    const cuotas = clonarCuotas(cuotasBase);
    let restante = Math.max(0, Math.round(Number(pago.montoCents) || 0));
    const montoOriginal = restante;
    const aplicaciones = [];
    const fechaPago = pago.fecha || todayISO();
    for (const c of cuotas) {
      if (restante <= 0) break;
      const capPend = Math.max(0, c.capitalCents - c.pagadoCapitalCents);
      const intPend = Math.max(0, c.interesCents - c.pagadoInteresCents);
      if (capPend + intPend <= 0) continue;
      const aplicacion = { cuotaN: c.n, moraCents: 0, interesCents: 0, capitalCents: 0 };
      // 1. mora
      const moraPend = moraCuota(c, fechaPago, moraMensualPct);
      if (moraPend > 0) {
        const pagoMora = Math.min(restante, moraPend);
        c.pagadoMoraCents = (c.pagadoMoraCents || 0) + pagoMora;
        aplicacion.moraCents = pagoMora;
        restante -= pagoMora;
      }
      // 2. interés
      if (restante > 0 && intPend > 0) {
        const pagoInt = Math.min(restante, intPend);
        c.pagadoInteresCents = (c.pagadoInteresCents || 0) + pagoInt;
        aplicacion.interesCents = pagoInt;
        restante -= pagoInt;
      }
      // 3. capital
      if (restante > 0 && capPend > 0) {
        const pagoCap = Math.min(restante, capPend);
        c.pagadoCapitalCents = (c.pagadoCapitalCents || 0) + pagoCap;
        aplicacion.capitalCents = pagoCap;
        restante -= pagoCap;
      }
      if (aplicacion.moraCents || aplicacion.interesCents || aplicacion.capitalCents) aplicaciones.push(aplicacion);
    }
    return {
      cuotas, aplicaciones,
      aplicadoCents: montoOriginal - restante,
      sobranteCents: restante,
    };
  }

  function recomputePlanWithPayments(cuotasBase, pagosVigentes, moraMensualPct) {
    let cuotas = clonarCuotas(cuotasBase);
    const ordenados = (pagosVigentes || []).slice().sort(function (a, b) {
      if (a.fecha !== b.fecha) return a.fecha < b.fecha ? -1 : 1;
      return String(a.id || '').localeCompare(String(b.id || ''));
    });
    for (const pago of ordenados) {
      cuotas = applyPayment(cuotas, pago, moraMensualPct).cuotas;
    }
    return cuotas;
  }

  function reversePayment(cuotas, pago) {
    const copia = clonarCuotas(cuotas);
    (pago.aplicaciones || []).forEach(function (a) {
      const c = copia.find((x) => x.n === a.cuotaN);
      if (!c) return;
      c.pagadoMoraCents = Math.max(0, (c.pagadoMoraCents || 0) - (a.moraCents || 0));
      c.pagadoInteresCents = Math.max(0, (c.pagadoInteresCents || 0) - (a.interesCents || 0));
      c.pagadoCapitalCents = Math.max(0, (c.pagadoCapitalCents || 0) - (a.capitalCents || 0));
    });
    return copia;
  }

  function planSummary(cuotas) {
    let capital = 0, interes = 0, mora = 0, pagado = 0, vencido = 0, saldoCapital = 0;
    for (const c of cuotas || []) {
      capital += c.capitalCents;
      interes += c.interesCents;
      mora += c.pagadoMoraCents || 0;
      pagado += (c.pagadoCapitalCents || 0) + (c.pagadoInteresCents || 0);
      saldoCapital += Math.max(0, c.capitalCents - (c.pagadoCapitalCents || 0));
    }
    return { capitalCents: capital, interesCents: interes, moraCobradaCents: mora, totalPagadoCents: pagado, saldoCapitalCents: saldoCapital };
  }

  function refinancePlan(plan, opts) {
    const resumen = planSummary(plan.cuotas || []);
    const saldo = resumen.saldoCapitalCents;
    const nuevo = simulatePlan({
      precioCents: saldo, inicialPct: 0,
      n: opts.n, teaPct: opts.teaPct, fechaPrimera: opts.fechaPrimera,
    });
    return {
      anterior: Object.assign({}, plan, { estado: 'Reemplazado' }),
      nuevo: {
        tipo: opts.tipo || plan.tipo || 'Financiamiento directo',
        saldoCents: saldo, n: Number(opts.n), teaPct: Number(opts.teaPct) || 0,
        fechaInicio: opts.fechaPrimera, estado: 'Vigente',
        cuotasBase: nuevo.cuotas.map((c) => Object.assign({}, c)),
        cuotas: nuevo.cuotas,
        cuotaBaseCents: nuevo.cuotaBaseCents,
        totalInteresesCents: nuevo.totalInteresesCents,
        totalPagarCents: nuevo.totalPagarCents,
        refinanciaA: plan.id || null,
      },
    };
  }

  /* ---------- reglas de negocio ---------- */
  function ventaActiva(state, unidadId) {
    return (state.ventas || []).find((v) => v.unidadId === unidadId && v.estado === 'Vigente') || null;
  }

  function separacionActiva(state, unidadId, hoy) {
    const ref = hoy || todayISO();
    return (state.separaciones || []).find(function (s) {
      if (s.unidadId !== unidadId || !['Activa', 'Vencida'].includes(s.estado)) return false;
      return true;
    }) || null;
  }

  function canReserveUnit(unit, state) {
    if (!unit) return { ok: false, motivo: 'La unidad no existe.' };
    if (unit.estado === 'Vendido') return { ok: false, motivo: 'La unidad ya está vendida.' };
    if (unit.estado === 'Bloqueado') return { ok: false, motivo: 'La unidad está bloqueada por la inmobiliaria.' };
    const venta = ventaActiva(state, unit.id);
    if (venta) return { ok: false, motivo: 'La unidad ya tiene una venta activa.' };
    const sep = separacionActiva(state, unit.id);
    if (sep) return { ok: false, motivo: 'Esta unidad acaba de separarse.' };
    if (unit.estado !== 'Disponible') return { ok: false, motivo: 'La unidad no está disponible.' };
    return { ok: true, motivo: '' };
  }

  function separacionVencida(sep, hoyISO) {
    return sep.estado === 'Activa' && (daysBetween(sep.vence, hoyISO || todayISO()) || 0) > 0;
  }

  function validateCoowners(compradores) {
    if (!Array.isArray(compradores) || !compradores.length) return { ok: false, motivo: 'Debe registrar al menos un comprador.' };
    let total = 0;
    for (const c of compradores) {
      if (!c || !String(c.nombre || '').trim()) return { ok: false, motivo: 'Cada comprador necesita nombre.' };
      const pct = Number(c.pct);
      if (!Number.isFinite(pct) || pct <= 0 || pct > 100) return { ok: false, motivo: 'Cada porcentaje debe estar entre 0 y 100.' };
      total += pct;
    }
    if (Math.abs(total - 100) > 0.001) return { ok: false, motivo: 'Los porcentajes de los copropietarios deben sumar 100 % (suman ' + total + ' %).' };
    return { ok: true, motivo: '' };
  }

  function discountCheck(descuentoPct, topePct) {
    const desc = Math.max(0, Number(descuentoPct) || 0);
    const tope = Math.max(0, Number(topePct) || 0);
    return { descuentoPct: desc, topePct: tope, requiereAprobacion: desc > tope + 0.0001 };
  }

  function calcCommission(precioVentaCents, comisionPct) {
    return roundHalfUp((Number(precioVentaCents) || 0) * Math.max(0, Number(comisionPct) || 0) / 100);
  }

  function puedeEntregar(venta, cuotas, politicas) {
    const resumen = planSummary(cuotas || []);
    const saldo = resumen.saldoCapitalCents;
    return { ok: saldo === 0 && Boolean(venta && venta.contrato), saldoCents: saldo, motivo: saldo > 0 ? 'La venta aún tiene deuda.' : (!venta || !venta.contrato ? 'Falta cargar el contrato firmado.' : '') };
  }

  /* ---------- filtros, CSV y muebles ---------- */
  function filterUnits(units, filtros) {
    const f = filtros || {};
    return (units || []).filter(function (u) {
      if (f.proyectoId && u.proyectoId !== f.proyectoId) return false;
      if (f.estado && u.estado !== f.estado) return false;
      if (f.zona && String(u.zona || u.manzana || u.piso || '') !== String(f.zona)) return false;
      if (f.areaMin != null && Number(u.areaM2) < Number(f.areaMin)) return false;
      if (f.areaMax != null && f.areaMax !== '' && Number(u.areaM2) > Number(f.areaMax)) return false;
      if (f.precioMax != null && f.precioMax !== '' && Number(u.precioCents) > Number(f.precioMax)) return false;
      if (f.q) {
        const q = String(f.q).toLowerCase();
        if (!String(u.codigo || '').toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }

  function furnitureFits(room, mueble) {
    const rw = Number(room.anchoM), rd = Number(room.profundoM);
    const mw = Number(mueble.anchoM), md = Number(mueble.profundoM);
    if (!(rw > 0 && rd > 0 && mw > 0 && md > 0)) {
      return { entra: false, rotado: false, sobraAnchoM: 0, sobraFondoM: 0, faltaAnchoM: rw, faltaFondoM: rd, invalido: true };
    }
    const directo = mw <= rw + EPS && md <= rd + EPS;
    const girado = mw <= rd + EPS && md <= rw + EPS;
    if (directo) {
      return { entra: true, rotado: false, sobraAnchoM: Math.max(0, rw - mw), sobraFondoM: Math.max(0, rd - md), faltaAnchoM: 0, faltaFondoM: 0 };
    }
    if (girado) {
      return { entra: true, rotado: true, sobraAnchoM: Math.max(0, rw - md), sobraFondoM: Math.max(0, rd - mw), faltaAnchoM: 0, faltaFondoM: 0 };
    }
    return {
      entra: false, rotado: false,
      sobraAnchoM: 0, sobraFondoM: 0,
      faltaAnchoM: Math.max(0, Math.min(mw - rw, md - rd)),
      faltaFondoM: Math.max(0, Math.min(md - rd, mw - rw)),
    };
  }

  function parseUnitsCSV(text) {
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const errors = [];
    const rows = [];
    if (!lines.length) return { rows, errors: ['El texto está vacío.'] };
    const first = lines[0];
    const delimiter = first.includes('\t') ? '\t' : (first.includes(';') ? ';' : ',');
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
    const headers = first.split(delimiter).map(norm);
    const idx = function (names) {
      for (const name of names) {
        const i = headers.indexOf(name);
        if (i !== -1) return i;
      }
      return -1;
    };
    const col = {
      codigo: idx(['codigo', 'cod', 'unidad']),
      zona: idx(['zona', 'manzana', 'piso', 'etapa']),
      area: idx(['area', 'aream2', 'm2']),
      frente: idx(['frente']),
      fondo: idx(['fondo']),
      precio: idx(['precio', 'precioS/', 'preciosoles', 'preciocents']),
      estado: idx(['estado']),
      tipo: idx(['tipo']),
    };
    if (col.codigo === -1 || col.area === -1 || col.precio === -1) {
      return { rows, errors: ['Se requiere una cabecera con al menos: codigo, zona, area, precio (y opcional frente, fondo, estado).'] };
    }
    const estados = ['Disponible', 'Separado', 'Vendido', 'Bloqueado'];
    for (let li = 1; li < lines.length; li += 1) {
      const cells = lines[li].split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''));
      const get = (i) => (i === -1 ? '' : (cells[i] || ''));
      const codigo = get(col.codigo).toUpperCase();
      const areaM2 = Number(get(col.area).replace(',', '.'));
      const precioCents = toCents(get(col.precio));
      if (!codigo) { errors.push('Fila ' + (li + 1) + ': falta el código.'); continue; }
      if (!(areaM2 > 0)) { errors.push('Fila ' + (li + 1) + ' (' + codigo + '): área inválida.'); continue; }
      if (!(precioCents > 0)) { errors.push('Fila ' + (li + 1) + ' (' + codigo + '): precio inválido.'); continue; }
      let estado = get(col.estado) || 'Disponible';
      estado = estado.charAt(0).toUpperCase() + estado.slice(1).toLowerCase();
      if (!estados.includes(estado)) { errors.push('Fila ' + (li + 1) + ' (' + codigo + '): estado "' + estado + '" no válido.'); continue; }
      rows.push({
        codigo,
        zona: get(col.zona),
        tipo: get(col.tipo) || '',
        areaM2,
        frenteM: Number(get(col.frente).replace(',', '.')) || null,
        fondoM: Number(get(col.fondo).replace(',', '.')) || null,
        precioCents,
        estado,
      });
    }
    return { rows, errors };
  }

  /* ---------- roles y empresa ---------- */
  const ROLES = ['Visitante', 'Asesor', 'Jefe de ventas', 'Cobranza', 'Gerente', 'Administrador SBM TECH'];
  const PERMISOS = {
    'Visitante': [],
    'Asesor': ['panel', 'prospectos', 'crearProforma', 'separar', 'vender', 'verCobranza', 'verReportes'],
    'Jefe de ventas': ['panel', 'prospectos', 'asignarProspectos', 'crearProforma', 'separar', 'vender', 'ampliarSeparacion', 'liberarSeparacion', 'bloquearUnidad', 'editarPlano', 'editarEscenas', 'verCobranza', 'verReportes'],
    'Cobranza': ['panel', 'prospectos', 'verCobranza', 'registrarPago', 'anularPago', 'verReportes'],
    'Gerente': ['panel', 'prospectos', 'asignarProspectos', 'crearProforma', 'separar', 'vender', 'aprobarDescuento', 'anularVenta', 'anularPago', 'registrarPago', 'refinanciar', 'ampliarSeparacion', 'liberarSeparacion', 'bloquearUnidad', 'editarPlano', 'editarEscenas', 'verCobranza', 'verReportes', 'configurar', 'verAuditoria', 'aprobarEntregas'],
    'Administrador SBM TECH': ['panel', 'configurar', 'verAuditoria', 'editarPlano', 'editarEscenas', 'verReportes'],
  };

  function roleCan(rol, permiso) {
    return (PERMISOS[rol] || []).includes(permiso);
  }

  function sameCompany(sesion, registro) {
    if (!sesion || !registro) return false;
    return String(sesion.empresaId || '') === String(registro.empresaId || '');
  }

  return {
    ESTADOS_UNIDAD, ESTADOS_SEPARACION, ESTADOS_VENTA, FORMAS_PAGO, ROLES, PERMISOS,
    toCents, fromCents, formatNumber, formatSoles, roundHalfUp,
    parseISODate, todayISO, addDays, addMonths, daysBetween, formatDateES,
    monthlyRate, buildSchedule, simulatePlan,
    saldoCuota, estadoCuota, moraCuota, applyPayment, recomputePlanWithPayments, reversePayment, planSummary, refinancePlan,
    ventaActiva, separacionActiva, canReserveUnit, separacionVencida,
    validateCoowners, discountCheck, calcCommission, puedeEntregar,
    filterUnits, furnitureFits, parseUnitsCSV,
    roleCan, sameCompany,
  };
}));
