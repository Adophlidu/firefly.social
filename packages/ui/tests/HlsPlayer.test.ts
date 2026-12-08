import type { LoaderContext } from 'hls.js';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createNoReferrerHlsRequest, fetchMediaBlobUrl, isNoReferrerMediaUrl } from '#/HlsPlayer.js';

describe('isNoReferrerMediaUrl', () => {
    it('matches video.twimg.com over http and https regardless of host casing', () => {
        expect(isNoReferrerMediaUrl('https://video.twimg.com/tweet_video/HY7ZN8paUAAxD1l.mp4')).toBe(true);
        expect(isNoReferrerMediaUrl('https://VIDEO.TWIMG.COM/ext_tw_video/1/pu/pl/a.m3u8?tag=12')).toBe(true);
        expect(isNoReferrerMediaUrl('http://video.twimg.com/tweet_video/a.mp4')).toBe(true);
    });

    it('ignores other hosts, lookalike domains, non-http schemes, and invalid URLs', () => {
        expect(isNoReferrerMediaUrl('https://pbs.twimg.com/tweet_video_thumb/a.jpg')).toBe(false);
        expect(isNoReferrerMediaUrl('https://video.twimg.com.evil.example/a.mp4')).toBe(false);
        expect(isNoReferrerMediaUrl('https://stream.farcaster.xyz/v1/a.m3u8')).toBe(false);
        expect(isNoReferrerMediaUrl('blob:https://firefly.social/123')).toBe(false);
        expect(isNoReferrerMediaUrl('not a url')).toBe(false);
    });
});

describe('createNoReferrerHlsRequest', () => {
    it('sets referrerPolicy to no-referrer while keeping the loader init options', () => {
        const controller = new AbortController();
        const headers = new Headers({ Range: 'bytes=0-1023' });
        const context = {
            url: 'https://video.twimg.com/ext_tw_video/1/pu/pl/a.m3u8?tag=12',
        } as LoaderContext;

        const request = createNoReferrerHlsRequest(context, {
            method: 'GET',
            mode: 'cors',
            credentials: 'same-origin',
            signal: controller.signal,
            headers,
        });

        expect(request.url).toBe(context.url);
        expect(request.referrerPolicy).toBe('no-referrer');
        expect(request.mode).toBe('cors');
        expect(request.credentials).toBe('same-origin');
        expect(request.headers.get('Range')).toBe('bytes=0-1023');
    });
});

describe('fetchMediaBlobUrl', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('fetches with referrerPolicy no-referrer and returns an object URL', async () => {
        const blob = new Blob(['mp4-bytes'], { type: 'video/mp4' });
        const fetchMock = vi.fn().mockResolvedValue(new Response(blob, { status: 200 }));
        const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-gif');
        vi.stubGlobal('fetch', fetchMock);

        const controller = new AbortController();
        const url = await fetchMediaBlobUrl('https://video.twimg.com/tweet_video/a.mp4', controller.signal);

        expect(url).toBe('blob:mock-gif');
        expect(fetchMock).toHaveBeenCalledWith('https://video.twimg.com/tweet_video/a.mp4', {
            referrerPolicy: 'no-referrer',
            signal: controller.signal,
        });
        expect(createObjectURL).toHaveBeenCalledTimes(1);
    });

    it('throws on HTTP error responses without creating an object URL', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('Forbidden', { status: 403 })));
        const createObjectURL = vi.spyOn(URL, 'createObjectURL');

        const controller = new AbortController();
        await expect(fetchMediaBlobUrl('https://video.twimg.com/tweet_video/a.mp4', controller.signal)).rejects.toThrow(
            '403',
        );
        expect(createObjectURL).not.toHaveBeenCalled();
    });

    it('aborts cleanly before creating an object URL when the signal aborts during blob reading', async () => {
        const controller = new AbortController();
        const fakeResponse = {
            ok: true,
            status: 200,
            blob: vi.fn().mockImplementation(async () => {
                controller.abort();
                return new Blob(['mp4-bytes'], { type: 'video/mp4' });
            }),
        };
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fakeResponse));
        const createObjectURL = vi.spyOn(URL, 'createObjectURL');

        await expect(fetchMediaBlobUrl('https://video.twimg.com/tweet_video/a.mp4', controller.signal)).rejects.toThrow(
            'Aborted',
        );
        expect(createObjectURL).not.toHaveBeenCalled();
    });
});
