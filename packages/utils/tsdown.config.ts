import { defineConfig } from 'tsdown';

import { tsdownBase } from '../tsdown.base.ts';

export default defineConfig({
    ...tsdownBase,
    entry: ['src/*.ts', 'src/*.tsx', '!src/index.ts', '!src/__tests__/**'],
});
