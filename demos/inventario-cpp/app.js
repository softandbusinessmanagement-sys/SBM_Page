/* Sistema de Inventario en C++ · simulación visual de listas enlazadas (SBM TECH) */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const escCode = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const money = (n) => 'S/ ' + Number(n || 0).toFixed(2);
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const CODE = {
    struct: `struct Producto {
    string codigo;
    string nombre;
    int stock;
    double precio;
};

struct Nodo {
    Producto dato;
    Nodo* sig;              // puntero al siguiente nodo
    explicit Nodo(const Producto& p)
        : dato(p), sig(nullptr) {}
};`,
    nodo: `// Acceder a los datos de un nodo y seguir su puntero
Nodo* actual = inicio;
while (actual != nullptr) {
    cout << actual->dato.codigo << " "
         << actual->dato.nombre << " "
         << "stock: " << actual->dato.stock << " "
         << "S/ " << actual->dato.precio << endl;
    actual = actual->sig;   // avanzar al siguiente nodo
}`,
    add: `// INSERTAR al final: O(n)
void Inventario::agregar(const Producto& p) {
    Nodo* nuevo = new Nodo(p);
    if (!inicio) {
        inicio = nuevo;         // lista vacia: nuevo es la cabeza
        return;
    }
    Nodo* aux = inicio;
    while (aux->sig) aux = aux->sig;  // llegar al ultimo
    aux->sig = nuevo;           // enlazar el nuevo nodo
}`,
    search: `// BUSCAR por codigo: O(n)
Nodo* Inventario::buscar(const string& codigo) {
    for (Nodo* aux = inicio; aux; aux = aux->sig) {
        if (aux->dato.codigo == codigo)
            return aux;         // nodo encontrado
    }
    return nullptr;             // no existe
}`,
    edit: `// EDITAR: busca el nodo y reemplaza sus datos
bool Inventario::editar(const string& codigo,
                        const Producto& nuevo) {
    Nodo* n = buscar(codigo);
    if (!n) return false;
    n->dato = nuevo;            // modifica el nodo en su lugar
    return true;
}`,
    del: `// ELIMINAR: reconecta el puntero anterior
bool Inventario::eliminar(const string& codigo) {
    Nodo** actual = &inicio;
    while (*actual) {
        if ((*actual)->dato.codigo == codigo) {
            Nodo* borrar = *actual;
            *actual = borrar->sig;   // anterior->sig = actual->sig
            delete borrar;           // liberar memoria
            return true;
        }
        actual = &(*actual)->sig;
    }
    return false;
}`,
    sort: `// MERGE SORT enlazado: O(n log n)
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
    return fusionar(mergeSort(cabeza, criterio),
                    mergeSort(mitad, criterio), criterio);
}

void Inventario::ordenar(int criterio) {
    inicio = mergeSort(inicio, criterio);  // solo mueve punteros
}`,
    traverse: `// RECORRER y mostrar la lista enlazada
void Inventario::listar() const {
    for (Nodo* aux = inicio; aux; aux = aux->sig) {
        cout << "[" << aux->dato.codigo << " | "
             << aux->dato.nombre << " | stock: "
             << aux->dato.stock << " | S/ "
             << aux->dato.precio << "] -> ";
    }
    cout << "NULL" << endl;
}`
  };

  const EXPLAIN = {
    add: 'Se crea un nodo con <code>new Nodo(p)</code>. Si la lista está vacía, <code>inicio</code> apunta al nuevo nodo; si no, se recorre hasta el último (<code>aux-&gt;sig == nullptr</code>) y se enlaza <code>aux-&gt;sig = nuevo</code>. Costo: O(n).',
    search: 'Se recorre desde <code>inicio</code> comparando <code>aux-&gt;dato.codigo</code>. Si coincide, se devuelve el puntero al nodo; si se llega a <code>nullptr</code>, el producto no existe. Costo: O(n).',
    edit: 'Primero se busca el nodo por código y luego se reemplaza su <code>dato</code> (<code>n-&gt;dato = nuevo</code>). No se mueven punteros porque el nodo conserva su lugar en la lista.',
    del: 'Se usa un puntero al puntero (<code>Nodo** actual</code>) para modificar el enlace anterior: <code>*actual = borrar-&gt;sig</code>. Luego se libera la memoria con <code>delete</code>.',
    sort: 'Merge sort divide la lista en dos mitades con los punteros lento/rápido, ordena cada mitad recursivamente y las fusiona reasignando <code>sig</code>. No copia los datos: solo mueve punteros. Costo: O(n log n).',
    traverse: 'Se declara <code>Nodo* aux = inicio</code> y se avanza con <code>aux = aux-&gt;sig</code> hasta que <code>aux == nullptr</code>. Ese nullptr marca el final de la lista.',
    struct: 'Cada nodo guarda un <code>Producto</code> y un puntero <code>sig</code>. Al hacer clic en una casilla ves su dirección y a dónde apunta; el último nodo apunta a <code>NULL</code>.'
  };

  let head = null;
  let selectedId = null;
  let nodeSeq = 0;
  let addrSeq = 0;
  let activeTab = 'op';
  let currentKey = 'struct';
  let currentTitle = 'Lista enlazada lista';
  let currentExplain = 'Haz clic en un nodo o usa los botones para ejecutar operaciones CRUD. Cada acción muestra el código C++ equivalente.';
  let currentOp = 'listo';
  let lastVisit = null;
  let lastMatch = null;
  let newId = null;
  let busy = false;

  function nextAddr() {
    addrSeq += 1;
    return '0x' + (0x2a40 + addrSeq * 0x38).toString(16).toUpperCase();
  }
  function makeNode(data) {
    nodeSeq += 1;
    return { id: 'n' + nodeSeq, addr: nextAddr(), code: data.code, name: data.name, stock: Number(data.stock), price: Number(data.price), next: null };
  }
  function seed() {
    head = null; selectedId = null; nodeSeq = 0; addrSeq = 0; lastVisit = null; lastMatch = null; newId = null;
    const base = [
      { code: 'P-001', name: 'Arroz extra 5 kg', stock: 24, price: 21.5 },
      { code: 'P-002', name: 'Aceite vegetal 1 L', stock: 18, price: 8.9 },
      { code: 'P-003', name: 'Leche evaporada 400 g', stock: 36, price: 4.8 },
      { code: 'P-004', name: 'Fideos tallarín 500 g', stock: 12, price: 3.5 },
      { code: 'P-005', name: 'Azúcar rubia 1 kg', stock: 9, price: 4.2 }
    ];
    for (const item of base) appendNode(makeNode(item));
  }
  function appendNode(node) {
    if (!head) { head = node; return; }
    let aux = head;
    while (aux.next) aux = aux.next;
    aux.next = node;
  }
  function listArray() {
    const out = [];
    for (let aux = head; aux; aux = aux.next) out.push(aux);
    return out;
  }

  function highlight(code) {
    return code.split('\n').map((line) => {
      const idx = line.indexOf('//');
      let codePart = idx >= 0 ? line.slice(0, idx) : line;
      let comment = idx >= 0 ? line.slice(idx) : '';
      let out = escCode(codePart)
        .replace(/("(?:[^"\\]|\\.)*")/g, '<span class="str">$1</span>')
        .replace(/\b(void|int|double|bool|char|const|static|return|if|else|while|for|new|delete|nullptr|true|false|struct|class|public|private|explicit|cout|endl|for|break|continue)\b/g, '<span class="kw">$1</span>')
        .replace(/\b(Producto|Nodo|Inventario|string)\b/g, '<span class="typ">$1</span>')
        .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="num">$1</span>');
      if (comment) out += '<span class="cm">' + escCode(comment) + '</span>';
      return out;
    }).join('\n');
  }

  function renderChain() {
    const chain = $('chain');
    let html = '<div class="ic-head-label"><span>inicio</span><i class="fa-solid fa-arrow-down" aria-hidden="true"></i></div>';
    let count = 0;
    let cur = head;
    if (!cur) {
      html += '<span class="ic-link is-null">NULL</span>';
    }
    while (cur) {
      const cls = ['ic-node'];
      if (cur.id === selectedId) cls.push('is-selected');
      if (cur.id === lastVisit) cls.push('is-visiting');
      if (cur.id === lastMatch) cls.push('is-match');
      if (cur.id === newId) cls.push('is-new');
      const nextAddrText = cur.next ? cur.next.addr : 'NULL';
      html += '<button type="button" class="' + cls.join(' ') + '" data-id="' + cur.id + '" aria-label="Nodo ' + esc(cur.code) + ': ' + esc(cur.name) + ', stock ' + cur.stock + ', precio ' + esc(money(cur.price)) + '. Puntero siguiente: ' + esc(nextAddrText) + '" aria-pressed="' + (cur.id === selectedId ? 'true' : 'false') + '">' +
        '<span class="ic-node-addr"><b>Nodo*</b><span>' + esc(cur.addr) + '</span></span>' +
        '<span class="ic-node-body"><span class="ic-node-code">' + esc(cur.code) + '<i class="fa-solid fa-cube" aria-hidden="true"></i></span>' +
        '<span class="ic-node-name">' + esc(cur.name) + '</span>' +
        '<span class="ic-node-fields"><span>stock<b>' + cur.stock + '</b></span><span>precio<b>' + esc(money(cur.price)) + '</b></span></span></span>' +
        '<span class="ic-node-next' + (cur.next ? '' : ' is-null') + '">sig<b>' + esc(nextAddrText) + '</b></span></button>';
      html += '<span class="ic-link' + (cur.next ? '' : ' is-null') + '">' + (cur.next ? esc(cur.next.addr) : 'NULL') + '</span>';
      count += 1;
      cur = cur.next;
    }
    chain.innerHTML = html;
    chain.querySelectorAll('.ic-node').forEach((btn) => btn.addEventListener('click', () => {
      if (busy) return;
      const node = findNode(btn.dataset.id);
      if (node) selectNode(node);
    }));
    $('statNodes').textContent = String(count);
    $('statHead').textContent = head ? head.addr : 'NULL';
    $('statOp').textContent = currentOp;
    updateButtons(count);
  }

  function findNode(id) {
    for (let aux = head; aux; aux = aux.next) if (aux.id === id) return aux;
    return null;
  }
  function updateButtons(count) {
    const has = Boolean(selectedId && findNode(selectedId));
    $('btnEdit').disabled = !has || busy;
    $('btnDelete').disabled = !has || busy || count === 0;
    $('btnAdd').disabled = busy;
    $('btnSort').disabled = busy || count < 2;
    $('btnTraverse').disabled = busy || count === 0;
    $('btnReset').disabled = busy;
  }

  function log(msg) { $('logOutput').textContent = msg; }
  function setOp(key, op, title) {
    currentKey = key;
    currentOp = op;
    currentTitle = title;
    currentExplain = EXPLAIN[key] || currentExplain;
    renderPanel();
    $('statOp').textContent = op;
  }
  function selectNode(node) {
    if (busy) return;
    selectedId = node.id;
    lastVisit = null;
    lastMatch = null;
    activeTab = 'node';
    setActiveTabUI();
    currentTitle = 'Nodo ' + node.code + ' · ' + node.addr;
    currentKey = 'nodo';
    currentExplain = 'Este nodo guarda el producto y su puntero <code>sig</code>. Si <code>sig</code> es <code>NULL</code>, es el último nodo de la lista.';
    currentOp = 'nodo seleccionado';
    renderChain();
    renderNodePanel();
    renderPanel();
    log('Nodo seleccionado: ' + node.code + ' (' + node.name + ') en dirección ' + node.addr + '. sig → ' + (node.next ? node.next.addr : 'NULL'));
  }

  /* ---------- operaciones ---------- */
  function openDialog(mode) {
    const dlg = $('productDialog');
    const editing = mode === 'edit';
    const node = editing ? findNode(selectedId) : null;
    if (editing && !node) return;
    $('dialogKicker').textContent = editing ? 'Editar nodo existente' : 'Nuevo nodo al final';
    $('dialogTitle').textContent = editing ? 'Editar producto' : 'Agregar producto';
    $('dialogSave').textContent = editing ? 'Guardar cambios' : 'Insertar nodo';
    $('fCode').value = editing ? node.code : nextCode();
    $('fCode').disabled = editing;
    $('fName').value = editing ? node.name : '';
    $('fStock').value = editing ? node.stock : 1;
    $('fPrice').value = editing ? node.price : 1;
    $('formError').textContent = '';
    dlg.dataset.mode = mode;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    setTimeout(() => { $('fName').focus(); }, 40);
  }
  function nextCode() {
    let max = 0;
    for (const n of listArray()) {
      const m = /^P-(\d+)$/i.exec(n.code);
      if (m) max = Math.max(max, Number(m[1]));
    }
    return 'P-' + String(max + 1).padStart(3, '0');
  }
  function closeDialog() {
    const dlg = $('productDialog');
    if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
  }

  $('productForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const dlg = $('productDialog');
    const mode = dlg.dataset.mode || 'add';
    const code = $('fCode').value.trim().toUpperCase();
    const name = $('fName').value.trim();
    const stock = Number($('fStock').value);
    const price = Number($('fPrice').value);
    const err = $('formError');
    if (!/^[A-Z0-9-]{2,12}$/.test(code)) { err.textContent = 'El código debe tener letras, números o guion (2 a 12 caracteres).'; return; }
    if (!name) { err.textContent = 'Escribe el nombre del producto.'; return; }
    if (!(Number.isInteger(stock) && stock >= 0)) { err.textContent = 'El stock debe ser un número entero mayor o igual a 0.'; return; }
    if (!(price >= 0)) { err.textContent = 'El precio debe ser mayor o igual a 0.'; return; }
    if (mode === 'add') {
      const exists = listArray().some((n) => n.code.toUpperCase() === code);
      if (exists) { err.textContent = 'Ya existe un producto con el código ' + code + '.'; return; }
      const nuevo = makeNode({ code, name, stock, price });
      appendNode(nuevo);
      newId = nuevo.id;
      selectedId = nuevo.id;
      closeDialog();
      busy = false;
      lastVisit = null; lastMatch = null;
      currentOp = 'agregar';
      currentKey = 'add';
      currentTitle = 'Insertar al final · O(n)';
      currentExplain = EXPLAIN.add;
      activeTab = 'op'; setActiveTabUI();
      renderChain(); renderPanel();
      log('agregar(nuevo Nodo{' + code + ', "' + name + '", ' + stock + ', ' + price.toFixed(2) + '}) → recorrió hasta el último nodo y enlazó aux->sig = nuevo.');
      setTimeout(() => { newId = null; renderChain(); }, 900);
    } else {
      const node = findNode(selectedId);
      if (!node) return;
      node.name = name; node.stock = stock; node.price = price;
      closeDialog();
      lastVisit = null; lastMatch = null;
      currentOp = 'editar';
      currentKey = 'edit';
      currentTitle = 'Editar nodo · O(n)';
      currentExplain = EXPLAIN.edit;
      activeTab = 'op'; setActiveTabUI();
      renderChain(); renderPanel();
      log('editar("' + node.code + '", nuevoProducto) → buscó el nodo y reemplazó n->dato; los punteros no cambian.');
    }
  });

  $('btnAdd').addEventListener('click', () => { if (!busy) openDialog('add'); });
  $('btnEdit').addEventListener('click', () => { if (!busy) openDialog('edit'); });
  $('dialogClose').addEventListener('click', closeDialog);
  $('dialogCancel').addEventListener('click', closeDialog);
  $('productDialog').addEventListener('cancel', () => { closeDialog(); });

  $('btnDelete').addEventListener('click', () => {
    if (busy || !selectedId) return;
    const node = findNode(selectedId);
    if (!node) return;
    if (!confirm('¿Eliminar el nodo ' + node.code + ' · ' + node.name + '? Se liberará su memoria (delete).')) return;
    let prev = null;
    let cur = head;
    while (cur && cur.id !== selectedId) { prev = cur; cur = cur.next; }
    if (!cur) return;
    if (prev) prev.next = cur.next; else head = cur.next;
    const code = cur.code;
    selectedId = null; lastVisit = null; lastMatch = null; newId = null;
    currentOp = 'eliminar';
    currentKey = 'del';
    currentTitle = 'Eliminar nodo · O(n)';
    currentExplain = EXPLAIN.del;
    activeTab = 'op'; setActiveTabUI();
    renderChain(); renderPanel();
    log('eliminar("' + code + '") → ' + (prev ? prev.code + '->sig = ' + (cur.next ? cur.next.code : 'NULL') : 'inicio = ' + (head ? head.code : 'NULL')) + '; delete borrar;');
  });

  $('searchForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    const q = $('searchInput').value.trim().toUpperCase();
    if (!q) { log('Escribe un código para buscar, por ejemplo P-002.'); $('searchInput').focus(); return; }
    busy = true;
    selectedId = null; lastMatch = null; newId = null;
    currentOp = 'buscar';
    currentKey = 'search';
    currentTitle = 'Buscar por código · O(n)';
    currentExplain = EXPLAIN.search;
    activeTab = 'op'; setActiveTabUI();
    let cur = head;
    let steps = 0;
    let found = null;
    while (cur) {
      lastVisit = cur.id; renderChain(); renderPanel();
      await wait(330);
      steps += 1;
      if (cur.code.toUpperCase() === q) { found = cur; break; }
      cur = cur.next;
    }
    if (found) {
      lastVisit = null; lastMatch = found.id; selectedId = found.id;
      log('buscar("' + q + '") → ' + (steps === 1 ? '1 comparación' : steps + ' comparaciones') + ';' encontrado: ' + found.name + ' (stock ' + found.stock + ', ' + money(found.price) + ').');
      renderChain(); renderPanel();
    } else {
      lastVisit = null;
      log('buscar("' + q + '") → recorrió ' + steps + ' nodo' + (steps > 1 ? 's' : '') + ' y llegó a nullptr. Producto no encontrado.');
      renderChain(); renderPanel();
    }
    busy = false; updateButtons(listArray().length);
  });

  $('btnSort').addEventListener('click', () => {
    if (busy || !head) return;
    const field = $('sortField').value;
    const labels = { '1': 'código', '2': 'nombre', '3': 'precio', '4': 'stock' };
    const key = { '1': 'code', '2': 'name', '3': 'price', '4': 'stock' }[field];
    const compare = (a, b) => {
      if (field === '3' || field === '4') return a[key] <= b[key];
      return String(a[key]).localeCompare(String(b[key]), 'es', { sensitivity: 'base' }) <= 0;
    };
    function merge(a, b) {
      if (!a) return b;
      if (!b) return a;
      if (compare(a, b)) { a.next = merge(a.next, b); return a; }
      b.next = merge(a, b.next); return b;
    }
    function mergeSort(node) {
      if (!node || !node.next) return node;
      let slow = node, fast = node.next;
      while (fast && fast.next) { slow = slow.next; fast = fast.next.next; }
      const second = slow.next; slow.next = null;
      return merge(mergeSort(node), mergeSort(second));
    }
    head = mergeSort(head);
    selectedId = null; lastVisit = null; lastMatch = null; newId = null;
    currentOp = 'mergeSort';
    currentKey = 'sort';
    currentTitle = 'Ordenar con merge sort · O(n log n)';
    currentExplain = EXPLAIN.sort;
    activeTab = 'op'; setActiveTabUI();
    renderChain(); renderPanel();
    log('ordenar(' + field + ') → mergeSort(inicio, ' + field + '). Criterio: ' + labels[field] + '. La lista quedó ordenada moviendo solo punteros.');
  });

  $('btnTraverse').addEventListener('click', async () => {
    if (busy || !head) return;
    busy = true;
    selectedId = null; lastMatch = null; newId = null;
    currentOp = 'listar';
    currentKey = 'traverse';
    currentTitle = 'Recorrer la lista · O(n)';
    currentExplain = EXPLAIN.traverse;
    activeTab = 'op'; setActiveTabUI();
    let cur = head, count = 0;
    const order = [];
    while (cur) { order.push(cur.code); cur = cur.next; }
    cur = head;
    while (cur) {
      lastVisit = cur.id; renderChain(); renderPanel();
      log('aux = ' + cur.code + ' (' + cur.addr + '); cout << datos; aux = aux->sig → ' + (cur.next ? cur.next.addr : 'nullptr'));
      await wait(420);
      cur = cur.next; count += 1;
    }
    lastVisit = null; renderChain(); renderPanel();
    log('Recorrido completo: ' + count + ' nodos visitados en orden ' + order.join(' → ') + ' → NULL.');
    busy = false; updateButtons(count);
  });

  $('btnReset').addEventListener('click', () => {
    if (busy) return;
    if (!confirm('¿Reiniciar la lista con los 5 productos de ejemplo?')) return;
    seed();
    currentOp = 'listo'; currentKey = 'struct'; currentTitle = 'Lista enlazada lista'; currentExplain = EXPLAIN.struct;
    activeTab = 'op'; setActiveTabUI();
    renderChain(); renderPanel();
    log('Lista reiniciada: 5 nodos de ejemplo enlazados desde inicio.');
  });

  /* ---------- panel de código ---------- */
  function setActiveTabUI() {
    document.querySelectorAll('.ic-tab').forEach((tab) => {
      const on = tab.dataset.tab === activeTab;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
    });
  }
  let fullCodeCache = '';
  async function loadFullCode() {
    if (fullCodeCache) return fullCodeCache;
    try {
      const res = await fetch('inventario.cpp');
      if (!res.ok) throw new Error('No se pudo cargar inventario.cpp');
      fullCodeCache = await res.text();
    } catch (err) {
      fullCodeCache = '// Abre o descarga inventario.cpp junto a esta página para ver el código completo.';
    }
    return fullCodeCache;
  }

  function getCopyText() {
    if (activeTab === 'full') return fullCodeCache || '';
    if (activeTab === 'node') return CODE.struct + '\n\n' + CODE.nodo;
    return CODE[currentKey] || CODE.struct;
  }

  function renderNodePanel() {
    const node = findNode(selectedId);
    if (!node) {
      return '<p>Haz clic en una casilla del inventario para inspeccionar su dirección, su puntero <code>sig</code> y el código que accede a sus datos.</p><pre class="ic-code-block"><code>' + highlight(CODE.struct) + '</code></pre>';
    }
    const next = node.next ? node.next.addr + (node.next.code ? ' (' + node.next.code + ')' : '') : 'NULL';
    return '<div class="ic-pointer-box">' +
      '<span>Dirección del nodo <b>' + esc(node.addr) + '</b></span>' +
      '<span>Dato.código <b>' + esc(node.code) + '</b></span>' +
      '<span>Dato.nombre <b>' + esc(node.name) + '</b></span>' +
      '<span>Dato.stock <b>' + node.stock + '</b></span>' +
      '<span>Dato.precio <b>' + esc(money(node.price)) + '</b></span>' +
      '<span>sig (siguiente) <b>' + esc(next) + '</b></span></div>' +
      '<p>' + currentExplain + '</p>' +
      '<pre class="ic-code-block"><code>' + highlight(CODE.struct) + '</code></pre>' +
      '<pre class="ic-code-block"><code>' + highlight(CODE.nodo) + '</code></pre>';
  }

  let fullCodeLoaded = false;
  async function renderPanel() {
    const body = $('panelBody');
    if (activeTab === 'node') {
      $('panelKicker').textContent = 'Nodo seleccionado · memoria y punteros';
      $('panelTitle').textContent = selectedId && findNode(selectedId) ? 'Nodo ' + findNode(selectedId).code : 'Selecciona una casilla';
      body.innerHTML = renderNodePanel();
      return;
    }
    if (activeTab === 'full') {
      $('panelKicker').textContent = 'Archivo real · inventario.cpp';
      $('panelTitle').textContent = 'Programa C++ completo';
      body.innerHTML = '<p>Este es el programa compilable que implementa <code>Inventario</code> con nodos, punteros, CRUD, búsqueda y merge sort. Puedes descargarlo y compilarlo con <code>g++</code>.</p><pre class="ic-code-block"><code id="fullCode">Cargando inventario.cpp…</code></pre>';
      if (!fullCodeLoaded) {
        fullCodeLoaded = true;
        const code = await loadFullCode();
        const el = document.getElementById('fullCode');
        if (el) el.innerHTML = highlight(code);
      } else if (fullCodeCache) {
        const el = document.getElementById('fullCode');
        if (el) el.innerHTML = highlight(fullCodeCache);
      }
      return;
    }
    $('panelKicker').textContent = 'Operación actual · C++';
    $('panelTitle').textContent = currentTitle;
    body.innerHTML = '<p>' + currentExplain + '</p>' +
      '<pre class="ic-code-block"><code>' + highlight(CODE[currentKey] || CODE.struct) + '</code></pre>' +
      (currentKey === 'sort' ? '<p><strong>Complejidad:</strong> merge sort divide y fusiona; cada nivel recorre n nodos y hay log₂(n) niveles: <code>O(n log n)</code>.</p>' : '<p><strong>Complejidad:</strong> ' + (currentKey === 'search' || currentKey === 'add' || currentKey === 'edit' || currentKey === 'del' || currentKey === 'traverse' ? '<code>O(n)</code> en el peor caso, porque recorre la lista desde <code>inicio</code>.' : 'operación constante sobre el nodo seleccionado.') + '</p>');
  }

  document.querySelectorAll('.ic-tab').forEach((tab) => tab.addEventListener('click', () => {
    activeTab = tab.dataset.tab;
    setActiveTabUI();
    renderPanel();
  }));
  $('btnCopyCode').addEventListener('click', async () => {
    let text = getCopyText();
    if (activeTab === 'full') text = await loadFullCode();
    if (!text) { log('Aún no hay código para copiar.'); return; }
    const done = () => { $('btnCopyCode').innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i> Copiado'; setTimeout(() => { $('btnCopyCode').innerHTML = '<i class="fa-regular fa-copy" aria-hidden="true"></i> Copiar'; }, 1500); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done).catch(() => {});
    else {
      const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-999px';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (err) { /* sin portapapeles */ }
      document.body.removeChild(ta);
    }
  });

  /* ---------- init ---------- */
  seed();
  renderChain();
  renderPanel();
  log('Listo. Lista enlazada cargada con 5 nodos de ejemplo. Haz clic en una casilla para ver su código C++.');
}());
