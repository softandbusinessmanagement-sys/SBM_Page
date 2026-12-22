import React, { useState } from 'react';
import { calcularImporte, TIPO_DOC_CPE, TIPO_DOC_IDENTIDAD, money, round2, periodoDeFecha } from '../lib/tax.js';
import { agregarComprobante, anularComprobante, siguienteCorrelativo, ajustarStock } from '../store-helpers.js';

/* Seccion generica de registro: sirve para VENTAS, COMPRAS y GASTOS.
   En ventas y compras se puede ligar el registro a un producto del
   inventario: la cantidad mueve el stock (y la anulacion lo revierte). */
export default function Movimientos({ storage, empresa, datos, periodo, refrescar, tipo, titulo }) {
  const [mensaje, setMensaje] = useState(null);
  const [form, setForm] = useState(formInicial);

  function formInicial() {
    const hoy = new Date();
    return {
      fecha: `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`,
      tipoDoc: tipo === 'ventas' ? '03' : '01',
      serie: '',
      numero: '',
      docTipo: tipo === 'compras' ? '6' : '0',
      docNum: '',
      contraparte: '',
      categoria: '',
      descripcion: '',
      tipoOperacion: 'gravada',
      monto: '',
      conIgv: true,
      productoId: '',
      cantidad: '1',
      refFecha: '',
      refTipoDoc: '01',
      refSerie: '',
      refNumero: '',
    };
  }

  const esGasto = tipo === 'gastos';
  const conInventario = !esGasto && (datos.productos || []).length > 0;
  const productoSel = conInventario && form.productoId
    ? (datos.productos || []).find((p) => p.id === form.productoId) : null;
  const importe = calcularImporte(form.tipoOperacion, parseFloat(form.monto) || 0, form.conIgv);

  const set = (campo) => (e) => {
    const valor = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [campo]: valor }));
  };

  function guardar(e) {
    e.preventDefault();
    if (!empresa) return;
    if (tipo === 'ventas' && empresa.regimen === 'NRUS' && form.tipoDoc === '01') {
      setMensaje({ tipo: 'error', texto: 'Un contribuyente del Nuevo RUS no emite facturas. Usa boletas.' });
      return;
    }
    const base = {
      fecha: form.fecha,
      gravadas: importe.gravadas,
      exoneradas: importe.exoneradas,
      inafectas: importe.inafectas,
      igv: importe.igv,
      total: importe.total,
    };
    let registro;
    if (esGasto) {
      registro = { ...base, categoria: form.categoria || 'General', descripcion: form.descripcion,
        proveedor: form.contraparte, docTipo: form.docTipo, docNum: form.docNum || '-', tipoOperacion: form.tipoOperacion };
    } else {
      const esNota = form.tipoDoc === '07' || form.tipoDoc === '08';
      registro = { ...base, tipoDoc: form.tipoDoc, serie: form.serie.toUpperCase(), numero: parseInt(form.numero, 10) || 0,
        docTipo: form.docTipo, docNum: form.docNum || '-',
        fechaDocRef: esNota ? form.refFecha : '',
        tipoDocRef: esNota ? form.refTipoDoc : '',
        serieRef: esNota ? String(form.refSerie || '').toUpperCase() : '',
        numeroRef: esNota ? (parseInt(form.refNumero, 10) || '') : '',
        [tipo === 'ventas' ? 'cliente' : 'proveedor']: form.contraparte };
      if (form.productoId) {
        const cantidad = parseInt(form.cantidad, 10) || 0;
        if (cantidad <= 0) {
          setMensaje({ tipo: 'error', texto: 'La cantidad debe ser al menos 1.' });
          return;
        }
        registro.productoId = form.productoId;
        registro.cantidad = cantidad;
      }
    }
    // el stock se ajusta ANTES de guardar: si no alcanza, no se registra nada
    if (registro.productoId) {
      try {
        ajustarStock(storage, empresa.id, registro.productoId,
          tipo === 'ventas' ? -registro.cantidad : registro.cantidad, true);
      } catch (err) {
        setMensaje({ tipo: 'error', texto: err.message });
        return;
      }
    }
    agregarComprobante(storage, empresa.id, tipo, registro);
    if (tipo === 'ventas' && (form.tipoDoc === '01' || form.tipoDoc === '03')) {
      siguienteCorrelativo(storage, empresa, form.tipoDoc);
    }
    setMensaje({ tipo: 'success', texto: `${esGasto ? 'Gasto' : TIPO_DOC_CPE[form.tipoDoc] || 'Comprobante'} registrado: S/ ${money(importe.total)}` });
    setForm(formInicial());
    refrescar();
  }

  const lista = (datos[tipo] || []).filter(
    (c) => periodoDeFecha(new Date(c.fecha + 'T00:00:00')) === periodo,
  );
  const totalPeriodo = round2(lista.filter((c) => c.estado !== '9').reduce((s, c) => s + c.total, 0));

  return (
    <div>
      <h2 className="section-title">{titulo}</h2>
      {mensaje && (
        <div className={`status-message ${mensaje.tipo}`} style={{ display: 'block' }}>{mensaje.texto}</div>
      )}

      <form className="form-card" onSubmit={guardar}>
        <div className="form-grid2">
          <div><label>Fecha</label><input type="date" value={form.fecha} onChange={set('fecha')} required /></div>
          {esGasto ? (
            <>
              <div><label>Categoria</label><input value={form.categoria} onChange={set('categoria')} placeholder="Alquiler, luz, movilidad..." /></div>
              <div><label>Descripcion</label><input value={form.descripcion} onChange={set('descripcion')} /></div>
            </>
          ) : (
            <>
              <div>
                <label>Comprobante</label>
                <select value={form.tipoDoc} onChange={set('tipoDoc')}>
                  {Object.entries(TIPO_DOC_CPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div><label>Serie</label><input value={form.serie} onChange={set('serie')} placeholder="F001 / B001" required /></div>
              <div><label>Numero</label><input type="number" min="1" value={form.numero} onChange={set('numero')} required /></div>
              {(form.tipoDoc === '07' || form.tipoDoc === '08') && (
                <>
                  <div><label>Fecha comp. original</label><input type="date" value={form.refFecha} onChange={set('refFecha')} /></div>
                  <div>
                    <label>Tipo comp. original</label>
                    <select value={form.refTipoDoc} onChange={set('refTipoDoc')}>
                      <option value="01">Factura</option><option value="03">Boleta</option>
                    </select>
                  </div>
                  <div><label>Serie original</label><input value={form.refSerie} onChange={set('refSerie')} /></div>
                  <div><label>Numero original</label><input type="number" min="1" value={form.refNumero} onChange={set('refNumero')} /></div>
                </>
              )}
            </>
          )}
          <div>
            <label>Doc. de {tipo === 'ventas' ? 'cliente' : 'proveedor'}</label>
            <select value={form.docTipo} onChange={set('docTipo')}>
              {Object.entries(TIPO_DOC_IDENTIDAD).map(([k, v]) => <option key={k} value={k}>{k} - {v}</option>)}
            </select>
          </div>
          <div><label>Numero de documento</label><input value={form.docNum} onChange={set('docNum')} placeholder="20123456789" /></div>
          <div>
            <label>{esGasto ? 'Proveedor del gasto' : tipo === 'ventas' ? 'Cliente' : 'Proveedor'}</label>
            <input value={form.contraparte} onChange={set('contraparte')} required />
          </div>
          <div>
            <label>Tipo de operacion</label>
            <select value={form.tipoOperacion} onChange={set('tipoOperacion')}>
              <option value="gravada">Gravada (IGV 18%)</option>
              <option value="exonerada">Exonerada</option>
              <option value="inafecta">Inafecta / sin documento</option>
            </select>
          </div>
          <div><label>Importe total (S/)</label><input type="number" step="0.01" min="0.01" value={form.monto} onChange={set('monto')} required /></div>
          <div style={{ display: 'flex', alignItems: 'end' }}>
            <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: '0.85rem' }}>
              <input type="checkbox" checked={form.conIgv} onChange={set('conIgv')} /> el importe incluye IGV
            </label>
          </div>
          {conInventario && (
            <>
              <div>
                <label>Producto (opcional, mueve stock)</label>
                <select value={form.productoId} onChange={set('productoId')}>
                  <option value="">Sin producto / venta general</option>
                  {(datos.productos || []).map((p) => (
                    <option key={p.id} value={p.id}>{p.codigo} - {p.nombre} (stock {p.stock})</option>
                  ))}
                </select>
              </div>
              {form.productoId && (
                <div>
                  <label>Cantidad {tipo === 'ventas' ? 'vendida' : 'comprada'}</label>
                  <input type="number" min="1" value={form.cantidad} onChange={set('cantidad')} required />
                  {productoSel && (
                    <span className="note" style={{ display: 'block' }}>
                      Stock actual: {productoSel.stock} u. Quedarian {tipo === 'ventas'
                        ? productoSel.stock - (parseInt(form.cantidad, 10) || 0)
                        : productoSel.stock + (parseInt(form.cantidad, 10) || 0)} u.
                    </span>
                  )}
                </div>
              )}
            </>
          )}
        </div>
        <div className="actions-row">
          <span className="badge badge-primary" style={{ display: 'block' }}>
            {form.tipoOperacion === 'gravada' && form.conIgv
              ? `Base S/ ${money(importe.gravadas)} + IGV S/ ${money(importe.igv)}`
              : `Importe: S/ ${money(importe.total)}`}
          </span>
          <button type="submit" className="btn primary-btn">Registrar</button>
        </div>
      </form>

      <h3>{titulo} de {periodo} - total S/ {money(totalPeriodo)}</h3>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Documento</th>
              <th>{esGasto ? 'Categoria' : 'Contraparte'}</th>
              <th>{tipo === 'ventas' ? 'Cliente' : 'Proveedor'}</th>
              <th>Producto</th>
              <th>Base (S/)</th>
              <th>IGV (S/)</th>
              <th>Total (S/)</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {lista.length === 0 && <tr><td colSpan="9">Sin registros en este periodo.</td></tr>}
            {lista.map((c) => {
              const anulado = c.estado === '9';
              const prod = c.productoId ? (datos.productos || []).find((p) => p.id === c.productoId) : null;
              return (
                <tr key={c.id} style={anulado ? { opacity: 0.5 } : undefined}>
                  <td>{c.fecha}</td>
                  <td>{esGasto ? 'Gasto' : `${TIPO_DOC_CPE[c.tipoDoc]} ${c.serie}-${c.numero}`}</td>
                  <td>{esGasto ? c.categoria : `${c.docTipo}-${c.docNum}`}</td>
                  <td>{(tipo === 'ventas' ? c.cliente : c.proveedor) || '-'}</td>
                  <td>{prod ? `${prod.nombre} x${c.cantidad}` : '-'}</td>
                  <td>{money(c.gravadas + c.exoneradas + c.inafectas)}</td>
                  <td>{money(c.igv)}</td>
                  <td>{money(c.total)}</td>
                  <td>
                    {anulado
                      ? <span className="badge badge-danger">Anulado</span>
                      : <button className="btn danger-btn" onClick={() => { anularComprobante(storage, empresa.id, tipo, c.id); refrescar(); }}>Anular</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
