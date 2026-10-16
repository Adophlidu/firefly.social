import { describe, expect, it } from 'vitest';

import { isValidBskyHandle } from '#/helpers/isValidBskyHandle.js';

describe('isValidBskyHandle', () => {
    it('accepts bsky.social and custom-domain handles', () => {
        expect(isValidBskyHandle('jay.bsky.social')).toBe(true);
        expect(isValidBskyHandle('meassociation.org.uk')).toBe(true);
        expect(isValidBskyHandle('andcoxinhazz.lesbian.cat')).toBe(true);
        expect(isValidBskyHandle('fumiho-kyu.bsky.social')).toBe(true);
    });

    it('rejects handles seen in malformed profile URLs', () => {
        expect(isValidBskyHandle('yassmin.bsky.social.')).toBe(false);
        expect(isValidBskyHandle('amandacarpenter.bsky.social%3A')).toBe(false);
        expect(isValidBskyHandle('zzt@mas.to')).toBe(false);
    });

    it('rejects single labels, DIDs and overlong handles', () => {
        expect(isValidBskyHandle('localhost')).toBe(false);
        expect(isValidBskyHandle('did:plc:z72i7hdynmk6r22z27h6tvur')).toBe(false);
        expect(isValidBskyHandle(`${'a'.repeat(63)}.`.repeat(4) + 'com')).toBe(false);
    });
});
