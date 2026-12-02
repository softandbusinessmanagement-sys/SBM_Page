@echo off
chcp 65001 >nul
echo ========================================
echo  INICIANDO SERVIDOR PARA EXCELPRO
ECHO ========================================
echo.
echo Directorio: %cd%
echo.
echo Abre tu navegador y ve a:
echo http://localhost:8000
echo.
echo Presiona Ctrl+C para detener el servidor
echo.
python -m http.server 8000
