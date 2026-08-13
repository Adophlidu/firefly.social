import { defineConfig } from 'tsdown';

export default defineConfig({
    entry: ['src/*.ts', 'src/*.tsx', '!src/index.ts', '!src/__tests__/**'],
    format: ['esm', 'cjs'],
    fixedExtension: false,
    dts: true,
    clean: true,
    sourcemap: true,
    treeshake: true,
    minify: false,
    target: 'es2020',
    outDir: 'dist',
});
