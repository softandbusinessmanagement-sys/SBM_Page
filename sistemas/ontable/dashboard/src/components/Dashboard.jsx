import React, { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import {
  resumenTributario, sumarComprobantes, periodoDeFecha, etiquetaPeriodo, money,
} from '../lib/tax.js';
import { generarCSVResumen621 } from '../lib/ple.js';
import { descargarArchivo } from '../store-helpers.js';

export default function Dashboard({ empresa, datos, periodo, refrescar, irA }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  const resumen = empresa
    ? resumenTributario(empresa, datos.ventas, datos.compras, datos.gastos, periodo, empresa.saldoAFavorIGV)
    : null;

  useEffect(() => {
    if (!empresa || !canvasRef.current) return undefined;
    const meses = [];
    const hoy = new Date();
    for (let i = 11; i >= 0; i--) {
      meses.push(periodoDeFecha(new Date(hoy.getFullYear(), hoy.getMonth() - i, 1)));
    }
    const baseMes = (lista, mes) => {
      const s = sumarComprobantes(
        (lista || []).filter((c) => c.estado !== '9' && periodoDeFecha(new Date(c.fecha + 'T00:00:00')) === mes),
      );
      return s.gravadas + s.exoneradas + s.inafectas;
    };
    const gastoMes = (mes) => (datos.gastos || [])
      .filter((g) => g.estado !== '9' && periodoDeFecha(new Date(g.fecha + 'T00:00:00')) === mes)
      .reduce((s, g) => s + (g.total || 0), 0);

    if (chartRef.current) chartRef.current.destroy();
    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels: meses.map((m) => `${m.slice(4, 6)}/${m.slice(0, 4)}`),
        datasets: [
          { label: 'Ventas', data: meses.map((m) => baseMes(datos.ventas, m)), backgroundColor: 'rgba(37,99,235,.75)' },
          { label: 'Compras', data: meses.map((m) => baseMes(datos.compras, m)), backgroundColor: 'rgba(13,148,136,.75)' },
          { label: 'Gastos', data: meses.map(gastoMes), backgroundColor: 'rgba(239,68,68,.7)' },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { title: { display: true, text: 'Ventas, compras y gastos - ultimos 12 meses (S/)' } },
        scales: { y: { beginAtZero: true } },
      },
    });
    return () => { if (chartRef.current) chartRef.current.destroy(); };
  }, [empresa, datos, periodo]);

  if (!empresa || !resumen) return null;

  const kpi = (label, valor, clase = '') => (
    <div className={`kpi ${clase}`} key={label}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{valor}</div>
    </div>
  );

  return (
    <div>
      <h2 className="section-title">{etiquetaPeriodo(periodo)} - {empresa.razonSocial}</h2>
      <div className="kpi-grid">
        {kpi('Ventas netas', `S/ ${money(resumen.ingresosNetos)}`)}
        {kpi('Compras netas', `S/ ${money(resumen.compras.gravadas + resumen.compras.exoneradas + resumen.compras.inafectas)}`)}
        {kpi('Gastos', `S/ ${money(resumen.gastos.total)}`)}
        {kpi('Ganancia estimada', `S/ ${money(resumen.ganancia)}`, resumen.ganancia < 0 ? 'negativo' : 'positivo')}
        {kpi('IGV por pagar', `S/ ${money(resumen.igvPorPagar)}`)}
        {kpi(resumen.rentaMensualEtiqueta, `S/ ${money(resumen.rentaMensual)}`)}
        {kpi('Total a declarar', `S/ ${money(resumen.totalPagar)}`)}
        {kpi('Vencimiento estimado', resumen.vencimiento)}
      </div>

      <div className="chart-box" style={{ height: 380 }}>
        <canvas ref={canvasRef} />
      </div>

      <div className="actions-row">
        <button className="btn secondary-btn" onClick={() => descargarArchivo(
          `ontable-resumen621-${periodo}.csv`, generarCSVResumen621(resumen, empresa), 'text/csv;charset=utf-8',
        )}>
          Descargar resumen 621 (.csv)
        </button>
        <button className="btn secondary-btn" onClick={() => irA('resumen')}>Ver detalle 621</button>
        <button className="btn secondary-btn" onClick={refrescar}>Recalcular</button>
      </div>
      <p className="note">Vencimiento estimado segun ultimo digito del RUC; confirma el calendario mensual de SUNAT.</p>
    </div>
  );
}
