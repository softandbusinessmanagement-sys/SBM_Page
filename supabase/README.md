# Supabase — puesta en marcha de SBM TECH

Proyecto: `hlzviundqqvrdhdrfmno`  
URL: `https://hlzviundqqvrdhdrfmno.supabase.co`

> **Seguridad primero:** las claves `service_role` y la API key de Resend fueron
> compartidas en un chat. Deben rotarse antes de usar la plataforma. No guardes
> claves privadas en este repositorio ni en el navegador.

## 1. Rotar las claves expuestas

La `service_role` y la API key de Resend fueron compartidas en un chat. Hay que
considerarlas comprometidas.

En Supabase:

1. Entra a **Project Settings → API Keys**.
2. Desactiva las claves legacy `anon` y `service_role` que se compartieron.
3. Crea o copia una **publishable key** (`sb_publishable_...`) para el navegador.
4. Crea una **secret key** (`sb_secret_...`) para el backend. No la pongas en el
   navegador ni en el repositorio.
5. Actualiza las variables de entorno de Vercel:
   - `SUPABASE_URL`
   - `SUPABASE_PUBLISHABLE_KEY` (pública)
   - `SUPABASE_SECRET_KEY` (privada, solo backend)
6. Si alguna función todavía usa los nombres legacy, actualízalos a los nuevos
   nombres o mantén `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` solo
   mientras migras, con las claves nuevas.
7. Actualiza `assets/js/supabase-config.js` con la nueva publishable key.
8. En Resend, elimina la API key compartida y crea una nueva. Actualiza
   `RESEND_API_KEY` en Vercel.
9. Revisa **Logs → API / Auth** por actividad extraña. El proyecto es nuevo, así
   que probablemente no haya datos, pero la rotación es obligatoria.

## 2. Aplicar las migraciones

1. Entra a **SQL Editor** en Supabase.
2. Abre `supabase/migrations/0001_profiles_roles.sql`, copia todo el contenido
   y ejecútalo.
3. Verifica que se hayan creado las tablas `profiles`, `user_roles`,
   `role_permissions`, `audit_log` y `settings`.
4. Abre `supabase/migrations/0002_catalog_academy.sql`, copia todo el contenido
   y ejecútalo.
5. Verifica que se hayan creado `product_lines`, `products`, `product_prices`,
   `product_media`, `service_requests`, `courses`, `course_modules`, `lessons`,
   `lesson_resources`, `enrollments`, `lesson_progress`, `certificates` y
   `certificate_verifications`. La migración carga las 11 líneas comerciales y
   4 cursos iniciales en estado **borrador**, sin precios publicados.

Si usas Supabase CLI:

```bash
npx supabase link --project-ref hlzviundqqvrdhdrfmno
npx supabase db push
```

El CLI pedirá la contraseña de la base de datos. No la guardes en el
repositorio. No ejecutes una migración nueva (0003 en adelante) sin revisar
antes las políticas RLS.

## 3. Crear el primer administrador

1. En Supabase, entra a **Authentication → Users → Add user**.
2. Crea el usuario con el correo oficial `sbm.tech.eirl@gmail.com` y una
   contraseña segura, o invítalo por correo.
3. Confirma el correo si corresponde.
4. En **SQL Editor**, ejecuta:

```sql
insert into public.user_roles (user_id, role)
select id, 'superadmin'::public.app_role
from auth.users
where email = 'sbm.tech.eirl@gmail.com'
on conflict (user_id, role) do nothing;
```

5. Verifica:

```sql
select u.email, r.role
from auth.users u
join public.user_roles r on r.user_id = u.id;
```

No crees administradores desde el registro público. Los demás administradores
se invitan y se les asigna un rol desde el panel o con una función de backend.

## 4. Configurar Google OAuth

1. Crea un proyecto en Google Cloud.
2. Configura la pantalla de consentimiento OAuth:
   - Tipo: External.
   - Scopes: `openid`, `email`, `profile`.
3. Crea un cliente OAuth de tipo **Web application**.
4. Agrega el redirect URI:

```text
https://hlzviundqqvrdhdrfmno.supabase.co/auth/v1/callback
```

5. Agrega los orígenes autorizados:

```text
https://www.sbmtech.pe
https://sbmtech.pe
http://localhost:8000
```

6. Copia `Client ID` y `Client Secret` en Supabase:
   **Authentication → Providers → Google**.
7. En **Authentication → URL Configuration**, configura:
   - Site URL: `https://www.sbmtech.pe`
   - Redirect URLs: `https://www.sbmtech.pe/**`,
     `https://sbmtech.pe/**`, `http://localhost:8000/**`.

Mientras la app de Google esté en modo prueba, solo los correos de prueba podrán
entrar. Publícala cuando esté lista.

## 5. Configurar la página de cuenta

`assets/js/supabase-config.js` contiene la URL y la clave pública. Es seguro que
estén en el navegador; la seguridad real está en RLS.

```js
window.SBM_SUPABASE = {
  url: 'https://hlzviundqqvrdhdrfmno.supabase.co',
  anonKey: 'TU_CLAVE_PUBLICA_ACTUAL'
};
```

No incluyas `service_role`, contraseñas de base de datos ni claves de Resend.

## 6. Variables de entorno de Vercel

Para las funciones de backend de las siguientes fases:

| Variable | Uso |
|---|---|
| `SUPABASE_URL` | URL del proyecto |
| `SUPABASE_ANON_KEY` | Clave pública |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo backend; nunca en el navegador |
| `RESEND_API_KEY` | Correos |
| `CONTACT_FROM_EMAIL` | Remitente verificado |
| `UPSTASH_REDIS_REST_URL` | Límites y reclamos |
| `UPSTASH_REDIS_REST_TOKEN` | Token de Upstash |

Configúralas en **Vercel → Settings → Environment Variables** para Production y
Preview.

## 7. Probar

1. Abre `https://www.sbmtech.pe/cuenta.html`.
2. Pulsa **Continuar con Google**.
3. Autoriza la cuenta.
4. Edita nombre, teléfono y ciudad.
5. Cierra sesión y vuelve a entrar.
6. Verifica en Supabase que el perfil se actualizó y que el rol del
   administrador aparece en `user_roles`.

## 8. Próximas migraciones

- `0003_orders_payments.sql`: pedidos, pagos, suscripciones, entitlements,
  webhooks y reembolsos.
- `0004_accounting.sql`: egresos, comprobantes internos y reportes.

Mientras tanto, `0002_catalog_academy.sql` deja el catálogo y SBM Academy con
RLS, pero los productos están en borrador y no hay precios cargados. Cargar
precios solo cuando el gerente los apruebe y el contador confirme el IGV.
