/* ==========================================
   SBM TECH - Videos del canal
   Para publicar uno nuevo, agrega un objeto a SBM_VIDEOS:
   - id: código del video (lo que va después de watch?v=, youtu.be/ o /shorts/)
   - title y description: texto que se muestra en la tarjeta
   - type: 'short' para verticales, 'video' para los demás
   ========================================== */
(function () {
    'use strict';

    const SBM_VIDEOS = [
        {
            id: 'mmaKx639cwY',
            title: 'Conoce SBM TECH',
            description: 'Un breve recorrido por nuestro trabajo.',
            type: 'short'
        }
    ];

    const grid = document.getElementById('videoGrid');
    if (!grid) return;

    function watchUrl(video) {
        return video.type === 'short'
            ? `https://youtube.com/shorts/${video.id}`
            : `https://www.youtube.com/watch?v=${video.id}`;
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

    SBM_VIDEOS.forEach(function (video) {
        const card = document.createElement('article');
        card.className = 'video-card';

        const thumb = document.createElement('button');
        thumb.type = 'button';
        thumb.className = 'video-thumb';
        thumb.setAttribute('aria-label', `Reproducir video: ${video.title}`);

        const image = document.createElement('img');
        image.src = `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
        image.alt = '';
        image.width = 480;
        image.height = 360;
        image.loading = 'lazy';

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
        link.href = watchUrl(video);
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.innerHTML = 'Ver en YouTube <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i>';
        info.append(link);

        card.append(thumb, info);
        grid.append(card);
    });
})();
