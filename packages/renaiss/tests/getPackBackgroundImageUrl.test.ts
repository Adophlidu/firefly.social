import { describe, expect, test } from 'vitest';

import { getPackBackgroundImageUrl } from '#/getPackBackgroundImageUrl.js';

const HOST = 'https://8nothtoc5ds7a0x3.public.blob.vercel-storage.com';

describe('getPackBackgroundImageUrl', () => {
    test('returns an image banner as is', () => {
        expect(getPackBackgroundImageUrl({ packBannerVideoUrl: `${HOST}/packs/eden/bg.webp` })).toBe(
            `${HOST}/packs/eden/bg.webp`,
        );
    });

    test('maps a bg video to the static bg.jpg next to it', () => {
        expect(getPackBackgroundImageUrl({ packBannerVideoUrl: `${HOST}/packs/pokemon-28/bg.mp4` })).toBe(
            `${HOST}/packs/pokemon-28/bg.jpg`,
        );
        expect(getPackBackgroundImageUrl({ packBannerVideoUrl: `${HOST}/packs/pokemon-28/bg.webm?v=1` })).toBe(
            `${HOST}/packs/pokemon-28/bg.jpg?v=1`,
        );
    });

    test('returns null for hashed video names and missing banners', () => {
        expect(getPackBackgroundImageUrl({ packBannerVideoUrl: `${HOST}/packs/eden/bg_v3-1a2b3c.mp4` })).toBeNull();
        expect(getPackBackgroundImageUrl({ packBannerVideoUrl: `${HOST}/packs/eden/banner.mp4` })).toBeNull();
        expect(getPackBackgroundImageUrl({ packBannerVideoUrl: null })).toBeNull();
    });
});
