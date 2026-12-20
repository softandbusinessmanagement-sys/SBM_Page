import React, { useState } from 'react';
import { money } from '../lib/tax.js';
import { valorizarInventario, productosBajoMinimo, buscarProductos } from '../lib/inventario.js';
import { eliminarProducto, actualizarProducto as actualizar } from '../store-helpers.js';

/* Inventario actual: tabla de productos con stock, valorizacion y edicion. */
export default function Inventario({ storage, empresa, datos, refrescar, irA }) {
  const [busqueda, setBusqueda] = useState('');
  const [mensaje, setMensaje] = useState(null);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(null);

  const productos = datos.productos || [];
  const visibles = buscarProductos(productos, busqueda);
  const valor = valorizarInventario(productos);
  const bajos = productosBajoMinimo(productos);

  const set = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  function guardarEdicion(e) {
    e.preventDefault();
    try {
      actualizar(storage, empresa.id, editando, {
        codigo: form.codigo.trim(),
        nombre: form.nombre.trim(),
        categoria: form.categoria,
        precioCompra: parseFloat(form.precioCompra) || 0,
        precioVenta: parseFloat(form.precioVenta) || 0,
        stock: parseInt(form.stock, 10) || 0,
        stockMinimo: parseInt(form.stockMinimo, 10) || 0,
      });
      setMensaje({ tipo: 'success', texto: 'Producto actualizado.' });
      setEditando(null);
      setForm(null);
      refrescar();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    }
  }

  function eliminar(p) {
    if (!window.confirm(`Eliminar "${p.nombre}"? Las ventas y compras ya registradas no se tocan, solo deja de existir en inventario.`)) return;
    eliminarProducto(storage, empresa.id, p.id);
    setMensaje({ tipo: 'success', texto: `Producto "${p.nombre}" eliminado.` });
    refrescar();
  }

  function iniciarEdicion(p) {
    setEditando(p.id);
    setForm({
      codigo: p.codigo, nombre: p.nombre, categoria: p.categoria || '',
      precioCompra: p.precioCompra, precioVenta: p.precioVenta,
      stock: p.stock, stockMinimo: p.stockMinimo || 0,
    });
  }

  return (
    <div>
      <h2 className="section-title">Inventario actual</h2>
      {mensaje && <div className={`status-message ${mensaje.tipo}`} style={{ display: 'block' }}>{mensaje.texto}</div>}

      <div className="kpi-grid" style={{ marginBottom: 16 }}>
        <div className="kpi"><div className="kpi-valor">{productos.length}</div><div className="kpi-label">Productos</div></div>
        <div className="kpi"><div className="kpi-valor">{valor.unidades}</div><div className="kpi-label">Unidades en stock</div></div>
        <div className="kpi"><div className="kpi-valor">S/ {money(valor.alCosto)}</div><div className="kpi-label">Valorizado al costo</div></div>
        <div className="kpi"><div className="kpi-valor" style={bajos.length > 0 ? { color: '#c0392b' } : undefined}>S/ {money(valor.alVenta)}</div><div className="kpi-label">Valor a precio de venta</div></div>
      </div>

      {bajos.length > 0 && (
        <div className="status-message warning" style={{ display: 'block', marginBottom: 16 }}>
          Reposicion: {bajos.map((p) => `${p.nombre} (${p.stock})`).join(', ')} llegaron a su stock minimo.
        </div>
      )}

      <div className="actions-row" style={{ marginBottom: 12 }}>
        <input
          style={{ maxWidth: 320 }}
          placeholder="Buscar por codigo o nombre..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <button className="btn primary-btn" onClick={() => irA && irA('producto')}>Registrar producto</button>
      </div>

      {editando && (
        <form className="form-card" onSubmit={guardarEdicion}>
          <h3>Editando producto</h3>
          <div className="form-grid2">
            <div><label>Codigo</label><input value={form.codigo} onChange={set('codigo')} required /></div>
            <div><label>Nombre</label><input value={form.nombre} onChange={set('nombre')} required /></div>
            <div>
              <label>Categoria</label>
              <select value={form.categoria} onChange={set('categoria')}>
                <option value="">Sin categoria</option>
                {(datos.categorias || []).map((c) => <option key={c.id} value={c.nombre}>{c.nombre}</option>)}
              </select>
            </div>
            <div><label>Precio compra (S/)</label><input type="number" step="0.01" min="0" value={form.precioCompra} onChange={set('precioCompra')} required /></div>
            <div><label>Precio venta (S/)</label><input type="number" step="0.01" min="0" value={form.precioVenta} onChange={set('precioVenta')} required /></div>
            <div><label>Stock</label><input type="number" min="0" value={form.stock} onChange={set('stock')} required /></div>
            <div><label>Stock minimo (alerta)</label><input type="number" min="0" value={form.stockMinimo} onChange={set('stockMinimo')} /></div>
          </div>
          <div className="actions-row">
            <button type="submit" className="btn primary-btn">Guardar</button>
            <button type="button" className="btn secondary-btn" onClick={() => { setEditando(null); setForm(null); }}>Cancelar</button>
          </div>
        </form>
      )}

      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr><th>Codigo</th><th>Nombre</th><th>Categoria</th><th>Stock</th><th>Min.</th><th>P. Compra</th><th>P. Venta</th><th></th></tr>
          </thead>
          <tbody>
            {visibles.length === 0 && <tr><td colSpan="8">{productos.length === 0 ? 'No hay productos registrados.' : 'Nada coincide con la busqueda.'}</td></tr>}
            {visibles.map((p) => {
              const bajo = (p.stockMinimo || 0) > 0 && (p.stock || 0) <= p.stockMinimo;
              return (
                <tr key={p.id}>
                  <td>{p.codigo}</td>
                  <td>{p.nombre}</td>
                  <td>{p.categoria || '-'}</td>
                  <td style={bajo ? { color: '#c0392b', fontWeight: 'bold' } : undefined}>{p.stock}</td>
                  <td>{p.stockMinimo || 0}</td>
                  <td>S/ {money(p.precioCompra)}</td>
                  <td>S/ {money(p.precioVenta)}</td>
                  <td>
                    <button className="btn secondary-btn" onClick={() => iniciarEdicion(p)}>Editar</button>{' '}
                    <button className="btn danger-btn" onClick={() => eliminar(p)}>Eliminar</button>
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

