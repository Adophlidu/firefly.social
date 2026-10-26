import { describe, expect, test } from 'vitest';

import { resolveFireflyLensProfileId } from '#/helpers/resolveFireflyLensProfileId.js';

describe('resolveFireflyLensProfileId', () => {
    test('uses the local name for the global namespace', () => {
        expect(resolveFireflyLensProfileId({ id: '0xe9fa', nameSpace: 'lens', localName: '0xjavi' })).toBe('0xjavi');
        expect(resolveFireflyLensProfileId({ id: '0xe9fa', nameSpace: '', localName: '0xjavi' })).toBe('0xjavi');
    });

    test('uses the address for a custom namespace', () => {
        expect(
            resolveFireflyLensProfileId({
                id: '0xbeaa',
                nameSpace: 'smol_universe_test',
                localName: 'smol_____0xjavi_3',
            }),
        ).toBe('0xbeaa');
    });
});
