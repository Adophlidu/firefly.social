import { defineConfig } from 'tsdown';

export default defineConfig({
    entry: ['src/index.ts', 'src/getMultiInfiniteQueryPageableFetchOptions.ts'],
    fixedExtension: false,
    dts: true,
    clean: true,
    sourcemap: true,
    treeshake: true,
    minify: false,
    target: 'es2020',
    outDir: 'dist',
});
