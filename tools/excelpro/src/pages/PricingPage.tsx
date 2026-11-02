import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X, Star, Crown } from 'lucide-react';
import { pricingPlans, faq } from '../data/tools';
import { CTASection } from '../components/CTASection';
import { Link } from 'react-router-dom';

type BillingCycle = 'monthly' | 'yearly';

export function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setExpandedFaq(expandedFaq === index ? null : index);
  };

  const yearlyPlans = pricingPlans.map(plan => ({
    ...plan,
    price: Math.round(plan.price * 12 * 0.88), // 12% discount
    billingCycle: 'yearly' as const,
  }));

  const displayedPlans = billingCycle === 'monthly' ? pricingPlans : yearlyPlans;

  return (
    <div className="min-h-screen bg-dark-900">
      {/* Hero */}
      <section className="pt-24 pb-16">
        <div className="container mx-auto px-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-3xl md:text-5xl font-bold text-white mb-4">
              Planes y <span className="text-gradient">Precios</span>
            </h1>
            <p className="text-lg text-text-secondary max-w-2xl mx-auto">
              Elige el plan que mejor se adapte a tus necesidades. Todos los planes incluyen acceso a herramientas básicas.
            </p>
          </motion.div>

          {/* Billing Toggle */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex justify-center mb-12"
          >
            <div className="flex bg-dark-800 rounded-xl p-1 border border-dark-600">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-6 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                  billingCycle === 'monthly'
                    ? 'bg-primary text-dark-900'
                    : 'text-text-secondary hover:bg-dark-700'
                }`}
              >
                Mensual
              </button>
              <button
                onClick={() => setBillingCycle('yearly')}
                className={`px-6 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                  billingCycle === 'yearly'
                    ? 'bg-primary text-dark-900'
                    : 'text-text-secondary hover:bg-dark-700'
                }`}
              >
                Anual (Ahorra 12%)
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {displayedPlans.map((plan, index) => (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -8, scale: 1.02 }}
                className={`glass-card p-8 rounded-2xl border-2 relative ${
                  plan.popular 
                    ? 'border-primary ring-2 ring-primary/20' 
                    : 'border-dark-600'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <span className="bg-gradient-to-r from-amber-500 to-orange-500 text-dark-900 text-xs font-bold px-4 py-1 rounded-full">
                      MÁS POPULAR
                    </span>
                  </div>
                )}

                <div className="mb-6">
                  <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                    {plan.name}
                    {plan.id === 'professional' && <Crown className="w-5 h-5 text-yellow-400" />}
                  </h3>
                  
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold text-white">{plan.price}</span>
                    <span className="text-lg text-text-secondary">{plan.currency}</span>
                    <span className="text-sm text-text-muted">
                      /{billingCycle === 'monthly' ? 'mes' : 'año'}
                    </span>
                  </div>
                </div>

                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, featureIndex) => (
                    <li
                      key={featureIndex}
                      className="flex items-start gap-3 text-sm text-text-secondary"
                    >
                      <Check className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`w-full py-3 rounded-xl font-semibold transition-all duration-200 ${
                    plan.id === 'free'
                      ? 'bg-dark-700 text-white hover:bg-dark-600 border border-dark-600'
                      : plan.popular
                        ? 'bg-gradient-to-r from-primary to-primary-dark text-dark-900'
                        : 'bg-primary/10 text-primary hover:bg-primary/20'
                  }`}
                >
                  {plan.id === 'free' ? 'Comenzar Gratis' : 'Seleccionar Plan'}
                </motion.button>

                {plan.id === 'professional' && (
                  <div className="mt-4 text-center">
                    <span className="text-xs text-text-muted">
                      Ideal para empresas y uso intensivo
                    </span>
                  </div>
                )}
              </motion.div>
            ))}
          </motion.div>

          {/* Comparison Table */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
            className="mt-16 glass-card rounded-2xl overflow-hidden"
          >
            <div className="p-6 border-b border-dark-600">
              <h3 className="text-lg font-semibold text-white">
                Comparación de Planes
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-dark-600">
                    <th className="p-4 text-left text-sm font-medium text-text-secondary">
                      Característica
                    </th>
                    {pricingPlans.map((plan) => (
                      <th
                        key={plan.id}
                        className="p-4 text-center text-sm font-medium text-white"
                      >
                        {plan.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    'Acceso a herramientas básicas',
                    'Acceso a herramientas Premium',
                    'Operaciones diarias',
                    'Tamaño máximo por archivo',
                    'Sin marca de agua',
                    'Exportación en múltiples formatos',
                    'Soporte prioritario',
                    'Soporte telefónico',
                    'Procesamiento por lotes',
                    'API de acceso',
                    'Asesoría personalizada',
                  ].map((feature, rowIndex) => (
                    <tr
                      key={rowIndex}
                      className="border-b border-dark-700/50 last:border-0"
                    >
                      <td className="p-4 text-sm text-text-secondary">
                        {feature}
                      </td>
                      {pricingPlans.map((plan, colIndex) => {
                        const hasFeature = () => {
                          switch (feature) {
                            case 'Acceso a herramientas básicas':
                              return true;
                            case 'Acceso a herramientas Premium':
                              return plan.premiumTools;
                            case 'Operaciones diarias':
                              return plan.maxOperations === null ? 'Ilimitadas' : `${plan.maxOperations}+`;
                            case 'Tamaño máximo por archivo':
                              return plan.maxFiles === 5 ? '10MB' : 
                                     plan.maxFiles === 50 ? '50MB' : 
                                     plan.maxFiles === null && !plan.premiumTools ? '100MB' : '500MB';
                            case 'Sin marca de agua':
                              return plan.id !== 'free';
                            case 'Exportación en múltiples formatos':
                              return plan.id === 'premium' || plan.id === 'professional';
                            case 'Soporte prioritario':
                              return plan.prioritySupport;
                            case 'Soporte telefónico':
                              return plan.id === 'professional';
                            case 'Procesamiento por lotes':
                              return plan.id === 'professional';
                            case 'API de acceso':
                              return plan.id === 'professional';
                            case 'Asesoría personalizada':
                              return plan.id === 'professional';
                            default:
                              return false;
                          }
                        };

                        const value = hasFeature();
                        
                        return (
                          <td key={colIndex} className="p-4 text-center">
                            {typeof value === 'string' ? (
                              <span className="text-sm text-white">{value}</span>
                            ) : value ? (
                              <Check className="w-5 h-5 text-green-400 mx-auto" />
                            ) : (
                              <X className="w-5 h-5 text-red-400 mx-auto" />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 bg-dark-800/30">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold text-white mb-4">
              Preguntas <span className="text-gradient">Frecuentes</span>
            </h2>
            <p className="text-lg text-text-secondary">
              Respuestas a las dudas más comunes sobre nuestros planes y servicios
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="max-w-3xl mx-auto space-y-4"
          >
            {faq.map((item, index) => (
              <div
                key={index}
                className="glass-card rounded-xl overflow-hidden"
              >
                <button
                  onClick={() => toggleFaq(index)}
                  className="w-full p-6 text-left flex items-center justify-between hover:bg-dark-700/50 transition-colors"
                >
                  <span className="font-medium text-white">{item.question}</span>
                  <motion.span
                    animate={{ rotate: expandedFaq === index ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <i className="fas fa-chevron-down text-text-muted" />
                  </motion.span>
                </button>
                
                {expandedFaq === index && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="px-6 pb-6"
                  >
                    <p className="text-text-secondary">{item.answer}</p>
                  </motion.div>
                )}
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <CTASection
        title="¿Listo para empezar?"
        description="Elige tu plan y comienza a usar EXCELPRO hoy mismo. Puedes empezar gratis y actualizar cuando lo necesites."
        primaryBtn={{ text: 'Comenzar Gratis', href: '/tools' }}
        secondaryBtn={{ text: 'Contactar Soporte', href: '#' }}
      />

      {/* Payment Methods */}
      <section className="py-12">
        <div className="container mx-auto px-4 text-center">
          <p className="text-text-secondary mb-6">Métodos de pago aceptados:</p>
          <div className="flex justify-center items-center gap-4 flex-wrap">
            <div className="p-3 bg-dark-800 rounded-lg">
              <span className="text-2xl font-bold text-white">CULQI</span>
            </div>
            <div className="p-3 bg-dark-800 rounded-lg">
              <span className="text-2xl font-bold text-blue-400">Mercado Pago</span>
            </div>
            <div className="p-3 bg-dark-800 rounded-lg">
              <i className="fab fa-cc-visa text-2xl text-white" />
            </div>
            <div className="p-3 bg-dark-800 rounded-lg">
              <i className="fab fa-cc-mastercard text-2xl text-white" />
            </div>
            <div className="p-3 bg-dark-800 rounded-lg">
              <span className="text-2xl font-bold text-blue-400">YAPE</span>
            </div>
            <div className="p-3 bg-dark-800 rounded-lg">
              <span className="text-2xl font-bold text-purple-400">PLIN</span>
            </div>
          </div>
          <p className="text-xs text-text-muted mt-6">
            *Transferencias bancarias disponibles para empresas
          </p>
        </div>
      </section>
    </div>
  );
}
