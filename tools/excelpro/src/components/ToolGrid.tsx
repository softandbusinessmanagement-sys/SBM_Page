import { Tool } from '../types';
import { ToolCard } from './ToolCard';
import { motion } from 'framer-motion';

interface ToolGridProps {
  tools: Tool[];
  showCategory?: boolean;
}

export function ToolGrid({ tools, showCategory = true }: ToolGridProps) {
  if (tools.length === 0) {
    return (
      <div className="text-center py-12">
        <i className="fas fa-search text-4xl text-text-muted mb-4" />
        <p className="text-text-muted">No se encontraron herramientas</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      {tools.map((tool, index) => (
        <ToolCard 
          key={tool.id} 
          tool={tool} 
          showCategory={showCategory}
        />
      ))}
    </motion.div>
  );
}
