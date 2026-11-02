import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, File, Table, Check, X, Lock, ArrowRight, Star } from 'lucide-react';
import { tools } from '../data/tools';
import { useAuth } from '@shared/auth/useAuth';
import { useSubscription } from '@shared/subscriptions/useSubscription';
import { ToolGrid } from '../components/ToolGrid';

export function ToolDetailPage() {
  const { toolId } = useParams<{ toolId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { subscription } = useSubscription();
  
  const [tool, setTool] = useState(tools.find(t => t.id === toolId) || null);
  const [relatedTools, setRelatedTools] = useState(tools.filter(t => t.category === tool?.category && t.id !== tool?.id).slice(0, 4));

  useEffect(() => {
    if (toolId) {
      const foundTool = tools.find(t => t.id === toolId);
      if (!foundTool) {
        navigate('/tools');
        return;
      }
      setTool(foundTool);
      setRelatedTools(
        tools
          .filter(t => t.category === foundTool.category && t.id !== foundTool.id)
          .slice(0, 4)
      );
    }
  }, [toolId, navigate]);

  if (!tool) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
            <Table className="w-6 h-6 text-dark-900" />
          </div>
          <p className="text-white">Herramienta no encontrada</p>
          <Link to="/tools" className="text-primary hover:underline mt-2 inline-block">
            Volver a Herramientas
          </Link>
        </div>
      </div>
    );
  }

  const category = tools.find(t => t.category === tool.category);

  const hasAccess = !tool.isPremium || 
    (user && subscription && (subscription.plan === 'premium' || subscription.plan === 'professional'));

  const handleUseTool = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    
    if (!hasAccess) {
      navigate('/pricing');
      return;
    }
    
    navigate(`/process/${tool.id}`);
  };

  return (
    <div className="min-h-screen bg-dark-900">
      {/* Header */}
      <div className="container mx-auto px-4 py-6 border-b border-dark-700">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg bg-dark-800 text-white hover:bg-dark-700 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5`}>
                <i className={` ${tool.icon} text-primary text-xl`} />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">{tool.name}</h1>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-text-secondary bg-dark-700 px-2 py-1 rounded-full">
                    {tool.category}
                  </span>
                  {tool.isPremium && (
                    <span className="text-xs text-yellow-400 bg-yellow-500/10 px-2 py-1 rounded-full">
                      Premium
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleUseTool}
            className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center gap-2 ${
              hasAccess 
                ? 'bg-primary text-dark-900 hover:bg-primary-dark' 
                : 'bg-dark-700 text-white hover:bg-dark-600'
            }`}
          >
            <Table className="w-4 h-4" />
            {hasAccess ? 'Usar Herramienta' : user ? 'Obtener Acceso' : 'Iniciar Sesión'}
          </motion.button>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-2"
          >
            {/* Hero Description */}
            <div className="mb-8">
              <p className="text-lg text-text-secondary leading-relaxed">
                {tool.description}
              </p>
            </div>

            {/* Features */}
            <div className="glass-card rounded-xl p-6 mb-8">
              <h3 className="text-lg font-semibold text-white mb-4">
                <Check className="w-5 h-5 inline mr-2 text-green-400" />
                ¿Qué puedes hacer con esta herramienta?
              </h3>
              
              <ul className="space-y-3">
                {getToolBenefits(tool.id).map((benefit, index) => (
                  <motion.li
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-start gap-3"
                  >
                    <Check className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-text-secondary">{benefit}</span>
                  </motion.li>
                ))}
              </ul>
            </div>

            {/* How It Works */}
            <div className="glass-card rounded-xl p-6 mb-8">
              <h3 className="text-lg font-semibold text-white mb-4">
                <File className="w-5 h-5 inline mr-2" />
                ¿Cómo funciona?
              </h3>
              
              <div className="space-y-4">
                {getToolSteps(tool.id).map((step, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + index * 0.1 }}
                    className="flex gap-4"
                  >
                    <div className="w-8 h-8 bg-primary/10 text-primary rounded-full flex items-center justify-center font-bold text-sm">
                      {index + 1}
                    </div>
                    <p className="text-text-secondary">{step}</p>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Use Cases */}
            <div className="glass-card rounded-xl p-6 mb-8">
              <h3 className="text-lg font-semibold text-white mb-4">
                <Star className="w-5 h-5 inline mr-2 text-yellow-400" />
                Casos de uso comunes
              </h3>
              
              <div className="space-y-3">
                {getToolUseCases(tool.id).map((useCase, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + index * 0.1 }}
                    className="p-3 bg-dark-800/50 rounded-lg"
                  >
                    <p className="text-white font-medium mb-1">{useCase.title}</p>
                    <p className="text-sm text-text-secondary">{useCase.description}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Sidebar */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-1"
          >
            {/* Tool Card */}
            <div className="glass-card rounded-xl p-6 mb-6 sticky top-24">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5`}>
                    <i className={` ${tool.icon} text-primary text-xl`} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{tool.name}</h3>
                    <p className="text-xs text-text-muted">{tool.category}</p>
                  </div>
                </div>
              </div>

              <p className="text-sm text-text-secondary mb-4">
                {tool.description}
              </p>

              <div className="flex flex-wrap gap-2 mb-4">
                {tool.tags.slice(0, 3).map((tag, index) => (
                  <span
                    key={index}
                    className="text-xs text-text-muted bg-dark-700 px-2 py-1 rounded"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="space-y-3">
                <button
                  onClick={handleUseTool}
                  className={`w-full py-3 rounded-xl font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                    hasAccess 
                      ? 'bg-primary text-dark-900 hover:bg-primary-dark' 
                      : 'bg-dark-700 text-white hover:bg-dark-600'
                  }`}
                >
                  {hasAccess ? (
                    <>
                      <Table className="w-4 h-4" />
                      Usar Herramienta
                    </>
                  ) : user ? (
                    <>
                      <Lock className="w-4 h-4" />
                      Obtener Acceso Premium
                    </>
                  ) : (
                    <>
                      <ArrowRight className="w-4 h-4" />
                      Iniciar Sesión
                    </>
                  )}
                </button>

                {hasAccess && (
                  <button
                    onClick={() => navigate(`/process/${tool.id}`)}
                    className="w-full py-3 bg-dark-700 text-text-secondary rounded-xl font-semibold hover:bg-dark-600 transition-colors"
                  >
                    Ir a Procesar
                  </button>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-dark-600">
                <p className="text-xs text-text-muted mb-2">Popularidad</p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-dark-700 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${tool.popularity}%` }}
                      transition={{ duration: 1, delay: 0.5 }}
                      className="h-full bg-gradient-to-r from-primary to-primary-dark"
                    />
                  </div>
                  <span className="text-sm text-white">{tool.popularity}%</span>
                </div>
              </div>
            </div>

            {/* Related Tools */}
            <div className="glass-card rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">
                Herramientas Relacionadas
              </h3>
              
              {relatedTools.length > 0 ? (
                <div className="space-y-3">
                  {relatedTools.map((relatedTool) => (
                    <motion.div
                      key={relatedTool.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.1 }}
                      whileHover={{ x: 5 }}
                    >
                      <Link
                        to={`/tool/${relatedTool.id}`}
                        className="flex items-center gap-3 p-3 rounded-lg bg-dark-800/50 hover:bg-dark-700/50 transition-colors"
                      >
                        <div className={`p-2 rounded-lg bg-primary/10 text-primary`}>
                          <i className={` ${relatedTool.icon} text-sm`} />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-white">{relatedTool.name}</p>
                          {relatedTool.isPremium && (
                            <Lock className="w-3 h-3 text-yellow-400" />
                          )}
                        </div>
                        <ArrowRight className="w-4 h-4 text-text-muted" />
                      </Link>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-text-muted">No hay herramientas relacionadas</p>
              )}
            </div>
          </motion.div>
        </div>

        {/* Related Tools Grid */}
        {relatedTools.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="mt-16"
          >
            <h3 className="text-2xl font-bold text-white mb-6">
              Herramientas Similares
            </h3>
            <ToolGrid tools={relatedTools} showCategory={false} />
          </motion.div>
        )}
      </div>
    </div>
  );
}

// Helper functions
function getToolBenefits(toolId: string): string[] {
  const benefits: Record<string, string[]> = {
    'merge-excel': [
      'Combina múltiples archivos Excel en uno solo',
      'Mantiene todas las hojas de cada archivo',
      'Ideal para consolidar reportes',
      'Procesamiento rápido y local',
    ],
    'merge-sheets': [
      'Une múltiples hojas de un mismo archivo',
      'Crea una hoja consolidada con todos los datos',
      'Mantiene los encabezados',
      'Perfecto para combinar datos segmentados',
    ],
    'split-by-rows': [
      'Divide archivos grandes en partes más manejables',
      'Configurable: Define cuántas filas por archivo',
      'Mantiene los encabezados en cada parte',
      'Ideal para evitar límites de tamaño',
    ],
    'split-by-size': [
      'Divide automáticamente según el tamaño',
      'Mantiene la integridad de los datos',
      'Optimizado para archivos muy grandes',
    ],
    'split-columns': [
      'Separa columnas específicas en archivos individuales',
      'Selecciona qué columnas incluir en cada archivo',
      'Útil para crear reportes especializados',
    ],
    'excel-to-csv': [
      'Convierte Excel a CSV de forma instantánea',
      'Mantiene el formato de los datos',
      'Compatible con cualquier hoja de cálculo',
      'Ideal para importar a bases de datos',
    ],
    'csv-to-excel': [
      'Transforma CSV a Excel con múltiples hojas',
      'Estructura los datos de forma profesional',
      'Permite edición posterior',
    ],
    'excel-to-json': [
      'Exporta datos de Excel a JSON',
      'Formato ideal para aplicaciones web',
      'Estructura clara y legible',
      'Para desarrolladores',
    ],
    'remove-duplicates': [
      'Elimina filas duplicadas de forma inteligente',
      'Configurable: Elige la columna para verificar',
      'Conserva solo la primera ocurrencia',
      'Ideal para limpieza de bases de datos',
    ],
    'clean-empty': [
      'Elimina filas y columnas vacías',
      'Identifica automáticamente celdas sin datos',
      'Optimiza el tamaño del archivo',
      'Mejora la legibilidad',
    ],
    'trim-whitespace': [
      'Elimina espacios al inicio y final',
      'Normaliza el formato de texto',
      'Evita errores de comparación',
      'Procesamiento instantáneo',
    ],
    'normalize-data': [
      'Estandariza formatos de fechas y números',
      'Normaliza teléfonos y documentos peruanos',
      'Prepara datos para sistemas específicos',
      'Ahorra tiempo de formateo manual',
    ],
    'compare-files': [
      'Identifica diferencias entre dos archivos',
      'Encuentra registros únicos en cada archivo',
      'Destaca coincidencias',
      'Genera reporte de comparación',
    ],
    'find-differences': [
      'Encuentra qué hay en un archivo pero no en otro',
      'Comparación basada en clave',
      'Genera listas de diferencias',
    ],
    'statistics': [
      'Calcula promedios, sumas, mínimos, máximos',
      'Análisis descriptivo completo',
      'Resumen estadístico automático',
      'Ideal para reportes',
    ],
    'data-distribution': [
      'Analiza la distribución de valores',
      'Gráficos de frecuencia',
      'Identifica outliers',
      'Para análisis exploratorio',
    ],
    'column-analysis': [
      'Analiza cada columna individualmente',
      'Identifica tipos de datos',
      'Cuenta valores únicos y nulos',
      'Perfilado de datos completo',
    ],
  };

  return benefits[toolId] || [
    'Procesamiento rápido y local',
    'Sin necesidad de instalar programas',
    'Interfaz intuitiva y fácil de usar',
    'Compatible con archivos grandes',
  ];
}

function getToolSteps(toolId: string): string[] {
  const steps: Record<string, string[]> = {
    'merge-excel': [
      'Selecciona los archivos Excel que quieres unir',
      'Define el orden de combinación (opcional)',
      'Haz clic en "Procesar"',
      'Descarga el archivo resultante',
    ],
    'split-by-rows': [
      'Selecciona el archivo Excel a dividir',
      'Define cuántas filas quieres por archivo',
      'Haz clic en "Procesar"',
      'Descarga todos los archivos generados en un ZIP',
    ],
    'excel-to-csv': [
      'Selecciona tu archivo Excel',
      'Elige la hoja a convertir (opcional)',
      'Haz clic en "Procesar"',
      'Descarga el archivo CSV',
    ],
    'remove-duplicates': [
      'Selecciona tu archivo Excel',
      'Elige la columna para verificar duplicados',
      'Haz clic en "Procesar"',
      'Descarga el archivo sin duplicados',
    ],
    'compare-files': [
      'Selecciona los dos archivos a comparar',
      'Define la columna clave (opcional)',
      'Haz clic en "Procesar"',
      'Obtén el reporte de diferencias',
    ],
  };

  return steps[toolId] || [
    'Selecciona tus archivos',
    'Configura las opciones',
    'Haz clic en "Procesar"',
    'Descarga el resultado',
  ];
}

function getToolUseCases(toolId: string): { title: string; description: string }[] {
  const useCases: Record<string, { title: string; description: string }[]> = {
    'merge-excel': [
      {
        title: 'Consolidar reportes mensuales',
        description: 'Combina los reportes de cada mes en un solo archivo anual',
      },
      {
        title: 'Unificar bases de datos',
        description: 'Combina listas de clientes de diferentes sucursales',
      },
      {
        title: 'Crear backup unificado',
        description: 'Combina múltiples archivos de respaldo en uno solo',
      },
    ],
    'excel-to-csv': [
      {
        title: 'Importar a base de datos',
        description: 'Convierte tus datos Excel a CSV para importarlos a MySQL, PostgreSQL, etc.',
      },
      {
        title: 'Compatibilidad con sistemas antiguos',
        description: 'Genera archivos CSV para sistemas que no soportan Excel',
      },
    ],
    'remove-duplicates': [
      {
        title: 'Limpiar lista de clientes',
        description: 'Elimina clientes duplicados de tu base de datos',
      },
      {
        title: 'Preparar datos para análisis',
        description: 'Limpia tus datos antes de crear gráficos o reportes',
      },
    ],
    'compare-files': [
      {
        title: 'Auditoría de inventario',
        description: 'Compara el inventario actual con el del mes pasado',
      },
      {
        title: 'Verificar actualizaciones',
        description: 'Identifica qué registros han cambiado entre dos versiones',
      },
    ],
  };

  return useCases[toolId] || [
    {
      title: 'Automatizar tareas repetitivas',
      description: 'Ahorra tiempo en el procesamiento manual de archivos',
    },
    {
      title: 'Optimizar flujos de trabajo',
      description: 'Integra el procesamiento de archivos en tus procesos diarios',
    },
  ];
}
