/*
 * Configuración pública de Supabase para SBM TECH.
 *
 * Esta clave es una "publishable key": está diseñada para el navegador y no
 * otorga acceso por sí sola. Los permisos reales los controla Row Level
 * Security en la base de datos.
 *
 * NUNCA coloques aquí la secret key, la service_role key, contraseñas de base
 * de datos ni claves de Resend.
 *
 * Pasos:
 * 1. Rota las claves expuestas en Supabase (Project Settings → API Keys).
 * 2. Copia la nueva publishable key (sb_publishable_...) en el valor de abajo.
 * 3. Si cambias de proyecto, actualiza también la URL.
 *
 * No pegues esta clave ni ninguna otra clave privada en chats o issues.
 */
window.SBM_SUPABASE = {
  url: 'https://hlzviundqqvrdhdrfmno.supabase.co',
  anonKey: 'REEMPLAZAR_CON_PUBLISHABLE_KEY'
};
