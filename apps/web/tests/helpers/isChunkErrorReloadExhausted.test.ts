/// @vitest-environment jsdom
import { isChunkErrorReloadExhausted } from '@dimensiondev/exception-tracker';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const GUARD_KEY = 'firefly:chunk-reload-attempted';

beforeEach(() => {
    sessionStorage.clear();
});

afterEach(() => {
    sessionStorage.clear();
});

describe('isChunkErrorReloadExhausted', () => {
    it('returns false for a non-chunk error, guard set or not', () => {
        expect(isChunkErrorReloadExhausted(new Error('boom'))).toBe(false);

        sessionStorage.setItem(GUARD_KEY, '1');
        expect(isChunkErrorReloadExhausted(new Error('boom'))).toBe(false);
    });

    it('returns false for a chunk error on the first failure (guard not set yet)', () => {
        expect(isChunkErrorReloadExhausted(new Error('Loading chunk 42 failed'))).toBe(false);
    });

    it('returns true once the reload guard is already set', () => {
        sessionStorage.setItem(GUARD_KEY, '1');

        expect(isChunkErrorReloadExhausted(new Error('ChunkLoadError: Loading chunk 42 failed'))).toBe(true);
    });

    it('returns false for a flight-stream error (React #412) on the first failure', () => {
        expect(isChunkErrorReloadExhausted(new Error('Minified React error #412'))).toBe(false);
    });

    it('returns true for a flight-stream error once the shared reload guard is set', () => {
        sessionStorage.setItem(GUARD_KEY, '1');

        expect(isChunkErrorReloadExhausted(new Error('Connection closed.'))).toBe(true);
    });

    it('does not write to storage (pure check)', () => {
        isChunkErrorReloadExhausted(new Error('Loading chunk 42 failed'));

        expect(sessionStorage.getItem(GUARD_KEY)).toBeNull();
    });
});
