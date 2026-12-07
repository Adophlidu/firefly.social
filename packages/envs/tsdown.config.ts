import { defineConfig } from 'tsdown';

import { tsdownBase } from '../tsdown.base.ts';

export default defineConfig({
    ...tsdownBase,
    entry: [
        'src/campaigns.ts',
        'src/cs2-major-2026.ts',
        'src/dm.ts',
        'src/hotpot.ts',
        'src/lol-worlds-2026.ts',
        'src/wallet.ts',
        'src/web.ts',
    ],
    // wallet.ts and dm.ts read Vite's import.meta.env. CommonJS has no import.meta,
    // so rolldown would replace it with {} and warn. Optional chaining keeps a
    // narrower `import.meta.env` define from matching, so replace import.meta itself.
    // The ESM build does not get this define, and Vite still injects import.meta.env.
    inputOptions(_options, format, context) {
        if (format !== 'cjs' || context.cjsDts) return;
        return {
            transform: {
                define: {
                    'import.meta': '({ env: process.env })',
                },
            },
        };
    },
});
