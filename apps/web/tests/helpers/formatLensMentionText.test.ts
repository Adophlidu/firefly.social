import { describe, expect, test } from 'vitest';

import { formatLensMentionText } from '#/helpers/formatLensMentionText.js';

describe('formatLensMentionText', () => {
    test('writes global handles as @lens/<localName>', () => {
        expect(formatLensMentionText('foo')).toBe('@lens/foo');
        expect(formatLensMentionText('lens/foo')).toBe('@lens/foo');
    });

    test('refuses a custom-namespace handle, which would mention the global account', () => {
        expect(formatLensMentionText('smol_universe_test/foo')).toBeNull();
    });
});
