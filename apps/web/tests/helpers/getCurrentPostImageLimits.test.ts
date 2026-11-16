import { Source } from '@dimensiondev/enums';
import { describe, expect, test, vi } from 'vitest';

import { getCurrentPostImageLimits } from '#/helpers/getCurrentPostImageLimits.js';

vi.mock('#/helpers/getCurrentProfileFromStorage.js', () => ({
    getCurrentProfileFromStorage: () => null,
}));

describe('getCurrentPostImageLimits', () => {
    test('allows 20 images when only X is selected', () => {
        expect(getCurrentPostImageLimits('compose', [Source.Twitter])).toBe(20);
        expect(getCurrentPostImageLimits('reply', [Source.Twitter])).toBe(20);
        expect(getCurrentPostImageLimits('quote', [Source.Twitter])).toBe(20);
    });

    test('applies the stricter cap when cross-posting', () => {
        expect(getCurrentPostImageLimits('compose', [Source.Twitter, Source.Lens])).toBe(20);
        expect(getCurrentPostImageLimits('compose', [Source.Twitter, Source.Farcaster])).toBe(4);
        expect(getCurrentPostImageLimits('compose', [Source.Twitter, Source.Bsky])).toBe(4);
        expect(getCurrentPostImageLimits('quote', [Source.Twitter, Source.Farcaster])).toBe(3);
    });
});
