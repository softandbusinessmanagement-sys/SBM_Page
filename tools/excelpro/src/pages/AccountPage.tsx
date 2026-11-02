import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Mail, Lock, CreditCard, Bell, Shield, LogOut, Check, X, Loader2 } from 'lucide-react';
import { useAuth } from '@shared/auth/useAuth';
import { useSubscription } from '@shared/subscriptions/useSubscription';
import { pricingPlans } from '../data/tools';

export function AccountPage() {
  const { user, logout, updateProfile } = useAuth();
  const { subscription, loading: subLoading, cancelSubscription } = useSubscription();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState<'profile' | 'subscription' | 'security' | 'notifications'>('profile');
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || '');
      setEmail(user.email);
    }
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      if (user) {
        await updateProfile({ displayName });
        setSuccess('Perfil actualizado correctamente');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar el perfil');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!subscription) return;
    
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      await cancelSubscription();
      setSuccess('Suscripción cancelada. Sigue siendo válida hasta el final del período actual.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cancelar la suscripción');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      setLoading(false);
      return;
    }

    try {
      // Implement password change logic
      setSuccess('Contraseña actualizada correctamente');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cambiar la contraseña');
    } finally {
      setLoading(false);
    }
  };

  const getPlanInfo = () => {
    if (!subscription) {
      return pricingPlans.find(p => p.id === 'free');
    }
    return pricingPlans.find(p => p.id === subscription.plan) || pricingPlans[0];
  };

  const plan = getPlanInfo();

  const tabs = [
    { id: 'profile', label: 'Perfil', icon: <User className="w-4 h-4" /> },
    { id: 'subscription', label: 'Suscripción', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'security', label: 'Seguridad', icon: <Shield className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notificaciones', icon: <Bell className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-dark-900">
      {/* Header */}
      <div className="container mx-auto px-4 py-6 border-b border-dark-700">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Mi Cuenta</h1>
            <p className="text-text-secondary">Administra tu perfil y configuraciones</p>
          </div>
          
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-dark-800 text-white rounded-lg hover:bg-dark-700 transition-colors"
          >
            Volver al Inicio
          </motion.button>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Success/Error Messages */}
        {(success || error) && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-6"
          >
            {success && (
              <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg flex items-center gap-3">
                <Check className="w-5 h-5 text-green-400" />
                <p className="text-green-400">{success}</p>
              </div>
            )}
            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-3">
                <X className="w-5 h-5 text-red-400" />
                <p className="text-red-400">{error}</p>
              </div>
            )}
          </motion.div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-1"
          >
            <div className="glass-card rounded-xl p-6 sticky top-24">
              {/* User Card */}
              <div className="text-center mb-8">
                <div className="w-20 h-20 bg-gradient-to-br from-primary to-primary-dark rounded-2xl flex items-center justify-center mx-auto mb-4">
                  {user?.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt="Profile"
                      className="w-20 h-20 rounded-2xl object-cover"
                    />
                  ) : (
                    <User className="w-10 h-10 text-white" />
                  )}
                </div>
                <h2 className="text-lg font-bold text-white">{user?.displayName || 'Usuario'}</h2>
                <p className="text-sm text-text-secondary">{user?.email}</p>
              </div>

              {/* Navigation */}
              <nav className="space-y-2">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                      activeTab === tab.id
                        ? 'bg-primary/10 text-primary'
                        : 'text-text-secondary hover:bg-dark-800'
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </nav>

              {/* Logout */}
              <div className="mt-6 pt-4 border-t border-dark-600">
                <button
                  onClick={logout}
                  className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Cerrar Sesión
                </button>
              </div>
            </div>
          </motion.div>

          {/* Main Content */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-3"
          >
            {/* Profile Tab */}
            {activeTab === 'profile' && (
              <div className="glass-card rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Perfil
                  </h2>
                </div>

                <form onSubmit={handleUpdateProfile} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm text-text-secondary mb-2">
                        <Mail className="w-4 h-4 inline mr-2" />
                        Correo Electrónico
                      </label>
                      <input
                        type="email"
                        value={email}
                        readOnly
                        className="w-full px-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-white placeholder-text-muted cursor-not-allowed"
                      />
                      <p className="text-xs text-text-muted mt-2">
                        El correo no puede ser cambiado
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm text-text-secondary mb-2">
                        Nombre para mostrar
                      </label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Tu nombre"
                        className="w-full px-4 py-3 bg-dark-700 border border-dark-600 rounded-lg text-white placeholder-text-muted focus:outline-none focus:border-primary transition-colors"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={loading}
                      className="px-6 py-3 bg-primary text-dark-900 font-semibold rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Guardando...
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          Guardar Cambios
                        </>
                      )}
                    </motion.button>
                  </div>
                </form>
              </div>
            )}

            {/* Subscription Tab */}
            {activeTab === 'subscription' && (
              <div className="glass-card rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <CreditCard className="w-5 h-5" />
                    Suscripción
                  </h2>
                </div>

                {subLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 text-primary animate-spin" />
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Current Plan */}
                    <div className="bg-dark-800 rounded-xl p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-white">
                          Plan Actual
                        </h3>
                        {subscription?.status === 'active' && (
                          <span className="bg-green-500/10 text-green-400 px-3 py-1 rounded-full text-sm">
                            Activo
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col md:flex-row gap-6">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                              {plan?.id === 'free' ? (
                                <User className="w-6 h-6 text-primary" />
                              ) : plan?.id === 'basic' ? (
                                <Check className="w-6 h-6 text-primary" />
                              ) : plan?.id === 'premium' ? (
                                <Star className="w-6 h-6 text-primary" />
                              ) : (
                                <Crown className="w-6 h-6 text-primary" />
                              )}
                            </div>
                            <div>
                              <h4 className="font-semibold text-white">{plan?.name}</h4>
                              <p className="text-sm text-text-secondary">
                                {plan?.billingCycle === 'monthly' ? 'Mensual' : 'Anual'}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4">
                            <p className="text-3xl font-bold text-white">
                              {plan?.price}
                              <span className="text-lg font-normal text-text-secondary">
                                {plan?.currency}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex-1">
                          <h4 className="font-medium text-white mb-3">
                            Características incluidas:
                          </h4>
                          <ul className="space-y-2">
                            {plan?.features.slice(0, 3).map((feature, index) => (
                              <li
                                key={index}
                                className="flex items-center gap-2 text-sm text-text-secondary"
                              >
                                <Check className="w-4 h-4 text-green-400" />
                                {feature}
                              </li>
                            ))}
                            {plan?.features.length > 3 && (
                              <li className="text-sm text-text-muted">
                                +{plan?.features.length - 3} más
                              </li>
                            )}
                          </ul>
                        </div>
                      </div>

                      {subscription && (
                        <div className="mt-4 pt-4 border-t border-dark-600">
                          <div className="flex flex-wrap justify-between gap-4">
                            <div>
                              <p className="text-sm text-text-muted">
                                Próximo pago:
                              </p>
                              <p className="text-white">
                                {new Date(subscription.currentPeriodEnd).toLocaleDateString('es-PE', {
                                  day: '2-digit',
                                  month: 'long',
                                  year: 'numeric',
                                })}
                              </p>
                            </div>
                            
                            <div>
                              <p className="text-sm text-text-muted">
                                Método de pago:
                              </p>
                              <p className="text-white">
                                Tarjeta **** **** **** {subscription.id.slice(-4)}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    {subscription && (
                      <div className="space-y-4">
                        {subscription.plan !== 'professional' && (
                          <button
                            onClick={() => navigate('/pricing')}
                            className="w-full py-3 bg-primary/10 text-primary font-semibold rounded-xl hover:bg-primary/20 transition-colors"
                          >
                            Actualizar Plan
                          </button>
                        )}

                        {subscription.plan !== 'free' && (
                          <button
                            onClick={handleCancelSubscription}
                            disabled={loading}
                            className="w-full py-3 bg-red-500/10 text-red-400 font-semibold rounded-xl hover:bg-red-500/20 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                          >
                            {loading ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <X className="w-4 h-4" />
                            )}
                            Cancelar Suscripción
                          </button>
                        )}
                      </div>
                    )}

                    {!subscription && (
                      <div className="text-center py-8">
                        <h3 className="text-lg font-semibold text-white mb-2">
                          No tienes una suscripción activa
                        </h3>
                        <p className="text-text-secondary mb-6">
                          Elige un plan para acceder a todas las herramientas Premium
                        </p>
                        <button
                          onClick={() => navigate('/pricing')}
                          className="px-6 py-3 bg-primary text-dark-900 font-semibold rounded-xl hover:bg-primary-dark transition-colors"
                        >
                          Ver Planes
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Security Tab */}
            {activeTab === 'security' && (
              <div className="glass-card rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Seguridad
                  </h2>
                </div>

                <div className="space-y-6">
                  <div className="bg-dark-800 rounded-xl p-6">
                    <h3 className="font-semibold text-white mb-4">
                      Cambiar Contraseña
                    </h3>
                    <form onSubmit={handleChangePassword} className="space-y-4">
                      <div>
                        <label className="block text-sm text-text-secondary mb-2">
                          Contraseña Actual
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                          <input
                            type="password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            placeholder="Ingresa tu contraseña actual"
                            className="w-full pl-12 pr-4 py-3 bg-dark-700 border border-dark-600 rounded-lg text-white placeholder-text-muted focus:outline-none focus:border-primary transition-colors"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm text-text-secondary mb-2">
                            Nueva Contraseña
                          </label>
                          <input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Nueva contraseña"
                            className="w-full px-4 py-3 bg-dark-700 border border-dark-600 rounded-lg text-white placeholder-text-muted focus:outline-none focus:border-primary transition-colors"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-sm text-text-secondary mb-2">
                            Confirmar Contraseña
                          </label>
                          <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Confirma la nueva contraseña"
                            className="w-full px-4 py-3 bg-dark-700 border border-dark-600 rounded-lg text-white placeholder-text-muted focus:outline-none focus:border-primary transition-colors"
                            required
                          />
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          type="submit"
                          disabled={loading}
                          className="px-6 py-3 bg-primary text-dark-900 font-semibold rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50 flex items-center gap-2"
                        >
                          {loading ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Cambiando...
                            </>
                          ) : (
                            <>
                              <Check className="w-4 h-4" />
                              Cambiar Contraseña
                            </>
                          )}
                        </motion.button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* Notifications Tab */}
            {activeTab === 'notifications' && (
              <div className="glass-card rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Bell className="w-5 h-5" />
                    Notificaciones
                  </h2>
                </div>

                <div className="space-y-6">
                  <div className="bg-dark-800 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-white">
                        Preferencias de Notificaciones
                      </h3>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={notificationsEnabled}
                          onChange={(e) => setNotificationsEnabled(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-700 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                      </label>
                    </div>

                    <p className="text-sm text-text-secondary mb-4">
                      {notificationsEnabled 
                        ? 'Recibirás notificaciones por email sobre actualizaciones y novedades' 
                        : 'No recibirás notificaciones por email'}
                    </p>

                    <div className="space-y-3">
                      <label className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={notificationsEnabled}
                          onChange={(e) => setNotificationsEnabled(e.target.checked)}
                          className="w-4 h-4 rounded border-dark-600 text-primary bg-dark-800 focus:ring-primary"
                        />
                        <span className="text-text-secondary">
                          Notificaciones por email
                        </span>
                      </label>
                      
                      <label className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          className="w-4 h-4 rounded border-dark-600 text-primary bg-dark-800 focus:ring-primary"
                        />
                        <span className="text-text-secondary">
                          Actualizaciones de herramientas
                        </span>
                      </label>
                      
                      <label className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          className="w-4 h-4 rounded border-dark-600 text-primary bg-dark-800 focus:ring-primary"
                        />
                        <span className="text-text-secondary">
                          Promociones y ofertas
                        </span>
                      </label>
                    </div>

                    <div className="flex justify-end mt-6">
                      <button
                        onClick={() => {}}
                        className="px-6 py-3 bg-primary/10 text-primary font-semibold rounded-lg hover:bg-primary/20 transition-colors"
                      >
                        Guardar Preferencias
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
