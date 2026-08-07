import { describe, expect, test } from 'vitest';

import { truncateTextForBsky } from '#/helpers/truncateTextForBsky.js';

// BSKY_SHORT_POST_LIMIT (300) - urlLength (37) - ellipsisLength (1) - newlineLength (2) - RESERVED_CHARS (5) = 255
const URL = 'https://firefly.social/post/ff-abc123';
const MAX_TEXT_LENGTH = 255;

describe('truncateTextForBsky', () => {
    test('returns empty/text unchanged when either argument is missing', () => {
        expect(truncateTextForBsky('', URL)).toBe('');
        expect(truncateTextForBsky('hi', '')).toBe('hi');
    });

    test('appends the link on a new paragraph when the text already fits', () => {
        expect(truncateTextForBsky('hello world', URL)).toBe(`hello world\n\n${URL}`);
    });

    test('keeps just the link when the link alone leaves no room for text', () => {
        const hugeUrl = 'https://firefly.social/post/' + 'x'.repeat(280);
        expect(truncateTextForBsky('some text', hugeUrl)).toBe(hugeUrl);
    });

    test('does not truncate when text length exactly equals the budget', () => {
        const text = 'z'.repeat(MAX_TEXT_LENGTH);
        expect(truncateTextForBsky(text, URL)).toBe(`${text}\n\n${URL}`);
    });

    test('hard-cuts at the budget when no safe break character exists in the search window', () => {
        // 200 'A's + space + 200 'B's: the space sits before the 50-char search window, so
        // there is no valid break point and it must cut exactly at MAX_TEXT_LENGTH (mid-run of B's).
        const text = 'A'.repeat(200) + ' ' + 'B'.repeat(200);
        const expectedBCount = MAX_TEXT_LENGTH - 201; // B's start at index 201
        expect(truncateTextForBsky(text, URL)).toBe(`A`.repeat(200) + ' ' + 'B'.repeat(expectedBCount) + `…\n\n${URL}`);
    });

    test('breaks on whitespace just before a URL rather than truncating inside it', () => {
        const urlInText = 'https://example.com/' + 'seg/'.repeat(20);
        const text = 'x'.repeat(230) + ' ' + urlInText + ' ' + 'y'.repeat(50);
        // The space at index 230 is the highest safe break point in the search window;
        // everything from the embedded URL onward is dropped rather than cut mid-URL.
        expect(truncateTextForBsky(text, URL)).toBe('x'.repeat(230) + `…\n\n${URL}`);
    });

    test('strips trailing punctuation left at the break point before appending the ellipsis', () => {
        const text = 'x'.repeat(229) + '. ' + 'y'.repeat(100);
        // Breaks at the space (index 230); substring ends in "x...x." which then has its
        // trailing period stripped before the ellipsis is appended.
        expect(truncateTextForBsky(text, URL)).toBe('x'.repeat(229) + `…\n\n${URL}`);
    });
});
