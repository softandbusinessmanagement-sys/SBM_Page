import React, { useRef, useState } from 'react';
import { importarExcel, exportarExcel, descargarPlantilla } from '../lib/excel.js';
import { resumenTributario, etiquetaPeriodo } from '../lib/tax.js';
import { agregarComprobante, agregarCategoria } from '../store-helpers.js';
import { fusionarProductos } from '../lib/inventario.js';

export default function ExcelPanel({ storage, empresa, datos, periodo, refrescar }) {
  const [mensaje, setMensaje] = useState(null);
  const inputRef = useRef(null);

  async function alImportar(e) {
    const archivo = e.target.files[0];
    e.target.value = '';
    if (!archivo || !empresa) return;
    try {
      const nuevo = await importarExcel(archivo);
      const actuales = storage.cargarDatos(empresa.id);
      const partes = [];

      let n = 0;
      for (const tipo of ['ventas', 'compras', 'gastos']) {
        for (const registro of nuevo[tipo]) {
          agregarComprobante(storage, empresa.id, tipo, registro);
          n++;
        }
      }
      if (n > 0) partes.push(`${n} movimiento(s)`);

      // categorias: se agregan solo las que no existen (sin duplicar)
      let catNuevas = 0;
      for (const nombre of nuevo.categorias) {
        try { agregarCategoria(storage, empresa.id, nombre); catNuevas++; } catch (e) { /* ya existia */ }
      }
      if (catNuevas > 0) partes.push(`${catNuevas} categoria(s) nueva(s)`);

      // productos: fusion por codigo (actualiza existentes, crea nuevos)
      if (nuevo.productos.length > 0) {
        const fusion = fusionarProductos(actuales.productos || [], nuevo.productos);
        actuales.productos = fusion.productos;
        storage.guardarDatos(empresa.id, actuales);
        partes.push(`${fusion.creados} producto(s) nuevo(s), ${fusion.actualizados} actualizado(s)`);
      }

      setMensaje({ tipo: 'success', texto: `Importado desde ${archivo.name}: ${partes.join(', ') || 'nada que importar'}.` });
      refrescar();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: `Error al importar: ${err.message}` });
    }
  }

  function exportarPeriodo() {
    if (!empresa) return;
    const resumen = resumenTributario(empresa, datos.ventas, datos.compras, datos.gastos, periodo, empresa.saldoAFavorIGV);
    exportarExcel(datos, resumen, empresa, etiquetaPeriodo(periodo));
    setMensaje({ tipo: 'success', texto: 'Libro Excel generado con VENTAS, COMPRAS, GASTOS, PRODUCTOS y RESUMEN 621.' });
  }

  return (
    <div>
      <h2 className="section-title">Excel</h2>
      {mensaje && <div className={`status-message ${mensaje.tipo}`} style={{ display: 'block' }}>{mensaje.texto}</div>}

      <div className="form-card">
        <h3>Tu informacion en planillas</h3>
        <p className="note">
          Para migrar lo que ya tienes en Excel: descarga la plantilla (tiene hojas VENTAS, COMPRAS,
          GASTOS, PRODUCTOS y CATEGORIAS con filas de ejemplo), pega tus datos respetando las
          cabeceras y sube el archivo. Las fechas van en formato AAAA-MM-DD y los montos ya con IGV
          incluido. En PRODUCTOS, el codigo es la llave: si ya existe se actualiza, si no se crea.
        </p>
        <div className="actions-row">
          <button className="btn secondary-btn" onClick={descargarPlantilla}>Descargar plantilla (.xlsx)</button>
          <button className="btn primary-btn" onClick={() => inputRef.current && inputRef.current.click()}>
            Importar desde Excel
          </button>
          <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} onChange={alImportar} />
        </div>
      </div>

      <div className="form-card">
        <h3>Descargar el periodo</h3>
        <p className="note">
          Genera un libro Excel con todo el periodo: hojas VENTAS, COMPRAS, GASTOS y RESUMEN 621.
          Es el archivo que puedes mandarle al contador como respaldo del mes.
        </p>
        <div className="actions-row">
          <button className="btn primary-btn" onClick={exportarPeriodo} disabled={!empresa}>
            Descargar periodo {periodo} (.xlsx)
          </button>
        </div>
      </div>

      <div className="form-card">
        <h3>Excel o Sheets como base de datos: cuando conviene</h3>
        <p className="note">
          Para una persona o un negocio pequeno, llevar el control en planillas funciona: es
          barato, conocido y portable, y este sistema lee y escribe ese formato sin friccion.
          Donde se queda corto es cuando varios usuarios editan a la vez o cuando los datos
          crecen: las planillas no imponen reglas de integridad ni historial confiable. Por eso
          la capa de datos de OnTable es un adaptador: hoy todo vive local (y viaja por
          Excel/JSON); cuando el negocio lo pida, el mismo dashboard se conecta a Google Sheets
          o a un backend sin reescribir nada de la logica tributaria ni de la interfaz.
        </p>
      </div>
    </div>
  );
}
