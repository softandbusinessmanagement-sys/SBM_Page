(function () {
  'use strict';
  const root = document.getElementById('toolRoot');
  if (!root || !window.SBM) return;
  const { escape: esc, uid } = SBM;
  const L = window.SBMToolLogic;
  const STORE_KEY = 'sbm_estudiai_decks_v1';

  let decks = SBM.store.get(STORE_KEY, []);
  if (!Array.isArray(decks)) decks = [];
  decks = decks.filter((d) => d && typeof d === 'object' && Array.isArray(d.cards)).map((d) => ({
    id: d.id || uid('deck'), name: String(d.name || 'Mazo sin título').slice(0, 80),
    cards: d.cards.filter((c) => c && c.q && c.a).map((c) => ({ q: String(c.q), a: String(c.a) })),
    updatedAt: d.updatedAt || null, lastScore: typeof d.lastScore === 'number' ? d.lastScore : null,
  }));
  let draft = { id: null, name: '', text: '' };
  let view = 'editor';
  let session = null;

  const SAMPLE = `¿Qué es el IGV en Perú? | Es el Impuesto General a las Ventas; la tasa general es 18% y está incluida en el precio final al consumidor.
¿Qué mide el punto de equilibrio? | El nivel de ventas en el que los ingresos cubren los costos fijos y variables, sin ganancia ni pérdida.
¿Qué es el margen de contribución? | La diferencia entre el precio de venta y el costo variable de una unidad.
¿Para qué sirve una tarjeta de estudio? | Para practicar recuperación activa: recordar la respuesta antes de verla.`;

  function saveDecks() {
    SBM.store.set(STORE_KEY, decks);
  }
  function currentCards() {
    return L.parseFlashcards(draft.text, 'auto');
  }
  function setView(next) {
    view = next;
    root.querySelectorAll('[data-view]').forEach((btn) => btn.classList.toggle('is-active', btn.dataset.view === next));
    root.querySelectorAll('[data-view-panel]').forEach((panel) => { panel.hidden = panel.dataset.viewPanel !== next; });
    if (next === 'practice') renderPractice();
    else renderEditorList();
  }

  function deckListHtml() {
    if (!decks.length) return '<p class="sbm-empty"><i class="fa-solid fa-layer-group"></i>Aún no tienes mazos guardados.</p>';
    return decks.map((d) => `
      <div class="sbm-list-item">
        <div class="sbm-grow">
          <strong>${esc(d.name)}</strong>
          <small>${d.cards.length} tarjetas${d.lastScore !== null ? ` · última práctica ${d.lastScore}%` : ''}</small>
        </div>
        <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-load-deck="${esc(d.id)}"><i class="fa-solid fa-folder-open"></i> Abrir</button>
        <button type="button" class="sbm-mini-btn sbm-danger" data-delete-deck="${esc(d.id)}" aria-label="Eliminar mazo ${esc(d.name)}" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
      </div>`).join('');
  }
  function previewHtml(cards) {
    if (!cards.length) return '<p class="sbm-empty"><i class="fa-solid fa-note-sticky"></i>Agrega líneas con el formato pregunta | respuesta para ver la vista previa.</p>';
    return `<div class="sbm-list">${cards.slice(0, 8).map((c, i) => `<div class="sbm-list-item"><div class="sbm-grow"><strong>${i + 1}. ${esc(c.q)}</strong><small>${esc(c.a)}</small></div></div>`).join('')}${cards.length > 8 ? `<p class="sbm-small sbm-muted">Y ${cards.length - 8} tarjetas más…</p>` : ''}</div>`;
  }
  function renderEditorList() {
    const cards = currentCards();
    const list = root.querySelector('#deckList');
    const preview = root.querySelector('#cardPreview');
    const count = root.querySelector('#cardCount');
    if (list) list.innerHTML = deckListHtml();
    if (preview) preview.innerHTML = previewHtml(cards);
    if (count) count.textContent = `${cards.length} tarjeta${cards.length === 1 ? '' : 's'} detectada${cards.length === 1 ? '' : 's'}`;
  }
  function syncDraftFromInputs() {
    const nameInput = root.querySelector('#deckName');
    const textInput = root.querySelector('#deckCards');
    if (nameInput) draft.name = nameInput.value;
    if (textInput) draft.text = textInput.value;
  }
  function loadDeckIntoEditor(id) {
    const deck = decks.find((d) => d.id === id);
    if (!deck) return;
    draft = { id: deck.id, name: deck.name, text: deck.cards.map((c) => `${c.q} | ${c.a}`).join('\n') };
    const nameInput = root.querySelector('#deckName');
    const textInput = root.querySelector('#deckCards');
    if (nameInput) nameInput.value = draft.name;
    if (textInput) textInput.value = draft.text;
    session = null;
    renderEditorList();
    SBM.toast(`Mazo «${deck.name}» cargado en el editor.`, 'ok');
  }
  function startPractice(cards) {
    if (!cards.length) { SBM.toast('Agrega al menos una tarjeta válida antes de practicar.', 'error'); return; }
    session = { cards: L.shuffleCards(cards), index: 0, known: 0, missed: [], revealed: false, finished: false, total: cards.length };
    setView('practice');
  }
  function renderPractice() {
    const panel = root.querySelector('#practiceBody');
    if (!panel) return;
    if (!session) {
      const cards = currentCards();
      panel.innerHTML = `
        <div class="sbm-empty">
          <i class="fa-solid fa-graduation-cap"></i>
          <p>${cards.length ? `Tu mazo actual tiene ${cards.length} tarjetas listas para practicar.` : 'Aún no hay tarjetas en el editor.'}</p>
          <div class="sbm-row" style="justify-content:center">
            <button type="button" class="sbm-btn sbm-btn-primary" data-start-practice ${cards.length ? '' : 'disabled'}><i class="fa-solid fa-play"></i> Iniciar práctica</button>
            <button type="button" class="sbm-btn sbm-btn-secondary" data-go-editor><i class="fa-solid fa-pen"></i> Ir al editor</button>
          </div>
        </div>`;
      return;
    }
    const s = session;
    if (s.finished) {
      const pct = s.total ? Math.round((s.known / s.total) * 100) : 0;
      panel.innerHTML = `
        <div class="sbm-center" style="padding:1.2rem 0">
          <span class="sbm-eyebrow"><i class="fa-solid fa-flag-checkered"></i> Sesión terminada</span>
          <div class="result-big">${pct}%</div>
          <p class="sbm-muted">Recordaste ${s.known} de ${s.total} tarjetas.</p>
          <div class="sbm-kpi-grid sbm-mt" style="text-align:left">
            <div class="sbm-kpi"><span>Recordadas</span><strong class="is-ok">${s.known}</strong></div>
            <div class="sbm-kpi"><span>Para repasar</span><strong class="${s.missed.length ? 'is-warn' : 'is-ok'}">${s.missed.length}</strong></div>
            <div class="sbm-kpi"><span>Total</span><strong>${s.total}</strong></div>
          </div>
          <div class="sbm-row sbm-mt" style="justify-content:center">
            ${s.missed.length ? `<button type="button" class="sbm-btn sbm-btn-primary" data-retry-missed><i class="fa-solid fa-rotate-left"></i> Repasar ${s.missed.length} pendiente${s.missed.length === 1 ? '' : 's'}</button>` : ''}
            <button type="button" class="sbm-btn sbm-btn-secondary" data-restart><i class="fa-solid fa-shuffle"></i> Repetir todas</button>
            <button type="button" class="sbm-btn sbm-btn-ghost" data-go-editor>Volver al editor</button>
          </div>
        </div>`;
      return;
    }
    const card = s.cards[s.index];
    const progress = Math.round((s.index / s.total) * 100);
    panel.innerHTML = `
      <div class="sbm-row sbm-mb">
        <span class="sbm-chip sbm-chip-accent">Tarjeta ${s.index + 1} de ${s.total}</span>
        <span class="sbm-chip"><span class="status-dot"></span> ${s.known} recordadas</span>
        <span class="sbm-spacer"></span>
        <span class="sbm-small sbm-muted">${progress}%</span>
      </div>
      <div class="sbm-progress sbm-mb"><span style="width:${progress}%"></span></div>
      <div class="flashcard" id="flashcard">
        <p class="sbm-eyebrow" style="justify-content:center;margin:0">Pregunta</p>
        <h3>${esc(card.q)}</h3>
        ${s.revealed ? `<div class="flashcard-answer">${esc(card.a)}</div>` : `<p class="sbm-small sbm-muted">Intenta recordar la respuesta antes de mostrarla.</p>`}
      </div>
      <div class="sbm-row sbm-mt" style="justify-content:center">
        ${s.revealed
          ? `<button type="button" class="sbm-btn sbm-btn-secondary" data-grade="missed"><i class="fa-solid fa-rotate-left"></i> Necesito repasarla</button>
             <button type="button" class="sbm-btn sbm-btn-primary" data-grade="known"><i class="fa-solid fa-check"></i> La recordaba</button>`
          : `<button type="button" class="sbm-btn sbm-btn-primary" data-reveal><i class="fa-solid fa-eye"></i> Mostrar respuesta</button>`}
      </div>
      <p class="sbm-app-footer-note sbm-center">Atajos: Espacio para mostrar la respuesta · 1 para repasar · 2 para recordada.</p>`;
  }
  function finishPractice() {
    if (!session) return;
    const pct = session.total ? Math.round((session.known / session.total) * 100) : 0;
    if (draft.id) {
      const deck = decks.find((d) => d.id === draft.id);
      if (deck) { deck.lastScore = pct; deck.updatedAt = new Date().toISOString(); saveDecks(); }
    }
    session.finished = true;
    renderPractice();
    renderEditorList();
  }
  function grade(known) {
    if (!session || session.finished || !session.revealed) return;
    const card = session.cards[session.index];
    if (known) session.known += 1;
    else session.missed.push(card);
    session.index += 1;
    session.revealed = false;
    if (session.index >= session.cards.length) finishPractice();
    else renderPractice();
  }

  function renderShell() {
    root.innerHTML = `
      <div class="sbm-app-toolbar sbm-mb">
        <div class="sbm-app-tabs" style="margin-bottom:0" role="tablist" aria-label="Secciones de ESTUDIAI">
          <button type="button" class="sbm-app-tab is-active" data-view="editor" role="tab" aria-selected="true"><i class="fa-solid fa-pen-to-square"></i> Editor de mazos</button>
          <button type="button" class="sbm-app-tab" data-view="practice" role="tab" aria-selected="false"><i class="fa-solid fa-graduation-cap"></i> Practicar</button>
        </div>
        <span class="sbm-spacer"></span>
        <span class="sbm-chip"><i class="fa-solid fa-database"></i> ${decks.length} mazo${decks.length === 1 ? '' : 's'} guardado${decks.length === 1 ? '' : 's'}</span>
      </div>

      <div data-view-panel="editor">
        <div class="sbm-layout sbm-layout-wide">
          <section class="sbm-panel">
            <div class="sbm-panel-head"><div><h2>Contenido del mazo</h2><p>Una tarjeta por línea con el formato <strong>pregunta | respuesta</strong>.</p></div><span class="sbm-chip" id="cardCount">0 tarjetas</span></div>
            <label class="sbm-field sbm-mb">Nombre del mazo
              <input class="sbm-input" id="deckName" maxlength="80" value="${esc(draft.name)}" placeholder="Ej: Finanzas básicas para mi negocio">
            </label>
            <label class="sbm-field">Tarjetas
              <textarea class="sbm-textarea sbm-mono" id="deckCards" rows="13" spellcheck="false" placeholder="¿Qué es el IGV? | Impuesto General a las Ventas (18%).">${esc(draft.text)}</textarea>
            </label>
            <div class="sbm-app-toolbar sbm-mt">
              <button type="button" class="sbm-btn sbm-btn-primary sbm-btn-sm" data-action="save"><i class="fa-solid fa-floppy-disk"></i> Guardar mazo</button>
              <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-sm" data-action="practice"><i class="fa-solid fa-play"></i> Practicar ahora</button>
              <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="new"><i class="fa-solid fa-file-circle-plus"></i> Nuevo</button>
              <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="sample">Cargar ejemplo</button>
              <span class="sbm-spacer"></span>
              <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="import"><i class="fa-solid fa-upload"></i> Importar</button>
              <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="export"><i class="fa-solid fa-download"></i> Exportar</button>
              <input type="file" id="deckImport" accept=".txt,.csv,.json,text/plain,application/json" hidden>
            </div>
            <p class="sbm-app-footer-note">Puedes importar TXT/CSV con una tarjeta por línea (usa |, :: o tabulador) o un JSON exportado desde ESTUDIAI. Las tarjetas se guardan solo en este navegador.</p>
          </section>
          <div class="sbm-stack">
            <section class="sbm-panel">
              <div class="sbm-panel-head"><div><h2>Tus mazos guardados</h2><p>Abre un mazo para editarlo o practicarlo.</p></div></div>
              <div class="sbm-list" id="deckList"></div>
            </section>
            <section class="sbm-panel sbm-panel-soft">
              <div class="sbm-panel-head"><div><h2>Vista previa de tarjetas</h2><p>Se actualiza mientras escribes.</p></div></div>
              <div id="cardPreview"></div>
            </section>
          </div>
        </div>
      </div>

      <div data-view-panel="practice" hidden>
        <section class="sbm-panel" style="max-width:880px;margin:0 auto">
          <div class="sbm-panel-head"><div><h2>Práctica activa</h2><p>Recuperación activa: responde mentalmente y luego sé honesto al calificar.</p></div></div>
          <div id="practiceBody"></div>
        </section>
      </div>`;
    renderEditorList();
  }

  root.addEventListener('input', (event) => {
    if (event.target.id === 'deckName' || event.target.id === 'deckCards') {
      syncDraftFromInputs();
      renderEditorList();
    }
  });

  root.addEventListener('click', (event) => {
    const viewBtn = event.target.closest('[data-view]');
    if (viewBtn) { setView(viewBtn.dataset.view); return; }
    const loadBtn = event.target.closest('[data-load-deck]');
    if (loadBtn) { loadDeckIntoEditor(loadBtn.dataset.loadDeck); return; }
    const deleteBtn = event.target.closest('[data-delete-deck]');
    if (deleteBtn) {
      const deck = decks.find((d) => d.id === deleteBtn.dataset.deleteDeck);
      if (!deck || !confirm(`¿Eliminar el mazo «${deck.name}»?`)) return;
      decks = decks.filter((d) => d.id !== deck.id);
      saveDecks();
      if (draft.id === deck.id) { draft = { id: null, name: '', text: '' }; root.querySelector('#deckName').value = ''; root.querySelector('#deckCards').value = ''; session = null; }
      renderEditorList();
      updateDeckCounter();
      SBM.toast('Mazo eliminado.', 'ok');
      return;
    }
    const action = event.target.closest('[data-action]');
    if (action) {
      syncDraftFromInputs();
      if (action.dataset.action === 'save') {
        const cards = currentCards();
        if (!cards.length) { SBM.toast('Agrega al menos una tarjeta con pregunta y respuesta.', 'error'); return; }
        const name = draft.name.trim().slice(0, 80) || 'Mazo sin título';
        const existing = decks.find((d) => d.id === draft.id);
        if (existing) {
          existing.name = name; existing.cards = cards; existing.updatedAt = new Date().toISOString();
        } else {
          const deck = { id: uid('deck'), name, cards, updatedAt: new Date().toISOString(), lastScore: null };
          decks.unshift(deck);
          draft.id = deck.id;
        }
        draft.name = name;
        root.querySelector('#deckName').value = name;
        saveDecks();
        renderEditorList();
        updateDeckCounter();
        SBM.toast('Mazo guardado en este navegador.', 'ok');
        return;
      }
      if (action.dataset.action === 'new') {
        draft = { id: null, name: '', text: '' };
        root.querySelector('#deckName').value = '';
        root.querySelector('#deckCards').value = '';
        session = null;
        renderEditorList();
        return;
      }
      if (action.dataset.action === 'sample') {
        draft.name = draft.name || 'Finanzas básicas para mi negocio';
        draft.text = SAMPLE;
        root.querySelector('#deckName').value = draft.name;
        root.querySelector('#deckCards').value = draft.text;
        renderEditorList();
        return;
      }
      if (action.dataset.action === 'practice') { startPractice(currentCards()); return; }
      if (action.dataset.action === 'import') { root.querySelector('#deckImport').click(); return; }
      if (action.dataset.action === 'export') {
        const cards = currentCards();
        if (!cards.length) { SBM.toast('No hay tarjetas para exportar.', 'error'); return; }
        const name = SBM.slugify(draft.name || 'mazo');
        const payload = { name: draft.name.trim() || 'Mazo sin título', cards, exportedAt: new Date().toISOString() };
        SBM.download(`${name}-estudiai.json`, JSON.stringify(payload, null, 2), 'application/json');
        SBM.download(`${name}-estudiai.txt`, cards.map((c) => `${c.q} | ${c.a}`).join('\n'));
        SBM.toast('Mazo exportado en JSON y TXT.', 'ok');
        return;
      }
    }
    if (event.target.closest('[data-start-practice]')) {
      syncDraftFromInputs();
      startPractice(currentCards());
      return;
    }
    if (event.target.closest('[data-go-editor]')) { setView('editor'); return; }
    if (event.target.closest('[data-reveal]') && session && !session.finished) {
      session.revealed = true; renderPractice(); return;
    }
    const gradeBtn = event.target.closest('[data-grade]');
    if (gradeBtn) { grade(gradeBtn.dataset.grade === 'known'); return; }
    if (event.target.closest('[data-retry-missed]') && session) {
      const missed = session.missed.slice();
      startPractice(missed);
      return;
    }
    if (event.target.closest('[data-restart]') && session) {
      startPractice(session.cards.slice());
    }
  });

  root.addEventListener('change', (event) => {
    if (event.target.id !== 'deckImport') return;
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const content = String(reader.result || '');
        let cards = [];
        let name = file.name.replace(/\.[^.]+$/, '');
        if (/\.json$/i.test(file.name) || content.trim().startsWith('[') || content.trim().startsWith('{')) {
          const parsed = JSON.parse(content);
          if (Array.isArray(parsed)) cards = parsed.map((c) => ({ q: String(c.q || c.question || '').trim(), a: String(c.a || c.answer || '').trim() })).filter((c) => c.q && c.a);
          else if (parsed && Array.isArray(parsed.cards)) {
            cards = parsed.cards.map((c) => ({ q: String(c.q || c.question || '').trim(), a: String(c.a || c.answer || '').trim() })).filter((c) => c.q && c.a);
            if (parsed.name) name = String(parsed.name).slice(0, 80);
          }
        } else {
          cards = L.parseFlashcards(content, 'auto');
        }
        if (!cards.length) throw new Error('sin tarjetas');
        draft = { id: null, name, text: cards.map((c) => `${c.q} | ${c.a}`).join('\n') };
        root.querySelector('#deckName').value = draft.name;
        root.querySelector('#deckCards').value = draft.text;
        session = null;
        renderEditorList();
        SBM.toast(`Se importaron ${cards.length} tarjetas. Recuerda guardar el mazo.`, 'ok');
      } catch (error) {
        SBM.toast('No se pudo importar: el archivo no contiene tarjetas válidas.', 'error');
      }
      event.target.value = '';
    };
    reader.readAsText(file);
  });

  function updateDeckCounter() {
    const chip = root.querySelector('.sbm-app-toolbar > .sbm-chip');
    if (chip) chip.innerHTML = `<i class="fa-solid fa-database"></i> ${decks.length} mazo${decks.length === 1 ? '' : 's'} guardado${decks.length === 1 ? '' : 's'}`;
  }

  document.addEventListener('keydown', (event) => {
    if (view !== 'practice' || !session || session.finished) return;
    if (event.target.matches('input, textarea, select')) return;
    if (event.code === 'Space' && !session.revealed) { event.preventDefault(); session.revealed = true; renderPractice(); }
    if (event.key === '1' && session.revealed) grade(false);
    if (event.key === '2' && session.revealed) grade(true);
  });

  renderShell();
})();
