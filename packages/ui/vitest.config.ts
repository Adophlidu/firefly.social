import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vitest/config';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
    // Matches apps/web/vitest.config.ts: transform .tsx with the automatic JSX
    // runtime so component files that build JSX without importing React don't
    // throw "React is not defined" under the classic runtime. Vite 8 transforms
    // with Oxc and ignores `esbuild` once vitest sets `oxc`.
    oxc: {
        jsx: { runtime: 'automatic', importSource: 'react' },
    },
    test: {
        include: ['tests/**/*.ts'],
    },
    resolve: {
        alias: {
            // @lingui/core/macro requires SWC/Babel transform; stub for tests.
            '@lingui/core/macro': resolve(__dirname, 'src/stubs/lingui-core-macro.ts'),
            '@lingui/react/macro': resolve(__dirname, 'src/stubs/lingui-react-macro.ts'),
        },
    },
});
