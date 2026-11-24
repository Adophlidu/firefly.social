// The GA command queue (see providers/telemetry/gtag.ts). Previously declared by @next/third-parties.
declare global {
    interface Window {
        dataLayer?: unknown[];
    }
}

export {};
