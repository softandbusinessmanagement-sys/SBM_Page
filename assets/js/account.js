(() => {
  'use strict';

  const config = window.SBM_SUPABASE || {};
  const loadingView = document.getElementById('accountLoading');
  const authView = document.getElementById('authView');
  const profileView = document.getElementById('profileView');
  const googleLogin = document.getElementById('googleLogin');
  const authMessage = document.getElementById('authMessage');
  const profileForm = document.getElementById('profileForm');
  const profileMessage = document.getElementById('profileMessage');
  const profileEmail = document.getElementById('profileEmail');
  const profileName = document.getElementById('profileName');
  const profilePhone = document.getElementById('profilePhone');
  const profileCity = document.getElementById('profileCity');
  const summaryEmail = document.getElementById('summaryEmail');
  const summaryRole = document.getElementById('summaryRole');
  const logoutButton = document.getElementById('logout');
  const saveButton = document.getElementById('saveProfile');

  const roleLabels = {
    superadmin: 'Superadministrador',
    admin: 'Administrador',
    contador: 'Contador',
    soporte: 'Soporte',
    contenido: 'Contenido',
    cliente: 'Cliente',
    alumno: 'Alumno'
  };

  const showMessage = (element, text, type = 'info') => {
    if (!element) return;
    element.textContent = text;
    element.dataset.type = type;
  };

  const showView = (view) => {
    if (loadingView) loadingView.hidden = true;
    if (authView) authView.hidden = view !== 'auth';
    if (profileView) profileView.hidden = view !== 'profile';
  };

  const supabaseConfigured =
    Boolean(config.url && config.anonKey) &&
    !String(config.anonKey).startsWith('REEMPLAZAR_');

  if (!window.supabase || !supabaseConfigured) {
    showView('auth');
    if (googleLogin) googleLogin.disabled = true;
    showMessage(
      authMessage,
      'El acceso con Google estará disponible muy pronto. Estamos terminando de configurar tu cuenta; mientras tanto puedes escribirnos por WhatsApp.',
      'error'
    );
    return;
  }

  const client = window.supabase.createClient(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });

  let currentUser = null;

  const loadProfile = async (user) => {
    const { data, error } = await client
      .from('profiles')
      .select('id, full_name, phone, city')
      .eq('id', user.id)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      const fallbackName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        '';

      const { error: insertError } = await client.from('profiles').insert({
        id: user.id,
        full_name: fallbackName,
        avatar_url: user.user_metadata?.avatar_url || null
      });

      if (insertError && insertError.code !== '23505') throw insertError;

      const { data: created, error: readError } = await client
        .from('profiles')
        .select('id, full_name, phone, city')
        .eq('id', user.id)
        .maybeSingle();

      if (readError) throw readError;
      return created || { id: user.id, full_name: fallbackName, phone: null, city: null };
    }

    return data;
  };

  const loadRole = async (user) => {
    const { data, error } = await client
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);

    if (error) return 'alumno';
    if (!data || !data.length) return 'alumno';

    const priority = ['superadmin', 'admin', 'contador', 'soporte', 'contenido', 'cliente', 'alumno'];
    const roles = data.map((item) => item.role);
    return priority.find((role) => roles.includes(role)) || roles[0];
  };

  const renderProfile = async (user) => {
    currentUser = user;
    profileEmail.value = user.email || '';
    summaryEmail.textContent = user.email || '—';

    try {
      const [profile, role] = await Promise.all([loadProfile(user), loadRole(user)]);
      profileName.value = profile.full_name || '';
      profilePhone.value = profile.phone || '';
      profileCity.value = profile.city || '';
      summaryRole.textContent = roleLabels[role] || 'Cuenta';
      showView('profile');
    } catch (error) {
      showView('auth');
      showMessage(
        authMessage,
        'No se pudo cargar tu perfil. Revisa tu conexión o escríbenos por WhatsApp.',
        'error'
      );
      console.error('SBM account profile error:', error);
    }
  };

  const handleSession = async (session) => {
    if (!session?.user) {
      currentUser = null;
      showView('auth');
      showMessage(authMessage, '');
      return;
    }

    await renderProfile(session.user);
  };

  googleLogin?.addEventListener('click', async () => {
    googleLogin.disabled = true;
    showMessage(authMessage, 'Abriendo Google…');

    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo }
    });

    if (error) {
      googleLogin.disabled = false;
      showMessage(authMessage, `No se pudo iniciar sesión: ${error.message}`, 'error');
    }
  });

  profileForm?.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!currentUser) {
      showMessage(profileMessage, 'Tu sesión expiró. Vuelve a ingresar.', 'error');
      return;
    }

    const fullName = profileName.value.trim();
    if (!fullName) {
      showMessage(profileMessage, 'Escribe tu nombre completo.', 'error');
      profileName.focus();
      return;
    }

    saveButton.disabled = true;
    showMessage(profileMessage, 'Guardando…');

    const updates = {
      full_name: fullName,
      phone: profilePhone.value.trim() || null,
      city: profileCity.value.trim() || null
    };

    const { error } = await client
      .from('profiles')
      .update(updates)
      .eq('id', currentUser.id);

    saveButton.disabled = false;

    if (error) {
      showMessage(profileMessage, `No se pudo guardar: ${error.message}`, 'error');
      return;
    }

    showMessage(profileMessage, 'Datos actualizados correctamente.', 'success');
  });

  logoutButton?.addEventListener('click', async () => {
    logoutButton.disabled = true;
    await client.auth.signOut();
    window.location.reload();
  });

  client.auth
    .getSession()
    .then(({ data, error }) => {
      if (error) {
        showView('auth');
        showMessage(authMessage, 'No se pudo comprobar la sesión. Intenta nuevamente.', 'error');
        return;
      }
      handleSession(data.session);
    })
    .catch((error) => {
      showView('auth');
      showMessage(authMessage, 'No se pudo comprobar la sesión. Intenta nuevamente.', 'error');
      console.error('SBM account session error:', error);
    });

  client.auth.onAuthStateChange((_event, session) => {
    handleSession(session);
  });
})();
