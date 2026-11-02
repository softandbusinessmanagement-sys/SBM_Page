import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, File, X, Check, AlertTriangle, Loader2, Download, Table, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { tools } from '../data/tools';
import { FileData, ExcelResult } from '../types';
import { FileDropZone } from '../components/FileDropZone';
import { useAuth } from '@shared/auth/useAuth';
import { useSubscription } from '@shared/subscriptions/useSubscription';
import { processExcelFiles, downloadResult } from '../services/excelService';

export function ProcessPage() {
  const { toolId } = useParams<{ toolId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { subscription } = useSubscription();
  
  const [tool, setTool] = useState(tools.find(t => t.id === toolId) || null);
  const [files, setFiles] = useState<FileData[]>([]);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<ExcelResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<any[] | null>(null);

  useEffect(() => {
    if (toolId) {
      const foundTool = tools.find(t => t.id === toolId);
      setTool(foundTool || null);
    }
  }, [toolId]);

  useEffect(() => {
    if (!tool) {
      navigate('/tools');
    }
  }, [tool, navigate]);

  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  // Check if user has access to this tool
  useEffect(() => {
    if (tool?.isPremium && user && subscription) {
      if (subscription.plan === 'free' || subscription.plan === 'basic') {
        toast.error('Necesitas un plan Premium para usar esta herramienta');
        navigate('/pricing');
      }
    }
  }, [tool, user, subscription, navigate]);

  const handleFilesSelected = useCallback((selectedFiles: FileData[]) => {
    setFiles(selectedFiles);
    setError(null);
    setResult(null);
    setPreviewData(null);
  }, []);

  const handleProcess = async () => {
    if (!tool) return;

    if (files.length === 0) {
      setError('Por favor selecciona al menos un archivo');
      return;
    }

    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const result = await processExcelFiles({
        operation: tool.operation,
        files,
      });

      if (result.success) {
        setResult(result);
        
        // Preview data for certain operations
        if (tool.operation === 'remove-duplicates' || tool.operation === 'clean') {
          // Can't preview large files, so skip for now
        }
        
        toast.success(`¡Archivos procesados correctamente en ${(result.statistics?.executionTime || 0).toFixed(0)}ms!`);
      } else {
        setError(result.error || 'Error al procesar los archivos');
        toast.error(result.error || 'Error al procesar');
      }
    } catch (err) {
      setError('Error inesperado al procesar los archivos');
      toast.error('Error inesperado');
      console.error(err);
    } finally {
      setProcessing(false);
    }
  };

  const handleDownload = () => {
    if (result) {
      downloadResult(result);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (!tool) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
          <p className="text-white">Cargando herramienta...</p>
        </div>
      </div>
    );
  }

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
          
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5`}>
              <i className={` ${tool.icon} text-primary text-xl`} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">{tool.name}</h1>
              <p className="text-sm text-text-secondary">{tool.description}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Step Indicator */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-center gap-8">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-dark-900 font-bold">
                1
              </div>
              <span className="text-white">Seleccionar archivos</span>
            </div>
            
            <div className="w-px h-8 bg-dark-600" />
            
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold transition-all ${
                files.length > 0 
                  ? 'bg-primary text-dark-900' 
                  : 'bg-dark-700 text-text-muted'
              }`}>
                2
              </div>
              <span className={`transition-colors ${
                files.length > 0 ? 'text-white' : 'text-text-muted'
              }`}>
                Procesar
              </span>
            </div>
            
            <div className="w-px h-8 bg-dark-600" />
            
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold transition-all ${
                result 
                  ? 'bg-primary text-dark-900' 
                  : 'bg-dark-700 text-text-muted'
              }`}>
                3
              </div>
              <span className={`transition-colors ${
                result ? 'text-white' : 'text-text-muted'
              }`}>
                Descargar
              </span>
            </div>
          </div>
        </motion.div>

        {/* File Drop Zone */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <FileDropZone
            acceptedFiles={['.xlsx', '.xls', '.csv']}
            maxFiles={tool.operation === 'compare' ? 2 : 10}
            maxSize={10 * 1024 * 1024} // 10MB for free, adjust based on plan
            onFilesSelected={handleFilesSelected}
            disabled={processing}
          />
        </motion.div>

        {/* Options */}
        {files.length > 0 && tool && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card rounded-xl p-6 mb-8"
          >
            <h3 className="text-lg font-semibold text-white mb-4">
              Opciones de Procesamiento
            </h3>
            
            {tool.operation === 'remove-duplicates' && (
              <div className="mb-4">
                <label className="block text-sm text-text-secondary mb-2">
                  Columna para verificar duplicados (opcional)
                </label>
                <select 
                  className="w-full px-4 py-2 bg-dark-700 border border-dark-600 rounded-lg text-white focus:outline-none focus:border-primary"
                  defaultValue=""
                >
                  <option value="">Primera columna</option>
                  <option value="1">Columna B</option>
                  <option value="2">Columna C</option>
                </select>
              </div>
            )}

            {tool.operation === 'convert-csv' && (
              <div className="mb-4">
                <label className="block text-sm text-text-secondary mb-2">
                  Hoja a convertir (opcional)
                </label>
                <select 
                  className="w-full px-4 py-2 bg-dark-700 border border-dark-600 rounded-lg text-white focus:outline-none focus:border-primary"
                  defaultValue=""
                >
                  <option value="">Primera hoja</option>
                </select>
              </div>
            )}

            {tool.operation === 'split' && (
              <div className="mb-4">
                <label className="block text-sm text-text-secondary mb-2">
                  Filas por archivo
                </label>
                <input
                  type="number"
                  defaultValue="1000"
                  min="100"
                  max="10000"
                  className="w-full px-4 py-2 bg-dark-700 border border-dark-600 rounded-lg text-white focus:outline-none focus:border-primary"
                />
              </div>
            )}

            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm text-text-secondary">
                  Archivos seleccionados: {files.length} / {tool.operation === 'compare' ? '2' : '10'}
                </p>
                <p className="text-xs text-text-muted">
                  Tamaño total: {files.reduce((sum, f) => sum + f.size, 0).toLocaleString()} bytes
                </p>
              </div>
              
              <button
                onClick={handleProcess}
                disabled={processing || files.length === 0}
                className="px-6 py-3 bg-primary text-dark-900 font-semibold rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Procesando...
                  </>
                ) : (
                  <>
                    <Table className="w-4 h-4" />
                    Procesar Ahora
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}

        {/* Error Display */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg mb-8 flex items-center gap-3"
          >
            <AlertTriangle className="w-5 h-5 text-red-400" />
            <p className="text-red-400">{error}</p>
          </motion.div>
        )}

        {/* Result Display */}
        {result && !processing && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-card rounded-xl p-6"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-xl font-bold text-white mb-2">
                  ¡Procesamiento Completado!
                </h3>
                <p className="text-text-secondary">
                  {result.statistics && (
                    <>
                      {result.statistics.filesProcessed} archivo(s) procesados | 
                      {result.statistics.rowsProcessed.toLocaleString()} filas | 
                      {result.statistics.executionTime.toFixed(0)}ms
                    </>
                  )}
                </p>
              </div>
              
              <div className="flex items-center gap-2">
                {result.success && (
                  <span className="bg-green-500/10 text-green-400 px-3 py-1 rounded-full text-sm flex items-center gap-1">
                    <Check className="w-4 h-4" />
                    Éxito
                  </span>
                )}
              </div>
            </div>

            {/* Download Button */}
            <div className="mb-6">
              <button
                onClick={handleDownload}
                className="w-full py-4 bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold rounded-xl hover:from-green-600 hover:to-green-700 transition-all flex items-center justify-center gap-2"
              >
                <Download className="w-5 h-5" />
                Descargar Resultado ({result.file ? formatFileSize(result.file.size) : ''})
              </button>
            </div>

            {/* Preview Section */}
            {result.statistics && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                transition={{ delay: 0.4 }}
                className="border-t border-dark-600 pt-6"
              >
                <h4 className="text-lg font-semibold text-white mb-4">
                  <Eye className="w-5 h-5 inline mr-2" />
                  Resumen del Procesamiento
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-dark-800 rounded-lg p-4">
                    <p className="text-sm text-text-muted mb-1">Archivos Procesados</p>
                    <p className="text-2xl font-bold text-white">{result.statistics.filesProcessed}</p>
                  </div>
                  
                  <div className="bg-dark-800 rounded-lg p-4">
                    <p className="text-sm text-text-muted mb-1">Filas Procesadas</p>
                    <p className="text-2xl font-bold text-white">{result.statistics.rowsProcessed.toLocaleString()}</p>
                  </div>
                  
                  <div className="bg-dark-800 rounded-lg p-4">
                    <p className="text-sm text-text-muted mb-1">Tiempo de Ejecución</p>
                    <p className="text-2xl font-bold text-white">{result.statistics.executionTime.toFixed(0)}ms</p>
                  </div>
                </div>

                {result.statistics.duplicatesRemoved !== undefined && (
                  <div className="mt-4 p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                    <p className="text-sm text-amber-400">
                      <Check className="w-4 h-4 inline mr-2" />
                      {result.statistics.duplicatesRemoved} registros duplicados eliminados
                    </p>
                  </div>
                )}

                {tool.operation === 'compare' && result.file && (
                  <div className="mt-4 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                    <p className="text-sm text-blue-400">
                      El archivo contiene múltiples hojas con los resultados de la comparación:
                    </p>
                    <ul className="mt-2 text-sm text-text-secondary space-y-1">
                      <li>• Solo_Archivo1 - Registros solo en el primer archivo</li>
                      <li>• Solo_Archivo2 - Registros solo en el segundo archivo</li>
                      <li>• En_Ambos - Registros presentes en ambos archivos</li>
                    </ul>
                  </div>
                )}
              </motion.div>
            )}

            {/* Try Again */}
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => {
                  setFiles([]);
                  setResult(null);
                  setError(null);
                }}
                className="px-4 py-2 bg-dark-700 text-text-secondary rounded-lg hover:bg-dark-600 transition-colors flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                Procesar Nuevos Archivos
              </button>
            </div>
          </motion.div>
        )}

        {/* Empty State */}
        {!files.length && !result && !processing && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-center py-16"
          >
            <File className="w-16 h-16 text-text-muted mx-auto mb-4" />
            <h3 className="text-xl text-white mb-2">No hay archivos seleccionados</h3>
            <p className="text-text-secondary">
              Arrastra y suelta tus archivos Excel o CSV para comenzar
            </p>
          </motion.div>
        )}
      </div>

      {/* Usage Limits Notice */}
      {user && subscription && subscription.plan === 'free' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2"
        >
          <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl backdrop-blur-lg max-w-md">
            <p className="text-sm text-amber-400">
              <AlertTriangle className="w-4 h-4 inline mr-2" />
              Plan Gratis: Hasta 5 archivos por día. 
              <a href="/pricing" className="text-primary hover:underline">Actualizar</a>
            </p>
          </div>
        </motion.div>
      )}
    </div>
  );
}
