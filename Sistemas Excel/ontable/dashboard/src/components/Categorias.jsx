import React, { useState } from 'react';
import { agregarCategoria, eliminarCategoria } from '../store-helpers.js';

/* Gestion de categorias de productos. */
export default function Categorias({ storage, empresa, datos, refrescar }) {
  const [nombre, setNombre] = useState('');
  const [mensaje, setMensaje] = useState(null);

  const categorias = datos.categorias || [];
  const uso = {};
  for (const p of datos.productos || []) {
    if (p.categoria) uso[p.categoria] = (uso[p.categoria] || 0) + 1;
  }

  function guardar(e) {
    e.preventDefault();
    if (!empresa) return;
    try {
      agregarCategoria(storage, empresa.id, nombre);
      setMensaje({ tipo: 'success', texto: `Categoria "${nombre.trim()}" agregada.` });
      setNombre('');
      refrescar();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    }
  }

  function eliminar(c) {
    const n = uso[c.nombre] || 0;
    const aviso = n > 0 ? ` hay ${n} producto(s) que quedaran con esa categoria escrita.` : '';
    if (!window.confirm(`Eliminar la categoria "${c.nombre}"?${aviso}`)) return;
    eliminarCategoria(storage, empresa.id, c.id);
    setMensaje({ tipo: 'success', texto: `Categoria "${c.nombre}" eliminada.` });
    refrescar();
  }

  return (
    <div>
      <h2 className="section-title">Categorias</h2>
      {mensaje && <div className={`status-message ${mensaje.tipo}`} style={{ display: 'block' }}>{mensaje.texto}</div>}

      <form className="form-card" onSubmit={guardar}>
        <div className="form-grid2">
          <div>
            <label>Nombre de la categoria</label>
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} required placeholder="Ej: Electrónica, Abrasivos, Abarrotes" />
          </div>
        </div>
        <div className="actions-row">
          <button type="submit" className="btn primary-btn">Agregar categoria</button>
        </div>
      </form>

      <div className="table-wrap" style={{ marginTop: 16 }}>
        <table className="data">
          <thead><tr><th>Categoria</th><th>Productos</th><th></th></tr></thead>
          <tbody>
            {categorias.length === 0 && <tr><td colSpan="3">No hay categorias. Agrega la primera arriba o importalas con la plantilla de Excel.</td></tr>}
            {categorias.map((c) => (
              <tr key={c.id}>
                <td>{c.nombre}</td>
                <td>{uso[c.nombre] || 0}</td>
                <td><button className="btn danger-btn" onClick={() => eliminar(c)}>Eliminar</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
