import { describe, expect, test } from 'vitest';

import { getPackStageLabel } from '#/getPackStageLabel.js';

describe('getPackStageLabel', () => {
    test.each([
        ['active', 'live'],
        ['soldout-or-restocking', 'sold-out'],
        ['countdown', 'upcoming'],
        ['archived', 'archived'],
        ['something-new', 'archived'],
        [null, 'archived'],
    ])('%s -> %s', (stage, expected) => {
        expect(getPackStageLabel(stage)).toBe(expected);
    });
});
