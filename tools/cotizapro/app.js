(function () {
    'use strict';

    const Core = window.CotizaProCore;
    const KEYS = {
        quotes: 'sbm_cotizapro_quotes_v1',
        company: 'sbm_cotizapro_company_v1',
        catalog: 'sbm_cotizapro_catalog_v1',
        clients: 'sbm_cotizapro_clients_v1',
    };
    const STATUSES = {
        draft: 'Borrador',
        sent: 'Enviada',
        accepted: 'Aceptada',
        rejected: 'Rechazada',
        cancelled: 'Cancelada',
    };
    const CURRENCIES = new Set(['PEN', 'USD', 'EUR', 'CLP', 'COP', 'MXN']);
    const form = document.getElementById('cpQuoteForm');
    const itemList = document.getElementById('cpItems');
    const chargesList = document.getElementById('cpCharges');
    const toastRegion = document.getElementById('cpToastRegion');
    let toastTimer = null;
    const views = {
        dashboard: document.getElementById('cpViewDashboard'),
        editor: document.getElementById('cpViewEditor'),
        history: document.getElementById('cpViewHistory'),
        catalog: document.getElementById('cpViewCatalog'),
        company: document.getElementById('cpViewCompany'),
        preview: document.getElementById('cpViewPreview'),
    };
    const state = {
        quotes: readStore(KEYS.quotes, [], validQuotes),
        company: readStore(KEYS.company, {}, validCompany),
        catalog: readStore(KEYS.catalog, [], validCatalog),
        clients: readStore(KEYS.clients, [], validClients),
        editingId: null,
        draftNumber: null,
        previewQuote: null,
        previousView: 'dashboard',
        activeView: 'dashboard',
    };

    function validQuotes(value) {
        return value.every((quote) => quote && typeof quote === 'object' &&
            typeof quote.id === 'string' && typeof quote.number === 'string' &&
            typeof quote.clientName === 'string' && CURRENCIES.has(quote.currency) &&
            /^\d+$/.test(String(quote.totalCents)) && STATUSES[quote.status] &&
            quote.form && typeof quote.form === 'object' && !Array.isArray(quote.form) &&
            typeof quote.form.clientName === 'string' && CURRENCIES.has(quote.form.currency) &&
            Array.isArray(quote.items) &&
            quote.items.every((item) => item && typeof item === 'object' &&
                typeof item.description === 'string' && typeof item.quantity === 'string' &&
                typeof item.unitPrice === 'string' && typeof item.unit === 'string' &&
                typeof item.discount === 'string' && typeof item.taxable === 'boolean') &&
            Array.isArray(quote.charges) && quote.charges.every((charge) => charge && typeof charge === 'object' &&
                typeof charge.description === 'string' && typeof charge.amount === 'string' &&
                typeof charge.taxable === 'boolean'));
    }

    function validCompany(value) {
        return Object.values(value).every((entry) => typeof entry === 'string') &&
            (!value.currency || CURRENCIES.has(value.currency));
    }

    function validCatalog(value) {
        return value.every((product) => product && typeof product.id === 'string' &&
            typeof product.name === 'string' && typeof product.unit === 'string' &&
            /^\d+$/.test(String(product.price)));
    }

    function validClients(value) {
        return value.every((client) => client && typeof client === 'object' && typeof client.name === 'string' &&
            ['taxId', 'contact', 'email', 'phone', 'address'].every((key) => client[key] === undefined || typeof client[key] === 'string'));
    }

    function readStore(key, fallback, validator) {
        try {
            const raw = localStorage.getItem(key);
            if (raw === null) return fallback;
            const parsed = JSON.parse(raw);
            const validShape = Array.isArray(fallback)
                ? Array.isArray(parsed) && validator(parsed)
                : parsed && typeof parsed === 'object' && !Array.isArray(parsed) && validator(parsed);
            const valid = validShape;
            if (!valid) throw new Error('El formato guardado no es válido.');
            return parsed;
        } catch (error) {
            if (error instanceof SyntaxError || error instanceof TypeError || error instanceof Error) {
                showToast(`No se pudo leer el almacenamiento local (${key}). Los datos guardados no se modificaron.`);
            }
            return fallback;
        }
    }

    function writeStore(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            showToast(`No se pudieron guardar los datos (${key}). Comprueba el espacio disponible y los permisos del navegador.`);
            return false;
        }
    }

    function showToast(message) {
        if (!toastRegion) return;
        window.clearTimeout(toastTimer);
        toastRegion.textContent = '';
        const notice = document.createElement('div');
        notice.className = 'cp-toast';
        notice.textContent = message;
        toastRegion.append(notice);
        toastTimer = window.setTimeout(() => notice.remove(), 5000);
    }

    function element(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function fieldInput(field, value, options = {}) {
        const input = document.createElement('input');
        input.type = options.type || 'text';
        input.dataset.field = field;
        input.value = value ?? '';
        if (options.placeholder) input.placeholder = options.placeholder;
        if (options.required) input.required = true;
        if (options.min !== undefined) input.min = String(options.min);
        if (options.max !== undefined) input.max = String(options.max);
        if (options.step) input.step = options.step;
        if (options.maxLength) input.maxLength = options.maxLength;
        return input;
    }

    function localDate(date = new Date()) {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }

    function dateLabel(dateText) {
        if (!dateText) return '—';
        const [year, month, day] = dateText.split('-').map(Number);
        if (!year || !month || !day) return '—';
        return new Intl.DateTimeFormat('es', { dateStyle: 'medium' }).format(new Date(year, month - 1, day, 12));
    }

    function currency(value) {
        return form.elements.currency.value || value || 'PEN';
    }

    function money(cents, code) {
        return Core.formatMoney(cents, code || currency());
    }

    function makeId() {
        return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `cp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }

    function setView(name) {
        if (!views[name]) return;
        state.activeView = name;
        Object.entries(views).forEach(([key, view]) => { view.hidden = key !== name; });
        document.querySelectorAll('[data-view]').forEach((button) => {
            if (button.classList.contains('cp-nav-item')) {
                button.classList.toggle('is-active', button.dataset.view === name);
                button.setAttribute('aria-current', button.dataset.view === name ? 'page' : 'false');
            }
        });
        if (name === 'dashboard' || name === 'history') renderQuotes();
        if (name === 'catalog') renderCatalog();
        if (name === 'company') fillForm(document.getElementById('cpCompanyForm'), state.company);
        if (name === 'editor') updateSummary(false);
    }

    function fillForm(targetForm, values) {
        Object.entries(values || {}).forEach(([name, value]) => {
            const control = targetForm.elements.namedItem(name);
            if (!control) return;
            if (control.type === 'checkbox') control.checked = value === true;
            else control.value = value ?? '';
        });
    }

    function newQuote() {
        state.editingId = null;
        state.draftNumber = null;
        form.reset();
        fillForm(form, {
            currency: state.company.currency || 'PEN',
            taxRate: state.company.taxRate ?? '0',
            issueDate: localDate(),
            validityDays: '15',
            advancePercent: '0',
        });
        itemList.replaceChildren();
        chargesList.replaceChildren();
        addItem();
        renderChargeTaxLabel();
        document.getElementById('cpEditorTitle').textContent = 'Nueva cotización';
        setView('editor');
        form.elements.clientName.focus();
    }

    function addItem(values = {}) {
        const row = document.createElement('tr');
        const descriptionCell = element('td');
        const descriptionBox = element('div', 'cp-item-concept');
        const description = fieldInput('description', values.description, { placeholder: 'Producto o servicio', required: true, maxLength: 160 });
        description.className = 'cp-item-description';
        description.setAttribute('list', 'cpProductSuggestions');
        const detail = fieldInput('detail', values.detail, { placeholder: 'Detalle opcional', maxLength: 240 });
        detail.className = 'cp-item-detail';
        const taxableLabel = element('label', 'cp-item-taxable');
        const taxable = fieldInput('taxable', '', { type: 'checkbox' });
        taxable.checked = values.taxable !== false;
        taxableLabel.append(taxable, document.createTextNode(' Afecto a impuesto'));
        descriptionBox.append(description, detail, taxableLabel);
        descriptionCell.append(descriptionBox);

        const unitCell = element('td');
        const unit = fieldInput('unit', values.unit || 'unidad', { maxLength: 30 });
        unit.className = 'cp-item-unit';
        unitCell.append(unit);

        const quantityCell = element('td');
        quantityCell.append(fieldInput('quantity', values.quantity ?? '1', { type: 'number', min: '0.001', step: '0.001', required: true }));

        const priceCell = element('td');
        priceCell.append(fieldInput('unitPrice', values.unitPrice ?? '', { type: 'number', min: '0', step: '0.01', required: true }));

        const discountCell = element('td');
        discountCell.append(fieldInput('discount', values.discount ?? '0', { type: 'number', min: '0', max: '100', step: '0.01' }));

        const amountCell = element('td');
        amountCell.className = 'cp-item-money';
        amountCell.dataset.amount = '';
        amountCell.textContent = '—';

        const actionCell = element('td');
        const remove = element('button', 'cp-icon-button is-danger');
        remove.type = 'button';
        remove.dataset.action = 'remove-item';
        remove.setAttribute('aria-label', 'Eliminar ítem');
        remove.title = 'Eliminar ítem';
        remove.append(element('i', 'fa-solid fa-trash', ''));
        actionCell.append(remove);
        row.append(descriptionCell, unitCell, quantityCell, priceCell, discountCell, amountCell, actionCell);
        itemList.append(row);
        return row;
    }

    function addCharge(values = {}) {
        const row = element('div', 'cp-charge-row');
        row.append(fieldInput('chargeDescription', values.description || '', { placeholder: 'Descripción del cargo', maxLength: 120 }));
        const amount = fieldInput('chargeAmount', values.amount ?? '', { type: 'number', min: '0', step: '0.01', placeholder: '0.00' });
        row.append(amount);
        const taxableLabel = element('label', 'cp-charge-tax');
        const taxable = fieldInput('chargeTaxable', '', { type: 'checkbox' });
        taxable.checked = values.taxable === true;
        taxableLabel.append(taxable, document.createTextNode(' Afecto a impuesto'));
        row.append(taxableLabel);
        const remove = element('button', 'cp-icon-button is-danger');
        remove.type = 'button';
        remove.dataset.action = 'remove-charge';
        remove.setAttribute('aria-label', 'Eliminar cargo');
        remove.title = 'Eliminar cargo';
        remove.append(element('i', 'fa-solid fa-trash', ''));
        row.append(remove);
        chargesList.append(row);
        return row;
    }

    function renderChargeTaxLabel() {
        document.getElementById('cpTaxSummary').textContent =
            'Los importes de los cargos se consideran antes de impuesto. Marca cada cargo si corresponde aplicar la tasa configurada.';
    }

    function collectQuoteInput() {
        const data = new FormData(form);
        const items = [...itemList.rows].map((row) => {
            const get = (name) => row.querySelector(`[data-field="${name}"]`);
            return {
                description: get('description').value,
                detail: get('detail').value,
                unit: get('unit').value,
                quantity: get('quantity').value,
                unitPrice: get('unitPrice').value,
                discount: get('discount').value || '0',
                taxable: get('taxable').checked,
            };
        });
        const charges = [...chargesList.children].map((row) => ({
            description: row.querySelector('[data-field="chargeDescription"]').value,
            amount: row.querySelector('[data-field="chargeAmount"]').value || '0',
            taxable: row.querySelector('[data-field="chargeTaxable"]').checked,
        }));
        const values = {};
        for (const [key, value] of data.entries()) values[key] = String(value).trim();
        values.pricesIncludeTax = form.elements.pricesIncludeTax.checked;
        values.saveClient = form.elements.saveClient.checked;
        return {
            form: values,
            items,
            charges,
            taxEnabled: true,
            taxRate: values.taxRate || '0',
            globalDiscount: values.globalDiscount || '0',
            pricesIncludeTax: values.pricesIncludeTax,
        };
    }

    function validateAndCalculate(showError) {
        const errorBox = document.getElementById('cpQuoteErrors');
        if (!form.checkValidity()) {
            if (showError) form.reportValidity();
            return null;
        }
        try {
            const input = collectQuoteInput();
            if (!input.items.length) throw new Error('Añade al menos un producto o servicio.');
            const calculation = Core.calculateQuote(input);
            Core.addDays(input.form.issueDate, input.form.validityDays || 15);
            Core.toBasisPoints(input.form.advancePercent || '0', 'Adelanto');
            errorBox.hidden = true;
            errorBox.textContent = '';
            return { input, calculation };
        } catch (error) {
            if (showError) {
                errorBox.textContent = error.message || 'No se pudo calcular la cotización.';
                errorBox.hidden = false;
            }
            return null;
        }
    }

    function totalRow(label, cents, code, options = {}) {
        const row = element('div', `cp-total-row${options.grand ? ' is-grand' : ''}${options.subtle ? ' is-subtle' : ''}`);
        row.append(element('span', '', label), element('strong', '', money(cents, code)));
        return row;
    }

    function updateSummary(showErrors) {
        const result = validateAndCalculate(showErrors);
        const totals = document.getElementById('cpTotals');
        totals.replaceChildren();
        document.getElementById('cpCurrencyBadge').textContent = form.elements.currency.value || 'PEN';
        if (!result) {
            document.querySelectorAll('[data-amount]').forEach((node) => { node.textContent = '—'; });
            return;
        }
        const { calculation } = result;
        const code = result.input.form.currency;
        calculation.lines.forEach((line, index) => {
            const amount = itemList.rows[index]?.querySelector('[data-amount]');
            if (amount) amount.textContent = money(line.displayTotalCents ?? line.enteredAfterDiscountCents, code);
        });
        totals.append(totalRow('Subtotal antes de descuentos', calculation.subtotalBeforeDiscountCents, code));
        if (calculation.lineDiscountCents > 0n) totals.append(totalRow('Descuentos por ítem', -calculation.lineDiscountCents, code));
        if (calculation.generalDiscountCents > 0n) totals.append(totalRow('Descuento general', -calculation.generalDiscountCents, code));
        totals.append(totalRow('Base sujeta a impuesto', calculation.taxableBaseCents, code, { subtle: true }));
        if (calculation.nonTaxableBaseCents > 0n) totals.append(totalRow('Base no afecta', calculation.nonTaxableBaseCents, code, { subtle: true }));
        if (calculation.chargesCents > 0n) totals.append(totalRow('Cargos adicionales', calculation.chargesCents, code));
        if (calculation.totalTaxCents > 0n) totals.append(totalRow('Impuestos', calculation.totalTaxCents, code));
        totals.append(totalRow('Total', calculation.totalCents, code, { grand: true }));
    }

    function statusLabel(status) {
        return STATUSES[status] || STATUSES.draft;
    }

    function renderQuotes() {
        const sorted = [...state.quotes].sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
        const recent = document.getElementById('cpRecentQuotes');
        const history = document.getElementById('cpHistoryList');
        const query = (document.getElementById('cpHistorySearch')?.value || '').trim().toLocaleLowerCase();
        const status = document.getElementById('cpStatusFilter')?.value || 'all';
        recent.replaceChildren();
        history.replaceChildren();
        document.getElementById('cpHistoryCount').textContent = String(state.quotes.length);
        document.getElementById('cpStatTotal').textContent = String(state.quotes.length);
        document.getElementById('cpStatClients').textContent = String(state.clients.length);

        const currencies = new Set(state.quotes.map((quote) => quote.currency || 'PEN'));
        const sameCurrencyTotal = state.quotes.reduce((sum, quote) => sum + BigInt(quote.totalCents || '0'), 0n);
        document.getElementById('cpStatValue').textContent = currencies.size > 1
            ? 'Varias monedas'
            : money(sameCurrencyTotal, currencies.values().next().value || state.company.currency || 'PEN');

        if (!sorted.length) {
            recent.append(emptyState('Aún no tienes cotizaciones guardadas.', 'fa-regular fa-file-lines'));
            history.append(emptyState('No hay cotizaciones en el historial.', 'fa-regular fa-folder-open'));
            return;
        }
        sorted.slice(0, 5).forEach((quote) => recent.append(quoteRow(quote, false)));
        const filtered = sorted.filter((quote) => {
            const matchesQuery = `${quote.number} ${quote.clientName}`.toLocaleLowerCase().includes(query);
            return matchesQuery && (status === 'all' || quote.status === status);
        });
        if (!filtered.length) {
            history.append(emptyState('No se encontraron cotizaciones con esos filtros.', 'fa-solid fa-magnifying-glass'));
        } else {
            filtered.forEach((quote) => history.append(quoteRow(quote, true)));
        }
    }

    function emptyState(message, icon) {
        const empty = element('div', 'cp-empty-state');
        empty.append(element('i', icon, ''), document.createTextNode(message));
        return empty;
    }

    function quoteRow(quote, showStatusSelect) {
        const row = element('div', 'cp-quote-row');
        const main = element('div', 'cp-quote-main');
        main.append(element('strong', '', quote.number), element('span', '', dateLabel(quote.issueDate)));
        const client = element('div', 'cp-quote-client');
        client.append(element('strong', '', quote.clientName), element('span', '', quote.currency || 'PEN'));
        const status = showStatusSelect ? document.createElement('select') : element('span', 'cp-status-badge');
        if (showStatusSelect) {
            status.className = 'cp-status-select';
            status.dataset.action = 'status';
            status.dataset.id = quote.id;
            status.setAttribute('aria-label', `Estado de ${quote.number}`);
            Object.entries(STATUSES).forEach(([value, label]) => {
                const option = element('option', '', label);
                option.value = value;
                option.selected = quote.status === value;
                status.append(option);
            });
        } else {
            status.dataset.status = quote.status;
            status.textContent = statusLabel(quote.status);
        }
        const amount = element('strong', 'cp-quote-amount', money(BigInt(quote.totalCents || '0'), quote.currency || 'PEN'));
        const actions = element('div', 'cp-row-actions');
        const buttons = showStatusSelect
            ? [['preview', 'fa-regular fa-eye', 'Ver cotización'], ['edit', 'fa-regular fa-pen-to-square', 'Editar cotización'], ['duplicate', 'fa-regular fa-copy', 'Duplicar cotización'], ['delete', 'fa-regular fa-trash-can', 'Eliminar cotización']]
            : [['preview', 'fa-regular fa-eye', 'Ver cotización']];
        buttons.forEach(([action, icon, label]) => {
            const button = element('button', `cp-icon-button${action === 'delete' ? ' is-danger' : ''}`);
            button.type = 'button';
            button.dataset.action = action;
            button.dataset.id = quote.id;
            button.setAttribute('aria-label', `${label}: ${quote.number}`);
            button.title = label;
            button.append(element('i', icon, ''));
            actions.append(button);
        });
        row.append(main, client, status, amount, actions);
        return row;
    }

    function saveCurrentQuote() {
        const result = validateAndCalculate(true);
        if (!result) return null;
        const { input, calculation } = result;
        const editing = state.quotes.find((quote) => quote.id === state.editingId);
        const issueDate = input.form.issueDate;
        const number = quoteNumberFor(issueDate, editing?.number);
        if (!number) return null;
        const quote = {
            id: editing?.id || makeId(),
            number,
            status: editing?.status || 'draft',
            createdAt: editing?.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            issueDate,
            expiresOn: Core.addDays(issueDate, input.form.validityDays || 15),
            clientName: input.form.clientName,
            currency: input.form.currency,
            totalCents: calculation.totalCents.toString(),
            form: input.form,
            items: input.items,
            charges: input.charges,
            company: { ...state.company },
        };
        const quotes = editing
            ? state.quotes.map((saved) => saved.id === editing.id ? quote : saved)
            : [quote, ...state.quotes];
        if (!writeStore(KEYS.quotes, quotes)) return null;
        state.quotes = quotes;
        state.editingId = quote.id;
        state.draftNumber = quote.number;
        if (input.form.saveClient) saveClient(input.form);
        renderQuotes();
        showToast(`Cotización ${quote.number} guardada en este dispositivo.`);
        return quote;
    }

    function reserveQuoteNumber(issueDate) {
        const year = issueDate.slice(0, 4);
        const prefix = `COT-${year}-`;
        const largest = state.quotes.reduce((max, quote) => {
            if (!String(quote.number).startsWith(prefix)) return max;
            const sequence = Number(String(quote.number).slice(prefix.length));
            return Number.isInteger(sequence) ? Math.max(max, sequence) : max;
        }, 0);
        const storageKey = `sbm_cotizapro_sequence_${year}_v1`;
        try {
            const stored = localStorage.getItem(storageKey);
            const lastReserved = stored === null ? 0 : JSON.parse(stored);
            if (!Number.isSafeInteger(lastReserved) || lastReserved < 0) {
                throw new Error('El contador de cotizaciones guardado no es válido.');
            }
            const next = Math.max(largest, lastReserved) + 1;
            localStorage.setItem(storageKey, JSON.stringify(next));
            state.draftNumber = `${prefix}${String(next).padStart(4, '0')}`;
            return state.draftNumber;
        } catch (error) {
            showToast(`No se pudo reservar el número de cotización. Comprueba el almacenamiento local (${error.message || 'error del navegador'}).`);
            return null;
        }
    }

    function quoteNumberFor(issueDate, existingNumber) {
        if (existingNumber) return existingNumber;
        const prefix = `COT-${issueDate.slice(0, 4)}-`;
        return state.draftNumber?.startsWith(prefix) ? state.draftNumber : reserveQuoteNumber(issueDate);
    }

    function saveClient(values) {
        const client = {
            name: values.clientName,
            taxId: values.clientTaxId || '',
            contact: values.clientContact || '',
            email: values.clientEmail || '',
            phone: values.clientPhone || '',
            address: values.clientAddress || '',
        };
        const clients = state.clients.filter((saved) =>
            !(saved.taxId && client.taxId && saved.taxId === client.taxId) &&
            !(saved.email && client.email && saved.email.toLowerCase() === client.email.toLowerCase()) &&
            saved.name.toLowerCase() !== client.name.toLowerCase());
        clients.unshift(client);
        if (writeStore(KEYS.clients, clients)) {
            state.clients = clients;
            renderClientSuggestions();
        }
        renderQuotes();
    }

    function renderClientSuggestions() {
        const suggestions = document.getElementById('cpClientSuggestions');
        suggestions.replaceChildren();
        state.clients.forEach((client) => {
            const option = element('option');
            option.value = client.name;
            suggestions.append(option);
        });
    }

    function openSavedQuote(quote, preview = false) {
        if (!quote) return;
        form.reset();
        fillForm(form, { ...quote.form, saveClient: false });
        itemList.replaceChildren();
        chargesList.replaceChildren();
        quote.items.forEach((item) => addItem(item));
        quote.charges.forEach((charge) => addCharge(charge));
        if (!quote.charges.length) addCharge();
        state.editingId = quote.id;
        state.draftNumber = quote.number || null;
        document.getElementById('cpEditorTitle').textContent = `Editar ${quote.number}`;
        if (preview) {
            state.previewQuote = quote;
            state.previousView = state.activeView;
            renderPreview(quote);
            setView('preview');
        } else {
            setView('editor');
            updateSummary(false);
        }
    }

    function makeSavedQuoteInput(quote) {
        return {
            form: quote.form,
            items: quote.items,
            charges: quote.charges,
            taxEnabled: true,
            taxRate: quote.form.taxRate || '0',
            globalDiscount: quote.form.globalDiscount || '0',
            pricesIncludeTax: quote.form.pricesIncludeTax === true,
        };
    }

    function renderPreview(quote) {
        const input = makeSavedQuoteInput(quote);
        const calculation = Core.calculateQuote(input);
        const sheet = document.getElementById('cpPrintSheet');
        sheet.replaceChildren();
        const company = quote.company || {};
        const head = element('div', 'cp-print-head');
        const companyBlock = element('div', 'cp-print-company');
        companyBlock.append(element('h2', '', company.businessName || company.legalName || 'Tu empresa'));
        const companyLines = [
            company.legalName && company.businessName ? company.legalName : '',
            company.taxId ? `Identificación: ${company.taxId}` : '',
            company.address || '',
            [company.email, company.phone].filter(Boolean).join(' · '),
            company.website || '',
        ].filter(Boolean);
        companyLines.forEach((line) => companyBlock.append(element('p', '', line)));
        const numberBlock = element('div', 'cp-print-number');
        numberBlock.append(element('h1', '', 'COTIZACIÓN'), element('p', '', quote.number));
        numberBlock.append(element('p', '', `Emisión: ${dateLabel(quote.issueDate)}`));
        numberBlock.append(element('p', '', `Válida hasta: ${dateLabel(quote.expiresOn)}`));
        head.append(companyBlock, numberBlock);
        sheet.append(head);

        const clientBlock = element('div', 'cp-print-client');
        addPrintDetail(clientBlock, 'Cliente', quote.form.clientName || quote.clientName);
        addPrintDetail(clientBlock, 'Identificación', quote.form.clientTaxId);
        addPrintDetail(clientBlock, 'Contacto', quote.form.clientContact);
        addPrintDetail(clientBlock, 'Correo / teléfono', [quote.form.clientEmail, quote.form.clientPhone].filter(Boolean).join(' · '));
        addPrintDetail(clientBlock, 'Dirección', quote.form.clientAddress);
        addPrintDetail(clientBlock, 'Estado', statusLabel(quote.status));
        sheet.append(clientBlock);

        const table = element('table', 'cp-print-table');
        const headRow = document.createElement('tr');
        ['Concepto', 'Cantidad', 'Unidad', 'Precio unitario', 'Importe'].forEach((label) => headRow.append(element('th', '', label)));
        const tableHead = document.createElement('thead');
        tableHead.append(headRow);
        const body = document.createElement('tbody');
        calculation.lines.forEach((line) => {
            const tr = document.createElement('tr');
            const concept = document.createElement('td');
            concept.append(element('strong', '', line.description));
            if (line.detail) concept.append(element('small', '', line.detail));
            tr.append(
                concept,
                element('td', '', formatQuantity(line.quantityMilli)),
                element('td', '', line.unit),
                element('td', '', money(line.unitPriceCents, quote.currency)),
                element('td', '', money(line.displayTotalCents ?? line.enteredAfterDiscountCents, quote.currency)),
            );
            body.append(tr);
        });
        calculation.charges.forEach((charge) => {
            const tr = document.createElement('tr');
            tr.append(element('td', '', charge.description), element('td', '', '1'), element('td', '', 'cargo'), element('td', '', money(charge.amountCents, quote.currency)), element('td', '', money(charge.amountCents, quote.currency)));
            body.append(tr);
        });
        table.append(tableHead, body);
        sheet.append(table);

        const totals = element('div', 'cp-print-totals');
        totals.append(printTotal('Subtotal', calculation.subtotalBeforeDiscountCents, quote.currency));
        if (calculation.lineDiscountCents > 0n) totals.append(printTotal('Descuentos por ítem', -calculation.lineDiscountCents, quote.currency));
        if (calculation.generalDiscountCents > 0n) totals.append(printTotal('Descuento general', -calculation.generalDiscountCents, quote.currency));
        totals.append(printTotal('Base sujeta a impuesto', calculation.taxableBaseCents, quote.currency));
        if (calculation.nonTaxableBaseCents > 0n) totals.append(printTotal('Base no afecta', calculation.nonTaxableBaseCents, quote.currency));
        if (calculation.chargesCents > 0n) totals.append(printTotal('Cargos adicionales', calculation.chargesCents, quote.currency));
        if (calculation.totalTaxCents > 0n) totals.append(printTotal('Impuestos', calculation.totalTaxCents, quote.currency));
        totals.append(printTotal('TOTAL', calculation.totalCents, quote.currency, true));
        sheet.append(totals);

        const conditions = [
            ['Entrega estimada', quote.form.deliveryTime],
            ['Forma de pago', quote.form.paymentMethod],
            ['Adelanto', quote.form.advancePercent && Number(quote.form.advancePercent) > 0 ? `${quote.form.advancePercent}%` : ''],
            ['Garantía', quote.form.warranty],
        ].filter(([, value]) => value);
        if (conditions.length || quote.form.terms || quote.form.exclusions || company.bankDetails || company.notes) {
            const section = element('div', 'cp-print-conditions');
            section.append(element('h3', '', 'Condiciones comerciales'));
            conditions.forEach(([label, value]) => addPrintDetail(section, label, value));
            addPrintDetail(section, 'Condiciones y observaciones', quote.form.terms);
            addPrintDetail(section, 'Exclusiones', quote.form.exclusions);
            addPrintDetail(section, 'Datos de pago', company.bankDetails);
            addPrintDetail(section, 'Información adicional', company.notes);
            sheet.append(section);
        }
        sheet.append(element('p', 'cp-print-footer', 'Esta cotización es una propuesta comercial; su emisión no implica aceptación del cliente.'));
    }

    function addPrintDetail(parent, label, value) {
        if (!value) return;
        const entry = element('div', 'cp-print-detail');
        entry.append(element('span', 'cp-print-label', label), element('strong', '', value));
        parent.append(entry);
    }

    function printTotal(label, cents, code, grand = false) {
        const row = element('div', `cp-print-total${grand ? ' is-grand' : ''}`);
        row.append(element('span', '', label), element('strong', '', money(cents, code)));
        return row;
    }

    function formatQuantity(milli) {
        return new Intl.NumberFormat('es', { maximumFractionDigits: 3 }).format(Number(milli) / 1000);
    }

    function shareQuote(quote) {
        if (!quote) return;
        const text = `Hola, comparto la cotización ${quote.number} para ${quote.clientName}. Total: ${money(BigInt(quote.totalCents || '0'), quote.currency)}. Válida hasta ${dateLabel(quote.expiresOn)}.`;
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    }

    function renderCatalog() {
        const list = document.getElementById('cpCatalogList');
        const suggestions = document.getElementById('cpProductSuggestions');
        list.replaceChildren();
        suggestions.replaceChildren();
        state.catalog.forEach((product) => {
            const option = element('option');
            option.value = product.name;
            suggestions.append(option);
            const row = element('div', 'cp-catalog-item');
            row.append(element('strong', '', product.name), element('span', '', product.unit), element('span', '', money(BigInt(product.price), state.company.currency || 'PEN')));
            const remove = element('button', 'cp-icon-button is-danger');
            remove.type = 'button';
            remove.dataset.action = 'delete-product';
            remove.dataset.id = product.id;
            remove.setAttribute('aria-label', `Eliminar ${product.name}`);
            remove.title = 'Eliminar producto';
            remove.append(element('i', 'fa-regular fa-trash-can', ''));
            row.append(remove);
            list.append(row);
        });
        if (!state.catalog.length) list.append(emptyState('Aún no hay productos ni servicios guardados.', 'fa-solid fa-box-open'));
    }

    function handleCatalogSubmit(event) {
        event.preventDefault();
        const catalogForm = event.currentTarget;
        if (!catalogForm.reportValidity()) return;
        try {
            const values = new FormData(catalogForm);
            const product = {
                id: makeId(),
                name: String(values.get('name')).trim(),
                unit: String(values.get('unit') || 'unidad').trim() || 'unidad',
                price: Core.toCents(values.get('price'), 'Precio').toString(),
            };
            const catalog = [product, ...state.catalog];
            if (!writeStore(KEYS.catalog, catalog)) return;
            state.catalog = catalog;
            catalogForm.reset();
            catalogForm.elements.unit.value = 'servicio';
            renderCatalog();
            showToast('Producto añadido al catálogo local.');
        } catch (error) {
            showToast(error.message || 'No se pudo guardar el producto.');
        }
    }

    function handleCompanySubmit(event) {
        event.preventDefault();
        const companyForm = event.currentTarget;
        if (!companyForm.reportValidity()) return;
        const values = Object.fromEntries(new FormData(companyForm).entries());
        Object.keys(values).forEach((key) => { values[key] = String(values[key]).trim(); });
        if (!writeStore(KEYS.company, values)) return;
        state.company = values;
        showToast('Datos de empresa guardados en este dispositivo.');
    }

    function updateQuoteStatus(id, status) {
        if (!STATUSES[status]) return;
        const quotes = state.quotes.map((quote) => quote.id === id
            ? { ...quote, status, updatedAt: new Date().toISOString() }
            : quote);
        if (!writeStore(KEYS.quotes, quotes)) return;
        state.quotes = quotes;
        renderQuotes();
        showToast(`Estado actualizado a “${statusLabel(status)}”.`);
    }

    function handleAction(action, id, event) {
        const quote = state.quotes.find((saved) => saved.id === id);
        if (action === 'new-quote') {
            newQuote();
        } else if (action === 'back-from-preview') {
            setView(state.previousView);
        } else if (action === 'remove-item') {
            const row = event.target.closest('tr');
            if (itemList.rows.length > 1) row.remove();
            else row.querySelectorAll('input').forEach((input) => { if (input.type !== 'checkbox') input.value = ''; });
            updateSummary(false);
        } else if (action === 'remove-charge') {
            event.target.closest('.cp-charge-row').remove();
            updateSummary(false);
        } else if (action === 'edit') {
            openSavedQuote(quote);
        } else if (action === 'preview') {
            if (!quote) return;
            openSavedQuote(quote, true);
        } else if (action === 'duplicate') {
            if (!quote) return;
            const duplicate = { ...quote, id: null, number: null, status: 'draft', createdAt: null, updatedAt: null };
            openSavedQuote(duplicate);
            state.editingId = null;
            document.getElementById('cpEditorTitle').textContent = 'Nueva cotización';
            showToast(`Se creó un borrador basado en ${quote.number}.`);
        } else if (action === 'delete' && quote) {
            if (!window.confirm(`¿Eliminar la cotización ${quote.number}? Esta acción no se puede deshacer.`)) return;
            const quotes = state.quotes.filter((saved) => saved.id !== id);
            if (!writeStore(KEYS.quotes, quotes)) return;
            state.quotes = quotes;
            renderQuotes();
            showToast(`Cotización ${quote.number} eliminada.`);
        } else if (action === 'delete-product') {
            const catalog = state.catalog.filter((product) => product.id !== id);
            if (!writeStore(KEYS.catalog, catalog)) return;
            state.catalog = catalog;
            renderCatalog();
            showToast('Producto eliminado del catálogo.');
        }
    }

    document.addEventListener('click', (event) => {
        const target = event.target instanceof Element ? event.target.closest('[data-view], [data-action]') : null;
        if (!target) return;
        if (target.dataset.view) {
            setView(target.dataset.view);
            return;
        }
        handleAction(target.dataset.action, target.dataset.id, event);
    });

    document.addEventListener('change', (event) => {
        const target = event.target;
        if (!(target instanceof HTMLSelectElement)) return;
        if (target.dataset.action === 'status') updateQuoteStatus(target.dataset.id, target.value);
    });

    form.addEventListener('input', (event) => {
        const target = event.target;
        if (target instanceof HTMLInputElement && target.name === 'clientName') {
            const client = state.clients.find((saved) => saved.name.toLocaleLowerCase() === target.value.trim().toLocaleLowerCase());
            if (client) {
                form.elements.clientTaxId.value = client.taxId || '';
                form.elements.clientContact.value = client.contact || '';
                form.elements.clientEmail.value = client.email || '';
                form.elements.clientPhone.value = client.phone || '';
                form.elements.clientAddress.value = client.address || '';
            }
        }
        if (target instanceof HTMLInputElement && target.dataset.field === 'description') {
            const product = state.catalog.find((item) => item.name.toLocaleLowerCase() === target.value.trim().toLocaleLowerCase());
            if (product) {
                const row = target.closest('tr');
                row.querySelector('[data-field="unit"]').value = product.unit;
                row.querySelector('[data-field="unitPrice"]').value = (Number(product.price) / 100).toFixed(2);
            }
        }
        updateSummary(false);
    });

    form.addEventListener('change', () => updateSummary(false));
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        saveCurrentQuote();
    });

    document.getElementById('cpAddItem').addEventListener('click', () => {
        addItem();
        updateSummary(false);
        itemList.lastElementChild.querySelector('[data-field="description"]').focus();
    });
    document.getElementById('cpAddCharge').addEventListener('click', () => addCharge());
    document.getElementById('cpPreviewQuote').addEventListener('click', () => {
        const result = validateAndCalculate(true);
        if (!result) return;
        const existing = state.quotes.find((quote) => quote.id === state.editingId);
        const number = quoteNumberFor(result.input.form.issueDate, existing?.number);
        if (!number) return;
        const now = new Date().toISOString();
        const preview = {
            id: existing?.id || makeId(),
            number,
            status: existing?.status || 'draft',
            createdAt: existing?.createdAt || now,
            updatedAt: now,
            issueDate: result.input.form.issueDate,
            expiresOn: Core.addDays(result.input.form.issueDate, result.input.form.validityDays || 15),
            clientName: result.input.form.clientName,
            currency: result.input.form.currency,
            totalCents: result.calculation.totalCents.toString(),
            form: result.input.form,
            items: result.input.items,
            charges: result.input.charges,
            company: { ...state.company },
        };
        state.previewQuote = preview;
        state.previousView = 'editor';
        renderPreview(preview);
        setView('preview');
    });

    document.getElementById('cpPrintQuote').addEventListener('click', () => window.print());
    document.getElementById('cpShareQuote').addEventListener('click', () => shareQuote(state.previewQuote));
    document.getElementById('cpHistorySearch').addEventListener('input', renderQuotes);
    document.getElementById('cpStatusFilter').addEventListener('change', renderQuotes);
    document.getElementById('cpCatalogForm').addEventListener('submit', handleCatalogSubmit);
    document.getElementById('cpCompanyForm').addEventListener('submit', handleCompanySubmit);

    fillForm(document.getElementById('cpCompanyForm'), state.company);
    renderChargeTaxLabel();
    renderClientSuggestions();
    renderQuotes();
    renderCatalog();
    newQuote();
    setView('dashboard');
}());
