// User and Authentication Types
export interface User {
  id: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  subscription?: Subscription;
}

export interface Subscription {
  id: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  createdAt: Date;
}

export type SubscriptionPlan = 'free' | 'basic' | 'premium' | 'professional';
export type SubscriptionStatus = 'active' | 'canceled' | 'past_due' | 'unpaid' | 'trialing';

// File Types
export interface FileData {
  id: string;
  name: string;
  size: number;
  type: string;
  lastModified: number;
  content?: ArrayBuffer | null;
  arrayBuffer?: Uint8Array;
}

export interface ProcessedFile {
  id: string;
  originalName: string;
  processedName: string;
  size: number;
  type: string;
  url?: string;
  data?: any;
}

// Excel Processing Types
export type ExcelOperation = 
  | 'merge'
  | 'split'
  | 'remove-duplicates'
  | 'compare'
  | 'convert-csv'
  | 'convert-excel'
  | 'clean'
  | 'split-columns'
  | 'extract-data'
  | 'filter';

export interface ExcelProcessingOptions {
  operation: ExcelOperation;
  files: FileData[];
  sheetName?: string;
  column?: string | number;
  value?: string | number;
  outputFormat?: 'xlsx' | 'csv' | 'json';
  delimiter?: string;
}

export interface ExcelResult {
  success: boolean;
  data?: any;
  file?: ProcessedFile;
  error?: string;
  statistics?: ProcessingStatistics;
}

export interface ProcessingStatistics {
  filesProcessed: number;
  rowsProcessed: number;
  columnsProcessed: number;
  duplicatesRemoved?: number;
  executionTime: number;
}

// Tool Types
export interface Tool {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: ToolCategory;
  operation: ExcelOperation;
  isPremium: boolean;
  tags: string[];
  popularity: number;
}

export type ToolCategory = 
  | 'merge'
  | 'split'
  | 'convert'
  | 'clean'
  | 'compare'
  | 'analyze';

// UI State Types
export interface AppState {
  isLoading: boolean;
  error: string | null;
  user: User | null;
  files: FileData[];
  processing: boolean;
  currentTool: Tool | null;
  processingHistory: ProcessingHistoryItem[];
}

export interface ProcessingHistoryItem {
  id: string;
  toolId: string;
  toolName: string;
  timestamp: Date;
  files: string[];
  result?: string;
  status: 'success' | 'error' | 'processing';
}

// Pricing Types
export interface PricingPlan {
  id: SubscriptionPlan;
  name: string;
  price: number; // in PEN (Peruvian Sol)
  currency: string;
  billingCycle: 'monthly' | 'yearly';
  features: string[];
  maxFiles?: number;
  maxOperations?: number;
  premiumTools: boolean;
  prioritySupport: boolean;
}

// Settings Types
export interface AppSettings {
  theme: 'dark' | 'light';
  language: 'es' | 'en';
  notifications: boolean;
  autoSave: boolean;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Payment Types
export interface PaymentIntent {
  id: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  clientSecret: string;
  createdAt: Date;
}

export type PaymentStatus = 
  | 'requires_payment_method'
  | 'requires_confirmation'
  | 'requires_action'
  | 'processing'
  | 'succeeded'
  | 'canceled';

export interface PaymentMethod {
  id: string;
  type: 'card';
  card: {
    brand: string;
    last4: string;
    expMonth: number;
    expYear: number;
  };
}
