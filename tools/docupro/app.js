(function () {
  'use strict';
  const root = document.getElementById('toolRoot');
  if (!root || !window.SBM) return;
  const { escape: esc, uid } = SBM;
  const L = window.SBMToolLogic;
  const DRAFT_KEY = 'sbm_docupro_v2';

  const F = (key, label, type = 'text', def = '', extra = {}) => ({ key, label, type, def, ...extra });

  const DOCS = {
    cotizacion: {
      label: 'Cotización', icon: 'fa-file-invoice-dollar', kicker: 'Documento comercial', title: 'Cotización',
      items: 'priced', amountKey: null,
      disclaimer: 'Documento referencial generado localmente con DOCUPRO. No constituye comprobante de pago ni factura electrónica.',
      fields: [
        F('numero', 'N.º de cotización', 'text', 'COT-001'),
        F('fecha', 'Fecha', 'date', SBM.today()),
        F('validez', 'Vigencia (días)', 'number', '15'),
        F('moneda', 'Moneda', 'select', 'PEN', { options: [['PEN', 'Soles (S/)'], ['USD', 'Dólares (US$)']] }),
        F('cliente', 'Cliente', 'text', '', { placeholder: 'Empresa o persona', required: true, full: true }),
        F('clienteId', 'RUC / DNI', 'text', '', { placeholder: 'Número de documento' }),
        F('clienteDireccion', 'Dirección', 'text', '', { placeholder: 'Dirección del cliente' }),
        F('clienteContacto', 'Contacto', 'text', '', { placeholder: 'Nombre, teléfono o correo' }),
        F('pricesIncludeTax', 'Los precios incluyen IGV', 'checkbox', true),
        F('taxRate', 'IGV (%)', 'number', '18'),
        F('descuento', 'Descuento global (%)', 'number', '0'),
        F('notas', 'Condiciones y notas', 'textarea', 'Cotización válida por el plazo indicado. Forma de pago: 50% adelanto y 50% contra entrega. Precios sujetos al alcance descrito. No incluye servicios de terceros salvo indicación expresa.', { full: true, rows: 4 }),
      ],
      build(v, data, totals) {
        const currency = v.moneda || 'PEN';
        const end = validityEnd(v.fecha, v.validez);
        return `${docHeader('Documento comercial', 'COTIZACIÓN', v.numero, v.fecha)}
          ${clientBlock(v)}
          <p><strong>Validez de la oferta:</strong> ${esc(v.validez || '15')} días${end ? ` (hasta el ${esc(end)})` : ''}.</p>
          <h2>Detalle</h2>
          ${pricedTable(totals, currency)}
          ${totalsHtml(totals, currency)}
          ${notesBlock('Condiciones', v.notas)}
          ${signsHtml([[v.cliente || 'Aceptación del cliente', 'Cliente'], [state.issuer.name.trim() || 'Emisor', 'Por la empresa']])}
          ${disclaimerHtml('DOCUPRO')}`;
      },
    },
    proforma: {
      label: 'Proforma', icon: 'fa-file-invoice', kicker: 'Documento comercial', title: 'Proforma',
      items: 'priced',
      disclaimer: 'Proforma referencial generada localmente con DOCUPRO. No constituye comprobante de pago ni garantiza disponibilidad de stock.',
      fields: [
        F('numero', 'N.º de proforma', 'text', 'PRO-001'),
        F('fecha', 'Fecha', 'date', SBM.today()),
        F('validez', 'Vigencia (días)', 'number', '30'),
        F('moneda', 'Moneda', 'select', 'PEN', { options: [['PEN', 'Soles (S/)'], ['USD', 'Dólares (US$)']] }),
        F('cliente', 'Cliente', 'text', '', { placeholder: 'Empresa o persona', required: true, full: true }),
        F('clienteId', 'RUC / DNI', 'text', '', { placeholder: 'Número de documento' }),
        F('clienteDireccion', 'Dirección', 'text', '', { placeholder: 'Dirección del cliente' }),
        F('clienteContacto', 'Contacto', 'text', '', { placeholder: 'Nombre, teléfono o correo' }),
        F('pricesIncludeTax', 'Los precios incluyen IGV', 'checkbox', true),
        F('taxRate', 'IGV (%)', 'number', '18'),
        F('descuento', 'Descuento global (%)', 'number', '0'),
        F('notas', 'Condiciones y notas', 'textarea', 'Proforma sujeta a confirmación de disponibilidad. Los precios se mantienen vigentes por el plazo indicado. No constituye comprobante de pago.', { full: true, rows: 4 }),
      ],
      build(v, data, totals) {
        const currency = v.moneda || 'PEN';
        const end = validityEnd(v.fecha, v.validez);
        return `${docHeader('Documento comercial', 'PROFORMA', v.numero, v.fecha)}
          ${clientBlock(v)}
          <p><strong>Validez de la proforma:</strong> ${esc(v.validez || '30')} días${end ? ` (hasta el ${esc(end)})` : ''}.</p>
          <h2>Detalle</h2>
          ${pricedTable(totals, currency)}
          ${totalsHtml(totals, currency)}
          ${notesBlock('Condiciones', v.notas)}
          ${signsHtml([[state.issuer.name.trim() || 'Emisor', 'Por la empresa'], [v.cliente || 'Cliente', 'Recibido conforme']])}
          ${disclaimerHtml('DOCUPRO')}`;
      },
    },
    'orden-servicio': {
      label: 'Orden de servicio', icon: 'fa-clipboard-list', kicker: 'Documento comercial', title: 'Orden de servicio',
      items: 'priced',
      disclaimer: 'Documento de coordinación generado localmente con DOCUPRO. No sustituye un contrato firmado ni un comprobante de pago.',
      fields: [
        F('numero', 'N.º de orden', 'text', 'OS-001'),
        F('fecha', 'Fecha de emisión', 'date', SBM.today()),
        F('fechaInicio', 'Inicio del servicio', 'date', SBM.today()),
        F('fechaFin', 'Fin estimado', 'date', ''),
        F('cliente', 'Cliente', 'text', '', { required: true }),
        F('clienteId', 'RUC / DNI', 'text', '', {}),
        F('clienteContacto', 'Contacto', 'text', '', {}),
        F('moneda', 'Moneda', 'select', 'PEN', { options: [['PEN', 'Soles (S/)'], ['USD', 'Dólares (US$)']] }),
        F('descripcion', 'Descripción del servicio', 'textarea', '', { full: true, rows: 3, required: true, placeholder: 'Alcance, entregables y condiciones principales del servicio.' }),
        F('pricesIncludeTax', 'Los precios incluyen IGV', 'checkbox', true),
        F('taxRate', 'IGV (%)', 'number', '18'),
        F('descuento', 'Descuento global (%)', 'number', '0'),
        F('notas', 'Condiciones y notas', 'textarea', 'El cliente confirma la ejecución del servicio descrito. Cualquier cambio de alcance se coordinará por escrito.', { full: true, rows: 3 }),
      ],
      build(v, data, totals) {
        const currency = v.moneda || 'PEN';
        const period = [v.fechaInicio ? `Inicio: ${SBM.formatDate(v.fechaInicio)}` : '', v.fechaFin ? `Fin estimado: ${SBM.formatDate(v.fechaFin)}` : ''].filter(Boolean).join(' · ');
        return `${docHeader('Documento comercial', 'ORDEN DE SERVICIO', v.numero, v.fecha)}
          ${clientBlock(v)}
          <h2>Servicio encomendado</h2>
          ${paragraphs(v.descripcion)}
          ${period ? `<p><strong>Periodo:</strong> ${esc(period)}</p>` : ''}
          <h2>Detalle económico</h2>
          ${pricedTable(totals, currency)}
          ${totalsHtml(totals, currency)}
          ${notesBlock('Condiciones', v.notas)}
          ${signsHtml([[state.issuer.name.trim() || 'Proveedor', 'Por la empresa'], [v.cliente || 'Cliente', 'Conformidad del cliente']])}
          ${disclaimerHtml('DOCUPRO')}`;
      },
    },
    'boleta-venta': {
      label: 'Boleta interna', icon: 'fa-receipt', kicker: 'Documento interno', title: 'Boleta de venta interna',
      items: 'priced',
      disclaimer: 'Borrador interno generado localmente con DOCUPRO. No reemplaza la boleta de venta electrónica ni el comprobante tributario emitido mediante SUNAT/OSE.',
      fields: [
        F('serie', 'Serie', 'text', 'B001'),
        F('numero', 'Número', 'text', '000001'),
        F('fecha', 'Fecha', 'date', SBM.today()),
        F('formaPago', 'Forma de pago', 'select', 'Efectivo', { options: [['Efectivo', 'Efectivo'], ['Yape / Plin', 'Yape / Plin'], ['Transferencia', 'Transferencia'], ['Tarjeta', 'Tarjeta']] }),
        F('cliente', 'Cliente', 'text', '', { required: true, full: true }),
        F('clienteId', 'DNI / RUC', 'text', '', {}),
        F('moneda', 'Moneda', 'select', 'PEN', { options: [['PEN', 'Soles (S/)'], ['USD', 'Dólares (US$)']] }),
        F('pricesIncludeTax', 'Los precios incluyen IGV', 'checkbox', true),
        F('taxRate', 'IGV (%)', 'number', '18'),
        F('descuento', 'Descuento global (%)', 'number', '0'),
        F('notas', 'Observaciones', 'textarea', '', { full: true, rows: 2 }),
      ],
      build(v, data, totals) {
        const currency = v.moneda || 'PEN';
        const ref = [v.serie, v.numero].filter(Boolean).join('-');
        return `<div class="doc-warning">BORRADOR INTERNO · NO VÁLIDO COMO COMPROBANTE DE PAGO ELECTRÓNICO</div>
          ${docHeader('Documento interno', 'BOLETA DE VENTA INTERNA', ref, v.fecha)}
          ${clientBlock(v)}
          <p><strong>Forma de pago:</strong> ${esc(v.formaPago || 'No indicada')}</p>
          <h2>Detalle</h2>
          ${pricedTable(totals, currency)}
          ${totalsHtml(totals, currency)}
          ${notesBlock('Observaciones', v.notas)}
          ${signsHtml([[state.issuer.name.trim() || 'Emisor', 'Por la empresa'], [v.cliente || 'Cliente', 'Recibido']])}
          ${disclaimerHtml('DOCUPRO')}`;
      },
    },
    'contrato-servicio': {
      label: 'Contrato de servicio', icon: 'fa-file-contract', kicker: 'Borrador legal', title: 'Contrato de servicio',
      items: false, amountKey: 'monto',
      disclaimer: 'Borrador orientativo generado localmente con DOCUPRO. No constituye asesoría legal ni garantiza validez jurídica; revísalo con un abogado antes de firmarlo.',
      fields: [
        F('numero', 'N.º de contrato', 'text', 'CS-001'),
        F('fecha', 'Fecha', 'date', SBM.today()),
        F('lugar', 'Lugar', 'text', 'Huancayo, Perú'),
        F('duracion', 'Plazo o duración', 'text', '3 meses'),
        F('cliente', 'Cliente (Contratante)', 'text', '', { required: true, full: true }),
        F('clienteId', 'RUC / DNI del cliente', 'text', '', {}),
        F('clienteDireccion', 'Dirección del cliente', 'text', '', { full: true }),
        F('servicio', 'Objeto del servicio', 'textarea', '', { full: true, rows: 3, required: true, placeholder: 'Describe el servicio, entregables y alcance.' }),
        F('fechaInicio', 'Fecha de inicio', 'date', SBM.today()),
        F('monto', 'Monto (antes de IGV según casilla)', 'number', '', { required: true }),
        F('moneda', 'Moneda', 'select', 'PEN', { options: [['PEN', 'Soles (S/)'], ['USD', 'Dólares (US$)']] }),
        F('incluyeIgv', 'El monto incluye IGV', 'checkbox', true),
        F('taxRate', 'IGV (%)', 'number', '18'),
        F('formaPago', 'Forma de pago', 'text', '50% adelanto y 50% contra entrega', { full: true }),
        F('obligaciones', 'Obligaciones especiales (opcional)', 'textarea', '', { full: true, rows: 3, placeholder: 'Si lo dejas vacío se usan obligaciones generales de diligencia e información.' }),
      ],
      build(v) {
        const currency = v.moneda || 'PEN';
        const amounts = contractAmounts(v, currency);
        const provider = issuerParty();
        const client = party(v.cliente, v.clienteId, v.clienteDireccion);
        const amountText = amounts
          ? `El monto pactado asciende a <strong>${SBM.money(amounts.total, currency)}</strong> (${amounts.includes ? 'IGV incluido' : 'más IGV'}). Valor de venta: ${SBM.money(amounts.net, currency)}; IGV (${amounts.rate}%): ${SBM.money(amounts.tax, currency)}.`
          : 'El monto se encuentra pendiente de definición en el formulario.';
        const ob = v.obligaciones.trim()
          ? paragraphs(v.obligaciones)
          : '<p>El Proveedor ejecutará el servicio con diligencia profesional y la experiencia necesaria para el alcance pactado. El Cliente proporcionará la información, accesos y aprobaciones oportunas, y abonará la contraprestación en los plazos acordados.</p>';
        return `${docHeader('Borrador legal', 'CONTRATO DE SERVICIO', v.numero, v.fecha)}
          <p class="doc-muted">Lugar: ${esc(v.lugar || 'Lugar, fecha')}</p>
          <h2>Primera. Partes</h2>
          <p>El presente contrato de servicios se celebra entre <strong>${esc(provider.name)}</strong>${provider.details} (en adelante, el «Proveedor») y <strong>${esc(client.name)}</strong>${client.details} (en adelante, el «Cliente»).</p>
          <h2>Segunda. Objeto del servicio</h2>
          ${paragraphs(v.servicio)}
          <h2>Tercera. Plazo</h2>
          <p>El servicio tendrá una duración estimada de <strong>${esc(v.duracion || 'según acuerdo de las partes')}</strong>${v.fechaInicio ? `, computada desde el ${esc(SBM.formatDate(v.fechaInicio))}` : ''}. Cualquier ampliación deberá acordarse por escrito.</p>
          <h2>Cuarta. Contraprestación y forma de pago</h2>
          <p>${amountText} Forma de pago: ${esc(v.formaPago || 'a convenir entre las partes')}.</p>
          <h2>Quinta. Obligaciones de las partes</h2>
          ${ob}
          <h2>Sexta. Confidencialidad y datos personales</h2>
          <p>Las partes mantendrán en reserva la información confidencial a la que accedan con ocasión del servicio y tratarán los datos personales únicamente para las finalidades vinculadas a la ejecución de este contrato, aplicando medidas razonables de seguridad.</p>
          <h2>Sétima. Terminación</h2>
          <p>El contrato puede resolverse por incumplimiento grave de las obligaciones, por acuerdo escrito de las partes o por las causales previstas en la ley. En caso de terminación, se liquidarán las prestaciones efectivamente ejecutadas.</p>
          <h2>Octava. Ley aplicable y solución de controversias</h2>
          <p>Las partes se someten a la legislación peruana y acuerdan resolver sus controversias mediante conversaciones directas y, de no alcanzar un acuerdo, ante la jurisdicción competente del domicilio del Proveedor.</p>
          ${signsHtml([[provider.name, 'Proveedor'], [client.name, 'Cliente']])}
          ${disclaimerHtml('DOCUPRO')}`;
      },
    },
    'contrato-compra-venta': {
      label: 'Compraventa', icon: 'fa-file-signature', kicker: 'Borrador legal', title: 'Contrato de compraventa',
      items: false, amountKey: 'monto',
      disclaimer: 'Borrador orientativo generado localmente con DOCUPRO. No constituye asesoría legal ni garantiza validez jurídica; revísalo con un abogado antes de firmarlo.',
      fields: [
        F('numero', 'N.º de contrato', 'text', 'CV-001'),
        F('fecha', 'Fecha', 'date', SBM.today()),
        F('lugar', 'Lugar', 'text', 'Huancayo, Perú'),
        F('comprador', 'Comprador (Adquirente)', 'text', '', { required: true, full: true }),
        F('compradorId', 'RUC / DNI del comprador', 'text', '', {}),
        F('compradorDireccion', 'Dirección del comprador', 'text', '', { full: true }),
        F('objeto', 'Objeto de la venta', 'textarea', '', { full: true, rows: 3, required: true, placeholder: 'Describe el bien, cantidad, estado y características principales.' }),
        F('monto', 'Monto total', 'number', '', { required: true }),
        F('moneda', 'Moneda', 'select', 'PEN', { options: [['PEN', 'Soles (S/)'], ['USD', 'Dólares (US$)']] }),
        F('incluyeIgv', 'El monto incluye IGV', 'checkbox', true),
        F('taxRate', 'IGV (%)', 'number', '18'),
        F('formaPago', 'Forma de pago', 'text', 'Pago único contra entrega del bien', { full: true }),
        F('entrega', 'Entrega', 'text', 'En el domicilio del comprador, a la firma del presente documento', { full: true }),
        F('condiciones', 'Condiciones especiales (opcional)', 'textarea', '', { full: true, rows: 2 }),
      ],
      build(v) {
        const currency = v.moneda || 'PEN';
        const amounts = contractAmounts(v, currency);
        const seller = issuerParty();
        const buyer = party(v.comprador, v.compradorId, v.compradorDireccion);
        const amountText = amounts
          ? `El precio total acordado es <strong>${SBM.money(amounts.total, currency)}</strong> (${amounts.includes ? 'IGV incluido' : 'más IGV'}). Valor de venta: ${SBM.money(amounts.net, currency)}; IGV (${amounts.rate}%): ${SBM.money(amounts.tax, currency)}.`
          : 'El precio se encuentra pendiente de definición en el formulario.';
        return `${docHeader('Borrador legal', 'CONTRATO DE COMPRAVENTA', v.numero, v.fecha)}
          <p class="doc-muted">Lugar: ${esc(v.lugar || 'Lugar, fecha')}</p>
          <h2>Primera. Partes</h2>
          <p>El presente contrato de compraventa se celebra entre <strong>${esc(seller.name)}</strong>${seller.details} (en adelante, el «Vendedor») y <strong>${esc(buyer.name)}</strong>${buyer.details} (en adelante, el «Comprador»).</p>
          <h2>Segunda. Objeto</h2>
          ${paragraphs(v.objeto)}
          <h2>Tercera. Precio y forma de pago</h2>
          <p>${amountText} Forma de pago: ${esc(v.formaPago || 'a convenir entre las partes')}.</p>
          <h2>Cuarta. Entrega</h2>
          <p>La entrega del bien se realizará en: ${esc(v.entrega || 'el lugar y fecha que acuerden las partes')}. Desde la entrega, el riesgo del bien corresponde al Comprador, sin perjuicio de lo pactado sobre reserva de propiedad.</p>
          <h2>Quinta. Declaraciones</h2>
          <p>El Vendedor declara ser propietario o contar con facultades suficientes para transferir el bien y que este se encuentra libre de gravámenes no informados. El Comprador declara haber revisado el bien y aceptar sus características y estado descritos.</p>
          ${v.condiciones.trim() ? `<h2>Sexta. Condiciones especiales</h2>${paragraphs(v.condiciones)}<h2>Sétima. Ley aplicable</h2>` : '<h2>Sexta. Ley aplicable</h2>'}
          <p>Las partes se someten a la legislación peruana y acuerdan resolver sus controversias de buena fe y, de no llegar a un acuerdo, ante la jurisdicción competente.</p>
          ${signsHtml([[seller.name, 'Vendedor'], [buyer.name, 'Comprador']])}
          ${disclaimerHtml('DOCUPRO')}`;
      },
    },
    'guia-remision': {
      label: 'Guía interna', icon: 'fa-truck', kicker: 'Documento administrativo', title: 'Guía de remisión interna',
      items: 'plain',
      disclaimer: 'Borrador interno generado localmente con DOCUPRO. No sustituye la guía de remisión electrónica exigida por la normativa vigente; verifica los requisitos aplicables antes de trasladar mercadería.',
      fields: [
        F('numero', 'N.º de guía', 'text', 'GR-001'),
        F('fecha', 'Fecha de traslado', 'date', SBM.today()),
        F('motivo', 'Motivo del traslado', 'select', 'Venta', { options: [['Venta', 'Venta'], ['Traslado entre almacenes', 'Traslado entre almacenes'], ['Devolución', 'Devolución'], ['Consignación', 'Consignación'], ['Otro', 'Otro']] }),
        F('destinatario', 'Destinatario', 'text', '', { required: true }),
        F('destinatarioId', 'RUC / DNI del destinatario', 'text', '', {}),
        F('origen', 'Punto de partida', 'text', '', { required: true, full: true }),
        F('destino', 'Punto de llegada', 'text', '', { required: true, full: true }),
        F('transportista', 'Transportista', 'text', '', { full: true }),
        F('conductor', 'Conductor', 'text', '', {}),
        F('placa', 'Placa del vehículo', 'text', '', {}),
        F('observaciones', 'Observaciones', 'textarea', '', { full: true, rows: 3 }),
      ],
      build(v, data) {
        return `<div class="doc-warning">BORRADOR INTERNO · NO SUSTITUYE LA GUÍA DE REMISIÓN ELECTRÓNICA</div>
          ${docHeader('Documento administrativo', 'GUÍA DE REMISIÓN INTERNA', v.numero, v.fecha)}
          <div class="doc-meta-grid">
            <div>
              <p><strong>Destinatario:</strong> ${esc(v.destinatario || '[Destinatario]')}</p>
              <p><strong>RUC / DNI:</strong> ${esc(v.destinatarioId || '—')}</p>
              <p><strong>Motivo:</strong> ${esc(v.motivo || '—')}</p>
            </div>
            <div>
              <p><strong>Origen:</strong> ${esc(v.origen || '[Punto de partida]')}</p>
              <p><strong>Destino:</strong> ${esc(v.destino || '[Punto de llegada]')}</p>
              <p><strong>Transportista:</strong> ${esc(v.transportista || '—')}</p>
              <p><strong>Conductor / Placa:</strong> ${esc([v.conductor, v.placa].filter(Boolean).join(' · ') || '—')}</p>
            </div>
          </div>
          <h2>Bienes trasladados</h2>
          ${plainItemsTable(data.items)}
          ${notesBlock('Observaciones', v.observaciones)}
          ${signsHtml([[state.issuer.name.trim() || 'Entregado por', 'Entregado por'], [v.destinatario || 'Recibido por', 'Recibido por']])}
          ${disclaimerHtml('DOCUPRO')}`;
      },
    },
    'acta-entrega': {
      label: 'Acta de entrega', icon: 'fa-file-circle-check', kicker: 'Documento administrativo', title: 'Acta de entrega',
      items: 'plain',
      disclaimer: 'Constancia interna generada localmente con DOCUPRO. No sustituye un comprobante de pago ni un documento de conformidad con efectos adicionales.',
      fields: [
        F('titulo', 'Título del acta', 'text', 'Acta de entrega de productos y servicios', { full: true }),
        F('numero', 'N.º de acta', 'text', 'ACT-001'),
        F('fecha', 'Fecha de entrega', 'date', SBM.today()),
        F('lugar', 'Lugar', 'text', 'Huancayo, Perú'),
        F('entregadoPor', 'Entregado por', 'text', '', { placeholder: 'Nombre o empresa que entrega' }),
        F('recibidoPor', 'Recibido por', 'text', '', { placeholder: 'Nombre de quien recibe', required: true }),
        F('recibidoId', 'DNI / CE de quien recibe', 'text', '', {}),
        F('observaciones', 'Observaciones', 'textarea', '', { full: true, rows: 3 }),
        F('conforme', 'Recibido en conformidad', 'checkbox', true),
      ],
      build(v, data) {
        const place = v.lugar || 'Lugar';
        const date = v.fecha ? SBM.formatDate(v.fecha) : 'fecha indicada';
        const giver = v.entregadoPor.trim() || state.issuer.name.trim() || '[Quien entrega]';
        const receiver = v.recibidoPor.trim() || '[Quien recibe]';
        return `${docHeader('Documento administrativo', (v.titulo || 'ACTA DE ENTREGA').toUpperCase(), v.numero, v.fecha)}
          <p>En <strong>${esc(place)}</strong>, con fecha <strong>${esc(date)}</strong>, <strong>${esc(giver)}</strong> hace entrega de los siguientes bienes o servicios a <strong>${esc(receiver)}</strong>${v.recibidoId ? `, identificado(a) con documento N.º ${esc(v.recibidoId)}` : ''}:</p>
          <h2>Detalle de lo entregado</h2>
          ${plainItemsTable(data.items)}
          ${notesBlock('Observaciones', v.observaciones)}
          <p>${v.conforme !== false ? 'El receptor deja constancia de haber recibido lo indicado en conformidad.' : 'El receptor deja constancia de la recepción, con las observaciones señaladas.'}</p>
          ${signsHtml([[giver, 'Entregado por'], [receiver, 'Recibido por']])}
          ${disclaimerHtml('DOCUPRO')}`;
      },
    },
  };

  const emptyItem = (plain = false) => ({ id: uid('it'), description: '', unit: 'und', quantity: '1', unitPrice: plain ? '0' : '' });

  function defaultDocData(def) {
    const values = {};
    def.fields.forEach((field) => {
      values[field.key] = field.type === 'checkbox' ? Boolean(field.def) : field.def == null ? '' : String(field.def);
    });
    return { values, items: def.items ? [emptyItem(def.items === 'plain')] : [] };
  }
  function defaultState() {
    const data = {};
    Object.entries(DOCS).forEach(([id, def]) => { data[id] = defaultDocData(def); });
    return { doc: 'cotizacion', issuer: { name: '', id: '', address: '', phone: '', email: '' }, data };
  }

  let state = defaultState();
  const saved = SBM.store.get(DRAFT_KEY, null);
  if (saved && typeof saved === 'object') {
    if (DOCS[saved.doc]) state.doc = saved.doc;
    if (saved.issuer && typeof saved.issuer === 'object') state.issuer = { ...state.issuer, ...saved.issuer };
    Object.entries(DOCS).forEach(([id, def]) => {
      const incoming = saved.data && saved.data[id];
      if (!incoming || typeof incoming !== 'object') return;
      const base = defaultDocData(def);
      if (incoming.values && typeof incoming.values === 'object') {
        def.fields.forEach((field) => {
          if (incoming.values[field.key] === undefined) return;
          base.values[field.key] = field.type === 'checkbox' ? Boolean(incoming.values[field.key]) : String(incoming.values[field.key]);
        });
      }
      if (def.items) {
        base.items = Array.isArray(incoming.items) && incoming.items.length
          ? incoming.items.map((it) => ({ ...emptyItem(def.items === 'plain'), ...it, id: it.id || uid('it') }))
          : [emptyItem(def.items === 'plain')];
      }
      state.data[id] = base;
    });
  }
  const saveDraft = SBM.debounce(() => SBM.store.set(DRAFT_KEY, state), 250);

  /* ---------- Helpers de documento ---------- */
  function validityEnd(date, days) {
    if (!date) return '';
    const n = Number(days);
    if (!Number.isFinite(n) || n <= 0) return '';
    const d = new Date(`${date}T12:00:00`);
    if (Number.isNaN(d.getTime())) return '';
    d.setDate(d.getDate() + Math.floor(n));
    return SBM.formatDate(d.toISOString().slice(0, 10));
  }
  function paragraphs(text) {
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return '<p class="doc-muted">[Completa este apartado en el formulario]</p>';
    return lines.map((line) => `<p>${esc(line)}</p>`).join('');
  }
  function notesBlock(label, text) {
    if (!String(text || '').trim()) return '';
    return `<h2>${esc(label)}</h2>${paragraphs(text)}`;
  }
  function disclaimerHtml() {
    return `<p class="doc-disclaimer">${esc(DOCS[state.doc].disclaimer)}</p>`;
  }
  function issuerHtml() {
    const info = state.issuer;
    const parts = [];
    if (info.id.trim()) parts.push(`RUC / DNI: ${esc(info.id.trim())}`);
    if (info.address.trim()) parts.push(esc(info.address.trim()));
    if (info.phone.trim()) parts.push(`Tel.: ${esc(info.phone.trim())}`);
    if (info.email.trim()) parts.push(esc(info.email.trim()));
    return `<div class="doc-issuer"><strong>${esc(info.name.trim() || '[Tu empresa o nombre]')}</strong>${parts.map((p) => `<p>${p}</p>`).join('')}</div>`;
  }
  function issuerParty() {
    const info = state.issuer;
    const details = [
      info.id.trim() ? `, identificado con RUC/DNI N.º ${esc(info.id.trim())}` : '',
      info.address.trim() ? `, con domicilio en ${esc(info.address.trim())}` : '',
    ].join('');
    return { name: info.name.trim() || '[Proveedor / Vendedor]', details };
  }
  function party(name, id, address) {
    const details = [
      id && String(id).trim() ? `, identificado(a) con RUC/DNI N.º ${esc(String(id).trim())}` : '',
      address && String(address).trim() ? `, con domicilio en ${esc(String(address).trim())}` : '',
    ].join('');
    return { name: String(name || '').trim() || '[Contraparte]', details };
  }
  function docHeader(kicker, title, ref, date) {
    return `<div class="doc-head">
      ${issuerHtml()}
      <div class="doc-title-box">
        <span class="doc-kicker">${esc(kicker)}</span>
        <h1>${esc(title)}</h1>
        ${ref ? `<p><strong>N.º</strong> ${esc(ref)}</p>` : ''}
        ${date ? `<p><strong>Fecha:</strong> ${esc(SBM.formatDate(date))}</p>` : ''}
      </div>
    </div>`;
  }
  function clientBlock(v) {
    const lines = [];
    if (v.cliente && String(v.cliente).trim()) lines.push(`<p><strong>Cliente:</strong> ${esc(v.cliente)}</p>`);
    if (v.clienteId && String(v.clienteId).trim()) lines.push(`<p><strong>RUC / DNI:</strong> ${esc(v.clienteId)}</p>`);
    if (v.clienteDireccion && String(v.clienteDireccion).trim()) lines.push(`<p><strong>Dirección:</strong> ${esc(v.clienteDireccion)}</p>`);
    if (v.clienteContacto && String(v.clienteContacto).trim()) lines.push(`<p><strong>Contacto:</strong> ${esc(v.clienteContacto)}</p>`);
    return lines.length ? `<div class="doc-client">${lines.join('')}</div>` : '';
  }
  function signsHtml(signs) {
    return `<div class="doc-signs">${signs.map(([name, role]) => `<div><span>${esc(name || role)}<small>${esc(role)}</small></span></div>`).join('')}</div>`;
  }
  function pricedTable(totals, currency) {
    if (!totals.lines.length) return '<p class="doc-muted">[Agrega al menos un concepto en el formulario]</p>';
    return `<table><thead><tr><th style="width:34px">#</th><th>Descripción</th><th style="width:58px">Und.</th><th class="num" style="width:62px">Cant.</th><th class="num" style="width:100px">P. unit.</th><th class="num" style="width:104px">Importe</th></tr></thead><tbody>
      ${totals.lines.map((line, i) => `<tr>
        <td>${i + 1}</td><td>${esc(line.description)}</td><td>${esc(line.unit || 'und')}</td>
        <td class="num">${SBM.number(line.quantity, 2)}</td><td class="num">${SBM.money(line.unitPrice, currency)}</td><td class="num">${SBM.money(line.amount, currency)}</td>
      </tr>`).join('')}
    </tbody></table>`;
  }
  function plainItemsTable(items) {
    const rows = items.filter((it) => String(it.description || '').trim() || SBM.num(it.quantity, 0) > 0);
    if (!rows.length) return '<p class="doc-muted">[Agrega al menos un bien o concepto en el formulario]</p>';
    return `<table><thead><tr><th style="width:34px">#</th><th>Descripción</th><th style="width:74px">Unidad</th><th class="num" style="width:84px">Cantidad</th></tr></thead><tbody>
      ${rows.map((it, i) => `<tr><td>${i + 1}</td><td>${esc(String(it.description || '').trim() || 'Bien o servicio')}</td><td>${esc(String(it.unit || '').trim() || 'und')}</td><td class="num">${SBM.number(SBM.num(it.quantity, 0), 2)}</td></tr>`).join('')}
    </tbody></table>`;
  }
  function totalsHtml(totals, currency) {
    const fmt = (value) => SBM.money(value, currency);
    let rows = '';
    if (totals.discountAmount > 0) {
      rows += `<tr><td>Subtotal</td><td class="num">${fmt(totals.subtotal)}</td></tr>`;
      rows += `<tr><td>Descuento (${esc(totals.globalDiscount)}%)</td><td class="num">-${fmt(totals.discountAmount)}</td></tr>`;
    }
    rows += `<tr><td>${totals.pricesIncludeTax ? 'Valor de venta (sin IGV)' : 'Subtotal'}</td><td class="num">${fmt(totals.net)}</td></tr>`;
    rows += `<tr><td>IGV (${esc(totals.taxRate)}%)</td><td class="num">${fmt(totals.tax)}</td></tr>`;
    rows += `<tr class="doc-total-row"><td>Total</td><td class="num">${fmt(totals.total)}</td></tr>`;
    return `<table class="doc-totals"><tbody>${rows}</tbody></table>
      <p class="doc-foot-note">${totals.pricesIncludeTax ? 'Los precios unitarios incluyen IGV.' : 'Los precios unitarios no incluyen IGV.'} Importes expresados en ${currency === 'USD' ? 'dólares (US$)' : 'soles (S/)'}.</p>`;
  }
  function contractAmounts(v, currency) {
    const monto = SBM.num(v.monto, 0);
    const rate = v.taxRate === '' ? 18 : SBM.num(v.taxRate, 18);
    if (!(monto > 0)) return null;
    if (v.incluyeIgv !== false) {
      const total = monto;
      const net = total / (1 + rate / 100);
      return { net, tax: total - net, total, rate, includes: true };
    }
    const net = monto;
    const tax = net * rate / 100;
    return { net, tax, total: net + tax, rate, includes: false };
  }

  function currentValues() { return state.data[state.doc].values; }
  function buildDocument(docId) {
    const def = DOCS[docId];
    const data = state.data[docId];
    const prevDoc = state.doc;
    state.doc = docId;
    let html;
    try {
      html = def.build(data.values, data, docTotalsFor(docId));
    } finally {
      state.doc = prevDoc;
    }
    return html;
  }
  function docTotalsFor(docId) {
    const def = DOCS[docId];
    const data = state.data[docId];
    if (def.items !== 'priced') return null;
    const v = data.values;
    try {
      return L.calculateDocumentTotals({
        items: data.items.map((it) => ({ description: it.description, unit: it.unit, quantity: it.quantity, unitPrice: it.unitPrice })),
        taxRate: v.taxRate === '' ? 18 : SBM.num(v.taxRate, 18),
        globalDiscount: v.descuento === '' ? 0 : SBM.num(v.descuento, 0),
        pricesIncludeTax: v.pricesIncludeTax !== false,
      });
    } catch (error) {
      return { error: error.message, lines: [], subtotal: 0, discountAmount: 0, net: 0, tax: 0, total: 0, taxRate: SBM.num(v.taxRate, 18), globalDiscount: SBM.num(v.descuento, 0), pricesIncludeTax: v.pricesIncludeTax !== false };
    }
  }

  /* ---------- Render ---------- */
  function fieldHtml(field, value) {
    const full = field.full ? ' sbm-full' : '';
    const id = `doc_${state.doc}_${field.key}`;
    if (field.type === 'checkbox') {
      return `<label class="sbm-check${full}" style="align-self:end;min-height:42px"><input type="checkbox" id="${id}" data-field="${field.key}"${value ? ' checked' : ''}> ${esc(field.label)}</label>`;
    }
    if (field.type === 'textarea') {
      return `<label class="sbm-field${full}">${esc(field.label)}${field.required ? ' *' : ''}<textarea class="sbm-textarea" id="${id}" rows="${field.rows || 3}" data-field="${field.key}" placeholder="${esc(field.placeholder || '')}">${esc(value)}</textarea></label>`;
    }
    if (field.type === 'select') {
      return `<label class="sbm-field${full}">${esc(field.label)}<select class="sbm-select" id="${id}" data-field="${field.key}">${(field.options || []).map(([val, text]) => `<option value="${esc(val)}"${String(value) === String(val) ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
    }
    return `<label class="sbm-field${full}">${esc(field.label)}${field.required ? ' *' : ''}<input class="sbm-input" id="${id}" type="${field.type}" ${field.type === 'number' ? 'inputmode="decimal" min="0" step="any"' : ''} data-field="${field.key}" value="${esc(value)}" placeholder="${esc(field.placeholder || '')}"></label>`;
  }

  function renderFields() {
    const def = DOCS[state.doc];
    const wrap = root.querySelector('#docFields');
    if (!wrap) return;
    wrap.innerHTML = def.fields.map((field) => fieldHtml(field, state.data[state.doc].values[field.key])).join('');
  }

  function renderItems() {
    const def = DOCS[state.doc];
    const wrap = root.querySelector('#docItemsWrap');
    if (!wrap) return;
    if (!def.items) { wrap.innerHTML = ''; return; }
    const priced = def.items === 'priced';
    const items = state.data[state.doc].items;
    wrap.innerHTML = `
      <div class="sbm-divider-label">${priced ? 'Ítems y conceptos' : 'Bienes o conceptos'}</div>
      <div class="sbm-table-wrap">
        <table class="sbm-table">
          <thead><tr><th>Descripción</th><th style="width:88px">Unidad</th><th class="num" style="width:98px">Cantidad</th>${priced ? '<th class="num" style="width:122px">P. unitario</th><th class="num" style="width:108px">Importe</th>' : ''}<th style="width:44px"></th></tr></thead>
          <tbody id="docItemsBody">${items.map((item, index) => itemRowHtml(item, index, priced)).join('')}</tbody>
        </table>
      </div>
      <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm sbm-mt" data-action="add-item"><i class="fa-solid fa-plus"></i> Agregar ítem</button>`;
  }

  function itemRowHtml(item, index, priced) {
    return `<tr>
      <td><input type="text" data-item-index="${index}" data-item-key="description" value="${esc(item.description)}" placeholder="Descripción del bien o servicio" aria-label="Descripción del ítem ${index + 1}"></td>
      <td><input type="text" data-item-index="${index}" data-item-key="unit" value="${esc(item.unit)}" placeholder="und" aria-label="Unidad del ítem ${index + 1}"></td>
      <td><input type="number" inputmode="decimal" min="0" step="any" data-item-index="${index}" data-item-key="quantity" value="${esc(item.quantity)}" aria-label="Cantidad del ítem ${index + 1}"></td>
      ${priced ? `<td><input type="number" inputmode="decimal" min="0" step="any" data-item-index="${index}" data-item-key="unitPrice" value="${esc(item.unitPrice)}" aria-label="Precio unitario del ítem ${index + 1}"></td>
      <td class="num" data-item-amount="${index}">${SBM.money(SBM.num(item.quantity, 0) * SBM.num(item.unitPrice, 0), currentValues().moneda || 'PEN')}</td>` : ''}
      <td><button type="button" class="sbm-mini-btn sbm-danger" data-remove-item="${index}" aria-label="Eliminar ítem ${index + 1}" title="Eliminar"><i class="fa-solid fa-trash"></i></button></td>
    </tr>`;
  }

  function updateItemAmounts() {
    const def = DOCS[state.doc];
    if (def.items !== 'priced') return;
    const items = state.data[state.doc].items;
    const currency = currentValues().moneda || 'PEN';
    items.forEach((item, index) => {
      const cell = root.querySelector(`[data-item-amount="${index}"]`);
      if (cell) cell.textContent = SBM.money(SBM.num(item.quantity, 0) * SBM.num(item.unitPrice, 0), currency);
    });
  }

  function renderPreview() {
    const def = DOCS[state.doc];
    const paper = root.querySelector('#docPaper');
    const label = root.querySelector('#docPreviewLabel');
    if (label) label.textContent = def.title;
    if (!paper) return;
    paper.innerHTML = buildDocument(state.doc);
  }

  function updateDocCards() {
    root.querySelectorAll('[data-doc]').forEach((btn) => {
      const active = btn.dataset.doc === state.doc;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function renderDocUI() {
    const def = DOCS[state.doc];
    const hint = root.querySelector('#docHint');
    if (hint) hint.textContent = `${def.title} · completa los campos y revisa la vista previa.`;
    const note = root.querySelector('#docDisclaimer');
    if (note) note.textContent = def.disclaimer;
    updateDocCards();
    renderFields();
    renderItems();
    renderPreview();
  }

  function renderShell() {
    root.innerHTML = `
      <div class="sbm-stack">
        <section class="sbm-panel">
          <div class="sbm-panel-head"><div><h2><span class="sbm-step">1</span> Elige el documento</h2><p>Cada tipo tiene su estructura, condiciones y notas propias.</p></div></div>
          <div class="sbm-cards" role="group" aria-label="Tipos de documento">
            ${Object.entries(DOCS).map(([id, d]) => `<button type="button" class="sbm-card-option${state.doc === id ? ' is-active' : ''}" data-doc="${id}" aria-pressed="${state.doc === id ? 'true' : 'false'}">
              <i class="fa-solid ${d.icon}" aria-hidden="true"></i><strong>${esc(d.label)}</strong><small>${esc(d.kicker)}</small>
            </button>`).join('')}
          </div>
        </section>

        <details class="sbm-panel">
          <summary><span>Datos de tu empresa o emisor <small>· se reutilizan en todos los documentos</small></span></summary>
          <div class="sbm-form-grid sbm-mt">
            <label class="sbm-field">Nombre o razón social<input class="sbm-input" data-issuer="name" value="${esc(state.issuer.name)}" placeholder="Ej: SBM TECH E.I.R.L."></label>
            <label class="sbm-field">RUC / DNI<input class="sbm-input" data-issuer="id" value="${esc(state.issuer.id)}" placeholder="Número de documento"></label>
            <label class="sbm-field">Dirección<input class="sbm-input" data-issuer="address" value="${esc(state.issuer.address)}" placeholder="Dirección fiscal o comercial"></label>
            <label class="sbm-field">Teléfono / WhatsApp<input class="sbm-input" data-issuer="phone" value="${esc(state.issuer.phone)}" placeholder="+51 ..."></label>
            <label class="sbm-field sbm-full">Correo<input class="sbm-input" type="email" data-issuer="email" value="${esc(state.issuer.email)}" placeholder="contacto@empresa.com"></label>
          </div>
          <p class="sbm-app-footer-note">Estos datos quedan guardados solo en este navegador y se muestran en el encabezado y en las cláusulas del documento.</p>
        </details>

        <div class="sbm-layout sbm-layout-wide">
          <section class="sbm-panel">
            <div class="sbm-panel-head"><div><h2><span class="sbm-step">2</span> Datos del documento</h2><p id="docHint"></p></div></div>
            <div id="docFields" class="sbm-form-grid"></div>
            <div id="docItemsWrap"></div>
            <p class="sbm-app-footer-note">Los campos con * son necesarios para imprimir o exportar. Revisa el borrador antes de compartirlo.</p>
          </section>
          <aside class="sbm-sticky">
            <section class="sbm-panel">
              <div class="sbm-panel-head">
                <div><h2><span class="sbm-step">3</span> Vista previa · <span id="docPreviewLabel"></span></h2><p>Formato pensado para A4.</p></div>
              </div>
              <div class="sbm-paper" id="docPaper" aria-live="polite"></div>
              <hr class="sbm-divider">
              <div class="sbm-row">
                <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-action="print"><i class="fa-solid fa-file-pdf"></i> Imprimir / PDF</button>
                <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="html"><i class="fa-solid fa-file-code"></i> HTML</button>
                <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="copy"><i class="fa-solid fa-copy"></i> Copiar texto</button>
                <span class="sbm-spacer"></span>
                <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="reset"><i class="fa-solid fa-eraser"></i> Limpiar</button>
              </div>
              <p class="sbm-app-footer-note" id="docDisclaimer">${esc(DOCS[state.doc].disclaimer)}</p>
            </section>
          </aside>
        </div>
      </div>`;
    renderDocUI();
  }

  function validationErrors() {
    const def = DOCS[state.doc];
    const data = state.data[state.doc];
    const v = data.values;
    const errors = [];
    def.fields.forEach((field) => {
      if (!field.required) return;
      const val = v[field.key];
      if (field.type === 'checkbox' ? !val : !String(val == null ? '' : val).trim()) errors.push(field.label.toLowerCase());
    });
    if (def.amountKey && !(SBM.num(v[def.amountKey], 0) > 0)) errors.push('monto mayor que cero');
    if (def.items) {
      const hasItem = data.items.some((it) => String(it.description || '').trim() || (def.items === 'priced' && (SBM.num(it.quantity, 0) > 0 || SBM.num(it.unitPrice, 0) > 0)));
      if (!hasItem) errors.push('al menos un ítem con descripción');
    }
    if (def.items === 'priced') {
      const totals = docTotalsFor(state.doc);
      if (totals.error) errors.push(totals.error);
    }
    return errors;
  }

  const DOCUMENT_CSS = `
    .doc-head{display:flex;justify-content:space-between;gap:18px;padding-bottom:12px;margin-bottom:16px;border-bottom:2px solid #0f3d56}
    .doc-issuer strong{display:block;color:#0f3d56;font-size:15px}
    .doc-issuer p,.doc-title-box p{margin:2px 0}
    .doc-title-box{text-align:right;flex:0 0 auto}
    .doc-title-box h1{margin:0 0 4px;font-size:20px;color:#0f3d56}
    .doc-kicker{display:block;color:#5a6b80;font-size:9.5px;font-weight:700;letter-spacing:.13em;text-transform:uppercase}
    .doc-client{margin:8px 0 14px}.doc-client p{margin:2px 0}
    .doc-warning{margin-bottom:14px;padding:8px 10px;border:1px solid #e7ab2f;border-radius:4px;color:#6b4a00;background:#fff8e6;font-size:11px;font-weight:600}
    .doc-signs{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:48px;text-align:center;font-size:11px}
    .doc-signs span{display:block;padding-top:5px;border-top:1px solid #586174}
    .doc-signs small{display:block;margin-top:2px;color:#5a6b80}
    .doc-totals{width:100%;max-width:330px;margin:10px 0 0 auto}
    .doc-totals td:first-child{color:#4b5c70}
    .doc-totals .doc-total-row td{color:#0f3d56;background:#f2f7fa;font-weight:700}
    .doc-totals td,.doc-totals th{padding:5px 8px}
    .doc-meta-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px 20px;margin:10px 0 12px}
    .doc-meta-grid p{margin:2px 0}
    .doc-foot-note{margin-top:8px;color:#5a6b80;font-size:11px}
    .doc-disclaimer{margin-top:18px;padding-top:8px;border-top:1px solid #d7dfe8;color:#5a6b80;font-size:10.5px}
    h1,h2{color:#0f3d56}h2{margin:14px 0 5px;font-size:13px}
    table{width:100%;border-collapse:collapse;margin:8px 0}
    th,td{padding:5px 7px;border-bottom:1px solid #dbe3ec;text-align:left;vertical-align:top}
    th{background:#f2f7fa;color:#23445c;font-size:10.5px;text-transform:uppercase;letter-spacing:.03em}
    .num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
    ul{margin:6px 0;padding-left:20px}
    @media print{@page{margin:15mm}}
  `;

  function printDoc() {
    const errors = validationErrors();
    if (errors.length) { SBM.toast(`Completa antes de imprimir: ${errors.slice(0, 2).join(', ')}.`, 'error'); return; }
    const def = DOCS[state.doc];
    const v = state.data[state.doc].values;
    const ref = [v.serie, v.numero].filter(Boolean).join('-') || v.numero || '';
    SBM.printHtml(`${def.title}${ref ? ` ${ref}` : ''}`, buildDocument(state.doc), DOCUMENT_CSS);
  }

  function downloadHtml() {
    const errors = validationErrors();
    if (errors.length) { SBM.toast(`Completa antes de descargar: ${errors.slice(0, 2).join(', ')}.`, 'error'); return; }
    const def = DOCS[state.doc];
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(def.title)} – DOCUPRO</title><style>
      *{box-sizing:border-box}body{margin:0;padding:28px;background:#eef2f7;color:#162033;font:13px/1.55 Arial,Helvetica,sans-serif}
      .print-sheet{max-width:820px;margin:0 auto;padding:36px 40px;background:#fff;border-radius:4px;box-shadow:0 12px 32px rgba(0,0,0,.14)}
      ${DOCUMENT_CSS}
      @media print{body{padding:0;background:#fff}.print-sheet{box-shadow:none;max-width:none;padding:0}}
    </style></head><body><div class="print-sheet">${buildDocument(state.doc)}</div></body></html>`;
    SBM.download(`${SBM.slugify(def.title)}-${SBM.slugify(state.data[state.doc].values.cliente || state.data[state.doc].values.comprador || state.data[state.doc].values.recibidoPor || 'documento')}.html`, html, 'text/html;charset=utf-8');
    SBM.toast('Documento descargado en HTML.', 'ok');
  }

  function copyText() {
    const paper = root.querySelector('#docPaper');
    if (paper) SBM.copy(paper.innerText, 'Texto del documento copiado.');
  }

  function refreshPreview() {
    saveDraft();
    renderPreview();
  }

  root.addEventListener('click', (event) => {
    const docBtn = event.target.closest('[data-doc]');
    if (docBtn) {
      state.doc = docBtn.dataset.doc;
      saveDraft();
      renderDocUI();
      return;
    }
    const add = event.target.closest('[data-action="add-item"]');
    if (add) {
      const def = DOCS[state.doc];
      if (state.data[state.doc].items.length >= 40) { SBM.toast('Puedes agregar hasta 40 ítems.', 'error'); return; }
      state.data[state.doc].items.push(emptyItem(def.items === 'plain'));
      saveDraft();
      renderItems();
      renderPreview();
      return;
    }
    const remove = event.target.closest('[data-remove-item]');
    if (remove) {
      const def = DOCS[state.doc];
      const index = Number(remove.dataset.removeItem);
      state.data[state.doc].items.splice(index, 1);
      if (!state.data[state.doc].items.length) state.data[state.doc].items.push(emptyItem(def.items === 'plain'));
      saveDraft();
      renderItems();
      renderPreview();
      return;
    }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    if (action.dataset.action === 'print') printDoc();
    if (action.dataset.action === 'html') downloadHtml();
    if (action.dataset.action === 'copy') copyText();
    if (action.dataset.action === 'reset') {
      if (!confirm('¿Limpiar los datos del documento actual? Los datos de tu empresa se conservan.')) return;
      const id = state.doc;
      state.data[id] = defaultDocData(DOCS[id]);
      saveDraft();
      renderDocUI();
      SBM.toast('Documento reiniciado.', 'ok');
    }
  });

  root.addEventListener('input', (event) => {
    const t = event.target;
    if (t.dataset && t.dataset.field) {
      const key = t.dataset.field;
      state.data[state.doc].values[key] = t.type === 'checkbox' ? t.checked : t.value;
      refreshPreview();
      return;
    }
    if (t.dataset && t.dataset.issuer) {
      state.issuer[t.dataset.issuer] = t.value;
      refreshPreview();
      return;
    }
    if (t.dataset && t.dataset.itemIndex !== undefined) {
      const item = state.data[state.doc].items[Number(t.dataset.itemIndex)];
      if (!item) return;
      item[t.dataset.itemKey] = t.value;
      updateItemAmounts();
      refreshPreview();
    }
  });
  root.addEventListener('change', (event) => {
    const t = event.target;
    if (t.dataset && t.dataset.field && (t.tagName === 'SELECT' || t.type === 'checkbox' || t.type === 'date')) {
      state.data[state.doc].values[t.dataset.field] = t.type === 'checkbox' ? t.checked : t.value;
      refreshPreview();
    }
  });

  renderShell();
})();
