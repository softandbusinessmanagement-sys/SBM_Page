import React, { useState } from 'react';
import { agregarProducto } from '../store-helpers.js';

/* Registrar producto nuevo (equivale al "Registrar Producto" del sistema anterior). */
export default function Producto({ storage, empresa, datos, refrescar, irA }) {
  const [mensaje, setMensaje] = useState(null);
  const [form, setForm] = useState({
    codigo: '', nombre: '', categoria: '', precioCompra: '', precioVenta: '', stock: '0', stockMinimo: '5',
  });

  const set = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  function guardar(e) {
    e.preventDefault();
    if (!empresa) return;
    try {
      const p = agregarProducto(storage, empresa.id, form);
      setMensaje({ tipo: 'success', texto: `Producto "${p.nombre}" registrado con stock inicial ${p.stock}.` });
      setForm({ codigo: '', nombre: '', categoria: form.categoria, precioCompra: '', precioVenta: '', stock: '0', stockMinimo: '5' });
      refrescar();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    }
  }

  return (
    <div>
      <h2 className="section-title">Registrar producto</h2>
      {mensaje && <div className={`status-message ${mensaje.tipo}`} style={{ display: 'block' }}>{mensaje.texto}</div>}

      <form className="form-card" onSubmit={guardar}>
        <div className="form-grid2">
          <div><label>Codigo unico</label><input value={form.codigo} onChange={set('codigo')} required placeholder="Ej: P-0001" /></div>
          <div><label>Nombre</label><input value={form.nombre} onChange={set('nombre')} required /></div>
          <div>
            <label>Categoria</label>
            <select value={form.categoria} onChange={set('categoria')}>
              <option value="">Sin categoria</option>
              {(datos.categorias || []).map((c) => <option key={c.id} value={c.nombre}>{c.nombre}</option>)}
            </select>
          </div>
          <div><label>Stock minimo (alerta)</label><input type="number" min="0" value={form.stockMinimo} onChange={set('stockMinimo')} /></div>
          <div><label>Precio compra (S/)</label><input type="number" step="0.01" min="0" value={form.precioCompra} onChange={set('precioCompra')} required /></div>
          <div><label>Precio venta (S/)</label><input type="number" step="0.01" min="0" value={form.precioVenta} onChange={set('precioVenta')} required /></div>
          <div><label>Stock inicial</label><input type="number" min="0" value={form.stock} onChange={set('stock')} required /></div>
        </div>
        <div className="actions-row">
          <button type="submit" className="btn primary-btn">Registrar producto</button>
          <button type="button" className="btn secondary-btn" onClick={() => irA && irA('inventario')}>Ver inventario</button>
        </div>
      </form>

      <p className="note">
        Si ya tienes una lista de productos en Excel, no registres uno por uno: usa la seccion
        Excel, descarga la plantilla y pega tu lista en la hoja PRODUCTOS.
      </p>
    </div>
  );
}
