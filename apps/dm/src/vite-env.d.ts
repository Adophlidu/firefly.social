/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly NEXT_PUBLIC_BASE_PATH?: string;
    readonly NEXT_PUBLIC_VERCEL_ENV?: string;
    readonly NEXT_PUBLIC_SITE_URL?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
