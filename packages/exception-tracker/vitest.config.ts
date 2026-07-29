import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    test: {
        // Pure-logic tests (scrub, ring buffer, trace sentinel) — no DOM needed.
        environment: 'node',
        include: ['src/**/*.test.ts'],
    },
});
