// ==========================================
// EXCELPRO - Main Application JavaScript
// Suite de Herramientas para Excel y CSV
// ==========================================

// Global State
const EXCELPRO_STATE = {
    currentPlan: 'free',
    dailyOperations: 0,
    weeklyOperations: 0,
    monthlyOperations: 0,
    lastOperationDate: null,
    lastResetDate: null,
    files: [],
    currentTool: null,
    currentWorkbook: null
};

// Plan Configuration
const EXCELPRO_PLANS = {
    free: { name: 'Gratis', dailyLimit: 5, weeklyLimit: 35, monthlyLimit: 150, maxFiles: 1, maxFileSize: 5*1024*1024, premiumTools: false, price: 0 },
    basic: { name: 'Básico', dailyLimit: 50, weeklyLimit: 350, monthlyLimit: 1500, maxFiles: 3, maxFileSize: 15*1024*1024, premiumTools: false, price: 6.90 },
    premium: { name: 'Premium', dailyLimit: Infinity, weeklyLimit: Infinity, monthlyLimit: Infinity, maxFiles: 10, maxFileSize: 50*1024*1024, premiumTools: false, price: 11.90 },
    pro: { name: 'Profesional', dailyLimit: Infinity, weeklyLimit: Infinity, monthlyLimit: Infinity, maxFiles: 20, maxFileSize: 100*1024*1024, premiumTools: true, price: 19.90 }
};

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadState();
    initEventListeners();
    initCategoryFilters();
    updatePlanIndicator();
    updateStats();
    checkTodayReset();
    showNotification('success', 'Bienvenido a EXCELPRO', 'Procesamiento 100% local. Tus archivos nunca salen de tu computadora.');
    setTimeout(() => document.getElementById('loading-screen').classList.add('hidden'), 500);
});

function loadState() {
    const saved = localStorage.getItem('excelpro_state');
    if (saved) {
        try { Object.assign(EXCELPRO_STATE, JSON.parse(saved)); } catch(e) {}
    }
    if (!EXCELPRO_PLANS[EXCELPRO_STATE.currentPlan]) EXCELPRO_STATE.currentPlan = 'free';
    saveState();
}

function saveState() { localStorage.setItem('excelpro_state', JSON.stringify(EXCELPRO_STATE)); }

function checkTodayReset() {
    const today = new Date().toDateString();
    if (EXCELPRO_STATE.lastOperationDate !== today) {
        EXCELPRO_STATE.dailyOperations = 0;
        EXCELPRO_STATE.lastOperationDate = today;
        saveState();
    }
    const todayIndex = new Date().getDay();
    if (todayIndex === 1) {
        const lastWeekReset = EXCELPRO_STATE.lastResetDate ? new Date(EXCELPRO_STATE.lastResetDate).getDay() : -1;
        if (lastWeekReset !== 1) { EXCELPRO_STATE.weeklyOperations = 0; EXCELPRO_STATE.lastResetDate = new Date().toISOString(); saveState(); }
    }
    const todayDate = new Date();
    if (todayDate.getDate() === 1) {
        const lastMonthReset = EXCELPRO_STATE.lastResetDate ? new Date(EXCELPRO_STATE.lastResetDate).getDate() : -1;
        if (lastMonthReset !== 1) { EXCELPRO_STATE.monthlyOperations = 0; EXCELPRO_STATE.lastResetDate = new Date().toISOString(); saveState(); }
    }
}

function incrementOperations() {
    EXCELPRO_STATE.dailyOperations++;
    EXCELPRO_STATE.weeklyOperations++;
    EXCELPRO_STATE.monthlyOperations++;
    EXCELPRO_STATE.lastOperationDate = new Date().toDateString();
    saveState();
    updateStats();
}

function updateStats() {
    const d = document.getElementById('dailyOperations');
    const w = document.getElementById('weeklyOperations');
    const m = document.getElementById('monthlyOperations');
    const l = document.getElementById('lastReset');
    if (d) d.textContent = EXCELPRO_STATE.dailyOperations;
    if (w) w.textContent = EXCELPRO_STATE.weeklyOperations;
    if (m) m.textContent = EXCELPRO_STATE.monthlyOperations;
    if (l) l.textContent = EXCELPRO_STATE.lastResetDate ? new Date(EXCELPRO_STATE.lastResetDate).toLocaleDateString() : 'Nunca';
}

function resetStats() {
    if (!confirm('¿Reiniciar contador?')) return;
    EXCELPRO_STATE.dailyOperations = 0;
    EXCELPRO_STATE.weeklyOperations = 0;
    EXCELPRO_STATE.monthlyOperations = 0;
    EXCELPRO_STATE.lastResetDate = new Date().toISOString();
    saveState();
    updateStats();
    showNotification('success', 'Contador reiniciado', 'Estadísticas reiniciadas.');
}

function initEventListeners() {
    document.getElementById('changePlanBtn').addEventListener('click', () => document.getElementById('planModal').classList.add('active'));
    document.querySelectorAll('.category-card').forEach(card => card.addEventListener('click', () => filterTools(card.getAttribute('data-category'))));
}

function initCategoryFilters() { document.querySelector('.category-card[data-category="todos"]').classList.add('active'); }

function filterTools(category) {
    document.querySelectorAll('.category-card').forEach(c => c.classList.toggle('active', c.getAttribute('data-category') === category));
    document.querySelectorAll('.tool-card').forEach(c => c.style.display = category === 'todos' || c.getAttribute('data-category') === category ? 'block' : 'none');
}

function updatePlanIndicator() { const pi = document.getElementById('currentPlan'); if(pi) pi.textContent = EXCELPRO_PLANS[EXCELPRO_STATE.currentPlan].name; }

function closePlanModal() { document.getElementById('planModal').classList.remove('active'); }
function selectPlan(p) { EXCELPRO_STATE.currentPlan = p; saveState(); updatePlanIndicator(); closePlanModal(); showNotification('success', 'Plan seleccionado', `Ahora: ${EXCELPRO_PLANS[p].name}`); }

function getCurrentPlan() { return EXCELPRO_PLANS[EXCELPRO_STATE.currentPlan]; }

function canPerformOperation() {
    const p = getCurrentPlan();
    if (EXCELPRO_STATE.dailyOperations >= p.dailyLimit) { showNotification('warning', 'Límite diario', `Límite: ${p.dailyLimit} ops/día`); return false; }
    if (EXCELPRO_STATE.weeklyOperations >= p.weeklyLimit) { showNotification('warning', 'Límite semanal', `Límite: ${p.weeklyLimit} ops/semana`); return false; }
    if (EXCELPRO_STATE.monthlyOperations >= p.monthlyLimit) { showNotification('warning', 'Límite mensual', `Límite: ${p.monthlyLimit} ops/mes`); return false; }
    return true;
}

function checkPremium(toolId) { const premiumTools = ['validar-ruc-dni']; if (premiumTools.includes(toolId) && !getCurrentPlan().premiumTools) { showNotification('warning', 'Herramienta Premium', 'Actualiza a un plan superior.'); return false; } openTool(toolId); return true; }

function closeTool() {
    document.getElementById('toolWorkspace').classList.remove('active');
    document.body.style.overflow = 'auto';
    EXCELPRO_STATE.files = [];
    EXCELPRO_STATE.currentWorkbook = null;
}

function closeResults() { document.getElementById('resultsModal').classList.remove('active'); }

function formatFileSize(b) { if (b===0) return '0 Bytes'; const k=1024, s=['Bytes','KB','MB','GB'], i=Math.floor(Math.log(b)/Math.log(k)); return parseFloat((b/Math.pow(k,i)).toFixed(2))+' '+s[i]; }

function showNotification(type, title, message, d=5000) {
    let c = document.querySelector('.notification-container');
    if (!c) { c = document.createElement('div'); c.className = 'notification-container'; document.body.appendChild(c); }
    const icons = { success: 'fa-check-circle', warning: 'fa-exclamation-triangle', danger: 'fa-exclamation-circle', info: 'fa-info-circle' };
    const n = document.createElement('div');
    n.className = `notification notification-${type}`;
    n.innerHTML = `<i class="fas ${icons[type]} notification-icon"></i><div class="notification-message"><div class="notification-title">${title}</div><div class="notification-text">${message}</div></div><button class="notification-close" onclick="this.parentElement.style.animation='slideInRight 0.3s ease reverse';setTimeout(()=>this.parentElement.remove(),300)">&times;</button>`;
    c.appendChild(n);
    setTimeout(() => { n.style.animation = 'slideInRight 0.3s ease reverse'; setTimeout(() => n.remove(), 300); }, d);
}

function openTool(toolId) {
    if (!canPerformOperation()) return;
    EXCELPRO_STATE.currentTool = toolId;
    const ws = document.getElementById('toolWorkspace');
    const wb = document.getElementById('workspaceBody');
    const wt = document.getElementById('workspaceTitle');
    const names = {
        'unir-excel': 'Unir Excel', 'unir-csv': 'Unir CSV', 'dividir-excel': 'Dividir Excel', 'dividir-csv': 'Dividir CSV',
        'excel-a-csv': 'Excel a CSV', 'csv-a-excel': 'CSV a Excel', 'deduplicar': 'Deduplicar',
        'comparar-excel': 'Comparar Excel', 'comparar-csv': 'Comparar CSV', 'limpiar-datos': 'Limpiar Datos',
        'estadisticas': 'Estadísticas', 'validar-ruc-dni': 'Validar RUC/DNI'
    };
    wt.innerHTML = `<i class="fas fa-cog"></i> ${names[toolId] || toolId}`;
    wb.innerHTML = '';
    switch(toolId) {
        case 'unir-excel': loadUnirExcelTool(wb); break;
        case 'unir-csv': loadUnirCSVTool(wb); break;
        case 'dividir-excel': loadDividirExcelTool(wb); break;
        case 'dividir-csv': loadDividirCSVTool(wb); break;
        case 'excel-a-csv': loadExcelToCSVTool(wb); break;
        case 'csv-a-excel': loadCSVToExcelTool(wb); break;
        case 'deduplicar': loadDeduplicarTool(wb); break;
        case 'comparar-excel': loadCompararExcelTool(wb); break;
        case 'comparar-csv': loadCompararCSVTool(wb); break;
        case 'limpiar-datos': loadLimpiarDatosTool(wb); break;
        case 'estadisticas': loadEstadisticasTool(wb); break;
        case 'validar-ruc-dni': loadValidarRucDniTool(wb); break;
    }
    ws.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function createFileUploadArea(parent, options = {}) {
    const { accept = '.xlsx,.xls,.csv', multiple = true, onFilesSelected = null, maxFiles = null } = options;
    const area = document.createElement('div');
    area.className = 'file-upload-area';
    const inputId = 'fileInput-' + Math.random().toString(36).substr(2, 9);
    area.innerHTML = `<i class="fas fa-cloud-upload-alt"></i><h3>Arrastrar archivos aquí</h3><p>${accept.includes('.xlsx')?'Archivos Excel (.xlsx, .xls)':'CSV (.csv)'}</p><p class="file-limit">${maxFiles?'Máximo: '+maxFiles+' archivos':'Tamaño máximo: '+formatFileSize(getCurrentPlan().maxFileSize)}</p><input type="file" id="${inputId}" accept="${accept}" ${multiple?'multiple':''} class="file-upload-input"><button class="btn btn-ghost btn-sm" onclick="document.getElementById('${inputId}').click()"><i class="fas fa-folder-open"></i> Seleccionar archivos</button>`;
    parent.appendChild(area);
    const input = document.getElementById(inputId);
    const plan = getCurrentPlan();
    area.addEventListener('dragover', e => { e.preventDefault(); area.classList.add('dragover'); });
    area.addEventListener('dragleave', () => area.classList.remove('dragover'));
    area.addEventListener('drop', e => { e.preventDefault(); area.classList.remove('dragover'); handleFiles(e.dataTransfer.files, onFilesSelected, maxFiles, plan.maxFileSize); });
    input.addEventListener('change', e => handleFiles(e.target.files, onFilesSelected, maxFiles, plan.maxFileSize));
    return area;
}

function handleFiles(files, onFilesSelected, maxFiles, maxFileSize) {
    const plan = getCurrentPlan();
    const valid = []; const errors = [];
    for (let i = 0; i < files.length; i++) {
        const f = files[i];
        if (maxFiles && EXCELPRO_STATE.files.length + valid.length >= maxFiles) { errors.push(`Máximo ${maxFiles} archivos`); break; }
        if (f.size > maxFileSize) { errors.push(`"${f.name}" excede ${formatFileSize(maxFileSize)}`); continue; }
        const ext = f.name.split('.').pop().toLowerCase();
        if (!['xlsx','xls','csv'].includes(ext)) { errors.push(`"${f.name}" no es Excel o CSV`); continue; }
        valid.push(f);
    }
    if (errors.length > 0) showNotification('danger', 'Error', errors.join(' '));
    if (valid.length > 0) { EXCELPRO_STATE.files = [...EXCELPRO_STATE.files, ...valid]; if(onFilesSelected) onFilesSelected(valid); showNotification('success', 'Archivos cargados', `${valid.length} archivo(s) cargado(s)`); }
}

function createFileList(parent) { const fl = document.createElement('div'); fl.className = 'files-list'; fl.id = 'filesList'; parent.appendChild(fl); return fl; }

function updateFileList() {
    const fl = document.getElementById('filesList'); if(!fl) return;
    fl.innerHTML = '';
    EXCELPRO_STATE.files.forEach((f, i) => {
        const item = document.createElement('div');
        item.className = 'file-item';
        item.innerHTML = `<i class="fas fa-file-excel"></i><div class="file-item-info"><div class="file-item-name">${f.name}</div><div class="file-item-size">${formatFileSize(f.size)}</div></div><button class="file-item-remove" onclick="removeFile(${i})"><i class="fas fa-times"></i></button>`;
        fl.appendChild(item);
    });
}

function removeFile(index) { EXCELPRO_STATE.files.splice(index, 1); updateFileList(); }

function loadWorkbookFromFile(file) { return new Promise((resolve, reject) => { try { const r = new FileReader(); r.onload = e => { const d = new Uint8Array(e.target.result); const w = XLSX.read(d, {type:'array'}); resolve(w); }; r.onerror = reject; r.readAsArrayBuffer(file); } catch(e) { reject(e); } }); }

function getSheetJSON(wb, name) { return XLSX.utils.sheet_to_json(wb.Sheets[name], {header:1}); }

function createWorkbookFromSheets(sheets, names) { const wb = XLSX.utils.book_new(); names.forEach((n,i) => { const ws = XLSX.utils.aoa_to_sheet(sheets[i]); XLSX.utils.book_append_sheet(wb, ws, n); }); return wb; }

function downloadWorkbook(wb, name='resultado.xlsx') { XLSX.writeFile(wb, name); incrementOperations(); }

function downloadCSV(data, name='resultado.csv') {
    const csv = data.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], {type:'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
    incrementOperations();
}

function loadUnirExcelTool(parent) {
    parent.innerHTML = `<div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-file-excel"></i> Archivos Excel</h3><p class="workspace-description">Combina múltiples archivos en uno solo.</p><div id="uploadArea"></div></div><div class="workspace-section"><div id="filesContainer"></div></div><div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-cog"></i> Opciones</h3><div class="form-row"><div class="form-group"><label class="form-label">Incluir encabezados</label><div class="form-checkbox"><input type="checkbox" id="includeHeadersUnir" checked><label for="includeHeadersUnir">Sí</label></div></div><div class="form-group"><label class="form-label">Hoja de destino</label><input type="text" id="targetSheetName" class="form-input" value="Resultado"></div></div></div><div class="workspace-actions"><button class="btn btn-ghost" onclick="closeTool()"><i class="fas fa-times"></i> Cancelar</button><button class="btn btn-primary" onclick="performUnirExcel()" id="unirBtn"><i class="fas fa-merge"></i> Unir</button></div>`;
    createFileUploadArea(document.getElementById('uploadArea'),{accept:'.xlsx,.xls',multiple:true,onFilesSelected:updateFileList});
    createFileList(document.getElementById('filesContainer'));
}

async function performUnirExcel() {
    const includeHeaders = document.getElementById('includeHeadersUnir').checked;
    const targetName = document.getElementById('targetSheetName').value || 'Resultado';
    const btn = document.getElementById('unirBtn');
    if (EXCELPRO_STATE.files.length === 0) { showNotification('warning','No hay archivos','Selecciona archivos'); return; }
    btn.disabled = true;
    try {
        const allData = [];
        for (let i = 0; i < EXCELPRO_STATE.files.length; i++) {
            const wb = await loadWorkbookFromFile(EXCELPRO_STATE.files[i]);
            const sheetData = getSheetJSON(wb, wb.SheetNames[0]);
            if (includeHeaders && i > 0 && sheetData.length > 0) allData.push(...sheetData.slice(1));
            else allData.push(...sheetData);
        }
        const newWb = XLSX.utils.book_new();
        const newWs = XLSX.utils.aoa_to_sheet(allData);
        XLSX.utils.book_append_sheet(newWb, newWs, targetName);
        downloadWorkbook(newWb, `unidos_${EXCELPRO_STATE.files.length}_archivos.xlsx`);
        closeTool(); showNotification('success','¡Éxito!',`${EXCELPRO_STATE.files.length} archivos unidos.`);
    } catch(e) { showNotification('danger','Error',e.message); } finally { btn.disabled = false; }
}

function loadUnirCSVTool(parent) {
    parent.innerHTML = `<div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-file-csv"></i> Archivos CSV</h3><p class="workspace-description">Combina múltiples archivos CSV en uno.</p><div id="uploadAreaCSV"></div></div><div class="workspace-section"><div id="filesContainerCSV"></div></div><div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-cog"></i> Opciones</h3><div class="form-row"><div class="form-group"><label class="form-label">Delimitador</label><select id="csvDelimiter" class="form-select"><option value=",">Coma</option><option value=";">Punto y coma</option><option value="\t">Tabulador</option></select></div><div class="form-group"><label class="form-label">Incluir encabezados</label><div class="form-checkbox"><input type="checkbox" id="includeHeadersCSV" checked><label for="includeHeadersCSV">Sí</label></div></div></div></div><div class="workspace-actions"><button class="btn btn-ghost" onclick="closeTool()"><i class="fas fa-times"></i> Cancelar</button><button class="btn btn-primary" onclick="performUnirCSV()"><i class="fas fa-merge"></i> Unir CSV</button></div>`;
    createFileUploadArea(document.getElementById('uploadAreaCSV'),{accept:'.csv',multiple:true,onFilesSelected:updateFileList});
    createFileList(document.getElementById('filesContainerCSV'));
}

async function performUnirCSV() {
    const delimiter = document.getElementById('csvDelimiter').value;
    const includeHeaders = document.getElementById('includeHeadersCSV').checked;
    if (EXCELPRO_STATE.files.length === 0) { showNotification('warning','No hay archivos','Selecciona CSV'); return; }
    try {
        const allData = [];
        for (const f of EXCELPRO_STATE.files) {
            const r = new FileReader(); await new Promise(resolve => { r.onload = e => { const rows = e.target.result.split('\n').filter(r=>r.trim()!==''); const parsed = rows.map(row=>row.split(delimiter).map(c=>c.trim())); if (!includeHeaders && allData.length>0 && parsed.length>0) allData.push(...parsed.slice(1)); else allData.push(...parsed); resolve(); }; r.readAsText(f); });
        }
        downloadCSV(allData, `unidos_${EXCELPRO_STATE.files.length}_csv.csv`); closeTool(); showNotification('success','¡Éxito!',`${EXCELPRO_STATE.files.length} CSV unidos.`);
    } catch(e) { showNotification('danger','Error',e.message); }
}

function loadDividirExcelTool(parent) {
    parent.innerHTML = `<div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-file-excel"></i> Archivo Excel</h3><p class="workspace-description">Divide un archivo en múltiples.</p><div id="uploadAreaDiv"></div></div><div class="workspace-section"><div id="filesContainerDiv"></div></div><div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-cog"></i> Opciones</h3><div class="form-row"><div class="form-group"><label class="form-label">Método</label><select id="divideMethod" class="form-select" onchange="updateDivideOptions()"><option value="sheets">Por hojas</option><option value="rows">Por filas</option></select></div><div class="form-group" id="divSheets"><label class="form-label">Hojas</label><div id="sheetsContainer"></div></div><div class="form-group" id="divRows" style="display:none"><label class="form-label">Filas/archivo</label><input type="number" id="rowsPerFile" class="form-input" value="1000"></div></div></div><div class="workspace-actions"><button class="btn btn-ghost" onclick="closeTool()"><i class="fas fa-times"></i> Cancelar</button><button class="btn btn-primary" onclick="performDividirExcel()"><i class="fas fa-split"></i> Dividir</button></div>`;
    createFileUploadArea(document.getElementById('uploadAreaDiv'),{accept:'.xlsx,.xls',multiple:false,onFilesSelected:async()=>{ updateFileList(); if(EXCELPRO_STATE.files.length>0) { const wb=await loadWorkbookFromFile(EXCELPRO_STATE.files[0]); const sc=document.getElementById('sheetsContainer'); sc.innerHTML=''; wb.SheetNames.forEach(sn=>{ const d=document.createElement('div'); d.className='form-checkbox'; d.innerHTML=`<input type="checkbox" id="sh_${sn}" checked><label for="sh_${sn}">${sn}</label>`; sc.appendChild(d); }); }}});
    createFileList(document.getElementById('filesContainerDiv'));
}

function updateDivideOptions() { const m=document.getElementById('divideMethod').value; document.getElementById('divSheets').style.display=m==='sheets'?'block':'none'; document.getElementById('divRows').style.display=m==='rows'?'block':'none'; }

async function performDividirExcel() {
    const method = document.getElementById('divideMethod').value;
    if (EXCELPRO_STATE.files.length === 0) { showNotification('warning','No hay archivo','Selecciona Excel'); return; }
    try {
        const wb = await loadWorkbookFromFile(EXCELPRO_STATE.files[0]);
        if (method==='sheets') {
            const sheets=[]; document.querySelectorAll('#sheetsContainer input:checked').forEach(cb=>{ if(cb.checked) sheets.push(cb.id.replace('sh_','')) });
            if (sheets.length===0) { showNotification('warning','No hay hojas','Selecciona al menos una'); return; }
            sheets.forEach(sn=>{ const newWb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(newWb,wb.Sheets[sn],sn); downloadWorkbook(newWb,`Hoja_${sn}.xlsx`); });
        } else {
            const rows=parseInt(document.getElementById('rowsPerFile').value)||1000; const data=getSheetJSON(wb,wb.SheetNames[0]);
            if (data.length===0) { showNotification('warning','Hoja vacía','No hay datos'); return; }
            const chunks=[]; for(let i=0;i<data.length;i+=rows) chunks.push(data.slice(i,i+rows));
            chunks.forEach((c,i)=>{ const newWb=XLSX.utils.book_new(); const ws=XLSX.utils.aoa_to_sheet(c); XLSX.utils.book_append_sheet(newWb,ws,wb.SheetNames[0]); downloadWorkbook(newWb,`Parte_${i+1}_${rows}filas.xlsx`); });
        }
        closeTool(); showNotification('success','¡Éxito!','Archivo dividido.');
    } catch(e) { showNotification('danger','Error',e.message); }
}

function loadDividirCSVTool(parent) {
    parent.innerHTML = `<div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-file-csv"></i> Archivo CSV</h3><p class="workspace-description">Divide un CSV en múltiples archivos.</p><div id="uploadAreaDivCSV"></div></div><div class="workspace-section"><div id="filesContainerDivCSV"></div></div><div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-cog"></i> Opciones</h3><div class="form-row"><div class="form-group"><label class="form-label">Filas/archivo</label><input type="number" id="csvRowsPerFile" class="form-input" value="1000"></div><div class="form-group"><label class="form-label">Incluir encabezados</label><div class="form-checkbox"><input type="checkbox" id="csvIncHeaders" checked><label for="csvIncHeaders">Sí</label></div></div></div></div><div class="workspace-actions"><button class="btn btn-ghost" onclick="closeTool()"><i class="fas fa-times"></i> Cancelar</button><button class="btn btn-primary" onclick="performDividirCSV()"><i class="fas fa-split"></i> Dividir</button></div>`;
    createFileUploadArea(document.getElementById('uploadAreaDivCSV'),{accept:'.csv',multiple:false,onFilesSelected:updateFileList});
    createFileList(document.getElementById('filesContainerDivCSV'));
}

async function performDividirCSV() {
    const rows=parseInt(document.getElementById('csvRowsPerFile').value)||1000; const includeHeaders=document.getElementById('csvIncHeaders').checked;
    if (EXCELPRO_STATE.files.length===0) { showNotification('warning','No hay archivo','Selecciona CSV'); return; }
    try {
        const f=EXCELPRO_STATE.files[0]; const r=new FileReader(); await new Promise(resolve=>{ r.onload=e=>{ const content=e.target.result; const rows=content.split('\n').filter(r=>r.trim()!==''); if(rows.length===0){ showNotification('warning','Vacío','Sin datos'); resolve(); return; }
        const chunks=[]; for(let i=0;i<rows.length;i+=rows) { let chunk=rows.slice(i,i+rows); if(includeHeaders && i>0 && rows.length>0) chunk.unshift(rows[0]); chunks.push(chunk); }
        chunks.forEach((c,i)=>downloadCSV(c.map(row=>row.split(',')),`Parte_${i+1}_${rows}filas.csv`)); closeTool(); showNotification('success','¡Éxito!',`Dividido en ${chunks.length} partes.`); resolve(); }; r.readAsText(f); });
    } catch(e) { showNotification('danger','Error',e.message); }
}

function loadExcelToCSVTool(parent) {
    parent.innerHTML = `<div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-file-excel"></i> Archivos Excel</h3><p class="workspace-description">Convierte Excel a CSV.</p><div id="uploadAreaETC"></div></div><div class="workspace-section"><div id="filesContainerETC"></div></div><div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-cog"></i> Opciones</h3><div class="form-row"><div class="form-group"><label class="form-label">Delimitador</label><select id="etcDelim" class="form-select"><option value=",">Coma</option><option value=";">Punto y coma</option><option value="\t">Tabulador</option></select></div><div class="form-group"><label class="form-label">Todas las hojas</label><div class="form-checkbox"><input type="checkbox" id="etcAllSheets" checked><label for="etcAllSheets">Sí</label></div></div></div></div><div class="workspace-actions"><button class="btn btn-ghost" onclick="closeTool()"><i class="fas fa-times"></i> Cancelar</button><button class="btn btn-primary" onclick="performExcelToCSV()"><i class="fas fa-exchange-alt"></i> Convertir</button></div>`;
    createFileUploadArea(document.getElementById('uploadAreaETC'),{accept:'.xlsx,.xls',multiple:true,onFilesSelected:updateFileList});
    createFileList(document.getElementById('filesContainerETC'));
}

async function performExcelToCSV() {
    const delim=document.getElementById('etcDelim').value; const allSheets=document.getElementById('etcAllSheets').checked;
    if (EXCELPRO_STATE.files.length===0) { showNotification('warning','No hay archivos','Selecciona Excel'); return; }
    try {
        for (const f of EXCELPRO_STATE.files) { const wb=await loadWorkbookFromFile(f); if(allSheets) { for(const sn of wb.SheetNames) { const data=getSheetJSON(wb,sn); downloadCSV(data,`${f.name.replace('.xlsx','').replace('.xls','')}_${sn}.csv`); } } else { const data=getSheetJSON(wb,wb.SheetNames[0]); downloadCSV(data,`${f.name.replace('.xlsx','').replace('.xls','')}.csv`); } }
        closeTool(); showNotification('success','¡Éxito!','Convertido a CSV.');
    } catch(e) { showNotification('danger','Error',e.message); }
}

function loadCSVToExcelTool(parent) {
    parent.innerHTML = `<div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-file-csv"></i> Archivos CSV</h3><p class="workspace-description">Convierte CSV a Excel.</p><div id="uploadAreaCTE"></div></div><div class="workspace-section"><div id="filesContainerCTE"></div></div><div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-cog"></i> Opciones</h3><div class="form-row"><div class="form-group"><label class="form-label">Delimitador</label><select id="cteDelim" class="form-select"><option value=",">Coma</option><option value=";">Punto y coma</option><option value="\t">Tabulador</option></select></div><div class="form-group"><label class="form-label">Nombre hoja</label><input type="text" id="cteSheetName" class="form-input" value="Datos"></div></div></div><div class="workspace-actions"><button class="btn btn-ghost" onclick="closeTool()"><i class="fas fa-times"></i> Cancelar</button><button class="btn btn-primary" onclick="performCSVToExcel()"><i class="fas fa-exchange-alt"></i> Convertir</button></div>`;
    createFileUploadArea(document.getElementById('uploadAreaCTE'),{accept:'.csv',multiple:true,onFilesSelected:updateFileList});
    createFileList(document.getElementById('filesContainerCTE'));
}

async function performCSVToExcel() {
    const delim=document.getElementById('cteDelim').value; const sheetName=document.getElementById('cteSheetName').value||'Datos';
    if (EXCELPRO_STATE.files.length===0) { showNotification('warning','No hay archivos','Selecciona CSV'); return; }
    try {
        const sheets=[]; const names=[];
        for (const f of EXCELPRO_STATE.files) { await new Promise(resolve=>{ const r=new FileReader(); r.onload=e=>{ const rows=e.target.result.split('\n').filter(r=>r.trim()!=='').map(r=>r.split(delim).map(c=>c.trim())); sheets.push(rows); names.push(f.name.replace('.csv','')); resolve(); }; r.readAsText(f); }); }
        const wb=createWorkbookFromSheets(sheets,names); downloadWorkbook(wb,`convertidos_${EXCELPRO_STATE.files.length}.xlsx`);
        closeTool(); showNotification('success','¡Éxito!','Convertido a Excel.');
    } catch(e) { showNotification('danger','Error',e.message); }
}

function loadDeduplicarTool(parent) {
    parent.innerHTML = `<div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-broom"></i> Archivo</h3><p class="workspace-description">Elimina duplicados.</p><div id="uploadAreaDed"></div></div><div class="workspace-section"><div id="filesContainerDed"></div></div><div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-cog"></i> Opciones</h3><div class="form-row"><div class="form-group"><label class="form-label">Columnas clave</label><div id="dedColumns"></div></div><div class="form-group"><label class="form-label">Mantener primera</label><div class="form-checkbox"><input type="checkbox" id="dedKeepFirst" checked><label for="dedKeepFirst">Sí</label></div></div></div></div><div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-eye"></i> Vista Previa</h3><div id="dedPreview"></div></div><div class="workspace-actions"><button class="btn btn-ghost" onclick="closeTool()"><i class="fas fa-times"></i> Cancelar</button><button class="btn btn-primary" onclick="performDeduplicar()"><i class="fas fa-broom"></i> Deduplicar</button></div>`;
    createFileUploadArea(document.getElementById('uploadAreaDed'),{accept:'.xlsx,.xls,.csv',multiple:false,onFilesSelected:async()=>{ updateFileList(); if(EXCELPRO_STATE.files.length>0) await loadDedPreview(); }});
    createFileList(document.getElementById('filesContainerDed'));
}

async function loadDedPreview() {
    if (EXCELPRO_STATE.files.length===0) return;
    try {
        const f=EXCELPRO_STATE.files[0]; const ext=f.name.split('.').pop().toLowerCase();
        let headers, data;
        if (ext==='csv') { const r=new FileReader(); await new Promise(resolve=>{ r.onload=e=>{ const rows=e.target.result.split('\n').filter(r=>r.trim()!==''); headers=rows[0].split(',').map(h=>h.trim()); data=rows.slice(1).map(row=>row.split(',').map(c=>c.trim())); resolve(); }; r.readAsText(f); }); }
        else { const wb=await loadWorkbookFromFile(f); const sn=wb.SheetNames[0]; const sd=getSheetJSON(wb,sn); headers=sd[0]; data=sd.slice(1); }
        const dc=document.getElementById('dedColumns'); dc.innerHTML='';
        headers.forEach((h,i)=>{ const d=document.createElement('div'); d.className='form-checkbox'; d.innerHTML=`<input type="checkbox" id="dc_${i}" checked><label for="dc_${i}">${h||`Col ${i+1}`}</label>`; dc.appendChild(d); });
        const pc=document.getElementById('dedPreview'); pc.innerHTML=`<p style="color:var(--text-secondary);font-size:var(--font-size-sm);margin-bottom:var(--space-sm)"><i class="fas fa-info-circle"></i> ${f.name} | ${data.length} filas</p><div class="excel-preview"><table class="excel-preview-table"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${data.slice(0,5).map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}${data.length>5?`<tr><td colspan="${headers.length}" style="text-align:center;color:var(--text-tertiary)">... ${data.length-5} más</td></tr>`:''}</tbody></table></div>`;
    } catch(e) { showNotification('danger','Error',e.message); }
}

async function performDeduplicar() {
    if (EXCELPRO_STATE.files.length===0) { showNotification('warning','No hay archivo','Selecciona archivo'); return; }
    try {
        const f=EXCELPRO_STATE.files[0]; const ext=f.name.split('.').pop().toLowerCase();
        const dc=document.getElementById('dedColumns'); const cols=[]; dc.querySelectorAll('input:checked').forEach((cb,i)=>cols.push(i));
        if (cols.length===0) { showNotification('warning','No columnas','Selecciona al menos una'); return; }
        let headers, data;
        if (ext==='csv') { const r=new FileReader(); await new Promise(resolve=>{ r.onload=e=>{ const rows=e.target.result.split('\n').filter(r=>r.trim()!==''); headers=rows[0].split(',').map(h=>h.trim()); data=rows.slice(1).map(row=>row.split(',').map(c=>c.trim())); resolve(); }; r.readAsText(f); }); }
        else { const wb=await loadWorkbookFromFile(f); const sn=wb.SheetNames[0]; const sd=getSheetJSON(wb,sn); headers=sd[0]; data=sd.slice(1); }
        const keepFirst=document.getElementById('dedKeepFirst').checked; const um=new Map(); const ud=[];
        for (const row of data) { const key=cols.map(c=>row[c]).join('|'); if (!um.has(key)) { um.set(key,true); ud.push(row); } else if (!keepFirst) { um.set(key,false); const idx=ud.findIndex(r=>cols.every(c=>r[c]===row[c])); if(idx!==-1) ud[idx]=row; else ud.push(row); } }
        const result=[headers,...ud];
        if (ext==='csv') downloadCSV(result,`deduplicado_${f.name}`); else { const wb=XLSX.utils.book_new(); const ws=XLSX.utils.aoa_to_sheet(result); XLSX.utils.book_append_sheet(wb,ws,'Deduplicado'); downloadWorkbook(wb,`deduplicado_${f.name}`); }
        closeTool(); showNotification('success','¡Éxito!',`${data.length-ud.length} duplicados eliminados.`);
    } catch(e) { showNotification('danger','Error',e.message); }
}

function loadCompararExcelTool(parent) {
    parent.innerHTML = `<div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-file-excel"></i> Dos archivos Excel</h3><p class="workspace-description">Encuentra diferencias entre archivos.</p><div id="uploadAreaComp"></div></div><div class="workspace-section"><div id="filesContainerComp"></div></div><div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-cog"></i> Opciones</h3><div class="form-row"><div class="form-group"><label class="form-label">Columna clave</label><select id="compKeyCol" class="form-select"><option value="">Ninguna</option></select></div><div class="form-group"><label class="form-label">Solo diferencias</label><div class="form-checkbox"><input type="checkbox" id="compOnlyDiff" checked><label for="compOnlyDiff">Sí</label></div></div></div></div><div class="workspace-actions"><button class="btn btn-ghost" onclick="closeTool()"><i class="fas fa-times"></i> Cancelar</button><button class="btn btn-primary" onclick="performCompararExcel()"><i class="fas fa-exchange-alt"></i> Comparar</button></div>`;
    createFileUploadArea(document.getElementById('uploadAreaComp'),{accept:'.xlsx,.xls',multiple:true,maxFiles:2,onFilesSelected:async()=>{ updateFileList(); if(EXCELPRO_STATE.files.length>=2) await loadCompOptions(); }});
    createFileList(document.getElementById('filesContainerComp'));
}

async function loadCompOptions() {
    if (EXCELPRO_STATE.files.length<2) return;
    try {
        const wb1=await loadWorkbookFromFile(EXCELPRO_STATE.files[0]); const h1=getSheetJSON(wb1,wb1.SheetNames[0])[0];
        const kc=document.getElementById('compKeyCol'); kc.innerHTML='<option value="">Ninguna</option>';
        h1.forEach((h,i)=>{ const o=document.createElement('option'); o.value=i; o.textContent=h||`Col ${i+1}`; kc.appendChild(o); });
    } catch(e) { showNotification('danger','Error',e.message); }
}

async function performCompararExcel() {
    if (EXCELPRO_STATE.files.length<2) { showNotification('warning','Faltan archivos','Selecciona 2 archivos'); return; }
    try {
        const wb1=await loadWorkbookFromFile(EXCELPRO_STATE.files[0]); const sn1=wb1.SheetNames[0]; const d1=getSheetJSON(wb1,sn1);
        const wb2=await loadWorkbookFromFile(EXCELPRO_STATE.files[1]); const sn2=wb2.SheetNames[0]; const d2=getSheetJSON(wb2,sn2);
        const onlyDiff=document.getElementById('compOnlyDiff').checked; const kc=document.getElementById('compKeyCol').value;
        const h1=d1[0]; const r1=d1.slice(1); const h2=d2[0]; const r2=d2.slice(1); const resultData=[];
        const hMatch=JSON.stringify(h1)===JSON.stringify(h2);
        if (!hMatch) { resultData.push(['---','ENCABEZADOS DIFERENTES','---']); resultData.push(['Archivo 1:',...h1]); resultData.push(['Archivo 2:',...h2]); resultData.push([]); }
        const cr=[]; const ur1=[]; const ur2=[];
        if (kc) { const kcInt=parseInt(kc); const k1=new Set(r1.map(r=>r[kcInt])); const k2=new Set(r2.map(r=>r[kcInt]));
        r1.forEach(r=>{ if(!k2.has(r[kcInt])) ur1.push([...r,'(Solo en '+EXCELPRO_STATE.files[0].name+')']); });
        r2.forEach(r=>{ if(!k1.has(r[kcInt])) ur2.push([...r,'(Solo en '+EXCELPRO_STATE.files[1].name+')']); });
        r1.forEach(r1=>{ const m2=r2.find(r2=>r2[kcInt]===r1[kcInt]); if(m2&&JSON.stringify(r1)!==JSON.stringify(m2)) cr.push([...r1,'→',...m2,'(Diferencia)']); else if(m2&&!onlyDiff) cr.push([...r1,'(Igual)']); });
        } else { const s1=new Set(r1.map(r=>JSON.stringify(r))); const s2=new Set(r2.map(r=>JSON.stringify(r)));
        r1.forEach(r=>{ if(!s2.has(JSON.stringify(r))) ur1.push([...r,'(Solo en '+EXCELPRO_STATE.files[0].name+')']); else if(!onlyDiff) cr.push([...r,'(En ambos)']); });
        r2.forEach(r=>{ if(!s1.has(JSON.stringify(r))) ur2.push([...r,'(Solo en '+EXCELPRO_STATE.files[1].name+')']); }); }
        if (cr.length>0) { const mc=Math.max(h1.length,cr.reduce((m,r)=>Math.max(m,r.length),0)); resultData.push([...h1,...Array(mc-h1.length).fill('')]); resultData.push(...cr); }
        if (ur1.length>0) { resultData.push([]); resultData.push(['---','SOLO EN '+EXCELPRO_STATE.files[0].name,'---']); resultData.push([...h1,'Estado']); resultData.push(...ur1); }
        if (ur2.length>0) { resultData.push([]); resultData.push(['---','SOLO EN '+EXCELPRO_STATE.files[1].name,'---']); resultData.push([...h2,'Estado']); resultData.push(...ur2); }
        const newWb=XLSX.utils.book_new(); const newWs=XLSX.utils.aoa_to_sheet(resultData); XLSX.utils.book_append_sheet(newWb,newWs,'Comparación');
        downloadWorkbook(newWb,`comparacion_${EXCELPRO_STATE.files[0].name}_vs_${EXCELPRO_STATE.files[1].name}.xlsx`);
        closeTool(); showNotification('success','¡Éxito!','Comparación completada.');
    } catch(e) { showNotification('danger','Error',e.message); }
}

function loadCompararCSVTool(parent) {
    parent.innerHTML = `<div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-file-csv"></i> Dos archivos CSV</h3><p class="workspace-description">Encuentra diferencias.</p><div id="uploadAreaCompCSV"></div></div><div class="workspace-section"><div id="filesContainerCompCSV"></div></div><div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-cog"></i> Opciones</h3><div class="form-row"><div class="form-group"><label class="form-label">Delimitador</label><select id="compCSVDelim" class="form-select"><option value=",">Coma</option><option value=";">Punto y coma</option></select></div><div class="form-group"><label class="form-label">Columna clave</label><select id="compCSVKeyCol" class="form-select"><option value="">Ninguna</option></select></div></div></div><div class="workspace-actions"><button class="btn btn-ghost" onclick="closeTool()"><i class="fas fa-times"></i> Cancelar</button><button class="btn btn-primary" onclick="performCompararCSV()"><i class="fas fa-exchange-alt"></i> Comparar</button></div>`;
    createFileUploadArea(document.getElementById('uploadAreaCompCSV'),{accept:'.csv',multiple:true,maxFiles:2,onFilesSelected:async()=>{ updateFileList(); if(EXCELPRO_STATE.files.length>=2) await loadCSVCompOptions(); }});
    createFileList(document.getElementById('filesContainerCompCSV'));
}

async function loadCSVCompOptions() {
    if (EXCELPRO_STATE.files.length<2) return;
    try {
        const r=new FileReader(); await new Promise(resolve=>{ r.onload=e=>{ const rows=e.target.result.split('\n').filter(r=>r.trim()!==''); const h=rows[0].split(',').map(h=>h.trim()); const kc=document.getElementById('compCSVKeyCol'); kc.innerHTML='<option value="">Ninguna</option>';
        h.forEach((h,i)=>{ const o=document.createElement('option'); o.value=i; o.textContent=h||`Col ${i+1}`; kc.appendChild(o); }); resolve(); }; r.readAsText(EXCELPRO_STATE.files[0]); });
    } catch(e) { showNotification('danger','Error',e.message); }
}

async function performCompararCSV() {
    if (EXCELPRO_STATE.files.length<2) { showNotification('warning','Faltan archivos','Selecciona 2 CSV'); return; }
    try {
        const delim=document.getElementById('compCSVDelim').value; const kc=document.getElementById('compCSVKeyCol').value;
        const f1=EXCELPRO_STATE.files[0]; const f2=EXCELPRO_STATE.files[1];
        const [d1,d2]=await Promise.all([new Promise(resolve=>{ const r=new FileReader(); r.onload=e=>{ const rows=e.target.result.split('\n').filter(r=>r.trim()!=='').map(r=>r.split(delim).map(c=>c.trim())); resolve(rows); }; r.readAsText(f1); }),
        new Promise(resolve=>{ const r=new FileReader(); r.onload=e=>{ const rows=e.target.result.split('\n').filter(r=>r.trim()!=='').map(r=>r.split(delim).map(c=>c.trim())); resolve(rows); }; r.readAsText(f2); })]);
        const h1=d1[0]; const r1=d1.slice(1); const h2=d2[0]; const r2=d2.slice(1); const resultData=[];
        const hMatch=JSON.stringify(h1)===JSON.stringify(h2);
        if (!hMatch) { resultData.push(['---','ENCABEZADOS DIFERENTES','---']); resultData.push(['Archivo 1:',...h1]); resultData.push(['Archivo 2:',...h2]); resultData.push([]); }
        if (kc) { const kcInt=parseInt(kc); const k1=new Set(r1.map(r=>r[kcInt])); const k2=new Set(r2.map(r=>r[kcInt]));
        r1.forEach(r=>{ if(!k2.has(r[kcInt])) resultData.push([...r,'(Solo en '+f1.name+')']); });
        r2.forEach(r=>{ if(!k1.has(r[kcInt])) resultData.push([...r,'(Solo en '+f2.name+')']); });
        r1.forEach(r1=>{ const m2=r2.find(r2=>r2[kcInt]===r1[kcInt]); if(m2&&JSON.stringify(r1)!==JSON.stringify(m2)) resultData.push([...r1,'→',...m2,'(Diferencia)']); });
        } else { const s1=new Set(r1.map(r=>JSON.stringify(r))); const s2=new Set(r2.map(r=>JSON.stringify(r)));
        r1.forEach(r=>{ if(!s2.has(JSON.stringify(r))) resultData.push([...r,'(Solo en '+f1.name+')']); });
        r2.forEach(r=>{ if(!s1.has(JSON.stringify(r))) resultData.push([...r,'(Solo en '+f2.name+')']); }); }
        if (resultData.length>0) resultData.unshift([...h1,'Estado']); downloadCSV(resultData,`comparacion_${f1.name}_vs_${f2.name}.csv`);
        else showNotification('info','No hay diferencias','Los archivos son idénticos.');
        closeTool(); if(resultData.length>1) showNotification('success','¡Éxito!','Comparación completada.');
    } catch(e) { showNotification('danger','Error',e.message); }
}

function loadLimpiarDatosTool(parent) {
    parent.innerHTML = `<div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-broom"></i> Archivo</h3><p class="workspace-description">Limpia y normaliza datos.</p><div id="uploadAreaClean"></div></div><div class="workspace-section"><div id="filesContainerClean"></div></div><div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-cog"></i> Operaciones</h3><div class="checkbox-tree"><div class="checkbox-tree-item"><label><input type="checkbox" id="cleanTrim" checked><i class="fas fa-cut"></i> Recortar espacios</label><div class="children"><div class="checkbox-tree-item"><label><input type="checkbox" id="cleanTrimStart" checked>Inicio</label></div><div class="checkbox-tree-item"><label><input type="checkbox" id="cleanTrimEnd" checked>Final</label></div></div></div><div class="checkbox-tree-item"><label><input type="checkbox" id="cleanEmpty" checked><i class="fas fa-square"></i> Eliminar celdas vacías</label></div><div class="checkbox-tree-item"><label><input type="checkbox" id="cleanDuplicates" checked><i class="fas fa-copy"></i> Eliminar duplicados</label><div class="children"><div class="checkbox-tree-item"><label><input type="checkbox" id="cleanDuplicatesRows" checked>Filas duplicadas</label></div></div></div><div class="checkbox-tree-item"><label><input type="checkbox" id="cleanCase"><i class="fas fa-font"></i> Normalizar texto</label><div class="children"><div class="checkbox-tree-item"><label><input type="checkbox" id="cleanCaseUpper">MAYÚSCULAS</label></div><div class="checkbox-tree-item"><label><input type="checkbox" id="cleanCaseLower">minúsculas</label></div><div class="checkbox-tree-item"><label><input type="checkbox" id="cleanCaseTitle" checked>Formato Título</label></div></div></div></div></div><div class="workspace-actions"><button class="btn btn-ghost" onclick="closeTool()"><i class="fas fa-times"></i> Cancelar</button><button class="btn btn-primary" onclick="performLimpiarDatos()"><i class="fas fa-broom"></i> Limpiar</button></div>`;
    createFileUploadArea(document.getElementById('uploadAreaClean'),{accept:'.xlsx,.xls,.csv',multiple:false,onFilesSelected:updateFileList});
    createFileList(document.getElementById('filesContainerClean'));
}

async function performLimpiarDatos() {
    if (EXCELPRO_STATE.files.length===0) { showNotification('warning','No hay archivo','Selecciona archivo'); return; }
    try {
        const f=EXCELPRO_STATE.files[0]; const ext=f.name.split('.').pop().toLowerCase();
        let headers, data;
        if (ext==='csv') { const r=new FileReader(); await new Promise(resolve=>{ r.onload=e=>{ const rows=e.target.result.split('\n').filter(r=>r.trim()!==''); headers=rows[0].split(',').map(h=>h.trim()); data=rows.slice(1).map(row=>row.split(',').map(c=>c.trim())); resolve(); }; r.readAsText(f); }); }
        else { const wb=await loadWorkbookFromFile(f); const sn=wb.SheetNames[0]; const sd=getSheetJSON(wb,sn); headers=sd[0]; data=sd.slice(1); }
        const cd=data.map(row=>row.map((cell,ci)=>{ let c=cell; if(document.getElementById('cleanTrim').checked) { if(document.getElementById('cleanTrimStart').checked) c=c.replace(/^\s+/,''); if(document.getElementById('cleanTrimEnd').checked) c=c.replace(/\s+$/,''); }
        if(document.getElementById('cleanCase').checked) { if(document.getElementById('cleanCaseUpper').checked) c=c.toUpperCase(); else if(document.getElementById('cleanCaseLower').checked) c=c.toLowerCase(); else if(document.getElementById('cleanCaseTitle').checked) c=c.toLowerCase().replace(/\b\w/g,l=>l.toUpperCase()); } return c; }));
        if(document.getElementById('cleanEmpty').checked) cd.forEach(r=>r.forEach((c,i,a)=> { if(c===''||c===null||c===undefined) a[i]=''; }));
        if(document.getElementById('cleanDuplicates').checked&&document.getElementById('cleanDuplicatesRows').checked) { const ur=[]; const seen=new Set(); cd.forEach(r=>{ const k=r.join('|'); if(!seen.has(k)) { seen.add(k); ur.push(r); } }); Object.assign(data,ur); }
        const result=[headers,...cd];
        if (ext==='csv') downloadCSV(result,`limpio_${f.name}`); else { const wb=XLSX.utils.book_new(); const ws=XLSX.utils.aoa_to_sheet(result); XLSX.utils.book_append_sheet(wb,ws,'Limpio'); downloadWorkbook(wb,`limpio_${f.name}`); }
        closeTool(); showNotification('success','¡Éxito!','Limpieza completada.');
    } catch(e) { showNotification('danger','Error',e.message); }
}

function loadEstadisticasTool(parent) {
    parent.innerHTML = `<div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-file-excel"></i> Archivo</h3><p class="workspace-description">Calcula estadísticas.</p><div id="uploadAreaStats"></div></div><div class="workspace-section"><div id="filesContainerStats"></div></div><div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-cog"></i> Opciones</h3><div class="form-row"><div class="form-group"><label class="form-label">Columnas</label><select id="statsCols" class="form-select" multiple size="5"><option value="all">Todas</option></select></div><div class="form-group"><label class="form-label">Incluir</label><div class="form-checkbox"><input type="checkbox" id="siSum" checked><label for="siSum">Suma</label></div><div class="form-checkbox"><input type="checkbox" id="siAvg" checked><label for="siAvg">Promedio</label></div><div class="form-checkbox"><input type="checkbox" id="siCount" checked><label for="siCount">Conteo</label></div><div class="form-checkbox"><input type="checkbox" id="siMin" checked><label for="siMin">Mínimo</label></div><div class="form-checkbox"><input type="checkbox" id="siMax" checked><label for="siMax">Máximo</label></div></div></div></div><div class="workspace-actions"><button class="btn btn-ghost" onclick="closeTool()"><i class="fas fa-times"></i> Cancelar</button><button class="btn btn-primary" onclick="performEstadisticas()"><i class="fas fa-chart-bar"></i> Calcular</button></div>`;
    createFileUploadArea(document.getElementById('uploadAreaStats'),{accept:'.xlsx,.xls,.csv',multiple:false,onFilesSelected:async()=>{ updateFileList(); if(EXCELPRO_STATE.files.length>0) await loadStatsCols(); }});
    createFileList(document.getElementById('filesContainerStats'));
}

async function loadStatsCols() {
    if (EXCELPRO_STATE.files.length===0) return;
    try {
        const f=EXCELPRO_STATE.files[0]; const ext=f.name.split('.').pop().toLowerCase(); let headers;
        if (ext==='csv') { const r=new FileReader(); await new Promise(resolve=>{ r.onload=e=>{ const rows=e.target.result.split('\n').filter(r=>r.trim()!==''); headers=rows[0].split(',').map(h=>h.trim()); resolve(); }; r.readAsText(f); }); }
        else { const wb=await loadWorkbookFromFile(f); const sd=getSheetJSON(wb,wb.SheetNames[0]); headers=sd[0]; }
        const sc=document.getElementById('statsCols'); sc.innerHTML='<option value="all">Todas las columnas</option>';
        headers.forEach((h,i)=>{ const o=document.createElement('option'); o.value=i; o.textContent=h||`Col ${i+1}`; sc.appendChild(o); });
    } catch(e) { showNotification('danger','Error',e.message); }
}

async function performEstadisticas() {
    if (EXCELPRO_STATE.files.length===0) { showNotification('warning','No hay archivo','Selecciona archivo'); return; }
    try {
        const f=EXCELPRO_STATE.files[0]; const ext=f.name.split('.').pop().toLowerCase();
        let headers, data;
        if (ext==='csv') { const r=new FileReader(); await new Promise(resolve=>{ r.onload=e=>{ const rows=e.target.result.split('\n').filter(r=>r.trim()!==''); headers=rows[0].split(',').map(h=>h.trim()); data=rows.slice(1).map(row=>row.split(',').map(c=>c.trim())); resolve(); }; r.readAsText(f); }); }
        else { const wb=await loadWorkbookFromFile(f); const sd=getSheetJSON(wb,wb.SheetNames[0]); headers=sd[0]; data=sd.slice(1); }
        const sc=document.getElementById('statsCols'); const so=Array.from(sc.selectedOptions).map(o=>o.value);
        let cols=[]; if(so.includes('all')) cols=headers.map((_,i)=>i); else cols=so.map(v=>parseInt(v));
        const stats=[];
        for (const ci of cols) { const ch=headers[ci]; const cd=data.map(r=>r[ci]);
        const nv=cd.map(v=>{ const n=parseFloat(v); return !isNaN(n)?n:null; }).filter(v=>v!==null); const sr=[ch];
        if(document.getElementById('siSum').checked) sr.push(nv.reduce((s,v)=>s+v,0).toFixed(2));
        if(document.getElementById('siAvg').checked) sr.push(nv.length>0?(nv.reduce((s,v)=>s+v,0)/nv.length).toFixed(2):'N/A');
        if(document.getElementById('siCount').checked) sr.push(cd.length);
        if(document.getElementById('siMin').checked) sr.push(nv.length>0?Math.min(...nv).toFixed(2):'N/A');
        if(document.getElementById('siMax').checked) sr.push(nv.length>0?Math.max(...nv).toFixed(2):'N/A'); stats.push(sr); }
        const rh=['Columna']; if(document.getElementById('siSum').checked) rh.push('Suma'); if(document.getElementById('siAvg').checked) rh.push('Promedio');
        if(document.getElementById('siCount').checked) rh.push('Conteo'); if(document.getElementById('siMin').checked) rh.push('Mínimo'); if(document.getElementById('siMax').checked) rh.push('Máximo');
        const result=[rh,...stats]; const newWb=XLSX.utils.book_new(); const newWs=XLSX.utils.aoa_to_sheet(result); XLSX.utils.book_append_sheet(newWb,newWs,'Estadísticas');
        downloadWorkbook(newWb,`estadisticas_${f.name}`); closeTool(); showNotification('success','¡Éxito!','Estadísticas calculadas.');
    } catch(e) { showNotification('danger','Error',e.message); }
}

function loadValidarRucDniTool(parent) {
    parent.innerHTML = `<div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-id-card"></i> Archivo</h3><p class="workspace-description">Valida RUC (11 dígitos) y DNI (8 dígitos).</p><div id="uploadAreaValid"></div></div><div class="workspace-section"><div id="filesContainerValid"></div></div><div class="workspace-section"><h3 class="workspace-title"><i class="fas fa-info-circle"></i> Información</h3><p style="color:var(--text-secondary);font-size:var(--font-size-sm)">Validación de formato solo. No verifica validez oficial.</p></div><div class="workspace-actions"><button class="btn btn-ghost" onclick="closeTool()"><i class="fas fa-times"></i> Cancelar</button><button class="btn btn-primary" onclick="performValidarRucDni()"><i class="fas fa-check-circle"></i> Validar</button></div>`;
    createFileUploadArea(document.getElementById('uploadAreaValid'),{accept:'.xlsx,.xls,.csv',multiple:false,onFilesSelected:updateFileList});
    createFileList(document.getElementById('filesContainerValid'));
}

async function performValidarRucDni() {
    if (EXCELPRO_STATE.files.length===0) { showNotification('warning','No hay archivo','Selecciona archivo'); return; }
    try {
        const f=EXCELPRO_STATE.files[0]; const ext=f.name.split('.').pop().toLowerCase();
        let headers, data;
        if (ext==='csv') { const r=new FileReader(); await new Promise(resolve=>{ r.onload=e=>{ const rows=e.target.result.split('\n').filter(r=>r.trim()!==''); headers=rows[0].split(',').map(h=>h.trim()); data=rows.slice(1).map(row=>row.split(',').map(c=>c.trim())); resolve(); }; r.readAsText(f); }); }
        else { const wb=await loadWorkbookFromFile(f); const sd=getSheetJSON(wb,wb.SheetNames[0]); headers=sd[0]; data=sd.slice(1); }
        const rdCols=[]; headers.forEach((h,i)=>{ const lh=h.toLowerCase(); if(lh.includes('ruc')||lh.includes('dni')||lh.includes('documento')||lh.includes('identificacion')) rdCols.push(i); });
        if(rdCols.length===0) rdCols.push(...headers.map((_,i)=>i));
        const rh=[...headers,'RUC/DNI Válido','Tipo','Error']; const result=[rh];
        for (const row of data) { let has=false; const nr=[...row];
        for (const ci of rdCols) { const v=(row[ci]||'').replace(/\D/g,'');
        if(v.length===11) { nr.push('Válido','RUC',''); has=true; }
        else if(v.length===8) { nr.push('Válido','DNI',''); has=true; }
        else if(v.length>0) { nr.push('Inválido','',`Longitud: ${v.length}`); has=true; }
        }
        if(!has) nr.push('','',''); result.push(nr.slice(0,rh.length)); }
        if (ext==='csv') downloadCSV(result,`validado_${f.name}`); else { const wb=XLSX.utils.book_new(); const ws=XLSX.utils.aoa_to_sheet(result); XLSX.utils.book_append_sheet(wb,ws,'Validado'); downloadWorkbook(wb,`validado_${f.name}`); }
        closeTool(); showNotification('success','¡Éxito!','Validación completada.');
    } catch(e) { showNotification('danger','Error',e.message); }
}

console.log('%c EXCELPRO ','background:linear-gradient(45deg,#00E5FF,#00B8E6);color:#000;font-size:20px;font-weight:bold;padding:10px 20px;border-radius:5px;');
console.log('%c Suite de Herramientas para Excel y CSV ','color:#00E5FF;font-size:12px;');
