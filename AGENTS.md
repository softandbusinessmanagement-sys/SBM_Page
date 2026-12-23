# AGENTS.md — Guía obligatoria para asistentes IA en SBM TECH (`SBM_Page`)

Lee este archivo completo antes de editar código, mover archivos o desplegar.

## 1. Qué es este proyecto
Sitio web corporativo, catálogo de **20 herramientas web locales**, **demos por rubro y de clientes reales**, y **sistemas de gestión** de **SBM TECH E.I.R.L.** (Huancayo, Perú).
- **Producción:** `https://www.sbmtech.pe` (alojado en Vercel, rama `main`).
- **Stack:** HTML5, CSS3 y JavaScript Vanilla (sin bundler ni paso de compilación en el sitio principal), más 2 funciones serverless de Vercel (`api/contact.js`, `api/complaints.js`) y migraciones SQL de Supabase (`supabase/migrations/`).
- **Node.js:** `>=20` (sin dependencias npm en la raíz; las pruebas usan `node:test`).

## 2. Reglas críticas (no romper)
1. **CSP estricta sin `'unsafe-inline'` en `script-src` (`vercel.json`):**
   - **Prohibido** agregar `<script>...</script>` en línea en archivos `.html`. Todo JS va en archivos externos (`<script src="..."></script>`).
   - **Prohibido** agregar manejadores en línea (`onclick="..."`, `onchange="..."`, `oninput="..."`) o URLs `javascript:` en HTML o plantillas HTML generadas por JS.
   - Si necesitas acciones declarativas en herramientas antiguas, usa `tools/shared/inline-actions.js` con atributos `data-onclick` / `data-onchange` / `data-oninput` (solo acepta llamadas `fn('arg')`, `fn(this, 'arg')` o `document.getElementById('id').click()`), o mejor aún, `addEventListener`.
   - En ventanas emergentes de impresión (`window.open` + `document.write`), adjunta los eventos con `querySelector(...).addEventListener` después de `document.close()`, nunca con `onclick`.
2. **Seguridad y secretos:**
   - **Nunca** coloques claves privadas (`service_role`, `sb_secret_...`, `RESEND_API_KEY`, `UPSTASH_REDIS_REST_TOKEN`, IDs privados) en el código cliente ni en el repositorio.
   - Las librerías de terceros del frontend van en `assets/vendor/` (sin CDNs sin versión fija).
   - `assets/js/supabase-config.js` solo debe contener la *publishable key* (`sb_publishable_...`), nunca `service_role`.
   - Toda nueva tabla en `supabase/migrations/` **debe** activar `ENABLE ROW LEVEL SECURITY` y **no debe** conceder `INSERT/UPDATE/DELETE/ALL` a `anon`.
   - En funciones serverless (`api/*.js`), usa `getClientIp(req)` priorizando `x-vercel-forwarded-for` y `x-real-ip`, valida origen y `Content-Type: application/json`, y escapa/sanitiza cualquier dato antes de renderizar HTML.
3. **Veracidad funcional:**
   - Las 20 herramientas corren 100% en el navegador. No prometas IA real, sincronización en la nube, firma digital certificada ni pagos donde no existan (ver `tools/README.md`).
4. **Rutas y redirecciones:**
   - No cambies URLs públicas sin dejar redirecciones permanentes (`301`/`permanent: true`) en `vercel.json` y actualizar `sitemap.xml`, `index.html`, `scripts/check-links.mjs` y `scripts/check-quality.mjs`.

## 3. Estructura del repositorio
```text
/
├── index.html                  # Landing principal
├── cuenta.html                 # Portal de cuenta (requiere publishable key de Supabase)
├── libro-reclamaciones.html    # Libro de Reclamaciones (envía a /api/complaints)
├── privacidad.html             # Aviso de privacidad (retención: 5 años)
├── terminos.html               # Términos de uso
├── cookies.html                # Política de cookies
├── reembolsos.html             # Política de reembolsos
├── vercel.json                 # Headers CSP/HSTS, rewrites /api/* y redirects 301
├── .vercelignore               # Excluye docs, tests, scripts, supabase y fuentes internas
├── sitemap.xml / robots.txt    # SEO
├── api/
│   ├── contact.js              # Formulario de contacto (Resend + Upstash rate limit)
│   └── complaints.js           # Libro de Reclamaciones (Resend + Upstash 5 años)
├── assets/
│   ├── css/                    # Capas CSS (ver sección 4)
│   ├── js/                     # JS del sitio principal (main, form, account, complaints-book...)
│   ├── images/                 # Imágenes optimizadas (.webp / .svg / .png)
│   └── vendor/                 # Librerías locales (fontawesome, jszip, pdfjs, pdf-lib, supabase)
├── tools/                      # 20 herramientas web locales
│   ├── shared/                 # sbm-kit.{js,css}, sbm-apps.css, sbm-tool-logic.js, inline-actions.js
│   └── <herramienta>/          # Cada una tiene index.html y app.js (+ *-core.js y *.test.js si aplica)
├── demos/                      # Demos visuales y catálogo comercial
│   ├── demo-experience.html    # Presentación previa de sistemas
│   ├── clientes/               # Demos reales de clientes (Casa del Chef, El Dorado, Steakhouse...)
│   └── rubros/                 # Catálogo de 23 rubros + tests
├── sistemas/                   # Prototipos interactivos de sistemas de gestión
│   ├── farmacia-inventario/    # App + Code.gs + tests
│   ├── gimnasio-gestion/       # App + dma-demos + Code.gs + tests
│   ├── inventario-main/        # App (sg.js excluido en .vercelignore)
│   ├── ontable/                # App contable + tests (dashboard/ excluido en .vercelignore)
│   └── veterinaria-inventario/ # App + demo
├── supabase/                   # Migraciones SQL con RLS y guía de puesta en marcha
├── tests/                      # Tests estáticos de seguridad y unitarios de APIs
├── scripts/                    # check-links.mjs y check-quality.mjs (SEO y enlaces)
└── docs/                       # Diagnóstico, catálogo comercial, perfil legal y planes
```

## 4. Orden y capas de CSS
No agregues selectores duplicados sin revisar qué capa carga cada página:
1. **Landing (`index.html`):** carga en orden `styles.css` (base/layout) -> `animations.css` -> `components.css` -> `ux-ui-enhancements.css` -> `demo-showcase.css` -> `videos.css` -> `videos-sbm.css` (destacado de la galería de videos) -> `equipo.css` (equipo en «Sobre nosotros»).
2. **Páginas legales y cuenta:** `legal.css` -> `platform.css` (solo `cuenta.html`), o `complaints-book.css` (solo `libro-reclamaciones.html`).
3. **Herramientas (`tools/`):**
   - **15 herramientas** usan `tools/shared/sbm-kit.css` + `tools/shared/sbm-apps.css` + `assets/css/tool-legal.css`.
   - **5 herramientas** (`calculapro`, `cotizapro`, `excelpro`, `menupro`, `pdfmaster`) usan `assets/css/tools.css` + su propio CSS si aplica + `assets/css/tool-legal.css`.

## 5. Comandos de verificación (obligatorio antes de hacer commit)
Ejecuta siempre desde la raíz:
```bash
npm run verify
```
Esto corre:
1. `npm test`:
   - `tests/security-static.test.js` (RLS en SQL, cero escritura a `anon`, CSP sin `unsafe-inline`, cero scripts/handlers en línea en HTML, validación de `inline-actions.js`).
   - `tests/contact-api.test.js` y `tests/complaints-api.test.js`.
   - Tests unitarios de `tools/` y `sistemas/` + `demos/rubros/rubros.test.js`.
2. `npm run check`:
   - `scripts/check-links.mjs`: valida todos los enlaces y recursos locales en todas las páginas HTML.
   - `scripts/check-quality.mjs`: valida SEO obligatorio (`title`, `meta description` única, `canonical`, Open Graph, `h1`, etc.).

Para probar en navegador localmente, levanta un servidor estático desde la raíz (nunca abras con `file://`):
```bash
python3 -m http.server 8000
```

## 6. CI/CD
El workflow `.github/workflows/ci.yml` ejecuta `npm test`, `npm run check` y `gitleaks` en cada push a `main` y pull request.
- Falsos positivos de código minificado de terceros están permitidos en `.gitleaks.toml` (`assets/vendor/.*` y `*.min.js`). No agregues archivos propios ahí.
- `.github/dependabot.yml` mantiene actualizadas las GitHub Actions semanalmente.
