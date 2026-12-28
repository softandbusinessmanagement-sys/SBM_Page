/* Datos de ejemplo del Sistema Inmobiliario SBM TECH.
   Todo es ficticio y vive en el navegador (localStorage). Números de DNI, celulares y nombres son de muestra. */
(function (root) {
  'use strict';
  const Core = root.InmobiliariaCore;
  const hoy = Core.todayISO();

  const empresas = [{
    id: 'E1', nombre: 'Inmobiliaria Valle Verde S.A.C. (demo)', marca: 'Valle Verde',
    ruc: '20600000001', telefono: '51973012326', ciudad: 'Huancayo', junin: true,
    direccion: 'Oficina de ventas: Hualhuas, Huancayo',
  }];

  const politicas = {
    diasSeparacion: 7,
    topeDescuentoPct: 5,
    teaDefaultPct: 12,
    moraMensualPct: 2,
    validezProformaDias: 5,
    comisionPct: 2.5,
    inicialMinPct: 10,
  };

  const proyectos = [
    {
      id: 'valle-verde', slug: 'valle-verde', nombre: 'Valle Verde · Hualhuas', tipo: 'lotes',
      ubicacion: 'Hualhuas, Huancayo · Junín', etapa: 'Etapa 1 · En venta', avance: 35,
      entrega: 'Títulos inscritos · entrega inmediata', telefono: '51973012326',
      descripcion: 'Lotes con servicios básicos y vía asfaltada en Hualhuas, a 15 minutos del centro de Huancayo. Puedes recorrer el frente del lote, revisar sus medidas reales y separar con S/ 1,000.',
      caracteristicas: ['Lotes de 90 a 150 m²', 'Financiamiento directo hasta 36 meses', 'Vía asfaltada y áreas verdes', 'Partida registral individual'],
      servicios: ['Agua potable y desagüe', 'Energía eléctrica y alumbrado público', 'Vía asfaltada, veredas y áreas verdes', 'Título independiente inscrito en Registros Públicos'],
      plano: { w: 1000, h: 640, calles: [{ texto: 'Calle 1', y: 232 }, { texto: 'Calle 2', y: 428 }], zonas: [{ texto: 'Mz. A', y: 32 }, { texto: 'Mz. B', y: 226 }, { texto: 'Mz. C', y: 422 }] },
    },
    {
      id: 'los-laureles', slug: 'los-laureles', nombre: 'Residencial Los Laureles', tipo: 'edificio',
      ubicacion: 'Av. Giráldez 1250, El Tambo · Huancayo', etapa: 'Preventa · Etapa A', avance: 20,
      entrega: 'Entrega estimada: diciembre 2027', telefono: '51973012326',
      descripcion: 'Departamentos de 68 m² con dos dormitorios, sala-comedor amplia, cocina independiente y acabados listos para habitar. Recorre el departamento modelo con recorrido panorámico y comprueba si tus muebles entran antes de separar.',
      caracteristicas: ['68 m² · 2 dormitorios', 'Sala-comedor de 5.20 × 4.10 m', 'Recorrido 360 con medidas', 'Crédito hipotecario o financiamiento directo'],
      acabados: ['Piso laminado en sala, comedor y dormitorios', 'Porcelanato en cocina, baño y zona de lavado', 'Cocina con muebles altos y bajos, mesada de cuarzo y extractor', 'Baño con ducha de vidrio templado y mueble de lavadero', 'Ventanas de aluminio con vidrio templado', 'Puerta principal de seguridad y citófono', 'Instalaciones de agua, luz y desagüe listas para conexión'],
      plano: { w: 1000, h: 640, pisos: [{ texto: 'Piso 4', y: 64 }, { texto: 'Piso 3', y: 190 }, { texto: 'Piso 2', y: 316 }, { texto: 'Piso 1', y: 442 }], zonas: [] },
    },
  ];

  const modelos = [{
    id: 'modelo-a', proyectoId: 'los-laureles', nombre: 'Departamento Tipo A · 68 m²',
    areaTotalM2: 68,
    ambientes: [
      { id: 'sala', nombre: 'Sala-comedor', anchoM: 5.2, profundoM: 4.1, altoM: 2.7 },
      { id: 'cocina', nombre: 'Cocina', anchoM: 3.1, profundoM: 2.4, altoM: 2.6 },
      { id: 'dormitorio', nombre: 'Dormitorio principal', anchoM: 3.8, profundoM: 3.3, altoM: 2.6 },
      { id: 'bano', nombre: 'Baño', anchoM: 2.4, profundoM: 1.8, altoM: 2.5 },
    ],
    muebles: [
      { nombre: 'Sofá de 3 cuerpos', anchoM: 2.3, profundoM: 0.9, ambienteId: 'sala' },
      { nombre: 'Mesa de comedor', anchoM: 1.4, profundoM: 0.85, ambienteId: 'sala' },
      { nombre: 'Cama de 2 plazas', anchoM: 1.5, profundoM: 1.9, ambienteId: 'dormitorio' },
      { nombre: 'Clóset', anchoM: 2.0, profundoM: 0.6, ambienteId: 'dormitorio' },
      { nombre: 'Refrigerador', anchoM: 0.7, profundoM: 0.75, ambienteId: 'cocina' },
    ],
  }];

  /* ---------- Unidades ---------- */
  const unidades = [];
  const lotesA = [
    { codigo: 'A-01', area: 90, estado: 'Disponible' }, { codigo: 'A-02', area: 100, estado: 'Disponible' },
    { codigo: 'A-03', area: 120, estado: 'Disponible' }, { codigo: 'A-04', area: 120, estado: 'Separado' },
    { codigo: 'A-05', area: 120, estado: 'Vendido' }, { codigo: 'A-06', area: 110, estado: 'Bloqueado' },
    { codigo: 'A-07', area: 100, estado: 'Disponible' }, { codigo: 'A-08', area: 90, estado: 'Disponible' },
  ];
  const lotesB = [
    { codigo: 'B-01', area: 120, estado: 'Separado' }, { codigo: 'B-02', area: 120, estado: 'Disponible' },
    { codigo: 'B-03', area: 130, estado: 'Disponible' }, { codigo: 'B-04', area: 140, estado: 'Disponible' },
    { codigo: 'B-05', area: 150, estado: 'Disponible' }, { codigo: 'B-06', area: 140, estado: 'Disponible' },
    { codigo: 'B-07', area: 130, estado: 'Disponible' }, { codigo: 'B-08', area: 120, estado: 'Disponible' },
  ];
  const lotesC = [
    { codigo: 'C-01', area: 100, estado: 'Disponible' }, { codigo: 'C-02', area: 120, estado: 'Separado' },
    { codigo: 'C-03', area: 120, estado: 'Disponible' }, { codigo: 'C-04', area: 130, estado: 'Disponible' },
    { codigo: 'C-05', area: 120, estado: 'Disponible' }, { codigo: 'C-06', area: 100, estado: 'Disponible' },
  ];
  const dimsLote = { 90: [6, 15], 100: [8, 12.5], 110: [8, 13.75], 120: [8, 15], 130: [8, 16.25], 140: [8, 17.5], 150: [10, 15] };
  const PRECIO_M2 = 37500; // centavos por m² (S/ 375.00)

  function agregarLotes(zona, y, lista) {
    lista.forEach(function (l, i) {
      const d = dimsLote[l.area] || [8, l.area / 8];
      const esA03 = l.codigo === 'A-03';
      unidades.push({
        id: l.codigo, empresaId: 'E1', proyectoId: 'valle-verde', codigo: l.codigo, tipo: 'Lote',
        zona, piso: null, areaM2: l.area, frenteM: d[0], fondoM: d[1],
        precioCents: l.area * PRECIO_M2, estado: l.estado, modeloId: null,
        rect: [44 + i * 118, y, 106, 132],
        linderos: esA03
          ? { frente: 'Calle 1', fondo: 'Área verde', izquierda: 'A-02', derecha: 'A-04' }
          : { frente: zona === 'C' ? 'Calle 2' : 'Calle 1', fondo: 'Área común', izquierda: 'Lote contiguo', derecha: 'Lote contiguo' },
        escenasTour: esA03 ? ['esc-a03-1', 'esc-a03-2'] : [],
      });
    });
  }
  agregarLotes('A', 62, lotesA);
  agregarLotes('B', 258, lotesB);
  agregarLotes('C', 454, lotesC);

  const preciosPiso = { 1: 182000, 2: 188000, 3: 194000, 4: 200000 };
  const columnas = ['A', 'B', 'C', 'D'];
  const estadosDeptos = {
    101: 'Separado', 102: 'Disponible', 103: 'Disponible', 104: 'Vendido',
    201: 'Disponible', 202: 'Bloqueado', 203: 'Disponible', 204: 'Disponible',
    301: 'Vendido', 302: 'Disponible', 303: 'Disponible', 304: 'Disponible',
    401: 'Disponible', 402: 'Disponible', 403: 'Disponible', 404: 'Disponible',
  };
  for (let piso = 4; piso >= 1; piso -= 1) {
    columnas.forEach(function (col, ci) {
      const codigo = String(piso) + String(ci + 1).padStart(1, '0');
      const codigoReal = piso * 100 + (ci + 1);
      const code = String(codigoReal);
      const precio = (preciosPiso[piso] + (ci >= 2 ? 4000 : 0)) * 100;
      unidades.push({
        id: code, empresaId: 'E1', proyectoId: 'los-laureles', codigo: code, tipo: 'Departamento',
        zona: 'Piso ' + piso, piso, areaM2: 68, frenteM: null, fondoM: null,
        precioCents: precio, estado: estadosDeptos[codigoReal] || 'Disponible', modeloId: 'modelo-a',
        rect: [128 + ci * 206, piso === 4 ? 64 : piso === 3 ? 190 : piso === 2 ? 316 : 442, 190, 104],
        linderos: null, escenasTour: null,
      });
    });
  }

  /* ---------- Escenas (recorridos) y medidas ---------- */
  const escenas = [
    {
      id: 'esc-a03-1', ambito: 'unidad', refId: 'A-03', nombre: 'Frente del lote', tipo: 'Foto referencial', panorama: 'lote', orden: 1, publicada: true,
      hotspots: [
        { id: 'h1', x: 540, y: 500, label: 'Frente 8.00 m', tipo: 'medida', valor: 'Frente a calle: 8.00 m' },
        { id: 'h2', x: 940, y: 300, label: 'Fondo 15.00 m', tipo: 'medida', valor: 'Fondo: 15.00 m' },
        { id: 'h3', x: 500, y: 360, label: 'Izquierda 15.00 m', tipo: 'medida', valor: 'Lindero izquierdo: 15.00 m (colinda con A-02)' },
        { id: 'h4', x: 1240, y: 450, label: 'Derecha 15.00 m', tipo: 'medida', valor: 'Lindero derecho: 15.00 m (colinda con A-04)' },
        { id: 'h5', x: 1240, y: 300, label: 'Ver vía principal →', tipo: 'ir', destino: 'esc-a03-2' },
      ],
    },
    {
      id: 'esc-a03-2', ambito: 'unidad', refId: 'A-03', nombre: 'Vía principal', tipo: 'Foto referencial', panorama: 'via', orden: 2, publicada: true,
      hotspots: [
        { id: 'h1', x: 420, y: 560, label: 'Vía asfaltada', tipo: 'medida', valor: 'Vía asfaltada de 8.00 m de ancho' },
        { id: 'h2', x: 1020, y: 300, label: 'Calle Los Laureles', tipo: 'medida', valor: 'Calle Los Laureles · Hualhuas' },
        { id: 'h3', x: 380, y: 220, label: '← Volver al lote', tipo: 'ir', destino: 'esc-a03-1' },
      ],
    },
    {
      id: 'esc-modelo-sala', ambito: 'modelo', refId: 'modelo-a', nombre: 'Sala-comedor', tipo: 'Foto referencial', panorama: 'sala', orden: 1, publicada: true,
      hotspots: [
        { id: 'h1', x: 500, y: 270, label: 'Ventana 2.40 × 1.60 m', tipo: 'medida', valor: 'Ventana amplia: 2.40 m × 1.60 m' },
        { id: 'h2', x: 520, y: 415, label: 'Sofá 2.30 × 0.90 m', tipo: 'mueble', valor: 'Sofá de 3 cuerpos: 2.30 m × 0.90 m' },
        { id: 'h3', x: 720, y: 520, label: 'Mesa de comedor 1.40 × 0.85 m', tipo: 'mueble', valor: 'Espacio para mesa de comedor: 1.40 m × 0.85 m (4 sillas)' },
        { id: 'h4', x: 1170, y: 500, label: 'Ambiente 5.20 × 4.10 m', tipo: 'medida', valor: 'Sala-comedor: 5.20 m de ancho × 4.10 m de fondo × 2.70 m de alto' },
        { id: 'h5', x: 820, y: 240, label: 'Ir a cocina →', tipo: 'ir', destino: 'esc-modelo-cocina' },
      ],
    },
    {
      id: 'esc-modelo-cocina', ambito: 'modelo', refId: 'modelo-a', nombre: 'Cocina', tipo: 'Foto referencial', panorama: 'cocina', orden: 2, publicada: true,
      hotspots: [
        { id: 'h1', x: 1050, y: 500, label: 'Barra 2.00 × 0.80 m', tipo: 'mueble', valor: 'Barra desayunadora: 2.00 m × 0.80 m' },
        { id: 'h2', x: 520, y: 310, label: 'Refrigerador 0.70 × 0.75 m', tipo: 'mueble', valor: 'Espacio para refrigerador: 0.70 m × 0.75 m' },
        { id: 'h3', x: 500, y: 550, label: 'Ambiente 3.10 × 2.40 m', tipo: 'medida', valor: 'Cocina: 3.10 m × 2.40 m × 2.60 m de alto' },
        { id: 'h4', x: 400, y: 600, label: '← Ir a sala', tipo: 'ir', destino: 'esc-modelo-sala' },
      ],
    },
    {
      id: 'esc-modelo-dormitorio', ambito: 'modelo', refId: 'modelo-a', nombre: 'Dormitorio principal', tipo: 'Foto referencial', panorama: 'dormitorio', orden: 3, publicada: true,
      hotspots: [
        { id: 'h1', x: 560, y: 460, label: 'Cama 1.50 × 1.90 m', tipo: 'mueble', valor: 'Cama de 2 plazas: 1.50 m × 1.90 m' },
        { id: 'h2', x: 520, y: 210, label: 'Clóset 2.00 × 0.60 m', tipo: 'mueble', valor: 'Clóset empotrado: 2.00 m × 0.60 m' },
        { id: 'h3', x: 1120, y: 250, label: 'Ventana 2.20 × 1.40 m', tipo: 'medida', valor: 'Ventana: 2.20 m × 1.40 m' },
        { id: 'h4', x: 900, y: 530, label: 'Ambiente 3.80 × 3.30 m', tipo: 'medida', valor: 'Dormitorio: 3.80 m × 3.30 m × 2.60 m de alto' },
        { id: 'h5', x: 400, y: 590, label: '← Ir a sala', tipo: 'ir', destino: 'esc-modelo-sala' },
      ],
    },
    {
      id: 'esc-modelo-bano', ambito: 'modelo', refId: 'modelo-a', nombre: 'Baño', tipo: 'Foto referencial', panorama: 'bano', orden: 4, publicada: true,
      hotspots: [
        { id: 'h1', x: 520, y: 260, label: 'Ducha 0.90 × 0.90 m', tipo: 'mueble', valor: 'Área de ducha: 0.90 m × 0.90 m' },
        { id: 'h2', x: 1120, y: 490, label: 'Lavadero 1.10 × 0.55 m', tipo: 'mueble', valor: 'Mueble de lavadero: 1.10 m × 0.55 m' },
        { id: 'h3', x: 820, y: 520, label: 'Ambiente 2.40 × 1.80 m', tipo: 'medida', valor: 'Baño: 2.40 m × 1.80 m × 2.50 m de alto' },
        { id: 'h4', x: 400, y: 580, label: '← Ir a dormitorio', tipo: 'ir', destino: 'esc-modelo-dormitorio' },
      ],
    },
  ];

  /* ---------- Planes de pago (cuotas base) ---------- */
  const planes = [];
  function crearPlan(id, ventaId, tipo, saldoCents, n, teaPct, fechaInicio) {
    const sim = Core.simulatePlan({ precioCents: saldoCents, inicialPct: 0, n, teaPct, fechaPrimera: fechaInicio });
    const plan = {
      id, ventaId, tipo, saldoCents, n, teaPct, fechaInicio, estado: 'Vigente',
      cuotaBaseCents: sim.cuotaBaseCents, totalInteresesCents: sim.totalInteresesCents,
      totalPagarCents: sim.totalPagarCents,
      cuotasBase: sim.cuotas.map((c) => Object.assign({}, c)),
    };
    planes.push(plan);
    return plan;
  }

  /* V-001: lote A-05, S/ 45,000 con inicial 20 % y saldo S/ 36,000 a 36 meses sin interés */
  const plan1 = crearPlan('PL-001', 'V-001', 'Financiamiento directo', 3600000, 36, 0, Core.addMonths(hoy, -1));
  /* V-003: dpto 301, S/ 194,000 con inicial 20 %, saldo S/ 155,200 a 24 meses TEA 10 % */
  const plan3 = crearPlan('PL-003', 'V-003', 'Financiamiento directo', 15520000, 24, 10, Core.addMonths(hoy, -2));
  /* V-002: dpto 104 con crédito hipotecario */
  crearPlan('PL-002', 'V-002', 'Crédito hipotecario', 14880000, 120, 9.5, Core.addMonths(hoy, 1));

  const cuotasPlan3 = Core.recomputePlanWithPayments(plan3.cuotasBase, [], politicas.moraMensualPct);

  const pagos = [
    { id: 'PG-001', ventaId: 'V-001', planId: 'PL-001', fecha: Core.addMonths(hoy, -1), montoCents: 100000, metodo: 'Transferencia', comprobante: 'OP-001', estado: 'Vigente' },
    { id: 'PG-002', ventaId: 'V-001', planId: 'PL-001', fecha: Core.addDays(hoy, -6), montoCents: 60000, metodo: 'Yape', comprobante: 'YP-002', estado: 'Vigente' },
    { id: 'PG-003', ventaId: 'V-003', planId: 'PL-003', fecha: plan3.fechaInicio, montoCents: plan3.cuotasBase[0].cuotaCents, metodo: 'Transferencia', comprobante: 'OP-003', estado: 'Vigente' },
    { id: 'PG-004', ventaId: 'V-003', planId: 'PL-003', fecha: Core.addDays(cuotasPlan3[1].fecha, 5), montoCents: 350000, metodo: 'Efectivo', comprobante: 'RC-004', estado: 'Vigente' },
  ];

  /* ---------- Separaciones ---------- */
  const separaciones = [
    { id: 'S-005', unidadId: 'A-05', proyectoId: 'valle-verde', asesorId: 'A1', cliente: 'Carlos Tapia', montoCents: 900000, descuentoPct: 0, fecha: Core.addDays(hoy, -44), vence: Core.addDays(hoy, -37), estado: 'Convertida', origen: 'Oficina', ventaId: 'V-001', fechaVenta: Core.addDays(hoy, -40) },
    { id: 'S-001', unidadId: 'A-04', proyectoId: 'valle-verde', asesorId: 'A1', cliente: 'Familia Quispe', montoCents: 100000, descuentoPct: 0, fecha: Core.addDays(hoy, -5), vence: Core.addDays(hoy, 2), estado: 'Activa', origen: 'Oficina' },
    { id: 'S-002', unidadId: 'B-01', proyectoId: 'valle-verde', asesorId: 'A2', cliente: 'María Rojas', montoCents: 100000, descuentoPct: 3, fecha: Core.addDays(hoy, -9), vence: Core.addDays(hoy, -2), estado: 'Activa', origen: 'Web' },
    { id: 'S-003', unidadId: 'C-02', proyectoId: 'valle-verde', asesorId: 'A2', cliente: 'Pedro Ccopa', montoCents: 100000, descuentoPct: 0, fecha: Core.addDays(hoy, -2), vence: Core.addDays(hoy, 5), estado: 'Activa', origen: 'Referido' },
    { id: 'S-004', unidadId: '101', proyectoId: 'los-laureles', asesorId: 'A1', cliente: 'Lucía Mendoza', montoCents: 200000, descuentoPct: 2, fecha: Core.addDays(hoy, -3), vence: Core.addDays(hoy, 4), estado: 'Activa', origen: 'Facebook' },
  ];

  /* ---------- Ventas ---------- */
  const ventas = [
    {
      id: 'V-001', empresaId: 'E1', unidadId: 'A-05', proyectoId: 'valle-verde', asesorId: 'A1',
      compradores: [{ nombre: 'Carlos Tapia', dni: '00000001', pct: 100 }],
      precioListaCents: 4500000, descuentoCents: 0, precioVentaCents: 4500000,
      inicialCents: 900000, fecha: Core.addDays(hoy, -40), estado: 'Vigente', entrega: 'Pendiente',
      contrato: true, separacionId: 'S-005', planId: 'PL-001', formaPago: 'Financiamiento directo',
      comisionCents: Core.calcCommission(4500000, politicas.comisionPct), comisionPagada: false, origen: 'Oficina',
    },
    {
      id: 'V-002', empresaId: 'E1', unidadId: '104', proyectoId: 'los-laureles', asesorId: 'A2',
      compradores: [{ nombre: 'Jorge Campos', dni: '00000002', pct: 60 }, { nombre: 'Rosa Ponce', dni: '00000003', pct: 40 }],
      precioListaCents: 18600000, descuentoCents: 0, precioVentaCents: 18600000,
      inicialCents: 3720000, fecha: Core.addDays(hoy, -20), estado: 'Vigente', entrega: 'Pendiente',
      contrato: true, separacionId: null, planId: 'PL-002', formaPago: 'Crédito hipotecario',
      comisionCents: Core.calcCommission(18600000, politicas.comisionPct), comisionPagada: false, origen: 'Referido',
      credito: { banco: 'BCP', montoCents: 14880000, estado: 'En evaluación', contacto: 'Mesa hipotecaria BCP · 555 0101', proximaFecha: Core.addDays(hoy, 4), observacion: 'Falta boleta de luz actualizada.' },
    },
    {
      id: 'V-003', empresaId: 'E1', unidadId: '301', proyectoId: 'los-laureles', asesorId: 'A1',
      compradores: [{ nombre: 'Daniela Soto', dni: '00000004', pct: 100 }],
      precioListaCents: 19400000, descuentoCents: 0, precioVentaCents: 19400000,
      inicialCents: 3880000, fecha: Core.addMonths(hoy, -2), estado: 'Vigente', entrega: 'Pendiente',
      contrato: true, separacionId: null, planId: 'PL-003', formaPago: 'Financiamiento directo',
      comisionCents: Core.calcCommission(19400000, politicas.comisionPct), comisionPagada: false, origen: 'Oficina',
    },
  ];

  /* ---------- Prospectos ---------- */
  const prospectos = [
    { id: 'P-001', nombre: 'Sofía Huamán', whatsapp: '999111222', origen: 'Facebook', interes: 'Lotes Valle Verde · Hualhuas', unidadId: 'A-03', proyectoId: 'valle-verde', asesorId: 'A1', estado: 'Contactado', proximaAccion: hoy, fecha: Core.addDays(hoy, -4), seguimientos: [{ fecha: Core.addDays(hoy, -2), nota: 'Pidió el plano de lotes y el precio. Le interesa el lote frente a la calle.' }] },
    { id: 'P-002', nombre: 'Jorge Campos', whatsapp: '999222333', origen: 'Referido', interes: 'Departamentos Los Laureles', unidadId: '104', proyectoId: 'los-laureles', asesorId: 'A2', estado: 'Separado', proximaAccion: Core.addDays(hoy, 3), fecha: Core.addDays(hoy, -22), seguimientos: [{ fecha: Core.addDays(hoy, -20), nota: 'Compra con crédito hipotecario, copropietaria Rosa Ponce.' }] },
    { id: 'P-003', nombre: 'María Rojas', whatsapp: '999333444', origen: 'Web', interes: 'Lotes Valle Verde · Hualhuas', unidadId: 'B-01', proyectoId: 'valle-verde', asesorId: 'A2', estado: 'Visita', proximaAccion: Core.addDays(hoy, -1), fecha: Core.addDays(hoy, -10), seguimientos: [{ fecha: Core.addDays(hoy, -8), nota: 'Visitó el lote B-01. Separación vencida: llamar para ampliar o liberar.' }] },
    { id: 'P-004', nombre: 'Familia Quispe', whatsapp: '999444555', origen: 'Oficina', interes: 'Lotes Valle Verde · Hualhuas', unidadId: 'A-04', proyectoId: 'valle-verde', asesorId: 'A1', estado: 'Separado', proximaAccion: Core.addDays(hoy, 1), fecha: Core.addDays(hoy, -6), seguimientos: [{ fecha: Core.addDays(hoy, -5), nota: 'Separó el lote A-04 con S/ 1,000. Falta definir financiamiento.' }] },
    { id: 'P-005', nombre: 'Luis Barrientos', whatsapp: '999555666', origen: 'Web', interes: 'Departamentos Los Laureles', unidadId: '203', proyectoId: 'los-laureles', asesorId: 'A2', estado: 'Nuevo', proximaAccion: Core.addDays(hoy, 1), fecha: hoy, seguimientos: [] },
    { id: 'P-006', nombre: 'Inversiones Andes', whatsapp: '999666777', origen: 'Referido', interes: 'Lotes Valle Verde · Hualhuas', unidadId: 'C-03', proyectoId: 'valle-verde', asesorId: 'A1', estado: 'Cotización', proximaAccion: Core.addDays(hoy, 2), fecha: Core.addDays(hoy, -7), seguimientos: [{ fecha: Core.addDays(hoy, -3), nota: 'Pidió proforma por dos lotes contiguos.' }] },
    { id: 'P-007', nombre: 'Daniela Soto', whatsapp: '999777888', origen: 'Facebook', interes: 'Departamentos Los Laureles', unidadId: '301', proyectoId: 'los-laureles', asesorId: 'A1', estado: 'Separado', proximaAccion: Core.addDays(hoy, 5), fecha: Core.addDays(hoy, -35), seguimientos: [{ fecha: Core.addDays(hoy, -2), nota: 'Venta firmada; coordinar entrega cuando termine el pago.' }] },
  ];

  const proformas = [{
    id: 'PR-001', codigo: 'PR-001', fecha: Core.addDays(hoy, -1), vence: Core.addDays(hoy, 4),
    unidadId: 'A-03', proyectoId: 'valle-verde', cliente: 'Sofía Huamán', asesorId: 'A1',
    descuentoPct: 0, precioListaCents: 4500000, precioVentaCents: 4500000,
    formaPago: 'Financiamiento directo', inicialPct: 20, inicialCents: 900000, saldoCents: 3600000,
    n: 36, teaPct: 12, cuotaBaseCents: 118519, totalInteresesCents: 666706, totalPagarCents: 4266706,
    estado: 'Vigente', notas: 'Precio sujeto a disponibilidad. Separación de S/ 1,000 incluida en la inicial.',
  }];

  const aprobaciones = [{
    id: 'AP-001', tipo: 'Descuento', estado: 'Pendiente',
    solicitadoPor: 'Luis Paredes', rolSolicitante: 'Asesor', fecha: Core.addDays(hoy, -1),
    detalle: { unidadId: '302', proyectoId: 'los-laureles', cliente: 'Grupo Andino', asesorId: 'A2', montoCents: 200000, dias: 7, descuentoPct: 8, extraCents: 0, mensaje: 'Cliente pide 8 % de descuento por pago al contado. Supera el tope de 5 %.' },
  }];

  const asesores = [
    { id: 'A1', nombre: 'Ana Quispe', rol: 'Asesora' },
    { id: 'A2', nombre: 'Luis Paredes', rol: 'Asesor' },
  ];

  const usuarios = [
    { id: 'U-01', nombre: 'Elena Ramos', rol: 'Gerente' },
    { id: 'U-02', nombre: 'Rosa Huamán', rol: 'Jefe de ventas' },
    { id: 'U-03', nombre: 'Miguel Torres', rol: 'Cobranza' },
    { id: 'U-04', nombre: 'Ana Quispe', rol: 'Asesor', asesorId: 'A1' },
    { id: 'U-05', nombre: 'Luis Paredes', rol: 'Asesor', asesorId: 'A2' },
    { id: 'U-06', nombre: 'SBM TECH', rol: 'Administrador SBM TECH' },
  ];

  const auditoria = [
    { id: 'AU-001', fecha: Core.addDays(hoy, -40), hora: '10:15', usuario: 'Ana Quispe', rol: 'Asesor', accion: 'Venta registrada', entidad: 'V-001 · Lote A-05', detalle: 'Precio fijado S/ 45,000.00 · plan a 36 meses.' },
    { id: 'AU-002', fecha: Core.addDays(hoy, -5), hora: '16:40', usuario: 'Ana Quispe', rol: 'Asesor', accion: 'Separación creada', entidad: 'S-001 · Lote A-04', detalle: 'S/ 1,000.00 · vence en 2 días.' },
    { id: 'AU-003', fecha: Core.addDays(hoy, -1), hora: '11:05', usuario: 'Luis Paredes', rol: 'Asesor', accion: 'Aprobación solicitada', entidad: 'AP-001 · Dpto. 302', detalle: 'Descuento de 8 % mayor al tope de 5 %.' },
  ];

  root.INMO_SEED = {
    version: 1,
    empresa: Object.assign({}, empresas[0]),
    empresas,
    politicas,
    proyectoActivo: 'valle-verde',
    proyectos, modelos, unidades, escenas, planes, pagos, separaciones, ventas, prospectos,
    proformas, aprobaciones, asesores, usuarios, auditoria,
    creditos: [],
    secuencias: { separacion: 6, venta: 4, plan: 4, pago: 5, prospecto: 8, proforma: 2, aprobacion: 2, auditoria: 4 },
  };
}(typeof globalThis === 'undefined' ? this : globalThis));
