import { afterEach, describe, expect, it, vi } from 'vitest';

import { compressImage } from '../compressImage';

interface SetupOptions {
    imageWidth?: number;
    imageHeight?: number;
    // maps quality (1..0.1) to the resulting blob size in bytes
    sizeByQuality?: Record<number, number>;
    failLoad?: boolean;
}

function setup({ imageWidth = 1000, imageHeight = 500, sizeByQuality = {}, failLoad }: SetupOptions = {}) {
    class FakeImage {
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        width = imageWidth;
        height = imageHeight;
        set src(_v: string) {
            queueMicrotask(() => (failLoad ? this.onerror?.() : this.onload?.()));
        }
    }
    vi.stubGlobal('Image', FakeImage);
    vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:img') });

    const drawImage = vi.fn();
    const toBlob = vi.fn((cb: (b: Blob | null) => void, _format: string | undefined, quality: number | undefined) => {
        const size = sizeByQuality[quality ?? 1] ?? 1_000_000;
        cb(new Blob([new Uint8Array(size)]));
    });
    const canvas = { width: 0, height: 0, getContext: vi.fn(() => ({ drawImage })), toBlob };
    vi.stubGlobal('document', { createElement: vi.fn(() => canvas) });

    return { drawImage, toBlob, canvas };
}

afterEach(() => vi.unstubAllGlobals());

function makeFile(name = 'a.png', type = 'image/png') {
    return new File([new Uint8Array(10)], name, { type });
}

describe('compressImage', () => {
    it('downscales to fit maxWidth/maxHeight while preserving aspect ratio', async () => {
        setup({ imageWidth: 2000, imageHeight: 1000, sizeByQuality: { 1: 10 } });
        const result = await compressImage(makeFile(), { maxWidth: 1000, maxHeight: 1000, maxSize: 100 });
        expect(result.width).toBe(1000);
        expect(result.height).toBe(500);
    });

    it('leaves dimensions untouched when the image already fits', async () => {
        setup({ imageWidth: 400, imageHeight: 300, sizeByQuality: { 1: 10 } });
        const result = await compressImage(makeFile(), { maxWidth: 1000, maxHeight: 1000, maxSize: 100 });
        expect(result.width).toBe(400);
        expect(result.height).toBe(300);
    });

    it('steps quality down from 1.0 until the result fits under maxSize', async () => {
        const { toBlob } = setup({ sizeByQuality: { 1: 500, 0.9: 500, 0.8: 50 } });
        const result = await compressImage(makeFile(), { maxWidth: 1000, maxHeight: 1000, maxSize: 100 });
        expect(result.file.size).toBe(50);
        expect(toBlob).toHaveBeenCalledTimes(3);
    });

    it('throws when no quality level fits under maxSize', async () => {
        setup({ sizeByQuality: {} }); // every quality resolves to the 1_000_000 default
        await expect(compressImage(makeFile(), { maxWidth: 1000, maxHeight: 1000, maxSize: 100 })).rejects.toThrow(
            /Failed to compress/,
        );
    });

    it('rejects when the source image fails to load', async () => {
        setup({ failLoad: true });
        await expect(compressImage(makeFile(), { maxWidth: 1000, maxHeight: 1000, maxSize: 100 })).rejects.toThrow(
            /Failed to load image/,
        );
    });
});
