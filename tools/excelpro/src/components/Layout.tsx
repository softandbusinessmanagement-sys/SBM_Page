import { Outlet, Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Menu, X, Home, Grid3X3, Tool, DollarSign, User, LogIn, LogOut } from 'lucide-react';
import { useAuth } from '@shared/auth/useAuth';
import { useState, useEffect } from 'react';

export function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location]);

  const navLinks = [
    { to: '/', label: 'Inicio', icon: <Home className="w-5 h-5" /> },
    { to: '/tools', label: 'Herramientas', icon: <Tool className="w-5 h-5" /> },
    { to: '/pricing', label: 'Planes', icon: <DollarSign className="w-5 h-5" /> },
    ...(user ? [
      { to: '/account', label: 'Cuenta', icon: <User className="w-5 h-5" /> },
    ] : []),
  ];

  return (
    <div className="min-h-screen bg-dark-900">
      {/* Header */}
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5 }}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled 
            ? 'bg-dark-900/90 backdrop-blur-lg border-b border-primary/10' 
            : 'bg-transparent'
        }`}
      >
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary-dark rounded-xl flex items-center justify-center">
                  <span className="text-white font-bold text-lg">E</span>
                </div>
                <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-pulse" />
              </div>
              <div className="hidden sm:block">
                <div className="text-white font-bold text-lg">EXCELPRO</div>
                <div className="text-xs text-text-secondary">SBM TECH</div>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    location.pathname === link.to
                      ? 'bg-primary/10 text-primary'
                      : 'text-text-secondary hover:bg-dark-800 hover:text-white'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Auth Buttons */}
            <div className="hidden md:flex items-center gap-3">
              {user ? (
                <>
                  <button
                    onClick={logout}
                    className="px-4 py-2 bg-dark-800 text-text-secondary rounded-lg text-sm font-medium hover:bg-dark-700 transition-colors"
                  >
                    <LogOut className="w-4 h-4 inline mr-2" />
                    Cerrar Sesión
                  </button>
                  {user.photoURL && (
                    <img
                      src={user.photoURL}
                      alt="User"
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  )}
                </>
              ) : (
                <Link
                  to="/login"
                  className="px-4 py-2 bg-primary text-dark-900 rounded-lg text-sm font-semibold hover:bg-primary-dark transition-colors"
                >
                  <LogIn className="w-4 h-4 inline mr-2" />
                  Iniciar Sesión
                </Link>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg bg-dark-800 text-white hover:bg-dark-700 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="md:hidden pb-4"
            >
              <div className="flex flex-col gap-2">
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-white bg-dark-800 hover:bg-dark-700 transition-colors"
                  >
                    {link.icon}
                    {link.label}
                  </Link>
                ))}
                
                {user ? (
                  <button
                    onClick={logout}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-red-400 bg-dark-800 hover:bg-dark-700 transition-colors"
                  >
                    <LogOut className="w-5 h-5" />
                    Cerrar Sesión
                  </button>
                ) : (
                  <Link
                    to="/login"
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-white bg-primary hover:bg-primary-dark transition-colors"
                  >
                    <LogIn className="w-5 h-5" />
                    Iniciar Sesión
                  </Link>
                )}
              </div>
            </motion.div>
          )}
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="pt-16">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-dark-900 border-t border-primary/5 py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* Brand */}
            <div>
              <Link to="/" className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary-dark rounded-xl flex items-center justify-center">
                  <span className="text-white font-bold text-lg">E</span>
                </div>
                <div>
                  <div className="text-white font-bold text-lg">EXCELPRO</div>
                  <div className="text-xs text-text-secondary">SBM TECH</div>
                </div>
              </Link>
              <p className="text-text-secondary text-sm">
                Suite de herramientas profesionales para trabajar con archivos Excel y CSV.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="text-white font-semibold mb-4">Enlaces Rápidos</h4>
              <div className="flex flex-col gap-2">
                <Link to="/" className="text-text-secondary text-sm hover:text-primary transition-colors">
                  Inicio
                </Link>
                <Link to="/tools" className="text-text-secondary text-sm hover:text-primary transition-colors">
                  Herramientas
                </Link>
                <Link to="/pricing" className="text-text-secondary text-sm hover:text-primary transition-colors">
                  Planes
                </Link>
              </div>
            </div>

            {/* Legal */}
            <div>
              <h4 className="text-white font-semibold mb-4">Legal</h4>
              <div className="flex flex-col gap-2">
                <Link to="#" className="text-text-secondary text-sm hover:text-primary transition-colors">
                  Términos de Servicio
                </Link>
                <Link to="#" className="text-text-secondary text-sm hover:text-primary transition-colors">
                  Política de Privacidad
                </Link>
                <Link to="#" className="text-text-secondary text-sm hover:text-primary transition-colors">
                  Cookies
                </Link>
              </div>
            </div>

            {/* SBM TECH */}
            <div>
              <h4 className="text-white font-semibold mb-4">SBM TECH</h4>
              <div className="flex flex-col gap-2">
                <a
                  href="https://sbmtech.pe"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-text-secondary text-sm hover:text-primary transition-colors"
                >
                  Sitio Web Principal
                </a>
                <a
                  href="https://wa.me/51973012326"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-text-secondary text-sm hover:text-primary transition-colors"
                >
                  Soporte WhatsApp
                </a>
                <a
                  href="mailto:sbm.tech.eirl@gmail.com"
                  className="text-text-secondary text-sm hover:text-primary transition-colors"
                >
                  Correo Electrónico
                </a>
              </div>
            </div>
          </div>

          <div className="border-t border-primary/5 pt-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <p className="text-text-secondary text-sm">
                &copy; 2026 SBM TECH E.I.R.L. Todos los derechos reservados.
              </p>
              <p className="text-text-secondary text-sm">
                Hecho con <span className="text-red-500">❤️</span> en Huancayo, Perú 🇵🇪
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* WhatsApp Float Button */}
      <a
        href="https://wa.me/51973012326?text=Hola%20SBM%20TECH%2C%20tengo%20una%20pregunta%20sobre%20EXCELPRO"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 flex items-center justify-center w-14 h-14 bg-green-500 rounded-full shadow-lg hover:bg-green-600 transition-colors"
      >
        <i className="fab fa-whatsapp text-white text-2xl" />
      </a>

      {/* Back to Top */}
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className={`fixed bottom-20 right-6 z-50 flex items-center justify-center w-12 h-12 bg-dark-800 rounded-full shadow-lg hover:bg-dark-700 transition-all duration-300 ${
          scrolled ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <i className="fas fa-chevron-up text-primary text-xl" />
      </button>
    </div>
  );
}
