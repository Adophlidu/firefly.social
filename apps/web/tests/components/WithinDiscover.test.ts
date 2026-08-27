import { describe, expect, test } from 'vitest';

import { isWithinDiscover } from '#/components/WithinDiscover.js';

describe('isWithinDiscover', () => {
    test.each([[['(home)', '(discover)', 'posts']], [['(home)', 'discover', 'posts']], [['explore', 'posts']]])(
        'recognizes discover segments',
        (segments) => {
            expect(isWithinDiscover(segments)).toBe(true);
        },
    );

    test('does not treat following routes as discover routes', () => {
        expect(isWithinDiscover(['(home)', 'following', 'posts'])).toBe(false);
    });
});
