import { defineConfig } from 'tsdown';

import { tsdownBase } from '../tsdown.base.ts';

export default defineConfig({
    ...tsdownBase,
    entry: ['src/index.ts', 'src/client.ts'],
    deps: {
        neverBundle: ['react'],
    },
});
