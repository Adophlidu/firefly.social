import { isChunkLoadError } from '@dimensiondev/exception-tracker';
import { describe, expect, test } from 'vitest';

describe('isChunkLoadError', () => {
    test('recognizes the real Turbopack chunk-load failure message (Next.js 16 default bundler)', () => {
        // Production exception: "Failed to load chunk /_next/static/chunks/1rlj23aww7anf.js?dpl=... from module 970969"
        expect(
            isChunkLoadError(
                'Failed to load chunk /_next/static/chunks/1rlj23aww7anf.js?dpl=dpl_5uWnMPuSLhJHUeHXmzAyzHu7y3w4 from module 970969',
            ),
        ).toBe(true);
    });

    test('accepts an Error instance, not just a string', () => {
        expect(
            isChunkLoadError(new Error('Failed to load chunk /_next/static/chunks/x.js?dpl=dpl_1 from module 42')),
        ).toBe(true);
    });

    test.each([
        ['webpack Loading chunk', 'Loading chunk 123.js failed.'],
        ['webpack ChunkLoadError', 'ChunkLoadError: Loading chunk 456 failed.'],
        ['webpack Loading CSS chunk', 'Loading CSS chunk 789.css failed.'],
        ['dynamic import', 'Failed to fetch dynamically imported module: https://example.com/x.js'],
        ['Turbopack module id', 'Failed to load chunk /_next/static/chunks/x.js?dpl=dpl_1 from module 970969'],
    ])('still recognizes existing/recoverable formats: %s', (_name, message) => {
        expect(isChunkLoadError(message)).toBe(true);
    });

    test.each([
        ['unrelated runtime error', 'TypeError: Cannot read properties of undefined'],
        ['empty string', ''],
        ['network error', 'Failed to fetch'],
        ['looks similar but is not a chunk error', 'Failed to load module 970969'],
    ])('returns false for non-chunk errors: %s', (_name, message) => {
        expect(isChunkLoadError(message)).toBe(false);
    });
});
