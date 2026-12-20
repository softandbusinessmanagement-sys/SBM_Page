# Seguridad de Google Apps Script — pendientes externos

Este documento registra el estado de la integración de inventario con Google
Apps Script después de la Fase 0 y las acciones que deben realizarse fuera del
repositorio.

## Estado actual del repositorio

- `Sistemas Excel/inventario-main/script.js` ya no contiene una URL de
  implementación hardcodeada. La URL se configura en el navegador y se guarda en
  `localStorage` con la clave `sbm:inventario:scriptUrl`.
- `Sistemas Excel/inventario-main/sg.js` conserva el marcador
  `REEMPLAZA_CON_TU_SPREADSHEET_ID`; no se sirve en producción
  (`/Sistemas%20Excel/inventario-main/sg.js` responde `404`).
- El despliegue actual no incluye el endpoint antiguo en `script.js`.
- El historial de Git conserva versiones anteriores de `script.js` con la URL
  antigua y de `sg.js` con el ID de hoja. Esos valores deben considerarse
  expuestos aunque ya no estén en la versión actual.

**Importante:** revocar la implementación antigua de Apps Script es una acción
que solo puede hacer la cuenta de Google propietaria del proyecto. No se puede
realizar desde este repositorio ni desde Vercel.

## Verificación realizada (20 de diciembre de 2026)

Se probó la URL de implementación antigua que quedó en el historial de Git. El
servidor respondió con un redirect `302` hacia `script.googleusercontent.com` e
incluyó un `user_content_key` en la URL de destino. No se pudo seguir la
redirección porque el entorno de revisión no resolvió el host
`script.googleusercontent.com`, pero el `302` es una señal de que la
implementación **sigue existiendo y respondiendo**.

**Prioridad:** alta. Revocar o archivar esa implementación antes de continuar
con las fases de plataforma. Mientras siga activa, cualquier persona que conozca
la URL antigua puede intentar invocarla.

Comprobaciones adicionales:

- La versión actual del repositorio no contiene la URL antigua ni el ID real de
  la hoja.
- El `script.js` desplegado ya no expone el endpoint.
- `sg.js` no se sirve en producción (`404`).
- El historial de Git conserva los valores antiguos; se consideran expuestos.

## Acciones obligatorias en Google Apps Script

1. Entrar a <https://script.google.com> con la cuenta propietaria del proyecto.
2. Abrir el proyecto de Apps Script usado por `inventario-main`.
3. Ir a **Implementar → Gestionar implementaciones**.
4. **Archivar o eliminar** la implementación antigua que se usó en el sitio.
   Esto invalida la URL `/exec` anterior.
5. Crear una **nueva implementación**:
   - Tipo: **Aplicación web**.
   - Ejecutar como: **Yo**.
   - Quién tiene acceso: la opción más restrictiva que permita el uso previsto
     (idealmente solo las personas que usarán el inventario; si el formulario
     debe funcionar sin login, revisar el riesgo antes de elegir “Cualquier
     persona”).
6. Copiar la nueva URL terminada en `/exec`.
7. Abrir el inventario en producción, entrar a **Configuración** y guardar la
   nueva URL en el campo correspondiente. No pegarla en el repositorio.
8. Probar una operación de lectura y una de escritura con datos de prueba.

## Acciones obligatorias en Google Sheets

1. Abrir la hoja de cálculo asociada.
2. Revisar **Compartir → Acceso general**. Debe quedar en **Restringido**.
3. Revisar la lista de personas con acceso y retirar las que no correspondan.
4. Si la hoja pudo haber estado expuesta, crear una copia nueva, actualizar el
   ID en el código de Apps Script y dejar la hoja anterior sin acceso.
5. Verificar que la hoja no esté publicada en la web.

## Rotación y limpieza de historial

La rotación de la implementación y de los permisos de la hoja es suficiente para
cortar el acceso. Si además se desea eliminar los valores antiguos del historial
de Git:

- Es una reescritura de historia (`git filter-repo` o BFG) y requiere
  `force-push`.
- Cambia los hashes de todos los commits y obliga a que todos los colaboradores
  vuelvan a clonar el repositorio.
- No se ejecutó porque no es necesario para invalidar el acceso y porque debe
  coordinarse explícitamente con el propietario del repositorio.

## Verificación rápida

```bash
# No debe haber endpoints antiguos en el código actual
grep -R "AKfycb" --exclude-dir=.git --exclude-dir=node_modules .

# El código de Apps Script no debe servirse
curl -I "https://www.sbmtech.pe/Sistemas%20Excel/inventario-main/sg.js"
# Esperado: 404

# La nueva URL debe estar configurada solo en el navegador
# (localStorage: sbm:inventario:scriptUrl)
```

## Pendientes de otras credenciales

- Configurar las variables de Resend y Upstash en Vercel.
- Verificar el dominio en Resend antes de probar contacto y reclamos.
- No publicar claves de servicio, tokens de Mercado Pago ni claves de Supabase
  en el repositorio ni en variables `VITE_*`.
