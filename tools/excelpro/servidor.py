#!/usr/bin/env python3
"""
Servidor local para EXCELPRO
Ejecutar: python3 servidor.py
Abrir: http://localhost:8000
"""
import http.server
import socketserver
import os

PORT = 8000
DIR = os.path.dirname(os.path.abspath(__file__))

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIR, **kwargs)

with socketserver.TCPServer(("", PORT), Handler) as httpd:
    print(f"Servidor iniciado en http://localhost:{PORT}")
    print(f"Directorio: {DIR}")
    print("Presiona Ctrl+C para detener...")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor detenido")
