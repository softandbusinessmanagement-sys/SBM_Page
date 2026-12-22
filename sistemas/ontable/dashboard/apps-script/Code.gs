/* ============================================================
   ONTABLE - Apps Script de sincronizacion con Google Sheets
   (mismo patron del tutorial "Conecta tu Dashboard con Google
   Sheets", adaptado al esquema de OnTable)

   Como usarlo:
   1. Crea un Google Sheet nuevo (por ejemplo "OnTable").
   2. En el Sheet: Extensiones > Apps Script, pega este archivo.
   3. Implementar > Nueva implementacion > Aplicacion web:
      - Ejecutar como: Yo
      - Quien tiene acceso: Cualquier persona (la URL es el
        token de acceso: compártela solo con quien use el sistema)
   4. Copia la URL /exec y pegala en OnTable > Configuracion >
      Sincronizar con Google Sheets.

   Almacenamiento: el respaldo completo de OnTable (JSON con
   empresas, ventas, compras, gastos, productos y categorias)
   se guarda troceado en la hoja RESPALDO, un fragmento por fila,
   porque una celda admite maximo 50.000 caracteres.
   ============================================================ */

var HOJA_RESPALDO = 'RESPALDO';
var CHUNK = 40000; // caracteres por celda (limite de celda: 50.000)

function doGet(e) {
  return responder(e);
}

function doPost(e) {
  return responder(e);
}

function responder(e) {
  try {
    var params = {};
    if (e && e.postData && e.postData.contents) {
      params = JSON.parse(e.postData.contents);
    } else if (e && e.parameter) {
      params = e.parameter;
    }
    var action = params.action || '';

    if (action === 'ping') {
      return salida({ status: 'success', message: 'OnTable conectado.', hoja: SpreadsheetApp.getActive().getName() });
    }
    if (action === 'respaldar') {
      return salida(respaldar(String(params.paquete || '')));
    }
    if (action === 'restaurar') {
      return salida(restaurar());
    }
    return salida({ status: 'error', message: 'Accion desconocida: ' + action });
  } catch (err) {
    return salida({ status: 'error', message: String(err && err.message ? err.message : err) });
  }
}

/* Guarda el respaldo (JSON en texto) reemplazando lo anterior. */
function respaldar(paquete) {
  if (!paquete) {
    return { status: 'error', message: 'Falta el contenido del respaldo.' };
  }
  var ss = SpreadsheetApp.getActive();
  var hoja = ss.getSheetByName(HOJA_RESPALDO);
  if (!hoja) hoja = ss.insertSheet(HOJA_RESPALDO);
  hoja.clear();

  var filas = [];
  for (var i = 0; i < paquete.length; i += CHUNK) {
    filas.push([paquete.substring(i, i + CHUNK)]);
  }
  hoja.getRange(1, 1, filas.length, 1).setValues(filas);
  return { status: 'success', message: 'Respaldo guardado (' + filas.length + ' bloque(s), ' + paquete.length + ' caracteres).' };
}

/* Devuelve el respaldo guardado como texto JSON. */
function restaurar() {
  var ss = SpreadsheetApp.getActive();
  var hoja = ss.getSheetByName(HOJA_RESPALDO);
  if (!hoja || hoja.getLastRow() === 0) {
    return { status: 'error', message: 'No hay respaldo guardado en este Sheet.' };
  }
  var valores = hoja.getRange(1, 1, hoja.getLastRow(), 1).getValues();
  var texto = valores.map(function (f) { return f[0]; }).join('');
  return { status: 'success', data: texto };
}

function salida(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
