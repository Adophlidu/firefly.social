import { describe, expect, it } from 'vitest';

import { getSuggestedChannelsSeed } from '#/helpers/getSuggestedChannelsSeed.js';

const HOUR = 60 * 60 * 1000;
const NOW = Date.UTC(2026, 9, 20, 3, 15);

describe('getSuggestedChannelsSeed', () => {
    it('stays the same for one viewer within an hour', () => {
        expect(getSuggestedChannelsSeed('123', NOW)).toBe(getSuggestedChannelsSeed('123', NOW + 30 * 60 * 1000));
    });

    it('changes when the hour rolls over', () => {
        expect(getSuggestedChannelsSeed('123', NOW)).not.toBe(getSuggestedChannelsSeed('123', NOW + HOUR));
    });

    it('differs across viewers', () => {
        expect(getSuggestedChannelsSeed('123', NOW)).not.toBe(getSuggestedChannelsSeed('456', NOW));
    });

    it('does not expose the account id', () => {
        expect(getSuggestedChannelsSeed('1234567890', NOW)).not.toContain('1234567890');
    });

    it('falls back to an anonymous seed', () => {
        expect(getSuggestedChannelsSeed(undefined, NOW)).toBe(getSuggestedChannelsSeed(undefined, NOW));
    });
});
