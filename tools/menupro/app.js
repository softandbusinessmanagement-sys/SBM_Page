(function () {
    'use strict';

    const STORAGE_KEY = 'sbm_menupro_draft_v2';
    const LEGACY_KEY = 'menupro_draft';
    const THEMES = {
        costa: { label: 'Costa', page: '#f5f0e7', card: '#fffdf8', ink: '#27362f', muted: '#758078', accent: '#a65c3f' },
        noche: { label: 'Noche', page: '#172027', card: '#202c33', ink: '#f1eee8', muted: '#b1b8b4', accent: '#e0b56d' },
        jardin: { label: 'Jardín', page: '#edf2e8', card: '#fcfff9', ink: '#283c2d', muted: '#718071', accent: '#497c55' },
    };
    const form = document.getElementById('mpForm');
    const itemsRoot = document.getElementById('mpItems');
    const previewRoot = document.getElementById('mpPreview');
    const toastRegion = document.getElementById('mpToastRegion');
    const saveStatus = document.getElementById('mpSaveStatus');
    let activeCategory = 'all';
    let toastTimer = null;

    function escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"']/g, (character) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
        })[character]);
    }

    function showToast(message, isError = false) {
        window.clearTimeout(toastTimer);
        toastRegion.replaceChildren();
        const toast = document.createElement('div');
        toast.className = `mp-toast${isError ? ' is-error' : ''}`;
        toast.textContent = message;
        toastRegion.append(toast);
        toastTimer = window.setTimeout(() => toast.remove(), 5000);
    }

    function readDraft() {
        try {
            const current = localStorage.getItem(STORAGE_KEY);
            if (current !== null) {
                const draft = JSON.parse(current);
                if (!isDraft(draft)) throw new Error('El borrador guardado tiene un formato que no reconozco.');
                return draft;
            }
            const old = localStorage.getItem(LEGACY_KEY);
            if (!old) return null;
            const legacy = JSON.parse(old);
            if (!legacy || typeof legacy.restaurant !== 'string' || typeof legacy.items !== 'string') {
                throw new Error('El borrador anterior tiene un formato que no reconozco.');
            }
            return {
                restaurant: legacy.restaurant,
                tagline: '',
                description: legacy.description || '',
                address: '',
                phone: '',
                whatsapp: '',
                hours: '',
                website: '',
                theme: 'costa',
                currency: 'PEN',
                items: legacy.items.split(/\r?\n/).map((line) => line.split('|').map((part) => part.trim()))
                    .filter((parts) => parts.length >= 4 && parts[1])
                    .map((parts) => ({ category: parts[0], name: parts[1], description: parts[2], price: parts[3], available: true, featured: false })),
            };
        } catch (error) {
            showToast(`No se pudo recuperar el borrador local: ${error.message}`, true);
            return null;
        }
    }

    function isDraft(value) {
        const currencies = ['PEN', 'USD', 'EUR', 'CLP', 'COP', 'MXN'];
        return value && typeof value === 'object' && !Array.isArray(value) &&
            ['restaurant', 'tagline', 'description', 'address', 'phone', 'whatsapp', 'hours', 'website'].every((key) => typeof value[key] === 'string') &&
            currencies.includes(value.currency) && Object.hasOwn(THEMES, value.theme) &&
            Array.isArray(value.items) && value.items.every((item) => item && typeof item === 'object' &&
                typeof item.category === 'string' && typeof item.name === 'string' &&
                typeof item.description === 'string' && typeof item.price === 'string' &&
                typeof item.available === 'boolean' && typeof item.featured === 'boolean');
    }

    function createItemRow(item = {}) {
        const row = document.createElement('div');
        row.className = 'mp-item-row';
        const main = document.createElement('div');
        main.className = 'mp-item-main';
        main.append(
            createInput('Categoría', 'category', item.category || '', 'Ej.: Entradas', 50, true),
            createInput('Nombre del producto', 'name', item.name || '', 'Ej.: Causa limeña', 100, true),
            createInput('Descripción breve', 'description', item.description || '', 'Ingredientes o detalle (opcional)', 180, false, 'text', 'mp-item-detail'),
        );
        const price = createInput('Precio', 'price', item.price || '', '0.00', 12, true, 'text', 'mp-item-price');
        price.inputMode = 'decimal';
        price.setAttribute('aria-label', 'Precio del producto');

        const available = document.createElement('label');
        available.className = 'mp-item-available';
        const availability = document.createElement('input');
        availability.type = 'checkbox';
        availability.dataset.field = 'available';
        availability.checked = item.available !== false;
        available.append(availability, document.createTextNode('Disponible'));

        const featured = document.createElement('label');
        featured.className = 'mp-item-featured';
        const highlight = document.createElement('input');
        highlight.type = 'checkbox';
        highlight.dataset.field = 'featured';
        highlight.checked = item.featured === true;
        featured.append(highlight, document.createTextNode('Destacar'));

        const remove = document.createElement('button');
        remove.className = 'mp-item-remove';
        remove.type = 'button';
        remove.dataset.action = 'remove';
        remove.setAttribute('aria-label', 'Quitar producto');
        remove.title = 'Quitar producto';
        remove.textContent = '×';
        row.append(main, price, available, featured, remove);
        itemsRoot.append(row);
        return row;
    }

    function createInput(labelText, name, value, placeholder, maxLength, required, type = 'text', className = '') {
        const label = document.createElement('label');
        label.className = className;
        label.append(document.createTextNode(labelText));
        const input = document.createElement('input');
        input.type = type;
        input.dataset.field = name;
        input.value = value;
        input.placeholder = placeholder;
        input.maxLength = maxLength;
        input.required = required;
        label.append(input);
        return label;
    }

    function setForm(draft) {
        if (draft) {
            Object.entries(draft).forEach(([key, value]) => {
                if (key === 'items') return;
                const control = form.elements.namedItem(key);
                if (control) control.value = value;
            });
        }
        itemsRoot.replaceChildren();
        (draft?.items?.length ? draft.items : [{}]).forEach((item) => createItemRow(item));
        renderPreviewPlaceholder();
    }

    function collectDraft() {
        const values = Object.fromEntries(new FormData(form).entries());
        const items = [...itemsRoot.querySelectorAll('.mp-item-row')].map((row) => ({
            category: row.querySelector('[data-field="category"]').value.trim(),
            name: row.querySelector('[data-field="name"]').value.trim(),
            description: row.querySelector('[data-field="description"]').value.trim(),
            price: row.querySelector('[data-field="price"]').value.trim().replace(',', '.'),
            available: row.querySelector('[data-field="available"]').checked,
            featured: row.querySelector('[data-field="featured"]').checked,
        }));
        return { ...values, items };
    }

    function parsePrice(value, index) {
        if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(value)) {
            throw new Error(`Producto ${index}: ingresa un precio no negativo de hasta dos decimales.`);
        }
        const cents = Math.round(Number(value) * 100);
        if (!Number.isSafeInteger(cents)) throw new Error(`Producto ${index}: el precio es demasiado grande.`);
        return cents;
    }

    function validateDraft(draft) {
        if (!draft.restaurant.trim()) throw new Error('Escribe el nombre del restaurante o negocio.');
        if (!THEMES[draft.theme]) throw new Error('Selecciona un estilo disponible.');
        if (!['PEN', 'USD', 'EUR', 'CLP', 'COP', 'MXN'].includes(draft.currency)) throw new Error('Selecciona una moneda disponible.');
        if (!draft.items.length) throw new Error('Añade al menos un producto o servicio.');
        draft.items.forEach((item, index) => {
            if (!item.category || !item.name) throw new Error(`Producto ${index + 1}: completa la categoría y el nombre.`);
            parsePrice(item.price, index + 1);
        });
        if (draft.whatsapp && !/^\d{8,15}$/.test(draft.whatsapp.replace(/\D/g, ''))) {
            throw new Error('El WhatsApp debe incluir el código de país y tener entre 8 y 15 dígitos.');
        }
        if (draft.website) {
            const website = new URL(draft.website);
            if (!['http:', 'https:'].includes(website.protocol)) throw new Error('El enlace web debe usar HTTP o HTTPS.');
        }
        return draft;
    }

    function money(cents, currency) {
        return new Intl.NumberFormat('es', { style: 'currency', currency, minimumFractionDigits: currency === 'CLP' ? 0 : 2, maximumFractionDigits: currency === 'CLP' ? 0 : 2 }).format(cents / 100);
    }

    function renderPreviewPlaceholder() {
        previewRoot.dataset.theme = form.elements.theme.value || 'costa';
        previewRoot.replaceChildren();
        const placeholder = document.createElement('p');
        placeholder.className = 'mp-preview-placeholder';
        placeholder.textContent = 'Completa los datos y actualiza la vista previa para empezar a diseñar tu carta.';
        previewRoot.append(placeholder);
    }

    function renderPreview(draft) {
        validateDraft(draft);
        previewRoot.dataset.theme = draft.theme;
        previewRoot.replaceChildren();
        const header = document.createElement('header');
        header.className = 'mp-menu-header';
        const title = document.createElement('h2');
        title.textContent = draft.restaurant;
        header.append(title);
        if (draft.tagline) header.append(textElement('p', 'mp-menu-tagline', draft.tagline));
        if (draft.description) header.append(textElement('p', 'mp-menu-description', draft.description));
        const contacts = document.createElement('div');
        contacts.className = 'mp-menu-contact';
        [draft.address, draft.hours, draft.phone].filter(Boolean).forEach((text) => contacts.append(textElement('span', '', text)));
        if (draft.whatsapp) {
            const link = document.createElement('a');
            link.href = `https://wa.me/${draft.whatsapp.replace(/\D/g, '')}`;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = 'Pedir por WhatsApp';
            contacts.append(link);
        }
        if (draft.website) {
            const link = document.createElement('a');
            link.href = draft.website;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = 'Visitar sitio';
            contacts.append(link);
        }
        if (contacts.childElementCount) header.append(contacts);
        previewRoot.append(header);

        const products = draft.items.filter((item) => item.available);
        const categories = [...new Set(products.map((item) => item.category))];
        const nav = document.createElement('nav');
        nav.className = 'mp-category-nav';
        nav.setAttribute('aria-label', 'Categorías del menú');
        nav.append(categoryButton('all', 'Todo', true));
        categories.forEach((category) => nav.append(categoryButton(category, category, false)));
        previewRoot.append(nav);

        const search = document.createElement('input');
        search.className = 'mp-menu-search';
        search.type = 'search';
        search.placeholder = 'Buscar en el menú…';
        search.setAttribute('aria-label', 'Buscar productos');
        previewRoot.append(search);

        const sections = [];
        categories.forEach((category) => {
            const section = document.createElement('section');
            section.className = 'mp-category-section';
            section.dataset.category = category;
            section.append(textElement('h3', '', category));
            products.filter((item) => item.category === category).forEach((item) => {
                const dish = document.createElement('article');
                dish.className = 'mp-dish';
                dish.dataset.search = `${item.name} ${item.description} ${category}`.toLocaleLowerCase();
                const copy = document.createElement('div');
                copy.className = 'mp-dish-copy';
                const dishTitle = textElement('div', 'mp-dish-title', item.name);
                if (item.featured) {
                    const tag = textElement('small', '', 'Favorito');
                    dishTitle.append(tag);
                }
                copy.append(dishTitle);
                if (item.description) copy.append(textElement('p', 'mp-dish-description', item.description));
                const price = textElement('strong', 'mp-dish-price', parsePrice(item.price, 0) === 0 ? 'Gratis' : money(parsePrice(item.price, 0), draft.currency));
                dish.append(copy, price);
                section.append(dish);
            });
            sections.push(section);
            previewRoot.append(section);
        });
        if (!products.length) previewRoot.append(textElement('p', 'mp-menu-empty', 'No hay productos disponibles en este momento.'));
        previewRoot.append(textElement('footer', 'mp-menu-footer', `${draft.restaurant} · Menú digital`));
        nav.addEventListener('click', (event) => {
            const button = event.target.closest('button[data-category]');
            if (!button) return;
            activeCategory = button.dataset.category;
            nav.querySelectorAll('button').forEach((entry) => entry.classList.toggle('is-active', entry === button));
            updateMenuFilter(sections, activeCategory, search.value);
        });
        search.addEventListener('input', () => updateMenuFilter(sections, activeCategory, search.value));
        activeCategory = 'all';
    }

    function categoryButton(category, label, active) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.category = category;
        button.classList.toggle('is-active', active);
        button.textContent = label;
        return button;
    }

    function updateMenuFilter(sections, category, searchTerm) {
        const term = searchTerm.trim().toLocaleLowerCase();
        sections.forEach((section) => {
            const categoryMatches = category === 'all' || section.dataset.category === category;
            let visible = 0;
            section.querySelectorAll('.mp-dish').forEach((dish) => {
                const show = categoryMatches && dish.dataset.search.includes(term);
                dish.hidden = !show;
                if (show) visible += 1;
            });
            section.hidden = visible === 0;
        });
    }

    function textElement(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        node.textContent = text;
        return node;
    }

    function saveDraft() {
        try {
            const draft = collectDraft();
            localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
            saveStatus.textContent = `Guardado · ${new Intl.DateTimeFormat('es', { hour: '2-digit', minute: '2-digit' }).format(new Date())}`;
            showToast('Borrador guardado en este dispositivo.');
            return draft;
        } catch (error) {
            showToast(error.message || 'No se pudo guardar el borrador.', true);
            return null;
        }
    }

    function buildExportHtml(draft) {
        validateDraft(draft);
        const theme = THEMES[draft.theme];
        const products = draft.items.filter((item) => item.available);
        const categories = [...new Set(products.map((item) => item.category))];
        const contactParts = [draft.address, draft.hours, draft.phone].filter(Boolean).map((value) => `<span>${escapeHtml(value)}</span>`);
        if (draft.whatsapp) contactParts.push(`<a href="https://wa.me/${draft.whatsapp.replace(/\D/g, '')}">Pedir por WhatsApp</a>`);
        if (draft.website) contactParts.push(`<a href="${escapeHtml(draft.website)}" target="_blank" rel="noopener noreferrer">Visitar sitio</a>`);
        const menuSections = categories.map((category) => {
            const dishes = products.filter((item) => item.category === category).map((item) => {
                const price = parsePrice(item.price, 0) === 0 ? 'Gratis' : money(parsePrice(item.price, 0), draft.currency);
                return `<article class="dish" data-search="${escapeHtml(`${item.name} ${item.description} ${category}`.toLocaleLowerCase())}"><div><h3>${escapeHtml(item.name)}${item.featured ? ' <small>Favorito</small>' : ''}</h3>${item.description ? `<p>${escapeHtml(item.description)}</p>` : ''}</div><strong>${escapeHtml(price)}</strong></article>`;
            }).join('');
            return `<section class="category"><h2>${escapeHtml(category)}</h2>${dishes}</section>`;
        }).join('');
        const colors = `--page:${theme.page};--card:${theme.card};--ink:${theme.ink};--muted:${theme.muted};--accent:${theme.accent}`;
        return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${theme.page}"><title>${escapeHtml(draft.restaurant)} · Menú</title>
<style>
:root{color-scheme:${draft.theme === 'noche' ? 'dark' : 'light'};${colors}}*{box-sizing:border-box}body{margin:0;padding:24px;color:var(--ink);background:var(--page);font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}main{width:min(760px,100%);margin:0 auto;padding:clamp(18px,5vw,48px);border-radius:18px;background:var(--card);box-shadow:0 12px 42px #0001}header{text-align:center;border-bottom:1px solid color-mix(in srgb,var(--ink),transparent 82%);padding-bottom:22px}header h1{margin:0;font:700 clamp(28px,6vw,46px)/1.1 Georgia,serif}header .tagline{margin:10px 0 0;color:var(--accent);font-weight:750;letter-spacing:.1em;text-transform:uppercase;font-size:12px}header .description{max-width:560px;margin:12px auto;color:var(--muted)}.contact{display:flex;justify-content:center;flex-wrap:wrap;gap:8px 14px;margin-top:12px;color:var(--muted);font-size:13px}.contact a{color:var(--accent);font-weight:700;text-decoration:none}input[type=search]{display:block;width:min(420px,100%);margin:20px auto;padding:12px 16px;border:1px solid color-mix(in srgb,var(--ink),transparent 80%);border-radius:99px;background:var(--page);color:var(--ink);font:inherit}.category{margin-top:24px}.category h2{padding-bottom:8px;border-bottom:1px solid color-mix(in srgb,var(--accent),transparent 70%);color:var(--accent);font:700 22px Georgia,serif}.dish{display:flex;justify-content:space-between;gap:18px;padding:13px 8px;border-bottom:1px dashed color-mix(in srgb,var(--ink),transparent 84%)}.dish[hidden],.category[hidden]{display:none}.dish h3{margin:0;font-size:15px}.dish h3 small{margin-left:5px;padding:3px 6px;border-radius:20px;background:var(--accent);color:var(--card);font:700 9px system-ui;text-transform:uppercase}.dish p{margin:5px 0 0;color:var(--muted);font-size:13px}.dish strong{color:var(--accent);white-space:nowrap}footer{margin-top:30px;padding-top:14px;border-top:1px solid color-mix(in srgb,var(--ink),transparent 82%);color:var(--muted);text-align:center;font-size:11px}@media print{body{padding:0;background:#fff}main{width:auto;padding:0;box-shadow:none}}
</style></head>
<body><main><header><h1>${escapeHtml(draft.restaurant)}</h1>${draft.tagline ? `<p class="tagline">${escapeHtml(draft.tagline)}</p>` : ''}${draft.description ? `<p class="description">${escapeHtml(draft.description)}</p>` : ''}<div class="contact">${contactParts.join('')}</div></header>
<input id="menuSearch" type="search" aria-label="Buscar productos" placeholder="Buscar en el menú…">${menuSections || '<p>No hay productos disponibles por ahora.</p>'}
<footer>${escapeHtml(draft.restaurant)} · Menú digital</footer></main>
<script>const search=document.getElementById('menuSearch');search.addEventListener('input',()=>{const q=search.value.trim().toLocaleLowerCase();document.querySelectorAll('.category').forEach(section=>{let count=0;section.querySelectorAll('.dish').forEach(dish=>{dish.hidden=!dish.dataset.search.includes(q);if(!dish.hidden)count++;});section.hidden=count===0;});});</script></body></html>`;
    }

    function downloadHtml() {
        const draft = validateDraft(collectDraft());
        const html = buildExportHtml(draft);
        const slug = draft.restaurant.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'menu';
        const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `${slug}-menu.html`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Menú HTML descargado. Súbelo a un alojamiento para obtener un enlace público.');
    }

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        try {
            renderPreview(collectDraft());
            saveStatus.textContent = 'Vista previa actualizada';
            showToast('Vista previa actualizada.');
        } catch (error) {
            showToast(error.message || 'No se pudo actualizar la vista previa.', true);
        }
    });
    document.getElementById('mpAddItem').addEventListener('click', () => {
        const row = createItemRow();
        row.querySelector('[data-field="category"]').focus();
    });
    document.getElementById('mpSave').addEventListener('click', saveDraft);
    document.getElementById('mpDownload').addEventListener('click', () => {
        try { downloadHtml(); } catch (error) { showToast(error.message || 'No se pudo generar el menú.', true); }
    });
    document.getElementById('mpPrint').addEventListener('click', () => {
        if (previewRoot.querySelector('.mp-preview-placeholder')) {
            showToast('Actualiza la vista previa antes de imprimir.', true);
            return;
        }
        window.print();
    });
    document.getElementById('mpClear').addEventListener('click', () => {
        if (!window.confirm('¿Borrar el borrador local de MenuPro?')) return;
        try {
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem(LEGACY_KEY);
            form.reset();
            form.elements.currency.value = 'PEN';
            form.elements.theme.value = 'costa';
            itemsRoot.replaceChildren();
            createItemRow();
            renderPreviewPlaceholder();
            saveStatus.textContent = 'Borrador local';
            showToast('Borrador local eliminado.');
        } catch (error) {
            showToast(`No se pudo borrar el borrador: ${error.message}`, true);
        }
    });
    itemsRoot.addEventListener('click', (event) => {
        const remove = event.target.closest('[data-action="remove"]');
        if (!remove) return;
        const rows = itemsRoot.querySelectorAll('.mp-item-row');
        if (rows.length === 1) {
            rows[0].querySelectorAll('input:not([type="checkbox"])').forEach((input) => { input.value = ''; });
            rows[0].querySelectorAll('input[type="checkbox"]').forEach((input) => { input.checked = input.dataset.field === 'available'; });
        } else {
            remove.closest('.mp-item-row').remove();
        }
    });
    form.elements.theme.addEventListener('change', () => { previewRoot.dataset.theme = form.elements.theme.value; });

    const existingDraft = readDraft();
    setForm(existingDraft);
    if (existingDraft) saveStatus.textContent = 'Borrador recuperado';
}());
