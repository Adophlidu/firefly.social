import { defineConfig } from 'tsdown';

import { tsdownBase } from '../tsdown.base.ts';

export default defineConfig({
    ...tsdownBase,
    entry: ['src/types.ts', 'src/guards.ts', 'src/useMiniAppEndpoint.ts', 'src/FarcasterFrameHost.ts'],
    deps: {
        neverBundle: ['lodash-es'],
    },
});
