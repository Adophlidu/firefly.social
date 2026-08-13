import { afterEach, describe, expect, it, vi } from 'vitest';

import { AbortError } from '../error';
import { untilImageUrlLoaded } from '../untilImageLoaded';

interface SetupOptions {
    fail?: boolean;
}

function setup({ fail }: SetupOptions = {}) {
    class FakeImage {
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        complete = false;
        #src = '';
        get src() {
            return this.#src;
        }
        set src(v: string) {
            this.#src = v;
            queueMicrotask(() => (fail ? this.onerror?.() : this.onload?.()));
        }
    }

    vi.stubGlobal('Image', FakeImage);
}

afterEach(() => vi.unstubAllGlobals());

describe('untilImageUrlLoaded', () => {
    it('resolves with the image once it loads', async () => {
        setup();
        const image = await untilImageUrlLoaded('https://example.com/a.png');
        expect(image.src).toBe('https://example.com/a.png');
    });

    it('rejects when the image fails to load', async () => {
        setup({ fail: true });
        await expect(untilImageUrlLoaded('https://example.com/broken.png')).rejects.toThrow(/failed to load/i);
    });

    it('rejects with an AbortError when the signal is already aborted', async () => {
        setup();
        const controller = new AbortController();
        controller.abort();
        await expect(untilImageUrlLoaded('https://example.com/a.png', controller.signal)).rejects.toBeInstanceOf(
            AbortError,
        );
    });

    it('rejects with an AbortError when the signal aborts mid-load', async () => {
        setup();
        const controller = new AbortController();
        const promise = untilImageUrlLoaded('https://example.com/a.png', controller.signal);
        controller.abort();
        await expect(promise).rejects.toBeInstanceOf(AbortError);
    });
});
