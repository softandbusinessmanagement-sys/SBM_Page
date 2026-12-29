(() => {
  const demos = {
    inventory: {
      count: '01 / 05',
      category: 'INVENTARIO Y VENTAS',
      name: 'Control de inventario',
      description: 'Una vista ordenada de productos, compras y ventas para tomar decisiones con mayor claridad.',
      stageName: 'Inventario y movimientos',
      caption: 'Control operativo · Existencias · Ventas',
      target: '../sistemas/inventario-main/index.html',
      image: '../assets/images/demos/clothing-inventory.svg',
      features: ['Productos y existencias', 'Compras y ventas', 'Panel de control'],
      scenes: [
        { label: '01 / PRODUCTOS', title: 'Cada prenda, en su lugar', position: 'left center' },
        { label: '02 / MOVIMIENTOS', title: 'Entradas y salidas claras', position: 'center center' },
        { label: '03 / RESUMEN', title: 'Decisiones con contexto', position: 'right center' },
      ],
    },
    pharmacy: {
      count: '02 / 05',
      category: 'FARMACIA',
      name: 'Inventario para botica',
      description: 'Organiza el catálogo de medicamentos, registra las ventas y detecta cuándo toca reponer.',
      stageName: 'Gestión diaria de farmacia',
      caption: 'Catálogo · Reposición · Resúmenes',
      target: '../sistemas/farmacia-inventario/index.html',
      image: '../assets/images/demos/peruvian-pharmacy.svg',
      features: ['Medicamentos y categorías', 'Alertas de stock bajo', 'Registro de ventas'],
      scenes: [
        { label: '01 / CATÁLOGO', title: 'Medicamentos organizados', position: 'left center' },
        { label: '02 / REPOSICIÓN', title: 'Anticipa el stock bajo', position: 'center center' },
        { label: '03 / VENTAS', title: 'Un registro sencillo', position: 'right center' },
      ],
    },
    veterinary: {
      count: '03 / 05',
      category: 'VETERINARIA Y PETSHOP',
      name: 'Gestión veterinaria',
      description: 'Una presentación de los módulos para pacientes, atenciones, hospitalización y tienda.',
      stageName: 'Cuidado veterinario',
      caption: 'Pacientes · Atenciones · Petshop',
      target: '../sistemas/veterinaria-inventario/demo.html',
      image: '../assets/images/demos/veterinary-care.webp',
      features: ['Clientes y mascotas', 'Atenciones y hospitalización', 'Inventario y petshop'],
      scenes: [
        { label: '01 / ATENCIÓN', title: 'Cada paciente, bien cuidado', position: 'center 45%' },
        { label: '02 / HISTORIAL', title: 'Seguimiento en un solo lugar', position: 'left center' },
        { label: '03 / PETSHOP', title: 'Clínica y tienda conectadas', position: 'right center' },
      ],
    },
    ontable: {
      count: '04 / 05',
      category: 'VENTAS Y CONTABILIDAD',
      name: 'OnTable',
      description: 'Conoce una herramienta para registrar operaciones y revisar reportes de ventas, compras e IGV.',
      stageName: 'Ventas y reportes',
      caption: 'Operaciones · IGV · Libros PLE',
      target: '../sistemas/ontable/index.html',
      image: '../assets/images/demos/ontable-operations.svg',
      features: ['Registro de operaciones', 'Resumen de IGV', 'Exportaciones y libros PLE'],
      scenes: [
        { label: '01 / REGISTROS', title: 'Operaciones organizadas', position: 'left center' },
        { label: '02 / ANÁLISIS', title: 'Comprende tus números', position: 'center center' },
        { label: '03 / REPORTES', title: 'Información lista para revisar', position: 'right center' },
      ],
    },
    gym: {
      count: '05 / 05',
      category: 'GIMNASIO · GOOGLE SHEETS',
      name: 'Fuerza Gym',
      description: 'Explora un sistema integral para clientes, membresías, pagos, asistencia, caja e inventario.',
      stageName: 'Gestión integral de gimnasio',
      caption: 'Membresías · Acceso · Caja · Inventario',
      target: '../sistemas/gimnasio-gestion/demo.html',
      image: '../assets/images/demos/gym-floor.webp',
      features: ['Clientes y membresías', 'Pagos y control de acceso', 'Inventario, ventas y caja'],
      scenes: [
        { label: '01 / ESPACIO', title: 'Un gimnasio listo para crecer', position: 'center 56%' },
        { label: '02 / MEMBRESÍAS', title: 'Conecta clientes y planes', position: 'left center' },
        { label: '03 / OPERACIÓN', title: 'Una vista integral del negocio', position: 'right center' },
      ],
    },
  };

  const params = new URLSearchParams(window.location.search);
  const demoKey = params.get('demo') || 'inventory';
  const demo = demos[demoKey];
  const experience = document.getElementById('experience');
  const title = document.querySelector('[data-demo-title]');
  const description = document.querySelector('[data-demo-description]');
  const category = document.querySelector('[data-demo-category]');
  const features = document.querySelector('[data-demo-features]');
  const stage = document.querySelector('[data-scene-stage]');
  const sceneStack = document.querySelector('[data-scene-stack]');
  const launchLink = document.querySelector('[data-launch-link]');
  const skipButton = document.querySelector('[data-skip]');
  const progressbar = document.querySelector('[data-progressbar]');
  const progressFill = document.querySelector('[data-progress-fill]');
  const progressPercent = document.querySelector('[data-loader-percent]');
  const loaderMessage = document.querySelector('[data-loader-message]');
  const loaderNotice = document.querySelector('[data-loader-notice]');
  const demoCount = document.querySelector('[data-demo-count]');
  const stageName = document.querySelector('[data-stage-name]');
  const stageIndex = document.querySelector('[data-stage-index]');
  const caption = document.querySelector('[data-caption]');
  let finished = false;
  let failedImages = 0;
  const timerIds = [];

  function setProgress(value, message) {
    progressbar.setAttribute('aria-valuenow', String(value));
    progressFill.style.width = `${value}%`;
    progressPercent.textContent = `${value}%`;
    loaderMessage.textContent = message;
  }

  function createArt(type) {
    const art = document.createElement('div');
    art.className = `experience-scene-art experience-scene-art--${type}`;
    const card = document.createElement('div');
    card.className = 'experience-art-card';
    const heading = document.createElement('span');
    heading.textContent = type === 'pharmacy' ? 'FARMACIA / RESUMEN' : type === 'ontable' ? 'OPERACIONES / REPORTE' : 'SISTEMA / RESUMEN';
    const title = document.createElement('strong');
    title.textContent = type === 'pharmacy' ? 'Stock al día' : type === 'ontable' ? 'Ventas e IGV' : 'Control claro';
    card.append(heading, title);
    for (let index = 0; index < 3; index += 1) {
      card.append(document.createElement('i'));
    }
    const badge = document.createElement('span');
    badge.className = 'experience-art-badge';
    badge.textContent = type === 'pharmacy' ? 'Rx' : type === 'ontable' ? 'IGV' : 'OK';
    art.append(card, badge);
    return art;
  }

  function createScene(scene, index) {
    const figure = document.createElement('figure');
    figure.className = 'experience-scene';
    const imagePath = demo.image;

    if (imagePath) {
      const image = document.createElement('img');
      image.src = imagePath;
      image.alt = '';
      image.loading = 'eager';
      image.style.objectPosition = scene.position || 'center';
      image.addEventListener('error', () => {
        failedImages += 1;
        figure.classList.add('experience-scene--image-error');
      }, { once: true });
      figure.append(image);
    } else {
      figure.append(createArt(scene.art));
    }

    const details = document.createElement('figcaption');
    details.className = 'experience-scene-caption';
    const label = document.createElement('span');
    label.textContent = scene.label;
    const heading = document.createElement('strong');
    heading.textContent = scene.title;
    details.append(label, heading);
    figure.append(details);
    figure.style.setProperty('--scene-order', String(index));
    return figure;
  }

  function warmImage(source) {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(true);
      image.onerror = () => resolve(false);
      image.src = source;
      if (image.complete) resolve(image.naturalWidth > 0);
    });
  }

  function finishPresentation() {
    if (finished) return;
    finished = true;
    timerIds.forEach(window.clearTimeout);
    setProgress(100, 'Presentación lista');
    launchLink.href = demo.target;
    launchLink.classList.remove('is-disabled');
    launchLink.removeAttribute('aria-disabled');
    skipButton.hidden = true;
    loaderNotice.textContent = failedImages
      ? 'La presentación está lista, aunque alguna imagen no pudo cargarse.'
      : 'Listo. Puedes entrar a la demo cuando quieras.';
    loaderNotice.classList.toggle('is-warning', failedImages > 0);
  }

  if (!demo) {
    experience.classList.add('experience-error');
    title.textContent = 'No encontramos esta demo.';
    description.textContent = 'El enlace puede estar incompleto o ya no estar disponible. Vuelve a la colección para elegir otro sistema.';
    category.textContent = 'PRESENTACIÓN NO DISPONIBLE';
    document.querySelector('[data-loader-notice]').textContent = 'No se inició ninguna demo.';
    document.title = 'Demo no encontrada | SBM TECH';
    stage.setAttribute('data-demo', 'inventory');
    return;
  }

  document.title = `${demo.name} · Presentación SBM TECH`;
  title.textContent = demo.name;
  description.textContent = demo.description;
  category.textContent = demo.category;
  demoCount.textContent = demo.count;
  stageName.textContent = demo.stageName;
  stageIndex.textContent = '01 — 03';
  caption.textContent = demo.caption;
  stage.dataset.demo = demoKey;
  features.replaceChildren(...demo.features.map((feature) => {
    const item = document.createElement('li');
    item.textContent = feature;
    return item;
  }));
  sceneStack.replaceChildren(...demo.scenes.map(createScene));

  const imagePromises = demo.image ? [warmImage(demo.image)] : [];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const minimumDuration = reducedMotion ? 0 : 1750;
  const readyAfterImages = Promise.all(imagePromises);
  const minimumPresentation = new Promise((resolve) => {
    if (minimumDuration === 0) {
      resolve();
      return;
    }
    timerIds.push(window.setTimeout(resolve, minimumDuration));
  });

  timerIds.push(window.setTimeout(() => setProgress(24, 'Preparando las escenas'), 180));
  timerIds.push(window.setTimeout(() => setProgress(53, 'Presentando los módulos principales'), 620));
  timerIds.push(window.setTimeout(() => setProgress(82, 'Ajustando la experiencia visual'), 1120));

  Promise.all([readyAfterImages, minimumPresentation]).then((results) => {
    if (results[0] && results[0].some((loaded) => !loaded)) failedImages += 1;
    finishPresentation();
  });

  skipButton.addEventListener('click', finishPresentation);
  launchLink.addEventListener('click', (event) => {
    if (launchLink.getAttribute('aria-disabled') === 'true') event.preventDefault();
  });
})();
