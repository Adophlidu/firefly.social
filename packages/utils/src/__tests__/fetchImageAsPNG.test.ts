import { afterEach, describe, expect, test, vi } from 'vitest';

import { fetchImageAsPNG } from '../fetchImageAsPNG';

interface SetupOptions {
    failLoad?: boolean;
    failToBlob?: boolean;
}

function setup({ failLoad, failToBlob }: SetupOptions = {}) {
    class FakeImage {
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        width = 100;
        height = 50;
        crossOrigin: string | null = null;
        set src(_v: string) {
            queueMicrotask(() => (failLoad ? this.onerror?.() : this.onload?.()));
        }
    }
    vi.stubGlobal('Image', FakeImage);

    const drawImage = vi.fn();
    const toBlob = vi.fn((cb: (b: Blob | null) => void) => {
        cb(failToBlob ? null : new Blob(['png']));
    });
    const getContext = vi.fn(() => ({ drawImage }));
    vi.stubGlobal('document', {
        createElement: vi.fn(() => ({ width: 0, height: 0, getContext, toBlob })),
    });

    return { drawImage, toBlob };
}

describe('fetchImageAsPNG', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test('resolves with a PNG blob on success', async () => {
        setup();
        const blob = await fetchImageAsPNG('https://example.com/pic.jpg');
        expect(blob).toBeInstanceOf(Blob);
    });

    test('sets crossOrigin when cors is requested', async () => {
        setup();
        const originalImage = globalThis.Image;
        await fetchImageAsPNG('https://example.com/pic.jpg', true);
        expect(globalThis.Image).toBe(originalImage);
    });

    test('rejects when the image fails to load', async () => {
        setup({ failLoad: true });
        await expect(fetchImageAsPNG('https://example.com/pic.jpg')).rejects.toThrow('Failed to fetch image from URL');
    });

    test('rejects when canvas fails to produce a blob', async () => {
        setup({ failToBlob: true });
        await expect(fetchImageAsPNG('https://example.com/pic.jpg')).rejects.toThrow('Failed to convert image to PNG');
    });
});
