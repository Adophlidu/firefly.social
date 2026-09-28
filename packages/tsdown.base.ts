// Build options shared by every tsdown-built package. Each tsdown.config.ts spreads
// this and adds its own `entry` (and `deps` when it keeps a dependency external).
export const tsdownBase = {
    format: ['esm', 'cjs'] as Array<'esm' | 'cjs'>,
    fixedExtension: false,
    dts: true,
    clean: true,
    sourcemap: true,
    treeshake: true,
    minify: false,
    target: 'es2020',
    outDir: 'dist',
    // Declaration emit and dependency tracing are most of these builds. Rolldown's
    // plugin-timing report only restates that; it is not a failed check.
    checks: {
        pluginTimings: false,
    },
};
