import { lingui } from '@lingui/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [
        react({
            babel: {
                plugins: ['macros'],
            },
        }),
        lingui(),
    ],
    test: {
        // Component and hook suites opt into a DOM with `/// @vitest-environment jsdom`; the pure
        // helpers stay on the (much faster) node environment.
        environment: 'node',
        include: ['tests/**/*.test.{ts,tsx}'],
        setupFiles: ['./tests/setup.ts'],
    },
});
