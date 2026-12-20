import React, { useMemo, useState, useCallback } from 'react';
import {
  storage, empresaActiva, cargarDatosSeguro,
} from './store-helpers.js';
import Dashboard from './components/Dashboard.jsx';
import Movimientos from './components/Movimientos.jsx';
import Libros from './components/Libros.jsx';
import Resumen621 from './components/Resumen621.jsx';
import ExcelPanel from './components/ExcelPanel.jsx';
import Configuracion from './components/Configuracion.jsx';
import Inventario from './components/Inventario.jsx';
import Producto from './components/Producto.jsx';
import Categorias from './components/Categorias.jsx';
import { periodoDeFecha } from './lib/tax.js';

const SECCIONES = [
  { id: 'dashboard', nombre: 'Panel' },
  { id: 'inventario', nombre: 'Inventario' },
  { id: 'producto', nombre: 'Registrar producto' },
  { id: 'categorias', nombre: 'Categorias' },
  { id: 'ventas', nombre: 'Ventas' },
  { id: 'compras', nombre: 'Compras' },
  { id: 'gastos', nombre: 'Gastos' },
  { id: 'libros', nombre: 'Libros y PLE' },
  { id: 'resumen', nombre: 'Resumen 621' },
  { id: 'excel', nombre: 'Excel' },
  { id: 'config', nombre: 'Configuracion' },
];

export default function App() {
  const [seccion, setSeccion] = useState('dashboard');
  const [version, setVersion] = useState(0);
  // cada mutacion incrementa "version"; todo lo demas se relee del storage
  const refrescar = useCallback(() => setVersion((v) => v + 1), []);

  const empresa = useMemo(() => empresaActiva(storage), [version]);
  const periodo = useMemo(() => periodoDeFecha(new Date()), []);
  const datos = useMemo(
    () => (empresa ? cargarDatosSeguro(storage, empresa.id)
      : { ventas: [], compras: [], gastos: [], productos: [], categorias: [] }),
    [empresa, version],
  );

  const ctx = { storage, empresa, datos, periodo, refrescar, irA: setSeccion };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f3f4f6' }}>
      <aside className="sidebar" style={{ position: 'sticky', top: 0, height: '100vh' }}>
        <div className="logo">OnTable</div>
        <nav className="sidebar-nav">
          {SECCIONES.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className={seccion === s.id ? 'active' : ''}
              onClick={(e) => { e.preventDefault(); setSeccion(s.id); }}
            >
              {s.nombre}
            </a>
          ))}
        </nav>
      </aside>

      <main style={{ flex: 1, padding: 0, minWidth: 0 }}>
        <div className="topbar">
          <strong>OnTable Dashboard</strong>
          <select
            value={empresa ? empresa.id : ''}
            onChange={(e) => { storage.activar(e.target.value); refrescar(); }}
          >
            {storage.cargarEmpresas().length === 0 && <option value="">Sin empresas</option>}
            {storage.cargarEmpresas().map((e) => (
              <option key={e.id} value={e.id}>{e.razonSocial} ({e.ruc || 'sin RUC'})</option>
            ))}
          </select>
          <span className="note">Periodo: {periodo}</span>
        </div>

        <div style={{ padding: 24 }}>
          {!empresa && seccion !== 'config' && (
            <div className="form-card">
              <p>No hay empresas creadas todavia. Empieza por <b>Configuracion</b>.</p>
              <button className="btn primary-btn" onClick={() => setSeccion('config')}>Ir a Configuracion</button>
            </div>
          )}

          {seccion === 'dashboard' && <Dashboard {...ctx} />}
          {seccion === 'inventario' && <Inventario {...ctx} />}
          {seccion === 'producto' && <Producto {...ctx} />}
          {seccion === 'categorias' && <Categorias {...ctx} />}
          {seccion === 'ventas' && <Movimientos {...ctx} tipo="ventas" titulo="Ventas" />}
          {seccion === 'compras' && <Movimientos {...ctx} tipo="compras" titulo="Compras" />}
          {seccion === 'gastos' && <Movimientos {...ctx} tipo="gastos" titulo="Gastos" />}
          {seccion === 'libros' && <Libros {...ctx} />}
          {seccion === 'resumen' && <Resumen621 {...ctx} />}
          {seccion === 'excel' && <ExcelPanel {...ctx} />}
          {seccion === 'config' && <Configuracion {...ctx} />}
        </div>
      </main>
    </div>
  );
}
