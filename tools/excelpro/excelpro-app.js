// EXCELPRO State
const S = { daily:0, weekly:0, monthly:0, lastDate:null, files:[] };
const MAX_FILE_SIZE = 100 * 1024 * 1024;

// Load state
try{ Object.assign(S, JSON.parse(localStorage.getItem('excelpro_state')||'{}')); }catch(e){}
delete S.plan;
S.files=[];

// Save state
function saveState(){ try{ const {files, ...persisted}=S; localStorage.setItem('excelpro_state', JSON.stringify(persisted)); }catch(e){ console.warn('No se pudo guardar el estado local.',e); } }

// Check reset
function checkReset(){
    const now=new Date();
    const today=now.toDateString();
    const monthKey=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
    const weekStart=new Date(now); weekStart.setHours(0,0,0,0); weekStart.setDate(weekStart.getDate()-((weekStart.getDay()+6)%7));
    const weekKey=`${weekStart.getFullYear()}-${String(weekStart.getMonth()+1).padStart(2,'0')}-${String(weekStart.getDate()).padStart(2,'0')}`;
    if(S.lastDate!==today){ S.daily=0; S.lastDate=today; }
    if(S.weekKey!==weekKey){ S.weekly=0; S.weekKey=weekKey; }
    if(S.monthKey!==monthKey){ S.monthly=0; S.monthKey=monthKey; }
    saveState();
}

// Increment
function increment(){ S.daily++; S.weekly++; S.monthly++; S.lastDate=new Date().toDateString(); saveState(); updateStats(); }

// Update stats display
function updateStats(){
    document.getElementById('dailyOps').textContent=S.daily;
    document.getElementById('weeklyOps').textContent=S.weekly;
    document.getElementById('monthlyOps').textContent=S.monthly;
    document.getElementById('currentPlan').textContent='Sin cuenta';
    document.getElementById('currentPlan2').textContent='Sin cuenta';
    document.getElementById('dailyLimit').textContent='Local';
}

// Reset
function resetStats(){ if(!confirm('¿Reiniciar?'))return; S.daily=0;S.weekly=0;S.monthly=0;S.lastResetDate=new Date().toISOString(); saveState(); updateStats(); notify('Reiniciado','Contadores a cero'); }

// Close modals
function closeModal(id){ document.getElementById(id).classList.remove('active'); }
function closeWorkspace(){ document.getElementById('workspace').classList.remove('active'); S.files=[]; document.body.style.overflow='auto'; }

// Show tools
function showTools(cat){
    document.querySelectorAll('.tool-btn').forEach(b=>b.classList.toggle('active',b.dataset.cat===cat));
    document.querySelectorAll('.tool-card').forEach(c=>{ c.style.display=(cat==='todos'||c.dataset.cat===cat)?'block':'none'; });
}

// Notify
function notify(title,msg,duration=5000){
    const n=document.createElement('div');
    n.style.cssText='background:var(--bg2);border:1px solid var(--border);border-radius:8px;padding:15px 20px;animation:slideIn .3s ease';
    const heading=document.createElement('strong'); heading.textContent=title;
    const detail=document.createElement('span'); detail.style.cssText='color:var(--text2);font-size:14px'; detail.textContent=msg;
    n.append(heading,document.createElement('br'),detail);
    document.getElementById('notifications').appendChild(n);
    setTimeout(()=>{ n.style.animation='slideIn .3s ease reverse'; setTimeout(()=>n.remove(),300); },duration);
}

function canPerform(){ return true; }

// Format size
function formatSize(b){ if(b===0)return'0 Bytes'; const k=1024,s=['B','KB','MB','GB'],i=Math.floor(Math.log(b)/Math.log(k)); return (b/Math.pow(k,i)).toFixed(2)+' '+s[i]; }

// Load workbook
function loadWB(file){ return new Promise((resolve,reject)=>{ try{ const r=new FileReader(); r.onload=e=>{ const d=new Uint8Array(e.target.result); resolve(XLSX.read(d,{type:'array'})); }; r.onerror=reject; r.readAsArrayBuffer(file); }catch(e){ reject(e); } }); }

// Get sheet JSON
function getJSON(wb,name){ return XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1}); }

// Download workbook
function downloadWB(wb,name){ if(!canPerform()) return false; XLSX.writeFile(wb,name); increment(); return true; }

function downloadBlob(blob,name){
    if(!canPerform()) return false;
    const url=URL.createObjectURL(blob); const link=document.createElement('a');
    link.href=url; link.download=name; link.style.display='none'; document.body.appendChild(link); link.click(); link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000); increment(); return true;
}

function crc32(bytes){
    if(!crc32.table){
        crc32.table=new Uint32Array(256);
        for(let n=0;n<256;n++){ let value=n; for(let bit=0;bit<8;bit++) value=(value>>>1)^((value&1)?0xEDB88320:0); crc32.table[n]=value>>>0; }
    }
    let crc=0xFFFFFFFF;
    for(const byte of bytes) crc=(crc>>>8)^crc32.table[(crc^byte)&0xFF];
    return (crc^0xFFFFFFFF)>>>0;
}

function safeFileName(name){ return String(name).replace(/[\\/:*?"<>|\u0000-\u001F]/g,'_').replace(/\s+/g,' ').trim()||'resultado'; }

function uniqueSheetName(filename,index,used){
    const base=safeFileName(filename.replace(/\.csv$/i,'')).replace(/[\[\]:*?/\\]/g,' ').trim().slice(0,31)||`Hoja ${index+1}`;
    let name=base; let suffix=2;
    while(used.has(name.toLowerCase())){ const ending=` (${suffix++})`; name=`${base.slice(0,31-ending.length)}${ending}`; }
    used.add(name.toLowerCase());
    return name;
}

function toBytes(value,encoder){
    if(value instanceof Uint8Array)return value;
    if(value instanceof ArrayBuffer)return new Uint8Array(value);
    if(ArrayBuffer.isView(value))return new Uint8Array(value.buffer,value.byteOffset,value.byteLength);
    return encoder.encode(String(value));
}

function makeZip(files){
    const encoder=new TextEncoder(); const localParts=[]; const centralParts=[]; let offset=0;
    for(const file of files){
        const name=encoder.encode(file.name);
        const data=toBytes(file.data,encoder);
        const checksum=crc32(data); const local=new Uint8Array(30+name.length); const lv=new DataView(local.buffer);
        lv.setUint32(0,0x04034B50,true); lv.setUint16(4,20,true); lv.setUint16(6,0x0800,true); lv.setUint16(8,0,true);
        lv.setUint16(10,0,true); lv.setUint16(12,0x21,true); lv.setUint32(14,checksum,true); lv.setUint32(18,data.length,true); lv.setUint32(22,data.length,true);
        lv.setUint16(26,name.length,true); lv.setUint16(28,0,true); local.set(name,30);
        localParts.push(local,data);
        const central=new Uint8Array(46+name.length); const cv=new DataView(central.buffer);
        cv.setUint32(0,0x02014B50,true); cv.setUint16(4,20,true); cv.setUint16(6,20,true); cv.setUint16(8,0x0800,true); cv.setUint16(10,0,true);
        cv.setUint16(12,0,true); cv.setUint16(14,0x21,true); cv.setUint32(16,checksum,true); cv.setUint32(20,data.length,true); cv.setUint32(24,data.length,true);
        cv.setUint16(28,name.length,true); cv.setUint16(30,0,true); cv.setUint16(32,0,true); cv.setUint16(34,0,true); cv.setUint16(36,0,true);
        cv.setUint32(38,0,true); cv.setUint32(42,offset,true); central.set(name,46); centralParts.push(central);
        offset+=local.length+data.length;
    }
    const centralSize=centralParts.reduce((size,part)=>size+part.length,0); const end=new Uint8Array(22); const ev=new DataView(end.buffer);
    ev.setUint32(0,0x06054B50,true); ev.setUint16(4,0,true); ev.setUint16(6,0,true); ev.setUint16(8,files.length,true); ev.setUint16(10,files.length,true);
    ev.setUint32(12,centralSize,true); ev.setUint32(16,offset,true); ev.setUint16(20,0,true);
    return new Blob([...localParts,...centralParts,end],{type:'application/zip'});
}

function downloadZip(files,name){
    if(!files.length){ notify('Error','No hay archivos para descargar.'); return; }
    downloadBlob(makeZip(files),name);
}

// Download CSV
function downloadCSV(data,name,delim=','){
    const csv=makeCSV(data,delim);
    downloadBlob(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}),name);
}

function makeCSV(data,delim=','){
    const sanitizeCell=value=>{
        const text=String(value ?? '');
        const normalized = text.replace(/^\s+/, '');
        const isFormulaLike = /^[=+\-@]/.test(normalized) || /^(?:\u0000|\u0001|\u0002|\u0003|\u0004|\u0005|\u0006|\u0007|\u0008|\u0009|\u000A|\u000B|\u000C|\u000D|\u000E|\u000F|\u0010|\u0011|\u0012|\u0013|\u0014|\u0015|\u0016|\u0017|\u0018|\u0019|\u001A|\u001B|\u001C|\u001D|\u001E|\u001F)/.test(text);
        return isFormulaLike ? "'" + text : text;
    };
    const escapeCell=value=>{
        const text=sanitizeCell(value);
        return /[\"\r\n]/.test(text)||text.includes(delim) ? '"'+text.replace(/"/g,'""')+'"' : text;
    };
    return data.map(row=>row.map(escapeCell).join(delim)).join('\r\n');
}

function parseCSV(text,delim=','){
    const rows=[]; let row=[]; let cell=''; let quoted=false;
    text=String(text).replace(/^\uFEFF/,'');
    for(let i=0;i<text.length;i++){
        const ch=text[i];
        if(ch==='"'){
            if(quoted&&text[i+1]==='"'){ cell+='"'; i++; }
            else quoted=!quoted;
        } else if(ch===delim&&!quoted){ row.push(cell); cell=''; }
        else if((ch==='\n'||ch==='\r')&&!quoted){
            if(ch==='\r'&&text[i+1]==='\n') i++;
            row.push(cell); cell='';
            if(row.some(value=>value!=='')) rows.push(row);
            row=[];
        } else cell+=ch;
    }
    row.push(cell);
    if(row.some(value=>value!=='')) rows.push(row);
    return rows;
}

function detectCsvDelimiter(text){
    const sample=String(text||'').replace(/^\uFEFF/,'').split(/\r?\n/).slice(0,8).join('\n');
    const candidates=[',',';','\t']; let best=',',bestScore=-1;
    for(const delimiter of candidates){
        let score=0,quoted=false;
        for(const character of sample){
            if(character==='"') quoted=!quoted;
            else if(!quoted&&character===delimiter) score++;
        }
        if(score>bestScore){best=delimiter;bestScore=score;}
    }
    return best;
}

// Read file as text
function readText(file){ return new Promise((resolve,reject)=>{ const r=new FileReader(); r.onload=e=>resolve(e.target.result); r.onerror=reject; r.readAsText(file); }); }

// Create file upload
function createUpload(parent,opts={}){
    const area=document.createElement('div');
    area.style.cssText='border:2px dashed var(--border);border-radius:var(--radius);padding:40px;text-align:center;cursor:pointer';
    const id='up'+Date.now();
    area.innerHTML=`<div style="font-size:40px"><i class="fas fa-folder-open"></i></div><h3 style="margin:10px 0">Arrastrar archivos aquí</h3><p style="color:var(--text2);margin-bottom:10px">Excel (.xlsx, .xls) o CSV (.csv)</p><p style="color:var(--text2);font-size:12px">Límite técnico por archivo: ${formatSize(MAX_FILE_SIZE)}</p><input type="file" id="${id}" accept="${opts.accept||'.xlsx,.xls,.csv'}" ${opts.multiple?'multiple':''} style="display:none"><button data-onclick="document.getElementById('${id}').click()" class="btn btn-ghost"><i class="fas fa-folder"></i> Seleccionar</button>`;
    parent.appendChild(area);
    const input=document.getElementById(id);
    const handle=files=>{
        const valid=[];
        for(const f of files){
            if(f.size>MAX_FILE_SIZE){ notify('Archivo demasiado grande',`"${f.name}" supera el límite técnico de ${formatSize(MAX_FILE_SIZE)} por archivo.`); continue; }
            const ext=f.name.split('.').pop().toLowerCase();
            if(!['xlsx','xls','csv'].includes(ext)){ notify('Error',`Formato no compatible: ${f.name}`); continue; }
            if(!opts.multiple&&S.files.length+valid.length>=1){ notify('Un archivo por operación','Esta operación procesa un archivo a la vez.'); break; }
            valid.push(f);
        }
        if(valid.length){ S.files=[...S.files,...valid]; if(opts.onFiles) opts.onFiles(valid); notify('Éxito',valid.length+' archivo(s) cargado(s)'); }
        input.value='';
    };
    area.addEventListener('dragover',e=>{e.preventDefault();area.style.borderColor='var(--primary)'});
    area.addEventListener('dragleave',()=>area.style.borderColor='var(--border)');
    area.addEventListener('drop',e=>{e.preventDefault();area.style.borderColor='var(--border)';handle(e.dataTransfer.files);});
    input.addEventListener('change',e=>handle(e.target.files));
    return area;
}

// Create file list
function createFileList(parent){ const fl=document.createElement('div'); fl.id='fileList'; parent.appendChild(fl); return fl; }

// Update file list
function updateFileList(){
    const fl=document.getElementById('fileList'); if(!fl)return; fl.replaceChildren();
    S.files.forEach((f,i)=>{
        const item=document.createElement('div'); item.style.cssText='display:flex;align-items:center;gap:10px;padding:10px;background:var(--card);border:1px solid var(--border);border-radius:8px;margin-top:10px';
        const icon=document.createElement('i'); const ext=f.name.split('.').pop().toLowerCase(); icon.className=ext==='csv'?'fas fa-file-csv':'fas fa-file-excel'; icon.style.cssText='color:var(--primary);font-size:18px';
        const details=document.createElement('div'); details.style.flex='1';
        const filename=document.createElement('div'); filename.textContent=f.name;
        const size=document.createElement('div'); size.style.cssText='color:var(--text2);font-size:12px'; size.textContent=formatSize(f.size);
        details.append(filename,size);
        const remove=document.createElement('button'); remove.type='button'; remove.textContent='×'; remove.setAttribute('aria-label',`Quitar ${f.name}`); remove.style.cssText='background:none;border:none;color:#ff5f57;cursor:pointer'; remove.addEventListener('click',()=>removeFile(i));
        item.append(icon,details,remove); fl.appendChild(item);
    });
}

// Remove file
function removeFile(i){ S.files.splice(i,1); updateFileList(); }

// Open tool
function openTool(id){
    document.getElementById('workspace').classList.add('active'); document.body.style.overflow='hidden';
    document.getElementById('workspaceTitle').innerHTML=getIcon(id)+' '+getName(id);
    const body=document.getElementById('workspaceBody'); body.innerHTML='';

    switch(id){
        case 'unir-excel': loadUnirExcel(body); break;
        case 'unir-csv': loadUnirCSV(body); break;
        case 'dividir-excel': loadDividirExcel(body); break;
        case 'dividir-csv': loadDividirCSV(body); break;
        case 'excel-a-csv': loadExcelToCSV(body); break;
        case 'csv-a-excel': loadCSVToExcel(body); break;
        case 'deduplicar': loadDeduplicar(body); break;
        case 'limpiar': loadLimpiar(body); break;
        case 'comparar-excel': loadCompararExcel(body); break;
        case 'comparar-csv': loadCompararCSV(body); break;
        case 'estadisticas': loadEstadisticas(body); break;
        case 'validar-ruc-dni': loadValidar(body); break;
    }
}

// Close workspace
function closeWorkspace(){ document.getElementById('workspace').classList.remove('active'); document.body.style.overflow='auto'; S.files=[]; }

// Get icon and name
function getIcon(id){ const icons={unir:'<i class="fas fa-layer-group"></i>',dividir:'<i class="fas fa-box-open"></i>',convertir:'<i class="fas fa-sync-alt"></i>',deduplicar:'<i class="fas fa-broom"></i>',comparar:'<i class="fas fa-search"></i>',limpiar:'<i class="fas fa-tint"></i>',estadisticas:'<i class="fas fa-chart-bar"></i>',validar:'<i class="fas fa-check-circle"></i>'}; return icons[id.split('-')[0]]||'<i class="fas fa-cog"></i>'; }
function getName(id){ const names={'unir-excel':'Unir Excel','unir-csv':'Unir CSV','dividir-excel':'Dividir Excel','dividir-csv':'Dividir CSV','excel-a-csv':'Excel a CSV','csv-a-excel':'CSV a Excel','deduplicar':'Deduplicar','limpiar':'Limpiar Datos','comparar-excel':'Comparar Excel','comparar-csv':'Comparar CSV','estadisticas':'Estadísticas','validar-ruc-dni':'Validar RUC/DNI'}; return names[id]||id; }

// ===== TOOL LOADERS =====
function loadUnirExcel(parent){
    parent.innerHTML=`<h3><i class="fas fa-chart-bar"></i> Archivos Excel</h3><p style="color:var(--text2);margin-bottom:20px">Combina múltiples archivos en uno solo.</p><div id="upUnir"></div><div id="filesUnir" style="margin-top:20px"></div><div style="margin-top:20px"><label class="checkbox"><input type="checkbox" id="unirHeaders" checked> Incluir encabezados en todos</label></div><div style="margin-top:20px;display:flex;gap:10px;justify-content:flex-end"><button data-onclick="closeWorkspace()" class="btn btn-ghost"><i class="fas fa-times"></i> Cancelar</button><button data-onclick="doUnirExcel()" class="btn btn-primary"><i class="fas fa-layer-group"></i> Unir</button></div>`;
    createUpload(document.getElementById('upUnir'),{accept:'.xlsx,.xls',multiple:true,onFiles:updateFileList}); createFileList(document.getElementById('filesUnir'));
}

async function doUnirExcel(){
    if(S.files.length===0){ notify('Error','Selecciona archivos'); return; }
    const headers=document.getElementById('unirHeaders').checked;
    try{
        const allData=[];
        for(const f of S.files){ const wb=await loadWB(f); const data=getJSON(wb,wb.SheetNames[0]); if(!headers&&allData.length>0&&data.length>0) allData.push(...data.slice(1)); else allData.push(...data); }
        const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(allData),'Resultado'); downloadWB(wb,`unidos_${S.files.length}.xlsx`); closeWorkspace();
    }catch(e){ notify('Error',e.message); }
}

function loadUnirCSV(parent){
    parent.innerHTML=`<h3><i class="fas fa-file-csv"></i> Archivos CSV</h3><p style="color:var(--text2);margin-bottom:20px">Combina múltiples CSV en uno solo.</p><div id="upUnirCSV"></div><div id="filesUnirCSV" style="margin-top:20px"></div><div style="margin-top:20px"><label>Delimitador: <select id="csvDelim"><option value=",">Coma (,)</option><option value=";">Punto y coma (;)</option><option value="\t">Tabulador</option></select></label><br><label class="checkbox" style="margin-top:10px"><input type="checkbox" id="csvHeaders" checked> Incluir encabezados</label></div><div style="margin-top:20px;display:flex;gap:10px;justify-content:flex-end"><button data-onclick="closeWorkspace()" class="btn btn-ghost"><i class="fas fa-times"></i> Cancelar</button><button data-onclick="doUnirCSV()" class="btn btn-primary"><i class="fas fa-file-csv"></i> Unir CSV</button></div>`;
    createUpload(document.getElementById('upUnirCSV'),{accept:'.csv',multiple:true,onFiles:updateFileList}); createFileList(document.getElementById('filesUnirCSV'));
}

async function doUnirCSV(){
    if(S.files.length===0){ notify('Error','Selecciona CSV'); return; }
    const delim=document.getElementById('csvDelim').value; const headers=document.getElementById('csvHeaders').checked;
    try{
        const allData=[];
        for(const f of S.files){ const content=await readText(f); const rows=parseCSV(content,delim); if(!headers&&allData.length>0&&rows.length>0) allData.push(...rows.slice(1)); else allData.push(...rows); }
        downloadCSV(allData,`unidos_${S.files.length}.csv`,delim); closeWorkspace();
    }catch(e){ notify('Error',e.message); }
}

function loadDividirExcel(parent){
    parent.innerHTML=`<h3><i class="fas fa-box-open"></i> Archivo Excel</h3><p style="color:var(--text2);margin-bottom:20px">Divide un archivo en múltiples.</p><div id="upDiv"></div><div id="filesDiv" style="margin-top:20px"></div><div style="margin-top:20px"><label>Método: <select id="divMethod" data-onchange="showDivOptions()"><option value="sheets">Por hojas</option><option value="rows">Por filas</option></select></label><div id="divOptions" style="margin-top:10px"><label>Filas por archivo: <input type="number" id="rowsPerFile" value="1000"></label></div></div><div style="margin-top:20px;display:flex;gap:10px;justify-content:flex-end"><button data-onclick="closeWorkspace()" class="btn btn-ghost"><i class="fas fa-times"></i> Cancelar</button><button data-onclick="doDividirExcel()" class="btn btn-primary"><i class="fas fa-box-open"></i> Dividir</button></div>`;
    createUpload(document.getElementById('upDiv'),{accept:'.xlsx,.xls',multiple:false,onFiles:async()=>{
        updateFileList();
        if(!S.files.length)return;
        try{
            const wb=await loadWB(S.files[0]); const sc=document.getElementById('divOptions');
            sc.innerHTML='<label>Hojas: </label><div id="sheetList" style="margin-top:10px"></div>';
            const sl=document.getElementById('sheetList');
            wb.SheetNames.forEach((sn,index)=>{
                const d=document.createElement('div'); d.className='checkbox';
                const checkbox=document.createElement('input'); checkbox.type='checkbox'; checkbox.id=`sh_${index}`; checkbox.dataset.sheet=sn; checkbox.checked=true;
                const label=document.createElement('label'); label.htmlFor=checkbox.id; label.textContent=sn;
                d.append(checkbox,label); sl.appendChild(d);
            });
        }catch(error){ notify('Error al leer el libro',error.message||'No se pudo abrir el archivo.'); }
    }}); createFileList(document.getElementById('filesDiv'));
}

function showDivOptions(){ const m=document.getElementById('divMethod').value; document.getElementById('divOptions').style.display=m==='sheets'?'block':'none'; }

async function doDividirExcel(){
    if(S.files.length===0){ notify('Error','Selecciona archivo'); return; }
    const method=document.getElementById('divMethod').value;
    try{
        const wb=await loadWB(S.files[0]);
        const outputs=[];
        if(method==='sheets'){
            const sheets=[...document.querySelectorAll('#sheetList input:checked')].map(cb=>cb.dataset.sheet);
            if(sheets.length===0){ notify('Error','Selecciona hojas'); return; }
            for(const name of sheets){
                const part=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(part,wb.Sheets[name],name);
                outputs.push({name:`${safeFileName(name)}.xlsx`,data:XLSX.write(part,{bookType:'xlsx',type:'array'})});
            }
        } else {
            const rows=Number.parseInt(document.getElementById('rowsPerFile').value,10);
            if(!Number.isInteger(rows)||rows<1){ notify('Error','Indica una cantidad de filas mayor que cero.'); return; }
            const data=getJSON(wb,wb.SheetNames[0]); if(data.length===0){ notify('Error','No hay datos'); return; }
            const header=data[0]; const rowsData=data.slice(1); const chunks=[];
            for(let i=0;i<rowsData.length;i+=rows) chunks.push([header,...rowsData.slice(i,i+rows)]);
            if(!chunks.length)chunks.push([header]);
            chunks.forEach((part,index)=>{ const book=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(part),wb.SheetNames[0]); outputs.push({name:`Parte_${index+1}.xlsx`,data:XLSX.write(book,{bookType:'xlsx',type:'array'})}); });
        }
        downloadZip(outputs,`dividido_${safeFileName(S.files[0].name.replace(/\.(xlsx|xls)$/i,''))}.zip`);
        closeWorkspace();
    }catch(e){ notify('Error',e.message); }
}

function loadDividirCSV(parent){
    parent.innerHTML=`<h3><i class="fas fa-box-open"></i> Archivo CSV</h3><p style="color:var(--text2);margin-bottom:20px">Divide un CSV en partes. El separador (coma, punto y coma o tabulador) se detecta automáticamente.</p><div id="upDivCSV"></div><div id="filesDivCSV" style="margin-top:20px"></div><div style="margin-top:20px"><label>Filas por archivo: <input type="number" id="csvRows" value="1000"></label><br><label class="checkbox" style="margin-top:10px"><input type="checkbox" id="csvIncHeaders" checked> Incluir encabezados</label></div><div style="margin-top:20px;display:flex;gap:10px;justify-content:flex-end"><button data-onclick="closeWorkspace()" class="btn btn-ghost"><i class="fas fa-times"></i> Cancelar</button><button data-onclick="doDividirCSV()" class="btn btn-primary"><i class="fas fa-box-open"></i> Dividir</button></div>`;
    createUpload(document.getElementById('upDivCSV'),{accept:'.csv',multiple:false,onFiles:updateFileList}); createFileList(document.getElementById('filesDivCSV'));
}

async function doDividirCSV(){
    if(S.files.length===0){ notify('Error','Selecciona CSV'); return; }
    const rows=Number.parseInt(document.getElementById('csvRows').value,10); const headers=document.getElementById('csvIncHeaders').checked;
    if(!Number.isInteger(rows)||rows<1){ notify('Error','Indica una cantidad de filas mayor que cero.'); return; }
    try{
        const f=S.files[0]; const content=await readText(f); const allRows=parseCSV(content,detectCsvDelimiter(content));
        if(allRows.length===0){ notify('Error','No hay datos'); return; }
        const parts=[]; const header=headers?allRows[0]:null; const data=headers?allRows.slice(1):allRows;
        for(let i=0;i<data.length;i+=rows){ const chunk=data.slice(i,i+rows); if(header)chunk.unshift(header); parts.push(chunk); }
        if(!parts.length&&header)parts.push([header]);
        const files=parts.map((part,index)=>({name:`Parte_${index+1}.csv`,data:`\uFEFF${makeCSV(part,',')}`}));
        downloadZip(files,`partes_${safeFileName(f.name.replace(/\.csv$/i,''))}.zip`); closeWorkspace();
    }catch(e){ notify('Error',e.message); }
}

function loadExcelToCSV(parent){
    parent.innerHTML=`<h3><i class="fas fa-sync-alt"></i> Excel a CSV</h3><p style="color:var(--text2);margin-bottom:20px">Convierte archivos Excel a CSV.</p><div id="upETC"></div><div id="filesETC" style="margin-top:20px"></div><div style="margin-top:20px"><label>Delimitador: <select id="etcDelim"><option value=",">Coma</option><option value=";">Punto y coma</option><option value="\t">Tabulador</option></select></label><br><label class="checkbox" style="margin-top:10px"><input type="checkbox" id="etcAllSheets" checked> Todas las hojas</label></div><div style="margin-top:20px;display:flex;gap:10px;justify-content:flex-end"><button data-onclick="closeWorkspace()" class="btn btn-ghost"><i class="fas fa-times"></i> Cancelar</button><button data-onclick="doExcelToCSV()" class="btn btn-primary"><i class="fas fa-sync-alt"></i> Convertir</button></div>`;
    createUpload(document.getElementById('upETC'),{accept:'.xlsx,.xls',multiple:true,onFiles:updateFileList}); createFileList(document.getElementById('filesETC'));
}

async function doExcelToCSV(){
    if(S.files.length===0){ notify('Error','Selecciona archivos'); return; }
    const delim=document.getElementById('etcDelim').value; const allSheets=document.getElementById('etcAllSheets').checked;
    try{
        const files=[];
        for(const f of S.files){
            const wb=await loadWB(f); const base=safeFileName(f.name.replace(/\.(xlsx|xls)$/i,''));
            const sheets=allSheets?wb.SheetNames:[wb.SheetNames[0]];
            for(const sn of sheets){ const data=getJSON(wb,sn); files.push({name:`${base}_${safeFileName(sn)}.csv`,data:`\uFEFF${makeCSV(data,delim)}`}); }
        }
        if(files.length===1) downloadBlob(new Blob([files[0].data],{type:'text/csv;charset=utf-8'}),files[0].name);
        else downloadZip(files,`convertidos_${S.files.length}.zip`);
        closeWorkspace();
    }catch(e){ notify('Error',e.message); }
}

function loadCSVToExcel(parent){
    parent.innerHTML=`<h3><i class="fas fa-sync-alt"></i> CSV a Excel</h3><p style="color:var(--text2);margin-bottom:20px">Convierte CSV a Excel.</p><div id="upCTE"></div><div id="filesCTE" style="margin-top:20px"></div><div style="margin-top:20px"><label>Delimitador: <select id="cteDelim"><option value=",">Coma</option><option value=";">Punto y coma</option><option value="\t">Tabulador</option></select></label></div><div style="margin-top:20px;display:flex;gap:10px;justify-content:flex-end"><button data-onclick="closeWorkspace()" class="btn btn-ghost"><i class="fas fa-times"></i> Cancelar</button><button data-onclick="doCSVToExcel()" class="btn btn-primary"><i class="fas fa-sync-alt"></i> Convertir</button></div>`;
    createUpload(document.getElementById('upCTE'),{accept:'.csv',multiple:true,onFiles:updateFileList}); createFileList(document.getElementById('filesCTE'));
}

async function doCSVToExcel(){
    if(S.files.length===0){ notify('Error','Selecciona CSV'); return; }
    const delim=document.getElementById('cteDelim').value;
    try{
        const sheets=[]; const names=[]; const usedNames=new Set();
        for(const [index,f] of S.files.entries()){ const content=await readText(f); const rows=parseCSV(content,delim); sheets.push(rows); names.push(uniqueSheetName(f.name,index,usedNames)); }
        const wb=XLSX.utils.book_new();
        sheets.forEach((sheet,i)=>{ const ws=XLSX.utils.aoa_to_sheet(sheet); XLSX.utils.book_append_sheet(wb,ws,names[i]); });
        downloadWB(wb,`convertidos_${S.files.length}.xlsx`); closeWorkspace();
    }catch(e){ notify('Error',e.message); }
}

function loadDeduplicar(parent){
    parent.innerHTML=`<h3><i class="fas fa-broom"></i> Deduplicar</h3><p style="color:var(--text2);margin-bottom:20px">Elimina registros duplicados.</p><div id="upDed"></div><div id="filesDed" style="margin-top:20px"></div><div style="margin-top:20px"><label class="checkbox"><input type="checkbox" id="dedKeepFirst" checked> Mantener primera ocurrencia</label></div><div style="margin-top:20px;display:flex;gap:10px;justify-content:flex-end"><button data-onclick="closeWorkspace()" class="btn btn-ghost"><i class="fas fa-times"></i> Cancelar</button><button data-onclick="doDeduplicar()" class="btn btn-primary"><i class="fas fa-broom"></i> Deduplicar</button></div>`;
    createUpload(document.getElementById('upDed'),{accept:'.xlsx,.xls,.csv',multiple:false,onFiles:updateFileList}); createFileList(document.getElementById('filesDed'));
}

async function doDeduplicar(){
    if(S.files.length===0){ notify('Error','Selecciona archivo'); return; }
    const keepFirst=document.getElementById('dedKeepFirst').checked;
    try{
        const f=S.files[0]; const ext=f.name.split('.').pop().toLowerCase();
        let headers,data;
        if(ext==='csv'){ const content=await readText(f); const rows=parseCSV(content,detectCsvDelimiter(content)); headers=rows[0]; data=rows.slice(1); }
        else{ const wb=await loadWB(f); const sd=getJSON(wb,wb.SheetNames[0]); headers=sd[0]; data=sd.slice(1); }
        const uniqueMap=new Map(); const uniqueData=[];
        for(const row of data){ const key=JSON.stringify(row); if(!uniqueMap.has(key)){ uniqueMap.set(key,true); uniqueData.push(row); } else if(!keepFirst){ const idx=uniqueData.findIndex(r=>JSON.stringify(r)===key); if(idx!==-1) uniqueData[idx]=row; } }
        const result=[headers,...uniqueData];
        if(ext==='csv') downloadCSV(result,`deduplicado_${f.name}`); else{ const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(result),'Deduplicado'); downloadWB(wb,`deduplicado_${f.name}`); }
        closeWorkspace();
    }catch(e){ notify('Error',e.message); }
}

function loadLimpiar(parent){
    parent.innerHTML=`<h3><i class="fas fa-tint"></i> Limpiar Datos</h3><p style="color:var(--text2);margin-bottom:20px">Limpia y normaliza.</p><div id="upClean"></div><div id="filesClean" style="margin-top:20px"></div><div style="margin-top:20px"><label class="checkbox"><input type="checkbox" id="cleanTrim" checked> Recortar espacios</label><br><label class="checkbox"><input type="checkbox" id="cleanEmpty"> Eliminar filas vacías</label><br><label>Normalizar: <select id="cleanCase"><option value="">No</option><option value="upper">MAYÚSCULAS</option><option value="lower">minúsculas</option><option value="title">Título</option></select></label></div><div style="margin-top:20px;display:flex;gap:10px;justify-content:flex-end"><button data-onclick="closeWorkspace()" class="btn btn-ghost"><i class="fas fa-times"></i> Cancelar</button><button data-onclick="doLimpiar()" class="btn btn-primary"><i class="fas fa-tint"></i> Limpiar</button></div>`;
    createUpload(document.getElementById('upClean'),{accept:'.xlsx,.xls,.csv',multiple:false,onFiles:updateFileList}); createFileList(document.getElementById('filesClean'));
}

async function doLimpiar(){
    if(S.files.length===0){ notify('Error','Selecciona archivo'); return; }
    const trim=document.getElementById('cleanTrim').checked; const empty=document.getElementById('cleanEmpty').checked; const caseOpt=document.getElementById('cleanCase').value;
    try{
        const f=S.files[0]; const ext=f.name.split('.').pop().toLowerCase();
        let headers,data;
        if(ext==='csv'){ const content=await readText(f); const rows=parseCSV(content,detectCsvDelimiter(content)); headers=rows[0]; data=rows.slice(1); }
        else{ const wb=await loadWB(f); const sd=getJSON(wb,wb.SheetNames[0]); headers=sd[0]; data=sd.slice(1); }
        const cleanedData=data.map(row=>row.map(cell=>{ let c=cell; if(typeof c==='string'&&trim) c=c.trim(); if(typeof c==='string'&&caseOpt==='upper') c=c.toUpperCase(); else if(typeof c==='string'&&caseOpt==='lower') c=c.toLowerCase(); else if(typeof c==='string'&&caseOpt==='title') c=c.toLowerCase().replace(/\b\w/g,l=>l.toUpperCase()); return c; }))
            .filter(row=>!empty||row.some(cell=>cell!==''&&cell!==null&&cell!==undefined));
        const result=[headers,...cleanedData];
        if(ext==='csv') downloadCSV(result,`limpio_${f.name}`); else{ const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(result),'Limpio'); downloadWB(wb,`limpio_${f.name}`); }
        closeWorkspace();
    }catch(e){ notify('Error',e.message); }
}

function loadCompararExcel(parent){
    parent.innerHTML=`<h3><i class="fas fa-search"></i> Comparar Excel</h3><p style="color:var(--text2);margin-bottom:20px">Encuentra diferencias entre dos archivos.</p><div id="upComp"></div><div id="filesComp" style="margin-top:20px"></div><div style="margin-top:20px;display:flex;gap:10px;justify-content:flex-end"><button data-onclick="closeWorkspace()" class="btn btn-ghost"><i class="fas fa-times"></i> Cancelar</button><button data-onclick="doCompararExcel()" class="btn btn-primary"><i class="fas fa-search"></i> Comparar</button></div>`;
    createUpload(document.getElementById('upComp'),{accept:'.xlsx,.xls',multiple:true,onFiles:updateFileList}); createFileList(document.getElementById('filesComp'));
}

async function doCompararExcel(){
    if(S.files.length<2){ notify('Error','Necesitas 2 archivos'); return; }
    try{
        const wb1=await loadWB(S.files[0]); const wb2=await loadWB(S.files[1]);
        const d1=getJSON(wb1,wb1.SheetNames[0]); const d2=getJSON(wb2,wb2.SheetNames[0]);
        const h1=d1[0]; const r1=d1.slice(1); const h2=d2[0]; const r2=d2.slice(1);
        const resultData=[]; const s1=new Set(r1.map(r=>JSON.stringify(r))); const s2=new Set(r2.map(r=>JSON.stringify(r)));
        r1.forEach(r=>{ if(!s2.has(JSON.stringify(r))) resultData.push([...r,'(Solo en '+S.files[0].name+')']); });
        r2.forEach(r=>{ if(!s1.has(JSON.stringify(r))) resultData.push([...r,'(Solo en '+S.files[1].name+')']); });
        resultData.unshift([...h1,'Estado']);
        const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(resultData),'Comparación');
        downloadWB(wb,`comparacion_${S.files[0].name}_vs_${S.files[1].name}.xlsx`); closeWorkspace();
    }catch(e){ notify('Error',e.message); }
}

function loadCompararCSV(parent){
    parent.innerHTML=`<h3><i class="fas fa-search"></i> Comparar CSV</h3><p style="color:var(--text2);margin-bottom:20px">Encuentra diferencias.</p><div id="upCompCSV"></div><div id="filesCompCSV" style="margin-top:20px"></div><div style="margin-top:20px"><label>Delimitador: <select id="compDelim"><option value=",">Coma</option><option value=";">Punto y coma</option></select></label></div><div style="margin-top:20px;display:flex;gap:10px;justify-content:flex-end"><button data-onclick="closeWorkspace()" class="btn btn-ghost"><i class="fas fa-times"></i> Cancelar</button><button data-onclick="doCompararCSV()" class="btn btn-primary"><i class="fas fa-search"></i> Comparar</button></div>`;
    createUpload(document.getElementById('upCompCSV'),{accept:'.csv',multiple:true,onFiles:updateFileList}); createFileList(document.getElementById('filesCompCSV'));
}

async function doCompararCSV(){
    if(S.files.length<2){ notify('Error','Necesitas 2 CSV'); return; }
    const delim=document.getElementById('compDelim').value;
    try{
        const [c1,c2]=await Promise.all([readText(S.files[0]),readText(S.files[1])]);
        const parse=content=>parseCSV(content,delim);
        const d1=parse(c1); const d2=parse(c2); const h1=d1[0]; const r1=d1.slice(1); const h2=d2[0]; const r2=d2.slice(1);
        const resultData=[]; const s1=new Set(r1.map(r=>JSON.stringify(r))); const s2=new Set(r2.map(r=>JSON.stringify(r)));
        r1.forEach(r=>{ if(!s2.has(JSON.stringify(r))) resultData.push([...r,'(Solo en '+S.files[0].name+')']); });
        r2.forEach(r=>{ if(!s1.has(JSON.stringify(r))) resultData.push([...r,'(Solo en '+S.files[1].name+')']); });
        if(resultData.length>0){ resultData.unshift([...h1,'Estado']); downloadCSV(resultData,`comparacion_${safeFileName(S.files[0].name)}_vs_${safeFileName(S.files[1].name)}.csv`); } else { notify('Info','Los archivos son idénticos'); increment(); }
        closeWorkspace();
    }catch(e){ notify('Error',e.message); }
}

function loadEstadisticas(parent){
    parent.innerHTML=`<h3><i class="fas fa-chart-bar"></i> Estadísticas</h3><p style="color:var(--text2);margin-bottom:20px">Calcula estadísticas.</p><div id="upStats"></div><div id="filesStats" style="margin-top:20px"></div><div style="margin-top:20px"><label class="checkbox"><input type="checkbox" id="siSum" checked> Suma</label><br><label class="checkbox"><input type="checkbox" id="siAvg" checked> Promedio</label><br><label class="checkbox"><input type="checkbox" id="siCount" checked> Conteo</label><br><label class="checkbox"><input type="checkbox" id="siMin" checked> Mínimo</label><br><label class="checkbox"><input type="checkbox" id="siMax" checked> Máximo</label></div><div style="margin-top:20px;display:flex;gap:10px;justify-content:flex-end"><button data-onclick="closeWorkspace()" class="btn btn-ghost"><i class="fas fa-times"></i> Cancelar</button><button data-onclick="doEstadisticas()" class="btn btn-primary"><i class="fas fa-chart-bar"></i> Calcular</button></div>`;
    createUpload(document.getElementById('upStats'),{accept:'.xlsx,.xls,.csv',multiple:false,onFiles:updateFileList}); createFileList(document.getElementById('filesStats'));
}

async function doEstadisticas(){
    if(S.files.length===0){ notify('Error','Selecciona archivo'); return; }
    try{
        const f=S.files[0]; const ext=f.name.split('.').pop().toLowerCase();
        let headers,data;
        if(ext==='csv'){ const content=await readText(f); const rows=parseCSV(content,detectCsvDelimiter(content)); headers=rows[0]; data=rows.slice(1); }
        else{ const wb=await loadWB(f); const sd=getJSON(wb,wb.SheetNames[0]); headers=sd[0]; data=sd.slice(1); }
        if(!headers?.length){ notify('Error','El archivo no contiene una fila de encabezados.'); return; }
        const metrics=[
            ['siSum','Suma',values=>values.length?values.reduce((sum,value)=>sum+value,0).toFixed(2):'N/A'],
            ['siAvg','Promedio',values=>values.length?(values.reduce((sum,value)=>sum+value,0)/values.length).toFixed(2):'N/A'],
            ['siCount','Conteo',values=>values.length],
            ['siMin','Mínimo',values=>values.length?Math.min(...values).toFixed(2):'N/A'],
            ['siMax','Máximo',values=>values.length?Math.max(...values).toFixed(2):'N/A']
        ].filter(([id])=>document.getElementById(id).checked);
        if(!metrics.length){ notify('Error','Selecciona al menos una estadística.'); return; }
        const stats=headers.map((header,index)=>{
            const numeric=data.map(row=>String(row[index]??'').trim()).filter(value=>value!=='').map(value=>Number(value.replace(',','.'))).filter(Number.isFinite);
            return [header,...metrics.map(([, ,calculate])=>calculate(numeric))];
        });
        const rh=['Columna',...metrics.map(([,label])=>label)];
        const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([rh,...stats]),'Estadísticas'); downloadWB(wb,`estadisticas_${f.name}`); closeWorkspace();
    }catch(e){ notify('Error',e.message); }
}

function loadValidar(parent){
    parent.innerHTML=`<h3><i class="fas fa-check-circle"></i> Validar RUC/DNI</h3><p style="color:var(--text2);margin-bottom:20px">Valida formato de documentos peruanos.</p><div id="upValid"></div><div id="filesValid" style="margin-top:20px"></div><div style="margin-top:20px;display:flex;gap:10px;justify-content:flex-end"><button data-onclick="closeWorkspace()" class="btn btn-ghost"><i class="fas fa-times"></i> Cancelar</button><button data-onclick="doValidar()" class="btn btn-primary"><i class="fas fa-check-circle"></i> Validar</button></div>`;
    createUpload(document.getElementById('upValid'),{accept:'.xlsx,.xls,.csv',multiple:false,onFiles:updateFileList}); createFileList(document.getElementById('filesValid'));
}

async function doValidar(){
    if(S.files.length===0){ notify('Error','Selecciona archivo'); return; }
    try{
        const f=S.files[0]; const ext=f.name.split('.').pop().toLowerCase();
        let headers,data;
        if(ext==='csv'){ const content=await readText(f); const rows=parseCSV(content,detectCsvDelimiter(content)); headers=rows[0]; data=rows.slice(1); }
        else{ const wb=await loadWB(f); const sd=getJSON(wb,wb.SheetNames[0]); headers=sd[0]; data=sd.slice(1); }
        if(!headers?.length){ notify('Error','El archivo no contiene una fila de encabezados.'); return; }
        const docCols=[]; headers.forEach((h,i)=>{ const lh=String(h??'').toLowerCase(); if(lh.includes('ruc')||lh.includes('dni')||lh.includes('documento')) docCols.push(i); });
        if(!docCols.length){ notify('Error','No encontré encabezados con RUC, DNI o documento.'); return; }
        const extraHeaders=docCols.flatMap(ci=>[`${headers[ci]} - Estado`,`${headers[ci]} - Tipo`,`${headers[ci]} - Error`]);
        const result=[[...headers,...extraHeaders]];
        for(const row of data){
            const checks=docCols.flatMap(ci=>{
                const v=String(row[ci]??'').replace(/\D/g,'');
                if(!v)return ['Vacío','','Sin valor'];
                if(v.length===11)return ['Formato válido','RUC',''];
                if(v.length===8)return ['Formato válido','DNI',''];
                return ['Formato inválido','',`Longitud: ${v.length}`];
            });
            result.push([...row,...checks]);
        }
        if(ext==='csv') downloadCSV(result,`validado_${f.name}`); else{ const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(result),'Validado'); downloadWB(wb,`validado_${f.name}`); }
        closeWorkspace();
    }catch(e){ notify('Error',e.message); }
}

// Initialize the app and always release the loading overlay.
function finishLoading(){
    const loading=document.getElementById('loading');
    if(loading) loading.classList.add('hidden');
}
try{
    checkReset();
    updateStats();
    if(typeof XLSX==='undefined') notify('Excel desactivado','No se pudo cargar SheetJS. Las herramientas CSV siguen disponibles; sirve la carpeta por HTTP y recarga para reintentar.');
}catch(error){
    console.error('No se pudo iniciar EXCELPRO:',error);
    notify('Error al iniciar EXCELPRO',error.message||'Recarga la página para intentarlo de nuevo.');
}finally{
    finishLoading();
}
console.log('%c EXCELPRO ','background:linear-gradient(45deg,#00E5FF,#00B8E6);color:#000;font-size:20px;font-weight:bold;padding:10px 20px;border-radius:5px;');
    
