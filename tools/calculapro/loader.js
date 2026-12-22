// Evita que un error de inicio deje la herramienta cubierta indefinidamente.
(() => {
 const hideLoader = () => document.getElementById('loading')?.classList.add('hidden');
 window.addEventListener?.('error', hideLoader);
 window.setTimeout(hideLoader, 7000);
})();
