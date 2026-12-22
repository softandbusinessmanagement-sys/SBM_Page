/* ============================================================
   ONTABLE - Logica de la interfaz
   Secciones: panel, ventas, compras, libros/PLE, resumen 621,
   configuracion (empresas y respaldos).
   ============================================================ */

let periodoActual = null;   // 'YYYYMM'
let modoNuevaEmpresa = false;
let chartTendencias = null;

document.addEventListener('DOMContentLoaded', () => {
    periodoActual = periodoDeFecha(new Date());
    initSelectores();
    setupNavegacion();
    setupFormularios();
    refrescarTodo();
});

/* ---------- utilidades ---------- */
function periodoDeFecha(d) {
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function etiquetaPeriodo(yyyymm) {
    const meses = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    return `${meses[parseInt(yyyymm.slice(4, 6), 10) - 1]} ${yyyymm.slice(0, 4)}`;
}

function hoyISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* Los nombres, series y documentos pueden venir de un respaldo importado:
   se escapan antes de insertarlos como HTML. */
function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
}

function displayStatus(elementId, type, message) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.style.display = 'block';
    el.className = `status-message ${type}`;
    el.innerHTML = `<i class="fas fa-${type === 'success' ? 'check' : type === 'error' ? 'times' : type === 'warning' ? 'exclamation-triangle' : 'info'}-circle"></i> ${escapeHtml(message)}`;
}

function descargarArchivo(nombre, contenido, mime) {
    const blob = new Blob([contenido], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    a.click();
    URL.revokeObjectURL(url);
}

function comprobantesDelPeriodo(tipo) {
    const empresa = empresaActiva();
    if (!empresa) return [];
    const datos = cargarDatos(empresa.id);
    return (datos[tipo] || []).filter(c => c.fecha && periodoDeFecha(new Date(c.fecha + 'T00:00:00')) === periodoActual);
}

/* ---------- inicializacion ---------- */
function initSelectores() {
    // tipos de comprobante
    const opcionesCPE = Object.entries(TIPO_DOC_CPE)
        .map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
    document.getElementById('v_tipoDoc').innerHTML = opcionesCPE;
    document.getElementById('c_tipoDoc').innerHTML = opcionesCPE;

    // tipos de documento de identidad
    const opcionesDoc = Object.entries(TIPO_DOC_IDENTIDAD)
        .map(([k, v]) => `<option value="${k}">${k} - ${v}</option>`).join('');
    document.getElementById('v_docTipo').innerHTML = opcionesDoc;
    document.getElementById('c_docTipo').innerHTML = opcionesDoc;
    document.getElementById('v_docTipo').value = '0';
    document.getElementById('c_docTipo').value = '6';

    // regimen
    const opcionesReg = Object.entries(REGIMENES)
        .map(([k, v]) => `<option value="${k}">${v.nombre}</option>`).join('');
    document.getElementById('e_regimen').innerHTML = opcionesReg;

    // periodos: los ultimos 24 meses
    const opcionesPeriodo = [];
    const hoy = new Date();
    for (let i = 0; i < 24; i++) {
        const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
        const p = periodoDeFecha(d);
        opcionesPeriodo.push(`<option value="${p}">${etiquetaPeriodo(p)}</option>`);
    }
    document.getElementById('periodoSelect').innerHTML = opcionesPeriodo.join('');
    document.getElementById('r_periodo').innerHTML = opcionesPeriodo.join('');
    document.getElementById('periodoSelect').value = periodoActual;
    document.getElementById('r_periodo').value = periodoActual;
}

function setupNavegacion() {
    const navLinks = document.querySelectorAll('.sidebar-nav a');
    const sections = document.querySelectorAll('.main-content .content-section');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('data-section');
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            sections.forEach(s => s.classList.toggle('active', s.id === targetId));

            if (targetId === 'libros') renderLibros();
            if (targetId === 'ventas') renderTabla('ventas');
            if (targetId === 'compras') renderTabla('compras');
            if (targetId === 'dashboard') renderDashboard();
        });
    });
}

function setupFormularios() {
    document.getElementById('periodoSelect').addEventListener('change', (e) => {
        periodoActual = e.target.value;
        refrescarTodo();
    });
    document.getElementById('r_periodo').addEventListener('change', () => {
        document.getElementById('resumenResultado').classList.add('hidden');
    });

    // preview automatico del desglose IGV en ambos formularios
    const preview = (prefix) => {
        const monto = parseFloat(document.getElementById(`${prefix}_monto`).value) || 0;
        const tipoOp = document.getElementById(`${prefix}_tipoOp`).value;
        const r = calcularImporte(tipoOp, monto, true);
        document.getElementById(`${prefix}_preview`).textContent =
            tipoOp === 'gravada'
                ? `Base S/ ${money(r.gravadas)} + IGV S/ ${money(r.igv)} = S/ ${money(r.total)}`
                : `Importe sin IGV: S/ ${money(r.total)}`;
    };
    ['v', 'c'].forEach(prefix => {
        ['monto', 'tipoOp'].forEach(campo => {
            document.getElementById(`${prefix}_${campo}`).addEventListener('input', () => preview(prefix));
        });
    });

    // auto-numeracion al elegir comprobante (solo ventas: en compras la serie
    // y el numero son los del proveedor, no los de nuestra empresa)
    const autocompletar = (prefix) => {
        const empresa = empresaActiva();
        if (!empresa) return;
        const tipoDoc = document.getElementById(`${prefix}_tipoDoc`).value;
        if (tipoDoc === '01' || tipoDoc === '03') {
            document.getElementById(`${prefix}_serie`).value = tipoDoc === '01' ? empresa.serieFactura : empresa.serieBoleta;
            document.getElementById(`${prefix}_numero`).value = tipoDoc === '01' ? empresa.correlativoFactura : empresa.correlativoBoleta;
        }
    };
    document.getElementById('v_tipoDoc').addEventListener('change', () => autocompletar('v'));

    // las notas de credito/debito referencian el comprobante que modifican
    const toggleRef = (prefix) => {
        const esNota = ['07', '08'].includes(document.getElementById(`${prefix}_tipoDoc`).value);
        document.getElementById(`${prefix}_refFields`).style.display = esNota ? '' : 'none';
    };
    ['v', 'c'].forEach(prefix => {
        document.getElementById(`${prefix}_tipoDoc`).addEventListener('change', () => toggleRef(prefix));
    });

    document.getElementById('ventaForm').addEventListener('submit', (e) => guardarComprobante(e, 'ventas'));
    document.getElementById('compraForm').addEventListener('submit', (e) => guardarComprobante(e, 'compras'));

    document.getElementById('pleVentasBtn').addEventListener('click', exportarPLE('ventas'));
    document.getElementById('pleComprasBtn').addEventListener('click', exportarPLE('compras'));
    document.getElementById('csvVentasBtn').addEventListener('click', exportarCSV('ventas'));
    document.getElementById('csvComprasBtn').addEventListener('click', exportarCSV('compras'));

    document.getElementById('calcularResumenBtn').addEventListener('click', calcularResumen621);
    document.getElementById('csvResumenBtn').addEventListener('click', exportarResumen621);

    document.getElementById('empresaSelect').addEventListener('change', (e) => {
        if (e.target.value === '__nueva') { modoNuevaEmpresa = true; return; }
        modoNuevaEmpresa = false;
        activarEmpresa(e.target.value);
        refrescarTodo();
    });
    document.getElementById('empresaForm').addEventListener('submit', guardarEmpresa);
    document.getElementById('nuevaEmpresaBtn').addEventListener('click', prepararNuevaEmpresa);
    document.getElementById('eliminarEmpresaBtn').addEventListener('click', eliminarEmpresaActiva);
    document.getElementById('exportarBtn').addEventListener('click', () => {
        descargarArchivo(`ontable-respaldo-${hoyISO()}.json`, exportarRespaldo(), 'application/json');
    });
    document.getElementById('importarInput').addEventListener('change', (e) => {
        const archivo = e.target.files[0];
        if (!archivo) return;
        const lector = new FileReader();
        lector.onload = () => {
            try {
                const n = importarRespaldo(lector.result);
                displayStatus('statusConfig', 'success', `Respaldo importado: ${n} empresa(s).`);
                refrescarTodo();
            } catch (err) {
                displayStatus('statusConfig', 'error', err.message);
            }
        };
        lector.readAsText(archivo);
        e.target.value = '';
    });

    document.getElementById('v_fecha').value = hoyISO();
    document.getElementById('c_fecha').value = hoyISO();
}

/* ---------- guardado de comprobantes ---------- */
function guardarComprobante(e, tipo) {
    e.preventDefault();
    const prefix = tipo === 'ventas' ? 'v' : 'c';
    const empresa = empresaActiva();
    if (!empresa) {
        displayStatus(`status${tipo === 'ventas' ? 'Venta' : 'Compra'}`, 'error', 'Primero crea una empresa en Configuracion.');
        return;
    }

    const tipoDoc = document.getElementById(`${prefix}_tipoDoc`).value;
    if (empresa.regimen === 'NRUS' && tipo === 'ventas' && tipoDoc === '01') {
        displayStatus('statusVenta', 'error', 'Un contribuyente del Nuevo RUS no emite facturas. Usa boletas de venta.');
        return;
    }

    const monto = parseFloat(document.getElementById(`${prefix}_monto`).value);
    const tipoOp = document.getElementById(`${prefix}_tipoOp`).value;
    const importe = calcularImporte(tipoOp, monto, true);
    const esNota = tipoDoc === '07' || tipoDoc === '08';

    agregarComprobante(empresa.id, tipo, {
        fecha: document.getElementById(`${prefix}_fecha`).value,
        tipoDoc,
        serie: document.getElementById(`${prefix}_serie`).value.trim().toUpperCase(),
        numero: parseInt(document.getElementById(`${prefix}_numero`).value, 10),
        docTipo: document.getElementById(`${prefix}_docTipo`).value,
        docNum: document.getElementById(`${prefix}_docNum`).value.trim() || '-',
        [tipo === 'ventas' ? 'cliente' : 'proveedor']: document.getElementById(tipo === 'ventas' ? 'v_cliente' : 'c_proveedor').value,
        gravadas: importe.gravadas,
        exoneradas: importe.exoneradas,
        inafectas: importe.inafectas,
        igv: importe.igv,
        total: importe.total,
        fechaDocRef: esNota ? document.getElementById(`${prefix}_refFecha`).value : '',
        tipoDocRef: esNota ? document.getElementById(`${prefix}_refTipo`).value : '',
        serieRef: esNota ? document.getElementById(`${prefix}_refSerie`).value.trim().toUpperCase() : '',
        numeroRef: esNota ? (parseInt(document.getElementById(`${prefix}_refNumero`).value, 10) || '') : ''
    });

    // avanzar correlativo solo para boletas/facturas emitidas por la empresa
    if (tipo === 'ventas' && (tipoDoc === '01' || tipoDoc === '03')) {
        siguienteCorrelativo(empresa, tipoDoc);
    }

    displayStatus(`status${tipo === 'ventas' ? 'Venta' : 'Compra'}`, 'success',
        `${TIPO_DOC_CPE[tipoDoc]} registrado(a): S/ ${money(importe.total)}`);
    e.target.reset();
    document.getElementById(`${prefix}_fecha`).value = hoyISO();
    // conservar el tipo de comprobante para que la serie y el correlativo
    // del siguiente registro se completen solos
    const tipoSelect = document.getElementById(`${prefix}_tipoDoc`);
    tipoSelect.value = tipoDoc;
    tipoSelect.dispatchEvent(new Event('change'));
    document.getElementById(`${prefix}_preview`).textContent = 'Base S/ 0.00 + IGV S/ 0.00';
    renderTabla(tipo);
}

/* ---------- tablas ---------- */
function renderTabla(tipo) {
    const body = document.getElementById(`${tipo}TableBody`);
    const lista = comprobantesDelPeriodo(tipo);
    if (lista.length === 0) {
        body.innerHTML = '<tr><td colspan="8">Sin registros en este periodo.</td></tr>';
        return;
    }
    body.innerHTML = lista.map(c => {
        const anulado = c.estado === '9';
        const nombre = tipo === 'ventas' ? c.cliente : c.proveedor;
        const acciones = anulado
            ? '<span class="badge badge-danger">Anulado</span>'
            : `<button class="btn danger-btn" data-anular="${escapeHtml(c.id)}" data-tipo="${tipo}">Anular</button>`;
        return `<tr style="${anulado ? 'opacity:.5;' : ''}">
            <td>${escapeHtml(c.fecha)}</td>
            <td>${escapeHtml(TIPO_DOC_CPE[c.tipoDoc] || c.tipoDoc)}</td>
            <td>${escapeHtml(c.serie)}-${escapeHtml(c.numero)}</td>
            <td>${escapeHtml(nombre || '-')}</td>
            <td>${money(c.gravadas)}</td>
            <td>${money(c.igv)}</td>
            <td>${money(c.total)}</td>
            <td>${acciones}</td>
        </tr>`;
    }).join('');

    body.querySelectorAll('[data-anular]').forEach(btn => {
        btn.addEventListener('click', () => {
            const empresa = empresaActiva();
            anularComprobante(empresa.id, btn.dataset.tipo, btn.dataset.anular);
            renderTabla(btn.dataset.tipo);
            displayStatus(`status${btn.dataset.tipo === 'ventas' ? 'Venta' : 'Compra'}`, 'success', 'Comprobante anulado (queda en el libro con estado 9).');
        });
    });
}

/* ---------- panel ---------- */
function renderDashboard() {
    const empresa = empresaActiva();
    if (!empresa) {
        displayStatus('statusDashboard', 'warning', 'Crea una empresa en Configuracion para empezar.');
        return;
    }
    const ventas = comprobantesDelPeriodo('ventas');
    const compras = comprobantesDelPeriodo('compras');
    const resumen = resumenTributario(empresa, ventas, compras, periodoActual, empresa.saldoAFavorIGV);

    document.getElementById('kpiVentas').textContent = `S/ ${money(resumen.ventas.gravadas + resumen.ventas.exoneradas + resumen.ventas.inafectas)}`;
    document.getElementById('kpiIgvVentas').textContent = `S/ ${money(resumen.igvVentas)}`;
    document.getElementById('kpiIgvCompras').textContent = `S/ ${money(resumen.igvCompras)}`;
    document.getElementById('kpiIgvPagar').textContent = `S/ ${money(resumen.igvPorPagar)}`;
    document.getElementById('kpiRenta').textContent = `S/ ${money(resumen.rentaMensual)}`;
    document.getElementById('kpiVencimiento').textContent = resumen.vencimiento;

    displayStatus('statusDashboard', 'info',
        `Regimen: ${(REGIMENES[empresa.regimen] || {}).nombre}. ${resumen.ventas.cantidad} venta(s) y ${resumen.compras.cantidad} compra(s) en ${etiquetaPeriodo(periodoActual)}.`);

    // grafico: ultimos 12 meses de bases de ventas y compras
    const datos = cargarDatos(empresa.id);
    const meses = [];
    const hoy = new Date();
    for (let i = 11; i >= 0; i--) {
        const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
        meses.push(periodoDeFecha(d));
    }
    const basePorMes = (lista, mes) => {
        const enMes = lista.filter(c => c.estado !== '9' && periodoDeFecha(new Date(c.fecha + 'T00:00:00')) === mes);
        const s = sumarComprobantes(enMes);
        return s.gravadas + s.exoneradas + s.inafectas;
    };
    const ctx = document.getElementById('tendenciasChart');
    if (chartTendencias) chartTendencias.destroy();
    chartTendencias = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: meses.map(m => m.slice(4, 6) + '/' + m.slice(0, 4)),
            datasets: [
                { label: 'Ventas (base)', data: meses.map(m => basePorMes(datos.ventas, m)), backgroundColor: 'rgba(0,123,255,.7)' },
                { label: 'Compras (base)', data: meses.map(m => basePorMes(datos.compras, m)), backgroundColor: 'rgba(23,162,184,.7)' }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { title: { display: true, text: 'Ventas vs Compras - ultimos 12 meses (S/)' } },
            scales: { y: { beginAtZero: true } }
        }
    });
}

/* ---------- libros ---------- */
function renderLibros() {
    const empresa = empresaActiva();
    const ventas = comprobantesDelPeriodo('ventas');
    const compras = comprobantesDelPeriodo('compras');
    document.getElementById('libroVentasBody').innerHTML = ventas.length ? ventas.map(v => `
        <tr><td>${escapeHtml(v.fecha)}</td><td>${escapeHtml(TIPO_DOC_CPE[v.tipoDoc] || v.tipoDoc)}</td><td>${escapeHtml(v.serie)}-${escapeHtml(v.numero)}</td>
        <td>${escapeHtml(v.docTipo)}-${escapeHtml(v.docNum)}</td><td>${escapeHtml(v.cliente)}</td><td>${money(v.gravadas)}</td>
        <td>${money(v.igv)}</td><td>${money(v.total)}</td>
        <td>${v.estado === '9' ? 'Anulado' : 'Activo'}</td></tr>`).join('')
        : '<tr><td colspan="9">Sin registros.</td></tr>';
    document.getElementById('libroComprasBody').innerHTML = compras.length ? compras.map(c => `
        <tr><td>${escapeHtml(c.fecha)}</td><td>${escapeHtml(TIPO_DOC_CPE[c.tipoDoc] || c.tipoDoc)}</td><td>${escapeHtml(c.serie)}-${escapeHtml(c.numero)}</td>
        <td>${escapeHtml(c.docTipo)}-${escapeHtml(c.docNum)}</td><td>${escapeHtml(c.proveedor)}</td><td>${money(c.gravadas)}</td>
        <td>${money(c.igv)}</td><td>${money(c.total)}</td>
        <td>${c.estado === '9' ? 'Anulado' : 'Activo'}</td></tr>`).join('')
        : '<tr><td colspan="9">Sin registros.</td></tr>';
    if (empresa) {
        displayStatus('statusLibros', 'info', `${etiquetaPeriodo(periodoActual)}: ${ventas.length} venta(s), ${compras.length} compra(s).`);
    }
}

function exportarPLE(tipo) {
    return () => {
        const empresa = empresaActiva();
        if (!empresa) { displayStatus('statusLibros', 'error', 'Crea una empresa primero.'); return; }
        const lista = comprobantesDelPeriodo(tipo);
        if (lista.length === 0) { displayStatus('statusLibros', 'warning', 'No hay comprobantes en este periodo.'); return; }
        const esVentas = tipo === 'ventas';
        const contenido = esVentas
            ? generarPLEVentas(empresa, lista, periodoActual)
            : generarPLECompras(empresa, lista, periodoActual);
        const libro = esVentas ? '070000' : '080000';
        descargarArchivo(pleNombreArchivo(empresa, periodoActual, libro), contenido);
        displayStatus('statusLibros', 'success', `${esVentas ? 'PLE 14.1' : 'PLE 8.1'} generado: ${lista.length} registro(s).`);
    };
}

function exportarCSV(tipo) {
    return () => {
        const empresa = empresaActiva();
        if (!empresa) { displayStatus('statusLibros', 'error', 'Crea una empresa primero.'); return; }
        const lista = comprobantesDelPeriodo(tipo);
        if (lista.length === 0) { displayStatus('statusLibros', 'warning', 'No hay comprobantes en este periodo.'); return; }
        const contenido = tipo === 'ventas'
            ? generarCSVVentas(lista, periodoActual)
            : generarCSVCompras(lista, periodoActual);
        descargarArchivo(`ontable-${tipo}-${periodoActual}.csv`, contenido, 'text/csv;charset=utf-8');
        displayStatus('statusLibros', 'success', 'CSV generado para Excel.');
    };
}

/* ---------- resumen 621 ---------- */
let ultimoResumen = null;

function calcularResumen621() {
    const empresa = empresaActiva();
    if (!empresa) { displayStatus('statusResumen', 'error', 'Crea una empresa primero.'); return; }
    const periodo = document.getElementById('r_periodo').value;
    const datos = cargarDatos(empresa.id);
    const enPeriodo = (lista) => lista.filter(c => periodoDeFecha(new Date(c.fecha + 'T00:00:00')) === periodo);
    const saldo = parseFloat(document.getElementById('r_saldo').value) || 0;
    const resumen = resumenTributario(empresa, enPeriodo(datos.ventas), enPeriodo(datos.compras), periodo, saldo);
    ultimoResumen = resumen;

    const cont = document.getElementById('resumenResultado');
    cont.classList.remove('hidden');
    const filasIgv = resumen.aplicaIGV
        ? `<tr><td>Ventas: IGV</td><td>${money(resumen.ventas.igv)}</td></tr>
                    <tr><td>Compras: IGV (credito fiscal)</td><td>${money(resumen.compras.igv)}</td></tr>
                    <tr><td>Saldo a favor anterior</td><td>${money(resumen.saldoPrevio)}</td></tr>
                    <tr><td><b>IGV por pagar</b></td><td><b>${money(resumen.igvPorPagar)}</b></td></tr>`
        : `<tr><td>IGV</td><td>Incluido en la cuota mensual del NRUS</td></tr>`;
    cont.innerHTML = `
        <h3>${etiquetaPeriodo(periodo)} - ${(REGIMENES[empresa.regimen] || {}).nombre}</h3>
        <div class="data-table-container">
            <table class="data-table">
                <thead><tr><th>Concepto</th><th>Monto (S/)</th></tr></thead>
                <tbody>
                    <tr><td>Ventas: base gravada</td><td>${money(resumen.ventas.gravadas)}</td></tr>
                    <tr><td>Ventas: exoneradas + inafectas</td><td>${money(resumen.ventas.exoneradas + resumen.ventas.inafectas)}</td></tr>
                    <tr><td>Compras: base gravada</td><td>${money(resumen.compras.gravadas)}</td></tr>
                    ${filasIgv}
                    <tr><td>${resumen.rentaMensualEtiqueta}</td><td><b>${money(resumen.rentaMensual)}</b></td></tr>
                    <tr><td><b>${resumen.aplicaIGV ? 'Total a declarar (IGV + renta)' : 'Cuota mensual estimada'}</b></td><td><b>S/ ${money(resumen.totalPagar)}</b></td></tr>
                    <tr><td>Vencimiento estimado (FV 621)</td><td>${resumen.vencimiento} <span class="badge badge-warning">estimado</span></td></tr>
                    ${resumen.aplicaIGV ? `<tr><td>Nuevo saldo a favor (proximo periodo)</td><td>${money(resumen.nuevoSaldoAFavor)}</td></tr>` : ''}
                </tbody>
            </table>
        </div>`;
    displayStatus('statusResumen', 'success', 'Resumen calculado. Verifica con tu contador antes de declarar.');
}

function exportarResumen621() {
    if (!ultimoResumen) { displayStatus('statusResumen', 'warning', 'Primero calcula el resumen.'); return; }
    const empresa = empresaActiva();
    descargarArchivo(`ontable-resumen621-${ultimoResumen.periodo}.csv`,
        generarCSVResumen621(ultimoResumen, empresa), 'text/csv;charset=utf-8');
}

/* ---------- empresas ---------- */
function poblarSelectorEmpresas() {
    const empresas = listarEmpresas();
    const sel = document.getElementById('empresaSelect');
    sel.innerHTML = empresas.length
        ? empresas.map(e => `<option value="${escapeHtml(e.id)}">${escapeHtml(e.razonSocial)} (${escapeHtml(e.ruc || 'sin RUC')})</option>`).join('')
        : '<option value="">Sin empresas</option>';
    const activa = empresaActiva();
    if (activa) sel.value = activa.id;
}

function cargarFormularioEmpresa() {
    const empresa = empresaActiva();
    document.getElementById('empresaForm').reset();
    if (empresa) {
        document.getElementById('e_razonSocial').value = empresa.razonSocial;
        document.getElementById('e_ruc').value = empresa.ruc;
        document.getElementById('e_regimen').value = empresa.regimen;
        document.getElementById('e_direccion').value = empresa.direccion || '';
        document.getElementById('e_serieBoleta').value = empresa.serieBoleta;
        document.getElementById('e_serieFactura').value = empresa.serieFactura;
    }
    actualizarInfoRegimen();
}

function actualizarInfoRegimen() {
    const regimen = document.getElementById('e_regimen').value;
    document.getElementById('regimenInfo').textContent = (REGIMENES[regimen] || {}).descripcion || '';
}

function guardarEmpresa(e) {
    e.preventDefault();
    const empresa = empresaActiva();
    const esNueva = modoNuevaEmpresa || !empresa;
    const cambios = {
        razonSocial: document.getElementById('e_razonSocial').value.trim(),
        ruc: document.getElementById('e_ruc').value.trim(),
        regimen: document.getElementById('e_regimen').value,
        direccion: document.getElementById('e_direccion').value.trim(),
        serieBoleta: document.getElementById('e_serieBoleta').value.trim() || 'B001',
        serieFactura: document.getElementById('e_serieFactura').value.trim() || 'F001'
    };
    if (esNueva) {
        agregarEmpresa(cambios);
        modoNuevaEmpresa = false;
        displayStatus('statusConfig', 'success', 'Empresa creada y activada.');
    } else {
        actualizarEmpresa(empresa.id, cambios);
        displayStatus('statusConfig', 'success', 'Empresa actualizada.');
    }
    refrescarTodo();
}

function prepararNuevaEmpresa() {
    document.getElementById('empresaForm').reset();
    modoNuevaEmpresa = true;
    displayStatus('statusConfig', 'info', 'Completa el formulario y guarda para crear una empresa nueva.');
    const sel = document.getElementById('empresaSelect');
    sel.insertAdjacentHTML('afterbegin', '<option value="__nueva" selected>-- Nueva empresa --</option>');
    sel.value = '__nueva';
}

function eliminarEmpresaActiva() {
    const empresa = empresaActiva();
    if (!empresa) return;
    if (!confirm(`Eliminar "${empresa.razonSocial}" con todas sus ventas y compras? Esta accion no se puede deshacer.`)) return;
    eliminarEmpresa(empresa.id);
    displayStatus('statusConfig', 'success', 'Empresa eliminada.');
    refrescarTodo();
}

/* ---------- refresco general ---------- */
function refrescarTodo() {
    poblarSelectorEmpresas();
    cargarFormularioEmpresa();
    renderDashboard();
    renderTabla('ventas');
    renderTabla('compras');
    renderLibros();
}

document.getElementById('e_regimen').addEventListener('change', actualizarInfoRegimen);
