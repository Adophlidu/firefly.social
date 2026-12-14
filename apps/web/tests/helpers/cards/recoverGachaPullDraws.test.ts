import type { RenaissUserPull, RenaissUserPullDraw } from '@dimensiondev/renaiss/types';
import { describe, expect, test } from 'vitest';

import {
    createGachaPullHistorySnapshot,
    findGachaPullInHistory,
    getUserPullDrawKey,
    getUserPullDraws,
    needsUserPullDrawDetail,
    userPullDrawToDraw,
} from '#/helpers/cards/recoverGachaPullDraws.js';

const NOW = Date.parse('2026-10-13T06:20:00.000Z');
const PACK_ID = '3e8b0000-0000-4000-8000-000000000000';

function draw(id: string, overrides?: Partial<RenaissUserPullDraw>): RenaissUserPullDraw {
    return {
        settlementId: `0xsettle-${id}`,
        tokenId: `token-${id}`,
        releaseTxHash: null,
        buybackTxHash: null,
        name: `Card ${id}`,
        tier: 'C',
        frontImageUrl: `https://x/${id}.png`,
        packSlug: 'pandora-48',
        ...overrides,
    };
}

/** A v2 pull-history group. */
function pull(
    hash: string,
    pulledAt: string | null,
    draws: RenaissUserPullDraw[],
    overrides?: Partial<RenaissUserPull>,
) {
    return {
        permitFundTxHash: hash,
        packId: PACK_ID,
        packName: 'PANDORA 48',
        pulledAt,
        numOfTokens: draws.length,
        buyerWalletAddress: '0xowner',
        status: 'RESOLVED',
        draws,
        ...overrides,
    } satisfies RenaissUserPull;
}

const OLD = pull('0xold', '2026-10-13T06:00:00.000Z', [draw('old')]);

describe('getUserPullDrawKey', () => {
    test('settlementId, then tokenId', () => {
        expect(getUserPullDrawKey({ settlementId: 's', tokenId: 't' })).toBe('s');
        expect(getUserPullDrawKey({ settlementId: null, tokenId: 't' })).toBe('t');
        expect(getUserPullDrawKey({})).toBeNull();
    });
});

describe('createGachaPullHistorySnapshot', () => {
    test('flattens the draw keys of every group', () => {
        const snapshot = createGachaPullHistorySnapshot(
            [OLD, pull('0xb', null, [draw('b1'), draw('b2', { settlementId: null })])],
            NOW,
        );
        expect(snapshot).toEqual({ keys: ['0xsettle-old', '0xsettle-b1', 'token-b2'], takenAt: NOW });
    });
});

describe('findGachaPullInHistory', () => {
    const snapshot = createGachaPullHistorySnapshot([OLD], NOW);

    test('matches by permitFundTxHash, case-insensitively', () => {
        const mine = pull('0xABC', '2026-10-13T06:20:45.000Z', [draw('a')]);
        const other = pull('0xother', '2026-10-13T06:20:50.000Z', [draw('o')]);
        expect(findGachaPullInHistory([other, mine, OLD], snapshot, { permitFundTxHash: '0xabc', quantity: 1 })).toBe(
            mine,
        );
    });

    test('with a hash, rows carrying another hash never match', () => {
        const other = pull('0xother', '2026-10-13T06:20:50.000Z', [draw('o')]);
        expect(findGachaPullInHistory([other, OLD], snapshot, { permitFundTxHash: '0xabc', quantity: 1 })).toBeNull();
        // A row without any hash still matches by time, pack and size.
        const unhashed = pull('', '2026-10-13T06:20:50.000Z', [draw('u')], { permitFundTxHash: null });
        expect(findGachaPullInHistory([unhashed, OLD], snapshot, { permitFundTxHash: '0xabc', quantity: 1 })).toBe(
            unhashed,
        );
    });

    test('without a hash: new draws, pulled after the start minus the skew, same pack and size; oldest wins', () => {
        const first = pull('0xa', '2026-10-13T06:20:45.000Z', [draw('a')]);
        const second = pull('0xb', '2026-10-13T06:20:50.000Z', [draw('b')]);
        expect(findGachaPullInHistory([second, first, OLD], snapshot, { packId: PACK_ID, quantity: 1 })).toBe(first);
    });

    test('skips stale rows, rows of another pack or size, and rows the snapshot already had', () => {
        const stale = pull('0xs', '2026-10-13T06:10:00.000Z', [draw('s')]);
        const otherPack = pull('0xp', '2026-10-13T06:20:45.000Z', [draw('p')], { packId: 'other' });
        const otherSize = pull('0xz', '2026-10-13T06:20:45.000Z', [draw('z1'), draw('z2')]);
        expect(
            findGachaPullInHistory([otherSize, otherPack, stale, OLD], snapshot, { packId: PACK_ID, quantity: 1 }),
        ).toBeNull();
    });

    test('a row within the clock skew or without a date counts', () => {
        const skewed = pull('0xk', '2026-10-13T06:19:00.000Z', [draw('k')]);
        const undated = pull('0xu', null, [draw('u')]);
        expect(findGachaPullInHistory([skewed], snapshot, { quantity: 1 })).toBe(skewed);
        expect(findGachaPullInHistory([undated], snapshot, { quantity: 1 })).toBe(undated);
    });
});

describe('getUserPullDraws', () => {
    test('dedupes draws and drops draws without an id', () => {
        const group = pull('0xa', null, [draw('a'), draw('a'), draw('x', { settlementId: null, tokenId: null })]);
        expect(getUserPullDraws(group).map(getUserPullDrawKey)).toEqual(['0xsettle-a']);
    });
});

describe('userPullDrawToDraw', () => {
    test('keeps the enriched fields and adds the detail fields', () => {
        expect(
            userPullDrawToDraw(draw('a'), {
                name: 'Ignored',
                setName: 'Expedition',
                cardNumber: '087',
                frontImageUrl: 'https://x/ignored.png',
                backImageUrl: 'https://x/back.png',
            }),
        ).toEqual({
            tokenId: 'token-a',
            checkoutId: null,
            settlementId: '0xsettle-a',
            name: 'Card a',
            cardNumber: '087',
            setName: 'Expedition',
            tier: 'C',
            frontImageUrl: 'https://x/a.png',
            backImageUrl: 'https://x/back.png',
        });
    });

    test('falls back to the card detail for a draw the backend could not enrich', () => {
        const bare = draw('b', { name: null, tier: null, frontImageUrl: null });
        expect(needsUserPullDrawDetail(bare)).toBe(true);
        expect(needsUserPullDrawDetail(draw('a'))).toBe(false);
        expect(
            userPullDrawToDraw(bare, {
                name: 'Zacian',
                setName: null,
                cardNumber: null,
                frontImageUrl: 'https://x/front.png',
                backImageUrl: null,
            }),
        ).toMatchObject({ name: 'Zacian', frontImageUrl: 'https://x/front.png', tier: null });
        expect(userPullDrawToDraw(bare)).toMatchObject({ tokenId: 'token-b', name: null, frontImageUrl: null });
    });
});
