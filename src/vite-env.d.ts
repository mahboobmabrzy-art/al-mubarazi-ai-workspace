/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_STORE_NAME?: string;
  readonly VITE_STORE_CITY?: string;
  readonly VITE_STORE_LOCATION?: string;
  readonly VITE_STORE_PHONE?: string;
  readonly VITE_STORE_WHATSAPP?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
