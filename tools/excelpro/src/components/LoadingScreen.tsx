import { motion } from 'framer-motion';
import { FileText, Table, Loader2 } from 'lucide-react';

export function LoadingScreen() {
  const icons = [
    { Icon: FileText, color: 'text-cyan-400' },
    { Icon: Table, color: 'text-blue-400' },
    { Icon: FileText, color: 'text-purple-400' },
  ];

  return (
    <div className="fixed inset-0 bg-dark-900 z-50 flex items-center justify-center">
      <div className="text-center">
        {/* Logo */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="relative inline-block mb-8"
        >
          <div className="w-20 h-20 bg-gradient-to-br from-primary to-primary-dark rounded-2xl flex items-center justify-center">
            <span className="text-white font-bold text-3xl">E</span>
          </div>
          <div className="absolute -bottom-2 -right-2 w-5 h-5 bg-green-400 rounded-full animate-pulse" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="mb-6"
        >
          <h2 className="text-2xl font-bold text-white mb-2">EXCELPRO</h2>
          <p className="text-text-secondary">Cargando herramientas...</p>
        </motion.div>

        {/* Animated Icons */}
        <div className="flex justify-center gap-4 mb-8">
          {icons.map((item, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + index * 0.15, duration: 0.5 }}
              whileHover={{ scale: 1.2 }}
            >
              <item.Icon className={`w-8 h-8 ${item.color}`} />
            </motion.div>
          ))}
        </div>

        {/* Progress Bar */}
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: '100%' }}
          transition={{ duration: 2, ease: 'easeInOut' }}
          className="w-64 h-1 bg-dark-700 rounded-full overflow-hidden mx-auto mb-4"
        >
          <motion.div
            className="h-full bg-gradient-to-r from-primary to-primary-dark"
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ duration: 2, ease: 'easeInOut' }}
          />
        </motion.div>

        <p className="text-xs text-text-muted">
          SBM TECH - Software & Business Management Technologies E.I.R.L.
        </p>
      </div>
    </div>
  );
}
