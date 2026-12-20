(() => {
  'use strict';
  const root = document.getElementById('toolApp');
  if (!root) return;
  const id = root.dataset.tool;
  const info = {
    cvpro: ['CVPRO', 'fa-id-card', 'Organiza tu experiencia en un currículum claro, listo para imprimir o guardar como PDF.'],
    coderai: ['CODERAI', 'fa-code', 'Herramientas locales para trabajar con texto y código. No ejecuta código ni usa IA.'],
    estudiai: ['ESTUDIAI', 'fa-graduation-cap', 'Crea tarjetas, practica con preguntas aleatorias y refuerza lo que requiere más repaso.'],
    negociai: ['NEGOCIAI', 'fa-lightbulb', 'Estructura una idea de negocio y estima cuántas ventas cubrirían tus costos fijos.'],
    stockcalc: ['STOCKCALC', 'fa-boxes-stacked', 'Estima el punto de reposición y la cobertura usando tus ventas y existencias.'],
    preciopro: ['PRECIOPRO', 'fa-tags', 'Calcula un precio de referencia a partir de costos, margen e IGV.'],
    legaldoc: ['LEGALDOC', 'fa-file-signature', 'Prepara borradores administrativos para revisar antes de utilizarlos.'],
    linkpro: ['LINKPRO', 'fa-link', 'Reúne enlaces de contacto para compartirlos con tus clientes.'],
    menupro: ['MENUPRO', 'fa-utensils', 'Diseña una carta digital y descárgala como archivo HTML para alojarla.'],
    biopro: ['BIOPRO', 'fa-address-card', 'Crea una tarjeta profesional descargable con tus datos y enlaces.'],
    webtools: ['WEBTOOLS PRO', 'fa-screwdriver-wrench', 'Valida y transforma texto, JSON, URL, Base64 y colores en tu navegador.']
  }[id];
  if (!info) { root.innerHTML = '<p>Herramienta no encontrada.</p>'; return; }
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeUrl = value => /^(https?:\/\/|mailto:|tel:)/i.test(String(value || '').trim()) ? String(value).trim() : '';
  const requiredFields = {
    cvpro: ['name', 'role'],
    estudiai: ['cards'],
    negociai: ['idea', 'price', 'variable', 'fixed'],
    stockcalc: ['daily', 'lead'],
    preciopro: ['cost', 'margin'],
    legaldoc: ['sender', 'recipient', 'subject', 'body'],
    menupro: ['restaurant', 'items'],
    biopro: ['name']
  };
  const required = name => requiredFields[id]?.includes(name) ? 'required' : '';
  const input = (label, name, type = 'text', placeholder = '', value = '') => `<label class="suite-field">${label}<input name="${name}" type="${type}" placeholder="${placeholder}" ${value ? `value="${value}"` : ''} ${required(name)} ${type === 'number' ? 'min="0" step="any" inputmode="decimal"' : ''}></label>`;
  const area = (label, name, placeholder = '', rows = 5) => `<label class="suite-field">${label}<textarea name="${name}" rows="${rows}" placeholder="${placeholder}" ${required(name)}></textarea></label>`;
  const select = (label, name, options) => `<label class="suite-field">${label}<select name="${name}">${options.map(([v,t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;
  const forms = {
    cvpro: input('Nombre completo','name')+input('Puesto al que postulas','role')+input('Correo','email','email')+input('Teléfono','phone')+area('Perfil profesional','profile','Resume tu experiencia y fortalezas.',3)+area('Experiencia (una por línea)','experience','Cargo | Empresa | Periodo | Logro',4)+area('Educación (una por línea)','education','Estudio | Institución | Año',3)+input('Habilidades (separadas por coma)','skills'),
    coderai: select('Operación','mode',[['json','Validar y formatear JSON'],['url','Codificar/decodificar URL'],['base64','Codificar/decodificar Base64 UTF‑8'],['regex','Probar expresión regular'],['sql','Crear consulta SQL básica'],['explain','Explicación local del fragmento']])+select('Acción de conversión','action',[['format','Formatear / decodificar'],['minify','Minificar / codificar']])+input('Expresión regular (solo para probar regex)','pattern')+select('Acción SQL','sqlAction',[['select','SELECT'],['insert','INSERT'],['update','UPDATE'],['delete','DELETE']])+input('Tabla / colección','table','text','clientes')+input('Columnas (separadas por coma)','columns','text','id, nombre, correo')+area('Entrada','source','Pega JSON, texto, URL o código.',8),
    estudiai: input('Tema','topic')+area('Preguntas y respuestas (una por línea: pregunta | respuesta)','cards','¿Qué es el IGV? | Impuesto General a las Ventas',8),
    negociai: input('Idea o negocio','idea')+input('Ciudad o mercado','market')+input('Cliente principal','customer')+input('Precio promedio por venta (S/)','price','number')+input('Costo variable por venta (S/)','variable','number')+input('Gastos fijos mensuales (S/)','fixed','number'),
    stockcalc: input('Unidades vendidas por día','daily','number')+input('Días de reposición del proveedor','lead','number')+input('Días extra de seguridad','safety','number')+input('Stock actual','stock','number')+input('Costo por unidad (S/)','unitCost','number')+input('Unidades vendidas durante el periodo','sold','number')+input('Stock promedio del periodo','average','number')+input('Días del periodo','period','number'),
    preciopro: input('Costo del producto o servicio (S/)','cost','number')+input('Otros costos directos (S/)','extra','number')+input('Gastos asignados por unidad (S/)','overhead','number')+input('Margen deseado sobre el precio (%)','margin','number')+input('IGV aplicable (%)','igv','number','18','18'),
    legaldoc: select('Tipo de borrador','docType',[['solicitud','Carta de solicitud'],['presentacion','Carta de presentación'],['comercial','Carta comercial'],['constancia','Constancia simple'],['acta','Acta de reunión'],['acuerdo','Acuerdo comercial básico'],['comunicacion','Comunicación administrativa']])+input('Lugar y fecha','place','text','Huancayo, Perú')+input('Emisor','sender')+input('Destinatario','recipient')+input('Asunto','subject')+area('Contenido o acuerdos','body','Escribe los hechos y datos que deben aparecer.',7),
    linkpro: input('Número de WhatsApp con código de país, sin +','phone','tel','51999999999')+area('Mensaje inicial de WhatsApp','message','Hola, deseo más información.',2)+input('Correo de contacto','email','email')+input('Sitio web','website','url','https://')+input('Instagram (usuario o URL)','instagram')+input('Facebook (URL)','facebook'),
    menupro: input('Nombre del restaurante','restaurant')+input('Descripción o dirección','description')+area('Productos (una por línea: categoría | nombre | descripción | precio)','items','Bebidas | Limonada | Limón y hierbabuena | 8.00',9),
    biopro: input('Nombre o negocio','name')+input('Profesión o actividad','role')+area('Descripción breve','bio','Qué haces y cómo ayudas a tus clientes.',3)+input('WhatsApp con código de país, sin +','phone','tel','51999999999')+input('Correo','email','email')+area('Enlaces (uno por línea: nombre | URL)','links','Portafolio | https://ejemplo.com',5),
    webtools: select('Herramienta','mode',[['json','Validador y formateador JSON'],['url','Codificador/decodificador URL'],['base64','Codificador/decodificador Base64 UTF‑8'],['words','Contador de palabras'],['uuid','Generador UUID'],['password','Generador de contraseña'],['color','Conversor HEX/RGB'],['html','Embellecedor HTML básico']])+select('Acción','action',[['format','Formatear / convertir'],['minify','Minificar cuando corresponda']])+input('Color HEX (solo para conversor de color)','color','text','#00e5ff')+input('Longitud (solo para contraseña)','length','number','20')+area('Entrada','source','Escribe o pega aquí.',8)
  };
  root.innerHTML = `<header class="suite-header"><a href="../../index.html" class="back-link"><i class="fas fa-arrow-left"></i> SBM TECH</a><div><h1><i class="fas ${info[1]}"></i> ${info[0]}</h1><p>${info[2]}</p></div></header><main class="suite-main"><p class="suite-note"><strong>Privacidad:</strong> los datos se procesan en este navegador; no se envían a una cuenta ni a un servicio de IA.</p><form id="suiteForm" class="suite-form">${forms[id]}<div class="suite-actions"><button class="btn btn-primary" type="submit">${id === 'cvpro' || id === 'legaldoc' ? 'Preparar documento' : id === 'estudiai' ? 'Crear tarjetas de estudio' : id === 'coderai' || id === 'webtools' ? 'Procesar datos' : 'Generar resultado'}</button><button class="btn btn-ghost" type="reset">Limpiar formulario</button></div></form><section id="suiteResult" class="suite-result" aria-live="polite"></section></main><footer class="tool-legal-footer" aria-label="Información legal"><span>&copy; 2026 SBM TECH E.I.R.L. · RUC 20616631528 · <a href="../../privacidad.html">Privacidad</a> · <a href="../../terminos.html">Términos</a> · <a href="../../cookies.html">Cookies</a> · <a href="../../reembolsos.html">Reembolsos</a> · <a href="../../libro-reclamaciones.html">Libro de Reclamaciones</a></span></footer>`;
  const form = root.querySelector('#suiteForm'), result = root.querySelector('#suiteResult');
  let studyCards = [];
  let quizSession = null;
  const val = name => new FormData(form).get(name)?.toString().trim() || '';
  const resultText = (title, text) => { result.innerHTML = `<h2>${esc(title)}</h2><pre class="suite-output">${esc(text)}</pre><button type="button" class="btn btn-ghost" data-copy-output>Copiar resultado</button>`; };
  const printResult = (title, html) => { result.innerHTML = `<div class="suite-document" id="suiteDocument"><h2>${esc(title)}</h2>${html}</div><div class="suite-actions"><button type="button" class="btn btn-primary" data-print>Imprimir / guardar como PDF</button><button type="button" class="btn btn-ghost" data-download-html>Descargar HTML</button></div>`; };
  function run() {
    if (id === 'cvpro') {
      const name=val('name'), role=val('role'); if(!name||!role){resultText('Faltan datos','Completa el nombre y el puesto.');return;}
      const list=(s)=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>`<li>${esc(x)}</li>`).join('');
      printResult(name,`<p><strong>${esc(role)}</strong> · ${esc(val('email'))} · ${esc(val('phone'))}</p><h3>Perfil</h3><p>${esc(val('profile'))}</p><h3>Experiencia</h3><ul>${list(val('experience'))}</ul><h3>Educación</h3><ul>${list(val('education'))}</ul><h3>Habilidades</h3><p>${esc(val('skills'))}</p>`); return;
    }
    if (id === 'legaldoc') {
      const title=form.elements.docType.selectedOptions[0].textContent;
      printResult(title,`<p>${esc(val('place'))}</p><p><strong>Para:</strong> ${esc(val('recipient'))}<br><strong>De:</strong> ${esc(val('sender'))}</p><h3>${esc(val('subject'))}</h3><p class="suite-paragraph">${esc(val('body')).replace(/\n/g,'<br>')}</p><p>Atentamente,</p><p>${esc(val('sender'))}</p><p class="suite-disclaimer">Borrador generado automáticamente. Revísalo y solicita asesoría profesional cuando corresponda; no constituye asesoría legal ni garantiza validez jurídica.</p>`); return;
    }
    if (id === 'estudiai') {
      quizSession=null;
      studyCards=val('cards').split(/\r?\n/).map(line=>line.split('|').map(s=>s.trim())).filter(a=>a.length>=2&&a[0]&&a[1]);
      if(!studyCards.length){resultText('Agrega material','Escribe al menos una línea con el formato pregunta | respuesta.');return;}
      result.innerHTML=`<h2>${esc(val('topic')||'Tarjetas de estudio')} · ${studyCards.length} tarjetas</h2><div class="suite-cards">${studyCards.map(c=>`<details><summary>${esc(c[0])}</summary><p>${esc(c[1])}</p></details>`).join('')}</div><button type="button" class="btn btn-primary" data-quiz>Iniciar práctica</button><div id="quizResult"></div>`;return;
    }
    if(id==='coderai'){
      const source=val('source'), mode=val('mode'); let out='';
      try {
        if(mode==='json') out=val('action')==='minify'?JSON.stringify(JSON.parse(source)):JSON.stringify(JSON.parse(source),null,2);
        else if(mode==='url') out=val('action')==='minify'?encodeURIComponent(source):decodeURIComponent(source.replace(/\+/g,'%20'));
        else if(mode==='base64') out=val('action')==='minify'?btoa(unescape(encodeURIComponent(source))):decodeURIComponent(escape(atob(source)));
        else if(mode==='regex') { const rx=new RegExp(val('pattern')); out=source.split(/\r?\n/).map((line,i)=>`${i+1}: ${rx.test(line)?'coincide':'no coincide'} · ${line}`).join('\n'); }
        else if(mode==='sql') {
          const table=val('table')||'tabla', cols=val('columns').split(',').map(s=>s.trim()).filter(Boolean), action=val('sqlAction');
          const q=s=>'`'+s.replace(/`/g,'')+'`';
          if ((action==='insert'||action==='update')&&!cols.length) throw Error('columns required');
          out=action==='select'?`SELECT ${cols.map(q).join(', ')||'*'}\nFROM ${q(table)}\nLIMIT 100;`:action==='delete'?`DELETE FROM ${q(table)}\nWHERE id = ?;`:action==='insert'?`INSERT INTO ${q(table)} (${cols.map(q).join(', ')})\nVALUES (${cols.map(()=>'?').join(', ')});`:`UPDATE ${q(table)}\nSET ${cols.map(c=>q(c)+' = ?').join(', ')}\nWHERE id = ?;`;
        }
        else out=`Análisis local básico:\n- Caracteres: ${source.length}\n- Líneas: ${source?source.split(/\r?\n/).length:0}\n- Palabras: ${source.trim()?source.trim().split(/\s+/).length:0}\n\nNo se ejecutó ni se envió el código a una IA.`;
      } catch(e){out='No se pudo procesar la entrada. Revisa el formato, el patrón o la codificación.';}
      resultText('Resultado',out);return;
    }
    if(id==='webtools'){
      const source=val('source'), mode=val('mode');let out='';
      try {
        if(mode==='json') out=val('action')==='minify'?JSON.stringify(JSON.parse(source)):JSON.stringify(JSON.parse(source),null,2);
        else if(mode==='url') out=val('action')==='minify'?encodeURIComponent(source):decodeURIComponent(source.replace(/\+/g,'%20'));
        else if(mode==='base64') out=val('action')==='minify'?btoa(unescape(encodeURIComponent(source))):decodeURIComponent(escape(atob(source)));
        else if(mode==='words') out=`Palabras: ${source.trim()?source.trim().split(/\s+/).length:0}\nCaracteres: ${source.length}\nCaracteres sin espacios: ${source.replace(/\s/g,'').length}\nLíneas: ${source?source.split(/\r?\n/).length:0}`;
        else if(mode==='uuid') out=crypto.randomUUID();
        else if(mode==='password') {const chars='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%_-';const n=Math.max(8,Math.min(128,Number(val('length'))||20)),bytes=crypto.getRandomValues(new Uint8Array(n));out=Array.from(bytes,b=>chars[b%chars.length]).join('');}
        else if(mode==='color') {const hex=val('color').replace('#','');if(!/^(?:[\da-f]{3}|[\da-f]{6})$/i.test(hex))throw Error();const full=hex.length===3?[...hex].map(x=>x+x).join(''):hex;const rgb=full.match(/../g).map(x=>parseInt(x,16));out=`HEX: #${full.toUpperCase()}\nRGB: rgb(${rgb.join(', ')})\nHSL: ${(()=>{let[r,g,b]=rgb.map(x=>x/255),max=Math.max(r,g,b),min=Math.min(r,g,b),h,s,l=(max+min)/2;if(max===min)h=s=0;else{let d=max-min;s=l>.5?d/(2-max-min):d/(max+min);switch(max){case r:h=(g-b)/d+(g<b?6:0);break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}h/=6;}return `${Math.round(h*360)} ${Math.round(s*100)}% ${Math.round(l*100)}%`;})()}`;}
        else out=source.replace(/>\s*</g,'>\n<').trim();
      }catch(e){out='No se pudo procesar. Revisa el formato de entrada.';}
      resultText('Resultado',out);return;
    }
    if(id==='stockcalc'){
      const n=k=>Number(val(k)),daily=n('daily'),lead=n('lead'),safety=n('safety'),stock=n('stock'),sold=n('sold'),average=n('average'),period=n('period');
      if(!(daily>=0&&lead>0&&safety>=0)){resultText('Revisa los datos','Ventas diarias y días de reposición deben ser válidos; reposición debe ser mayor que cero.');return;}
      const reorder=Math.ceil(daily*(lead+safety)),max=Math.ceil(daily*(lead+safety+7)),turnover=average>0&&period>0?sold/average*(365/period):null,days= daily>0?stock/daily:Infinity;
      resultText('Recomendación de inventario',`Punto de reposición: ${reorder} unidades\nStock objetivo sugerido (7 días adicionales): ${max} unidades\nStock actual: ${stock||0}\nCompra sugerida para llegar al objetivo: ${Math.max(0,max-(stock||0))} unidades\nCobertura actual: ${Number.isFinite(days)?days.toFixed(1)+' días':'sin consumo diario'}\nRotación anual estimada: ${turnover===null?'ingresa ventas, stock promedio y periodo':turnover.toFixed(2)+' veces'}\nValor aproximado del stock actual: S/ ${((stock||0)*(n('unitCost')||0)).toFixed(2)}\n\nEstimación basada en los datos ingresados; ajusta estacionalidad, mermas y plazos reales.`);return;
    }
    if(id==='preciopro'){
      const n=k=>Number(val(k)),base=n('cost')+n('extra')+n('overhead'),margin=n('margin')/100,igv=(n('igv')||0)/100;
      if(!(base>0)||margin<0||margin>=1||igv<0){resultText('Revisa los datos','El costo debe ser mayor que cero; el margen debe estar entre 0% y 99.99%.');return;}
      const net=base/(1-margin),tax=net*igv;resultText('Precio recomendado',`Costo total unitario: S/ ${base.toFixed(2)}\nPrecio de venta sin IGV: S/ ${net.toFixed(2)}\nIGV estimado: S/ ${tax.toFixed(2)}\nPrecio final sugerido: S/ ${(net+tax).toFixed(2)}\nUtilidad bruta: S/ ${(net-base).toFixed(2)}\nMargen sobre venta: ${(100*(net-base)/net).toFixed(2)}%`);return;
    }
    if(id==='negociai'){
      const title=val('idea'),price=Number(val('price')),cost=Number(val('variable')),fixed=Number(val('fixed'));
      if(!title){resultText('Describe tu idea','Escribe el producto, servicio o negocio que quieres evaluar.');return;}
      const contribution=price-cost,units=contribution>0?Math.ceil(fixed/contribution):null;
      resultText('Plan inicial de negocio',`Idea: ${title}\nMercado: ${val('market')||'por definir'}\nCliente: ${val('customer')||'por definir'}\n\nValidación esta semana:\n1. Conversa con cinco posibles clientes y registra sus problemas reales.\n2. Presenta una oferta concreta y mide consultas y compras, no solo likes.\n3. Compara tres alternativas y aclara qué diferencia tu propuesta.\n4. Revisa costos, entrega, permisos y flujo de caja antes de invertir.\n\nMargen de contribución por venta: S/ ${contribution.toFixed(2)}\nVentas mensuales para cubrir gastos fijos: ${units===null?'revisa que el precio supere el costo variable':units+' ventas'}\n\nEstimación orientativa, no es un estudio de mercado ni una recomendación financiera.`);return;
    }
    if(id==='linkpro'){
      const phone=val('phone').replace(/\D/g,''), message=val('message'), wa=phone?`https://wa.me/${phone}${message?'?text='+encodeURIComponent(message):''}`:'';
      const instagram=val('instagram')?(/^https?:\/\//i.test(val('instagram'))?val('instagram'):'https://instagram.com/'+val('instagram').replace(/^@/,'')):'';
      const links=[['WhatsApp',wa],['Correo',val('email')?'mailto:'+val('email'): ''],['Sitio web',safeUrl(val('website'))],['Instagram',safeUrl(instagram)],['Facebook',safeUrl(val('facebook'))]] .filter(x=>x[1]);
      if(!links.length){resultText('Agrega un contacto','Completa al menos un dato para crear enlaces.');return;}
      result.innerHTML=`<h2>Enlaces listos</h2><ul>${links.map(([name,url])=>`<li><strong>${esc(name)}:</strong> <a href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a> <button type="button" class="btn btn-ghost" data-copy="${esc(url)}">Copiar</button></li>`).join('')}</ul>${wa?'<div id="suiteQr"></div>':''}`;
      if(wa&&window.QRCodeLib) QRCodeLib.toCanvas(wa,{width:220}).then(canvas=>root.querySelector('#suiteQr')?.append(canvas)).catch(()=>{});return;
    }
    if(id==='menupro'){
      const items=val('items').split(/\r?\n/).map(line=>line.split('|').map(x=>x.trim())).filter(row=>row.length>=4&&row[1]);
      if(!val('restaurant')||!items.length){resultText('Completa la carta','Ingresa el nombre del restaurante y al menos un producto con categoría, nombre, descripción y precio.');return;}
      const html=`<h1>${esc(val('restaurant'))}</h1><p>${esc(val('description'))}</p>`+[...new Set(items.map(x=>x[0]))].map(cat=>`<h2>${esc(cat)}</h2><ul>${items.filter(x=>x[0]===cat).map(x=>`<li><strong>${esc(x[1])}</strong> — ${esc(x[2])} <b>S/ ${esc(x[3])}</b></li>`).join('')}</ul>`).join('');
      try { localStorage.setItem('menupro_draft',JSON.stringify({restaurant:val('restaurant'),description:val('description'),items:val('items')})); } catch(error) { /* La exportación funciona aunque el navegador no permita guardar el borrador. */ }
      printResult(val('restaurant'),html);return;
    }
    if(id==='biopro'){
      if(!val('name')){resultText('Completa tu perfil','Escribe tu nombre o negocio.');return;}
      const phone=val('phone').replace(/\D/g,''),links=val('links').split(/\r?\n/).map(x=>x.split('|').map(y=>y.trim())).filter(x=>x.length>1&&safeUrl(x[1]));
      const all=[...(phone?[['WhatsApp','https://wa.me/'+phone]]:[]),...(val('email')?[['Correo','mailto:'+val('email')]]:[]),...links];
      const html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(val('name'))}</title><style>body{font:16px system-ui;max-width:560px;margin:4rem auto;padding:1.5rem;color:#15233b;background:#f3f7fb}main{background:white;padding:2rem;border-radius:20px}a{display:block;padding:1rem;margin:.6rem 0;background:#e8f8fb;border-radius:12px;color:#064e60;text-decoration:none}</style><main><h1>${esc(val('name'))}</h1><h2>${esc(val('role'))}</h2><p>${esc(val('bio'))}</p>${all.map(([n,u])=>`<a href="${esc(u)}">${esc(n)}</a>`).join('')}</main>`;
      result.innerHTML=`<h2>Vista previa de tarjeta</h2><div class="suite-output"><strong>${esc(val('name'))}</strong><p>${esc(val('role'))}</p><p>${esc(val('bio'))}</p>${all.map(([n,u])=>`<p><a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a></p>`).join('')}</div><button type="button" class="btn btn-primary" data-download-profile>Descargar página HTML</button><p class="suite-note">La descarga crea un archivo local; publicarlo y disponer de un enlace requiere alojamiento web.</p>`;
      result.querySelector('[data-download-profile]').addEventListener('click',()=>download(`${val('name').replace(/[^a-z0-9_-]+/gi,'-')||'perfil'}-biopro.html`,html,'text/html'));return;
    }
  }
  function download(name,text,type='text/plain') { const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000); }
  form.addEventListener('submit',event=>{event.preventDefault();if(!form.reportValidity())return;run();});
  form.addEventListener('reset',()=>{setTimeout(()=>{result.replaceChildren();studyCards=[];quizSession=null;},0);});
  result.addEventListener('click',event=>{
    if(event.target.closest('[data-print]')) { const doc=root.querySelector('#suiteDocument');if(!doc)return;const w=window.open('','_blank');if(!w){alert('Permite ventanas emergentes para imprimir el documento.');return;}w.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(info[0])}</title><style>body{font:15px Arial;max-width:800px;margin:40px auto;line-height:1.55}h1,h2{color:#123}li{margin:.35rem 0}.suite-disclaimer{font-size:12px;color:#555;border-top:1px solid #ccc;padding-top:1em}@media print{button{display:none}}</style>${doc.outerHTML}`);w.document.close();w.focus();w.print(); }
    if(event.target.closest('[data-download-html]')) { const doc=root.querySelector('#suiteDocument');if(doc)download(`${info[0].toLowerCase()}-documento.html`,`<!doctype html><meta charset="utf-8"><title>${esc(info[0])}</title><main>${doc.innerHTML}</main>`,'text/html'); }
    if(event.target.closest('[data-copy-output]')) { const text=result.querySelector('.suite-output')?.textContent||result.innerText;navigator.clipboard?.writeText(text).then(()=>alert('Copiado al portapapeles.')).catch(()=>{}); }
    const copy=event.target.closest('[data-copy]');if(copy){navigator.clipboard?.writeText(copy.dataset.copy).then(()=>alert('Enlace copiado.')).catch(()=>{});}
    if(event.target.closest('[data-quiz]')) startQuiz();
    if(event.target.closest('[data-restart-quiz]')) startQuiz();
    if(event.target.closest('[data-retry-missed]')&&quizSession) startQuiz(quizSession.missed);
    const answerButton=event.target.closest('[data-answer]');
    if(answerButton){
      const answer=root.querySelector('#quizResult [data-answer-text]');
      if(!answer||!quizSession||quizSession.graded)return;
      answer.hidden=false;
      answerButton.disabled=true;
      root.querySelectorAll('#quizResult [data-grade]').forEach(button=>{button.disabled=false;});
    }
    const gradeButton=event.target.closest('[data-grade]');
    if(gradeButton&&quizSession&&!quizSession.graded){
      const card=quizSession.cards[quizSession.index];
      quizSession.graded=true;
      if(gradeButton.dataset.grade==='known')quizSession.known++;
      else quizSession.missed.push(card);
      quizSession.index++;
      renderQuizCard();
    }
  });
  function startQuiz(cards=studyCards){
    const area=root.querySelector('#quizResult');if(!area||!cards.length)return;
    const shuffled=[...cards];
    for(let i=shuffled.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
    }
    quizSession={cards:shuffled,index:0,known:0,missed:[],graded:false};
    renderQuizCard();
  }
  function renderQuizCard(){
    const area=root.querySelector('#quizResult');if(!area||!quizSession)return;
    const total=quizSession.cards.length;
    if(quizSession.index>=total){
      const score=total?Math.round(quizSession.known/total*100):0;
      area.innerHTML=`<div class="suite-quiz"><h3>Práctica terminada</h3><p>Autoevaluación: ${quizSession.known} de ${total} tarjetas recordadas (${score}%).</p><p>Para repasar: ${quizSession.missed.length}</p><div class="suite-quiz-actions">${quizSession.missed.length?`<button type="button" class="btn btn-ghost" data-retry-missed>Repasar las ${quizSession.missed.length} pendientes</button>`:''}<button type="button" class="btn btn-primary" data-restart-quiz>Repetir todas</button></div></div>`;
      return;
    }
    const card=quizSession.cards[quizSession.index];
    quizSession.graded=false;
    area.innerHTML=`<div class="suite-quiz"><p class="suite-quiz-progress">Tarjeta ${quizSession.index+1} de ${total}</p><h3>¿Cuál es la respuesta?</h3><p class="suite-quiz-question">${esc(card[0])}</p><button type="button" class="btn btn-ghost" data-answer>Mostrar respuesta</button><p class="suite-quiz-answer" data-answer-text hidden>${esc(card[1])}</p><div class="suite-quiz-actions"><button type="button" class="btn btn-ghost" data-grade="missed" disabled>Necesito repasarla</button><button type="button" class="btn btn-primary" data-grade="known" disabled>La recordaba</button></div></div>`;
  }
})();
