# Sistema de Inventario en C++ · listas enlazadas

Demo educativa de SBM TECH con dos piezas:

1. **`inventario.cpp`**: programa C++17 compilable (solo biblioteca estándar) con:
   - `struct Producto`, `struct Nodo` (`dato` + `Nodo* sig`) y clase `Inventario`.
   - **CRUD:** `agregar`, `editar`, `eliminar`, `listar`.
   - **Búsqueda:** `buscar(codigo)` secuencial O(n).
   - **Ordenamiento:** merge sort sobre la lista enlazada O(n log n) por código, nombre, precio o stock.
   - Menú de consola con 5 productos de ejemplo. Compila con:
     ```bash
     g++ -std=c++17 -O2 inventario.cpp -o inventario
     ./inventario
     ```
2. **Demo visual interactiva (`index.html`, `inventario.css`, `app.js`)**:
   - Representa la lista como casillas/nodos enlazados con su dirección y puntero `sig`.
   - Permite agregar, editar, eliminar, buscar, ordenar y recorrer con animaciones.
   - Al hacer clic en cualquier nodo se muestran sus datos, su dirección, su puntero siguiente y el código C++ que accede a él; cada operación muestra su función C++ y su complejidad.
   - La pestaña «Código completo» carga el archivo real `inventario.cpp`.

**Publicada en:** https://www.sbmtech.pe/demos/inventario-cpp/
