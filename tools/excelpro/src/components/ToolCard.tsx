import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Tool, SubscriptionPlan } from '../types';
import { useAuth } from '@shared/auth/useAuth';
import { useSubscription } from '@shared/subscriptions/useSubscription';
import { Lock } from 'lucide-react';

interface ToolCardProps {
  tool: Tool;
  showCategory?: boolean;
}

export function ToolCard({ tool, showCategory = true }: ToolCardProps) {
  const { user } = useAuth();
  const { subscription } = useSubscription();
  const { isPremium } = tool;

  const hasAccess = !isPremium || 
    (user && subscription?.plan && subscription.plan !== 'free' && subscription.plan !== 'basic') ||
    (user && subscription?.plan === 'premium') ||
    (user && subscription?.plan === 'professional');

  const planFeatures = {
    free: { premiumTools: false },
    basic: { premiumTools: false },
    premium: { premiumTools: true },
    professional: { premiumTools: true },
  };

  const userHasAccess = user && subscription ? 
    planFeatures[subscription.plan as SubscriptionPlan]?.premiumTools : false;

  const canAccess = !isPremium || userHasAccess;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -5, scale: 1.02 }}
      transition={{ duration: 0.3 }}
      className="tool-card glass-card p-6 rounded-2xl border border-primary/5 group"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 group-hover:from-primary/20 group-hover:to-primary/10 transition-all`}>
            <i className={` ${tool.icon} text-primary text-xl`} />
          </div>
          <div>
            <h3 className="font-semibold text-white group-hover:text-primary transition-colors line-clamp-1">
              {tool.name}
            </h3>
            {showCategory && (
              <span className="text-xs text-text-muted bg-dark-700 px-2 py-1 rounded-full mt-1 block">
                {tool.category}
              </span>
            )}
          </div>
        </div>
        
        {isPremium && !canAccess && (
          <div className="tooltip" data-tip="Herramienta Premium">
            <Lock className="w-4 h-4 text-yellow-500" />
          </div>
        )}
        
        {canAccess && (
          <span className="text-xs text-green-400 bg-green-500/10 px-2 py-1 rounded-full">
            Acceso
          </span>
        )}
      </div>

      <p className="text-sm text-text-secondary mb-4 line-clamp-2">
        {tool.description}
      </p>

      <div className="flex items-center justify-between mb-4">
        <div className="flex flex-wrap gap-1">
          {tool.tags.slice(0, 2).map((tag) => (
            <span 
              key={tag} 
              className="text-xs text-text-muted bg-dark-700 px-2 py-1 rounded"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <motion.div 
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <Link
          to={canAccess ? `/process/${tool.id}` : user ? '/pricing' : '/login'}
          className={`block w-full text-center py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
            canAccess
              ? 'bg-primary/10 text-primary hover:bg-primary/20'
              : 'bg-dark-700 text-text-secondary cursor-pointer'
          }`}
        >
          {canAccess ? 'Usar Herramienta' : 'Obtener Acceso'}
        </Link>
      </motion.div>

      <div className="mt-3 flex justify-between items-center text-xs">
        <div className="flex items-center gap-1">
          <i className="fas fa-star text-yellow-500" />
          <span className="text-text-muted">{tool.popularity}%</span>
        </div>
        {isPremium && (
          <span className="text-text-muted bg-amber-500/10 px-2 py-1 rounded-full">
            Premium
          </span>
        )}
      </div>
    </motion.div>
  );
}
