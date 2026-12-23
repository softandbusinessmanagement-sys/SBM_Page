/* SBM TECH · Perfil ampliado del equipo */
(function () {
    'use strict';

    const PERFILES = {
        joseph: {
            nombre: 'Joseph Eduardo Huatuco Buendía',
            rol: 'Fundador y gerente · Desarrollo y consultoría',
            foto: 'assets/images/perfil-joseph.webp',
            bio: 'Desarrollador y consultor en SBM TECH. Acompaña a empresas y organizaciones en la mejora de sus procesos con software a medida, sistemas de gestión y transformación digital desde Huancayo.',
            especialidades: ['Software a medida', 'Sistemas de gestión', 'Consultoría digital', 'Automatización'],
            enlaces: [
                { href: 'https://www.linkedin.com/in/joseph-eduardo-huatuco-buendia-36737b399', label: 'LinkedIn', icono: 'fa-brands fa-linkedin-in' },
                { href: 'mailto:sbm.tech.eirl@gmail.com', label: 'Correo', icono: 'fa-solid fa-envelope' }
            ]
        },
        hans: {
            nombre: 'Hans Anderson Ordoñez Molinero',
            rol: 'Equipo de desarrollo · Full stack',
            foto: 'assets/images/perfil-hans.webp',
            bio: 'Desarrollador full stack del equipo de SBM TECH. Trabaja en aplicaciones web, integraciones y proyectos de innovación tecnológica. Estudia Ingeniería de Sistemas e Informática en la Universidad Continental y participó en el NASA Space Apps Challenge 2026.',
            especialidades: ['Full stack', 'React', 'Node.js', 'Open source', 'Innovación'],
            enlaces: [
                { href: 'https://www.linkedin.com/in/hans-anderson-ordo%C3%B1ez-molinero-699a19381/', label: 'LinkedIn', icono: 'fa-brands fa-linkedin-in' },
                { href: 'https://github.com/hanserlodev', label: 'GitHub', icono: 'fa-brands fa-github' }
            ]
        },
        ohanna: {
            nombre: 'Ohanna Angela Quintana Veliz',
            rol: 'Jefa contable · SBM TECH',
            foto: '',
            iniciales: 'OQ',
            bio: 'Jefa contable de SBM TECH. Estudia Contabilidad y realiza asesorías y consultorías externas para emprendedores y pequeñas empresas. Acompaña el orden contable, las obligaciones tributarias y la lectura financiera del negocio.',
            especialidades: ['Contabilidad', 'Tributación', 'Planillas', 'Estados financieros', 'Conciliaciones'],
            enlaces: [
                { href: 'https://wa.me/51915040122', label: 'WhatsApp 915 040 122', icono: 'fa-brands fa-whatsapp' }
            ]
        }
    };

    const dialog = document.getElementById('teamDialog');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    const foto = document.getElementById('teamDialogPhoto');
    const iniciales = document.getElementById('teamDialogInitials');
    const nombre = document.getElementById('teamDialogName');
    const rol = document.getElementById('teamDialogRole');
    const bio = document.getElementById('teamDialogBio');
    const chips = document.getElementById('teamDialogChips');
    const enlaces = document.getElementById('teamDialogLinks');

    function abrir(clave) {
        const perfil = PERFILES[clave];
        if (!perfil) return;
        if (perfil.foto) {
            foto.src = perfil.foto;
            foto.alt = `Foto de ${perfil.nombre}`;
            foto.hidden = false;
            iniciales.hidden = true;
        } else {
            foto.hidden = true;
            foto.alt = '';
            iniciales.textContent = perfil.iniciales || '';
            iniciales.hidden = false;
        }
        nombre.textContent = perfil.nombre;
        rol.textContent = perfil.rol;
        bio.textContent = perfil.bio;
        chips.replaceChildren(...perfil.especialidades.map(function (texto) {
            const chip = document.createElement('span');
            chip.className = 'team-chip';
            chip.textContent = texto;
            return chip;
        }));
        enlaces.replaceChildren(...perfil.enlaces.map(function (enlace) {
            const link = document.createElement('a');
            link.href = enlace.href;
            if (!enlace.href.startsWith('mailto:')) {
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
            }
            link.setAttribute('aria-label', `${enlace.label} de ${perfil.nombre}`);
            const icono = document.createElement('i');
            icono.className = enlace.icono;
            icono.setAttribute('aria-hidden', 'true');
            link.append(icono, document.createTextNode(enlace.label));
            return link;
        }));
        dialog.showModal();
    }

    document.addEventListener('click', function (event) {
        const abrirBoton = event.target.closest('[data-team-open]');
        if (abrirBoton) {
            abrir(abrirBoton.dataset.teamOpen);
            return;
        }
        if (event.target.closest('[data-team-close]')) dialog.close();
    });

    dialog.addEventListener('click', function (event) {
        if (event.target === dialog) dialog.close();
    });
})();
