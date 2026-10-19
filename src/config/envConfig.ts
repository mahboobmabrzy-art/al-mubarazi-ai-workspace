/**
 * App Environment Configuration & API Keys
 * مركز صدى والمبرزي للبصريات والسمعيات - صنعاء شارع الزبيري
 */

export const ENV_CONFIG = {
  storeName: import.meta.env.VITE_STORE_NAME || 'مركز صدى للبصريات والسمعيات',
  city: import.meta.env.VITE_STORE_CITY || 'صنعاء',
  location: import.meta.env.VITE_STORE_LOCATION || 'شارع الزبيري',
  phone: import.meta.env.VITE_STORE_PHONE || '733367588',
  whatsapp: import.meta.env.VITE_STORE_WHATSAPP || '967770375650',
  apiKey: import.meta.env.VITE_SYSTEM_API_KEY || 'sada_api_sec_967770375650_sanaa',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api',
  isProduction: import.meta.env.PROD,
  isDevelopment: import.meta.env.DEV,
};

/**
 * Returns API headers with system API key authorization
 */
export function getSystemApiHeaders(): HeadersInit {
  return {
    'Content-Type': 'application/json',
    'X-System-API-Key': ENV_CONFIG.apiKey,
    'X-Client-App': 'Sada-Optics-Audiology-Sanaa',
  };
}
