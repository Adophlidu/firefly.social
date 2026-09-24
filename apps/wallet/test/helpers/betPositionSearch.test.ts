import { describe, expect, it } from 'vitest';

import { betPositionSearchSchema } from '#/helpers/betPositionSearch';

const CONDITION_ID = '0x00000000000000000000000000000000000000000000000000000000deadbeef';

describe('betPositionSearchSchema', () => {
    it('keeps string identifiers as they are', () => {
        expect(
            betPositionSearchSchema.parse({
                conditionId: CONDITION_ID,
                tokenId: '21742633143463906290569050155826241533067272736897614950488156847949938836455',
                action: 'claim-proceeds',
            }),
        ).toEqual({
            conditionId: CONDITION_ID,
            tokenId: '21742633143463906290569050155826241533067272736897614950488156847949938836455',
            action: 'claim-proceeds',
        });
    });

    it('accepts a token id the router already parsed into a safe integer', () => {
        expect(betPositionSearchSchema.parse({ conditionId: CONDITION_ID, tokenId: 1 }).tokenId).toBe('1');
        expect(betPositionSearchSchema.parse({ tokenId: 9007199254740991 }).tokenId).toBe('9007199254740991');
    });

    it('rejects a token id that lost precision or is not an integer', () => {
        expect(betPositionSearchSchema.safeParse({ tokenId: 2.1742633143463906e76 }).success).toBe(false);
        expect(betPositionSearchSchema.safeParse({ tokenId: 1.5 }).success).toBe(false);
    });

    it('rejects an empty identifier', () => {
        expect(betPositionSearchSchema.safeParse({ conditionId: '' }).success).toBe(false);
    });
});
