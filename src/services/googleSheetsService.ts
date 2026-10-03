// Re-export all functions, types, and configurations from the master service.ts module
export * from './service';
export type { LegacyGoogleSheetsConfig as GoogleSheetsConfig } from './service';
export {
  getStoredSheetsConfig,
  saveSheetsConfig
} from './service';
