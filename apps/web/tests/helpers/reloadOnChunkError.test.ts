/// @vitest-environment jsdom
import { clearChunkReloadGuard, reloadOnceForChunkError } from '@dimensiondev/exception-tracker';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const GUARD_KEY = 'firefly:chunk-reload-attempted';
const GUARD_TTL_MS = 60_000;

let reloadMock: ReturnType<typeof vi.fn>;
let originalLocation: Location;

function setGuard(url: string, ageMs = 0) {
    sessionStorage.setItem(GUARD_KEY, JSON.stringify({ url, at: Date.now() - ageMs }));
}

function readGuard(): { url: string; at: number } | null {
    const raw = sessionStorage.getItem(GUARD_KEY);
    return raw ? (JSON.parse(raw) as { url: string; at: number }) : null;
}

beforeEach(() => {
    sessionStorage.clear();
    reloadMock = vi.fn();
    originalLocation = window.location;
    // jsdom's location.reload throws "Not implemented"; replace it with a spy.
    Object.defineProperty(window, 'location', {
        configurable: true,
        value: { ...originalLocation, reload: reloadMock },
    });
});

afterEach(() => {
    Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
    });
    sessionStorage.clear();
});

describe('reloadOnceForChunkError', () => {
    it('does nothing for a non-chunk error', () => {
        const result = reloadOnceForChunkError(new Error('boom'));

        expect(result).toBe(false);
        expect(reloadMock).not.toHaveBeenCalled();
        expect(sessionStorage.getItem(GUARD_KEY)).toBeNull();
    });

    it('sets the guard and reloads on the first chunk error', () => {
        const result = reloadOnceForChunkError(new Error('Loading chunk 42 failed'));

        expect(result).toBe(true);
        expect(reloadMock).toHaveBeenCalledTimes(1);
        expect(readGuard()?.url).toBe('/');
    });

    it('does not reload again when the guard is already set for this URL', () => {
        setGuard('/');

        const result = reloadOnceForChunkError(new Error('ChunkLoadError: Loading chunk 42 failed'));

        expect(result).toBe(false);
        expect(reloadMock).not.toHaveBeenCalled();
    });

    it('reloads when the guard was set for another URL', () => {
        setGuard('/other');

        const result = reloadOnceForChunkError(new Error('ChunkLoadError: Loading chunk 42 failed'));

        expect(result).toBe(true);
        expect(reloadMock).toHaveBeenCalledTimes(1);
    });

    it('reloads again once the guard has aged past its TTL', () => {
        setGuard('/', GUARD_TTL_MS + 1);

        const result = reloadOnceForChunkError(new Error('ChunkLoadError: Loading chunk 42 failed'));

        expect(result).toBe(true);
        expect(reloadMock).toHaveBeenCalledTimes(1);
    });
});

describe('reloadOnceForChunkError with truncated Flight streams (React #412)', () => {
    it('sets the guard and reloads on the first flight-stream error', () => {
        const result = reloadOnceForChunkError(
            new Error('Minified React error #412; visit https://react.dev/errors/412'),
        );

        expect(result).toBe(true);
        expect(reloadMock).toHaveBeenCalledTimes(1);
        expect(readGuard()?.url).toBe('/');
    });

    it('shares the guard budget with chunk errors: chunk burned it, #412 does not reload', () => {
        setGuard('/');

        const result = reloadOnceForChunkError(new Error('Minified React error #412'));

        expect(result).toBe(false);
        expect(reloadMock).not.toHaveBeenCalled();
    });

    it('shares the guard budget with chunk errors: #412 burned it, chunk does not reload', () => {
        reloadOnceForChunkError(new Error('Connection closed.'));

        const result = reloadOnceForChunkError(new Error('Loading chunk 42 failed'));

        expect(result).toBe(false);
        expect(reloadMock).toHaveBeenCalledTimes(1); // only the #412 reload
    });
});

describe('clearChunkReloadGuard', () => {
    it('removes a guard set for another URL', () => {
        setGuard('/other');

        clearChunkReloadGuard();

        expect(sessionStorage.getItem(GUARD_KEY)).toBeNull();
    });

    it('removes a guard for this URL once it has aged past its TTL', () => {
        setGuard('/', GUARD_TTL_MS + 1);

        clearChunkReloadGuard();

        expect(sessionStorage.getItem(GUARD_KEY)).toBeNull();
    });

    // Regression (FW-8219): the root layout mounts before a failing page segment,
    // so a successful root mount must not re-arm reloading a URL whose stream still
    // truncates — that cleared the guard every cycle and produced an infinite
    // refresh loop.
    it('keeps the guard for the current URL inside the TTL', () => {
        setGuard('/');

        clearChunkReloadGuard();
        const reloadAfterClear = reloadOnceForChunkError(new Error('Minified React error #412'));

        expect(sessionStorage.getItem(GUARD_KEY)).not.toBeNull();
        expect(reloadAfterClear).toBe(false);
        expect(reloadMock).not.toHaveBeenCalled();
    });
});
