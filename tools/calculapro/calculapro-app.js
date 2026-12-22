const S = { daily: 0, weekly: 0, monthly: 0, lastDate: null, weekKey: null, monthKey: null, files: [] };
let autoCalcTimer = null;
let stateStorageWritable = true;
try {
 const savedState = JSON.parse(localStorage.getItem('calculapro_state') || '{}');
 if(!savedState || typeof savedState !== 'object' || Array.isArray(savedState)) throw new Error('formato no válido');
 for(const key of ['daily','weekly','monthly']) if(savedState[key] !== undefined && (!Number.isSafeInteger(savedState[key]) || savedState[key] < 0)) throw new Error('contadores no válidos');
 Object.assign(S, savedState);
} catch(e) { stateStorageWritable = false; notify('Aviso de almacenamiento', `No se pudieron leer los contadores guardados; no se sobrescribirán: ${e.message}`); }
delete S.plan; S.files = [];
function saveState() { if(!stateStorageWritable) return; try { const { files, ...p } = S; localStorage.setItem('calculapro_state', JSON.stringify(p)); } catch(e) { stateStorageWritable = false; notify('No se guardaron los contadores', `El navegador no permitió escribir en el almacenamiento local: ${e.message}`); } }
function checkReset() {
 const now = new Date(); const today = now.toDateString(); const monthKey = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
 const weekStart = new Date(now); weekStart.setHours(0,0,0,0); weekStart.setDate(weekStart.getDate()-((weekStart.getDay()+6)%7));
 const weekKey = `${weekStart.getFullYear()}-${String(weekStart.getMonth()+1).padStart(2,'0')}-${String(weekStart.getDate()).padStart(2,'0')}`;
 if(S.lastDate !== today) { S.daily = 0; S.lastDate = today; }
 if(S.weekKey !== weekKey) { S.weekly = 0; S.weekKey = weekKey; }
 if(S.monthKey !== monthKey) { S.monthly = 0; S.monthKey = monthKey; }
 saveState();
}
function increment() { checkReset(); S.daily++; S.weekly++; S.monthly++; S.lastDate = new Date().toDateString(); saveState(); updateStats(); }
function updateStats() {
 document.getElementById('dailyOps').textContent = S.daily;
 document.getElementById('weeklyOps').textContent = S.weekly;
 document.getElementById('monthlyOps').textContent = S.monthly;
 document.getElementById('currentPlan').textContent = 'Sin cuenta';
 document.getElementById('currentPlan2').textContent = 'Sin cuenta';
 document.getElementById('dailyLimit').textContent = 'Local';
}
function resetStats() { if(!confirm('¿Reiniciar contadores?')) return; S.daily = 0; S.weekly = 0; S.monthly = 0; saveState(); updateStats(); notify('Reiniciado', 'Contadores puestos a cero'); }
function closeWorkspace() { document.getElementById('workspace').classList.remove('active'); document.body.style.overflow = 'auto'; S.files = []; }
function notify(title, msg, duration = 5000) { const n = document.createElement('div'); n.className = 'notification'; const heading = document.createElement('div'); heading.className = 'notification-title'; heading.textContent = title; const message = document.createElement('div'); message.className = 'notification-message'; message.textContent = msg; n.append(heading, message); document.getElementById('notifications').appendChild(n); setTimeout(() => { n.remove(); }, duration); }
function canPerform() { return true; }
function recordAutoCalculation() { window.clearTimeout(autoCalcTimer); autoCalcTimer = window.setTimeout(increment, 700); }
function getName(id) { const names = {'calculadora-financiera':'Calculadora Financiera','calculadora-igv':'Calculadora de IGV','calculadora-detraccion':'Calculadora de Detracción','calculadora-rentabilidad':'Calculadora de Rentabilidad','calculadora-amortizacion':'Calculadora de Amortización','calculadora-comisiones':'Calculadora de Comisiones','calculadora-rh':'Calculadora de RH','calculadora-estadistica':'Calculadora Estadística'}; return names[id] || id; }
function openTool(id) { document.getElementById('workspace').classList.add('active'); document.body.style.overflow = 'hidden'; document.getElementById('workspaceTitle').textContent = getName(id); loadTool(id); }
function loadTool(id) {
 const fields = {
 'calculadora-financiera': [['amount','Capital inicial (S/)','number','fas fa-money-bill-wave'],['rate','Tasa anual (%)','number','fas fa-percentage'],['months','Plazo (meses)','number','fas fa-calendar-alt']],
 'calculadora-igv': [['amount','Monto total con impuesto (S/)','number','fas fa-money-bill-wave'],['rate','Tasa aplicable (%)','number','fas fa-percentage','18']],
 'calculadora-detraccion': [['amount','Monto de operación (S/)','number','fas fa-money-bill-wave'],['rate','Tasa de detracción (%)','number','fas fa-percentage']],
 'calculadora-rentabilidad': [['investment','Inversión inicial (S/)','number','fas fa-seedling'],['final','Valor final (S/)','number','fas fa-chart-line']],
 'calculadora-amortizacion': [['amount','Préstamo (S/)','number','fas fa-money-bill-wave'],['rate','Tasa anual (%)','number','fas fa-percentage'],['months','Plazo (meses)','number','fas fa-calendar-alt']],
 'calculadora-comisiones': [['amount','Ventas (S/)','number','fas fa-shopping-cart'],['rate','Comisión (%)','number','fas fa-percentage']],
 'calculadora-rh': [['amount','Sueldo mensual (S/)','number','fas fa-money-bill-wave'],['months','Meses computables','number','fas fa-calendar-alt']],
 'calculadora-estadistica': [['values','Valores (separados por coma)','text','fas fa-list']]
 }[id];
 const descs = {'calculadora-financiera':'Estima el crecimiento de un capital inicial con tasa anual nominal y capitalización mensual; no incluye aportes periódicos.','calculadora-igv':'Separa un impuesto configurable de un total que ya lo incluye.','calculadora-detraccion':'Calcula una detracción estimada con la tasa que ingreses; verifica reglas y tasas vigentes.','calculadora-rentabilidad':'Compara inversión inicial con valor final; admite una pérdida.','calculadora-amortizacion':'Estima cuota fija y calendario completo con redondeo por cuota.','calculadora-comisiones':'Calcula comisiones de ventas, servicios y afines.','calculadora-rh':'Estimación simplificada de CTS; no reemplaza una liquidación laboral.','calculadora-estadistica':'Calcula medidas descriptivas de hasta 10 000 valores (varianza poblacional).'};
 const body = document.getElementById('workspaceBody');
 let html = `<p class="text-muted mb-20">${descs[id] || ''}</p>`;
 if(id === 'calculadora-igv') {
 html += `<div class="calc-form">${fields.map(([k,l,t,i,defaultValue])=>`<div class="form-group"><label class="form-label" for="calc_${k}"><i class="fas ${i}"></i>${l}</label><input id="calc_${k}" type="${t}" ${t==='number'?`min="0" step="${k==='months'?'1':'any'}" max="1000000000000" required ${defaultValue?`value="${defaultValue}"`:''}`:''} data-oninput="autoCalc('${id}')" placeholder="Ingresa el monto"></div>`).join('')}</div><div class="auto-calc-indicator"><i class="fas fa-sync-alt fa-spin"></i><span>Cálculo automático · tasa editable</span></div><div id="calcResult" class="result-card"></div>`;
 } else if(id === 'calculadora-amortizacion') {
 html += `<div class="calc-form">${fields.map(([k,l,t,i,defaultValue])=>`<div class="form-group"><label class="form-label" for="calc_${k}"><i class="fas ${i}"></i>${l}</label><input id="calc_${k}" type="${t}" ${t==='number'?`min="0" step="${k==='months'?'1':'any'}" max="1000000000000" required ${defaultValue?`value="${defaultValue}"`:''}`:''} data-oninput="autoCalc('${id}')" placeholder="Ingresa el valor"></div>`).join('')}</div><div class="calc-btn-container"><button data-onclick="generateAmortTable('${id}')" class="btn btn-primary"><i class="fas fa-table"></i> Generar calendario completo</button></div><div id="calcResult" class="result-card"></div>`;
 } else if(id === 'calculadora-estadistica') {
 html += `<div class="calc-form">${fields.map(([k,l,t,i])=>`<div class="form-group"><label class="form-label" for="calc_${k}"><i class="fas ${i}"></i>${l}</label><textarea id="calc_${k}" data-oninput="autoCalc('${id}')" placeholder="Ejemplo: 10, 20, 30, 40, 50" rows="3"></textarea></div>`).join('')}</div><div class="auto-calc-indicator"><i class="fas fa-sync-alt fa-spin"></i><span>Cálculo automático</span></div><div id="calcResult" class="result-card"></div>`;
 } else {
 html += `<div class="calc-form">${fields.map(([k,l,t,i,defaultValue])=>`<div class="form-group"><label class="form-label" for="calc_${k}"><i class="fas ${i}"></i>${l}</label><input id="calc_${k}" type="${t}" ${t==='number'?`min="0" step="${k==='months'?'1':'any'}" max="1000000000000" required ${defaultValue?`value="${defaultValue}"`:''}`:''} data-oninput="autoCalc('${id}')" placeholder="Ingresa el valor"></div>`).join('')}</div><div class="calc-btn-container"><button data-onclick="doCalc('${id}')" class="btn btn-primary"><i class="fas fa-calculator"></i> Calcular</button></div><div id="calcResult" class="result-card"></div>`;
 }
 body.innerHTML = html;
}
function autoCalc(toolId) {
 window.clearTimeout(autoCalcTimer);
 const result = document.getElementById('calcResult');
 if(!result) return;
 if(toolId === 'calculadora-igv') {
  const amount = document.getElementById('calc_amount').value;
  const rate = document.getElementById('calc_rate').value;
  if(!amount) { result.replaceChildren(); return; }
  try {
   const data = CalculaProCore.calculateTaxFromGross(amount, rate);
   result.innerHTML = resultMarkup('Desglose del impuesto', [
    ['Total ingresado', `S/ ${data.total.toFixed(2)}`],
    ['Base imponible', `S/ ${data.net.toFixed(2)}`],
    [`Impuesto (${data.rate.toFixed(2)}%)`, `S/ ${data.tax.toFixed(2)}`],
   ], 'La tasa es editable y se separa desde un total que ya incluye impuesto.');
   recordAutoCalculation();
  } catch(error) { showCalcError(result, error); }
  return;
 }
 if(toolId === 'calculadora-estadistica') {
  const raw = document.getElementById('calc_values').value.trim();
  if(!raw) { result.replaceChildren(); return; }
  try {
   const values = raw.split(/[;,\s]+/).filter(Boolean);
   const stats = CalculaProCore.calculateStatistics(values);
   const mode = stats.modes.length ? stats.modes.map(value => value.toFixed(4)).join(', ') : 'Sin moda (todos aparecen una vez)';
   result.innerHTML = resultMarkup('Estadísticas descriptivas', [
    ['Cantidad', String(stats.count)], ['Media', stats.mean.toFixed(4)], ['Mediana', stats.median.toFixed(4)],
    ['Moda', mode], ['Mínimo', stats.min.toFixed(4)], ['Máximo', stats.max.toFixed(4)],
    ['Rango', stats.range.toFixed(4)], ['Varianza poblacional', stats.variance.toFixed(4)],
    ['Desviación estándar poblacional', stats.standardDeviation.toFixed(4)],
   ], 'Se considera el conjunto completo de valores (varianza poblacional); máximo 10 000 datos.');
   recordAutoCalculation();
  } catch(error) { showCalcError(result, error); }
 }
}
function resultMarkup(title, rows, note = '') {
 const items = rows.map(([label, value], index) => `<div class="result-item${index === rows.length-1 ? ' result-total' : ''}"><div class="result-label">${label}:</div><div class="result-value">${value}</div></div>`).join('');
 return `<div class="result-header"><div class="result-title">${title}</div><div class="result-actions"><button class="btn-icon tooltip" type="button" data-onclick="copyRes()" aria-label="Copiar resultado"><i class="fas fa-copy"></i><span class="tooltiptext">Copiar</span></button></div></div><div class="result-content">${items}</div>${note?`<p class="calc-note">${note}</p>`:''}`;
}
function showCalcError(result, error) {
 result.replaceChildren();
 const message = document.createElement('p');
 message.className = 'calc-error';
 message.setAttribute('role','alert');
 message.textContent = error.message || 'No se pudo completar el cálculo.';
 result.appendChild(message);
}
function doCalc(toolId) {
 if(!canPerform()) return;
 const result = document.getElementById('calcResult');
 const raw = key => document.getElementById(`calc_${key}`)?.value.trim() ?? '';
 try {
  let title = '', rows = [], note = '';
  if(toolId === 'calculadora-detraccion') {
   const data = CalculaProCore.calculateDetraction(raw('amount'),raw('rate'));
   title='Estimación de detracción';
   rows=[['Monto de operación',`S/ ${data.amount.toFixed(2)}`],['Tasa aplicada',`${data.rate.toFixed(2)}%`],['Detracción estimada',`S/ ${data.detraction.toFixed(2)}`],['Saldo después de detracción',`S/ ${data.balance.toFixed(2)}`]];
   note='La tasa la ingresas tú. Confirma su vigencia, el tipo de operación y las reglas aplicables.';
  } else if(toolId === 'calculadora-rentabilidad') {
   const data = CalculaProCore.calculateProfitability(raw('investment'),raw('final'));
   title='Rentabilidad simple';
   rows=[['Inversión inicial',`S/ ${data.investment.toFixed(2)}`],['Valor final',`S/ ${data.finalValue.toFixed(2)}`],['Ganancia / pérdida',`S/ ${data.gain.toFixed(2)}`],['Variación sobre la inversión',`${data.returnPercent.toFixed(2)}%`]];
   note='No incluye inflación, impuestos, comisiones ni el plazo de la inversión.';
  } else if(toolId === 'calculadora-comisiones') {
   const data = CalculaProCore.calculateCommission(raw('amount'),raw('rate'));
   title='Comisión estimada';
   rows=[['Ventas',`S/ ${data.sales.toFixed(2)}`],['Tasa aplicada',`${data.rate.toFixed(2)}%`],['Comisión',`S/ ${data.commission.toFixed(2)}`]];
  } else if(toolId === 'calculadora-rh') {
   const data = CalculaProCore.calculateCts(raw('amount'),raw('months'));
   title='Estimación simplificada de CTS';
   rows=[['Sueldo mensual',`S/ ${data.monthlySalary.toFixed(2)}`],['Meses computables',`${data.months} de 12`],['CTS estimada',`S/ ${data.estimate.toFixed(2)}`]];
   note='Fórmula simplificada sueldo × meses / 12. No incorpora gratificaciones, asignaciones, régimen laboral ni otros componentes.';
  } else if(toolId === 'calculadora-financiera') {
   const data = CalculaProCore.calculateFutureValue(raw('amount'),raw('rate'),raw('months'));
   title='Proyección de valor futuro';
   rows=[['Capital inicial',`S/ ${data.principal.toFixed(2)}`],['Tasa anual ingresada',`${data.annualRate.toFixed(2)}%`],['Plazo',`${data.months} meses`],['Interés estimado',`S/ ${data.interest.toFixed(2)}`],['Valor futuro estimado',`S/ ${data.futureValue.toFixed(2)}`]];
   note='La tasa anual se divide entre 12 y se capitaliza mensualmente; no se consideran aportes ni comisiones.';
  } else {
   throw new Error('Selecciona una calculadora válida.');
  }
  result.innerHTML = resultMarkup(title,rows,note);
  increment();
 } catch(error) { showCalcError(result,error); }
}
function generateAmortTable(toolId) {
 if(!canPerform()) return;
 const result = document.getElementById('calcResult');
 const raw = key => document.getElementById(`calc_${key}`)?.value.trim() ?? '';
 try {
  const data = CalculaProCore.calculateAmortization(raw('amount'),raw('rate'),raw('months'));
  const tableRows = data.schedule.map(row=>`<tr><td>${row.month}</td><td>S/ ${row.payment.toFixed(2)}</td><td>S/ ${row.interest.toFixed(2)}</td><td>S/ ${row.principal.toFixed(2)}</td><td>S/ ${row.balance.toFixed(2)}</td></tr>`).join('');
  const csv = ['Mes,Cuota,Interés,Capital,Saldo',...data.schedule.map(row=>`${row.month},${row.payment.toFixed(2)},${row.interest.toFixed(2)},${row.principal.toFixed(2)},${row.balance.toFixed(2)}`)].join('\r\n');
  result.innerHTML = `${resultMarkup('Calendario de amortización',[
   ['Préstamo',`S/ ${data.principal.toFixed(2)}`],['Tasa anual ingresada',`${data.annualRate.toFixed(2)}%`],
   ['Plazo',`${data.months} meses`],['Cuota regular estimada',`S/ ${data.monthlyPayment.toFixed(2)}`],
   ['Intereses totales',`S/ ${data.totalInterest.toFixed(2)}`],['Total pagado',`S/ ${data.totalPaid.toFixed(2)}`],
  ],'Estimación de cuota fija, sin incluir seguros, comisiones ni otros cargos. La última cuota puede ajustarse por redondeo.')}`+
  `<div class="calc-btn-container"><button class="btn-icon" type="button" id="downloadAmortCsv"><i class="fas fa-download"></i> Descargar CSV</button></div>`+
  `<div class="amortization-scroll"><table class="amortization-table"><thead><tr><th>Mes</th><th>Cuota</th><th>Interés</th><th>Capital</th><th>Saldo</th></tr></thead><tbody>${tableRows}</tbody></table></div>`;
  document.getElementById('downloadAmortCsv').addEventListener('click',()=>downloadText('calculapro-amortizacion.csv',csv,'text/csv;charset=utf-8'));
  increment();
 } catch(error) { showCalcError(result,error); }
}
function downloadText(name,text,type) {
 const url=URL.createObjectURL(new Blob([text],{type}));
 const link=document.createElement('a'); link.href=url; link.download=name; link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function getCurrentToolId() {
 const title = document.getElementById('workspaceTitle').textContent;
 const reverseNames = {'Calculadora Financiera':'calculadora-financiera','Calculadora de IGV':'calculadora-igv','Calculadora de Detracción':'calculadora-detraccion','Calculadora de Rentabilidad':'calculadora-rentabilidad','Calculadora de Amortización':'calculadora-amortizacion','Calculadora de Comisiones':'calculadora-comisiones','Calculadora de RH':'calculadora-rh','Calculadora Estadística':'calculadora-estadistica'};
 return reverseNames[title] || '';
}
async function copyRes() {
 const resultDiv = document.getElementById('calcResult');
 if(!resultDiv || !resultDiv.querySelector('.result-item')) { notify('Error', 'No hay un resultado válido para copiar'); return; }
 const resultItems = resultDiv.querySelectorAll('.result-item');
 let textToCopy = '';
 resultItems.forEach(item => {
 const label = item.querySelector('.result-label')?.textContent || '';
 const value = item.querySelector('.result-value')?.textContent || '';
 if(label && value) textToCopy += `${label}: ${value}\n`;
 });
 if(!textToCopy.trim()) textToCopy = resultDiv.textContent.replace(/\s+/g, ' ').trim();
 try {
  if(navigator.clipboard?.writeText) await navigator.clipboard.writeText(textToCopy);
  else {
   const textarea = document.createElement('textarea'); textarea.value = textToCopy; textarea.setAttribute('readonly',''); textarea.style.position='fixed'; textarea.style.opacity='0'; document.body.appendChild(textarea); textarea.select();
   const copied = document.execCommand('copy'); textarea.remove(); if(!copied) throw new Error('El navegador no permitió copiar.');
  }
  notify('Copiado', 'Resultado copiado al portapapeles');
 } catch(error) { notify('No se pudo copiar', 'Selecciona el resultado y cópialo manualmente.'); }
}
try { checkReset(); updateStats(); } catch(error) { console.error('Error al iniciar CALCULAPRO:', error); notify('Error', 'No se pudo iniciar CALCULAPRO'); }
document.getElementById('loading').classList.add('hidden');
console.log('%c CALCULAPRO ', 'background:linear-gradient(45deg,#00E5FF,#00B8E6);color:#000;font-size:20px;font-weight:bold;padding:10px 20px;border-radius:5px;');
