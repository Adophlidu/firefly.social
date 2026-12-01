import { Source } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { getFireflyLensProfileUid, isFireflyLensProfile } from '#/helpers/isFireflyLensProfile.js';

describe('isFireflyLensProfile', () => {
    test('matches a Firefly-created Lens account, including collision suffixes', () => {
        expect(isFireflyLensProfile({ source: Source.Lens, handle: 'ff-2974712182' })).toBe(true);
        expect(isFireflyLensProfile({ source: Source.Lens, handle: 'ff1-2974712182' })).toBe(true);
        expect(isFireflyLensProfile({ source: Source.Lens, handle: 'lens/ff-2974712182' })).toBe(true);
    });

    test('ignores ordinary Lens handles', () => {
        expect(isFireflyLensProfile({ source: Source.Lens, handle: 'stani' })).toBe(false);
        expect(isFireflyLensProfile({ source: Source.Lens, handle: 'ff-42' })).toBe(false);
        expect(isFireflyLensProfile({ source: Source.Lens, handle: undefined })).toBe(false);
    });

    test('ignores the same handle on another source', () => {
        expect(isFireflyLensProfile({ source: Source.Farcaster, handle: 'ff-2974712182' })).toBe(false);
    });
});

describe('getFireflyLensProfileUid', () => {
    test('reads the uid from the handle', () => {
        expect(getFireflyLensProfileUid({ source: Source.Lens, handle: 'ff-1690690505' })).toBe('1690690505');
        expect(getFireflyLensProfileUid({ source: Source.Lens, handle: 'ff1-2974712182.lens' })).toBe('2974712182');
    });

    test('returns null for any other profile', () => {
        expect(getFireflyLensProfileUid({ source: Source.Lens, handle: 'stani' })).toBeNull();
        expect(getFireflyLensProfileUid({ source: Source.Twitter, handle: 'ff-1690690505' })).toBeNull();
    });
});
