import { describe, expect, it } from 'vitest';

import { formatMemoryTagTitle, summarizeMemoryTagValues } from '#/helpers/groupChatMemories.js';

describe('formatMemoryTagTitle', () => {
    it('title-cases a single word tag', () => {
        expect(formatMemoryTagTitle('travel')).toBe('Travel');
    });

    it('splits underscore and hyphen tags into title case', () => {
        expect(formatMemoryTagTitle('risk_profile')).toBe('Risk Profile');
        expect(formatMemoryTagTitle('main-chain')).toBe('Main Chain');
    });
});

describe('summarizeMemoryTagValues', () => {
    it('joins values with a middle dot', () => {
        expect(
            summarizeMemoryTagValues([
                {
                    key: 'a',
                    value: 'PVG',
                    category: 'profile',
                    tag: 'travel',
                    updatedAt: '2026-11-02T00:00:00.000Z',
                },
                {
                    key: 'b',
                    value: 'PVG-NRT',
                    category: 'profile',
                    tag: 'travel',
                    updatedAt: '2026-11-01T00:00:00.000Z',
                },
            ]),
        ).toBe('PVG · PVG-NRT');
    });
});
