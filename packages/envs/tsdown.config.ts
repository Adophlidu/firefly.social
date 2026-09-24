import { defineConfig } from 'tsdown';

import { tsdownBase } from '../tsdown.base.ts';

export default defineConfig({
    ...tsdownBase,
    entry: ['src/dm.ts', 'src/hotpot.ts', 'src/wallet.ts', 'src/web.ts'],
});
