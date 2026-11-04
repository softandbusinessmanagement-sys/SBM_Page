// ==========================================
// DOCUPRO - Main Application JavaScript
// ==========================================

// Global variables
let selectedDocType = null;
let userPlan = 'free';
let businessInfo = {
    name: '',
    address: '',
    phone: '',
    email: '',
    website: '',
    taxId: '',
    logo: null
};

// DOM Elements
const documentForm = document.getElementById('documentForm');
const toolResults = document.getElementById('toolResults');
const resultsPreview = document.getElementById('resultsPreview');
const resultsActions = document.getElementById('resultsActions');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initLoadingScreen();
    checkUserPlan();
    loadBusinessInfo();
    updateDocumentUsageNotice();
    showNotification('info', 'Bienvenido a DOCUPRO', 'Selecciona un tipo de documento para empezar.');
});

// ========== LOADING SCREEN ==========
function initLoadingScreen() {
    const loadingScreen = document.getElementById('loading-screen');
    
    if (!loadingScreen) return;
    
    window.addEventListener('load', function() {
        setTimeout(() => {
            loadingScreen.classList.add('hidden');
            document.body.style.overflow = 'auto';
        }, 500);
    });
    
    setTimeout(() => {
        loadingScreen.classList.add('hidden');
        document.body.style.overflow = 'auto';
    }, 3000);
}

// ========== NOTIFICATION SYSTEM ==========
function showNotification(type, title, message, duration = 5000) {
    let container = document.querySelector('.notification-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'notification-container';
        document.body.appendChild(container);
    }
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    const iconMap = {
        success: 'fa-check-circle',
        warning: 'fa-exclamation-triangle',
        danger: 'fa-exclamation-circle',
        info: 'fa-info-circle'
    };
    
    const icon = document.createElement('i');
    icon.className = `fas ${iconMap[type]} notification-icon`;
    const content = document.createElement('div');
    content.className = 'notification-message';
    const titleNode = document.createElement('div');
    titleNode.className = 'notification-title';
    titleNode.textContent = title;
    const messageNode = document.createElement('div');
    messageNode.className = 'notification-text';
    messageNode.textContent = message;
    content.append(titleNode, messageNode);
    const dismiss = document.createElement('button');
    dismiss.className = 'notification-close';
    dismiss.type = 'button';
    dismiss.setAttribute('aria-label', 'Cerrar notificación');
    dismiss.textContent = '×';
    notification.append(icon, content, dismiss);
    
    container.appendChild(notification);
    
    const closeBtn = dismiss;
    closeBtn.addEventListener('click', function() {
        notification.style.animation = 'slideInRight 0.3s ease reverse';
        setTimeout(() => notification.remove(), 300);
    });
    
    setTimeout(() => {
        notification.style.animation = 'slideInRight 0.3s ease reverse';
        setTimeout(() => notification.remove(), 300);
    }, duration);
}

// ========== USER PLAN CHECK ==========
function checkUserPlan() {
    // Las suscripciones aún no están conectadas; no otorgar acceso desde localStorage.
    userPlan = 'free';
    try { localStorage.setItem('docupro_plan', 'free'); } catch (error) { /* La app sigue disponible sin persistencia. */ }
    lockPremiumFeatures();
}

function lockPremiumFeatures() {
    const premiumOptions = document.querySelectorAll('.doc-type-card.premium');
    
    if (userPlan === 'free') {
        premiumOptions.forEach(option => {
            option.classList.add('premium-locked');
            if (!option.querySelector('.premium-lock-icon')) {
                option.insertAdjacentHTML('beforeend', '<div class="premium-lock-icon"><i class="fas fa-lock"></i></div>');
            }
            option.onclick = function(e) {
                e.preventDefault();
                showNotification('info', 'Función aún no disponible', 'Los planes de pago todavía no están habilitados.');
            };
        });
    } else {
        premiumOptions.forEach(option => {
            option.classList.remove('premium-locked');
            const lockIcon = option.querySelector('.premium-lock-icon');
            if (lockIcon) lockIcon.remove();
        });
    }
}

// ========== PLAN SELECTION ==========
function selectPlan(plan) {
    if (plan === 'free') {
        userPlan = 'free';
        try { localStorage.setItem('docupro_plan', 'free'); } catch (error) { /* No bloquea el uso gratuito. */ }
        lockPremiumFeatures();
        showNotification('info', 'Plan Gratis', 'Puedes crear cotizaciones, proformas y órdenes de servicio.');
        return;
    }
    showNotification('info', 'Pagos no habilitados', 'Las suscripciones todavía no están conectadas. Escríbenos para consultar disponibilidad.');
}

// ========== BUSINESS INFO ==========
function loadBusinessInfo() {
    try {
        const savedInfo = localStorage.getItem('docupro_business_info');
        if (savedInfo) {
            businessInfo = JSON.parse(savedInfo);
        }
    } catch (e) {
        console.warn('No se pudo cargar la información guardada localmente:', e);
    }
}

function saveBusinessInfo() {
    try { localStorage.setItem('docupro_business_info', JSON.stringify(businessInfo)); }
    catch (error) { console.warn('No se pudo guardar la información localmente:', error); }
}

function getDocumentUsage() {
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    try {
        const saved = JSON.parse(localStorage.getItem('docupro_usage') || '{}');
        return saved.month === month ? { month, count: Number(saved.count) || 0 } : { month, count: 0 };
    } catch (error) {
        return { month, count: 0 };
    }
}

function updateDocumentUsageNotice() {
    const notice = document.getElementById('documentUsageNotice');
    if (!notice) return;
    const { count } = getDocumentUsage();
    const remaining = Math.max(0, 3 - count);
    notice.textContent = remaining
        ? `Plan Gratis: te quedan ${remaining} de 3 documentos este mes.`
        : 'Has usado tus 3 documentos gratis este mes. Contáctanos para consultar los planes.';
}

function recordDocumentUsage() {
    const usage = getDocumentUsage();
    usage.count += 1;
    try { localStorage.setItem('docupro_usage', JSON.stringify(usage)); }
    catch (error) { console.warn('No se pudo guardar el contador local:', error); }
    updateDocumentUsageNotice();
}

// ========== DOCUMENT TYPE SELECTION ==========
function selectDocType(docType) {
    // Check if this is a premium document type and user doesn't have premium
    const premiumTypes = ['contrato', 'carta', 'certificado'];
    if (premiumTypes.includes(docType) && userPlan === 'free') {
        showNotification('warning', 'Documento Premium', 'Actualiza a un plan de pago para crear este tipo de documento.');
        return;
    }
    
    // Deselect all
    const allOptions = document.querySelectorAll('.doc-type-card');
    allOptions.forEach(option => {
        option.classList.remove('selected');
    });
    
    // Select current
    const selectedOption = document.querySelector(`[data-doc="${docType}"]`);
    if (selectedOption) {
        selectedOption.classList.add('selected');
    }
    
    selectedDocType = docType;
    
    // Load form for this document type
    loadDocumentForm(docType);
    
    // Scroll to form
    documentForm.scrollIntoView({ behavior: 'smooth' });
}

function loadDocumentForm(docType) {
    documentForm.innerHTML = '';
    
    const formContainer = document.createElement('div');
    formContainer.className = 'form-content';
    
    switch (docType) {
        case 'cotizacion':
        case 'proforma':
            formContainer.appendChild(createQuotationForm(docType));
            break;
        case 'orden-servicio':
            formContainer.appendChild(createServiceOrderForm());
            break;
        case 'contrato':
            formContainer.appendChild(createContractForm());
            break;
        case 'carta':
            formContainer.appendChild(createLetterForm());
            break;
        case 'certificado':
            formContainer.appendChild(createCertificateForm());
            break;
        default:
            const p = document.createElement('p');
            p.className = 'form-placeholder';
            p.textContent = 'Tipo de documento no reconocido.';
            formContainer.appendChild(p);
    }
    
    documentForm.appendChild(formContainer);
}

// ========== FORM CREATORS ==========
function createQuotationForm(docType) {
    const form = document.createElement('form');
    form.id = 'quotationForm';
    form.onsubmit = function(e) { e.preventDefault(); generateDocument(docType); };
    
    // Business Info Section
    const businessSection = document.createElement('div');
    businessSection.className = 'form-section';
    businessSection.innerHTML = `
        <h3 class="form-section-title"><i class="fas fa-building"></i> Información de la Empresa</h3>
        <div class="form-grid">
            <div class="form-group">
                <label class="form-label" for="businessName">Nombre de la Empresa *</label>
                <input type="text" id="businessName" class="form-input" 
                       value="${businessInfo.name || ''}" 
                       placeholder="Ej: SBM TECH E.I.R.L." required>
            </div>
            <div class="form-group">
                <label class="form-label" for="businessTaxId">RUC / DNI *</label>
                <input type="text" id="businessTaxId" class="form-input" 
                       value="${businessInfo.taxId || ''}" 
                       placeholder="Ej: 20123456789" required>
            </div>
            <div class="form-group">
                <label class="form-label" for="businessAddress">Dirección</label>
                <input type="text" id="businessAddress" class="form-input" 
                       value="${businessInfo.address || ''}" 
                       placeholder="Ej: Calle Real 123, Huancayo">
            </div>
            <div class="form-group">
                <label class="form-label" for="businessPhone">Teléfono</label>
                <input type="tel" id="businessPhone" class="form-input" 
                       value="${businessInfo.phone || ''}" 
                       placeholder="Ej: +51 973 012 326">
            </div>
            <div class="form-group">
                <label class="form-label" for="businessEmail">Email</label>
                <input type="email" id="businessEmail" class="form-input" 
                       value="${businessInfo.email || ''}" 
                       placeholder="Ej: contacto@empresa.com">
            </div>
        </div>
    `;
    form.appendChild(businessSection);
    
    // Client Info Section
    const clientSection = document.createElement('div');
    clientSection.className = 'form-section';
    clientSection.innerHTML = `
        <h3 class="form-section-title"><i class="fas fa-user"></i> Información del Cliente</h3>
        <div class="form-grid">
            <div class="form-group">
                <label class="form-label" for="clientName">Nombre / Razón Social *</label>
                <input type="text" id="clientName" class="form-input" 
                       placeholder="Ej: Juan Pérez" required>
            </div>
            <div class="form-group">
                <label class="form-label" for="clientTaxId">RUC / DNI</label>
                <input type="text" id="clientTaxId" class="form-input" 
                       placeholder="Ej: 12345678">
            </div>
            <div class="form-group">
                <label class="form-label" for="clientAddress">Dirección</label>
                <input type="text" id="clientAddress" class="form-input" 
                       placeholder="Ej: Av. Principal 456">
            </div>
        </div>
    `;
    form.appendChild(clientSection);
    
    // Document Info Section
    const docInfoSection = document.createElement('div');
    docInfoSection.className = 'form-section';
    docInfoSection.innerHTML = `
        <h3 class="form-section-title"><i class="fas fa-file-invoice-dollar"></i> Información del Documento</h3>
        <div class="form-grid">
            <div class="form-group">
                <label class="form-label" for="docNumber">Número de ${docType === 'cotizacion' ? 'Cotización' : 'Proforma'} *</label>
                <input type="text" id="docNumber" class="form-input" 
                       placeholder="Ej: COT-001" required>
            </div>
            <div class="form-group">
                <label class="form-label" for="docDate">Fecha *</label>
                <input type="date" id="docDate" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label" for="docValidity">Validez</label>
                <input type="date" id="docValidity" class="form-input">
            </div>
        </div>
    `;
    form.appendChild(docInfoSection);
    
    // Items Section
    const itemsSection = document.createElement('div');
    itemsSection.className = 'form-section';
    itemsSection.innerHTML = `
        <h3 class="form-section-title"><i class="fas fa-shopping-basket"></i> Ítems</h3>
        <div id="itemsContainer">
            <!-- Items will be added here -->
        </div>
        <button type="button" class="add-row-btn" onclick="addItem()">
            <i class="fas fa-plus"></i> Agregar Ítem
        </button>
    `;
    form.appendChild(itemsSection);
    
    // Add first item
    addItem();
    
    // Terms Section
    const termsSection = document.createElement('div');
    termsSection.className = 'form-section';
    termsSection.innerHTML = `
        <h3 class="form-section-title"><i class="fas fa-file-alt"></i> Términos y Condiciones</h3>
        <div class="form-group">
            <label class="form-label" for="docTerms">Notas / Condiciones</label>
            <textarea id="docTerms" class="form-input form-textarea" 
                      placeholder="Ej: Precios válidos por 30 días. Pago al contado."></textarea>
        </div>
    `;
    form.appendChild(termsSection);
    
    // Template Selection
    const templateSection = document.createElement('div');
    templateSection.className = 'form-section';
    templateSection.innerHTML = `
        <h3 class="form-section-title"><i class="fas fa-palette"></i> Plantilla</h3>
        <div class="template-options">
            <div class="template-option selected" data-template="classica" onclick="selectTemplate(this, 'classica')">
                <i class="fas fa-file"></i>
                <span class="sr-only">Clásica</span>
            </div>
            <div class="template-option" data-template="moderna" onclick="selectTemplate(this, 'moderna')">
                <i class="fas fa-file-alt"></i>
                <span class="sr-only">Moderna</span>
            </div>
            ${userPlan !== 'free' ? `
                <div class="template-option" data-template="ejecutiva" onclick="selectTemplate(this, 'ejecutiva')">
                    <i class="fas fa-file-pdf"></i>
                    <span class="sr-only">Ejecutiva</span>
                </div>
            ` : ''}
        </div>
    `;
    form.appendChild(templateSection);
    
    // Submit Button
    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'submit-btn';
    submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Generar ' + (docType === 'cotizacion' ? 'Cotización' : 'Proforma');
    form.appendChild(submitBtn);
    
    // Add CSS for template options
    addTemplateOptionsCSS();
    
    return form;
}

function addTemplateOptionsCSS() {
    const style = document.createElement('style');
    style.textContent = `
        .sr-only {
            position: absolute;
            width: 1px;
            height: 1px;
            padding: 0;
            margin: -1px;
            overflow: hidden;
            clip: rect(0, 0, 0, 0);
            white-space: nowrap;
            border: 0;
        }
    `;
    document.head.appendChild(style);
}

function addItem() {
    const container = document.getElementById('itemsContainer');
    const itemCount = container.children.length;
    
    const row = document.createElement('div');
    row.className = 'row-item';
    row.innerHTML = `
        <input type="text" class="form-input" placeholder="Descripción del producto/servicio" 
               onchange="updateItemTotals(this)">
        <input type="number" class="form-input" placeholder="Cantidad" min="1" value="1" 
               onchange="updateItemTotals(this)">
        <input type="number" class="form-input" placeholder="Precio unitario" min="0" step="0.01" value="0" 
               onchange="updateItemTotals(this)">
        <button class="remove-row" onclick="removeItem(this)">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    container.appendChild(row);
    
    // Add total column if it's the first item
    if (itemCount === 0) {
        const headerRow = document.createElement('div');
        headerRow.className = 'row-item header';
        headerRow.innerHTML = `
            <span>Descripción</span>
            <span>Cantidad</span>
            <span>Precio Unitario</span>
            <span>Total</span>
        `;
        container.insertBefore(headerRow, row);
    }
}

function removeItem(button) {
    const row = button.closest('.row-item');
    const container = document.getElementById('itemsContainer');
    
    if (row && !row.classList.contains('header')) {
        row.remove();
        updateAllItemTotals();
    }
    
    // If only header remains, remove it too
    if (container.children.length === 1 && container.children[0].classList.contains('header')) {
        container.children[0].remove();
    }
}

function updateItemTotals(input) {
    updateAllItemTotals();
}

function updateAllItemTotals() {
    const container = document.getElementById('itemsContainer');
    const rows = container.querySelectorAll('.row-item:not(.header)');
    
    rows.forEach(row => {
        const inputs = row.querySelectorAll('.form-input');
        const desc = inputs[0]?.value || '';
        const qty = parseFloat(inputs[1]?.value) || 0;
        const price = parseFloat(inputs[2]?.value) || 0;
        const total = qty * price;
        
        let totalCell = row.querySelector('.item-total');
        if (!totalCell) {
            totalCell = document.createElement('span');
            totalCell.className = 'item-total';
            row.appendChild(totalCell);
        }
        totalCell.textContent = 'S/ ' + total.toFixed(2);
    });
}

function selectTemplate(element, template) {
    const options = document.querySelectorAll('.template-option');
    options.forEach(opt => opt.classList.remove('selected'));
    element.classList.add('selected');
}

// Service Order Form
function createServiceOrderForm() {
    const form = document.createElement('form');
    form.id = 'serviceOrderForm';
    form.onsubmit = function(e) { e.preventDefault(); generateDocument('orden-servicio'); };
    
    form.innerHTML = `
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-building"></i> Información de la Empresa</h3>
            <div class="form-grid">
                <div class="form-group">
                    <label class="form-label" for="soBusinessName">Nombre de la Empresa *</label>
                    <input type="text" id="soBusinessName" class="form-input" 
                           value="${businessInfo.name || ''}" placeholder="Ej: SBM TECH E.I.R.L." required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="soBusinessTaxId">RUC *</label>
                    <input type="text" id="soBusinessTaxId" class="form-input" 
                           value="${businessInfo.taxId || ''}" placeholder="Ej: 20123456789" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="soBusinessEmail">Email</label>
                    <input type="email" id="soBusinessEmail" class="form-input" 
                           value="${businessInfo.email || ''}" placeholder="Ej: contacto@empresa.com">
                </div>
            </div>
        </div>
        
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-user"></i> Información del Cliente</h3>
            <div class="form-grid">
                <div class="form-group">
                    <label class="form-label" for="soClientName">Nombre / Razón Social *</label>
                    <input type="text" id="soClientName" class="form-input" 
                           placeholder="Ej: Juan Pérez" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="soClientTaxId">RUC / DNI</label>
                    <input type="text" id="soClientTaxId" class="form-input" 
                           placeholder="Ej: 12345678">
                </div>
            </div>
        </div>
        
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-shopping-cart"></i> Orden de Servicio</h3>
            <div class="form-grid">
                <div class="form-group">
                    <label class="form-label" for="soNumber">Número de Orden *</label>
                    <input type="text" id="soNumber" class="form-input" 
                           placeholder="Ej: OS-001" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="soDate">Fecha *</label>
                    <input type="date" id="soDate" class="form-input" required>
                </div>
            </div>
            <div class="form-group">
                <label class="form-label" for="soDescription">Descripción del Servicio *</label>
                <textarea id="soDescription" class="form-input form-textarea" 
                          placeholder="Describe el servicio a prestar..." required></textarea>
            </div>
            <div class="form-group">
                <label class="form-label" for="soAmount">Monto Total *</label>
                <input type="number" id="soAmount" class="form-input" 
                       placeholder="Ej: 1500.00" min="0" step="0.01" required>
            </div>
            <div class="form-group">
                <label class="form-label" for="soPaymentTerms">Condiciones de Pago</label>
                <input type="text" id="soPaymentTerms" class="form-input" 
                       placeholder="Ej: 50% al inicio, 50% al final">
            </div>
            <div class="form-group">
                <label class="form-label" for="soDeliveryDate">Fecha de Entrega</label>
                <input type="date" id="soDeliveryDate" class="form-input">
            </div>
        </div>
        
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-palette"></i> Plantilla</h3>
            <div class="template-options">
                <div class="template-option selected" data-template="classica" onclick="selectTemplate(this, 'classica')">
                    <i class="fas fa-file"></i>
                    <span class="sr-only">Clásica</span>
                </div>
                <div class="template-option" data-template="moderna" onclick="selectTemplate(this, 'moderna')">
                    <i class="fas fa-file-alt"></i>
                    <span class="sr-only">Moderna</span>
                </div>
            </div>
        </div>
        
        <button type="submit" class="submit-btn">
            <i class="fas fa-paper-plane"></i> Generar Orden de Servicio
        </button>
    `;
    
    return form;
}

// Contract Form
function createContractForm() {
    const form = document.createElement('form');
    form.id = 'contractForm';
    form.onsubmit = function(e) { e.preventDefault(); generateDocument('contrato'); };
    
    form.innerHTML = `
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-file-contract"></i> Información del Contrato</h3>
            <div class="form-grid">
                <div class="form-group">
                    <label class="form-label" for="contractTitle">Título del Contrato *</label>
                    <input type="text" id="contractTitle" class="form-input" 
                           placeholder="Ej: Contrato de Servicios" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="contractNumber">Número de Contrato *</label>
                    <input type="text" id="contractNumber" class="form-input" 
                           placeholder="Ej: CON-001" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="contractDate">Fecha *</label>
                    <input type="date" id="contractDate" class="form-input" required>
                </div>
            </div>
        </div>
        
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-handshake"></i> Partes Involucradas</h3>
            <div class="form-grid">
                <div class="form-group">
                    <label class="form-label" for="contractParty1">Parte 1 *</label>
                    <input type="text" id="contractParty1" class="form-input" 
                           value="${businessInfo.name || ''}" 
                           placeholder="Ej: SBM TECH E.I.R.L." required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="contractParty2">Parte 2 *</label>
                    <input type="text" id="contractParty2" class="form-input" 
                           placeholder="Ej: Cliente S.A.C." required>
                </div>
            </div>
        </div>
        
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-file-alt"></i> Cláusulas del Contrato</h3>
            <div id="contractClauses">
                <!-- Clauses will be added here -->
            </div>
            <button type="button" class="add-row-btn" onclick="addClause()">
                <i class="fas fa-plus"></i> Agregar Cláusula
            </button>
        </div>
        
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-palette"></i> Plantilla</h3>
            <div class="template-options">
                <div class="template-option selected" data-template="legal" onclick="selectTemplate(this, 'legal')">
                    <i class="fas fa-file-contract"></i>
                    <span class="sr-only">Legal</span>
                </div>
                <div class="template-option" data-template="simple" onclick="selectTemplate(this, 'simple')">
                    <i class="fas fa-file"></i>
                    <span class="sr-only">Simple</span>
                </div>
            </div>
        </div>
        
        <button type="submit" class="submit-btn">
            <i class="fas fa-paper-plane"></i> Generar Contrato
        </button>
    `;
    
    // Add first clause
    addClause();
    
    return form;
}

function addClause() {
    const container = document.getElementById('contractClauses');
    const clauseCount = container.children.length;
    
    const row = document.createElement('div');
    row.className = 'row-item';
    row.innerHTML = `
        <textarea class="form-input form-textarea" placeholder="Ej: La parte 1 se compromete a..." 
                  style="width: 100%; grid-column: 1 / -1;" required></textarea>
        <button class="remove-row" onclick="removeClause(this)">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    container.appendChild(row);
}

function removeClause(button) {
    const row = button.closest('.row-item');
    const container = document.getElementById('contractClauses');
    
    if (row && container.children.length > 1) {
        row.remove();
    }
}

// Letter Form
function createLetterForm() {
    const form = document.createElement('form');
    form.id = 'letterForm';
    form.onsubmit = function(e) { e.preventDefault(); generateDocument('carta'); };
    
    form.innerHTML = `
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-building"></i> Información de la Empresa</h3>
            <div class="form-grid">
                <div class="form-group">
                    <label class="form-label" for="letterBusinessName">Nombre de la Empresa *</label>
                    <input type="text" id="letterBusinessName" class="form-input" 
                           value="${businessInfo.name || ''}" placeholder="Ej: SBM TECH E.I.R.L." required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="letterBusinessAddress">Dirección *</label>
                    <input type="text" id="letterBusinessAddress" class="form-input" 
                           value="${businessInfo.address || ''}" placeholder="Ej: Calle Real 123, Huancayo" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="letterDate">Fecha *</label>
                    <input type="date" id="letterDate" class="form-input" required>
                </div>
            </div>
        </div>
        
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-envelope-open-text"></i> Información del Destinatario</h3>
            <div class="form-grid">
                <div class="form-group">
                    <label class="form-label" for="letterRecipient">Destinatario *</label>
                    <input type="text" id="letterRecipient" class="form-input" 
                           placeholder="Ej: Juan Pérez / Gerente de Compras" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="letterRecipientCompany">Empresa del Destinatario</label>
                    <input type="text" id="letterRecipientCompany" class="form-input" 
                           placeholder="Ej: Empresa XYZ S.A.C.">
                </div>
            </div>
        </div>
        
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-file-alt"></i> Contenido de la Carta</h3>
            <div class="form-group">
                <label class="form-label" for="letterSubject">Asunto *</label>
                <input type="text" id="letterSubject" class="form-input" 
                       placeholder="Ej: Cotización de Servicios" required>
            </div>
            <div class="form-group">
                <label class="form-label" for="letterContent">Cuerpo de la Carta *</label>
                <textarea id="letterContent" class="form-input form-textarea" 
                          placeholder="Escribe el contenido de la carta..." rows="6" required></textarea>
            </div>
            <div class="form-group">
                <label class="form-label" for="letterClosing">Despedida</label>
                <input type="text" id="letterClosing" class="form-input" 
                       placeholder="Ej: Atentamente">
            </div>
            <div class="form-group">
                <label class="form-label" for="letterSigner">Firma</label>
                <input type="text" id="letterSigner" class="form-input" 
                       placeholder="Ej: Joseph Eduardo Huatuco">
            </div>
        </div>
        
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-palette"></i> Plantilla</h3>
            <div class="template-options">
                <div class="template-option selected" data-template="formal" onclick="selectTemplate(this, 'formal')">
                    <i class="fas fa-envelope-open-text"></i>
                    <span class="sr-only">Formal</span>
                </div>
                <div class="template-option" data-template="casual" onclick="selectTemplate(this, 'casual')">
                    <i class="fas fa-envelope"></i>
                    <span class="sr-only">Casual</span>
                </div>
            </div>
        </div>
        
        <button type="submit" class="submit-btn">
            <i class="fas fa-paper-plane"></i> Generar Carta
        </button>
    `;
    
    return form;
}

// Certificate Form
function createCertificateForm() {
    const form = document.createElement('form');
    form.id = 'certificateForm';
    form.onsubmit = function(e) { e.preventDefault(); generateDocument('certificado'); };
    
    form.innerHTML = `
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-building"></i> Institución / Empresa</h3>
            <div class="form-grid">
                <div class="form-group">
                    <label class="form-label" for="certBusinessName">Nombre *</label>
                    <input type="text" id="certBusinessName" class="form-input" 
                           value="${businessInfo.name || ''}" 
                           placeholder="Ej: SBM TECH E.I.R.L." required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="certBusinessAddress">Dirección</label>
                    <input type="text" id="certBusinessAddress" class="form-input" 
                           value="${businessInfo.address || ''}" 
                           placeholder="Ej: Huancayo, Perú">
                </div>
            </div>
        </div>
        
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-certificate"></i> Información del Certificado</h3>
            <div class="form-grid">
                <div class="form-group">
                    <label class="form-label" for="certTitle">Título del Certificado *</label>
                    <input type="text" id="certTitle" class="form-input" 
                           placeholder="Ej: Certificado de Participación" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="certNumber">Número</label>
                    <input type="text" id="certNumber" class="form-input" 
                           placeholder="Ej: CERT-001">
                </div>
                <div class="form-group">
                    <label class="form-label" for="certDate">Fecha *</label>
                    <input type="date" id="certDate" class="form-input" required>
                </div>
            </div>
        </div>
        
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-user"></i> Beneficiario</h3>
            <div class="form-grid">
                <div class="form-group">
                    <label class="form-label" for="certRecipient">Nombre del Beneficiario *</label>
                    <input type="text" id="certRecipient" class="form-input" 
                           placeholder="Ej: Juan Pérez" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="certRecipientId">DNI / RUC</label>
                    <input type="text" id="certRecipientId" class="form-input" 
                           placeholder="Ej: 12345678">
                </div>
            </div>
        </div>
        
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-file-alt"></i> Descripción</h3>
            <div class="form-group">
                <label class="form-label" for="certDescription">Texto del Certificado *</label>
                <textarea id="certDescription" class="form-input form-textarea" 
                          placeholder="Ej: Hace constar que el señor Juan Pérez ha participado en..." rows="4" required></textarea>
            </div>
        </div>
        
        <div class="form-section">
            <h3 class="form-section-title"><i class="fas fa-palette"></i> Plantilla</h3>
            <div class="template-options">
                <div class="template-option selected" data-template="elegant" onclick="selectTemplate(this, 'elegant')">
                    <i class="fas fa-certificate"></i>
                    <span class="sr-only">Elegante</span>
                </div>
                <div class="template-option" data-template="minimal" onclick="selectTemplate(this, 'minimal')">
                    <i class="fas fa-file"></i>
                    <span class="sr-only">Mínimalista</span>
                </div>
            </div>
        </div>
        
        <button type="submit" class="submit-btn">
            <i class="fas fa-paper-plane"></i> Generar Certificado
        </button>
    `;
    
    return form;
}

// ========== DOCUMENT GENERATION ==========
function generateDocument(docType) {
    if (!selectedDocType) {
        showNotification('warning', 'Selecciona un documento', 'Por favor selecciona un tipo de documento primero.');
        return;
    }

    if (userPlan === 'free' && getDocumentUsage().count >= 3) {
        showNotification('Límite mensual alcanzado', 'Has usado tus 3 documentos gratis de este mes. Contáctanos para consultar los planes disponibles.');
        return;
    }
    
    // Get form data based on document type
    let formData = {};
    
    switch (docType) {
        case 'cotizacion':
        case 'proforma':
            formData = getQuotationFormData(docType);
            break;
        case 'orden-servicio':
            formData = getServiceOrderFormData();
            break;
        case 'contrato':
            formData = getContractFormData();
            break;
        case 'carta':
            formData = getLetterFormData();
            break;
        case 'certificado':
            formData = getCertificateFormData();
            break;
    }
    
    // Get selected template
    const selectedTemplate = document.querySelector('.template-option.selected')?.getAttribute('data-template') || 'classica';
    
    // Generate PDF
    generatePDF(docType, formData, selectedTemplate);
}

function getQuotationFormData(docType) {
    return {
        businessName: document.getElementById('businessName')?.value || '',
        businessTaxId: document.getElementById('businessTaxId')?.value || '',
        businessAddress: document.getElementById('businessAddress')?.value || '',
        businessPhone: document.getElementById('businessPhone')?.value || '',
        businessEmail: document.getElementById('businessEmail')?.value || '',
        clientName: document.getElementById('clientName')?.value || '',
        clientTaxId: document.getElementById('clientTaxId')?.value || '',
        clientAddress: document.getElementById('clientAddress')?.value || '',
        docNumber: document.getElementById('docNumber')?.value || '',
        docDate: document.getElementById('docDate')?.value || '',
        docValidity: document.getElementById('docValidity')?.value || '',
        items: getItemsData(),
        terms: document.getElementById('docTerms')?.value || '',
        docType: docType
    };
}

function getItemsData() {
    const container = document.getElementById('itemsContainer');
    const rows = container.querySelectorAll('.row-item:not(.header)');
    const items = [];
    
    rows.forEach(row => {
        const inputs = row.querySelectorAll('.form-input');
        const desc = inputs[0]?.value || '';
        const qty = parseFloat(inputs[1]?.value) || 0;
        const price = parseFloat(inputs[2]?.value) || 0;
        const total = qty * price;
        
        if (desc) {
            items.push({ desc, qty, price, total });
        }
    });
    
    return items;
}

function getServiceOrderFormData() {
    return {
        businessName: document.getElementById('soBusinessName')?.value || '',
        businessTaxId: document.getElementById('soBusinessTaxId')?.value || '',
        businessEmail: document.getElementById('soBusinessEmail')?.value || '',
        clientName: document.getElementById('soClientName')?.value || '',
        clientTaxId: document.getElementById('soClientTaxId')?.value || '',
        number: document.getElementById('soNumber')?.value || '',
        date: document.getElementById('soDate')?.value || '',
        description: document.getElementById('soDescription')?.value || '',
        amount: document.getElementById('soAmount')?.value || 0,
        paymentTerms: document.getElementById('soPaymentTerms')?.value || '',
        deliveryDate: document.getElementById('soDeliveryDate')?.value || ''
    };
}

function getContractFormData() {
    const clauses = [];
    const clauseInputs = document.querySelectorAll('#contractClauses textarea');
    clauseInputs.forEach(input => {
        if (input.value.trim()) {
            clauses.push(input.value);
        }
    });
    
    return {
        title: document.getElementById('contractTitle')?.value || '',
        number: document.getElementById('contractNumber')?.value || '',
        date: document.getElementById('contractDate')?.value || '',
        party1: document.getElementById('contractParty1')?.value || '',
        party2: document.getElementById('contractParty2')?.value || '',
        clauses: clauses
    };
}

function getLetterFormData() {
    return {
        businessName: document.getElementById('letterBusinessName')?.value || '',
        businessAddress: document.getElementById('letterBusinessAddress')?.value || '',
        letterDate: document.getElementById('letterDate')?.value || '',
        recipient: document.getElementById('letterRecipient')?.value || '',
        recipientCompany: document.getElementById('letterRecipientCompany')?.value || '',
        subject: document.getElementById('letterSubject')?.value || '',
        content: document.getElementById('letterContent')?.value || '',
        closing: document.getElementById('letterClosing')?.value || '',
        signer: document.getElementById('letterSigner')?.value || ''
    };
}

function getCertificateFormData() {
    return {
        businessName: document.getElementById('certBusinessName')?.value || '',
        businessAddress: document.getElementById('certBusinessAddress')?.value || '',
        title: document.getElementById('certTitle')?.value || '',
        number: document.getElementById('certNumber')?.value || '',
        date: document.getElementById('certDate')?.value || '',
        recipient: document.getElementById('certRecipient')?.value || '',
        recipientId: document.getElementById('certRecipientId')?.value || '',
        description: document.getElementById('certDescription')?.value || ''
    };
}

// ========== PDF GENERATION ==========
function generatePDF(docType, formData, template) {
    // Save business info
    saveBusinessInfoFromForm(docType, formData);
    
    // Create new jsPDF instance
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });
    
    // Set colors based on template
    const colors = getTemplateColors(template);
    
    try {
        switch (docType) {
            case 'cotizacion':
            case 'proforma':
                generateQuotationPDF(doc, formData, colors, docType);
                break;
            case 'orden-servicio':
                generateServiceOrderPDF(doc, formData, colors);
                break;
            case 'contrato':
                generateContractPDF(doc, formData, colors);
                break;
            case 'carta':
                generateLetterPDF(doc, formData, colors);
                break;
            case 'certificado':
                generateCertificatePDF(doc, formData, colors);
                break;
        }
        
        // Count only successfully generated documents.
        if (userPlan === 'free') recordDocumentUsage();

        // Show preview
        showPDFPreview(doc, docType, formData);
        
    } catch (error) {
        console.error('Error generating PDF:', error);
        showNotification('danger', 'Error', 'Ocurrió un error al generar el documento: ' + error.message);
    }
}

function getTemplateColors(template) {
    const templates = {
        classica: { primary: [50, 80, 150], secondary: [100, 100, 100], text: [0, 0, 0] },
        moderna: { primary: [0, 200, 255], secondary: [50, 50, 50], text: [0, 0, 0] },
        ejecutiva: { primary: [138, 43, 226], secondary: [0, 0, 0], text: [0, 0, 0] },
        legal: { primary: [0, 0, 0], secondary: [50, 50, 50], text: [0, 0, 0] },
        formal: { primary: [50, 50, 50], secondary: [100, 100, 100], text: [0, 0, 0] },
        simple: { primary: [0, 0, 0], secondary: [150, 150, 150], text: [0, 0, 0] },
        elegant: { primary: [100, 50, 150], secondary: [0, 0, 0], text: [0, 0, 0] },
        minimal: { primary: [0, 0, 0], secondary: [200, 200, 200], text: [0, 0, 0] },
        casual: { primary: [0, 150, 200], secondary: [50, 50, 50], text: [0, 0, 0] }
    };
    return templates[template] || templates.classica;
}

function saveBusinessInfoFromForm(docType, formData) {
    if (docType === 'cotizacion' || docType === 'proforma') {
        businessInfo.name = formData.businessName;
        businessInfo.taxId = formData.businessTaxId;
        businessInfo.address = formData.businessAddress;
        businessInfo.phone = formData.businessPhone;
        businessInfo.email = formData.businessEmail;
    } else if (docType === 'orden-servicio') {
        businessInfo.name = formData.businessName;
        businessInfo.taxId = formData.businessTaxId;
        businessInfo.email = formData.businessEmail;
    } else if (docType === 'carta') {
        businessInfo.name = formData.businessName;
        businessInfo.address = formData.businessAddress;
    } else if (docType === 'certificado') {
        businessInfo.name = formData.businessName;
        businessInfo.address = formData.businessAddress;
    }
    saveBusinessInfo();
}

function generateQuotationPDF(doc, formData, colors, docType) {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const lineHeight = 6;
    
    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.text(formData.businessName || 'MI EMPRESA', margin, margin + 10);
    
    doc.setFontSize(10);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.text('RUC: ' + (formData.businessTaxId || '00000000000'), margin, margin + 18);
    doc.text(formData.businessAddress || '', margin, margin + 26);
    doc.text('Tel: ' + (formData.businessPhone || ''), margin, margin + 34);
    doc.text('Email: ' + (formData.businessEmail || ''), margin, margin + 42);
    
    // Document title
    doc.setFontSize(18);
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.text(docType === 'cotizacion' ? 'COTIZACIÓN' : 'PROFORMA', pageWidth / 2, margin + 30, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.text('N°: ' + (formData.docNumber || '000-001'), pageWidth / 2, margin + 40, { align: 'center' });
    doc.text('Fecha: ' + formatDate(formData.docDate), pageWidth / 2, margin + 48, { align: 'center' });
    if (formData.docValidity) {
        doc.text('Validez: ' + formatDate(formData.docValidity), pageWidth / 2, margin + 56, { align: 'center' });
    }
    
    // Client info
    doc.setFontSize(10);
    doc.setTextColor(colors.text[0], colors.text[1], colors.text[2]);
    doc.text('Señor(es): ' + (formData.clientName || ''), margin, margin + 70);
    doc.text('RUC/DNI: ' + (formData.clientTaxId || ''), margin, margin + 78);
    doc.text('Dirección: ' + (formData.clientAddress || ''), margin, margin + 86);
    
    // Title
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.text('Asunto: COTIZACIÓN DE SERVICIOS', margin, margin + 98);
    
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(colors.text[0], colors.text[1], colors.text[2]);
    doc.text('Estimados señores:', margin, margin + 106);
    doc.text('Por medio de la presente, nos complace cotizarles los siguientes servicios:', margin, margin + 114);
    
    // Items table
    const tableStartY = margin + 125;
    const columnStyles = {
        0: { cellWidth: 100 },
        1: { cellWidth: 20, halign: 'right' },
        2: { cellWidth: 25, halign: 'right' },
        3: { cellWidth: 30, halign: 'right' }
    };
    
    const headers = [['Descripción', 'Cantidad', 'Precio Unitario', 'Total']];
    const body = formData.items.map(item => [
        item.desc,
        item.qty.toString(),
        formatCurrency(item.price),
        formatCurrency(item.total)
    ]);
    
    doc.autoTable({
        startY: tableStartY,
        head: headers,
        body: body,
        columnStyles: columnStyles,
        headStyles: { fillColor: colors.primary, textColor: 255, fontSize: 9, fontStyle: 'bold' },
        bodyStyles: { fontSize: 8, textColor: colors.text },
        alternateRowStyles: { fillColor: [245, 245, 245] }
    });
    
    const finalY = doc.autoTable.previous.finalY || tableStartY + 6 * (formData.items.length + 1);
    
    // Total
    const subtotal = formData.items.reduce((sum, item) => sum + item.total, 0);
    const igv = subtotal * 0.18;
    const total = subtotal + igv;
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('SUBTOTAL:', pageWidth - margin - 60, finalY + 10, { align: 'right' });
    doc.text(formatCurrency(subtotal), pageWidth - margin - 10, finalY + 10, { align: 'right' });
    
    doc.text('IGV (18%):', pageWidth - margin - 60, finalY + 18, { align: 'right' });
    doc.text(formatCurrency(igv), pageWidth - margin - 10, finalY + 18, { align: 'right' });
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL:', pageWidth - margin - 60, finalY + 26, { align: 'right' });
    doc.text(formatCurrency(total), pageWidth - margin - 10, finalY + 26, { align: 'right' });
    
    // Terms
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.text('Términos y condiciones:', margin, finalY + 40);
    
    const splitTerms = doc.splitTextToSize(formData.terms || 'Precios válidos por 30 días. Pago al contado.', pageWidth - 2 * margin);
    doc.text(splitTerms, margin, finalY + 48);
    
    // Footer
    doc.setFontSize(8);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.text('Gracias por su preferencia.', pageWidth / 2, pageHeight - margin - 10, { align: 'center' });
}

function generateServiceOrderPDF(doc, formData, colors) {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    
    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.text(formData.businessName || 'MI EMPRESA', margin, margin + 10);
    
    doc.setFontSize(10);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.text('RUC: ' + (formData.businessTaxId || '00000000000'), margin, margin + 18);
    doc.text('Email: ' + (formData.businessEmail || ''), margin, margin + 26);
    
    // Document title
    doc.setFontSize(18);
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.text('ORDEN DE SERVICIO', pageWidth / 2, margin + 35, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.text('N°: ' + (formData.number || 'OS-001'), pageWidth / 2, margin + 45, { align: 'center' });
    doc.text('Fecha: ' + formatDate(formData.date), pageWidth / 2, margin + 53, { align: 'center' });
    
    // Client info
    doc.setFontSize(10);
    doc.setTextColor(colors.text[0], colors.text[1], colors.text[2]);
    doc.text('Cliente: ' + (formData.clientName || ''), margin, margin + 70);
    doc.text('RUC/DNI: ' + (formData.clientTaxId || ''), margin, margin + 78);
    
    // Service description
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.text('Descripción del Servicio:', margin, margin + 95);
    
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(colors.text[0], colors.text[1], colors.text[2]);
    doc.setFontSize(10);
    const splitDesc = doc.splitTextToSize(formData.description || '', pageWidth - 2 * margin);
    doc.text(splitDesc, margin, margin + 105);
    
    const descEndY = doc.getTextDimensions(splitDesc).h + margin + 105;
    
    // Amount
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Monto Total:', pageWidth - margin - 60, descEndY + 15, { align: 'right' });
    doc.text(formatCurrency(formData.amount), pageWidth - margin - 10, descEndY + 15, { align: 'right' });
    
    // Payment terms
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Condiciones de Pago:', margin, descEndY + 25);
    doc.text(formData.paymentTerms || 'Pago al contado', margin, descEndY + 33);
    
    if (formData.deliveryDate) {
        doc.text('Fecha de Entrega: ' + formatDate(formData.deliveryDate), margin, descEndY + 41);
    }
    
    // Footer
    doc.setFontSize(8);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.text('Gracias por su confianza.', pageWidth / 2, pageHeight - margin - 10, { align: 'center' });
}

function generateContractPDF(doc, formData, colors) {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    
    // Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.text(formData.title || 'CONTRATO', pageWidth / 2, margin + 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.text('N°: ' + (formData.number || 'CON-001'), pageWidth / 2, margin + 30, { align: 'center' });
    doc.text('Fecha: ' + formatDate(formData.date), pageWidth / 2, margin + 38, { align: 'center' });
    
    // Parties
    doc.setFontSize(11);
    doc.setTextColor(colors.text[0], colors.text[1], colors.text[2]);
    doc.setFont('helvetica', 'bold');
    doc.text('ENTRE:', margin, margin + 55);
    doc.setFont('helvetica', 'normal');
    doc.text(formData.party1 || '', margin + 10, margin + 65);
    
    doc.setFont('helvetica', 'bold');
    doc.text('Y:', pageWidth - margin - 60, margin + 55);
    doc.setFont('helvetica', 'normal');
    doc.text(formData.party2 || '', pageWidth - margin - 50, margin + 65);
    
    // Contract text
    doc.setFontSize(10);
    let currentY = margin + 80;
    
    doc.text('Ambas partes acuerdan lo siguiente:', margin, currentY);
    currentY += 8;
    
    formData.clauses.forEach((clause, index) => {
        doc.text(`CLÁUSULA ${index + 1}: ${clause}`, margin, currentY);
        const splitClause = doc.splitTextToSize(clause, pageWidth - 2 * margin);
        const clauseHeight = doc.getTextDimensions(splitClause).h;
        currentY += Math.max(8, clauseHeight);
        
        if (currentY > pageHeight - margin - 30) {
            doc.addPage();
            currentY = margin + 20;
        }
    });
    
    // Footer
    doc.setFontSize(8);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.text('Firmado y sellado:', margin, pageHeight - margin - 20);
    doc.text('_________________________', margin, pageHeight - margin - 12);
    doc.text(formData.party1 || '', margin, pageHeight - margin - 5);
    
    doc.text('_________________________', pageWidth - margin - 60, pageHeight - margin - 12);
    doc.text(formData.party2 || '', pageWidth - margin - 60, pageHeight - margin - 5);
}

function generateLetterPDF(doc, formData, colors) {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    
    // Business info
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(colors.text[0], colors.text[1], colors.text[2]);
    doc.text(formData.businessName || '', margin, margin + 20);
    doc.text(formData.businessAddress || '', margin, margin + 28);
    doc.text(formData.letterDate ? formatDate(formData.letterDate) : '', pageWidth - margin - 40, margin + 28, { align: 'right' });
    
    // Recipient
    let currentY = margin + 45;
    doc.text('A quien corresponda:', margin, currentY);
    currentY += 10;
    doc.text(formData.recipient || '', margin, currentY);
    if (formData.recipientCompany) {
        currentY += 8;
        doc.text(formData.recipientCompany || '', margin, currentY);
    }
    
    currentY += 15;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.text('Asunto: ' + (formData.subject || ''), margin, currentY);
    
    currentY += 15;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(colors.text[0], colors.text[1], colors.text[2]);
    
    const splitContent = doc.splitTextToSize(formData.content || '', pageWidth - 2 * margin);
    doc.text(splitContent, margin, currentY);
    const contentHeight = doc.getTextDimensions(splitContent).h;
    currentY += contentHeight;
    
    // Closing
    currentY += 20;
    doc.text(formData.closing || 'Atentamente,', margin, currentY);
    currentY += 15;
    doc.text(formData.signer || '', margin, currentY);
}

function generateCertificatePDF(doc, formData, colors) {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    
    // Border
    doc.setDrawColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.setLineWidth(1);
    doc.rect(margin, margin, pageWidth - 2 * margin, pageHeight - 2 * margin);
    
    // Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.text(formData.businessName || '', pageWidth / 2, margin + 20, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.text(formData.businessAddress || '', pageWidth / 2, margin + 30, { align: 'center' });
    
    doc.setFontSize(20);
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.text(formData.title || 'CERTIFICADO', pageWidth / 2, margin + 50, { align: 'center' });
    
    doc.setFontSize(14);
    doc.setTextColor(colors.text[0], colors.text[1], colors.text[2]);
    doc.text('N°: ' + (formData.number || ''), pageWidth / 2, margin + 65, { align: 'center' });
    
    // Content
    doc.setFontSize(12);
    let currentY = margin + 90;
    doc.text('HACE CONSTAR QUE:', pageWidth / 2, currentY, { align: 'center' });
    currentY += 15;
    
    const recipientText = 'El(la) señor(a) ' + (formData.recipient || '') +
                          (formData.recipientId ? ' con DNI/RUC ' + formData.recipientId : '') +
                          '. ' + (formData.description || '');
    const splitText = doc.splitTextToSize(recipientText, pageWidth - 2 * margin);
    doc.text(splitText, margin + 10, currentY);
    currentY += doc.getTextDimensions(splitText).h + 10;
    
    // Footer
    doc.setFontSize(10);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.text('Huancayo, ' + formatDate(formData.date) || '', pageWidth / 2, pageHeight - margin - 30, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.text(formData.businessName || '', pageWidth / 2, pageHeight - margin - 15, { align: 'center' });
}

// ========== PREVIEW ==========
function showPDFPreview(doc, docType, formData) {
    // Show results section
    toolResults.classList.remove('hidden');
    resultsPreview.innerHTML = '';
    resultsActions.innerHTML = '';
    
    // Create iframe for preview
    const iframe = document.createElement('iframe');
    iframe.className = 'document-preview';
    
    // Get PDF as blob URL
    const blob = doc.output('blob');
    const blobUrl = URL.createObjectURL(blob);
    iframe.src = blobUrl;
    resultsPreview.appendChild(iframe);
    
    // Create actions
    const downloadBtn = document.createElement('button');
    downloadBtn.className = 'btn btn-primary';
    downloadBtn.innerHTML = '<i class="fas fa-download"></i> Descargar PDF';
    downloadBtn.onclick = function() {
        doc.save(getDocumentFileName(docType, formData));
        showNotification('success', 'Éxito', 'Documento descargado correctamente.');
    };
    resultsActions.appendChild(downloadBtn);
    
    const newDocBtn = document.createElement('button');
    newDocBtn.className = 'btn btn-ghost';
    newDocBtn.innerHTML = '<i class="fas fa-plus"></i> Nuevo Documento';
    newDocBtn.onclick = function() {
        resetForm();
    };
    resultsActions.appendChild(newDocBtn);
    
    // Scroll to results
    toolResults.scrollIntoView({ behavior: 'smooth' });
    
    // Clean up blob URL after a delay
    setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
    }, 10000);
}

function getDocumentFileName(docType, formData) {
    const names = {
        cotizacion: 'COT_' + (formData.docNumber || '001'),
        proforma: 'PROF_' + (formData.docNumber || '001'),
        'orden-servicio': 'OS_' + (formData.number || '001'),
        contrato: 'CON_' + (formData.number || '001'),
        carta: 'CARTA_' + formatDateForFile(formData.letterDate || new Date().toISOString().split('T')[0]),
        certificado: 'CERT_' + (formData.number || '001')
    };
    return names[docType] + '.pdf';
}

function resetForm() {
    selectedDocType = null;
    
    const allOptions = document.querySelectorAll('.doc-type-card');
    allOptions.forEach(option => {
        option.classList.remove('selected');
    });
    
    documentForm.innerHTML = '<p class="form-placeholder">Selecciona un tipo de documento para empezar.</p>';
    
    toolResults.classList.add('hidden');
}

// ========== UTILITY FUNCTIONS ==========
function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
}

function formatDateForFile(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${year}${month}${day}`;
}

function formatCurrency(amount) {
    if (amount === null || amount === undefined || isNaN(amount)) return 'S/ 0.00';
    return 'S/ ' + parseFloat(amount).toFixed(2);
}

// ========== CONSOLE MESSAGE ==========
console.log('%c DOCUPRO ', 'background: linear-gradient(45deg, #8A2BE2, #00E5FF); color: #000; font-size: 20px; font-weight: bold; padding: 10px 20px; border-radius: 5px;');
console.log('%c Generador Inteligente de Documentos Empresariales ', 'color: #8A2BE2; font-size: 12px;');
console.log('%c Crea cotizaciones, proformas, órdenes de servicio y más ', 'color: #00E5FF; font-size: 10px;');
