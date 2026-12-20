import React, { useMemo, useState } from 'react';
import { resumenTributario, etiquetaPeriodo, money, round2 } from '../lib/tax.js';

export default function Resumen621({ empresa, datos, periodo, refrescar, storage }) {
  const [saldo, setSaldo] = useState(empresa?.saldoAFavorIGV || 0);

  const resumen = useMemo(() => (empresa
    ? resumenTributario(empresa, datos.ventas, datos.compras, datos.gastos, periodo, saldo)
    : null), [empresa, datos, periodo, saldo]);

  if (!empresa || !resumen) return null;

  function guardarSaldo(nuevo) {
    setSaldo(nuevo);
    // persistir para el proximo periodo
    actualizarSaldo(nuevo);
  }

  function actualizarSaldo(nuevo) {
    import('../store-helpers.js').then(({ actualizarEmpresa }) => {
      actualizarEmpresa(storage, empresa.id, { saldoAFavorIGV: round2(nuevo) });
      refrescar();
    });
  }

  const fila = (concepto, valor, destacada = false) => (
    <tr style={destacada ? { fontWeight: 700, background: '#f0f9ff' } : undefined}>
      <td>{concepto}</td><td>{valor}</td>
    </tr>
  );

  return (
    <div>
      <h2 className="section-title">Resumen 621 - {etiquetaPeriodo(periodo)}</h2>

      <div className="form-card">
        <div className="form-grid2" style={{ maxWidth: 420 }}>
          <div>
            <label>Saldo a favor IGV del periodo anterior (S/)</label>
            <input type="number" step="0.01" min="0" value={saldo} onChange={(e) => guardarSaldo(parseFloat(e.target.value) || 0)} />
          </div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>Concepto</th><th>Monto (S/)</th></tr></thead>
          <tbody>
            {fila('Ventas: base gravada', money(resumen.ventas.gravadas))}
            {fila('Ventas: IGV', money(resumen.ventas.igv))}
            {fila('Ventas: exoneradas + inafectas', money(resumen.ventas.exoneradas + resumen.ventas.inafectas))}
            {fila('Compras: base gravada', money(resumen.compras.gravadas))}
            {fila('Compras + gastos: IGV (credito fiscal)', money(resumen.igvCompras))}
            {fila('Gastos del periodo', money(resumen.gastos.total))}
            {fila('Saldo a favor anterior', money(resumen.saldoPrevio))}
            {fila('IGV por pagar', money(resumen.igvPorPagar), true)}
            {fila(resumen.rentaMensualEtiqueta, money(resumen.rentaMensual), true)}
            {fila('Total a declarar (IGV + renta)', `S/ ${money(resumen.totalPagar)}`, true)}
            {fila('Vencimiento estimado', `${resumen.vencimiento} (confirmar calendario SUNAT)`)}
            {fila('Ganancia estimada (ventas - compras - gastos)', money(resumen.ganancia))}
            {fila('Nuevo saldo a favor (proximo periodo)', money(resumen.nuevoSaldoAFavor))}
          </tbody>
        </table>
      </div>
      <p className="note">Los gastos con factura gravada suman credito fiscal; los sin documento no. Verifica con tu contador antes de declarar.</p>
    </div>
  );
}
