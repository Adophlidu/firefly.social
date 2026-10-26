import { Source, SocialProfileCategory } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { LENS_GLOBAL_NAMESPACE } from '#/constants/lens.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { resolveProfilePagePathname } from '#/helpers/resolveProfilePagePathname.js';

const NAMESPACE = '0x472E74CC4b59D48Dc2798f390D4aB8e15F4fccCa';

describe('getProfileUrl for Lens', () => {
    test('keeps global profile URLs unchanged', () => {
        expect(getProfileUrl({ source: Source.Lens, handle: 'foo' })).toBe('/profile/lens/foo');
        expect(getProfileUrl({ source: Source.Lens, handle: 'foo', namespace: LENS_GLOBAL_NAMESPACE })).toBe(
            '/profile/lens/foo',
        );
    });

    test('adds a custom namespace as a query param', () => {
        expect(getProfileUrl({ source: Source.Lens, handle: 'foo', namespace: NAMESPACE })).toBe(
            `/profile/lens/foo?namespace=${NAMESPACE}`,
        );
        expect(
            getProfileUrl({ source: Source.Lens, handle: 'foo', namespace: NAMESPACE }, SocialProfileCategory.Replies),
        ).toBe(`/profile/lens/foo/replies?namespace=${NAMESPACE}`);
    });

    test('maps an internal route id back to the public URL', () => {
        expect(getProfileUrl({ source: Source.Lens, handle: `foo:${NAMESPACE}` })).toBe(
            `/profile/lens/foo?namespace=${NAMESPACE}`,
        );
    });
});

describe('resolveProfilePagePathname', () => {
    test('builds the public pathname from route params', () => {
        expect(resolveProfilePagePathname('lens', 'foo')).toBe('/profile/lens/foo');
        expect(resolveProfilePagePathname('lens', `foo:${NAMESPACE}`)).toBe(`/profile/lens/foo?namespace=${NAMESPACE}`);
        expect(resolveProfilePagePathname('lens', `foo%3A${NAMESPACE}`, 'replies')).toBe(
            `/profile/lens/foo/replies?namespace=${NAMESPACE}`,
        );
        expect(resolveProfilePagePathname('farcaster', '123', 'replies')).toBe('/profile/farcaster/123/replies');
    });
});
