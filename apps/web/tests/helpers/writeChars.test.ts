import { CharTag } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { writeChars } from '#/helpers/chars.js';
import type { PromoteLinkChars } from '#/types/chars.js';

function promoteLink(visible: boolean): PromoteLinkChars {
    return { tag: CharTag.PROMOTE_LINK, visible, content: 'promo' };
}

describe('writeChars', () => {
    test('discards plain string chars entirely (strings are always "visible")', () => {
        expect(writeChars('old text', 'new text')).toEqual(['new text']);
    });

    test('discards a visible segment', () => {
        expect(writeChars([promoteLink(true)], 'new text')).toEqual(['new text']);
    });

    test('keeps an invisible segment and appends the new chars after it', () => {
        const invisible = promoteLink(false);
        expect(writeChars([invisible], 'new text')).toEqual([invisible, 'new text']);
    });

    test('keeps only the invisible segments out of a mixed chars array', () => {
        const visible = promoteLink(true);
        const invisible = promoteLink(false);
        expect(writeChars(['text', visible, invisible], ['new'])).toEqual([invisible, 'new']);
    });
});
