import React, { useState } from 'react';
import { REGIMENES } from '../lib/tax.js';
import {
  agregarEmpresa, actualizarEmpresa, exportarRespaldo, importarRespaldo, descargarArchivo,
} from '../store-helpers.js';
import { cargarUrlSheets, guardarUrlSheets, probarConexion, subirRespaldo, bajarRespaldo } from '../lib/sheets-sync.js';

export default function Configuracion({ storage, empresa, datos, refrescar }) {
  const [mensaje, setMensaje] = useState(null);
  const [nueva, setNueva] = useState(false);
  const [form, setForm] = useState(null);
  const [urlSheets, setUrlSheets] = useState(cargarUrlSheets());
  const [ocupado, setOcupado] = useState(false);

  // si no hay formulario activo, se llena con la empresa activa
  const f = form || (empresa ? { ...empresa, esNueva: false } : { esNueva: true, razonSocial: '', ruc: '', regimen: 'RER', direccion: '', serieBoleta: 'B001', serieFactura: 'F001' });

  const set = (campo) => (e) => setForm((prev) => ({ ...(prev || f), [campo]: e.target.value }));

  function guardar(e) {
    e.preventDefault();
    const cambios = {
      razonSocial: f.razonSocial.trim(),
      ruc: String(f.ruc).trim(),
      regimen: f.regimen,
      direccion: (f.direccion || '').trim(),
      serieBoleta: (f.serieBoleta || 'B001').trim(),
      serieFactura: (f.serieFactura || 'F001').trim(),
    };
    if (nueva || !empresa) {
      const creada = agregarEmpresa(storage, cambios);
      setMensaje({ tipo: 'success', texto: `Empresa "${creada.razonSocial}" creada y activada.` });
      setNueva(false);
    } else {
      actualizarEmpresa(storage, empresa.id, cambios);
      setMensaje({ tipo: 'success', texto: 'Empresa actualizada.' });
    }
    setForm(null);
    refrescar();
  }

  function eliminar() {
    if (!empresa) return;
    if (!window.confirm(`Eliminar "${empresa.razonSocial}" con todas sus ventas, compras y gastos? No hay vuelta atras.`)) return;
    const empresas = storage.cargarEmpresas().filter((x) => x.id !== empresa.id);
    storage.guardarEmpresas(empresas);
    localStorage.removeItem(`ontable_datos_${empresa.id}`);
    if (storage.activa() === empresa.id) localStorage.removeItem('ontable_empresa_activa');
    setForm(null);
    setMensaje({ tipo: 'success', texto: 'Empresa eliminada.' });
    refrescar();
  }

  async function conSheets(accion) {
    const url = guardarUrlSheets(urlSheets);
    setUrlSheets(url);
    if (!url) {
      setMensaje({ tipo: 'error', texto: 'Pega primero la URL /exec de la implementacion.' });
      return;
    }
    setOcupado(true);
    setMensaje({ tipo: 'info', texto: 'Conectando con Google Sheets...' });
    try {
      if (accion === 'probar') {
        setMensaje({ tipo: 'success', texto: await probarConexion(url) });
      } else if (accion === 'subir') {
        setMensaje({ tipo: 'success', texto: await subirRespaldo(url, storage) });
      } else if (accion === 'bajar') {
        if (!window.confirm('Restaurar desde Google Sheets REEMPLAZA todos los datos de este navegador. Continuar?')) return;
        setMensaje({ tipo: 'success', texto: await bajarRespaldo(url, storage) });
        refrescar();
      }
    } catch (err) {
      setMensaje({ tipo: 'error', texto: `Google Sheets: ${err.message}` });
    } finally {
      setOcupado(false);
    }
  }

  function alImportarRespaldo(e) {
    const archivo = e.target.files[0];
    e.target.value = '';
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = () => {
      try {
        const n = importarRespaldo(storage, lector.result);
        setMensaje({ tipo: 'success', texto: `Respaldo importado: ${n} empresa(s).` });
        refrescar();
      } catch (err) {
        setMensaje({ tipo: 'error', texto: err.message });
      }
    };
    lector.readAsText(archivo);
  }

  return (
    <div>
      <h2 className="section-title">Configuracion</h2>
      {mensaje && <div className={`status-message ${mensaje.tipo}`} style={{ display: 'block' }}>{mensaje.texto}</div>}

      <form className="form-card" onSubmit={guardar}>
        <div className="form-grid2">
          <div><label>Razon social</label><input value={f.razonSocial || ''} onChange={set('razonSocial')} required /></div>
          <div><label>RUC (11 digitos)</label><input value={f.ruc || ''} onChange={set('ruc')} pattern="\d{11}" maxLength="11" required /></div>
          <div>
            <label>Regimen tributario</label>
            <select value={f.regimen} onChange={set('regimen')}>
              {Object.entries(REGIMENES).map(([k, v]) => <option key={k} value={k}>{v.nombre}</option>)}
            </select>
          </div>
          <div><label>Direccion fiscal</label><input value={f.direccion || ''} onChange={set('direccion')} /></div>
          <div><label>Serie boletas</label><input value={f.serieBoleta || ''} onChange={set('serieBoleta')} /></div>
          <div><label>Serie facturas</label><input value={f.serieFactura || ''} onChange={set('serieFactura')} /></div>
        </div>
        <div className="note" style={{ margin: '8px 0' }}>{(REGIMENES[f.regimen] || {}).descripcion}</div>
        <div className="actions-row">
          <button type="submit" className="btn primary-btn">{nueva || !empresa ? 'Crear empresa' : 'Guardar cambios'}</button>
          <button type="button" className="btn secondary-btn" onClick={() => { setNueva(true); setForm({ esNueva: true, razonSocial: '', ruc: '', regimen: 'RER', direccion: '', serieBoleta: 'B001', serieFactura: 'F001' }); }}>
            Nueva empresa
          </button>
          <button type="button" className="btn danger-btn" onClick={eliminar} disabled={!empresa || nueva}>Eliminar empresa</button>
        </div>
      </form>

      <div className="form-card">
        <h3>Respaldo completo</h3>
        <p className="note">Un JSON con todas las empresas y sus movimientos. Es la forma de pasar datos entre computadoras.</p>
        <div className="actions-row">
          <button className="btn secondary-btn" onClick={() => descargarArchivo(
            `ontable-respaldo-${new Date().toISOString().slice(0, 10)}.json`,
            exportarRespaldo(storage), 'application/json',
          )}>Exportar respaldo (.json)</button>
          <label className="btn secondary-btn" style={{ cursor: 'pointer' }}>
            Importar respaldo
            <input type="file" accept=".json" style={{ display: 'none' }} onChange={alImportarRespaldo} />
          </label>
        </div>
      </div>

      <div className="form-card">
        <h3>Sincronizar con Google Sheets</h3>
        <p className="note">
          Guarda el mismo respaldo completo en un Google Sheet tuyo, para pasar los datos entre
          computadoras sin archivos. Necesitas la URL /exec del Apps Script desplegado
          (dashboard/apps-script/Code.gs): crea un Sheet, Extensiones &gt; Apps Script, pega el
          codigo, Implementar &gt; Aplicacion web &gt; Ejecutar como Yo, acceso Cualquier persona.
        </p>
        <input
          placeholder="https://script.google.com/macros/s/.../exec"
          value={urlSheets}
          onChange={(e) => setUrlSheets(e.target.value)}
          style={{ width: '100%', marginBottom: 8 }}
        />
        <div className="actions-row">
          <button className="btn secondary-btn" disabled={ocupado} onClick={() => conSheets('probar')}>Probar conexion</button>
          <button className="btn primary-btn" disabled={ocupado} onClick={() => conSheets('subir')}>Subir respaldo a Sheets</button>
          <button className="btn secondary-btn" disabled={ocupado} onClick={() => conSheets('bajar')}>Restaurar desde Sheets</button>
        </div>
      </div>
    </div>
  );
}
