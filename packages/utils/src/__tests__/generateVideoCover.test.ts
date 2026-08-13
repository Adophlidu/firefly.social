import { afterEach, describe, expect, it, vi } from 'vitest';

import { generateVideoCover } from '../generateVideoCover';

class FakeVideo {
    autoplay = false;
    muted = false;
    currentTime = 0;
    duration = 0;
    videoWidth = 640;
    videoHeight = 480;
    onloadedmetadata: (() => void) | null = null;
    oncanplay: (() => void) | null = null;
    onloadeddata: (() => void) | null = null;
    onerror: (() => void) | null = null;
    onabort: (() => void) | null = null;
    #src = '';
    get src() {
        return this.#src;
    }
    set src(v: string) {
        this.#src = v;
        // Simulate the browser's async media lifecycle: an "outer" video (created by
        // generateVideoCover) only ever gets an onloadeddata handler; an "inner" video
        // (created per-frame by getCurrentFrame) only ever gets onloadedmetadata/oncanplay.
        queueMicrotask(() => {
            if (this.onloadeddata) {
                this.onloadeddata();
                return;
            }
            this.onloadedmetadata?.();
            queueMicrotask(() => this.oncanplay?.());
        });
    }
}

class FakeCanvas {
    width = 0;
    height = 0;
    getContext() {
        return { drawImage: vi.fn() };
    }
    toBlob(cb: (b: Blob | null) => void) {
        cb(new Blob(['frame']));
    }
}

function setup({ duration = 8 }: { duration?: number } = {}) {
    vi.stubGlobal('document', {
        createElement: vi.fn((tag: string) => {
            if (tag === 'video') {
                const video = new FakeVideo();
                video.duration = duration;
                return video;
            }
            return new FakeCanvas();
        }),
    });
    vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:video') });
}

afterEach(() => vi.unstubAllGlobals());

function makeFile(size = 100) {
    return new File([new Uint8Array(size)], 'clip.mp4', { type: 'video/mp4' });
}

describe('generateVideoCover', () => {
    it('resolves with `count` cover blobs sampled across the video duration', async () => {
        setup({ duration: 8 });
        const covers = await generateVideoCover(makeFile(), 2);
        expect(covers).toHaveLength(2);
        expect(covers.every((c) => c instanceof Blob)).toBe(true);
    });

    it('resolves with an empty array for a zero-byte file', async () => {
        setup();
        const covers = await generateVideoCover(makeFile(0), 4);
        expect(covers).toEqual([]);
    });

    it('resolves with an empty array when creating the video element throws', async () => {
        vi.stubGlobal('document', {
            createElement: vi.fn(() => {
                throw new Error('not supported');
            }),
        });
        const covers = await generateVideoCover(makeFile(), 4);
        expect(covers).toEqual([]);
    });
});
