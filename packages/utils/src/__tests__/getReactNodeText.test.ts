import { createElement } from 'react';
import { describe, expect, test } from 'vitest';

import { getReactNodeText } from '../getReactNodeText.js';

describe('getReactNodeText', () => {
    test('returns strings and numbers as text', () => {
        expect(getReactNodeText('hello')).toBe('hello');
        expect(getReactNodeText(42)).toBe('42');
    });

    test('ignores nullish and boolean nodes', () => {
        expect(getReactNodeText(null)).toBe('');
        expect(getReactNodeText(undefined)).toBe('');
        expect(getReactNodeText(true)).toBe('');
        expect(getReactNodeText(false)).toBe('');
    });

    test('flattens arrays and element children', () => {
        expect(getReactNodeText(['a', 'b', 3])).toBe('ab3');
        expect(getReactNodeText(createElement('span', null, 'Show only the reply'))).toBe('Show only the reply');
        expect(
            getReactNodeText(createElement('span', null, 'Show ', createElement('strong', null, 'only'), ' the reply')),
        ).toBe('Show only the reply');
    });
});
