import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vitest/config';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
    // Transform .tsx with the automatic JSX runtime (as packages/ui and apps/web do), so tests can
    // import components that build JSX without importing React.
    oxc: {
        jsx: { runtime: 'automatic', importSource: 'react' },
    },
    resolve: {
        alias: {
            // @lingui/core/macro and @lingui/react/macro require SWC/Babel transform; stub for tests
            '@lingui/core/macro': resolve(__dirname, 'src/stubs/lingui-core-macro.ts'),
            '@lingui/react/macro': resolve(__dirname, 'src/stubs/lingui-react-macro.ts'),
        },
    },
    test: {
        include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    },
});
