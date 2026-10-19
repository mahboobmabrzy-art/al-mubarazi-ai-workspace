/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_STORE_NAME?: string;
  readonly VITE_STORE_CITY?: string;
  readonly VITE_STORE_LOCATION?: string;
  readonly VITE_STORE_PHONE?: string;
  readonly VITE_STORE_WHATSAPP?: string;
  readonly VITE_SYSTEM_API_KEY?: string;
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
