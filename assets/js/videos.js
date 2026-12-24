/* ==========================================
   SBM TECH - Carrusel de videos
   YouTube: agrega un objeto a SBM_VIDEOS con el id
   (lo que va después de watch?v=, youtu.be/ o /shorts/),
   título, descripción y tipo ('short' o 'video').
   Destacados propios: SBM_LOCAL apunta a videos de assets/videos.
   ========================================== */
(function () {
    'use strict';

    const SBM_VIDEOS = [
        {
            id: 'mmaKx639cwY',
            title: '¿Tienes consultorio dental? Recibe citas por WhatsApp',
            description: 'Una web con citas y mensajes directos para tu consultorio.',
            type: 'short'
        },
        {
            id: 'vR0Pvv84G0g',
            title: 'Un código QR que abre tu negocio',
            description: 'Carta, WhatsApp o catálogo detrás de un solo QR.',
            type: 'short'
        },
        {
            id: 'gbT6IdcPTO4',
            title: '¿Estás ganando lo que crees?',
            description: 'Calcula tu precio de venta con PRECIOPRO.',
            type: 'short'
        },
        {
            id: 'EyO8ucB2U3g',
            title: 'Tu carta digital en tu propia web',
            description: 'MENUPRO: menú para restaurantes, listo para publicar.',
            type: 'short'
        }
    ];

    const SBM_LOCAL = [
        {
            title: 'Old money sin logos: 3 prendas clave',
            description: 'Polo de punto neutro, chino arena y mocasín de cuero. Reel de Montaro.',
            src: 'assets/videos/reels/reel-montaro-3prendas.mp4',
            poster: 'assets/videos/reels/posters/reel-montaro-3prendas.jpg'
        },
        {
            title: 'Si no estás en Google, no existes',
            description: 'Google Maps desde S/ 80 y tu página web desde S/ 800.',
            src: 'assets/videos/reels/reel-google-5dias.mp4',
            poster: 'assets/videos/reels/posters/reel-google-5dias.jpg'
        },
        {
            title: 'Contabilidad todo el año',
            description: 'Orden contable, planillas y estados financieros con Ohanna.',
            src: 'assets/videos/reels/reel-contabilidad.mp4',
            poster: 'assets/videos/reels/posters/reel-contabilidad.jpg'
        },
        {
            title: 'THE STEAKHOUSE: carta digital y reservas',
            description: 'Caso real: QR en la mesa y reservas por WhatsApp.',
            src: 'assets/videos/reels/reel-steakhouse.mp4',
            poster: 'assets/videos/reels/posters/reel-steakhouse.jpg'
        },
        {
            title: 'EXCELPRO: tus Excel en orden',
            description: 'Une, limpia y convierte Excel y CSV en tu navegador.',
            src: 'assets/videos/sbm/excelpro.mp4',
            poster: 'assets/videos/sbm/posters/excelpro.jpg'
        },
        {
            title: 'QRBUSINESS: un QR que abre tu negocio',
            description: 'WhatsApp, web, Wi-Fi o contacto con tu propio diseño.',
            src: 'assets/videos/sbm/qrbusiness.mp4',
            poster: 'assets/videos/sbm/posters/qrbusiness.jpg'
        },
        {
            title: 'Restaurante: demo por rubro',
            description: 'Landing y sistema de pedidos para un restaurante.',
            src: 'assets/videos/demos/rubros/restaurante.mp4',
            poster: 'assets/videos/demos/rubros/posters/restaurante.jpg'
        },
        {
            title: 'THE STEAKHOUSE: demo real',
            description: 'Carta digital, QR para mesas y reservas por WhatsApp.',
            src: 'assets/videos/demos/clientes/the-steakhouse.mp4',
            poster: 'assets/videos/demos/clientes/posters/the-steakhouse.jpg'
        }
    ];

    const grid = document.getElementById('videoGrid');
    if (!grid) return;

    function watchUrl(video) {
        return video.type === 'short'
            ? `https://youtube.com/shorts/${video.id}`
            : `https://www.youtube.com/watch?v=${video.id}`;
    }

    function thumbUrl(video) {
        return video.type === 'short'
            ? `https://i.ytimg.com/vi/${video.id}/oardefault.jpg`
            : `https://i.ytimg.com/vi/${video.id}/maxresdefault.jpg`;
    }

    function playVideo(card, video) {
        const frame = document.createElement('iframe');
        frame.src = `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`;
        frame.title = video.title;
        frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        frame.allowFullscreen = true;
        frame.loading = 'lazy';
        const thumb = card.querySelector('.video-thumb');
        if (thumb) thumb.replaceWith(frame);
    }

    function crearInfo(video, enlace, textoEnlace) {
        const info = document.createElement('div');
        info.className = 'video-info';
        const title = document.createElement('h3');
        title.textContent = video.title;
        info.append(title);
        if (video.description) {
            const description = document.createElement('p');
            description.textContent = video.description;
            info.append(description);
        }
        const link = document.createElement('a');
        link.className = 'video-link';
        link.href = enlace;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.innerHTML = `${textoEnlace} <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i>`;
        info.append(link);
        return info;
    }

    SBM_VIDEOS.forEach(function (video) {
        const card = document.createElement('article');
        card.className = 'video-card' + (video.type === 'short' ? ' is-short' : '');

        const thumb = document.createElement('button');
        thumb.type = 'button';
        thumb.className = 'video-thumb';
        thumb.setAttribute('aria-label', `Reproducir video: ${video.title}`);

        const image = document.createElement('img');
        image.src = thumbUrl(video);
        image.alt = '';
        image.width = video.type === 'short' ? 1080 : 1280;
        image.height = video.type === 'short' ? 1920 : 720;
        image.loading = 'lazy';
        image.addEventListener('error', function () {
            image.src = `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
        }, { once: true });

        const play = document.createElement('span');
        play.className = 'video-play';
        play.setAttribute('aria-hidden', 'true');
        play.innerHTML = '<i class="fas fa-play"></i>';

        const badge = document.createElement('span');
        badge.className = 'video-badge';
        badge.innerHTML = '<i class="fab fa-youtube" aria-hidden="true"></i> YouTube';

        thumb.append(image, play, badge);
        thumb.addEventListener('click', function () {
            playVideo(card, video);
        });

        card.append(thumb, crearInfo(video, watchUrl(video), 'Ver en YouTube'));
        grid.append(card);
    });

    SBM_LOCAL.forEach(function (video) {
        const card = document.createElement('article');
        card.className = 'video-card is-short is-local';

        const thumb = document.createElement('button');
        thumb.type = 'button';
        thumb.className = 'video-thumb';
        thumb.setAttribute('aria-label', `Reproducir video: ${video.title}`);

        const image = document.createElement('img');
        image.src = video.poster;
        image.alt = '';
        image.width = 720;
        image.height = 1280;
        image.loading = 'lazy';

        const play = document.createElement('span');
        play.className = 'video-play';
        play.setAttribute('aria-hidden', 'true');
        play.innerHTML = '<i class="fas fa-play"></i>';

        const badge = document.createElement('span');
        badge.className = 'video-badge is-sbm';
        badge.innerHTML = '<i class="fas fa-clapperboard" aria-hidden="true"></i> SBM Videos';

        thumb.append(image, play, badge);
        thumb.addEventListener('click', function () {
            const player = document.createElement('video');
            player.src = video.src;
            player.poster = video.poster;
            player.controls = true;
            player.autoplay = true;
            player.playsInline = true;
            player.setAttribute('aria-label', video.title);
            thumb.replaceWith(player);
            const intento = player.play();
            if (intento && typeof intento.catch === 'function') intento.catch(function () {});
        });

        card.append(thumb, crearInfo(video, 'tools/sbmvideos/index.html', 'Ver en la galería'));
        grid.append(card);
    });

    /* ---------- Carrusel: flechas, puntos y teclado ---------- */
    (function setupCarousel() {
        const carousel = document.querySelector('[data-video-carousel]');
        if (!carousel) return;
        const prev = carousel.querySelector('.video-nav-prev');
        const next = carousel.querySelector('.video-nav-next');
        const dots = document.getElementById('videoDots');
        const cards = Array.from(grid.querySelectorAll('.video-card'));

        cards.forEach(function (card, index) {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'video-dot';
            const title = card.querySelector('h3');
            dot.setAttribute('aria-label', `Ir al video ${index + 1}${title ? ': ' + title.textContent : ''}`);
            dot.addEventListener('click', function () {
                grid.scrollTo({ left: card.offsetLeft - grid.offsetLeft, behavior: 'smooth' });
            });
            dots.append(dot);
        });

        function paso() {
            const first = cards[0];
            const gap = parseFloat(getComputedStyle(grid).columnGap || '20') || 20;
            return first ? first.getBoundingClientRect().width + gap : grid.clientWidth * 0.8;
        }

        function mover(direccion) {
            grid.scrollBy({ left: direccion * paso(), behavior: 'smooth' });
        }

        function actualizar() {
            const max = grid.scrollWidth - grid.clientWidth;
            prev.disabled = grid.scrollLeft <= 4;
            next.disabled = grid.scrollLeft >= max - 4;
            const activo = Math.min(cards.length - 1, Math.max(0, Math.round(grid.scrollLeft / paso())));
            Array.from(dots.children).forEach(function (dot, index) {
                dot.classList.toggle('is-active', index === activo);
                dot.setAttribute('aria-current', index === activo ? 'true' : 'false');
            });
        }

        prev.addEventListener('click', function () { mover(-1); });
        next.addEventListener('click', function () { mover(1); });
        grid.addEventListener('scroll', function () { window.requestAnimationFrame(actualizar); }, { passive: true });
        window.addEventListener('resize', actualizar);
        grid.addEventListener('keydown', function (event) {
            if (event.key === 'ArrowRight') { event.preventDefault(); mover(1); }
            if (event.key === 'ArrowLeft') { event.preventDefault(); mover(-1); }
        });
        actualizar();
    })();
})();
