import { describe, expect, test } from 'vitest';

import { removeVS16s } from '../removeVS16s';

describe('removeVS16s', () => {
    test('strips the VS16 (U+FE0F) codepoint from an emoji', () => {
        expect(removeVS16s('❤️')).toBe('❤');
    });

    test('leaves a string with no VS16 unchanged', () => {
        expect(removeVS16s('❤')).toBe('❤');
    });

    test('leaves a zero-width-joiner sequence untouched', () => {
        const zwjEmoji = '👨‍👩‍👧';
        expect(removeVS16s(zwjEmoji)).toBe(zwjEmoji);
    });
});
