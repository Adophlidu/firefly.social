import { createRequire } from 'node:module';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import type { Plugin } from 'vite';
import { configDefaults, defineConfig } from 'vitest/config';

const __dirname = dirname(fileURLToPath(import.meta.url));
// Resolve from this app. A bare `react` import emitted next to `packages/assets/*.svg` cannot see it.
const reactEntry = createRequire(resolve(__dirname, 'package.json')).resolve('react');

// Next compiles `*.svg` with SVGR. Vitest's asset plugin serves the file as a data URL, and
// rendering that string as a component throws InvalidCharacterError ("did not match the Name
// production") in jsdom. `*.svg?url` stays an asset URL, matching the webpack rule.
function svgComponentPlugin(): Plugin {
    return {
        name: 'svg-component',
        enforce: 'pre',
        load(id) {
            const [filepath, query = ''] = id.split('?', 2);
            if (!filepath.endsWith('.svg') || filepath.includes('/node_modules/') || /(^|&)url($|&)/.test(query)) {
                return null;
            }
            return [
                `import { createElement } from ${JSON.stringify(reactEntry)};`,
                'export default function SvgAsset(props) {',
                "    return createElement('svg', props);",
                '}',
            ].join('\n');
        },
    };
}

export default defineConfig({
    plugins: [svgComponentPlugin()],
    // Transform .tsx with the automatic JSX runtime, matching the production SWC
    // setup (tsconfig "jsx": "preserve" + @lingui/swc-plugin). Without this, esbuild
    // falls back to the classic runtime (React.createElement), so any test that calls
    // a .tsx helper which builds JSX titles (e.g. getSportMarketTabs' <Trans>) throws
    // "React is not defined" because those modules don't import React.
    esbuild: {
        jsx: 'automatic',
        jsxImportSource: 'react',
    },
    test: {
        include: ['tests/**/*.{ts,tsx}'],
        // tests/fixtures holds shared mock factories and render helpers, not suites.
        // setup.ts is only a setupFile; including it as a suite fails with "No test suite found".
        exclude: [...configDefaults.exclude, 'tests/fixtures/**', 'tests/setup.ts'],
        setupFiles: ['./tests/setup.ts'],
        // Worker threads instead of the default child processes. The suite's
        // time is almost all per-file fixed cost (module import, jsdom setup,
        // worker start); threads start faster and share the process, so the
        // whole run is roughly a quarter shorter with every file still
        // isolated. Measured locally: 33s -> 24s for 379 files.
        pool: 'threads',
    },
    resolve: {
        // apps/web and packages/web3 each resolve wagmi from different pnpm
        // virtual store paths; dedupe so vi.mock('wagmi/actions') matches
        // imports inside @dimensiondev/web3 (e.g. getBalanceOf).
        dedupe: ['wagmi', '@wagmi/core'],
        alias: {
            '@': resolve(__dirname, 'src'),
            // Shared test fixtures; mirrors the "@tests/*" path mapping in tsconfig.json.
            '@tests': resolve(__dirname, 'tests'),
            // mdast is types-only, point to stub file for runtime
            mdast: resolve(__dirname, 'src/stubs/mdast.ts'),
            // @lingui/core/macro and @lingui/react/macro require SWC/Babel transform; stub for tests
            '@lingui/core/macro': resolve(__dirname, 'src/stubs/lingui-core-macro.ts'),
            '@lingui/react/macro': resolve(__dirname, 'src/stubs/lingui-react-macro.ts'),
            // next/font/local has no jsdom implementation; stub so font modules load in tests
            'next/font/local': resolve(__dirname, 'src/stubs/next-font-local.ts'),
        },
    },
});
