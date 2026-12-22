/* ============================================================
   ONTABLE - Sincronizacion con Google Sheets (Apps Script)
   El Apps Script de apps-script/Code.gs guarda el respaldo
   completo de OnTable en un Google Sheet. Este modulo habla
   con la Web App desplegada (misma tecnica del tutorial:
   GET para leer, POST con text/plain para escribir).
   ============================================================ */

import { exportarRespaldo, importarRespaldo } from './store.js';

const KEY_URL = 'ontable_sheets_url';

export function cargarUrlSheets() {
  return localStorage.getItem(KEY_URL) || '';
}

export function guardarUrlSheets(url) {
  const limpia = String(url || '').trim().replace(/\/dev$/, '/exec');
  localStorage.setItem(KEY_URL, limpia);
  return limpia;
}

async function llamar(scriptUrl, params) {
  let r;
  if (params.paquete !== undefined) {
    r = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(params),
    });
  } else {
    const qs = new URLSearchParams(params).toString();
    r = await fetch(`${scriptUrl}?${qs}`);
  }
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d = await r.json();
  if (d.status !== 'success') throw new Error(d.message || 'El Apps Script devolvio un error.');
  return d;
}

export async function probarConexion(scriptUrl) {
  const d = await llamar(scriptUrl, { action: 'ping' });
  return d.message || 'Conexion correcta.';
}

/* Sube TODO el estado (empresas + datos) al Sheet. */
export async function subirRespaldo(scriptUrl, adapter) {
  const d = await llamar(scriptUrl, { action: 'respaldar', paquete: exportarRespaldo(adapter) });
  return d.message;
}

/* Baja el respaldo del Sheet y reemplaza el estado local. */
export async function bajarRespaldo(scriptUrl, adapter) {
  const d = await llamar(scriptUrl, { action: 'restaurar' });
  const n = importarRespaldo(adapter, d.data);
  return `Respaldo restaurado: ${n} empresa(s).`;
}
