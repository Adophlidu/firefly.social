import { afterEach, describe, expect, it, vi } from 'vitest';

import { getVideoDuration } from '../getVideoDuration';

interface SetupOptions {
    duration?: number;
    fail?: 'error' | 'abort';
}

function setup({ duration = 12.5, fail }: SetupOptions = {}) {
    const revoked: string[] = [];
    vi.stubGlobal('URL', {
        createObjectURL: vi.fn(() => 'blob:video'),
        revokeObjectURL: vi.fn((u: string) => revoked.push(u)),
    });

    class FakeVideo {
        preload = '';
        duration = duration;
        onloadedmetadata: (() => void) | null = null;
        onerror: (() => void) | null = null;
        onabort: (() => void) | null = null;
        #src = '';
        get src() {
            return this.#src;
        }
        set src(v: string) {
            this.#src = v;
            queueMicrotask(() => {
                if (fail === 'error') this.onerror?.();
                else if (fail === 'abort') this.onabort?.();
                else this.onloadedmetadata?.();
            });
        }
    }
    vi.stubGlobal('document', { createElement: vi.fn(() => new FakeVideo()) });

    return { revoked };
}

afterEach(() => vi.unstubAllGlobals());

function makeFile() {
    return new File([new Uint8Array(10)], 'clip.mp4', { type: 'video/mp4' });
}

describe('getVideoDuration', () => {
    it('resolves with the video duration and revokes the object url', async () => {
        const { revoked } = setup({ duration: 12.5 });
        const duration = await getVideoDuration(makeFile());
        expect(duration).toBe(12.5);
        expect(revoked).toContain('blob:video');
    });

    it('resolves with 0 (and still revokes) when the video errors', async () => {
        const { revoked } = setup({ fail: 'error' });
        const duration = await getVideoDuration(makeFile());
        expect(duration).toBe(0);
        expect(revoked).toContain('blob:video');
    });

    it('resolves with 0 (and still revokes) when the video load aborts', async () => {
        const { revoked } = setup({ fail: 'abort' });
        const duration = await getVideoDuration(makeFile());
        expect(duration).toBe(0);
        expect(revoked).toContain('blob:video');
    });
});
