import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { FileData } from '../types';
import { File, X, UploadCloud } from 'lucide-react';
import { motion } from 'framer-motion';

interface FileDropZoneProps {
  acceptedFiles: string[];
  maxFiles: number;
  maxSize: number; // in bytes
  onFilesSelected: (files: FileData[]) => void;
  disabled?: boolean;
}

export function FileDropZone({
  acceptedFiles = ['.xlsx', '.xls', '.csv'],
  maxFiles = 5,
  maxSize = 10 * 1024 * 1024, // 10MB
  onFilesSelected,
  disabled = false,
}: FileDropZoneProps) {
  const [files, setFiles] = useState<FileData[]>([]);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[], rejectedFiles: File[]) => {
    setError(null);
    
    if (rejectedFiles.length > 0) {
      const rejected = rejectedFiles[0];
      if (rejected.errors[0]?.code === 'file-too-large') {
        setError(`El archivo es demasiado grande. Máximo: ${maxSize / (1024 * 1024)}MB`);
      } else if (rejected.errors[0]?.code === 'file-invalid-type') {
        setError('Tipo de archivo no permitido');
      }
    }

    if (acceptedFiles.length > 0) {
      const newFiles = acceptedFiles.slice(0, maxFiles).map(file => ({
        id: Math.random().toString(36).substring(2, 11),
        name: file.name,
        size: file.size,
        type: file.type,
        lastModified: file.lastModified,
      }));

      const updatedFiles = [...files, ...newFiles].slice(0, maxFiles);
      setFiles(updatedFiles);
      onFilesSelected(updatedFiles);
    }
  }, [files, maxFiles, maxSize, onFilesSelected]);

  const { 
    getRootProps, 
    getInputProps, 
    isDragActive,
    isDragReject,
    fileRejections,
  } = useDropzone({
    onDrop,
    accept: acceptedFiles.reduce((acc: Record<string, string[]>, ext) => {
      acc[ext.replace('.', '')] = [];
      return acc;
    }, {}),
    maxFiles,
    maxSize,
    disabled,
    multiple: true,
  });

  const removeFile = (id: string) => {
    const updatedFiles = files.filter(file => file.id !== id);
    setFiles(updatedFiles);
    onFilesSelected(updatedFiles);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const isFileTooLarge = (file: File) => file.size > maxSize;
  const isInvalidType = (file: File) => {
    const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    return !acceptedFiles.includes(extension);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="w-full"
    >
      <div
        {...getRootProps()}
        className={`relative border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300 ${
          disabled 
            ? 'opacity-50 cursor-not-allowed bg-dark-800 border-dark-600'
            : isDragActive 
              ? 'border-primary bg-primary/5'
              : isDragReject 
                ? 'border-red-500 bg-red-500/5'
                : 'border-primary/30 bg-dark-800/50 hover:border-primary/50'
        }`}
      >
        <input {...getInputProps()} />
        
        <div className="flex flex-col items-center justify-center gap-4">
          <UploadCloud 
            className={`w-12 h-12 transition-all duration-300 ${
              isDragActive ? 'text-primary' : 'text-primary/50'
            }`}
          />
          
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">
              {isDragActive 
                ? 'Suelta los archivos aquí' 
                : disabled 
                  ? 'Subida deshabilitada' 
                  : 'Arrastra y suelta los archivos'}
            </h3>
            
            {fileRejections.length > 0 && (
              <p className="text-red-400 text-sm mb-2">
                {fileRejections[0].errors[0]?.message}
              </p>
            )}
            
            <p className="text-sm text-text-secondary">
              o haz clic para seleccionar
            </p>
            
            <p className="text-xs text-text-muted mt-2">
              Soportado: {acceptedFiles.join(', ')} | Máximo: {maxFiles} archivos | Tamaño: {maxSize / (1024 * 1024)}MB
            </p>
          </div>
        </div>
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-lg"
        >
          <p className="text-red-400 text-sm">{error}</p>
        </motion.div>
      )}

      {/* File List */}
      {files.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mt-4 space-y-2"
        >
          {files.map((file, index) => (
            <motion.div
              key={file.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="flex items-center justify-between p-3 bg-dark-800 rounded-lg border border-dark-600 hover:bg-dark-700 transition-colors"
            >
              <div className="flex items-center gap-3 flex-1">
                <div className={`p-2 rounded-lg ${
                  file.name.endsWith('.xlsx') || file.name.endsWith('.xls')
                    ? 'bg-green-500/10 text-green-400'
                    : 'bg-blue-500/10 text-blue-400'
                }`}>
                  <File className="w-4 h-4" />
                </div>
                
                <div className="flex-1 text-left">
                  <p className="text-sm text-white truncate">{file.name}</p>
                  <p className="text-xs text-text-muted">{formatFileSize(file.size)}</p>
                </div>
              </div>
              
              <button
                onClick={() => removeFile(file.id)}
                className="p-2 text-red-400 hover:text-red-300 transition-colors rounded-lg hover:bg-red-500/10"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
}
