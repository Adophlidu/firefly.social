import { defineNitroConfig } from 'nitro/config';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '/wallet-iframe';

/**
 * Rollup plugin to inject __filename/__dirname polyfills for ESM chunks
 * that contain CJS code using these globals (e.g., the `bindings` package).
 */
const cjsCompatPlugin = {
    name: 'cjs-compat-polyfill',
    renderChunk(code: string) {
        if (code.includes('__filename') || code.includes('__dirname')) {
            const polyfill = [
                `import { fileURLToPath as __cjs_fileURLToPath__ } from 'node:url';`,
                `import { dirname as __cjs_dirname__ } from 'node:path';`,
                `const __filename = __cjs_fileURLToPath__(import.meta.url);`,
                `const __dirname = __cjs_dirname__(__filename);`,
                '',
            ].join('\n');
            return polyfill + code;
        }
        return null;
    },
};

export default defineNitroConfig({
    preset: 'vercel',
    baseURL: BASE_PATH,
    // The Vercel preset enables SSR sourcemaps by default. Generating them for
    // the ~12k-module server bundle peaks Rollup's resident memory during chunk
    // rendering and OOMs the 8 GB build container (SIGKILL mid-render, which also
    // produces the misleading "No Output Directory named dist"). The minified
    // server stack traces aren't consumed by any source-map-aware tool here, so
    // disabling them is the cheapest way back under the memory ceiling.
    sourcemap: false,
    rollupConfig: {
        plugins: [cjsCompatPlugin],
        // nitro 3.0.1-alpha treated every module but unenv polyfills as side-effect
        // free; later betas dropped that. Without it, unused browser-only code stays
        // in the SSR graph (anchor's ESM `exports.*`, appkit's vendored lit) and
        // throws at import time.
        treeshake: {
            moduleSideEffects: (id) => id.startsWith('unenv/polyfill/'),
        },
    },
});
