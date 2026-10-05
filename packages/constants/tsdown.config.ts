import { defineConfig } from 'tsdown';

import { tsdownBase } from '../tsdown.base.ts';

export default defineConfig({
    ...tsdownBase,
    entry: [
        'src/runtime.ts',
        'src/static.ts',
        'src/computed.ts',
        'src/geoblock.ts',
        'src/mentions.ts',
        'src/whitelist.ts',
    ],
});
