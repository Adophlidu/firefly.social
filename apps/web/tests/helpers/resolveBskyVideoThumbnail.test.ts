import { describe, expect, it } from 'vitest';

import { resolveBskyVideoThumbnail } from '#/helpers/resolveBskyVideoThumbnail.js';

describe('resolveBskyVideoThumbnail', () => {
    it('rewrites the watch thumbnail to the CDN url', () => {
        expect(
            resolveBskyVideoThumbnail(
                'https://video.bsky.app/watch/did%3Aplc%3Az72i7hdynmk6r22z27h6tvur/bafkreiapzmyzxc72yow7zhko4fgykat7ppbcvnz4wv7okwcwnesbasy5um/thumbnail.jpg',
            ),
        ).toBe(
            'https://video.cdn.bsky.app/hls/did:plc:z72i7hdynmk6r22z27h6tvur/bafkreiapzmyzxc72yow7zhko4fgykat7ppbcvnz4wv7okwcwnesbasy5um/thumbnail.jpg',
        );
    });

    it('leaves other urls untouched', () => {
        expect(resolveBskyVideoThumbnail(undefined)).toBeUndefined();
        expect(resolveBskyVideoThumbnail('https://cdn.bsky.app/img/feed_thumbnail/plain/x/y@jpeg')).toBe(
            'https://cdn.bsky.app/img/feed_thumbnail/plain/x/y@jpeg',
        );
        expect(resolveBskyVideoThumbnail('https://video.bsky.app/watch/did%3Aplc%3Ax/cid/playlist.m3u8')).toBe(
            'https://video.bsky.app/watch/did%3Aplc%3Ax/cid/playlist.m3u8',
        );
    });

    it('keeps the original url when the did is not decodable', () => {
        const url = 'https://video.bsky.app/watch/%E0%A4%A/cid/thumbnail.jpg';
        expect(resolveBskyVideoThumbnail(url)).toBe(url);
    });
});
