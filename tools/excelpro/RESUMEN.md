# EXCELPRO

Aplicación HTML que procesa Excel y CSV en el navegador. La biblioteca SheetJS está incluida localmente en `assets/js/xlsx.full.min.js`; los archivos seleccionados no se suben a un servidor.

## Funciones

- Unir y dividir Excel/CSV. Las operaciones que producen varias partes entregan un ZIP con una sola descarga.
- Convertir Excel a CSV y CSV a Excel.
- Quitar duplicados y limpiar filas/texto.
- Comparar archivos y calcular estadísticas.
- Revisar el formato de columnas RUC/DNI.

## Inicio

Desde la raíz del proyecto ejecuta `python3 -m http.server 8000` y abre `http://localhost:8000/tools/excelpro/`.

El cargador se libera al terminar la inicialización; si SheetJS no carga, EXCELPRO muestra un aviso y mantiene disponibles las operaciones CSV.

No hay planes ni cuotas de uso. Todas las herramientas están habilitadas; el límite técnico de 100 MB por archivo protege la memoria del navegador.
