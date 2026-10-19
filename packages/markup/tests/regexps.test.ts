import { Source } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { mentionRegex } from '#/regexps.js';

const LENS_MENTION_REGEX = mentionRegex(Source.Lens);

describe('mentionRegex(Source.Lens)', () => {
    it('should match lens mention', () => {
        const cases = [
            ['@lens/alice', '@lens/alice'],
            ['@lens/bob123', '@lens/bob123'],
            ['@lens/abc_def', '@lens/abc_def'],
            ['@lens/abc-def', '@lens/abc-def'],
            ['@alice.lens', '@alice.lens'],
            ['@bob123.lens', '@bob123.lens'],
            ['@abc_def.lens', '@abc_def.lens'],
            ['@abc-def.lens', '@abc-def.lens'],
            ['on @fireflyapp', '@fireflyapp'],
            ['@fireflyapp.', '@fireflyapp'],
            ['@lens/', null],
            ['@.lens', null],
            ['@lens/alice.lens', '@lens/alice.lens'],
            ['@lens/alice.lens123', '@lens/alice.lens123'],
            ['@notlens/abc', null],
            ['@alice', '@alice'],
            ['@Lens', '@Lens'],
            ['@alice.xyz', null],
            ['alice.lens', null],
            ['@lens', '@lens'],
            // FW-7952: a 3-char bare handle is a valid Lens local part and must be linked
            ['@orb', '@orb'],
            // 2-char handles and email-style text must NOT be tokenized
            ['@ab', null],
            ['me@orb.com', null],
        ] as const;
        cases.forEach(([input, expected]) => {
            const [matched] = input.match(LENS_MENTION_REGEX) ?? [null];
            expect(matched).toBe(expected);
        });
    });

    // FW-7952: every @handle in a Lens bio must be highlighted, including a 3-char one
    it('should match every handle in a lens bio', () => {
        const bio = 'building a better future with you\n@masknetwork @lens and @orb';
        const matches = bio.match(LENS_MENTION_REGEX);
        expect(matches).toEqual(['@masknetwork', '@lens', '@orb']);
    });
});
