import { describe, expect, test } from 'vitest';

import { getPackImageCandidates, getPackMediaKey, getPackRenderUrl } from '#/getPackRenderUrl.js';

const HOST = 'https://8nothtoc5ds7a0x3.public.blob.vercel-storage.com';

function media(machine: string | null, banner: string | null = null, rip: string | null = null) {
    return { gachaMachineVideoUrl: machine, packBannerVideoUrl: banner, gachaRippingPackAnimationVideoUrl: rip };
}

describe('getPackMediaKey', () => {
    test('prefers the machine media, then the banner, then the rip animation', () => {
        expect(getPackMediaKey(media(`${HOST}/packs/pokemon-28/gacha.webp`, `${HOST}/packs/other/bg.mp4`))).toBe(
            'pokemon-28',
        );
        expect(getPackMediaKey(media(null, `${HOST}/packs/eden/bg.mp4`))).toBe('eden');
        expect(getPackMediaKey(media('https://cdn.test/machine.mp4', null, `${HOST}/packs/cozy/rip.mp4`))).toBe('cozy');
    });

    test('returns null without a packs folder', () => {
        expect(getPackMediaKey(media(null))).toBeNull();
        expect(getPackMediaKey(media('https://cdn.test/machine.mp4', 'https://cdn.test/bg.mp4'))).toBeNull();
    });
});

describe('getPackRenderUrl', () => {
    test('returns the official render of a known pack', () => {
        expect(getPackRenderUrl(media(`${HOST}/packs/pokemon-88/gacha.mp4`))).toBe(
            'https://www.renaiss.xyz/pack-renders/pokemon-88-e4b93a076f.webp',
        );
        expect(getPackRenderUrl(media(null, `${HOST}/packs/eden/bg.webp`))).toBe(
            'https://www.renaiss.xyz/pack-renders/eden-c10acd9f8d.webp',
        );
    });

    test('returns null for unknown packs', () => {
        expect(getPackRenderUrl(media(`${HOST}/packs/adventure/gacha.webp`))).toBeNull();
        expect(getPackRenderUrl(media(`${HOST}/packs/constructor/gacha.webp`))).toBeNull();
        expect(getPackRenderUrl(media(null))).toBeNull();
    });
});

describe('getPackImageCandidates', () => {
    test('a listed pack tries the optimised render first, then the image files of its folder', () => {
        expect(getPackImageCandidates(media(`${HOST}/packs/pokemon-28/gacha.webp`))).toEqual([
            'https://www.renaiss.xyz/pack-renders/pokemon-28-393661aed5.webp',
            `${HOST}/packs/pokemon-28/pack%20rotate.gif`,
            `${HOST}/packs/pokemon-28/pack.gif`,
        ]);
    });

    test('an unlisted pack tries the image files of its folder', () => {
        expect(getPackImageCandidates(media(null, `${HOST}/packs/adventure/bg.mp4`))).toEqual([
            `${HOST}/packs/adventure/pack%20rotate.gif`,
            `${HOST}/packs/adventure/pack.gif`,
        ]);
    });

    test('is empty without a packs folder', () => {
        expect(getPackImageCandidates(media('https://cdn.test/machine.mp4'))).toEqual([]);
        expect(getPackImageCandidates(media(null))).toEqual([]);
    });
});
