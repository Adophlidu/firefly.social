import { createElement } from 'react';
import { describe, expect, test } from 'vitest';

import { isBlankMarkupChildren, isStandaloneStrongChildren } from '#/helpers/articleMarkupParagraph.js';

describe('isBlankMarkupChildren', () => {
    test('treats empty, whitespace, nbsp, and br-only children as blank', () => {
        expect(isBlankMarkupChildren(null)).toBe(true);
        expect(isBlankMarkupChildren('')).toBe(true);
        expect(isBlankMarkupChildren('\u00a0')).toBe(true);
        expect(isBlankMarkupChildren(['\u00a0', ' ', createElement('br')])).toBe(true);
    });

    test('rejects paragraphs that still have visible text', () => {
        expect(isBlankMarkupChildren('hello')).toBe(false);
        expect(isBlankMarkupChildren([createElement('br'), 'still here'])).toBe(false);
    });
});

describe('isStandaloneStrongChildren', () => {
    test('matches a lone strong node plus trailing whitespace', () => {
        expect(isStandaloneStrongChildren(createElement('strong', null, '创始团队'))).toBe(true);
        expect(isStandaloneStrongChildren([createElement('strong', null, '一'), '\u00a0'])).toBe(true);
    });

    test('matches italic-wrapped strong used as a section title', () => {
        expect(isStandaloneStrongChildren(createElement('em', null, createElement('strong', null, '注意事项：')))).toBe(
            true,
        );
    });

    test('rejects bold labels that continue with body text', () => {
        expect(isStandaloneStrongChildren([createElement('strong', null, '联合创始人兼 CEO'), '：Jakub'])).toBe(false);
    });

    test('rejects paragraphs that mix a title with line breaks or extra marks', () => {
        expect(isStandaloneStrongChildren([createElement('strong', null, '矿工3连任务'), createElement('br')])).toBe(
            false,
        );
        expect(
            isStandaloneStrongChildren([createElement('strong', null, 'A'), createElement('strong', null, 'B')]),
        ).toBe(false);
    });
});
