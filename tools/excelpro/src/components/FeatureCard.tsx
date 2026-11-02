import { motion } from 'framer-motion';

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
  bgColor: string;
  delay?: number;
}

export function FeatureCard({ 
  icon, 
  title, 
  description, 
  color, 
  bgColor,
  delay = 0 
}: FeatureCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay, duration: 0.5 }}
      whileHover={{ y: -5, transition: { duration: 0.3 } }}
      className={`glass-card p-6 rounded-2xl border border-primary/5 group`}
    >
      <div className="mb-4">
        <motion.div
          whileHover={{ scale: 1.1, rotate: 5 }}
          className={`inline-block p-4 rounded-xl ${bgColor} transition-all duration-300`}
        >
          <span className={color}>{icon}</span>
        </motion.div>
      </div>
      
      <h3 className="text-lg font-semibold text-white mb-3 group-hover:text-primary transition-colors">
        {title}
      </h3>
      
      <p className="text-text-secondary text-sm leading-relaxed">
        {description}
      </p>
    </motion.div>
  );
}
