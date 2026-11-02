import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { tools, categories } from '../data/tools';
import { ToolGrid } from '../components/ToolGrid';
import { CTASection } from '../components/CTASection';
import { ArrowRight, Search } from 'lucide-react';

export function ToolsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  
  const categoryParam = searchParams.get('category');
  const searchParam = searchParams.get('search');

  const filteredTools = useMemo(() => {
    let result = [...tools];

    // Filter by category
    if (categoryParam && categoryParam !== 'all') {
      result = result.filter(tool => tool.category === categoryParam);
    }

    // Filter by search
    if (searchParam) {
      const query = searchParam.toLowerCase();
      result = result.filter(
        tool => 
          tool.name.toLowerCase().includes(query) ||
          tool.description.toLowerCase().includes(query) ||
          tool.tags.some(tag => tag.toLowerCase().includes(query))
      );
    }

    if (searchQuery && searchQuery !== searchParam) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        tool => 
          tool.name.toLowerCase().includes(query) ||
          tool.description.toLowerCase().includes(query) ||
          tool.tags.some(tag => tag.toLowerCase().includes(query))
      );
    }

    return result;
  }, [tools, categoryParam, searchParam, searchQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery) {
      setSearchParams({ ...Object.fromEntries(searchParams), search: searchQuery });
    } else {
      searchParams.delete('search');
      setSearchParams(searchParams);
    }
  };

  const handleCategoryChange = (category: string) => {
    setSearchParams({ ...Object.fromEntries(searchParams), category });
  };

  const activeCategory = categoryParam || 'all';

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
              Todas las <span className="text-gradient">Herramientas</span>
            </h1>
            <p className="text-lg text-text-secondary max-w-2xl mx-auto">
              Explora nuestra colección completa de herramientas para procesar archivos Excel y CSV.
            </p>
          </motion.div>

          {/* Search */}
          <motion.form
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            onSubmit={handleSearch}
            className="max-w-2xl mx-auto mb-12"
          >
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar herramientas (ej: unir, convertir, limpiar)..."
                className="w-full pl-12 pr-4 py-4 bg-dark-800 border border-dark-600 rounded-xl text-white placeholder-text-muted focus:outline-none focus:border-primary transition-colors"
              />
              <button
                type="submit"
                className="absolute right-4 top-1/2 -translate-y-1/2 bg-primary p-2 rounded-lg hover:bg-primary-dark transition-colors"
              >
                <Search className="w-5 h-5 text-dark-900" />
              </button>
            </div>
          </motion.form>
        </div>
      </section>

      {/* Categories */}
      <section className="py-8 bg-dark-800/30">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="flex flex-wrap justify-center gap-2"
          >
            <button
              onClick={() => handleCategoryChange('all')}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                activeCategory === 'all'
                  ? 'bg-primary text-dark-900'
                  : 'bg-dark-700 text-text-secondary hover:bg-dark-600'
              }`}
            >
              Todas
            </button>
            
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => handleCategoryChange(category.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                  activeCategory === category.id
                    ? 'bg-primary text-dark-900'
                    : 'bg-dark-700 text-text-secondary hover:bg-dark-600'
                }`}
              >
                <i className={`${category.icon}`} />
                {category.name}
              </button>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Tools Grid */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
          >
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold text-white">
                {activeCategory === 'all' 
                  ? 'Todas las Herramientas' 
                  : categories.find(c => c.id === activeCategory)?.name || 'Categoría'}
              </h2>
              <span className="text-text-secondary">
                {filteredTools.length} herramientas
              </span>
            </div>

            {filteredTools.length > 0 ? (
              <ToolGrid tools={filteredTools} showCategory={false} />
            ) : (
              <div className="text-center py-20">
                <i className="fas fa-search text-6xl text-text-muted mb-6" />
                <h3 className="text-xl text-white mb-2">No se encontraron herramientas</h3>
                <p className="text-text-secondary">
                  Prueba con otros términos de búsqueda o selecciona otra categoría.
                </p>
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Popular Tools */}
      {activeCategory === 'all' && (
        <section className="py-16 bg-dark-800/20">
          <div className="container mx-auto px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl font-bold text-white mb-4">
                Herramientas <span className="text-gradient">Populares</span>
              </h2>
              <p className="text-lg text-text-secondary">
                Las más utilizadas por nuestros usuarios
              </p>
            </motion.div>

            <ToolGrid 
              tools={tools
                .filter(t => !t.isPremium)
                .sort((a, b) => b.popularity - a.popularity)
                .slice(0, 6)}
              showCategory={false}
            />
          </div>
        </section>
      )}

      {/* Premium Tools */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold text-white mb-4">
              Herramientas <span className="text-gradient">Premium</span>
            </h2>
            <p className="text-lg text-text-secondary">
              Funcionalidades avanzadas para usuarios profesionales
            </p>
          </motion.div>

          <ToolGrid 
            tools={tools.filter(t => t.isPremium).sort((a, b) => b.popularity - a.popularity)}
            showCategory={false}
          />

          <div className="text-center mt-12">
            <motion.div 
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <a
                href="/pricing"
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary to-primary-dark text-dark-900 font-semibold rounded-xl hover:shadow-lg transition-all"
              >
                Ver Planes Premium <ArrowRight className="w-5 h-5" />
              </a>
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <CTASection
        title="¿Listo para optimizar tu trabajo con datos?"
        description="Elige el plan que se adapte a tus necesidades y empieza a usar todas las herramientas sin restricciones."
        primaryBtn={{ text: 'Ver Planes', href: '/pricing' }}
        secondaryBtn={{ text: 'Volver al Inicio', href: '/' }}
      />
    </div>
  );
}
