import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import { FileData, ExcelResult, ProcessingStatistics, ExcelProcessingOptions } from '../types';

/**
 * Utility function to convert FileData to workbook
 */
const fileDataToWorkbook = async (file: FileData): Promise<XLSX.WorkBook> => {
  if (!file.arrayBuffer) {
    throw new Error('No file data available');
  }
  return XLSX.read(file.arrayBuffer, { type: 'array' });
};

/**
 * Convert ArrayBuffer to Blob and download
 */
const downloadFile = (data: Uint8Array, filename: string, mimeType: string) => {
  const blob = new Blob([data], { type: mimeType });
  saveAs(blob, filename);
};

/**
 * Convert workbook to file and download
 */
const downloadWorkbook = (workbook: XLSX.WorkBook, filename: string) => {
  const xlsxData = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
  downloadFile(xlsxData, filename, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
};

/**
 * Merge multiple Excel files into one
 */
export const mergeExcelFiles = async (files: FileData[]): Promise<ExcelResult> => {
  const startTime = performance.now();
  
  if (files.length < 2) {
    return {
      success: false,
      error: 'Se necesitan al menos 2 archivos para unir',
    };
  }

  try {
    const workbooks = await Promise.all(files.map(fileDataToWorkbook));
    const mergedWorkbook = XLSX.utils.book_new();
    
    let totalRows = 0;
    let totalColumns = 0;
    
    workbooks.forEach((workbook, index) => {
      workbook.SheetNames.forEach((sheetName) => {
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        totalRows += jsonData.length;
        if (jsonData.length > 0) {
          totalColumns = Math.max(totalColumns, jsonData[0].length);
        }
        
        // Create a new worksheet with the original name + index
        const newSheetName = `${sheetName} (${index + 1})`;
        const newWorksheet = XLSX.utils.aoa_to_sheet(jsonData as any);
        XLSX.utils.book_append_sheet(mergedWorkbook, newWorksheet, newSheetName);
      });
    });
    
    const executionTime = performance.now() - startTime;
    
    return {
      success: true,
      file: {
        id: Date.now().toString(),
        originalName: `Merged_${files.length}_files`,
        processedName: `Archivos_Unidos.xlsx`,
        size: XLSX.write(mergedWorkbook, { type: 'array', bookType: 'xlsx' }).byteLength,
        type: 'xlsx',
        data: mergedWorkbook,
      },
      statistics: {
        filesProcessed: files.length,
        rowsProcessed: totalRows,
        columnsProcessed: totalColumns,
        executionTime,
      },
    };
  } catch (error) {
    console.error('Error merging files:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al unir archivos',
    };
  }
};

/**
 * Split Excel file by number of rows
 */
export const splitExcelByRows = async (
  file: FileData,
  rowsPerFile: number
): Promise<ExcelResult> => {
  const startTime = performance.now();
  
  try {
    const workbook = await fileDataToWorkbook(file);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
    
    if (jsonData.length === 0) {
      return {
        success: false,
        error: 'El archivo está vacío',
      };
    }
    
    const header = jsonData[0];
    const dataRows = jsonData.slice(1);
    
    const numFiles = Math.ceil(dataRows.length / rowsPerFile);
    const resultWorkbooks: XLSX.WorkBook[] = [];
    
    for (let i = 0; i < numFiles; i++) {
      const startIdx = i * rowsPerFile;
      const endIdx = startIdx + rowsPerFile;
      const chunk = dataRows.slice(startIdx, endIdx);
      
      const chunkWorksheet = XLSX.utils.aoa_to_sheet([header, ...chunk]);
      const chunkWorkbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(chunkWorkbook, chunkWorksheet, 'Hoja1');
      resultWorkbooks.push(chunkWorkbook);
    }
    
    const executionTime = performance.now() - startTime;
    
    return {
      success: true,
      data: {
        workbooks: resultWorkbooks,
        filenames: Array.from({ length: numFiles }, (_, i) => 
          `${file.name.replace('.xlsx', '')}_Parte_${i + 1}.xlsx`
        ),
      },
      statistics: {
        filesProcessed: 1,
        rowsProcessed: dataRows.length,
        columnsProcessed: header.length,
        executionTime,
      },
    };
  } catch (error) {
    console.error('Error splitting file by rows:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al dividir el archivo',
    };
  }
};

/**
 * Convert Excel to CSV
 */
export const convertExcelToCsv = async (
  file: FileData,
  sheetName?: string
): Promise<ExcelResult> => {
  const startTime = performance.now();
  
  try {
    const workbook = await fileDataToWorkbook(file);
    const targetSheetName = sheetName || workbook.SheetNames[0];
    const worksheet = workbook.Sheets[targetSheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
    
    const csv = Papa.unparse(jsonData);
    const csvBlob = new Blob([csv], { type: 'text/csv' });
    
    const executionTime = performance.now() - startTime;
    
    return {
      success: true,
      file: {
        id: Date.now().toString(),
        originalName: file.name,
        processedName: `${file.name.replace(/\.[^.]+$/, '')}.csv`,
        size: csvBlob.size,
        type: 'csv',
        data: csvBlob,
      },
      statistics: {
        filesProcessed: 1,
        rowsProcessed: jsonData.length,
        columnsProcessed: jsonData[0]?.length || 0,
        executionTime,
      },
    };
  } catch (error) {
    console.error('Error converting Excel to CSV:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al convertir a CSV',
    };
  }
};

/**
 * Convert CSV to Excel
 */
export const convertCsvToExcel = async (file: FileData): Promise<ExcelResult> => {
  const startTime = performance.now();
  
  try {
    const text = new TextDecoder().decode(file.arrayBuffer || new Uint8Array());
    const parsed = Papa.parse(text, { header: true });
    
    const worksheet = XLSX.utils.json_to_sheet(parsed.data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Hoja1');
    
    const executionTime = performance.now() - startTime;
    
    return {
      success: true,
      file: {
        id: Date.now().toString(),
        originalName: file.name,
        processedName: `${file.name.replace('.csv', '')}.xlsx`,
        size: XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }).byteLength,
        type: 'xlsx',
        data: workbook,
      },
      statistics: {
        filesProcessed: 1,
        rowsProcessed: parsed.data.length,
        columnsProcessed: parsed.meta.fields?.length || 0,
        executionTime,
      },
    };
  } catch (error) {
    console.error('Error converting CSV to Excel:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al convertir a Excel',
    };
  }
};

/**
 * Remove duplicate rows based on a column
 */
export const removeDuplicates = async (
  file: FileData,
  column?: string | number
): Promise<ExcelResult> => {
  const startTime = performance.now();
  
  try {
    const workbook = await fileDataToWorkbook(file);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
    
    if (jsonData.length === 0) {
      return {
        success: false,
        error: 'El archivo está vacío',
      };
    }
    
    const header = jsonData[0];
    const dataRows = jsonData.slice(1);
    
    const columnIndex = column !== undefined 
      ? (typeof column === 'number' ? column : header.indexOf(column))
      : 0;
    
    const seen = new Set();
    const uniqueRows: any[][] = [header];
    let duplicatesRemoved = 0;
    
    dataRows.forEach(row => {
      const key = row[columnIndex]?.toString();
      if (key !== undefined && !seen.has(key)) {
        seen.add(key);
        uniqueRows.push(row);
      } else {
        duplicatesRemoved++;
      }
    });
    
    const newWorksheet = XLSX.utils.aoa_to_sheet(uniqueRows);
    const newWorkbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(newWorkbook, newWorksheet, sheetName);
    
    const executionTime = performance.now() - startTime;
    
    return {
      success: true,
      file: {
        id: Date.now().toString(),
        originalName: file.name,
        processedName: `${file.name.replace(/\.[^.]+$/, '')}_Sin_Duplicados.xlsx`,
        size: XLSX.write(newWorkbook, { type: 'array', bookType: 'xlsx' }).byteLength,
        type: 'xlsx',
        data: newWorkbook,
      },
      statistics: {
        filesProcessed: 1,
        rowsProcessed: dataRows.length,
        columnsProcessed: header.length,
        duplicatesRemoved,
        executionTime,
      },
    };
  } catch (error) {
    console.error('Error removing duplicates:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al eliminar duplicados',
    };
  }
};

/**
 * Clean empty cells from Excel
 */
export const cleanEmptyCells = async (file: FileData): Promise<ExcelResult> => {
  const startTime = performance.now();
  
  try {
    const workbook = await fileDataToWorkbook(file);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
    
    if (jsonData.length === 0) {
      return {
        success: false,
        error: 'El archivo está vacío',
      };
    }
    
    const header = jsonData[0];
    const dataRows = jsonData.slice(1);
    
    // Remove rows with all empty cells
    const nonEmptyRows = dataRows.filter(row => 
      row.some(cell => cell !== null && cell !== undefined && cell !== '')
    );
    
    // Remove columns with all empty cells
    const allRows = [header, ...nonEmptyRows];
    const columnsToKeep: number[] = [];
    
    header.forEach((_, colIndex) => {
      const hasData = allRows.some(row => 
        colIndex < row.length && row[colIndex] !== null && row[colIndex] !== undefined && row[colIndex] !== ''
      );
      if (hasData) {
        columnsToKeep.push(colIndex);
      }
    });
    
    const cleanedRows = allRows.map(row => 
      columnsToKeep.map(colIndex => row[colIndex] || '')
    );
    
    const newWorksheet = XLSX.utils.aoa_to_sheet(cleanedRows);
    const newWorkbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(newWorkbook, newWorksheet, sheetName);
    
    const executionTime = performance.now() - startTime;
    
    return {
      success: true,
      file: {
        id: Date.now().toString(),
        originalName: file.name,
        processedName: `${file.name.replace(/\.[^.]+$/, '')}_Limpio.xlsx`,
        size: XLSX.write(newWorkbook, { type: 'array', bookType: 'xlsx' }).byteLength,
        type: 'xlsx',
        data: newWorkbook,
      },
      statistics: {
        filesProcessed: 1,
        rowsProcessed: nonEmptyRows.length,
        columnsProcessed: columnsToKeep.length,
        executionTime,
      },
    };
  } catch (error) {
    console.error('Error cleaning empty cells:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al limpiar celdas vacías',
    };
  }
};

/**
 * Compare two Excel files
 */
export const compareExcelFiles = async (
  file1: FileData,
  file2: FileData,
  keyColumn?: string | number
): Promise<ExcelResult> => {
  const startTime = performance.now();
  
  try {
    const [wb1, wb2] = await Promise.all([
      fileDataToWorkbook(file1),
      fileDataToWorkbook(file2),
    ]);
    
    const sheet1 = wb1.SheetNames[0];
    const sheet2 = wb2.SheetNames[0];
    
    const ws1 = wb1.Sheets[sheet1];
    const ws2 = wb2.Sheets[sheet2];
    
    const data1 = XLSX.utils.sheet_to_json(ws1, { header: 1 }) as any[][];
    const data2 = XLSX.utils.sheet_to_json(ws2, { header: 1 }) as any[][];
    
    if (data1.length === 0 || data2.length === 0) {
      return {
        success: false,
        error: 'Uno de los archivos está vacío',
      };
    }
    
    const header1 = data1[0];
    const header2 = data2[0];
    const rows1 = data1.slice(1);
    const rows2 = data2.slice(1);
    
    // Find key column index
    let keyCol1 = 0;
    let keyCol2 = 0;
    
    if (keyColumn !== undefined) {
      if (typeof keyColumn === 'number') {
        keyCol1 = Math.min(keyColumn, header1.length - 1);
        keyCol2 = Math.min(keyColumn, header2.length - 1);
      } else {
        keyCol1 = Math.max(0, header1.indexOf(keyColumn));
        keyCol2 = Math.max(0, header2.indexOf(keyColumn));
      }
    }
    
    // Create maps of rows by key
    const map1 = new Map<string, any[]>();
    rows1.forEach(row => {
      const key = row[keyCol1]?.toString();
      if (key) map1.set(key, row);
    });
    
    const map2 = new Map<string, any[]>();
    rows2.forEach(row => {
      const key = row[keyCol2]?.toString();
      if (key) map2.set(key, row);
    });
    
    // Find differences
    const onlyInFile1: any[] = [];
    const onlyInFile2: any[] = [];
    const inBoth: any[] = [];
    
    map1.forEach((row, key) => {
      if (map2.has(key)) {
        inBoth.push([...row, ...map2.get(key)!]);
      } else {
        onlyInFile1.push(row);
      }
    });
    
    map2.forEach((row, key) => {
      if (!map1.has(key)) {
        onlyInFile2.push(row);
      }
    });
    
    // Create result workbook with multiple sheets
    const resultWorkbook = XLSX.utils.book_new();
    
    // Sheet: Solo en Archivo 1
    if (onlyInFile1.length > 0) {
      const sheetData = [
        [...header1, ...header2.map(h => `Archivo2_${h}`)],
        ...onlyInFile1.map(row => [...row, ...Array(header2.length).fill('')])
      ];
      const ws = XLSX.utils.aoa_to_sheet(sheetData);
      XLSX.utils.book_append_sheet(resultWorkbook, ws, 'Solo_Archivo1');
    }
    
    // Sheet: Solo en Archivo 2
    if (onlyInFile2.length > 0) {
      const sheetData = [
        [...header1.map(h => `Archivo1_${h}`), ...header2],
        ...onlyInFile2.map(row => [...Array(header1.length).fill(''), ...row])
      ];
      const ws = XLSX.utils.aoa_to_sheet(sheetData);
      XLSX.utils.book_append_sheet(resultWorkbook, ws, 'Solo_Archivo2');
    }
    
    // Sheet: En Ambos
    if (inBoth.length > 0) {
      const sheetData = [
        [...header1.map(h => `Archivo1_${h}`), ...header2.map(h => `Archivo2_${h}`)],
        ...inBoth
      ];
      const ws = XLSX.utils.aoa_to_sheet(sheetData);
      XLSX.utils.book_append_sheet(resultWorkbook, ws, 'En_Ambos');
    }
    
    const executionTime = performance.now() - startTime;
    
    return {
      success: true,
      file: {
        id: Date.now().toString(),
        originalName: `${file1.name} vs ${file2.name}`,
        processedName: `Comparacion_${file1.name.replace(/\.[^.]+$/, '')}_vs_${file2.name.replace(/\.[^.]+$/, '')}.xlsx`,
        size: XLSX.write(resultWorkbook, { type: 'array', bookType: 'xlsx' }).byteLength,
        type: 'xlsx',
        data: resultWorkbook,
      },
      statistics: {
        filesProcessed: 2,
        rowsProcessed: rows1.length + rows2.length,
        columnsProcessed: Math.max(header1.length, header2.length),
        executionTime,
      },
    };
  } catch (error) {
    console.error('Error comparing files:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al comparar archivos',
    };
  }
};

/**
 * Process files based on options
 */
export const processExcelFiles = async (options: ExcelProcessingOptions): Promise<ExcelResult> => {
  switch (options.operation) {
    case 'merge':
      return mergeExcelFiles(options.files);
    case 'split':
      return splitExcelByRows(options.files[0], 1000); // Default 1000 rows per file
    case 'remove-duplicates':
      return removeDuplicates(options.files[0], options.column);
    case 'compare':
      return compareExcelFiles(options.files[0], options.files[1]);
    case 'convert-csv':
      return convertExcelToCsv(options.files[0], options.sheetName);
    case 'convert-excel':
      return convertCsvToExcel(options.files[0]);
    case 'clean':
      return cleanEmptyCells(options.files[0]);
    case 'split-columns':
      return {
        success: true,
        error: 'Split columns operation not yet implemented',
      };
    default:
      return {
        success: false,
        error: 'Operación no soportada',
      };
  }
};

/**
 * Download the result file
 */
export const downloadResult = (result: ExcelResult) => {
  if (!result.file) return;
  
  if (result.file.data instanceof Blob) {
    const url = URL.createObjectURL(result.file.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = result.file.processedName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } else if (result.file.data instanceof ArrayBuffer) {
    downloadFile(new Uint8Array(result.file.data), result.file.processedName, 
      result.file.type === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
  } else if (result.file.data) {
    // Handle workbook
    const xlsxData = XLSX.write(result.file.data, { type: 'array', bookType: 'xlsx' });
    downloadFile(xlsxData, result.file.processedName, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }
};

export default {
  mergeExcelFiles,
  splitExcelByRows,
  convertExcelToCsv,
  convertCsvToExcel,
  removeDuplicates,
  cleanEmptyCells,
  compareExcelFiles,
  processExcelFiles,
  downloadResult,
};
