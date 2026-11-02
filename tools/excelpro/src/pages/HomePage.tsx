import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { FileText, Table, File, BarChart3, Users, ArrowRight, Sparkles } from 'lucide-react';
import { tools } from '../data/tools';
import { FeatureCard } from '../components/FeatureCard';
import { ToolGrid } from '../components/ToolGrid';
import { CTASection } from '../components/CTASection';

export function HomePage() {
  const [stats, setStats] = useState({
    tools: 0,
    operations: 0,
    users: 0,
  });

  const popularTools = tools
    .filter(t => !t.isPremium)
    .sort((a, b) => b.popularity - a.popularity)
    .slice(0, 6);

  useEffect(() => {
    // Simulate stats loading
    const timer = setTimeout(() => {
      setStats({
        tools: 15,
        operations: 50000,
        users: 1000,
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const features = [
    {
      icon: <FileText className="w-8 h-8" />,
      title: 'Procesamiento Local',
      description: 'Tus archivos se procesan en tu navegador. Mayor privacidad y velocidad.',
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10',
    },
    {
      icon: <Table className="w-8 h-8" />,
      title: '15+ Herramientas',
      description: 'Unir, dividir, convertir, limpiar y analizar archivos Excel y CSV.',
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
    },
    {
      icon: <Sparkles className="w-8 h-8" />,
      title: 'Sin Instalación',
      description: 'Funciona directamente en tu navegador. Sin descargas, sin configuraciones.',
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10',
    },
    {
      icon: <BarChart3 className="w-8 h-8" />,
      title: 'Resultados Rápidos',
      description: 'Procesa archivos grandes en segundos con tecnología optimizada.',
      color: 'text-green-400',
      bgColor: 'bg-green-500/10',
    },
    {
      icon: <File className="w-8 h-8" />,
      title: 'Exportación Flexible',
      description: 'Descarga resultados en Excel, CSV, JSON y otros formatos.',
      color: 'text-orange-400',
      bgColor: 'bg-orange-500/10',
    },
    {
      icon: <Users className="w-8 h-8" />,
      title: 'Para Todos',
      description: 'Estudiantes, profesionales, empresas. Herramientas para cada necesidad.',
      color: 'text-pink-400',
      bgColor: 'bg-pink-500/10',
    },
  ];

  return (
    <div className="min-h-screen bg-dark-900">
      {/* Hero Section */}
      <section className="relative pt-20 pb-16 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-dark-900 via-dark-800 to-dark-900" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiMwMUU1RkYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
        
        <div className="relative container mx-auto px-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <div className="inline-flex items-center gap-3 bg-dark-800/50 border border-primary/20 rounded-full px-4 py-2 mb-8">
              <span className="bg-primary/10 text-primary text-xs font-semibold px-2 py-1 rounded">NUEVO</span>
              <span className="text-sm text-text-secondary">Herramientas profesionales para Excel y CSV</span>
            </div>
            
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-6 leading-tight">
              Domina tus Datos con 
              <span className="text-gradient">EXCELPRO</span>
            </h1>
            
            <p className="text-xl text-text-secondary max-w-3xl mx-auto mb-10">
              La suite definitiva de herramientas para trabajar con archivos Excel y CSV directamente en tu navegador. 
              Une, divide, convierte y analiza sin perder tiempo.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/tools" className="btn btn-primary">
                <Table className="w-5 h-5 mr-2" />
                Explorar Herramientas
              </Link>
              <Link to="/pricing" className="btn btn-ghost">
                Ver Planes <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <motion.div 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Todo lo que necesitas para trabajar con 
              <span className="text-gradient">Excel y CSV</span>
            </h2>
            <p className="text-lg text-text-secondary max-w-2xl mx-auto">
              Herramientas profesionales diseñadas para resolver problemas reales de manera eficiente.
            </p>
          </motion.div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <FeatureCard 
                key={index}
                icon={feature.icon}
                title={feature.title}
                description={feature.description}
                color={feature.color}
                bgColor={feature.bgColor}
                delay={index * 0.1}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-dark-800/30">
        <div className="container mx-auto px-4">
          <motion.div 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center"
          >
            {[
              { label: 'Herramientas', value: stats.tools, suffix: '+' },
              { label: 'Operaciones', value: stats.operations, suffix: '+' },
              { label: 'Usuarios', value: stats.users, suffix: '+' },
            ].map((stat, index) => (
              <div key={index} className="glass-card p-8 rounded-2xl">
                <div className="text-4xl md:text-5xl font-bold text-primary mb-2">
                  {stat.value.toLocaleString()}{stat.suffix}
                </div>
                <div className="text-text-secondary font-medium">
                  {stat.label}
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Popular Tools */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Herramientas <span className="text-gradient">Populares</span>
            </h2>
            <p className="text-lg text-text-secondary">
              Las herramientas más utilizadas por nuestros usuarios
            </p>
          </motion.div>
          
          <ToolGrid tools={popularTools} showCategory={false} />
          
          <div className="text-center mt-12">
            <Link to="/tools" className="btn btn-ghost">
              Ver Todas las Herramientas <ArrowRight className="w-5 h-5 ml-2" />
            </Link>
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="py-20 bg-dark-800/20">
        <div className="container mx-auto px-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Casos de <span className="text-gradient">Uso</span>
            </h2>
            <p className="text-lg text-text-secondary">
              ¿Cómo pueden ayudarte nuestras herramientas?
            </p>
          </motion.div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                title: 'Unir Múltiples Excel',
                description: 'Combina varios archivos en uno solo. Ideal para consolidar reportes.',
                icon: <Table className="w-6 h-6" />,
              },
              {
                title: 'Dividir Archivos Grandes',
                description: 'Divide hojas de cálculo por tamaño o número de filas para facilitar el manejo.',
                icon: <File className="w-6 h-6" />,
              },
              {
                title: 'Convertir Formatos',
                description: 'Transforma Excel a CSV, CSV a Excel, o exporta a JSON con un clic.',
                icon: <BarChart3 className="w-6 h-6" />,
              },
              {
                title: 'Eliminar Duplicados',
                description: 'Identifica y elimina registros duplicados de forma inteligente.',
                icon: <Table className="w-6 h-6" />,
              },
              {
                title: 'Limpiar Datos',
                description: 'Elimina espacios, normaliza formatos y corrige errores en tus datos.',
                icon: <Sparkles className="w-6 h-6" />,
              },
              {
                title: 'Comparar Archivos',
                description: 'Identifica diferencias entre dos archivos Excel o CSV.',
                icon: <FileText className="w-6 h-6" />,
              },
            ].map((useCase, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass-card p-6 rounded-xl"
              >
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-lg bg-primary/10 text-primary`}>
                    {useCase.icon}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-2">{useCase.title}</h3>
                    <p className="text-text-secondary text-sm">{useCase.description}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <CTASection 
        title="Listo para transformar tu forma de trabajar con datos?"
        description="Prueba EXCELPRO gratis hoy mismo y descubre cómo puede ahorrarte horas de trabajo."
        primaryBtn={{ text: 'Comenzar Gratis', href: '/tools' }}
        secondaryBtn={{ text: 'Ver Planes', href: '/pricing' }}
      />
    </div>
  );
}
