/*
 * SISTEMA DE INVENTARIO EN C++ CON LISTAS ENLAZADAS
 * SBM TECH - Demo educativa
 *
 * Operaciones: agregar, listar, buscar, editar, eliminar y ordenar (merge sort).
 * Compilar:  g++ -std=c++17 -O2 inventario.cpp -o inventario
 * Ejecutar:  ./inventario        (Linux / macOS)
 *            inventario.exe      (Windows)
 */
#include <iostream>
#include <string>
#include <iomanip>
#include <limits>

using namespace std;

struct Producto {
    string codigo;
    string nombre;
    int stock;
    double precio;
};

/* Cada producto vive en un NODO que guarda un puntero al siguiente. */
struct Nodo {
    Producto dato;
    Nodo* sig;
    explicit Nodo(const Producto& p) : dato(p), sig(nullptr) {}
};

class Inventario {
private:
    Nodo* inicio;

    /* Compara dos productos segun el criterio de ordenamiento. */
    static bool menor(const Producto& a, const Producto& b, int criterio) {
        switch (criterio) {
            case 2: return a.nombre < b.nombre;
            case 3: return a.precio < b.precio;
            case 4: return a.stock < b.stock;
            default: return a.codigo < b.codigo;
        }
    }

    /* Fusiona dos listas ya ordenadas (usada por mergeSort). */
    static Nodo* fusionar(Nodo* a, Nodo* b, int criterio) {
        if (!a) return b;
        if (!b) return a;
        if (menor(a->dato, b->dato, criterio)) {
            a->sig = fusionar(a->sig, b, criterio);
            return a;
        }
        b->sig = fusionar(a, b->sig, criterio);
        return b;
    }

    /* Merge sort sobre lista enlazada: O(n log n) y solo mueve punteros. */
    static Nodo* mergeSort(Nodo* cabeza, int criterio) {
        if (!cabeza || !cabeza->sig) return cabeza;
        Nodo* lento = cabeza;
        Nodo* rapido = cabeza->sig;
        while (rapido && rapido->sig) {
            lento = lento->sig;
            rapido = rapido->sig->sig;
        }
        Nodo* mitad = lento->sig;
        lento->sig = nullptr;
        return fusionar(mergeSort(cabeza, criterio), mergeSort(mitad, criterio), criterio);
    }

public:
    Inventario() : inicio(nullptr) {}

    ~Inventario() {
        while (inicio) {
            Nodo* borrar = inicio;
            inicio = inicio->sig;
            delete borrar;
        }
    }

    /* INSERTAR al final: recorre hasta el ultimo nodo y enlaza el nuevo. */
    void agregar(const Producto& p) {
        Nodo* nuevo = new Nodo(p);
        if (!inicio) {
            inicio = nuevo;
            return;
        }
        Nodo* aux = inicio;
        while (aux->sig) aux = aux->sig;
        aux->sig = nuevo;
    }

    /* BUSCAR por codigo: recorrido secuencial O(n). */
    Nodo* buscar(const string& codigo) {
        for (Nodo* aux = inicio; aux; aux = aux->sig) {
            if (aux->dato.codigo == codigo) return aux;
        }
        return nullptr;
    }

    /* EDITAR: busca el nodo y reemplaza sus datos. */
    bool editar(const string& codigo, const Producto& nuevo) {
        Nodo* n = buscar(codigo);
        if (!n) return false;
        n->dato = nuevo;
        return true;
    }

    /* ELIMINAR: usa un puntero al puntero para reconectar la lista. */
    bool eliminar(const string& codigo) {
        Nodo** actual = &inicio;
        while (*actual) {
            if ((*actual)->dato.codigo == codigo) {
                Nodo* borrar = *actual;
                *actual = borrar->sig;   // anterior->sig = actual->sig
                delete borrar;
                return true;
            }
            actual = &(*actual)->sig;
        }
        return false;
    }

    /* ORDENAR: merge sort enlazado segun criterio 1=codigo, 2=nombre, 3=precio, 4=stock. */
    void ordenar(int criterio) {
        inicio = mergeSort(inicio, criterio);
    }

    /* RECORRER: muestra las casillas enlazadas y el puntero sig. */
    void listar() const {
        if (!inicio) {
            cout << "\n  (Inventario vacio)\n";
            return;
        }
        cout << "\n  inicio -> ";
        for (Nodo* aux = inicio; aux; aux = aux->sig) {
            cout << "[ " << aux->dato.codigo << " | " << aux->dato.nombre
                 << " | stock: " << aux->dato.stock
                 << " | S/ " << fixed << setprecision(2) << aux->dato.precio << " ]";
            if (aux->sig) cout << " -> ";
        }
        cout << " -> NULL\n";
    }
};

static void limpiarEntrada() {
    cin.clear();
    cin.ignore(numeric_limits<streamsize>::max(), '\n');
}

static Producto pedirProducto(const string& codigoFijo = "") {
    Producto p;
    if (codigoFijo.empty()) {
        cout << "  Codigo: ";
        getline(cin, p.codigo);
    } else {
        p.codigo = codigoFijo;
    }
    cout << "  Nombre: ";
    getline(cin, p.nombre);
    cout << "  Stock: ";
    while (!(cin >> p.stock) || p.stock < 0) {
        cout << "  Stock invalido, intenta de nuevo: ";
        limpiarEntrada();
    }
    cout << "  Precio (S/): ";
    while (!(cin >> p.precio) || p.precio < 0) {
        cout << "  Precio invalido, intenta de nuevo: ";
        limpiarEntrada();
    }
    limpiarEntrada();
    return p;
}

int main() {
    Inventario inv;
    inv.agregar({ "P-001", "Arroz extra 5 kg", 24, 21.50 });
    inv.agregar({ "P-002", "Aceite vegetal 1 L", 18, 8.90 });
    inv.agregar({ "P-003", "Leche evaporada 400 g", 36, 4.80 });
    inv.agregar({ "P-004", "Fideos tallarin 500 g", 12, 3.50 });
    inv.agregar({ "P-005", "Azucar rubia 1 kg", 9, 4.20 });

    int opcion = 0;
    do {
        cout << "\n==============================================\n";
        cout << "   SISTEMA DE INVENTARIO - LISTAS ENLAZADAS\n";
        cout << "==============================================\n";
        cout << " 1. Agregar producto\n";
        cout << " 2. Listar inventario\n";
        cout << " 3. Buscar por codigo\n";
        cout << " 4. Editar producto\n";
        cout << " 5. Eliminar producto\n";
        cout << " 6. Ordenar (merge sort)\n";
        cout << " 0. Salir\n";
        cout << " Opcion: ";
        if (!(cin >> opcion)) { limpiarEntrada(); opcion = -1; continue; }
        limpiarEntrada();

        if (opcion == 1) {
            Producto p = pedirProducto();
            if (p.codigo.empty() || p.nombre.empty()) { cout << "  Codigo y nombre son obligatorios.\n"; continue; }
            if (inv.buscar(p.codigo)) { cout << "  Ya existe un producto con ese codigo.\n"; continue; }
            inv.agregar(p);
            cout << "  Producto agregado al final de la lista.\n";
        } else if (opcion == 2) {
            inv.listar();
        } else if (opcion == 3) {
            string codigo;
            cout << "  Codigo a buscar: ";
            getline(cin, codigo);
            Nodo* n = inv.buscar(codigo);
            if (!n) cout << "  No encontrado.\n";
            else cout << "  Encontrado: " << n->dato.nombre << " | stock " << n->dato.stock << " | S/ " << fixed << setprecision(2) << n->dato.precio << "\n";
        } else if (opcion == 4) {
            string codigo;
            cout << "  Codigo a editar: ";
            getline(cin, codigo);
            if (!inv.buscar(codigo)) { cout << "  No existe ese codigo.\n"; continue; }
            Producto p = pedirProducto(codigo);
            if (p.nombre.empty()) { cout << "  El nombre es obligatorio.\n"; continue; }
            inv.editar(codigo, p);
            cout << "  Producto actualizado.\n";
        } else if (opcion == 5) {
            string codigo;
            cout << "  Codigo a eliminar: ";
            getline(cin, codigo);
            if (inv.eliminar(codigo)) cout << "  Producto eliminado y memoria liberada.\n";
            else cout << "  No existe ese codigo.\n";
        } else if (opcion == 6) {
            int criterio = 0;
            cout << "  Ordenar por: 1) Codigo  2) Nombre  3) Precio  4) Stock: ";
            cin >> criterio;
            limpiarEntrada();
            if (criterio < 1 || criterio > 4) { cout << "  Criterio invalido.\n"; continue; }
            inv.ordenar(criterio);
            cout << "  Lista ordenada con merge sort.\n";
            inv.listar();
        } else if (opcion == 0) {
            cout << "  Hasta pronto.\n";
        } else {
            cout << "  Opcion invalida.\n";
        }
    } while (opcion != 0);
    return 0;
}
