import { defineConfig } from 'tsdown';

export default defineConfig({
    entry: ['src/types.ts', 'src/guards.ts', 'src/useMiniAppEndpoint.ts', 'src/FarcasterFrameHost.ts'],
    format: ['esm', 'cjs'],
    fixedExtension: false,
    dts: true,
    clean: true,
    sourcemap: true,
    deps: {
        neverBundle: ['lodash-es'],
    },
    treeshake: true,
    minify: false,
    target: 'es2020',
    outDir: 'dist',
});
