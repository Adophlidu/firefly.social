import { defineConfig } from 'tsdown';

import { tsdownBase } from '../tsdown.base.ts';

export default defineConfig({
    ...tsdownBase,
    entry: [
        'src/utils/*.ts',
        'src/connectors/*.ts',
        'src/chains/*.ts',
        'src/resolvers/*.ts',
        'src/constants.ts',
        'src/numbers.ts',
        'src/actions/*.ts',
        'src/abi.ts',
        'src/enums.ts',
        'src/types.ts',
    ],
    deps: {
        neverBundle: ['wagmi', 'wagmi/actions'],
    },
});
