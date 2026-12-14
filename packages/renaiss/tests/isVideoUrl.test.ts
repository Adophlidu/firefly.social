import { describe, expect, test } from 'vitest';

import { getImageUrl, isAnimatedImageUrl, isVideoUrl } from '#/isVideoUrl.js';

describe('isVideoUrl', () => {
    test('detects video extensions, with or without a query or hash', () => {
        expect(isVideoUrl('https://x.test/a.mp4')).toBe(true);
        expect(isVideoUrl('https://x.test/a.WEBM?v=1')).toBe(true);
        expect(isVideoUrl('https://x.test/a.mov#t=1')).toBe(true);
        expect(isVideoUrl('https://x.test/a.webp')).toBe(false);
        expect(isVideoUrl('https://x.test/a.png')).toBe(false);
        expect(isVideoUrl(null)).toBe(false);
        expect(isVideoUrl('')).toBe(false);
    });
});

describe('getImageUrl', () => {
    test('keeps image URLs and drops videos and empty values', () => {
        expect(getImageUrl('https://x.test/a.webp')).toBe('https://x.test/a.webp');
        expect(getImageUrl('https://x.test/a.mp4')).toBeUndefined();
        expect(getImageUrl(null)).toBeUndefined();
        expect(getImageUrl(undefined)).toBeUndefined();
    });
});

describe('isAnimatedImageUrl', () => {
    test('matches the animated image formats pack media uses', () => {
        expect(isAnimatedImageUrl('https://cdn.test/packs/pokemon-28/gacha.webp')).toBe(true);
        expect(isAnimatedImageUrl('https://cdn.test/packs/a/pack.gif?v=2')).toBe(true);
        expect(isAnimatedImageUrl('https://cdn.test/packs/a/gacha.mp4')).toBe(false);
        expect(isAnimatedImageUrl('https://cdn.test/cards/front.jpg')).toBe(false);
        expect(isAnimatedImageUrl(null)).toBe(false);
    });
});
