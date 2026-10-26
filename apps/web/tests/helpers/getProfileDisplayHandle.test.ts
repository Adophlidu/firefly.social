import { describe, expect, test } from 'vitest';

import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';

describe('getProfileDisplayHandle', () => {
    test('shows the local name for global and non-Lens profiles', () => {
        expect(getProfileDisplayHandle({ handle: 'foo', fullHandle: 'lens/foo' })).toBe('foo');
        expect(getProfileDisplayHandle({ handle: 'foo', fullHandle: '' })).toBe('foo');
    });

    test('shows the full handle for a custom Lens namespace', () => {
        expect(
            getProfileDisplayHandle({
                handle: 'smol_____0xjavi_3',
                fullHandle: 'smol_universe_test/smol_____0xjavi_3',
                namespace: '0x472E74CC4b59D48Dc2798f390D4aB8e15F4fccCa',
            }),
        ).toBe('smol_universe_test/smol_____0xjavi_3');
    });
});
