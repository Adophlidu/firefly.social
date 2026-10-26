import { Source } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { getProfileHandleKey } from '#/helpers/getProfileHandleKey.js';
import { isSameFireflyIdentity } from '#/helpers/isSameFireflyIdentity.js';
import { resolveFireflyProfileId } from '#/helpers/resolveFireflyProfileId.js';

const NAMESPACE = '0x472E74CC4b59D48Dc2798f390D4aB8e15F4fccCa';
const ADDRESS = '0xbeAA3Cc4ADcc1b0c669965Ba3BAE51B8F604E024';

describe('Lens custom-namespace identity', () => {
    test('resolveFireflyProfileId uses the lowercased address for a custom namespace only', () => {
        expect(resolveFireflyProfileId({ source: Source.Lens, profileId: ADDRESS, handle: 'foo' })).toBe('foo');
        expect(
            resolveFireflyProfileId({ source: Source.Lens, profileId: ADDRESS, handle: 'foo', namespace: NAMESPACE }),
        ).toBe(ADDRESS.toLowerCase());
    });

    test('isSameFireflyIdentity compares Lens addresses case-insensitively', () => {
        expect(
            isSameFireflyIdentity(
                { source: Source.Lens, id: ADDRESS },
                { source: Source.Lens, id: ADDRESS.toLowerCase() },
            ),
        ).toBe(true);
        expect(isSameFireflyIdentity({ source: Source.Lens, id: 'foo' }, { source: Source.Lens, id: 'Foo' })).toBe(
            false,
        );
        expect(
            isSameFireflyIdentity({ source: Source.Lens, id: ADDRESS }, { source: Source.Farcaster, id: ADDRESS }),
        ).toBe(false);
    });

    test('getProfileHandleKey keeps a custom-namespace account apart from the global one', () => {
        expect(getProfileHandleKey({ source: Source.Lens, handle: 'foo' })).toBe('foo');
        expect(getProfileHandleKey({ source: Source.Lens, handle: 'foo', namespace: NAMESPACE })).toBe(
            `foo:${NAMESPACE}`,
        );
        expect(getProfileHandleKey({ source: Source.Farcaster, handle: 'foo' })).toBe('foo');
    });
});
