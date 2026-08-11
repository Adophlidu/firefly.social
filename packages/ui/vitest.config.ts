import { defineConfig } from 'vitest/config';

export default defineConfig({
    // Matches apps/web/vitest.config.ts: transform .tsx with the automatic JSX
    // runtime so component files that build JSX without importing React don't
    // throw "React is not defined" under esbuild's default classic runtime.
    esbuild: {
        jsx: 'automatic',
        jsxImportSource: 'react',
    },
    test: {
        include: ['tests/**/*.ts'],
    },
});
