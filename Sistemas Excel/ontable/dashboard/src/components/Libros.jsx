import React, { useState } from 'react';
import { periodoDeFecha, TIPO_DOC_CPE, money } from '../lib/tax.js';
import { generarPLEVentas, generarPLECompras, generarCSVVentas, generarCSVCompras, pleNombreArchivo } from '../lib/ple.js';
import { descargarArchivo } from '../store-helpers.js';

export default function Libros({ storage, empresa, datos, periodo }) {
  const [mensaje, setMensaje] = useState(null);

  const delPeriodo = (tipo) => (datos[tipo] || []).filter(
    (c) => periodoDeFecha(new Date(c.fecha + 'T00:00:00')) === periodo,
  );
  const ventas = delPeriodo('ventas');
  const compras = delPeriodo('compras');

  function exportar(generador, nombreFn, contenido, lista, etiqueta) {
    if (!empresa) { setMensaje({ tipo: 'error', texto: 'Crea una empresa primero.' }); return; }
    if (lista.length === 0) { setMensaje({ tipo: 'warning', texto: `No hay registros en ${etiqueta} para este periodo.` }); return; }
    descargarArchivo(nombreFn, contenido);
    setMensaje({ tipo: 'success', texto: `${etiqueta}: ${lista.length} registro(s) exportados.` });
  }

  return (
    <div>
      <h2 className="section-title">Libros y PLE - periodo {periodo}</h2>
      {mensaje && <div className={`status-message ${mensaje.tipo}`} style={{ display: 'block' }}>{mensaje.texto}</div>}

      <div className="actions-row">
        <button className="btn primary-btn" onClick={() => exportar(
          null,
          pleNombreArchivo(empresa, periodo, '070200'),
          generarPLEVentas(empresa, ventas, periodo),
          ventas, 'PLE 14.1 Registro de Ventas',
        )}>PLE Registro de Ventas (.txt)</button>
        <button className="btn primary-btn" onClick={() => exportar(
          null,
          pleNombreArchivo(empresa, periodo, '080200'),
          generarPLECompras(empresa, compras, periodo),
          compras, 'PLE 8.1 Registro de Compras',
        )}>PLE Registro de Compras (.txt)</button>
        <button className="btn secondary-btn" onClick={() => exportar(
          null, `ontable-ventas-${periodo}.csv`, generarCSVVentas(ventas, periodo), ventas, 'CSV ventas',
        )}>Ventas para Excel (.csv)</button>
        <button className="btn secondary-btn" onClick={() => exportar(
          null, `ontable-compras-${periodo}.csv`, generarCSVCompras(compras, periodo), compras, 'CSV compras',
        )}>Compras para Excel (.csv)</button>
      </div>
      <p className="note">El PLE es una version base: el contador debe validar la estructura oficial del periodo antes de subirlo a SUNAT-SOL.</p>

      <h3>Registro de Ventas</h3>
      <div className="table-wrap" style={{ marginBottom: 24 }}>
        <table className="data">
          <thead>
            <tr><th>Fecha</th><th>Tipo</th><th>Serie-Nro</th><th>Cliente</th><th>Base (S/)</th><th>IGV (S/)</th><th>Total (S/)</th><th>Estado</th></tr>
          </thead>
          <tbody>
            {ventas.length === 0 && <tr><td colSpan="8">Sin registros.</td></tr>}
            {ventas.map((v) => (
              <tr key={v.id}>
                <td>{v.fecha}</td><td>{TIPO_DOC_CPE[v.tipoDoc]}</td><td>{v.serie}-{v.numero}</td>
                <td>{v.cliente}</td><td>{money(v.gravadas)}</td><td>{money(v.igv)}</td><td>{money(v.total)}</td>
                <td>{v.estado === '9' ? 'Anulado' : 'Activo'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Registro de Compras</h3>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr><th>Fecha</th><th>Tipo</th><th>Serie-Nro</th><th>Proveedor</th><th>Base (S/)</th><th>IGV (S/)</th><th>Total (S/)</th><th>Estado</th></tr>
          </thead>
          <tbody>
            {compras.length === 0 && <tr><td colSpan="8">Sin registros.</td></tr>}
            {compras.map((c) => (
              <tr key={c.id}>
                <td>{c.fecha}</td><td>{TIPO_DOC_CPE[c.tipoDoc]}</td><td>{c.serie}-{c.numero}</td>
                <td>{c.proveedor}</td><td>{money(c.gravadas)}</td><td>{money(c.igv)}</td><td>{money(c.total)}</td>
                <td>{c.estado === '9' ? 'Anulado' : 'Activo'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
