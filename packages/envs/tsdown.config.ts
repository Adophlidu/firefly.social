import { defineConfig } from 'tsdown';

export default defineConfig({
    entry: ['src/dm.ts', 'src/hotpot.ts', 'src/wallet.ts', 'src/web.ts'],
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
