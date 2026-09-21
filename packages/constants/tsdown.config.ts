import { defineConfig } from 'tsdown';

export default defineConfig({
    entry: ['src/runtime.ts', 'src/static.ts', 'src/computed.ts', 'src/geoblock.ts', 'src/mentions.ts'],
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
