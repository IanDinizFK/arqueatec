/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_CARTO_BASEMAPS_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface Window {
  readonly __ARQUEATEC_CONFIG__?: {
    readonly cartoBasemapsApiKey?: string;
  };
}

declare const __ARQUEATEC_ADMIN_BUILD__: boolean;
