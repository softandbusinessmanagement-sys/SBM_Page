(function () {
    'use strict';

    const Core = window.PDFMasterCore;
    const MAX_TOTAL_BYTES = 100 * 1024 * 1024;
    const MAX_PAGES_FOR_EXPORT = 100;
    const MAX_PAGES_FOR_ORGANIZING = 200;
    const PDFJS_WORKER = '../../assets/vendor/pdfjs/pdf.worker.min.js';
    const TOOL_GROUPS = [
        {
            label: 'ORGANIZAR PDF',
            tools: [
                { id: 'merge', title: 'Unir PDF', description: 'Combina varios documentos en un solo archivo.', icon: 'fa-object-group', category: 'Organizar' },
                { id: 'split', title: 'Dividir PDF', description: 'Separa un archivo en documentos por rango.', icon: 'fa-scissors', category: 'Organizar' },
                { id: 'extract', title: 'Extraer páginas', description: 'Crea un PDF con las páginas que necesitas.', icon: 'fa-file-export', category: 'Organizar' },
                { id: 'organize', title: 'Organizar páginas', description: 'Reordena, rota o elimina páginas.', icon: 'fa-table-cells-large', category: 'Organizar' },
                { id: 'rotate', title: 'Rotar PDF', description: 'Gira páginas seleccionadas o el documento completo.', icon: 'fa-rotate', category: 'Organizar' },
            ],
        },
        {
            label: 'CONVERTIR PDF',
            tools: [
                { id: 'images-to-pdf', title: 'Imágenes a PDF', description: 'Convierte fotos y capturas en un documento PDF.', icon: 'fa-images', category: 'Convertir' },
                { id: 'pdf-to-images', title: 'PDF a imágenes', description: 'Exporta todas las páginas como PNG.', icon: 'fa-file-image', category: 'Convertir' },
                { id: 'pdf-to-text', title: 'Extraer texto', description: 'Guarda el texto seleccionable en un archivo TXT.', icon: 'fa-file-lines', category: 'Convertir' },
                { id: 'pdf-to-word', title: 'PDF a Word', description: 'Crea un documento DOCX editable desde texto extraíble.', icon: 'fa-file-word', category: 'Convertir' },
            ],
        },
        {
            label: 'EDITAR PDF',
            tools: [
                { id: 'watermark', title: 'Marca de agua', description: 'Añade una marca de texto a cada página.', icon: 'fa-stamp', category: 'Editar' },
                { id: 'page-numbers', title: 'Numerar páginas', description: 'Agrega numeración en la parte inferior.', icon: 'fa-list-ol', category: 'Editar' },
                { id: 'signature', title: 'Firma visible', description: 'Dibuja e inserta una firma manuscrita.', icon: 'fa-signature', category: 'Editar' },
                { id: 'optimize', title: 'Optimizar PDF', description: 'Reescribe la estructura del documento.', icon: 'fa-wand-magic-sparkles', category: 'Editar' },
            ],
        },
    ];
    const TOOLS = TOOL_GROUPS.flatMap((group) => group.tools);
    const QUICK_TOOL_IDS = ['merge', 'organize', 'pdf-to-images', 'images-to-pdf'];
    const state = {
        activeTool: null,
        files: [],
        images: [],
        pageItems: [],
        dragPageIndex: null,
        searchTerm: '',
    };

    const elements = {
        home: document.getElementById('pmHome'),
        studio: document.getElementById('pmStudio'),
        nav: document.getElementById('pmToolNav'),
        search: document.getElementById('pmSearch'),
        quickTools: document.getElementById('pmQuickTools'),
        allTools: document.getElementById('pmAllTools'),
        toolCount: document.getElementById('pmToolCount'),
        noResults: document.getElementById('pmNoSearchResults'),
        title: document.getElementById('pmStudioTitle'),
        category: document.getElementById('pmStudioCategory'),
        icon: document.getElementById('pmStudioIcon'),
        description: document.getElementById('pmStudioDescription'),
        form: document.getElementById('pmToolForm'),
        dropzone: document.getElementById('pmDropzone'),
        fileInput: document.getElementById('pmFileInput'),
        fileHint: document.getElementById('pmFileHint'),
        fileList: document.getElementById('pmFileList'),
        fileCount: document.getElementById('pmFileCount'),
        clearFiles: document.getElementById('pmClearFiles'),
        status: document.getElementById('pmStatus'),
        toastRegion: document.getElementById('pmToastRegion'),
        sidebar: document.querySelector('.pm-sidebar'),
    };

    function renderToolCards() {
        elements.nav.innerHTML = TOOL_GROUPS.map((group) => `
            <div class="pm-nav-label">${group.label}</div>
            ${group.tools.map((tool) => `
                <button class="pm-nav-item" type="button" data-open-tool="${tool.id}">
                    <i class="fa-solid ${tool.icon}" aria-hidden="true"></i><span>${tool.title}</span>
                </button>
            `).join('')}
        `).join('');

        elements.quickTools.innerHTML = QUICK_TOOL_IDS.map((id) => {
            const tool = getTool(id);
            return `
                <button class="pm-quick-card" type="button" data-open-tool="${tool.id}">
                    <span class="pm-quick-icon"><i class="fa-solid ${tool.icon}" aria-hidden="true"></i></span>
                    <strong>${tool.title}</strong><span>${tool.description}</span>
                </button>
            `;
        }).join('');

        elements.allTools.innerHTML = TOOLS.map((tool) => `
            <button class="pm-tool-card" type="button" data-tool-card="${tool.id}" data-search="${`${tool.title} ${tool.description} ${tool.category}`.toLocaleLowerCase('es')}">
                <span class="pm-tool-card-icon"><i class="fa-solid ${tool.icon}" aria-hidden="true"></i></span>
                <strong>${tool.title}</strong><p>${tool.description}</p>
            </button>
        `).join('');
        elements.toolCount.textContent = `${TOOLS.length} herramientas disponibles`;
    }

    function getTool(id) {
        const tool = TOOLS.find((item) => item.id === id);
        if (!tool) {
            throw new Error('No encontramos esa herramienta.');
        }
        return tool;
    }

    function toolForm(toolId) {
        const forms = {
            merge: `
                <h2>Combina tus documentos</h2>
                <p class="pm-form-description">Añade dos o más PDF. El orden de la lista de archivos define el orden de las páginas en el documento final.</p>
                <div class="pm-actions"><button class="pm-primary-button" type="button" data-action="merge"><i class="fa-solid fa-object-group"></i> Unir PDF</button></div>
            `,
            split: `
                <h2>Divide un documento</h2>
                <p class="pm-form-description">Cada grupo genera un PDF independiente y todos los resultados se descargan juntos en un ZIP.</p>
                <div class="pm-form-group"><label for="pmPageGroups">Grupos de páginas</label><input class="pm-input" id="pmPageGroups" maxlength="4000" placeholder="Ejemplo: 1-3; 4-6; 7" autocomplete="off"><span class="pm-field-hint">Usa coma para páginas dentro de un grupo y punto y coma para separar documentos. Máximo 100 archivos.</span></div>
                <div class="pm-actions"><button class="pm-primary-button" type="button" data-action="split"><i class="fa-solid fa-scissors"></i> Dividir y descargar ZIP</button></div>
            `,
            extract: `
                <h2>Extrae las páginas necesarias</h2>
                <p class="pm-form-description">El nuevo PDF mantiene el orden que indiques. Ejemplo: 1-3, 5, 8-10.</p>
                <div class="pm-form-group"><label for="pmPageRange">Páginas que quieres conservar</label><input class="pm-input" id="pmPageRange" maxlength="4000" placeholder="1-3, 5, 8-10" autocomplete="off"></div>
                <div class="pm-actions"><button class="pm-primary-button" type="button" data-action="extract"><i class="fa-solid fa-file-export"></i> Extraer páginas</button></div>
            `,
            organize: `
                <h2>Vista de páginas</h2>
                <p class="pm-form-description">Carga un PDF para ver sus páginas. Arrastra para reordenar; usa los controles para girar o quitar una página. Las páginas marcadas para quitar no se incluirán.</p>
                <div id="pmPageGrid" class="pm-page-grid" aria-live="polite"></div>
                <div class="pm-actions"><button class="pm-secondary-button" type="button" data-action="load-pages"><i class="fa-solid fa-eye"></i> Cargar vista previa</button><button class="pm-primary-button" type="button" data-action="save-pages"><i class="fa-solid fa-download"></i> Guardar PDF organizado</button></div>
            `,
            rotate: `
                <h2>Gira las páginas del documento</h2>
                <p class="pm-form-description">Selecciona páginas concretas o deja el campo vacío para girar todas.</p>
                <div class="pm-form-row">
                    <div class="pm-form-group"><label for="pmRotateRange">Páginas (opcional)</label><input class="pm-input" id="pmRotateRange" placeholder="Todas las páginas"></div>
                    <div class="pm-form-group"><label for="pmRotateAngle">Rotación</label><select class="pm-select" id="pmRotateAngle"><option value="90">90° a la derecha</option><option value="180">180°</option><option value="270">90° a la izquierda</option></select></div>
                </div>
                <div class="pm-actions"><button class="pm-primary-button" type="button" data-action="rotate"><i class="fa-solid fa-rotate"></i> Rotar y descargar</button></div>
            `,
            'images-to-pdf': `
                <h2>Convierte imágenes a PDF</h2>
                <p class="pm-form-description">Cada imagen se ajusta a una página conservando su proporción. El orden seleccionado será el orden del PDF.</p>
                <div class="pm-form-group"><label for="pmImagePageSize">Tamaño de página</label><select class="pm-select" id="pmImagePageSize"><option value="fit">Ajustar cada página a la imagen</option><option value="a4">A4 vertical</option><option value="letter">Carta vertical</option></select></div>
                <div class="pm-actions"><button class="pm-primary-button" type="button" data-action="images-to-pdf"><i class="fa-solid fa-file-pdf"></i> Crear PDF</button></div>
            `,
            'pdf-to-images': `
                <h2>Exporta las páginas como imágenes</h2>
                <p class="pm-form-description">Genera un PNG por página y los agrupa en un archivo ZIP. Una mayor resolución produce imágenes más pesadas.</p>
                <div class="pm-form-group"><label for="pmImageScale">Resolución de salida</label><select class="pm-select" id="pmImageScale"><option value="1.25">Estándar · más ligero</option><option value="2">Alta · recomendado</option><option value="3">Muy alta · archivos pesados</option></select></div>
                <div class="pm-actions"><button class="pm-primary-button" type="button" data-action="pdf-to-images"><i class="fa-solid fa-file-image"></i> Convertir a PNG</button></div>
            `,
            'pdf-to-text': `
                <h2>Extrae texto del PDF</h2>
                <p class="pm-form-description">Extrae texto seleccionable página por página y lo guarda como TXT. No ejecuta OCR en documentos escaneados.</p>
                <div class="pm-actions"><button class="pm-primary-button" type="button" data-action="pdf-to-text"><i class="fa-solid fa-file-lines"></i> Extraer y descargar texto</button></div>
            `,
            'pdf-to-word': `
                <h2>Convierte a un documento Word</h2>
                <p class="pm-form-description">Crea un archivo DOCX editable con el texto extraíble y separadores por página. No reconstruye el diseño original ni aplica OCR a documentos escaneados.</p>
                <div class="pm-actions"><button class="pm-primary-button" type="button" data-action="pdf-to-word"><i class="fa-solid fa-file-word"></i> Convertir a Word</button></div>
            `,
            watermark: `
                <h2>Añade una marca de agua</h2>
                <p class="pm-form-description">Inserta texto semitransparente en diagonal sobre cada página.</p>
                <div class="pm-form-group"><label for="pmWatermarkText">Texto de la marca</label><input class="pm-input" id="pmWatermarkText" maxlength="80" placeholder="BORRADOR"></div>
                <div class="pm-form-row">
                    <div class="pm-form-group"><label for="pmWatermarkColor">Color</label><input class="pm-input" id="pmWatermarkColor" type="color" value="#d84a4a"></div>
                    <div class="pm-form-group"><label for="pmWatermarkOpacity">Opacidad · <span id="pmOpacityValue">25%</span></label><input class="pm-input" id="pmWatermarkOpacity" type="range" min="5" max="70" value="25"></div>
                </div>
                <div class="pm-actions"><button class="pm-primary-button" type="button" data-action="watermark"><i class="fa-solid fa-stamp"></i> Aplicar marca de agua</button></div>
            `,
            'page-numbers': `
                <h2>Numera las páginas</h2>
                <p class="pm-form-description">Añade números en el pie de página sin alterar el contenido existente.</p>
                <div class="pm-form-row">
                    <div class="pm-form-group"><label for="pmNumberStart">Empezar en</label><input class="pm-input" id="pmNumberStart" type="number" min="1" max="99999" value="1"></div>
                    <div class="pm-form-group"><label for="pmNumberFormat">Formato</label><select class="pm-select" id="pmNumberFormat"><option value="plain">1</option><option value="of">1 / 12</option><option value="page">Página 1</option></select></div>
                </div>
                <div class="pm-actions"><button class="pm-primary-button" type="button" data-action="page-numbers"><i class="fa-solid fa-list-ol"></i> Numerar y descargar</button></div>
            `,
            signature: `
                <h2>Dibuja tu firma visible</h2>
                <p class="pm-form-description">Dibuja con el ratón, el lápiz o el dedo. Se inserta como imagen en la parte inferior derecha de cada página. No es una firma digital certificada.</p>
                <div class="pm-form-group"><label for="pmSignatureCanvas">Área de firma</label><canvas id="pmSignatureCanvas" class="pm-signature-pad" aria-label="Dibuja tu firma en esta área"></canvas></div>
                <div class="pm-actions"><button class="pm-secondary-button" type="button" data-action="clear-signature"><i class="fa-solid fa-eraser"></i> Borrar firma</button><button class="pm-primary-button" type="button" data-action="signature"><i class="fa-solid fa-signature"></i> Aplicar firma visible</button></div>
            `,
            optimize: `
                <h2>Guarda una copia optimizada</h2>
                <p class="pm-form-description">Reescribe la estructura interna del PDF con object streams. El resultado depende del contenido y puede no reducir el tamaño; no se degrada deliberadamente la calidad del documento.</p>
                <div class="pm-actions"><button class="pm-primary-button" type="button" data-action="optimize"><i class="fa-solid fa-wand-magic-sparkles"></i> Optimizar estructura</button></div>
            `,
        };
        return forms[toolId] || '';
    }

    function bindEvents() {
        document.addEventListener('click', (event) => {
            const openButton = event.target.closest('[data-open-tool]');
            if (openButton) {
                openTool(openButton.dataset.openTool);
                return;
            }
            const actionButton = event.target.closest('[data-action]');
            if (actionButton && elements.form.contains(actionButton)) {
                runAction(actionButton.dataset.action, actionButton);
            }
        });

        document.getElementById('pmBackHome').addEventListener('click', showHome);
        document.getElementById('pmMobileMenu').addEventListener('click', () => {
            elements.sidebar.classList.toggle('is-open');
        });
        elements.search.addEventListener('input', () => {
            state.searchTerm = elements.search.value.trim().toLocaleLowerCase('es');
            filterTools();
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
                event.preventDefault();
                elements.search.focus();
            }
            if (event.key === 'Escape') {
                elements.sidebar.classList.remove('is-open');
                if (!elements.studio.hidden) {
                    showHome();
                }
            }
        });

        elements.dropzone.addEventListener('click', () => elements.fileInput.click());
        elements.dropzone.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                elements.fileInput.click();
            }
        });
        elements.fileInput.addEventListener('change', () => {
            addFiles(elements.fileInput.files);
            elements.fileInput.value = '';
        });
        elements.dropzone.addEventListener('dragover', (event) => {
            event.preventDefault();
            elements.dropzone.classList.add('is-dragging');
        });
        elements.dropzone.addEventListener('dragleave', (event) => {
            if (!elements.dropzone.contains(event.relatedTarget)) {
                elements.dropzone.classList.remove('is-dragging');
            }
        });
        elements.dropzone.addEventListener('drop', (event) => {
            event.preventDefault();
            elements.dropzone.classList.remove('is-dragging');
            addFiles(event.dataTransfer.files);
        });
        elements.fileList.addEventListener('click', (event) => {
            const button = event.target.closest('[data-remove-file]');
            if (button) {
                removeFile(Number(button.dataset.removeFile));
            }
        });
        elements.clearFiles.addEventListener('click', clearFiles);
        elements.form.addEventListener('input', (event) => {
            if (event.target.id === 'pmWatermarkOpacity') {
                document.getElementById('pmOpacityValue').textContent = `${event.target.value}%`;
            }
        });
        elements.form.addEventListener('click', handlePageControl);
        elements.form.addEventListener('dragstart', handlePageDragStart);
        elements.form.addEventListener('dragover', handlePageDragOver);
        elements.form.addEventListener('dragleave', handlePageDragLeave);
        elements.form.addEventListener('drop', handlePageDrop);
        elements.form.addEventListener('dragend', handlePageDragEnd);
    }

    function filterTools() {
        let visibleCount = 0;
        elements.allTools.querySelectorAll('[data-tool-card]').forEach((card) => {
            const visible = !state.searchTerm || card.dataset.search.includes(state.searchTerm);
            card.hidden = !visible;
            if (visible) visibleCount += 1;
        });
        elements.noResults.hidden = visibleCount > 0;
        elements.toolCount.textContent = state.searchTerm ? `${visibleCount} resultados` : `${TOOLS.length} herramientas disponibles`;
    }

    function openTool(toolId) {
        const tool = getTool(toolId);
        if (toolId === 'images-to-pdf') {
            state.files = [];
        } else {
            state.images = [];
            if (toolId !== 'merge' && state.files.length > 1) {
                state.files = state.files.slice(0, 1);
            }
        }
        state.activeTool = toolId;
        state.pageItems = [];
        elements.home.hidden = true;
        elements.studio.hidden = false;
        elements.title.textContent = tool.title;
        elements.category.textContent = tool.category.toUpperCase();
        elements.icon.innerHTML = `<i class="fa-solid ${tool.icon}" aria-hidden="true"></i>`;
        elements.description.textContent = tool.description;
        elements.form.innerHTML = toolForm(toolId);
        elements.fileHint.textContent = toolId === 'images-to-pdf'
            ? 'JPG, PNG o WebP · hasta 100 MB en total'
            : 'PDF · hasta 100 MB en total';
        elements.fileInput.accept = toolId === 'images-to-pdf' ? 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp' : '.pdf,application/pdf';
        elements.fileInput.multiple = toolId === 'merge' || toolId === 'images-to-pdf';
        elements.sidebar.classList.remove('is-open');
        document.querySelectorAll('.pm-nav-item').forEach((button) => {
            button.classList.toggle('active', button.dataset.openTool === toolId);
        });
        renderFiles();
        if (toolId === 'signature') {
            initializeSignaturePad();
        }
        if (toolId === 'organize') {
            renderPageItems();
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function showHome() {
        elements.studio.hidden = true;
        elements.home.hidden = false;
        document.querySelectorAll('.pm-nav-item').forEach((button) => button.classList.remove('active'));
        state.activeTool = null;
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function clearStatus() {
        elements.status.hidden = true;
        elements.status.className = 'pm-status';
        elements.status.textContent = '';
    }

    function showStatus(message, kind = 'info', progress = null) {
        elements.status.hidden = false;
        elements.status.className = `pm-status${kind === 'error' ? ' is-error' : kind === 'success' ? ' is-success' : ''}`;
        elements.status.replaceChildren(document.createTextNode(message));
        if (progress !== null) {
            const track = document.createElement('div');
            track.className = 'pm-progress';
            const bar = document.createElement('span');
            bar.style.width = `${Math.max(0, Math.min(100, progress))}%`;
            track.append(bar);
            elements.status.append(track);
        }
    }

    function toast(message, isError = false) {
        const item = document.createElement('div');
        item.className = `pm-toast${isError ? ' is-error' : ''}`;
        item.textContent = message;
        elements.toastRegion.append(item);
        window.setTimeout(() => item.remove(), 4800);
    }

    function renderFiles() {
        const files = state.activeTool === 'images-to-pdf' ? state.images : state.files;
        elements.fileCount.textContent = String(files.length);
        elements.fileList.replaceChildren();
        files.forEach((file, index) => {
            const row = document.createElement('div');
            row.className = 'pm-file-row';
            const icon = document.createElement('span');
            icon.className = 'pm-file-icon';
            icon.innerHTML = `<i class="fa-solid ${state.activeTool === 'images-to-pdf' ? 'fa-image' : 'fa-file-pdf'}" aria-hidden="true"></i>`;
            const metadata = document.createElement('span');
            metadata.className = 'pm-file-meta';
            const name = document.createElement('strong');
            name.textContent = file.name;
            const size = document.createElement('span');
            size.textContent = Core.formatBytes(file.size);
            metadata.append(name, size);
            const reorder = document.createElement('span');
            reorder.className = 'pm-file-order';
            const moveUp = document.createElement('button');
            moveUp.type = 'button';
            moveUp.setAttribute('aria-label', `Mover ${file.name} hacia arriba`);
            moveUp.disabled = index === 0;
            moveUp.innerHTML = '<i class="fa-solid fa-chevron-up" aria-hidden="true"></i>';
            moveUp.addEventListener('click', () => moveFile(index, -1));
            const moveDown = document.createElement('button');
            moveDown.type = 'button';
            moveDown.setAttribute('aria-label', `Mover ${file.name} hacia abajo`);
            moveDown.disabled = index === files.length - 1;
            moveDown.innerHTML = '<i class="fa-solid fa-chevron-down" aria-hidden="true"></i>';
            moveDown.addEventListener('click', () => moveFile(index, 1));
            reorder.append(moveUp, moveDown);
            const remove = document.createElement('button');
            remove.className = 'pm-file-remove';
            remove.type = 'button';
            remove.dataset.removeFile = String(index);
            remove.setAttribute('aria-label', `Quitar ${file.name}`);
            remove.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';
            row.append(icon, metadata, reorder, remove);
            elements.fileList.append(row);
        });
        elements.clearFiles.hidden = files.length === 0;
    }

    async function addFiles(fileList) {
        if (!fileList || !fileList.length || !state.activeTool) return;
        const target = state.activeTool === 'images-to-pdf' ? state.images : state.files;
        const candidates = [...fileList];
        const valid = [];
        for (const file of candidates) {
            if (state.activeTool === 'images-to-pdf') {
                if (!/^image\/(jpeg|png|webp)$/.test(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
                    toast(`"${file.name}" no es una imagen JPG, PNG o WebP compatible.`, true);
                } else {
                    valid.push(file);
                }
            } else if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
                toast(`"${file.name}" no parece ser un archivo PDF.`, true);
            } else {
                try {
                    const header = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
                    if (!new TextDecoder().decode(header).includes('%PDF-')) {
                        toast(`"${file.name}" no tiene una cabecera PDF válida.`, true);
                    } else {
                        valid.push(file);
                    }
                } catch (error) {
                    console.error('No se pudo leer el archivo seleccionado:', error);
                    toast(`No se pudo leer "${file.name}".`, true);
                }
            }
        }

        const multipleAllowed = ['merge', 'images-to-pdf'].includes(state.activeTool);
        if (!multipleAllowed && valid.length > 1) {
            toast('Esta herramienta procesa un documento a la vez. Selecciona un solo archivo.', true);
            return;
        }
        const replacingSingle = !multipleAllowed && valid.length === 1;
        const existingFiles = [...state.files, ...state.images]
            .filter((file) => !replacingSingle || !target.includes(file));
        const existingSize = existingFiles.reduce((total, file) => total + file.size, 0);
        const accepted = [];
        let totalSize = existingSize;
        for (const file of valid) {
            if (totalSize + file.size > MAX_TOTAL_BYTES) {
                toast('El total de archivos no puede superar 100 MB en una sesión del navegador.', true);
                continue;
            }
            if (target.some((selected) => selected.name === file.name && selected.size === file.size && selected.lastModified === file.lastModified)) {
                continue;
            }
            accepted.push(file);
            totalSize += file.size;
        }

        if (replacingSingle) {
            if (accepted.length) target.splice(0, target.length, accepted[0]);
        } else {
            target.push(...accepted);
        }
        renderFiles();
        clearStatus();
    }

    function removeFile(index) {
        const target = state.activeTool === 'images-to-pdf' ? state.images : state.files;
        target.splice(index, 1);
        if (state.activeTool === 'organize') {
            state.pageItems = [];
            renderPageItems();
        }
        renderFiles();
        clearStatus();
    }

    function moveFile(index, direction) {
        const files = state.activeTool === 'images-to-pdf' ? state.images : state.files;
        const destination = index + direction;
        if (destination < 0 || destination >= files.length) return;
        [files[index], files[destination]] = [files[destination], files[index]];
        renderFiles();
    }

    function clearFiles() {
        if (state.activeTool === 'images-to-pdf') {
            state.images = [];
        } else {
            state.files = [];
        }
        state.pageItems = [];
        renderFiles();
        renderPageItems();
        clearStatus();
    }

    function requireFiles({ minimum = 1, images = false } = {}) {
        const files = images ? state.images : state.files;
        if (files.length < minimum) {
            throw new Error(images ? 'Selecciona al menos una imagen.' : minimum > 1 ? `Selecciona al menos ${minimum} archivos PDF.` : 'Selecciona un archivo PDF.');
        }
        return files;
    }

    async function loadPdf(file, options = {}) {
        if (!window.PDFLib) {
            throw new Error('No se pudo cargar el procesador PDF local. Recarga la página e inténtalo otra vez.');
        }
        try {
            return await PDFLib.PDFDocument.load(await file.arrayBuffer(), {
                ignoreEncryption: false,
                updateMetadata: false,
                ...options,
            });
        } catch (error) {
            if (error?.name === 'PasswordException' || /encrypt|password/i.test(error?.message || '')) {
                throw new Error('Este PDF está protegido con contraseña. No se puede editar sin desbloquearlo primero.');
            }
            throw new Error('No se pudo abrir el PDF. Puede estar dañado, cifrado o tener una estructura no compatible.');
        }
    }

    function downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.hidden = true;
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    }

    function downloadPdf(bytes, filename) {
        downloadBlob(new Blob([bytes], { type: 'application/pdf' }), filename);
    }

    function outputName(suffix, originalName = null) {
        const stem = Core.safeFileStem(originalName || state.files[0]?.name || 'documento');
        return `${stem}-${suffix}.pdf`;
    }

    function zipBlob(zip) {
        return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 4 } });
    }

    function requireLibraries(names) {
        for (const [name, value] of Object.entries(names)) {
            if (!value) {
                throw new Error(`No se pudo cargar ${name} desde los recursos locales. Recarga la página e inténtalo otra vez.`);
            }
        }
    }

    function selectedPageIndices(input, pageCount, allowEmpty = false) {
        const value = input.trim();
        if (!value && allowEmpty) {
            return Array.from({ length: pageCount }, (_, index) => index + 1);
        }
        return Core.parsePageRanges(value, pageCount);
    }

    async function runAction(action, button) {
        clearStatus();
        const originalMarkup = button.innerHTML;
        button.disabled = true;
        button.innerHTML = '<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Procesando…';
        try {
            switch (action) {
                case 'merge': await mergePdfs(); break;
                case 'split': await splitPdf(); break;
                case 'extract': await extractPages(); break;
                case 'load-pages': await loadPagePreviews(); break;
                case 'save-pages': await saveOrganizedPdf(); break;
                case 'rotate': await rotatePages(); break;
                case 'images-to-pdf': await imagesToPdf(); break;
                case 'pdf-to-images': await pdfToImages(); break;
                case 'pdf-to-text': await pdfToText(); break;
                case 'pdf-to-word': await pdfToWord(); break;
                case 'watermark': await addWatermark(); break;
                case 'page-numbers': await addPageNumbers(); break;
                case 'signature': await addSignature(); break;
                case 'clear-signature': clearSignature(); break;
                case 'optimize': await optimizePdf(); break;
                default: throw new Error('Esta operación aún no está disponible.');
            }
        } catch (error) {
            console.error(`Error en PDFMASTER (${action}):`, error);
            const message = error instanceof Error ? error.message : 'Ocurrió un error inesperado al procesar el archivo.';
            showStatus(message, 'error');
        } finally {
            button.disabled = false;
            if (button.isConnected) button.innerHTML = originalMarkup;
        }
    }

    async function mergePdfs() {
        const files = requireFiles({ minimum: 2 });
        requireLibraries({ 'PDF-Lib': window.PDFLib });
        const output = await PDFLib.PDFDocument.create();
        for (let index = 0; index < files.length; index += 1) {
            showStatus(`Añadiendo documento ${index + 1} de ${files.length}…`, 'info', ((index + 1) / files.length) * 80);
            const source = await loadPdf(files[index]);
            const copiedPages = await output.copyPages(source, source.getPageIndices());
            copiedPages.forEach((page) => output.addPage(page));
        }
        downloadPdf(await output.save({ useObjectStreams: true }), 'documentos-unidos.pdf');
        showStatus(`Se unieron ${files.length} documentos correctamente.`, 'success', 100);
        toast('PDF combinado y descargado.');
    }

    async function createPdfFromPages(source, pages) {
        const output = await PDFLib.PDFDocument.create();
        const copied = await output.copyPages(source, pages.map((page) => page - 1));
        copied.forEach((page) => output.addPage(page));
        return output.save({ useObjectStreams: true });
    }

    async function splitPdf() {
        const [file] = requireFiles();
        requireLibraries({ 'PDF-Lib': window.PDFLib, JSZip: window.JSZip });
        const source = await loadPdf(file);
        const groups = Core.splitPageGroups(document.getElementById('pmPageGroups').value, source.getPageCount());
        if (groups.length > MAX_PAGES_FOR_EXPORT) {
            throw new Error(`Puedes crear hasta ${MAX_PAGES_FOR_EXPORT} documentos por operación.`);
        }
        const zip = new JSZip();
        const stem = Core.safeFileStem(file.name);
        for (let index = 0; index < groups.length; index += 1) {
            showStatus(`Creando documento ${index + 1} de ${groups.length}…`, 'info', ((index + 1) / groups.length) * 85);
            const bytes = await createPdfFromPages(source, groups[index]);
            zip.file(`${stem}-parte-${index + 1}.pdf`, bytes);
        }
        downloadBlob(await zipBlob(zip), `${stem}-documentos.zip`);
        showStatus(`Se crearon ${groups.length} archivos PDF.`, 'success', 100);
    }

    async function extractPages() {
        const [file] = requireFiles();
        const source = await loadPdf(file);
        const pages = Core.parsePageRanges(document.getElementById('pmPageRange').value, source.getPageCount());
        downloadPdf(await createPdfFromPages(source, pages), outputName('paginas-extraidas'));
        const pageLabel = pages.length === 1 ? 'página' : 'páginas';
        showStatus(`Se extrajeron ${pages.length} ${pageLabel}.`, 'success', 100);
    }

    async function pdfJsDocument(file) {
        if (!window.pdfjsLib) {
            throw new Error('No se pudo cargar el visor PDF local. Recarga la página e inténtalo otra vez.');
        }
        pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
        try {
            return await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
        } catch (error) {
            if (error?.name === 'PasswordException') {
                throw new Error('Este PDF está protegido con contraseña y no se puede previsualizar.');
            }
            throw new Error('No se pudo abrir la vista previa de este PDF.');
        }
    }

    async function loadPagePreviews() {
        const [file] = requireFiles();
        requireLibraries({ 'PDF-Lib': window.PDFLib, 'PDF.js': window.pdfjsLib });
        const pdf = await pdfJsDocument(file);
        if (pdf.numPages > MAX_PAGES_FOR_ORGANIZING) {
            throw new Error(`La vista para organizar admite hasta ${MAX_PAGES_FOR_ORGANIZING} páginas a la vez. El resto de funciones puede procesar documentos más largos.`);
        }
        state.pageItems = Array.from({ length: pdf.numPages }, (_, index) => ({
            originalIndex: index,
            rotation: 0,
            deleted: false,
        }));
        const grid = document.getElementById('pmPageGrid');
        grid.replaceChildren();
        for (let index = 0; index < pdf.numPages; index += 1) {
            showStatus(`Preparando vista previa ${index + 1} de ${pdf.numPages}…`, 'info', ((index + 1) / pdf.numPages) * 100);
            const page = await pdf.getPage(index + 1);
            const viewport = page.getViewport({ scale: 0.32 });
            const canvas = document.createElement('canvas');
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            const context = canvas.getContext('2d', { alpha: false });
            if (!context) throw new Error('El navegador no pudo preparar la vista previa de las páginas.');
            await page.render({ canvasContext: context, viewport }).promise;
            state.pageItems[index].preview = canvas;
            grid.append(createPageCard(state.pageItems[index], index, canvas));
        }
        showStatus(`${pdf.numPages} páginas listas. Arrastra las miniaturas para cambiar el orden.`, 'success', 100);
    }

    function createPageCard(item, position, canvas = null) {
        const card = document.createElement('div');
        card.className = `pm-page-card${item.deleted ? ' is-removed' : ''}`;
        card.draggable = true;
        card.dataset.pagePosition = String(position);
        const thumb = document.createElement('div');
        thumb.className = 'pm-page-thumb';
        if (item.rotation) thumb.style.transform = `rotate(${item.rotation}deg)`;
        if (canvas) thumb.append(canvas);
        else thumb.textContent = `Página ${item.originalIndex + 1}`;
        const footer = document.createElement('div');
        footer.className = 'pm-page-card-footer';
        const number = document.createElement('span');
        number.textContent = item.deleted ? 'Se quitará' : `Página ${item.originalIndex + 1}${item.rotation ? ` · ${item.rotation}°` : ''}`;
        const buttons = document.createElement('span');
        buttons.className = 'pm-page-buttons';
        const rotate = document.createElement('button');
        rotate.type = 'button';
        rotate.dataset.pageAction = 'rotate';
        rotate.dataset.pagePosition = String(position);
        rotate.setAttribute('aria-label', `Girar página ${item.originalIndex + 1}`);
        rotate.innerHTML = '<i class="fa-solid fa-rotate-right" aria-hidden="true"></i>';
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.dataset.pageAction = 'remove';
        remove.dataset.pagePosition = String(position);
        remove.setAttribute('aria-label', `${item.deleted ? 'Restaurar' : 'Quitar'} página ${item.originalIndex + 1}`);
        remove.innerHTML = item.deleted
            ? '<i class="fa-solid fa-rotate-left" aria-hidden="true"></i>'
            : '<i class="fa-solid fa-trash-can" aria-hidden="true"></i>';
        buttons.append(rotate, remove);
        footer.append(number, buttons);
        card.append(thumb, footer);
        return card;
    }

    function renderPageItems() {
        const grid = document.getElementById('pmPageGrid');
        if (!grid) return;
        grid.replaceChildren();
        state.pageItems.forEach((item, index) => grid.append(createPageCard(item, index, item.preview)));
    }

    function handlePageControl(event) {
        const button = event.target.closest('[data-page-action]');
        if (!button) return;
        const item = state.pageItems[Number(button.dataset.pagePosition)];
        if (!item) return;
        if (button.dataset.pageAction === 'rotate') {
            item.rotation = (item.rotation + 90) % 360;
        } else {
            item.deleted = !item.deleted;
        }
        renderPageItems();
    }

    function handlePageDragStart(event) {
        const card = event.target.closest('.pm-page-card');
        if (!card) return;
        state.dragPageIndex = Number(card.dataset.pagePosition);
        event.dataTransfer.effectAllowed = 'move';
        card.classList.add('is-dragging');
    }

    function handlePageDragOver(event) {
        const card = event.target.closest('.pm-page-card');
        if (!card || state.dragPageIndex === null) return;
        event.preventDefault();
        document.querySelectorAll('.pm-page-card').forEach((item) => item.classList.remove('is-drop-target'));
        card.classList.add('is-drop-target');
    }

    function handlePageDragLeave(event) {
        const card = event.target.closest('.pm-page-card');
        if (card && !card.contains(event.relatedTarget)) card.classList.remove('is-drop-target');
    }

    function handlePageDrop(event) {
        const card = event.target.closest('.pm-page-card');
        if (!card || state.dragPageIndex === null) return;
        event.preventDefault();
        const destination = Number(card.dataset.pagePosition);
        if (destination !== state.dragPageIndex) {
            const [item] = state.pageItems.splice(state.dragPageIndex, 1);
            state.pageItems.splice(destination, 0, item);
            renderPageItems();
        }
        state.dragPageIndex = null;
    }

    function handlePageDragEnd() {
        state.dragPageIndex = null;
        document.querySelectorAll('.pm-page-card').forEach((item) => item.classList.remove('is-dragging', 'is-drop-target'));
    }

    async function saveOrganizedPdf() {
        const [file] = requireFiles();
        if (!state.pageItems.length) {
            throw new Error('Carga primero la vista previa de las páginas.');
        }
        const included = state.pageItems.filter((item) => !item.deleted);
        if (!included.length) throw new Error('El documento debe conservar al menos una página.');
        const source = await loadPdf(file);
        const output = await PDFLib.PDFDocument.create();
        for (const item of included) {
            const [page] = await output.copyPages(source, [item.originalIndex]);
            if (item.rotation) {
                page.setRotation(PDFLib.degrees((page.getRotation().angle + item.rotation) % 360));
            }
            output.addPage(page);
        }
        downloadPdf(await output.save({ useObjectStreams: true }), outputName('organizado'));
        const pageLabel = included.length === 1 ? 'página incluida' : 'páginas incluidas';
        const removedCount = state.pageItems.length - included.length;
        const removedLabel = removedCount ? `, ${removedCount} ${removedCount === 1 ? 'eliminada' : 'eliminadas'}` : '';
        showStatus(`Documento organizado: ${included.length} ${pageLabel}${removedLabel}.`, 'success', 100);
    }

    async function rotatePages() {
        const [file] = requireFiles();
        const source = await loadPdf(file);
        const angle = Number(document.getElementById('pmRotateAngle').value);
        const pages = selectedPageIndices(document.getElementById('pmRotateRange').value, source.getPageCount(), true);
        pages.forEach((pageNumber) => {
            const page = source.getPage(pageNumber - 1);
            page.setRotation(PDFLib.degrees((page.getRotation().angle + angle) % 360));
        });
        downloadPdf(await source.save({ useObjectStreams: true }), outputName('rotado'));
        showStatus(`Se rotaron ${pages.length} páginas ${angle}°.`, 'success', 100);
    }

    function canvasToBlob(canvas, type, quality) {
        return new Promise((resolve, reject) => {
            canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('No se pudo exportar la imagen generada.')), type, quality);
        });
    }

    async function loadImageForPdf(file) {
        const image = new Image();
        const url = URL.createObjectURL(file);
        try {
            await new Promise((resolve, reject) => {
                image.onload = resolve;
                image.onerror = () => reject(new Error(`No se pudo leer la imagen "${file.name}".`));
                image.src = url;
            });
            if (!image.naturalWidth || !image.naturalHeight) throw new Error(`La imagen "${file.name}" está vacía.`);
            const maxDimension = 3500;
            const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
            const context = canvas.getContext('2d', { alpha: false });
            if (!context) throw new Error('El navegador no pudo procesar la imagen.');
            context.fillStyle = '#ffffff';
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
            return { bytes: await jpegBlob.arrayBuffer(), width: canvas.width, height: canvas.height };
        } finally {
            URL.revokeObjectURL(url);
        }
    }

    async function imagesToPdf() {
        const files = requireFiles({ images: true });
        requireLibraries({ 'PDF-Lib': window.PDFLib });
        if (files.length > MAX_PAGES_FOR_EXPORT) throw new Error(`Puedes convertir hasta ${MAX_PAGES_FOR_EXPORT} imágenes por operación.`);
        const output = await PDFLib.PDFDocument.create();
        const size = document.getElementById('pmImagePageSize').value;
        const standardSizes = {
            a4: [595.28, 841.89],
            letter: [612, 792],
        };
        for (let index = 0; index < files.length; index += 1) {
            showStatus(`Procesando imagen ${index + 1} de ${files.length}…`, 'info', ((index + 1) / files.length) * 90);
            const image = await loadImageForPdf(files[index]);
            const embedded = await output.embedJpg(image.bytes);
            const pageSize = standardSizes[size];
            const scale = pageSize ? Math.min(pageSize[0] / image.width, pageSize[1] / image.height) : 72 / 96;
            const width = image.width * scale;
            const height = image.height * scale;
            const page = output.addPage(pageSize || [width, height]);
            page.drawImage(embedded, {
                x: (page.getWidth() - width) / 2,
                y: (page.getHeight() - height) / 2,
                width,
                height,
            });
        }
        downloadPdf(await output.save({ useObjectStreams: true }), 'imagenes-convertidas.pdf');
        showStatus(`Se convirtió ${files.length} ${files.length === 1 ? 'imagen' : 'imágenes'} a PDF.`, 'success', 100);
    }

    async function pdfToImages() {
        const [file] = requireFiles();
        requireLibraries({ 'PDF.js': window.pdfjsLib, JSZip: window.JSZip });
        const pdf = await pdfJsDocument(file);
        if (pdf.numPages > MAX_PAGES_FOR_EXPORT) throw new Error(`La exportación a PNG admite hasta ${MAX_PAGES_FOR_EXPORT} páginas por operación.`);
        const scale = Number(document.getElementById('pmImageScale').value);
        const zip = new JSZip();
        const folder = zip.folder(Core.safeFileStem(file.name));
        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
            showStatus(`Exportando página ${pageNumber} de ${pdf.numPages}…`, 'info', (pageNumber / pdf.numPages) * 85);
            const page = await pdf.getPage(pageNumber);
            const viewport = page.getViewport({ scale });
            const canvas = document.createElement('canvas');
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            const context = canvas.getContext('2d', { alpha: false });
            if (!context) throw new Error('El navegador no pudo preparar la imagen.');
            context.fillStyle = '#ffffff';
            context.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: context, viewport }).promise;
            const blob = await canvasToBlob(canvas, 'image/png');
            folder.file(`pagina-${String(pageNumber).padStart(3, '0')}.png`, blob);
            canvas.width = 0;
            canvas.height = 0;
        }
        downloadBlob(await zipBlob(zip), `${Core.safeFileStem(file.name)}-imagenes.zip`);
        showStatus(`Se exportaron ${pdf.numPages} páginas como imágenes PNG.`, 'success', 100);
    }

    async function pdfToText() {
        const [file] = requireFiles();
        const pdf = await pdfJsDocument(file);
        const textPages = [];
        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
            showStatus(`Extrayendo texto de la página ${pageNumber} de ${pdf.numPages}…`, 'info', (pageNumber / pdf.numPages) * 90);
            const page = await pdf.getPage(pageNumber);
            const content = await page.getTextContent();
            const text = content.items
                .filter((item) => typeof item.str === 'string')
                .map((item) => item.str)
                .join(' ')
                .replace(/[ \t]+/g, ' ')
                .trim();
            textPages.push(`--- Página ${pageNumber} ---\n${text}`);
        }
        const textBlob = new Blob([`\uFEFF${textPages.join('\n\n')}`], { type: 'text/plain;charset=utf-8' });
        downloadBlob(textBlob, `${Core.safeFileStem(file.name)}-texto.txt`);
        showStatus('Se descargó el texto seleccionable del documento.', 'success', 100);
    }

    function escapeXml(value) {
        return value.replace(/[<>&'"]/g, (character) => ({
            '<': '&lt;',
            '>': '&gt;',
            '&': '&amp;',
            "'": '&apos;',
            '"': '&quot;',
        })[character]);
    }

    async function pdfToWord() {
        const [file] = requireFiles();
        requireLibraries({ 'PDF.js': window.pdfjsLib, JSZip: window.JSZip });
        const pdf = await pdfJsDocument(file);
        const pageParagraphs = [];
        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
            showStatus(`Preparando documento Word, página ${pageNumber} de ${pdf.numPages}…`, 'info', (pageNumber / pdf.numPages) * 80);
            const page = await pdf.getPage(pageNumber);
            const content = await page.getTextContent();
            const text = content.items
                .filter((item) => typeof item.str === 'string')
                .map((item) => item.str)
                .join(' ')
                .replace(/[ \t]+/g, ' ')
                .trim();
            const safeText = escapeXml((text || '[Esta página no contiene texto seleccionable.]')
                .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''));
            pageParagraphs.push(
                `<w:p><w:r><w:rPr><w:b/></w:rPr><w:t> Página ${pageNumber} </w:t></w:r></w:p>` +
                `<w:p><w:r><w:t xml:space="preserve">${safeText}</w:t></w:r></w:p>`,
            );
        }

        const zip = new JSZip();
        zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
        zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
        zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${pageParagraphs.join('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`);
        downloadBlob(await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), `${Core.safeFileStem(file.name)}.docx`);
        showStatus(`Se creó un documento Word con el texto extraído de ${pdf.numPages} páginas.`, 'success', 100);
    }

    function hexToRgb(hex) {
        const match = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex);
        if (!match) throw new Error('Selecciona un color válido.');
        return PDFLib.rgb(
            Number.parseInt(match[1], 16) / 255,
            Number.parseInt(match[2], 16) / 255,
            Number.parseInt(match[3], 16) / 255,
        );
    }

    async function addWatermark() {
        const [file] = requireFiles();
        const text = document.getElementById('pmWatermarkText').value.trim();
        if (!text) throw new Error('Escribe el texto de la marca de agua.');
        if (text.length > 80) throw new Error('La marca de agua admite hasta 80 caracteres.');
        const pdf = await loadPdf(file);
        const font = await pdf.embedFont(PDFLib.StandardFonts.HelveticaBold);
        const opacity = Number(document.getElementById('pmWatermarkOpacity').value) / 100;
        const color = hexToRgb(document.getElementById('pmWatermarkColor').value);
        for (const page of pdf.getPages()) {
            const size = Math.max(26, Math.min(68, page.getWidth() * 0.09));
            const textWidth = font.widthOfTextAtSize(text, size);
            page.drawText(text, {
                x: (page.getWidth() - textWidth) / 2,
                y: page.getHeight() * 0.49,
                size,
                font,
                color,
                opacity,
                rotate: PDFLib.degrees(45),
            });
        }
        downloadPdf(await pdf.save({ useObjectStreams: true }), outputName('con-marca-de-agua'));
        const pageCount = pdf.getPageCount();
        showStatus(`Se añadió la marca de agua a ${pageCount} ${pageCount === 1 ? 'página' : 'páginas'}.`, 'success', 100);
    }

    async function addPageNumbers() {
        const [file] = requireFiles();
        const pdf = await loadPdf(file);
        const font = await pdf.embedFont(PDFLib.StandardFonts.Helvetica);
        const start = Number(document.getElementById('pmNumberStart').value);
        const format = document.getElementById('pmNumberFormat').value;
        if (!Number.isSafeInteger(start) || start < 1 || start > 99_999) {
            throw new Error('El número inicial debe estar entre 1 y 99 999.');
        }
        pdf.getPages().forEach((page, index, pages) => {
            const number = start + index;
            const label = format === 'of' ? `${number} / ${start + pages.length - 1}`
                : format === 'page' ? `Página ${number}`
                    : String(number);
            const size = 10;
            const width = font.widthOfTextAtSize(label, size);
            page.drawText(label, {
                x: (page.getWidth() - width) / 2,
                y: 22,
                size,
                font,
                color: PDFLib.rgb(0.35, 0.38, 0.43),
            });
        });
        downloadPdf(await pdf.save({ useObjectStreams: true }), outputName('numerado'));
        const pageCount = pdf.getPageCount();
        showStatus(`Se numeraron ${pageCount} ${pageCount === 1 ? 'página' : 'páginas'}.`, 'success', 100);
    }

    function initializeSignaturePad() {
        const canvas = document.getElementById('pmSignatureCanvas');
        const context = canvas.getContext('2d');
        const ratio = Math.max(1, window.devicePixelRatio || 1);
        const rect = canvas.getBoundingClientRect();
        canvas.width = Math.max(1, Math.round(rect.width * ratio));
        canvas.height = Math.max(1, Math.round(rect.height * ratio));
        context.scale(ratio, ratio);
        context.lineWidth = 2.4;
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.strokeStyle = '#223044';
        let drawing = false;
        let hasInk = false;

        function position(event) {
            const bounds = canvas.getBoundingClientRect();
            return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
        }
        canvas.addEventListener('pointerdown', (event) => {
            event.preventDefault();
            drawing = true;
            hasInk = true;
            canvas.setPointerCapture(event.pointerId);
            const point = position(event);
            context.beginPath();
            context.moveTo(point.x, point.y);
        });
        canvas.addEventListener('pointermove', (event) => {
            if (!drawing) return;
            const point = position(event);
            context.lineTo(point.x, point.y);
            context.stroke();
        });
        const stopDrawing = () => { drawing = false; };
        canvas.addEventListener('pointerup', stopDrawing);
        canvas.addEventListener('pointercancel', stopDrawing);
        canvas.dataset.hasInk = 'false';
        canvas.addEventListener('pointerdown', () => { canvas.dataset.hasInk = 'true'; });
        canvas.dataset.hasInk = String(hasInk);
        canvas._pdfmasterClear = () => {
            context.clearRect(0, 0, canvas.width, canvas.height);
            hasInk = false;
            canvas.dataset.hasInk = 'false';
        };
    }

    function clearSignature() {
        document.getElementById('pmSignatureCanvas')?._pdfmasterClear?.();
    }

    async function addSignature() {
        const [file] = requireFiles();
        const canvas = document.getElementById('pmSignatureCanvas');
        if (canvas.dataset.hasInk !== 'true') throw new Error('Dibuja tu firma antes de aplicarla.');
        const signature = await canvasToBlob(canvas, 'image/png');
        const pdf = await loadPdf(file);
        const embedded = await pdf.embedPng(await signature.arrayBuffer());
        pdf.getPages().forEach((page) => {
            const width = Math.min(page.getWidth() * 0.28, 150);
            const height = width * embedded.height / embedded.width;
            page.drawImage(embedded, {
                x: page.getWidth() - width - 36,
                y: 34,
                width,
                height,
            });
        });
        downloadPdf(await pdf.save({ useObjectStreams: true }), outputName('firmado-visible'));
        const pageCount = pdf.getPageCount();
        showStatus(`La firma visible se aplicó a ${pageCount} ${pageCount === 1 ? 'página' : 'páginas'}.`, 'success', 100);
    }

    async function optimizePdf() {
        const [file] = requireFiles();
        const pdf = await loadPdf(file);
        const bytes = await pdf.save({
            useObjectStreams: true,
            addDefaultPage: false,
            objectsPerTick: 50,
        });
        downloadPdf(bytes, outputName('optimizado'));
        const difference = file.size - bytes.length;
        const result = difference >= 0
            ? `El archivo se redujo ${Core.formatBytes(difference)}.`
            : `El archivo aumentó ${Core.formatBytes(Math.abs(difference))}; el guardado estructural no siempre reduce el tamaño.`;
        showStatus(`Tamaño original: ${Core.formatBytes(file.size)}. Resultado: ${Core.formatBytes(bytes.length)}. ${result}`, 'success', 100);
    }

    function initialize() {
        renderToolCards();
        bindEvents();
        filterTools();
        if (window.pdfjsLib) {
            pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
        }
    }

    initialize();
}());
